<?php

/**
 * DossierCaracteristiquesController
 * 
 * @author
 * @version 
 */

require_once 'Zend/Controller/Action.php';

class DossierController extends Zend_Controller_Action 
{
	/**
	 * The default action - show the home page
	 */
	public function indexAction() 
	{
		$session=Zend_Registry::get('session');
		// On enl�ve les variable de session contenant les liens vers les menus
		unset($session->actionEnCours);
		unset($session->nouvellesActions);
		unset($session->dossiers);
		unset($session->archives);
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$frontController = Zend_Controller_Front::getInstance(); 

		// Change to 'production' parameter under production environemtn
		$frontController->registerPlugin(new Initializer('dev'));
		//Zend_debug::dump($this->dbConfig->db->params->host);die();
		
		
		
		$liensUtiles = array(
					/*array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet'),
					array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet')*/
				);
		$this->view->liensUtiles = $liensUtiles;
		$this->view->title = "Etape 4";
		$this->_helper->layout->setLayout('dossier');
	}
	
	public function sqlAction()
	{
		//$userId = new Zend_Session_Namespace("userId");
		$session=Zend_Registry::get('session');
		$PatImmobilier = 0;
        $PatValeursMobilieres = 0;
        $PatPartsSociales = 0;
        $PatVehicule = 0;
        $PatObjPrecieux = 0;
		$PatAucun = 0;
        $FamPereDecede = 0;
        $FamMereDecedee = 0;
		$tableau_patrimoine = ContextsManager::getInstance()->getRequest()->getParam('patrimoine');
		if (!empty($tableau_patrimoine))
		{
			$nombre_item = count($tableau_patrimoine);
	
			for ($i=0; $i<$nombre_item;$i++)
			{
				if($tableau_patrimoine[$i]=="aucun")
				{
					$PatAucun = 1;
				}
				if($tableau_patrimoine[$i]=="biens")
				{
					$PatImmobilier = 1;
				}
				if($tableau_patrimoine[$i]=="valeurs")
				{
					$PatValeursMobilieres = 1;
				}
				if($tableau_patrimoine[$i]=="parts")
				{
					$PatPartsSociales = 1;
				}
				if($tableau_patrimoine[$i]=="vehicules")
				{
					$PatVehicule = 1;
				}
				if($tableau_patrimoine[$i]=="precieux")
				{
					$PatObjPrecieux = 1;
				}
				
			}
		}
		$tableau_deces = ContextsManager::getInstance()->getRequest()->getParam('deces');
		if (!empty($tableau_deces))
		{
			$nombre_item = count($tableau_deces);
			for ($i=0; $i<$nombre_item;$i++)
			{
				if($tableau_deces[$i]=="pere")
				{
					$FamPereDecede = 1;
				}
				if($tableau_deces[$i]=="mere")
				{
					$FamMereDecedee = 1;
				}
			}
		}
		// on récupère les post et si vide on met 'NULL' sinon on force la conversion du post en int
		$post_fraterie = ContextsManager::getInstance()->getRequest()->getParam('fraterie',0);
		$post_fraterie = $post_fraterie == ''?'NULL':(int)$post_fraterie;
		$post_enfants = ContextsManager::getInstance()->getRequest()->getParam('enfants',0);
		$post_enfants = $post_enfants == ''?'NULL':(int)$post_enfants;
		$post_petitsenfants = ContextsManager::getInstance()->getRequest()->getParam('petitsenfants',0);
		$post_petitsenfants = $post_petitsenfants == ''?'NULL':(int)$post_petitsenfants;
		//var_dump($this->getRequest()->getParam('petitsenfants',0));die();
		$value ="@xml";
		if(!empty($session->DossierId))
		{
			$dossierId = $session->DossierId;
		}
		else
		{
			$dossierId = $session->ctx_NumDossierAffecte;
		}
		$post_situationProf = ContextsManager::getInstance()->getRequest()->getParam('situationProf');
		$post_logement = ContextsManager::getInstance()->getRequest()->getParam('logement');
		$post_situationMar = (strpos($session->Options, 'MINEUR')) ? 0 : ContextsManager::getInstance()->getRequest()->getParam('situationMar');
		
		$sql = "call PS_Dossier_caracteristiques_Update_Val_v02( "
			  .$session->UserId.", "
			  .$session->ClientId.", "
			  .$dossierId.", @xml,"
			  .$post_situationProf.", "
			  .$post_logement.", "
			  .$PatAucun.", "
			  .$PatImmobilier.", "
        	  .$PatValeursMobilieres.", "
        	  .$PatPartsSociales.", "
        	  .$PatVehicule.", "
        	  .$PatObjPrecieux.", "
        	  .$post_situationMar.", "
        	  .$FamPereDecede.", "
        	  .$FamMereDecedee.", "
        	  .$post_fraterie.", "
        	  .$post_enfants.", "
        	  .$post_petitsenfants.");SELECT @xml;";
		
		//$sql = utf8_encode($sql);
		//die($sql);
		
		$registry = Zend_Registry::getInstance();
		$dbConfig = $registry->get('dbConfig');
		
		$mysqli = new mysqli($dbConfig->db->params->host,
							$dbConfig->db->params->username,
							$dbConfig->db->params->password,
							$dbConfig->db->params->dbname)or die ('Error connecting to mysql: ' . mysqli_error($mysqli));

		// Passage en UTF8 des infos
		$requeteInit="SET NAMES UTF8;";
		$mysqli->multi_query($requeteInit);		
		
		$res = $mysqli->multi_query($sql);
	
		if( $res ) 
		{
			$results = 0;
			do 
			{
				// Explication : (par convention du projet TUTELLE, ie une P.S. renvoie 1 OUT qui est le xml)
				// La multi query effectuée est :
				// 1° un appel à la procédure stockée : ne renvoie rien
				// 2° un appel au select pour récupérer le OUT de la proc stock.
				//
				// donc le premier passage $mysqli->store_result() vaut FALSE
				// au deuxième passage $mysqli->store_result() vaut TRUE, et sa valeur est le contexte XML de sortie de la proc. stock.
				
				if ($result = $mysqli->store_result()) 
				{
					
					// Fonctionnement en sachant que seul du xml est retourné
					$xml = $result->fetch_row(); 
					$result->free();
					//Zend_debug::dump($xml);die();
					if($xml[0]=="<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>")
					{
						$this->_forward("index","accueil");
					}
					

				}
			} 
			while($mysqli->next_result());
			
		} 
		else 
		{
			throw new Exception("Erreur d'appel à la fonction");
		}
		$mysqli->close();
		$adresse = adresseEgd;
			//$adresse .= "/egd_pilote/public/index/index/xml";
		$dossiernumero = base64_encode('DossierNumero');
		$dossierId64 = base64_encode($session->PersonneProtegeeId);
		// Recherche du noeud suivant
		$actionCliquee = $session->actionCliquee;
		if(empty($actionCliquee))
		{
			$postSubmit = ContextsManager::getInstance()->getRequest()->getParam('submitSauver_dossier_caracteristiques');
			if(!empty($postSubmit))
			{
				$actionCliquee = "Valider";
			}
		}
		if($actionCliquee == "Sauver")
		{
			$actionCliquee = "Valider";
		}
		$processName = $session->ProcessName;
		if(empty($processName))
		{
			$processName='NULL';
		}
		else
		{
			$processName="'".$processName."'";
		}
		$actionName = $session->ActionName;
		if(empty($actionName))
		{
			$actionName='NULL';
		}
		else
		{
			$actionName="'".$actionName."'";
		}
		$select = "SELECT BPM_NoeudSuivant (".$session->UserId
										 .",".$session->ClientId
										 .",".$session->DossierId
										 .",".$processName
										 .",".$actionName
										 .",'".$actionCliquee."') AS retour";
		$logger = Zend_Registry::get('logger');
		$logger->debug("Appel au BPM = $select");								 
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$result = $db->fetchAll($select);
		$xmlInfo = "";
		foreach($result AS $donnees)
		{
			if(!empty($donnees['retour']))
			{
				$string = '<?xml version="1.0"?>'.$donnees['retour'];
				$xmlInfo = simplexml_load_string($string);
			}	
		}
		
		if(!empty($xmlInfo))	
		{										
			$flagOK = 0;
			foreach ($xmlInfo->param as $param) 
			{
				$paramName = (string)$param->paramName;
				$paramValue = (string)$param->paramValue;
				if($paramName=="app_code_retour")
				{
					if($paramValue != "001" && $flagOK == 0)
					{
						throw new Error("Erreur de traitement du fil d'Ariane");
					}
					$flagOK = 1;
				}
				if($paramName=="xDeplacementType")
				{
					$session->modeDeplacement = $paramValue;
				}
				if($paramName=="xProcessSuivant")
				{
					$session->ProcessName = $paramValue;
				}
				if($paramName=="xActionSuivante")
				{
					$session->ActionName = $paramValue;
				}
			}
		}
		unset($session->actionCliquee);
		if(strpos($session->Options, 'MINEUR'))
			$this->getHelper('redirector')->gotoSimpleAndExit('mineur', 'protege',null,array($dossiernumero=>$dossierId64));
		else
			$this->getHelper('redirector')->gotoSimpleAndExit('index', 'protege',null,array($dossiernumero=>$dossierId64));
	}
	
	public function modificationAction()
	{
		$session=Zend_Registry::get('session');
		$requete = "SELECT  xSitProfession , xSitLogement  , PatAucun, PatImmo  , PatValMob  , PatPartsSociales  , PatVehicule , PatObjPrecieux , xSitMaritale  , 
		FamPereDecede , FamMereDecedee  , FamNbFratrie  , FamNbEnfants , FamNbPetitsEnfants  FROM do_dossier WHERE Id = ".$session->DossierId;
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$result = $db->fetchAll($requete);
		if(!empty($result))
		{
			foreach($result AS $donnee)
			{
				
				$xSitProfession = $donnee['xSitProfession'];
				$xSitLogement = $donnee['xSitLogement'];
				$PatAucun = $donnee['PatAucun'];
				$PatImmo = $donnee['PatImmo'];
				$PatValMob = $donnee['PatValMob'];
				$PatPartsSociales = $donnee['PatPartsSociales'];
				$PatVehicule = $donnee['PatVehicule'];
				$PatObjPrecieux = $donnee['PatObjPrecieux'];
				$xSitMaritale = $donnee['xSitMaritale'];
				$FamPereDecede = $donnee['FamPereDecede'];
				$FamMereDecedee = $donnee['FamMereDecedee'];
				$FamNbFratrie = $donnee['FamNbFratrie'];
				$FamNbEnfants = $donnee['FamNbEnfants'];
				$FamNbPetitsEnfants = $donnee['FamNbPetitsEnfants'];				
			}
		}
		$layout= Zend_Layout::getMVCInstance();
		$layout->assign('xSitProfession', $xSitProfession);
		$layout->assign('xSitLogement', $xSitLogement);
		$layout->assign('PatAucun', $PatAucun);
		$layout->assign('PatImmo', $PatImmo);
		$layout->assign('PatValMob', $PatValMob);
		$layout->assign('PatPartsSociales', $PatPartsSociales);
		$layout->assign('PatVehicule', $PatVehicule);
		$layout->assign('PatObjPrecieux', $PatObjPrecieux);
		$layout->assign('xSitMaritale', $xSitMaritale);
		$layout->assign('FamPereDecede', $FamPereDecede);
		$layout->assign('FamMereDecedee', $FamMereDecedee);
		$layout->assign('FamNbFratrie', $FamNbFratrie);
		$layout->assign('FamNbEnfants', $FamNbEnfants);
		$layout->assign('FamNbPetitsEnfants', $FamNbPetitsEnfants);
		
		$liensUtiles = array(
					//array('url' => '#', 'libelle' => 'Lorem ipsum'),
					//array('url' => '#', 'libelle' => 'Dolor sit amet'),
					//array('url' => '#', 'libelle' => 'Lorem ipsum'),
					//array('url' => '#', 'libelle' => 'Dolor sit amet')
				);
		$this->view->liensUtiles = $liensUtiles;
		
		$this->view->title = "Modification des informations";

		$this->_helper->layout->setLayout('dossier');
	}

	public function modificationmineurAction()
	{
		$session=Zend_Registry::get('session');
		$requete = "SELECT  xSitProfession , xSitLogement  , PatAucun, PatImmo  , PatValMob  , PatPartsSociales  , PatVehicule , PatObjPrecieux , 
		FamPereDecede , FamMereDecedee  , FamNbFratrie  , FamNbEnfants FROM do_dossier WHERE Id = ".$session->DossierId;
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$result = $db->fetchAll($requete);
		if(!empty($result))
		{
			foreach($result AS $donnee)
			{
				
				$xSitProfession = $donnee['xSitProfession'];
				$xSitLogement = $donnee['xSitLogement'];
				$PatAucun = $donnee['PatAucun'];
				$PatImmo = $donnee['PatImmo'];
				$PatValMob = $donnee['PatValMob'];
				$PatPartsSociales = $donnee['PatPartsSociales'];
				$PatVehicule = $donnee['PatVehicule'];
				$PatObjPrecieux = $donnee['PatObjPrecieux'];
				$FamPereDecede = $donnee['FamPereDecede'];
				$FamMereDecedee = $donnee['FamMereDecedee'];
				$FamNbFratrie = $donnee['FamNbFratrie'];
				$FamNbEnfants = $donnee['FamNbEnfants'];		
			}
		}
		$layout= Zend_Layout::getMVCInstance();
		$layout->assign('xSitProfession', $xSitProfession);
		$layout->assign('xSitLogement', $xSitLogement);
		$layout->assign('PatAucun', $PatAucun);
		$layout->assign('PatImmo', $PatImmo);
		$layout->assign('PatValMob', $PatValMob);
		$layout->assign('PatPartsSociales', $PatPartsSociales);
		$layout->assign('PatVehicule', $PatVehicule);
		$layout->assign('PatObjPrecieux', $PatObjPrecieux);
		$layout->assign('FamPereDecede', $FamPereDecede);
		$layout->assign('FamMereDecedee', $FamMereDecedee);
		$layout->assign('FamNbFratrie', $FamNbFratrie);
		$layout->assign('FamNbEnfants', $FamNbEnfants);
		
		$liensUtiles = array(
					//array('url' => '#', 'libelle' => 'Lorem ipsum'),
					//array('url' => '#', 'libelle' => 'Dolor sit amet'),
					//array('url' => '#', 'libelle' => 'Lorem ipsum'),
					//array('url' => '#', 'libelle' => 'Dolor sit amet')
				);
		$this->view->liensUtiles = $liensUtiles;
		
		$this->view->title = "Modification des informations";

		$this->_helper->layout->setLayout('dossiermineur');
	}

}
?>