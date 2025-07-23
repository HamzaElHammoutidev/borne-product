<?php
/**
 * GestionfichierController
 * 
 * @author
 * @version 
 */
require_once 'Zend/Controller/Action.php';

class GestionfichierController extends Zend_Controller_Action {
	
	/**
	* Tableau des actions possible
	* 
	* @var array
	*/
	private $tabaction = array(0 => 'download', 1 => 'pdf', 2 => 'courrier', 3 => 'zoho', 4 => 'supprimer');
	
	/**
	 * Identifiant du document traité
	 *
	 * @var integer
	 */
	private $iddocument = null;
	
	/**
	 * The default action - show the home page
	 */
	public function indexAction() {
		// TODO Auto-generated GestionfichierController::indexAction() default action
		$session=Zend_Registry::get('session');
		
		//  DEBUT Fil d'ariane
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
      // LCH 12/09/2012 : modif pour pb de perf
      // AVANT :
      // $sql = "SELECT Identite FROM `synt_dossier` WHERE `PersonneId` = ".$session->PersonneProtegeeId ." LIMIT 1";
      // APRES :
      $sql = "SELECT Denomination_PN AS Identite FROM peprotegee_completeread WHERE fkClient=".$session->ClientId." AND Id=".$session->PersonneProtegeeId;
		$result = $db->fetchAll($sql);
		$identite = $result[0]["Identite"];
		$ariane = array(array('url' => $this->view->baseUrl(), 'libelle' => 'Accueil'),
						array('url' => $this->view->baseUrl()."/protege/", 'libelle' => $identite),
						array('url' => $this->view->baseUrl()."/listing", 'libelle' => 'Listing'));
		$this->view->ariane = $ariane;
		// FIN fil d'ariane

		// Action définie par $_POST[$idselect] et du choix de <select> 'confirme'
		$post_iddoc = ContextsManager::getInstance()->getRequest()->getParam('iddoc');
		if(!empty($post_iddoc)){
			$this->iddocument = $post_iddoc;
			$idselect = 'confirm'.$post_iddoc;
			$controleur = ContextsManager::getInstance()->getRequest()->getParam($idselect);
		} else {
			$controleur = '';
		}
		// Contrôleur
		if (!empty($controleur)) {
			if(in_array($controleur, $this->tabaction)){
				switch ($controleur) {
					case 'courrier' :
						$session->DocumentId  = $this->iddocument;
						$this->getHelper('redirector')->gotoSimpleAndExit('index', 'courrier');
						break;
					case 'download' :
						$address_download = ContextsManager::getInstance()->getRequest()->getParam('address_download');
						if(!empty($address_download))
						{
							$this->_redirect($address_download);
						}
						break;
					case 'pdf' :
						try {
							$this->genpdfAction();
						} catch (ErrorController $e){
							// histo dans fichier log
							$logger = Zend_Registry::get ( "logger" );
							$logger->debug ( 'action:index|controller:gestionfichier : erreur sur genpdfAction()' );
							$e->errorAction();
						}
						break;
					case 'zoho':
						$adresseFusion = ContextsManager::getInstance()->getRequest()->getParam('address_zoho');
						if (! empty ( $adresseFusion )) {
							// appel d'une nouvelle fenetre pour zoho
							$client = new Zend_Http_Client($adresseFusion);
							$response = $client->request();
							$url = $response->getHeader('Url');
							$layout= Zend_Layout::getMVCInstance();
							$popupzoho = "<script language=\"javascript\">window.open('".$url."');</script>";
							$layout->assign('popupzoho', $popupzoho);
							$this->_forward('index','listing');
						}
						break;
					case 'supprimer' :
						try {
							$this->supprimeAction();
							$this->_forward('index','listing');
						} catch (ErrorController $e){
							// histo dans fichier log
							$logger = Zend_Registry::get ( "logger" );
							$logger->debug ( 'action:index | controller:gestionfichier : erreur sur supprimeAction()' );
							$e->errorAction();
						}
						break;
					default :
						$this->_forward('index','listing');
						break;
				}
			} else {
				// histo dans fichier log
				$logger = Zend_Registry::get ( "logger" );
				$logger->debug ( 'action:index|controller:gestionfichier : Identifiant de select non valide' );
			}
		} else {
			$this->_forward('index','listing');
		}
	}
	
	/**
	 * Génération de PDF via fusion sur OVH
	 *
	 */
	private function genpdfAction(){
		$session=Zend_Registry::get('session');
		// Variables
		$racinefichier = root_doc_client; // sur ovh dev /home/kleedev/tmp/';
		// Requête sql
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$sql = "SELECT td.Doc_nom,td.URL_acces_doc,td.Courrier_xType,td.destinataire,td.emetteur  FROM tr_document td WHERE Id = '".$this->iddocument."'";
		$result = $db->fetchAll($sql);
			
		// traitement chaine modele
		$str = strrpos($result[0]['Doc_nom'],'_');
		if(empty($str)){
			$modele = $result[0]['Doc_nom'];
		} else {
			$modele = substr($result[0]['Doc_nom'],0,$str);
		}

		// Encodage des variables en base 64
		$idclient64 = base64_encode($session->ClientId);
		$fkdossier64 = base64_encode($session->DossierId);
		$protid64 = base64_encode($session->PersonneProtegeeId);
		$modele64 = base64_encode($modele);
		$sequence64 = base64_encode($this->iddocument);
		$racin64 = base64_encode($racinefichier);

		// Adresse de la fusion du document
		$adresse_lien_fichier = path_genpdf."?FKCLIENT=".$idclient64
								."&FKDOSSIER=".$fkdossier64
								."&PROTID=".$protid64
								."&MODELE=".$modele64
								."&SEQUENCE=".$sequence64
								."&ADRID=&COURID=".$sequence64
								."&DESTID="
								."&MODIF=MQ==&FLAGPDF=MQ==";
	
		// Envoi de la requête au serveur de fucion de ovh
		try {	
			$client = new Zend_Http_Client($adresse_lien_fichier); // rajouter ",$config" en local
			$client->request();
		} catch (ErrorException $e){
			// histo dans fichier log
			$logger = Zend_Registry::get ( "logger" );
			$logger->debug ( 'action:genpdf | controller:gestionfichier : erreur sur Zend_Http_Client' );
			$e->errorAction();
		}
		
		// Contrôle de l'existance du fichier pdf dans le répertoire des documents (/tmp/)
		// formatage du nom de fichier
		$tab = explode(".odt",$result[0]['URL_acces_doc']);
		$nomfichier = $tab[0].".pdf";
		if(false === file_exists($nomfichier)){
			// histo dans fichier log
			$logger = Zend_Registry::get ( "logger" );
			$logger->debug ( 'action:genpdf | controller:gestionfichier : Le format pdf n\'a pas été généré' );
			throw new Exception('Erreur lors de la génération du format pdf, contactez l\'administrateur.');
		} else {
			try {
				// Nouvelle entrée dans table 'egd.tr_document' pour le pdf généré
				$this->insertdocumentAction($nomfichier,$result[0]['Courrier_xType'],$result[0]['emetteur'],$result[0]['destinataire']);
				// Affichage
				$this->getHelper('redirector')->gotoSimpleAndExit('index', 'listing');
			} catch (ErrorException $e){
				// histo dans fichier log
				$logger = Zend_Registry::get ( "logger" );
				$logger->debug ( 'action:genpdf | controller:gestionfichier : Echec de l\'insertion du pdf dans tr_document' );
				$e->errorAction();
			}
		}
	}
	
	/**
	 * Insertion du Pdf généré dans la table egd.tr_document
	 *
	 * @param string $nomfichier
	 */
	private function insertdocumentAction($nomfichier,$courriertype,$emetteur,$destinataire){

		// Recherche de doublon
		$ret = $this->doublonpdfAction($nomfichier);
		if(false === $ret ){
			// formatage de nom de fichier
			$nomdoc = substr($nomfichier,(strrpos($nomfichier,"/")+1));
			// BDD
			$db = Zend_Db_Table_Abstract::getDefaultAdapter();
			// Requête dans tr_document
			$sql = "INSERT INTO tr_document 
					SET fkClient = ".$session->ClientId.",
						fkDossier = ".$session->DossierId.",
						xType = 'DcPdf',
						fkPersonne  = '".$session->PersonneProtegeeId."',
						Doc_nom = '".$nomdoc."',
						URL_acces_doc  = '".$nomfichier."',
						DCreation = now(),
						Courrier_xType = ".$db->quote($courriertype).",
						emetteur = ".$db->quote($emetteur).",
						destinataire = ".$db->quote($destinataire);
			$result = $db->prepare($sql)->execute();
			if(false === $result){
				// histo dans fichier log
				$logger = Zend_Registry::get ( "logger" );
				$logger->debug ( 'action:updatedocumentAction | controller:gestionfichier : Echec de l\'insertion du pdf dans tr_document :'.$sql);
				throw new Exception('Echec de l\'insertion du pdf en base de données, contacter l\'administrateur.');
			}
		}
	}
	
	/**
	 * Recherche du doublon du document pdf dans tr_document
	 *
	 * @param string $nomfichier
	 * @return boolean true si doublon sinon false
	 */
	private function doublonpdfAction($nomfichier){
		if(!empty($nomfichier)){
			$sql = "SELECT count(id) as nbr FROM tr_document WHERE fkClient = '".$session->ClientId."' AND
																	fkDossier = '".$session->DossierId."' AND
																	fkPersonne = '".$session->PersonneProtegeeId."' AND
																	URL_acces_doc = '".$nomfichier."'";
			$db = Zend_Db_Table_Abstract::getDefaultAdapter();
			$result = $db->fetchAll($sql);
			if(empty($result[0]['nbr'])) {
				return false; // Pas de doublon
			}
			return true;
		} else {
			// histo dans fichier log
			$logger = Zend_Registry::get ( "logger" );
			$logger->debug ( 'action:doublonpdfAction | controller:gestionfichier : erreur sur recherche du doublon :'.$sql);
			throw new Exception('Echec sur la recherche du doublon, contacter l\'administrateur.');
		}
	}
	
	/**
	 * Supprimer un document .ODT et son .PDF si il existe
	 *
	 * @return boolean true si suppression réussie
	 */
	private function supprimeAction()
	{
		$session=Zend_Registry::get('session');
		$post_iddoc = ContextsManager::getInstance()->getRequest()->getParam('iddoc');
		if(!empty($post_iddoc)){
			$db = Zend_Db_Table_Abstract::getDefaultAdapter();
			// Existence du document .odt en BDD
			$sql = "SELECT URL_acces_doc 
					FROM tr_document
					WHERE fkClient = ".$session->ClientId."
					AND fkDossier = ".$session->DossierId."
					AND Id = ".$post_iddoc;
			$result = $db->fetchAll($sql);
			if($result){
				$odt = $result[0]['URL_acces_doc'];
				$tabpdf = explode('.',$odt);
				$pdf = $tabpdf[0].'.pdf';
				// Suppression du .odt
				$sql = "DELETE FROM tr_document
						WHERE fkCLient = ".$session->ClientId."
						AND fkDossier = ".$session->DossierId."
						AND Id = ".$post_iddoc;
				$result = $db->prepare($sql)->execute();
				if(false === $result){
					// histo dans fichier log
					$logger = Zend_Registry::get ( "logger" );
					$logger->debug ( 'action:supprime | controller:gestionfichier : Echec de la suppression du document .ODT :'.$sql);
					throw new Exception('Echec de la suppression du document .ODT, contacter l\'administrateur.');
				}
				// Suppression du document .ODT du serveur
//				umask(0000);
//				chmod($odt,0777);
//Zend_debug::dump($odt);die();
				$ret = unlink($odt);
				if(false === $ret){
					// histo dans fichier log
					$logger = Zend_Registry::get ( "logger" );
					$logger->debug ( 'action:supprime | controller:gestionfichier : Echec de la suppression du document .ODT du serveur : '.$odt);
					throw new Exception('Echec de la suppression du document .ODT du serveur, contacter l\'administrateur :'.$odt);
				}
				// Existence du document version .pdf
				$sql = "SELECT Id
						FROM tr_document
						WHERE fkClient = ".$session->ClientId."
						AND fkDossier = ".$session->DossierId."
						AND URL_acces_doc = '".$pdf."'";
				$result = $db->fetchAll($sql);

				if($result){
					// Suppression du document .pdf
					$sql = "DELETE FROM tr_document
							WHERE fkClient = ".$session->ClientId."
							AND fkDossier = ".$session->DossierId."
							AND Id = ".$result[0]['Id'];
					$result = $db->prepare($sql)->execute();
					if(false === $result){
						// histo dans fichier log
						$logger = Zend_Registry::get ( "logger" );
						$logger->debug ( 'action:supprime | controller:gestionfichier : Echec de la suppression du document .PDF :'.$sql);
						throw new Exception('Echec de la suppression du document .PDF, contacter l\'administrateur.');
					}
					// Suppression du document .PDF du serveur
//					umask(0000);
//					chmod($odt,0777);
					$ret = unlink($pdf);
					if(false === $ret){
						// histo dans fichier log
						$logger = Zend_Registry::get ( "logger" );
						$logger->debug ( 'action:supprime | controller:gestionfichier : Echec de la suppression du document .PDF du serveur');
						throw new Exception('Echec de la suppression du document .PDF du serveur, contacter l\'administrateur.');
					}
					return true;
				}
				return true;
			} else {
				// histo dans fichier log
				$logger = Zend_Registry::get ( "logger" );
				$logger->debug ( 'action:supprime | controller:gestionfichier : Pas de document corresondant à cet identifiant :'.$sql);
				throw new Exception('Pas de document correspondant à cet identifiant, contacter l\'administrateur.');
			}
		} else {
			// histo dans fichier log
			$logger = Zend_Registry::get ( "logger" );
			$logger->debug ( 'action:supprime | controller:gestionfichier : Echec sur la réception du POST[\'iddoc\']');
			throw new Exception('Erreur sur la réception du POST[\'iddoc\']');
		}
	}

	public function gencerfaAction()
	{
		$session=Zend_Registry::get('session');
		$registry = Zend_Registry::getInstance();
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$logger= $registry->get('logger');
		$cheminpdf = root_doc_client.$session->ClientId.DIRECTORY_SEPARATOR;	

		$requete = "SELECT xNature
											, Courrier_xModele
											, URL_acces_doc
          FROM tr_document
          WHERE fkClient = ".$_SESSION["EGD"]["ClientId"]." AND Id=".$_SESSION["EGD"]["DocumentId"] ;
    	$DocxNature = $db->fetchAll($requete);

		$nomdoc = $DocxNature[0]["URL_acces_doc"];
		$table="fill_".strtolower($DocxNature[0]["Courrier_xModele"]);

		$requete="SELECT * FROM ".$table."
								  WHERE fkClient =".$_SESSION["EGD"]["ClientId"]." AND Id = ".$_SESSION["EGD"]["DocumentId"];
			
		$Info = $db->fetchAll($requete);
		$data= $Info[0]["data"];

		$data= iconv("UTF-8", "Windows-1252",$data);
		$fdfFile = $cheminpdf.$_SESSION["EGD"]["ClientId"].'_'.$_SESSION["EGD"]["DocumentId"].'.fdf'; // Chemin et nom du fichier FDF
		file_put_contents($fdfFile, $data);
		$cmd1 = 'pdftk /home/taq-portail/fichier_client/modeles/0/'.$DocxNature[0]["Courrier_xModele"].'.pdf fill_form '.$fdfFile.' output '.$nomdoc;
		exec($cmd1);
		unlink($fdfFile);

		$data = filesize($nomdoc);
			$taille = 'NULL';
			if(false !== $data)
			{
			$taille = (int)round($data/1024.2);
			}

			$nombre_page = $this->retourneNombrePagePdf($nomdoc);
			$requete = "UPDATE tr_document 
						SET TailleFichier =".$taille."
							,NbPages = ".$nombre_page."
							,xFormatFichier = 'pdf'
          				WHERE fkClient = ".$_SESSION["EGD"]["ClientId"]." AND Id=".$_SESSION["EGD"]["DocumentId"] ;
    		$resultat = $db->fetchAll($requete);

			$xmlfin = base64_encode(urlencode('TRANS:DossierMP?SESSION_ProcessName=/act_DcCerfa_List'));
      		$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
	}

	private function retourneNombrePagePdf ( $f )
	{
		$handle = @fopen($f, "r");
		if ($handle) 
		{
		while (!feof($handle)) 
		{
			$buffer = fgets($handle, 4096);
			if( preg_match("/Type\s*\/Page[^s]/", $buffer) )
			{
			++$i;
			}
		}
		fclose($handle);
		}
		$i = 0+$i;
		return $i;
	}
}
?>