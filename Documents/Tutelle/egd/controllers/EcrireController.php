<?php
/**
 * EcrireProcheController
 * 
 * @author
 * @version 
 */

require_once 'Zend/Controller/Action.php';

class EcrireController extends Zend_Controller_Action {
	
	
	/**
	 * Fonction par défaut
	 *
	 */
	public function indexAction() 
	{
		$session=Zend_Registry::get('session');

		// On enlève les variable de session contenant les liens vers les menus
		unset($session->actionEnCours);
		unset($session->nouvellesActions);
		unset($session->dossiers);
		unset($session->archives);
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
      // LCH 12/09/2012 : modif pour pb de perf
      // AVANT :
      // $sql = "SELECT Identite FROM `synt_dossier` WHERE `PersonneId` = ".$session->PersonneProtegeeId ." LIMIT 1";
      // APRES :
      $sql = "SELECT Denomination_PN AS Identite FROM peprotegee_completeread WHERE fkClient=".$session->ClientId." AND Id=".$session->PersonneProtegeeId;
		$result = $db->fetchAll($sql);
		$identite = $result[0]["Identite"];
		
		// DEBUT FIL D'ARIANE
		$ariane = array(
					array('url' => $this->view->baseUrl(), 'libelle' => 'Accueil'),
					array('url' => $this->view->baseUrl()."/protege/", 'libelle' => utf8_encode($identite)),
					array('url' => '', 'libelle' => 'Ecrire à un proche'));
		$this->view->ariane = $ariane;
		// FIN FIL D'ARIANE
		
		$liensUtiles = array(
					/*array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet'),
					array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet')*/
				);
		$this->view->liensUtiles = $liensUtiles;
		$this->view->title = "Ecrire à un proche";
		$tableau = array();
	
		$tableau[] = array("url"=>array('controller'=>"ecrire",'action'=>"index"), "libelle"=>"Ecrire à un proche");
		$tableau[] = array("url"=>"test", "libelle"=>"Ajouter un proche");
		$session->nouvellesActions=$tableau;
		$tableau = array();
		$tableau[] = array("url"=>"#", "libelle"=>"Famille");
		$tableau[] = array("url"=>"#", "libelle"=>"Mère");
		$session->dossiers=$tableau;
		$session->titremenu ="Contacts proches";
		
		//Recherche d'une adresse de compte client pour le protégé courant
		$config = $db->getConfig();
		$dbecommerce = $config ["dbnameecommerce"];
		$dbjoomla = $config ["dbusersjoomla"];
		$sqlEmetteur = "SELECT cc.adr_id, civilite, name, firstname, adr_adresse1, adr_adresse2, adr_adresse3, adr_adresse4, adr_ville, adr_code_postal, adr_nom_pays 
						FROM `".$dbecommerce."`.compte_client cc 
						LEFT JOIN `".$dbecommerce."`.adresse a ON a.adr_id=cc.adr_id 
						LEFT JOIN `".$dbecommerce."`.utilisateur u 
						LEFT JOIN `".$dbjoomla."`.jos_users ju 
							ON ju.id = u.jos_users_id
						ON u.ccl_id=cc.ccl_id 
						WHERE cc.ccl_id = ".$session->ClientId." LIMIT 1";
		$result = $db->fetchAll($sqlEmetteur);
		
		if(empty($result[0]['adr_id']))
		{
			$layout= Zend_Layout::getMVCInstance();
			$message = "Il n'y a pas d'adresse de compte client. Les courriers ne pourront pas être envoyés.";
			$layout->assign('noAdresse', $message);
			$session->hasAdresse = base64_encode(0);
		}
		else
		{
			
			$adresse = "";
			if(!empty($result[0]['adr_adresse1']))
			{
				$adresse .= $result[0]['adr_adresse1'];
			}
			if(!empty($result[0]['adr_adresse2']))
			{
				$adresse .= "\n".$result[0]['adr_adresse2'];
			}
			if(!empty($result[0]['adr_adresse3']))
			{
				$adresse .= "\n".$result[0]['adr_adresse3'];
			}
			if(!empty($result[0]['adr_adresse4']))
			{
				$adresse .= "\n".$result[0]['adr_adresse4'];
			}
			$adresse .= "\n".$result[0]['adr_code_postal'].' '.$result[0]['adr_ville'];
			if(!empty($result[0]['adr_nom_pays']))
			{
				$adresse .= "\n".strtoupper($result[0]['adr_nom_pays']);
			}
			if(!empty($adresse))
			{
				$nom =  $result[0]['civilite']." ".$result[0]['name']." ".$result[0]['firstname']."\n";
				//$this->hasAdresse = ;
				//$this->setParam('hasAdresse',$nom.$adresse);
				$session->hasAdresse = base64_encode($nom.$adresse);
			}
			
		}	
		$this->_helper->layout->setLayout('ecrireproche');
	}
	
	/**
	 * Affichage du formulaire pour une proposition de rendez-vous
	 *
	 */
	public function propositionrvAction() 
	{
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
      // LCH 12/09/2012 : modif pour pb de perf
      // AVANT :
      // $sql = "SELECT Identite FROM `synt_dossier` WHERE `PersonneId` = ".$session->PersonneProtegeeId ." LIMIT 1";
      // APRES :
      $sql = "SELECT Denomination_PN AS Identite FROM peprotegee_completeread WHERE fkClient=".$session->ClientId." AND Id=".$session->PersonneProtegeeId;
		$result = $db->fetchAll($sql);
		$identite = $result[0]["Identite"];
		
		// DEBUT FIL D'ARIANE
		$ariane = array(
					array('url' => $this->view->baseUrl(), 'libelle' => 'Accueil'),
					array('url' => $this->view->baseUrl()."/protege/", 'libelle' => utf8_encode($identite)),
					array('url' => $this->view->baseUrl()."/ecrire", 'libelle' => 'Ecrire à un proche'), array('url'=>'','libelle'=>'Proposition de RV')
				);
		$this->view->ariane = $ariane;
		// FIN FIL D'ARIANE
		
		$liensUtiles = array(
					/*array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet'),
					array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet')*/
				);
		$this->view->liensUtiles = $liensUtiles;
		$this->view->title = "Ecrire à un proche";
		$tableau = array();
	
		$tableau[] = array("url"=>array('controller'=>"ecrire",'action'=>"index"), "libelle"=>"Ecrire à un proche");
		$tableau[] = array("url"=>"#", "libelle"=>"Ajouter un proche");
		$session->nouvellesActions=$tableau;
		$tableau = array();
		$tableau[] = array("url"=>"#", "libelle"=>"Famille");
		$tableau[] = array("url"=>"#", "libelle"=>"Mère");
		$session->dossiers=$tableau;
		$session->titremenu ="Contacts proches";
		
		$fkClient = $session->ClientId;
		$fkDossier = $session->DossierId;
		//$PersonneProtegeeId = $session->PersonneProtegeeId;
		
		//$sql="SELECT pe_personne.ID AS id, CONCAT(xCivilite, ' ', Prenom, ' ', Nom) AS nom FROM pe_personne, v_rslienproche WHERE fkPE2='".$session->PersonneProtegeeId."' AND fkPE1=pe_personne.ID";
		$sql = "SELECT rs.fkPE1,
						rs.pe_Prenom,
						rs.pe_Nom,
						rs.pe_NomUsage,
						rs.pe_RaisonSociale,
						mm.Libelle
				FROM `rsrelationsociale_completeread` rs
				LEFT OUTER JOIN  mm_entite mm ON mm.Name = rs.xType
				WHERE fkClient = ".$session->ClientId."
				AND fkDossier = ".$session->DossierId." ORDER BY Libelle";
		$result = $db->fetchAll($sql);
		$session->selectPersonne=$result;		
		$sql="SELECT Id,Intitule, fkPers FROM tr_adresse WHERE fkClient=$fkClient AND fkDossier=$fkDossier";
		$result = $db->fetchAll($sql);
		$session->selectAdresse=$result;
		$this->_helper->layout->setLayout('ecrireprocheproposition');
	}

	/**
	 * Affichage du formulaire pour une lettre générique
	 *
	 */
	public function lettregeneriqueAction() 
	{
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
      // LCH 12/09/2012 : modif pour pb de perf
      // AVANT :
      // $sql = "SELECT Identite FROM `synt_dossier` WHERE `PersonneId` = ".$session->PersonneProtegeeId ." LIMIT 1";
      // APRES :
      $sql = "SELECT Denomination_PN AS Identite FROM peprotegee_completeread WHERE fkClient=".$session->ClientId." AND Id=".$session->PersonneProtegeeId;
		$result = $db->fetchAll($sql);
		$identite = $result[0]["Identite"];
		
		// DEBUT FIL D'ARIANE
		$ariane = array(
					array('url' => $this->view->baseUrl(), 'libelle' => 'Accueil'),
					array('url' => $this->view->baseUrl()."/protege/", 'libelle' =>$identite),
					array('url' => $this->view->baseUrl()."/ecrire", 'libelle' => 'Ecrire à un proche'),
					array('url'=>'','libelle'=>'Lettre générique'));
		$this->view->ariane = $ariane;
		// FIN FIL D'ARIANE
		
		$liensUtiles = array(
					/*array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet'),
					array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet')*/
				);
		$this->view->liensUtiles = $liensUtiles;
		$this->view->title = "Ecrire à un proche";
		$tableau = array();
	
		$tableau[] = array("url"=>array('controller'=>"ecrire",'action'=>"index"), "libelle"=>"Ecrire à un proche");
		$tableau[] = array("url"=>"#", "libelle"=>"Ajouter un proche");
		$session->nouvellesActions=$tableau;
		$tableau = array();
		$tableau[] = array("url"=>"#", "libelle"=>"Famille");
		$tableau[] = array("url"=>"#", "libelle"=>"Mère");
		$session->dossiers=$tableau;
		$session->titremenu ="Contacts proches";
		
		//$sql="SELECT pp.ID AS id,   FROM pe_personne pp, v_rslienproche WHERE fkPE2='".$session->PersonneProtegeeId."' AND fkPE1=pp.ID";		
		$sql = "SELECT rs.fkPE1,
						rs.pe_Prenom,
						rs.pe_Nom,
						rs.pe_NomUsage,
						rs.pe_RaisonSociale,
						mm.Libelle
				FROM `rsrelationsociale_completeread` rs
				LEFT OUTER JOIN  mm_entite mm ON mm.Name = rs.xType
				WHERE fkClient = ".$session->ClientId."
				AND fkDossier = ".$session->DossierId." ORDER BY Libelle";
		$result = $db->fetchAll($sql);
		$session->selectPersonne=$result;		
		$fkClient = $session->ClientId;
		$fkDossier = $session->DossierId;
		$sql="SELECT Id,Intitule, fkPers FROM tr_adresse WHERE fkClient=$fkClient AND fkDossier=$fkDossier";
		$result = $db->fetchAll($sql);
		$session->selectAdresse=$result;		
		$this->_helper->layout->setLayout('lettregenerique');
	}
	
	/**
	 * Requête SQL pour une lettre générique
	 *
	 */
	public function sqlAction()
	{
		$session=Zend_Registry::get('session');
		$logger = Zend_Registry::get("logger");
		
		$fkUser = ContextsManager::getInstance()->getRequest()->getParam("destinataire");
		$fkClient = $session->ClientId;
		$fkDossier = $session->DossierId;
		$PersonneProtegeeId = $session->PersonneProtegeeId;
		$idAdresse = ContextsManager::getInstance()->getRequest()->getParam("adresse");
		$objet = ContextsManager::getInstance()->getRequest()->getParam("objet");
		$texte1 = ContextsManager::getInstance()->getRequest()->getParam("texte1");
		$texte2 = ContextsManager::getInstance()->getRequest()->getParam("texte2");
		$politesse = ContextsManager::getInstance()->getRequest()->getParam("politesse");
		$date = date("Y-m-j");
		$dateTime = $date." ".date("H:i:s");

		// Adresse destinataire
		$adresseDestinataire = retourneAdresse($idAdresse);
		
		// Adresse emetteur
		$adresseEmetteur="";
		if(base64_decode($session->hasAdresse) != 0)
		{
			$adresseEmetteur= base64_decode($session->hasAdresse);
		}
		
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();		
		$sql = "INSERT INTO  `tr_document` (
			`fkClient` ,
			`fkDossier` ,
			xType,
			`DCreation` ,
			`fkUserCreation` ,
			`fkPersonne` ,
			`Courrier_xType` ,
			`Courrier_date` ,
			`Courrier_objet` ,
			`Courrier_xformulepolitesse` ,
			`Courrier_textelibre1` ,
			`Courrier_textelibre2`,
			`emetteur` ,
			`destinataire`
		)
		VALUES (
			'".$fkClient."', '".$fkDossier."','DcCourrier' , '".$dateTime."' , '".$PersonneProtegeeId."', '".$fkUser."' ,  'generique' , '".$date."'
			, ".$db->quote($objet)." , ".$db->quote($politesse)." , ".$db->quote($texte1)." , ".$db->quote($texte2).", ".$db->quote($adresseEmetteur).", ".$db->quote($adresseDestinataire)." );";		
		//$db->beginTransaction();
		$db->prepare($sql)->execute();
		//die($sql);
		$fkClient64 = base64_encode($fkClient);
		$fkDossier64 = base64_encode($fkDossier);
		$idjoomla64 = base64_encode($session->UserId);
		// important pour le rollback transaction si erreur lors de la fusion
		$modele64 = base64_encode('TutelleEditionLettreGenerique');
	
		// Champs OBLIGATOIRES:
		$options = "FKDOSSIER=$fkDossier64&MODELE=$modele64&FKCLIENT=$fkClient64&IDJOOMLA=$idjoomla64";
		
		// Les autres champs ne sont pas obligatoire:
		$lastInsertId = $db->lastInsertId();
		if(!empty($lastInsertId))
		{
			$courId64 = base64_encode($lastInsertId);
			$options .= "&COURID=$courId64&SEQUENCE=$courId64";
		}
		if(!empty($PersonneProtegeeId))
		{
			$PersonneProtegeeId64 = base64_encode($PersonneProtegeeId);
			$options .= "&PROTID=$PersonneProtegeeId64";
		}
		if(!empty($idAdresse))
		{
			$adrId64 = base64_encode($idAdresse);
			$options .= "&DESTADID=$adrId64";
		}
		if(!empty($fkUser))
		{
			$fkUser64 = base64_encode($fkUser);
			$options .= "&DESTPPID=$adrId64";
		}
		
		// Recherche du numéro d'adresse du protégé:
		$requete = "SELECT Sous_Objet_Id
					FROM dccourrieremis_source
					WHERE Id = $lastInsertId
					AND a_xType = 'Emet_pm'
					AND Sous_Objet_xType = 'AdAdresse'
					AND fkClient = ".$fkClient."
					AND fkDossier = ".$fkDossier;
		$resultatNumAdresse = $db->fetchAll($requete);
		if($resultatNumAdresse)
		{
			$EMADID = $resultatNumAdresse[0]['Sous_Objet_Id'];
			$options .= "&EMADID=$EMADID";
		}
		
		$adresse_lien_fichier = path_fusion."?".$options;
		/*$adresse_lien_fichier = path_fusion."?FKCLIENT=$fkClient64".
					*			"&FKDOSSIER=$fkDossier64".
					*			"&PROTID=$PersonneProtegeeId64".
					*			"&MODELE=".base64_encode($modele).
								"&SEQUENCE=$courId64".
					*			"&ADRID=$adrId64".
					*			"&COURID=$courId64".
								"&MESID=".
					*			"&DESTID=$fkUser64".
								"&RACINE=".
					*			"&IDJOOMLA=$idjoomla64";*/

		$logger->debug("Demande de fusion : ".$adresse_lien_fichier);
		
		$client = new Zend_Http_Client($adresse_lien_fichier);
			
		try 
		{
			$response = $client->request();
		}
		catch (Zend_Http_Client_Exception $e)
		{
			$erreur = "Un fichier n'a pas été généré suite à l'appel de \n<<< $adresse_lien_fichier >>>...\nLa réponse du header est la suivante : \n";
			$erreur = $e->getCode() . ': ' . $e->getMessage() . "\n";
			$logger->crit($erreur);
			//$db->rollBack();
			// Suppression de l'insertion précédente
			$this->rollbackinsertfusionAction($lastInsertId,$modele);
			$adresse_redirection = dirname($_SERVER['REQUEST_URI']);
			$mess =  "<script language=\"Javascript\">alert('Une erreur est survenue lors de la création de votre fichier. Celui ci n\'a pas été créé.');document.location = \"".$adresse_redirection."\"; </script>";
			echo $mess;
			die();
		}
		
		$url = $response->getHeader('Url');
			
		if($url == "")
		{	
			//$db->rollBack();
			// Suppression de l'insertion précédente
			//$this->rollbackinsertfusionAction($lastInsertId,$modele);
			die();
			$erreur = "Un fichier n'a pas été généré suite à l'appel de \n<<< $adresse_lien_fichier >>>...\nLa réponse du header est la suivante : \n";
			$arrayHeaders = $response->getHeaders();
			foreach ($arrayHeaders as $key=>$value)
			{
				$erreur.=$key." : ".$value."\n";
			}
			$erreur .="\n et le body contient :\n".$response->getBody();
			$logger->crit($erreur);
			$adresse_redirection = dirname($_SERVER['REQUEST_URI']);
			$mess =  "<script language=\"Javascript\">alert('Une erreur est survenue, il n\'y a pas d\'adresse du document. Celui ci n\'a pas été créé.');document.location = \"".$adresse_redirection."\"; </script>";
			echo $mess;
			die();
		}

		$nomFichier = "TutelleEditionLettreGenerique_".$lastInsertId.".odt";
		
		//$config = $db->getConfig();
		//$adresseDeduite = $config ["repertoireFichiers"];
		$adresseDeduite = root_doc_client;
		if($_SERVER['HTTP_HOST'] != "localhost")
		{
			//$adresseDeduite .= "/".$session->ClientId."/";
			$adresseDeduite .= $session->ClientId."/";
		}

		$adresseAdresseTelechargement = $adresseDeduite.$nomFichier;
		
		$adresse_lien_fichier_edition = $adresse_lien_fichier."&MODIF=".base64_encode("1");
		$requeteInsertion = "UPDATE `tr_document`  SET `URL_acces_doc` = '".$adresseAdresseTelechargement."', `Url_Zoho` = '$adresse_lien_fichier_edition', `Doc_nom`='$nomFichier' WHERE `tr_document`.`Id` = ".$lastInsertId.";";

		$db->query($requeteInsertion);
		//$db->commit();
		$logger->debug("Execution de la mise à jour du document fusionné dans tr_document : ".$requeteInsertion);
		
		$session->urlZoho = $url;
		$session->nomFichierZoho= $nomFichier;
		$adresse_redirection = dirname($_SERVER['REQUEST_URI']);
		$adresse_redirection .= "/choix";		
		$echo = "<script language=\"Javascript\">document.location = \"$adresse_redirection/\"; </script>";
		echo $echo;
		die();

	}
	
	/**
	 * Requête SQL pour une proposition de rendez-vous
	 *
	 */
	public function sqlpropositionAction() {

		$session=Zend_Registry::get('session');
		$logger = Zend_Registry::get("logger");
		$fkUser = ContextsManager::getInstance()->getRequest()->getParam("destinataire");
		$fkClient = $session->ClientId;
		$fkDossier = $session->DossierId;
		$PersonneProtegeeId = $session->PersonneProtegeeId;
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$adresse = ContextsManager::getInstance()->getRequest()->getParam("adresse");
		$modeleCourrier = ContextsManager::getInstance()->getRequest()->getParam("courrier");
		if($modeleCourrier==0 || $modeleCourrier==1){
			// important pour le rollback transaction si erreur lors de la fusion
			$modele = 'TutelleEditionLettrePremierContact';
		}
		$fkClient64 = base64_encode($fkClient);
		$fkDossier64 = base64_encode($fkDossier);
		$PersonneProtegeeId64 = base64_encode($PersonneProtegeeId);
		$fkUser64 = base64_encode($fkUser);
		$adrId64 = base64_encode($adresse);	
		$date1 = ContextsManager::getInstance()->getRequest()->getParam("date1");
		$date2 = ContextsManager::getInstance()->getRequest()->getParam("date2");
		$date3 = ContextsManager::getInstance()->getRequest()->getParam("date3");
		$date4 = ContextsManager::getInstance()->getRequest()->getParam("date4");
		$objet = 'Rendez-vous';
		
		$date = date("Y-m-j");
		$dateTime = $date." ".date("H:i:s");
		
		// Adresse destinataire
		$adresseDestinataire = retourneAdresse($adresse);
		
		// Adresse emetteur
		$adresseEmetteur="";
		if(base64_decode($session->hasAdresse) !== 0)
		{
			$adresseEmetteur= base64_decode($session->hasAdresse);
		}			
		//Zend_debug::dump($this->hasAdresse);die();
		$sql = "INSERT INTO `tr_document` SET `fkClient` = ".$fkClient.",
												`fkDossier` = ".$fkDossier.",
												`xType` = 'DcCourrier' ,
												`DCreation` = NOW() ,
												`fkUserCreation` = '".$PersonneProtegeeId."',
												`fkPersonne` = '".$fkUser."',
												`Courrier_date` = '".$date."',
												`Courrier_objet` = 'Rendez-vous',
												`emetteur` = ".$db->quote(trim($adresseEmetteur)).", 
												`destinataire` = ".$db->quote(trim($adresseDestinataire));
		//$db->beginTransaction();
		$db->prepare($sql)->execute();
		
		$fkClient64 = base64_encode($fkClient);
		$fkDossier64 = base64_encode($fkDossier);
		$fkUser64 = base64_encode($fkUser);
		$idjoomla64 = base64_encode($session->UserId);
		$modele64 = base64_encode($modele);
		//$sequence64 = genererSequence();
		
		// Champs OBLIGATOIRES:
		$options = "FKDOSSIER=$fkDossier64&MODELE=$modele64&FKCLIENT=$fkClient64&IDJOOMLA=$idjoomla64";
		
		// Les autres champs ne sont pas obligatoire:
		$lastInsertId = $db->lastInsertId();
		if(!empty($lastInsertId))
		{
			$courId64 = base64_encode($lastInsertId);
			$options .= "&COURID=$courId64&SEQUENCE=$courId64";
		}
		if(!empty($PersonneProtegeeId))
		{
			$PersonneProtegeeId64 = base64_encode($PersonneProtegeeId);
			$options .= "&PROTID=$PersonneProtegeeId64";
		}
		if(!empty($idAdresse))
		{
			$adrId64 = base64_encode($idAdresse);
			$options .= "&DESTADID=$adrId64";
		}
		if(!empty($fkUser))
		{
			$fkUser64 = base64_encode($fkUser);
			$options .= "&DESTPPID=$adrId64";
		}
		
		// Recherche du numéro d'adresse du protégé:
		$requete = "SELECT Sous_Objet_Id
					FROM dccourrieremis_source
					WHERE Id = $lastInsertId
					AND a_xType = 'Emet_pm'
					AND Sous_Objet_xType = 'AdAdresse'
					AND fkClient = ".$fkClient."
					AND fkDossier = ".$fkDossier;
		$resultatNumAdresse = $db->fetchAll($requete);
		if($resultatNumAdresse)
		{
			$EMADID = $resultatNumAdresse[0]['Sous_Objet_Id'];
			$options .= "&EMADID=$EMADID";
		}
		
		$adresse_lien_fichier = path_fusion."?".$options;
		
		/*$adresse_lien_fichier = path_fusion."?FKCLIENT=$fkClient64".
							*	"&FKDOSSIER=$fkDossier64".
							*	"&PROTID=$PersonneProtegeeId64".
							*	"&MODELE=$modele64".
								"&SEQUENCE=$courId64".
							*	"&ADRID=$adrId64".
							*	"&COURID=$courId64".
							*	"&DESTID=$fkUser64".
								"&RACINE=".
							*	"&IDJOOMLA=$idjoomla64";*/
		
		$logger->debug("Demande de fusion : ".$adresse_lien_fichier);
			
		$client = new Zend_Http_Client($adresse_lien_fichier);
		try 
		{
			$response = $client->request();
		}
		catch (Zend_Http_Client_Exception $e)
		{
			$erreur = "Un fichier n'a pas été; généré suite à l'appel de \n<<< $adresse_lien_fichier >>>...\nLa réponse du header est la suivante : \n";
			$erreur = $e->getCode() . ': ' . $e->getMessage() . "\n";
			$logger->crit($erreur);
			//$db->rollBack();
			// Suppression de l'insertion précédente
			$this->rollbackinsertfusionAction($lastInsertId,$modele);			
			$adresse_redirection = dirname($_SERVER['REQUEST_URI']);
			$mess =  "<script language=\"Javascript\">alert('Une erreur est survenue lors de la création de votre fichier. Celui ci n\'a pas été créé.');document.location = \"".$adresse_redirection."\"; </script>";
			echo $mess;
			die();
		}
		
		$url = $response->getHeader('Url');

		if($url == "")
		{	
			$erreur = "Un fichier n'a pas &eacute;t&eacute; g&eacute;n&eacute;r&eacute; suite &agrave; l'appel de \n<<< $adresse_lien_fichier >>>...\nLa r&eacute;ponse du header est la suivante : \n";
			$arrayHeaders = $response->getHeaders();
			//$db->rollBack();
			// Suppression de l'insertion précédente
			$this->rollbackinsertfusionAction($lastInsertId,$modele);			
			foreach ($arrayHeaders as $key=>$value)
			{
				$erreur.=$key." : ".$value."\n";
			}
			$erreur .="\n et le body contient :\n".$response->getBody();
			$logger->crit($erreur);
			$adresse_redirection = dirname($_SERVER['REQUEST_URI']);
			$mess =  "<script language=\"Javascript\">alert('Une erreur est survenue lors de la création de votre fichier.Celui ci n\'a pas été créé.');document.location = \"".$adresse_redirection."\"; </script>";
			echo $mess;
			die();
		}
		
		// Mise à jour de la BDD avec l'url zoho, afin de la récupérer plus tard...
		$nomFichier = "TutelleEditionLettrePremierContact_".$lastInsertId.".odt";

		//$config = $db->getConfig();
		//$adresseDeduite = $config ["repertoireFichiers"];
		$adresseDeduite = root_doc_client;
		if($_SERVER['HTTP_HOST'] != "localhost")
		{
			//$adresseDeduite .= "/".$session->ClientId."/";
			$adresseDeduite .= $session->ClientId."/";
		}
		$adresseAdresseTelechargement = $adresseDeduite.$nomFichier;
		
		//die($adresseAdresseTelechargement);

		$adresse_lien_fichier_edition = $adresse_lien_fichier."&MODIF=".base64_encode("1");
		$requeteInsertion = "UPDATE `tr_document`  SET `URL_acces_doc` = ".$db->quote($adresseAdresseTelechargement).", `Url_Zoho` = ".$db->quote($adresse_lien_fichier_edition).", `Doc_nom`=".$db->quote($nomFichier)." WHERE `tr_document`.`Id` = ".$lastInsertId.";";

		$db->query($requeteInsertion);
		$logger->debug("Execution d'une requete SQL : ".$requeteInsertion);
		//$db->commit();
		$session->urlZoho = $url;
		$session->nomFichierZoho= $nomFichier;
		$adresse_redirection = dirname($_SERVER['REQUEST_URI']);
		$adresse_redirection .= "/choix";		
		$echo = "<script language=\"Javascript\">document.location = \"$adresse_redirection/\"; </script>";
		echo $echo;
		die();
	}

	/**
	 * Traitement de la page aprés l'envoi du courrier via FlyDoc
	 *
	 */
	public function choixAction()
	{
		$session=Zend_Registry::get('session');
		$url = $session->urlZoho;
		$nomfichier = $session->nomFichierZoho;
		//die($url);
		unset($session->urlZoho);
		unset($session->nomFichierZoho);
		$this->view->urlZoho = $url;
		$this->view->nomFichierZoho = $nomfichier;
		
		//  DEBUT Fil d'ariane
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
      // LCH 12/09/2012 : modif pour pb de perf
      // AVANT :
      // $sql = "SELECT Identite FROM `synt_dossier` WHERE `PersonneId` = ".$session->PersonneProtegeeId ." LIMIT 1";
      // APRES :
      $sql = "SELECT Denomination_PN AS Identite FROM peprotegee_completeread WHERE fkClient=".$session->ClientId." AND Id=".$session->PersonneProtegeeId;
		$result = $db->fetchAll($sql);
		//Zend_debug::dump($result);die();
		$identite = $result[0]["Identite"];
		$ariane = array(
					array('url' => $this->view->baseUrl(), 'libelle' => 'Accueil'),
					array('url' => $this->view->baseUrl()."/protege/", 'libelle' => $identite),
					array('url' => $this->view->baseUrl()."/listing", 'libelle' => 'Listing'),
					array('url' => '', 'libelle' => 'Envoi courrier')
				);
		$this->view->ariane = $ariane;
		// FIN fil d'ariane
		
		$this->_helper->layout->setLayout('choix');
	}
	
	/**
	 * annulation de l'insertion lors de la fusion de document
	 *
	 * @param integer $lastinsertid
	 */
	private function rollbackinsertfusionAction($lastinsertid,$modele){
		// Suppression en Bdd
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$sql = "DELETE FROM tr_document WHERE Id = ".$lastinsertid;
		$db->prepare($sql)->execute();
		// controle existence et suppression du fichier sur serveur
		$urlfichier = root_doc_client.$session->ClientId.'/'.$modele.'_'.$lastinsertid.'.odt';
		if(file_exists($urlfichier)){
			umask(0000);
			chmod($urlfichier,0777);
			unlink ($urlfichier);	
		}
	}
}

/**
 * Fonction retournant l'adresse du destinataire
 *
 * @param integer $numeroAdresse identifiant de l'adresse du compte-client
 * @return string bloc adresse du destinataire
 */
function retourneAdresse($numeroAdresse)
{
//Zend_debug::dump($numeroAdresse);die();
	$db = Zend_Db_Table_Abstract::getDefaultAdapter();	
	$sqlAdresse = "SELECT RaisonSociale,xCivilite,Prenom,Nom,NomUsage,L2_Apt_Esc Rq,L3_Residence,L4_No_Voie,L5_BP_LieuDit,CP,Localite,LibelleLong 
					FROM tr_adresse tra LEFT JOIN pe_personne pep ON pep.ID=tra.fkPers LEFT JOIN nmpaysiso n ON n.Name=tra.xPays WHERE tra.Id=$numeroAdresse;";
//Zend_debug::dump($sqlAdresse);die();
	$liste = $db->fetchAll($sqlAdresse);

	$adresse = $liste[0]['xCivilite']. ' '.$liste[0]['Prenom'].' '.$liste[0]['NomUsage'];
	if(!empty($liste[0]['Nom']))
	{
		$adresse .= ' Née '.$liste[0]['Nom'];
	}
	if(!empty($liste[0]['RaisonSociale']))
	{
		$adresse .= "\n".$liste[0]['RaisonSociale'];
	}
	if(!empty($liste[0]['L2_Apt_Esc']))
	{
		$adresse .= "\n".$liste[0]['L2_Apt_Esc'];
	}
	if(!empty($liste[0]['L3_Residence']))
	{
		$adresse .= "\n".$liste[0]['L3_Residence'];
	}
	if(!empty($liste[0]['L4_No_Voie']))
	{
		$adresse .= "\n".$liste[0]['L4_No_Voie'];
	}
	if(!empty($liste[0]['L5_BP_LieuDit']))
	{
		$adresse .= ' '.$liste[0]['L5_BP_LieuDit'];
	}
	$adresse .= "\n".$liste[0]['CP'].' '.$liste[0]['Localite'];
	if(!empty($liste[0]['LibelleLong']))
	{
		$adresse .= "\n".strtoupper($liste[0]['LibelleLong']);

	}
	return $adresse;
}
?>