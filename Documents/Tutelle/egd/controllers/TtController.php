<?php

/*

Parametre pouvant être recu par le controller :
	->'scriptid' L'id du script à executer
	OU
	->'ttType' ET 'parametres' Type et parametres du script à créer ET executer
	OU
	->pas de parametre dans le cas d'un appel fait par le moteur asyncrone
*/

require_once 'Zend/Controller/Action.php';
class TtController extends Zend_Controller_Action
{

	public $scripts = array();
	public $mysqli;


	public function init()
	{

		/* Interdiction de toutes vues */
		$this->_helper->viewRenderer->setNoRender(true);
		$this->_helper->layout()->disableLayout();
		/*chargement du ou des scripts à exécuter */
		$registry = Zend_Registry::getInstance();
		$dbConfig = $registry->get('dbConfig');
		$this->mysqli = new mysqli($dbConfig->db->params->host, $dbConfig->db->params->username, $dbConfig->db->params->password, $dbConfig->db->params->dbname);

		$this->loadScripts();
	}

	public function preDispatch()
	{
		//check de l'utilisateur dans le cas synchrone
		//identifiant de sécurité dans le cas asyncrone

	}

	/* Les actions */

	////////////////////////////////////////////////
	////Action D'index : Routage des traitements////
	////////////////////////////////////////////////

	public function indexAction()
	{
		$registry = Zend_Registry::getInstance();
		$logger = $registry->get('logger');
		$logger->debug('[INDEX SCRIPT]' . print_r($this->scripts, true));
		foreach ($this->scripts as $script)
			if ($script->getAction() != NULL) {
				$this->_helper->actionStack($script->getAction(), 'Tt', 'default', array("script" => $script));
			}
	}

	//////////////////////////////
	////Action de traitements////
	//////////////////////////////

	public function scriptAction()
	{
		// echo " Traitement d'un script ";
		$script = $this->getRequest()->getParam('script');
		$registry = Zend_Registry::getInstance();
		$logger = $registry->get('logger');
		$logger->debug('[SCRIPT action]' . print_r($script, true));

		$script->execute();


		$requete = "CALL PS_TTAExecuter_Update(@xml,1,1," . time() . "," . $script->getId() . ");";
		$this->executePS($requete);
		// $this->_redirect('/portail');
		// $this->getHelper('redirector')->gotoContextAndExit(2); //('index', 'index', null,array("xml"=>$xml));
		// $this->_forward('index', 'index');
		// $this->_helper->redirector()->gotoContext(2);
		// $this->_helper->layout()->disableLayout();
		// $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', array('modeUP' => 2));

		// $action = base64_encode(urlencode('TRANS:/act_AuthPeUserPwd_Create'));
		// $this->_helper->layout->setLayout('popup');
		// $xml = base64_encode(urlencode("UP:?POST_idCourrier=0"));
		// return $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
		// return $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array('xml' => $action));
		//MANQUANT : TRAITEMENT DES ERREURS + MAJ de la table TT_EXECUTEE
	}

	public function autreAction()
	{
		echo " Traitement d'un script ";
		$script = $this->getRequest()->getParam('script');
		$script->execute();

		$requete = "CALL PS_TTAExecuter_Update(@xml,1,1," . time() . "," . $script->getId() . ");";
		$this->executePS($requete);
	}

	///////////////////////
	////Méthodes Privés////
	///////////////////////

	/*chargement des scripts à exécuter*/
	private function loadScripts()
	{

		$registry = Zend_Registry::getInstance();
		$logger = $registry->get('logger');
		$session = $registry->get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();

		//////////////////////////////////////////////////////////////////////////////////////////
		//Cas d'un appel par id d'un traitement à exécuter qui demande l'exécution de ce dernier//

		if ($this->_getParam('scriptid') != NULL) {
			$stmt = $db->query("SELECT * FROM tt_a_executer tae JOIN tt_type t ON tae.xType=t.Name WHERE tae.Id='" . $this->_getParam('scriptid') . "' AND fkClient='" . $session->ClientId . "'");

			//////////////////////////////////////////////////////////////////////////////////////////////////////////////////
			//cas d'un appel par Type/parametres qui demande la création d'un nouveau traitement à exécuter et son exécution//
		} elseif ($this->_getParam('ttType') != NULL && $this->_getParam('parametres') != NULL) {

			$sql = " CALL PS_TTAExecuter_Create(@xml,'" . $session->ClientId . "','" . $session->DossierId . "','" . $this->_getParam('ttType') . "','auto','" . $this->_getParam('parametres') . "', '', '0', '0'); SELECT @xml ; ";

			$xmlElement = $this->executePS($sql);
			$xpath = $xmlElement->xpath("//param[paramName='idinsert']/paramValue");
			$idscript = (string)$xpath[0];
			$logger->debug('RETRIEVING IDSCRIPT = ' . $idscript);
			if ($idscript)
				$stmt = $db->query("SELECT * FROM tt_a_executer tae JOIN tt_type t ON tae.xType=t.Name WHERE tae.Id='" . addslashes($idscript) . "' AND fkClient='" . $session->ClientId . "'");
		}


		/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
		//cas d'un appel périodique fait par le moteur asyncrone (tache cron) qui demande l'exécution de l'ensemble des script devant être exécuter à l'instant courant//
		else {
			$stmt = $db->query("SELECT * FROM tt_a_executer tae JOIN tt_type t ON tae.xType=t.Name WHERE (IFNULL(DdernierAppel,0)+IFNULL(Periode,0)*60) <" . time() . "");
		}

		while ($row = $stmt->fetch()) {
			$parametres = $this->parametresToArray($row['parametres']);
			$logger->debug('[loadScript]' . print_r($row, true));
			$script = new Script($row['Id'], $row['action'], $row['Technologie'], $parametres);
			$logger->debug("script" . print_r($script, true));
			$script = $this->convertTo($script, $row['xType']);
			$logger->debug("converted script" . print_r($script, true));
			$this->scripts[] = $script;
		}
	}

	/*traduction d'une chaine parametres en array(nom=>valeur, nom=>valeur...)*/
	private function parametresToArray($parametres)
	{
		$array = array();
		$paramsListe = explode("|", $parametres);
		foreach ($paramsListe as $param) {
			$coupleNomValeur = explode("=", $param);
			$array[$coupleNomValeur[0]] =  $coupleNomValeur[1];
		}
		return $array;
	}
	/*traduction d'un array(nom=>valeur, nom=>valeur...) parametre en chaine  parametres */
	private function arrayToParametres($array)
	{
		$parametres = array();

		foreach ($array as $param => $value) {
			$parametres[] = $param . '=' . $value;
		}
		return implode('|', $parametres);
	}

	private function executePS($ps)
	{
		$registry = Zend_Registry::getInstance();
		$logger = $registry->get('logger');
		$logger->debug("TRAITEMENT : Une procédure stockée va être exécutée :" . $ps);

		$res = $this->mysqli->multi_query($ps);
		$xml = array();
		$xmlObj = array();
		if ($res) {
			do {
				if ($result = $this->mysqli->store_result()) {
					$xml = $result->fetch_row();
					$result->free();
					$xmlObj = new SimpleXMLElement($xml[0]);
				}
			} while ($this->mysqli->next_result());
		}
		return $xmlObj;
	}

	private function convertTo($script, $type)
	{
		$objet = NULL;
		switch (strtolower($type)) {
			case "importqifphp":
				$objet = new Script_ImportQifPhp($script->getId(), $script->getAction(), $script->getTechno(), $script->getParametres(), $script->getCommande(), $script->isAsyncrone());
				break;
			case "import":
				$objet = new Script_Import($script->getId(), $script->getAction(), $script->getTechno(), $script->getParametres(), $script->getCommande(), $script->isAsyncrone());
				break;
			case "requeteportail":
				$objet = new Script_RequetePortail($script->getId(), $script->getAction(), $script->getTechno(), $script->getParametres(), $script->getCommande(), $script->isAsyncrone());
				break;
			case "importofx":
				$objet =  new Script_ImportOfx($script->getId(), $script->getAction(), $script->getTechno(), $script->getParametres(), $script->getCommande(), $script->isAsyncrone());
				break;
			case "importcaf":
				$objet =  new Script_ImportCaf($script->getId(), $script->getAction(), $script->getTechno(), $script->getParametres(), $script->getCommande(), $script->isAsyncrone());
				break;
			case "publipostage":
				$objet = new Script_Publipostage($script->getId(), $script->getAction(), $script->getTechno(), $script->getParametres(), $script->getCommande(), $script->isAsyncrone());
				break;
			case "exportocmi":
				$objet = new Script_ExportOCMI($script->getId(), $script->getAction(), $script->getTechno(), $script->getParametres(), $script->getCommande(), $script->isAsyncrone());
				break;
			case "unarchobjstor":
				$objet = new Script_UnArchObjStor($script->getId(), $script->getAction(), $script->getTechno(), $script->getParametres(), $script->getCommande(), $script->isAsyncrone());
				break;
			case "fusionpdf":
				$objet = new Script_FusionPdf($script->getId(), $script->getAction(), $script->getTechno(), $script->getParametres(), $script->getCommande(), $script->isAsyncrone());
				break;
			// DKH: 22/03/2023: import des biens immo en masse
			case "importbiens":
				$objet = new Script_ImportBiensImmo($script->getId(), $script->getAction(), $script->getTechno(), $script->getParametres(), $script->getCommande(), $script->isAsyncrone());
				break;
			// FIN DKH
			default:
				$objet = $script;
		}
		return $objet;
	}
}
