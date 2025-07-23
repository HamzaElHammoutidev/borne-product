<?php
/**
 * CourrierController
 * 
 * @author
 * @version 
 */
require_once 'Zend/Controller/Action.php';

class CourrierController extends Zend_Controller_Action {
	
	/* ////////////////////////////// DEBUT TEST DU SERVICE ENVOI MAIL ///////////////////////////////////////////// */
	/*
	 * Tableau de données pour l'envoi de mail par le webservice
	 */
	private $tabmail = array ('Subject' => 'Sample eMail', 'EmailAddress' => 'pedradavid@yahoo.fr', 'Message' => 'This is a sample eMail, including one attachment', 'FromName' => 'John DOE', 'FromCompany' => 'Dummy Inc.', 'FromAddress' => 'salesdep@dummy.com', 'ToName' => 'Jay TOUCHAMPS', 'ToCompany' => 'Touchamps SA' );
	
	/**
	 *  Tableau de pièces jointes pour le mail envoyé
	 */
	private $tabmail_attach = array ();
	/* ////////////////////////////// FIN TEST DU SERVICE ENVOI MAIL ///////////////////////////////////////////// */
	
	/* ////////////////////////////// DEBUT CONNECTION DU SERVICE ///////////////////////////////////////////// */
	/*
	 * Login webservice
	 */
	private $m_Username = 'ludovic.cheval@tutelleauquotidien.fr';
	
	/*
	 * Mot de passe webservice
	 */
	private $m_Password = '8TacwR8c';
	
	/*
	 * check email status every 15 seconds
	 */
	private $m_PollingInterval = 15000;
	/* ////////////////////////////// FIN CONNECTION DU SERVICE ///////////////////////////////////////////// */
	
	/* ////////////////////////////// DEBUT PARAMETRES DU SERVICE ///////////////////////////////////////////// */
	/*
	 * Tableau de paramètres de format du courrierà envoyer via le webservice
	 */
	private $tabcourrier = array ('Subject' => 'Sample Mail On Demand', 'FromName' => 'Tutelle au quotidien', 'FromCompany' => 'Tutelle au quotidien', 'FromBlockAddress' => '', 'SenderAddress' => 'N', 'ToBlockAddress' => '', 'Color' => 'Y', 'Cover' => 'N', 'BothSided' => 'N', 'Envelop' => 'C6', 'MaxSheets' => '6', 'StampType' => 'U', 'MaxRetry' => '3', 'FromCountryCode' => 'FRANCE', 'FromStateCode' => 'FRANCE', 'ToCountryCode' => 'FRANCE');
	
	/*
	 * Tableau des pieces jointes à envoyer via le webservice(seront dans la même enveloppe)
	 */
	private $courrier_attach = array();
	
	/*
	 * Tableau de retour de la fonction Run(...) de sendmailondemand.php
	 * retournant un message et les statistique de l'envoi
	 */
	public $tabretour = array ();
	/* ////////////////////////////// DEBUT PARAMETRES DU SERVICE ///////////////////////////////////////////// */
	
	/*
	 * Identifiant d'un document
	 */
	private $iddocument = null;

	/**
	 * The default action - show the home page
	 */
	public function indexAction() {
		// TODO Auto-generated CourrierController::indexAction() default action
		$session=Zend_Registry::get('session');
		//Récupération du logger
		$logger = Zend_Registry::get("logger");
		
		//  DEBUT Fil d'ariane
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
      // LCH 12/09/2012 : modif pour pb de perf
      // AVANT :
      // $sql = "SELECT Identite FROM `synt_dossier` WHERE `PersonneId` = ".$session->PersonneProtegeeId ." LIMIT 1";
      // APRES :
      $sql = "SELECT Denomination_PN AS Identite FROM peprotegee_completeread WHERE fkClient=".$session->ClientId." AND Id=".$session->PersonneProtegeeId;
		$result = $db->fetchAll($sql);
		$identite = $result[0]["Identite"];
		$ariane = array(
					array('url' => $this->view->baseUrl(), 'libelle' => 'Accueil'),
					array('url' => $this->view->baseUrl()."/protege/", 'libelle' => $identite),
					array('url' => $this->view->baseUrl()."/listing", 'libelle' => 'Listing'),
					array('url' => '', 'libelle' => 'Envoi courrier')
				);
		$this->view->ariane = $ariane;
		// FIN fil d'ariane
		
		// Appel de l'action correspondante
		// Envoi de courrier
		$post_envoyer = ContextsManager::getInstance()->getRequest()->getParam('envoyer');
		if($post_envoyer == 'Envoyer')
		{
			$post_listeclient = ContextsManager::getInstance()->getRequest()->getParam('listeclient');
			try {
				if(!empty($post_listeclient)){
					// Chargement en session de la liste des pièces jointes au document à envoyer
					$session->client_piece_jointe = array();
					foreach ($post_listeclient as $val){
						if(!in_array($val,$session->client_piece_jointe)){
							array_push($session->client_piece_jointe,$val);
						}
					}
				}
				// Commande de l'envoi de courrier
				$ret = false;
				$ret = $this->commandecourrierAction();
				// Génération du courrier
				if(true === $ret){
					$logger = Zend_Registry::get("logger");
					$logger->debug ( 'action:index | controller:Courrier : commandecourrier passée dans indexcontroller()');
					// Envoi du courrier via Flydoc
					$ret = $this->gencourrierAction();
				} else {
					$logger = Zend_Registry::get("logger");
					$logger->debug ( 'action:index | controller:Courrier : False sur le retour de  commandecourrierAction() dans indexcontroller()');
					throw new Exception('Echec sur la commande de l\'envoi du courrier, contacter l\'administrateur');
				}
				// suppression de la session des pieces jointes du client pour cet envoi
				unset($session->client_piece_jointe);
			} catch (Error $e){
				$logger = Zend_Registry::get("logger");
				$logger->debug ( 'action:index | controller:Courrier : erreur sur gencourrierAction() dans indexcontroller()');
				$e->errorAction();
			}
			// Facturation de l'envoi de courrier
			// Contrôle de la variable $ret pour facturation
			if(true === $ret){
				try {
					$ret = $this->facturercourrierAction();
					if(true === $ret){
						$logger = Zend_Registry::get("logger");
						$logger->debug ( 'action:index | controller:Courrier : Facturation de l\'envoi de courrier');
					} else {
						$logger = Zend_Registry::get("logger");
						$logger->debug ( 'action:index | controller:Courrier : Echec sur facturercourrierAction() dans indexcontroller()');
						throw new Exception('Echec sur facturercourrierAction(), contacter l\'administrateur');
					}
				} catch (Exception $e){
					$logger = Zend_Registry::get("logger");
					$logger->debug ( 'action:index | controller:Courrier : erreur sur facturercourrierAction() dans indexcontroller()');
					$e->errorAction();
				}
			}
		}
		// Annulation du courrier
		$post_annuler = ContextsManager::getInstance()->getRequest()->getParam('annuler');
		if($post_annuler == 'Annuler')
		{
			// suppression de la session des pieces jointes du client pour cet envoi
			unset($session->client_piece_jointe);
			$logger = Zend_Registry::get("logger");
			$logger->debug ( 'action:index | controller:Courrier : Annulation de l\'envoi de courrier dans indexcontroller()');
			$this->getHelper('redirector')->gotoSimpleAndExit('index', 'listing');
		}
		// Téléchargement de pièces jointes
		if(!empty($_FILES['upjointe']) && !empty($_FILES['upjointe']['name']) && !empty($_FILES['upjointe']['tmp_name']))
		{
			try {
				$this->upjointeAction();
			} catch (Error $e){
				$logger = Zend_Registry::get("logger");
				$logger->debug ( 'action:index | controller:Courrier : erreur sur upjointeAction()');
				$e->erroraction();
			}
		}
		
		// Affichage
		$this->_helper->layout->setLayout ( 'courrier' );
	}
	
	/**
	 * appel du webservice FlyDoc pour l'envoi de courrier
	 *
	 */
	private function gencourrierAction(){
		
		$session=Zend_Registry::get('session');
		
		//Récupération du logger
		$logger = Zend_Registry::get("logger");
		
		//  DEBUT Fil d'ariane
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
      // LCH 12/09/2012 : modif pour pb de perf
      // AVANT :
      // $sql = "SELECT Identite FROM `synt_dossier` WHERE `PersonneId` = ".$session->PersonneProtegeeId ." LIMIT 1";
      // APRES :
      $sql = "SELECT Denomination_PN AS Identite FROM peprotegee_completeread WHERE fkClient=".$session->ClientId." AND Id=".$session->PersonneProtegeeId;
		$result = $db->fetchAll($sql);
		$identite = $result[0]["Identite"];
		$ariane = array(
					array('url' => $this->view->baseUrl(), 'libelle' => 'Accueil'),
					array('url' => $this->view->baseUrl()."/protege/", 'libelle' => $identite),
					array('url' => $this->view->baseUrl()."/listing", 'libelle' => 'Listing'),
					array('url' => '', 'libelle' => 'Envoi courrier')
				);
		$this->view->ariane = $ariane;
		// FIN fil d'ariane
		
		// Envoi de email via le webservice (MODE TEST)
//		$mail = false;
//		if (true === $mail) {
//			// Ajout aux pièces jointes $session->client_piece_jointe
//			if(!empty($session->client_piece_jointe)){
//				foreach ($session->client_piece_jointe as $val){
//					if(!in_array($val,$this->tabmail_attach)){
//						array_push($this->tabmail_attach,$val);
//					}
//				}
//			}
//			// Webservice envoi de email
//			require_once (path_webservice.'sendsmtp.php');
//Zend_debug::dump($message);die();
//
//			if(!empty($message)){
//				$tabretour = array('shortstatus'=>'999',
//						'completiondatetime'=>'2009-02-6 00:00:00',
//						'costfull'=>3.5,
//						'envelopused'=>'C4',
//						'fromblockaddressoriginal'=>$message,
//						'mspfoldeddatetime'=>'2009-02-06 00:00:00',
//						'mspprinteddatetime'=>'2009-02-06 00:00:00',
//						'mspstamptypefinal'=> 'ok',
//						'nbblankpages'=>1,
//						'productiondate'=>'2009-02-06 00:00:00',
//						'registerednumber'=> '200',
//						'returnedmaildate'=>'2009-02-06 00:00:00',
//						'toblockaddressoriginal'=>'david 21 rue verte 75001 PARIS');
//
//				if(!empty($tabretour) && is_array($tabretour)) {
//					// Sauvegarde des données de retour de fonction
//					$db = Zend_Registry::getInstance()->get('db');
//					$sql = "INSERT INTO histo_courrier 
//							SET id_doc = ".$session->DocumentId.",
//								id_client = ".$session->ClientId.",
//								id_dossier = ".$session->DossierId.",
//								id_personne = ".$session->PersonneProtegeeId.",
//								shortstatus = ".$db->quote($tabretour['shortstatus']).",
//								completiondatetime = ".$db->quote($tabretour['completiondatetime']).",
//								costfull = ".$tabretour['costfull'].",
//								envelopused = ".$db->quote($tabretour['envelopused']).",
//								fromblockaddressoriginal = ".$db->quote($tabretour['fromblockaddressoriginal']).",
//								mspfoldeddatetime = ".$db->quote($tabretour['mspfoldeddatetime']).",
//								mspprinteddatetime = ".$db->quote($tabretour['mspprinteddatetime']).",
//								mspstamptypefinal = ".$db->quote($tabretour['mspstamptypefinal']).",
//								nbblankpages = ".$tabretour['nbblankpages'].",
//								productiondate = ".$db->quote($tabretour['productiondate']).",
//								registerednumber = ".$db->quote($tabretour['registerednumber']).",
//								returnedmaildate = ".$db->quote($tabretour['returnedmaildate']).",
//								toblockaddressoriginal = ".$db->quote($tabretour['toblockaddressoriginal'])."";
//					$db = Zend_Registry::getInstance()->get('db');
//					$result = $db->prepare($sql)->execute();
//					
//					$this->view->retourcourrier = $message;
//					$this->_helper->layout->setLayout ( 'courrier');
//				} else {
//					$logger = Zend_Registry::get("logger");
//					$logger->debug ( 'action : gencourrierAction | controller : courrier : Erreur sur insertion dans histo_courrier'.$sq);
//					$this->_forward('index', 'listing');
//				}
//			}
//		}
		
		// ENVOI de courrier via le webservice
		$courrier = true;
		if (true === $courrier) {
					
			// Requête de récupération des données utiles
			$requete = "SELECT d.emetteur,d.destinataire,d.Doc_nom,d.URL_acces_doc FROM tr_document d WHERE d.Id = " . $session->DocumentId . " AND fkClient = " . $session->ClientId . " AND fkDossier = " . $session->DossierId . " AND fkUserCreation  = " . $session->PersonneProtegeeId . ";";
			$db = Zend_Registry::getInstance ()->get( 'db' );
			$resultat = $db->fetchAll ( $requete );
			// et rassembler les données dans le tableau $tares
			$tabres = array();
			foreach($resultat[0] as $k => $v){
				$tabres[$k] = $v;
			}
			if(empty($resultat[0]['emetteur'])){
				// Pas emetteur, on va le cherche dans ecommerce.compte_client et ecommerce.adresse
				$db = Zend_Db_Table_Abstract::getDefaultAdapter();
				$config = $db->getConfig('dbSection');
				$dbecommerce = $config ["dbnameecommerce"];
				$sql = "SELECT a.adr_adresse1,adr_adresse2,adr_adresse3,adr_adresse4,adr_ville,adr_code_postal,adr_nom_pays FROM `".$dbecommerce."`.adresse a,`".$dbecommerce."`.compte_client c WHERE c.adr_id = a.adr_id AND c.ccl_id = " . $session->ClientId;
				$result = $db->fetchAll($sql);
				// Formatage du bloc adresse de l'expéditeur
				$addexpe = '';
				if($result){
					$addexpe .= trim(stripslashes($result[0]['adr_adresse1']));
					if(!empty($result[0]['adr_adresse2'])){
						$addexpe .= "\n".stripslashes($result[0]['adr_adresse2']);
					}
					if(!empty($result[0]['adr_adresse3'])){
						$addexpe .= "\n".stripslashes($result[0]['adr_adresse3']);
					}
					if(!empty($result[0]['adr_adresse4'])){
						$addexpe .= "\n".stripslashes($result[0]['adr_adresse4']);
					}
					if(!empty($result[0]['adr_code_postal'])){
						$addexpe .= "\n".stripslashes($result[0]['adr_code_postal']."  ".strtoupper($result[0]['adr_ville']));
					}
					if(!empty($result[0]['adr_nom_pays'])){
						$addexpe .= "\n".strtoupper(stripslashes($result[0]['adr_nom_pays']));
					}
					// mise à jour de tabres
					$tabres['emetteur'] = $addexpe;
				}
			}
		
			// Coordonnées
			$this->tabcourrier ['FromBlockAddress'] = trim($tabres['emetteur']);
			$this->tabcourrier ['ToBlockAddress'] = trim($tabres['destinataire']);
				
			// Document(s)
			if (! empty ( $tabres['URL_acces_doc'] )) {
				// Recherche du pdf pour envoi du courrier
				$tabpdf = explode('.',$tabres['URL_acces_doc']);
				$pdf = $tabpdf[0].".pdf";
				array_push($this->courrier_attach, $pdf);
				// Ajout aux pièces jointes $session->client_piece_jointe
				if(!empty($session->client_piece_jointe)){
					foreach ($session->client_piece_jointe as $val){
						if(!in_array($val,$this->courrier_attach)){
							array_push($this->courrier_attach,$val);
						}
					}
				}				

//$tabretour = array('message' => 'success'); // MODE TEST DEV DEBUG			
				// Envoi du courrier / appel du webservice
				require_once (path_webservice.'sendmailondemand.php');
				$tabretour = RunWebService($this->m_Username, $this->m_Password, $this->tabcourrier,$this->courrier_attach);
				if (! empty ( $tabretour ) && is_array ( $tabretour )) {
					// Sauvegarde des données de retour de fonction dans table histo_doc					
//					$db = Zend_Db_Table_Abstract::getDefaultAdapter();
//					$config = $db->getConfig();
//					$dbecommerce = $config ["dbname"];
//					$sql = "INSERT INTO ".$dbecommerce.".histo_courrier 
//							SET id_doc = " . $session->DocumentId . ",
//								id_client = " . $session->ClientId . ",
//								id_dossier = " . $session->DossierId . ",
//								id_user = " . $session->UserId . ",
//								shortstatus = " . $db->quote( $tabretour ['shortstatus'] ) . ",
//								completiondatetime = " . $db->quote( $tabretour ['completiondatetime'] ) . ",
//								costfull = '" . $tabretour ['costfull'] . "',
//								envelopused = " . $db->quote( $tabretour ['envelopused'] ) . ",
//								fromblockaddressoriginal = " . $db->quote( $tabretour ['fromblockaddressoriginal'] ) . ",
//								mspfoldeddatetime = " . $db->quote ( $tabretour ['mspfoldeddatetime'] ) . ",
//								mspprinteddatetime = " . $db->quote ( $tabretour ['mspprinteddatetime'] ) . ",
//								mspstamptypefinal = " . $db->quote ( $tabretour ['mspstamptypefinal'] ) . ",
//								nbblankpages = '" . $tabretour ['nbblankpages'] . "',
//								productiondate = " . $db->quote ( $tabretour ['productiondate'] ) . ",
//								registerednumber = " . $db->quote ( $tabretour ['registerednumber'] ) . ",
//								returnedmaildate = " . $db->quote ( $tabretour ['returnedmaildate'] ) . ",
//								toblockaddressoriginal = " . $db->quote ( $tabretour ['toblockaddressoriginal'] ) .",
//								date_histo = now()";				
//					$result = $db->prepare ( $sql )->execute();

					// Traitement du message de retour d'envoi de courrier
					if($tabretour ['message'] == 'success'){
						// Sauvegarde des pièces jointes liées dans tr_document
						if(!empty($session->client_piece_jointe)){
							foreach ($session->client_piece_jointe as $k => $val){
								// Insertion en Bdd	
								try {
									$this->insertpiecesjointesAction($val);
								} catch (Exception $e){
									$logger->debug ( 'action: insertpiecesjointes de gencourrier | controller: courrier : Echec surl\'insertion de piéces jointes : '.$e->getMessage().' pour : '.$val);
									continue;
								}
							}
						} else {
							$logger->debug ( 'action: gencourrier | controller: courrier : Pas de session[\'client_piece_jointe\'] pour l\'insertion des piéces jointes');
							$this->view->retourcourrier = 'Erreur sur la gestion des piéces jointes, contacter l\'administrateur.';
						}		
						$logger->debug ( "action: gencourrier | controller: courrier : Envoi courrier via webservice Flydoc : ". $tabretour ['message']);
						$this->view->retourcourrier = "Envoi du courrier confirmé.";
						return true;
					} else {
						$logger->debug ( "action: gencourrier | controller: courrier : Envoi courrier via webservice Flydoc : ". $tabretour ['message']);
						$this->view->retourcourrier = $tabretour ['message'];
					}
				} else {
					$logger->debug ( "action: gencourrier | controller: courrier : Envoi courrier via webservice Flydoc : Pas de données retour du webservice" );
					$this->view->retourcourrier = "Le webservice est inopérant !";
				}
			} else {
				$logger->debug ( "action: gencourrier | controller: courrier : Envoi courrier via webservice Flydoc : URL_acces_doc vide dans tr_document BDD" );
				$this->view->retourcourrier = "Inexistance de l'url du document dans la base de données !";
			}
		}
		return false;
	}
	
	/**
	 * Upload de pièces jointes au courrier et alimentation du tableau des pièces jointes $session->client_piece_jointe
	 *
	 */
	protected function upjointeAction(){
		//  DEBUT Fil d'ariane
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
      // LCH 12/09/2012 : modif pour pb de perf
      // AVANT :
      // $sql = "SELECT Identite FROM `synt_dossier` WHERE `PersonneId` = ".$session->PersonneProtegeeId ." LIMIT 1";
      // APRES :
      $sql = "SELECT Denomination_PN AS Identite FROM peprotegee_completeread WHERE fkClient=".$session->ClientId." AND Id=".$session->PersonneProtegeeId;
		$result = $db->fetchAll($sql);
		$identite = $result[0]["Identite"];
		$ariane = array(
					array('url' => $this->view->baseUrl(), 'libelle' => 'Accueil'),
					array('url' => $this->view->baseUrl()."/protege/", 'libelle' => $identite),
					array('url' => $this->view->baseUrl()."/listing", 'libelle' => 'Listing'),
					array('url' => '', 'libelle' => 'Envoi courrier')
				);
		$this->view->ariane = $ariane;
		// FIN fil d'ariane
		
		if ($_FILES['upjointe']['error']) {
        	switch ($_FILES['upjointe']['error']){
                   case 1: // UPLOAD_ERR_INI_SIZE
	                   	$logger = Zend_Registry::get("logger");
						$logger->debug ( 'action : upjointeAction | controller : courrier : Echec upload, Le fichier dépasse la limite autorisée par le serveur');
	                   	throw new Exception ('Le fichier dépasse la limite autorisée par le serveur !');
                   break;
                   case 2: // UPLOAD_ERR_FORM_SIZE
	                   	$logger = Zend_Registry::get("logger");
						$logger->debug ( 'action : upjointeAction | controller : courrier : Echec upload, Le fichier dépasse la limite autorisée dans le formulaire HTML');
	                   	throw new Exception ('Le fichier dépasse la limite autorisée dans le formulaire HTML !');
                   break;
                   case 3: // UPLOAD_ERR_PARTIAL
	                   	$logger = Zend_Registry::get("logger");
	                   	$logger->debug ( 'action : upjointeAction | controller : courrier : Echec upload, L\'envoi du fichier a été interrompu pendant le transfert');
	                   	throw new exception ('L\'envoi du fichier a été interrompu pendant le transfert !');
                   break;
                   case 4: // UPLOAD_ERR_NO_FILE
	                   	$logger = Zend_Registry::get("logger");
						$logger->debug ( 'action : upjointeAction | controller : courrier : Echec upload, Le fichier que vous avez envoyé a une taille nulle'); 
	                   	throw new Exception ('Le fichier que vous avez envoyé a une taille nulle !');
                   break;
        	}
		} else {
			if (!empty($_FILES['upjointe']['name'])) {
				// existence du répertoire d'upload
				if(is_dir(root_doc_client.$session->ClientId.'/upload')){
					$chemin_destination = root_doc_client.$session->ClientId.'/upload/';
				} else {
					$ret = mkdir(root_doc_client.$session->ClientId.'/upload');
					if(false === $ret){
						$logger = Zend_Registry::get("logger");
						$logger->debug ( 'action : upjointeAction | controller : courrier : Echec de la création du répertoire '.root_doc_client.$session->ClientId.'/upload/');
						throw new Exception('Echec sur la création du répertoire \'uopload\', contacter l\'administrateur.');
					} else {
						$chemin_destination = root_doc_client.$session->ClientId.'/upload/';
					}
				}
				// existence du répertoire dossier_n°DossierId
				if(is_dir(root_doc_client.$session->ClientId.'/upload/dossier'.$session->DossierId)){
					$chemin_destination = root_doc_client.$session->ClientId.'/upload/dossier'.$session->DossierId.'/';
				} else {
					$ret = mkdir(root_doc_client.$session->ClientId.'/upload/dossier'.$session->DossierId);
					if(false === $ret){
						$logger = Zend_Registry::get("logger");
						$logger->debug ( 'action : upjointeAction | controller : courrier : Echec de la création du répertoire '.root_doc_client.$session->ClientId.'/upload/dossier_'.$session->DossierId);
						throw new Exception('Echec sur la création du répertoire \'dossier'.$session->DossierId.'\', contacter l\'administrateur.');
					} else {
						$chemin_destination = root_doc_client.$session->ClientId.'/upload/dossier'.$session->DossierId.'/';
					}
				}
				
				$url = $chemin_destination.$_FILES['upjointe']['name'];
				$ret = move_uploaded_file($_FILES['upjointe']['tmp_name'], $url);
//Zend_debug::dump($ret,"RET = ");
//Zend_debug::dump($_FILES['ajoutfile']['tmp_name'],"FILE TMP = ");
//Zend_debug::dump($url,"URL = ");die();
				if(false === $ret){
					$logger = Zend_Registry::get("logger");
					$logger->debug ( 'action : upjointeAction | controller : courrier : Echec sur le chargement du fichier temporaire :'.$_FILES['upjointe']['tmp_name']);
					throw new Exception ('Echec sur le chargement du fichier temporaire !');
				} else {
					if(empty($session->client_piece_jointe)){
						$session->client_piece_jointe = array();
					}
					if(!in_array($url,$session->client_piece_jointe)){
						array_push($session->client_piece_jointe, $url);
					}
				}
			}
		}
	}
	
	/**
	 * Commande et facturation de l'envoi de courrier
	 * 
	 *@return bollean true si commande valide sinon false
	 */
	private function commandecourrierAction(){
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
		$ariane = array(
					array('url' => $this->view->baseUrl(), 'libelle' => 'Accueil'),
					array('url' => $this->view->baseUrl()."/protege/", 'libelle' => $identite),
					array('url' => $this->view->baseUrl()."/listing", 'libelle' => 'Listing'),
					array('url' => '', 'libelle' => 'Envoi courrier')
				);
		$this->view->ariane = $ariane;
		// FIN fil d'ariane
		// Instanciation de l'objet Monetaire
		unset($session->ObjMonetaire);
		require_once "../application/classes/Monetaire.php";
		$objmonetaire = new Monetaire($session->UserId);

		$session->ClientId = $objmonetaire->getClientId();
		// Recupère type de produit
		$db = Zend_Db_Table_Abstract::getDefaultAdapter ();
		$config = $db->getConfig ();
		$bddEcommerce = $config ["dbnameecommerce"];
		$sql = "SELECT p.pro_id FROM `" . $bddEcommerce . "`.produit p WHERE LOWER(p.pro_libelle_court) = 'courrier'";
		$result = $db->fetchAll ( $sql );
		if (! empty ( $result )) {
			// Commande du produit
			$objmonetaire->setIdProduit ( $result [0] ['pro_id'] );	
			$ret = $objmonetaire->commande();
			if (false === $ret) {
				// histo dans fichier log
				$logger = Zend_Registry::get ( "logger" );
				$logger->debug ( 'action:commandcourrier | controller:courrier : Erreur surl\'appel de commanderProduit()' );
				throw new ErrorException('Erreur sur la commande du produit, contactez l\'administrateur du site !');		
			} else {
				// Objet Monétaire en session
				$session->ObjMonetaire = $objmonetaire;
				// histo dans fichier log
				$logger = Zend_Registry::get ( "logger" );
				$logger->debug ( 'action:commandcourrier | controller:courrier : Commande envoi courrier effectuée' );
				return true;
			}
		} else {
			// histo dans fichier log
			$logger = Zend_Registry::get ( "logger" );
			$logger->debug('action:commandcourrier | controller:courrier : Erreur SQL sur identifiant du produit' );
			throw new Exception('Erreur sur l\'identifiant du produit , contactez l\'administrateur du site !');
		}
		return false;
	}
	
	/**
	 * Facturation d'un envoi de courrier commander
	 *
	 * @return boolean true si facturation ok sinon false
	 */
	private function facturercourrierAction () {
		//  DEBUT Fil d'ariane
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
      // LCH 12/09/2012 : modif pour pb de perf
      // AVANT :
      // $sql = "SELECT Identite FROM `synt_dossier` WHERE `PersonneId` = ".$session->PersonneProtegeeId ." LIMIT 1";
      // APRES :
      $sql = "SELECT Denomination_PN AS Identite FROM peprotegee_completeread WHERE fkClient=".$session->ClientId." AND Id=".$session->PersonneProtegeeId;
		$result = $db->fetchAll($sql);
		$identite = $result[0]["Identite"];
		$ariane = array(
					array('url' => $this->view->baseUrl(), 'libelle' => 'Accueil'),
					array('url' => $this->view->baseUrl()."/protege/", 'libelle' => $identite),
					array('url' => $this->view->baseUrl()."/listing", 'libelle' => 'Listing'),
					array('url' => '', 'libelle' => 'Envoi courrier')
				);
		$this->view->ariane = $ariane;
		// FIN fil d'ariane
		// Facturation du produit
		$objmonetaire = $session->ObjMonetaire;
		$ret = $objmonetaire->facture();
		if (false === $ret) {
			// Rollback de la transaction
			$objmonetaire->annulerTout();
			// histo dans fichier log
			$logger = Zend_Registry::get ( "logger" );
			$logger->debug ( 'action:commandcourrier | controller:courrier : Erreur sur le retour de facturerProduit()' );
			$layout = Zend_Layout::getMVCInstance ();
			throw new ErrorException('Erreur sur la facturation du produit !');
		} else {
			// Validation et fermeture de la transaction
			$objmonetaire->validerTout();
			return true;
		}
		return false;
	}
	
	/**
	 *  Insertion d'une pièce jointe en Bdd
	 *
	 * @param string $urldoc
	 * @return boolean true si insertion ok sinon false
	 */
	private function insertpiecesjointesAction($urldoc){
		// Controle de l'existence de cette pièce jointe
		$ret = $this->doublonpiecesjointesAction($urldoc);
		if(false === $ret){
			// Pas de doublon
			// récupération du nom de fichier 
			$nomdoc = substr(strrchr($urldoc,'/'),1);
			// Insertion en Bdd
			$db = Zend_Db_Table_Abstract::getDefaultAdapter();
			$sql = "INSERT INTO tr_document 
					SET fkClient = ".$session->ClientId.",
						fkDossier = ".$session->DossierId.",
						xType = 'DcPieceJointe',
						fkPersonne  = ".$session->PersonneProtegeeId.",
						fkBien = ".$session->DocumentId.",
						Doc_nom = ".$db->quote($nomdoc).",
						URL_acces_doc  = ".$db->quote($urldoc).",
						DCreation = NOW()";
			$result = $db->prepare($sql)->execute();
			if(false === $result){
				// histo dans fichier log
				$logger = Zend_Registry::get ( "logger" );
				$logger->debug ( 'action:insertpiecesjointes | controller:courrier : Erreur sur l\'insertion de la pièce jointe : '.$urldoc );
				return false;
			} else {
				// histo dans fichier log
				$logger = Zend_Registry::get ( "logger" );
				$logger->debug ( 'action:insertpiecesjointes | controller:courrier : insertion de la pièce jointe : '.$urldoc );
				return true;
			}
		}
	}
	
	/**
	 * contrôle de doublon sur la pièce jointe dans egd.tr_document
	 *
	 * @param string $urldoc
	 * @return boolean true si doublon sinon false
	 */
	private function doublonpiecesjointesAction($urldoc){
		$sql = "SELECT count(id) as nbr
				FROM tr_document
				WHERE fkClient = '".$session->ClientId."'
				AND	fkDossier = '".$session->DossierId."'
				AND fkPersonne = '".$session->PersonneProtegeeId."'
				AND LOWER(xType) = 'dcpiecejointe'
				AND fkBien = ".$session->DocumentId."
				AND LOWER(URL_acces_doc) = LOWER('".$urldoc."')";
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$result = $db->fetchAll($sql);
		if(empty($result[0]['nbr'])) {
			return false; // Pas de doublon
		}
		return true;
	}
}
?>