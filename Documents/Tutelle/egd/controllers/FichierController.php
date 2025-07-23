<?php 
/**
 * FichierController
 * 
 * @author
 * @version 
 */
require_once 'Zend/Controller/Action.php';

class FichierController extends Zend_Controller_Action 
{
	/**
	 * The default action - show the home page
	 */
	public function indexAction() 
	{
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
					array('url' => '', 'libelle' => 'Liste des pièces jointes')
				);
		$this->view->ariane = $ariane;
		// FIN fil d'ariane
		
		// DEBUT LIENS UTILES
		$liensUtiles = array(
					/*array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet'),
					array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet')*/
				);
		$this->view->liensUtiles = $liensUtiles;
		// FIN LIENS UTILES
		
		// TItre de la page
		$this->view->title = "Liste des pièces jointes liées au dossier";

		// Ajout sur le serveur de pièces jointes
		if(!empty($_FILES['ajoutfile']) && !empty($_FILES['ajoutfile']['name']) && !empty($_FILES['ajoutfile']['tmp_name']))
		{
			try {
				$this->ajoutpjAction();
			} catch (Error $e){
				$logger = Zend_Registry::get("logger");
				$logger->debug ( 'action:index | controller:Courrier : erreur sur ajoutpjAction()');
				$e->erroraction();
			}
		}
	//Zend_debug::dump($_FILES);die();	
		// Traitement du $_POST
		$post_choix = ContextsManager::getInstance()->getRequest()->getParam('choix');
		$post_piece = ContextsManager::getInstance()->getRequest()->getParam('piece');
		if(!empty($post_choix) && !empty($post_piece)){

			switch ($post_choix){
				case 'affecte' :
					
					break;
				case 'supprime' :
					try {
						$this->suppressionAction();
					} catch (ErrorController $e){
						// histo dans fichier log
						$logger = Zend_Registry::get ( "logger" );
						$logger->debug ( 'action : index | controller : Fichier : Erreur sur la suppression de la liste de fichier $_POST[\'piece\']' );
						$e->errorAction();
					}
					break;
				case 'download' :
					
					break;
				default :
					// Affichage
					//$this->_helper->layout->setLayout('fichier');
					break;
			}
		}
		
		// Liste des pieces jointe de ce dossier
		try {
			$this->listepiecejointeAction();
		} catch (Exception $e){
			// histo dans fichier log
			$logger = Zend_Registry::get ( "logger" );
			$logger->debug ( 'action : listepiecejointe | controller : Fichier : Erreur sur la fonction listepiecejointeAction()' );
		}
		
		// Affichage
		$this->_helper->layout->setLayout('fichier');
	}
	
	/**
	 * Liste des piéces jointes d'un dossier d'un client
	 * 
	 *@return assigne $this->view->listepiecejointe
	 */
	private function listepiecejointeAction(){
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$sql = "SELECT Id,fkPersonne,fkBien,Doc_nom,URL_acces_doc,DCreation
				FROM tr_document
				WHERE fkClient = ".$session->ClientId." AND fkDossier = ".$session->DossierId." AND LOWER(xType) = 'dcpiecejointe'";
		$result = $db->fetchAll($sql);
		
		if(empty($result)){
			$this->view->listepiecejointe = '';
		} else {
			// Contrôle des fichiers sur le serveur
			$delresult = array();
			foreach ($result as $k => $val){
				$urldoc = $val['URL_acces_doc'];
				if(false === file_exists($urldoc)){
					$delresult[] = $k;
				}
			}
			if(!empty($delresult)){
				foreach ($delresult as $k => $val){
					unset($result[$val]);
				}
			}
			$page = Zend_paginator::factory($result);
			
			$page->setItemCountPerPage(10);
			$page->getItemsByPage($this->_getParam('page'));
			$page->setCurrentPageNumber($this->_getParam('page'));
			$this->view->listepiecejointe = $page;
		}
	}
	
	/**
	 * Supression d'une piéce jointe du dossier du client
	 *
	 */
	private function delpiecejointeAction($val){
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		// Existence du document en BDD
		$sql = "SELECT URL_acces_doc 
				FROM tr_document
				WHERE fkClient = ".$session->ClientId."
				AND fkDossier = ".$session->DossierId."
				AND Id = ".$val;
		$result = $db->fetchAll($sql);
		if($result){
			$cheminfichier = $result[0]['URL_acces_doc'];
			// Suppression du serveur
			umask(0000);
			chmod($cheminfichier,0777);
			$ret = unlink($cheminfichier);
			if(false === $ret){
				// histo dans fichier log
				$logger = Zend_Registry::get ( "logger" );
				$logger->debug ( 'action : delpiecejointe | controller : fichier : Echec de la suppression du document sur le serveur : '.$cheminfichier);
				throw new Exception('Echec de la suppression du document sur le serveur, contacter l\'administrateur.');
			} else {
				// Suppression en BDD
				$sql = "DELETE FROM tr_document
						WHERE fkCLient = ".$session->ClientId."
						AND fkDossier = ".$session->DossierId."
						AND Id = ".$val;
				$result = $db->prepare($sql)->execute();
				if(false === $result){
					// histo dans fichier log
					$logger = Zend_Registry::get ( "logger" );
					$logger->debug ( 'action : delpiecejointe | controller : fichier : Echec de la suppression du document en BDD :'.$sql);
					throw new Exception('Echec de la suppression du document, contacter l\'administrateur.');
				}
				return true;
			}	
		} else {
			// histo dans fichier log
			$logger = Zend_Registry::get ( "logger" );
			$logger->debug ( 'action : delpiecejointe | controller : fichier : Pas de document corresondant à cet identifiant :'.$sql);
			throw new Exception('Echec sur l\'identification du document, contacter l\'administrateur.');
		}
	}
	
	/**
	 * Suppression d'un tableau de fichier
	 *
	 */
	private function suppressionAction(){
		// Boucle de suppression
		$session=Zend_Registry::get('session');
		$post_piece = ContextsManager::getInstance()->getRequest()->getParam('piece');
		foreach ($post_piece as $val){
			try {
				$ret = $this->delpiecejointeAction($val);
				if(true === $ret){
					$this->view->message = 'Suppression de fichier réussie.';
				}
			} catch (ErrorException $e){
				// histo dans fichier log
				$logger = Zend_Registry::get ( "logger" );
				$logger->debug ( 'action : index | controller : Fichier : Erreur sur la fonction delpiecejointeAction() pour Id = '.$val.' de tr_document');
				$e->errorAction();
			}
		}
	}
	
	/**
	 * Upload de pièces jointes sur le serveur
	 *
	 */
	private function ajoutpjAction(){
			$session=Zend_Registry::get('session');
			if ($_FILES['ajoutfile']['error']) {
        	switch ($_FILES['ajoutfile']['error']){
                   case 1: // UPLOAD_ERR_INI_SIZE
	                   	$logger = Zend_Registry::get("logger");
						$logger->debug ( 'action : ajoutpjAction | controller : courrier : Echec upload, Le fichier dépasse la limite autorisée par le serveur');
	                   	throw new Exception ('Le fichier dépasse la limite autorisée par le serveur !');
                   break;
                   case 2: // UPLOAD_ERR_FORM_SIZE
	                   	$logger = Zend_Registry::get("logger");
						$logger->debug ( 'action : ajoutpjAction | controller : courrier : Echec upload, Le fichier dépasse la limite autorisée dans le formulaire HTML');
	                   	throw new Exception ('Le fichier dépasse la limite autorisée dans le formulaire HTML !');
                   break;
                   case 3: // UPLOAD_ERR_PARTIAL
	                   	$logger = Zend_Registry::get("logger");
	                   	$logger->debug ( 'action : ajoutpjAction | controller : courrier : Echec upload, L\'envoi du fichier a été interrompu pendant le transfert');
	                   	throw new exception ('L\'envoi du fichier a été interrompu pendant le transfert !');
                   break;
                   case 4: // UPLOAD_ERR_NO_FILE
	                   	$logger = Zend_Registry::get("logger");
						$logger->debug ( 'action : ajoutpjAction | controller : courrier : Echec upload, Le fichier que vous avez envoyé a une taille nulle'); 
	                   	throw new Exception ('Le fichier que vous avez envoyé a une taille nulle !');
                   break;
        	}
		} else {
			
			// existence du répertoire d'upload
			if(is_dir(root_doc_client.$session->ClientId.'/upload')){
				$chemin_destination = root_doc_client.$session->ClientId.'/upload/';
			} else {
				
				$ret = mkdir(root_doc_client.$session->ClientId.'/upload');
				if(false === $ret){
					$logger = Zend_Registry::get("logger");
					$logger->debug ( 'action : ajoutpjAction | controller : courrier : Echec de la création du répertoire '.root_doc_client.$session->ClientId.'/upload/');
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
					$logger->debug ( 'action : ajoutpjAction | controller : courrier : Echec de la création du répertoire '.root_doc_client.$session->ClientId.'/upload/dossier_'.$session->DossierId);
					throw new Exception('Echec sur la création du répertoire \'dossier'.$session->DossierId.'\', contacter l\'administrateur.');
				} else {
					$chemin_destination = root_doc_client.$session->ClientId.'/upload/dossier'.$session->DossierId.'/';
				}
			}
			
			$url = $chemin_destination.$_FILES['ajoutfile']['name'];
			$extension_array = explode('.',$url);
			$extension = $extension_array[1];
			$ret = move_uploaded_file($_FILES['ajoutfile']['tmp_name'], $url);
			if(false === $ret){
				$logger = Zend_Registry::get("logger");
				$logger->debug ( 'action : ajoutpjAction | controller : courrier : Echec sur le chargement du fichier temporaire :'.$_FILES['upjointe']['tmp_name']);
				throw new Exception ('Echec sur le chargement du fichier temporaire !');
			} 
			else 
			{
				if(empty($session->client_piece_jointe))
				{
					$session->client_piece_jointe = array();
				}
				if(!in_array($url,$session->client_piece_jointe))
				{
					array_push($session->client_piece_jointe, $url);
				}
				
				// Insertion dans la BDD
				
				/*$db = Zend_Db_Table_Abstract::getDefaultAdapter();
				$requeteTrDocument = "INSERT INTO `tr_document` (`fkClient`, `fkDossier`, `xType`,  `xStockage`, `Stock_doc_nom`, `URL_acces_doc`, `TopSuppr`, `xFormatFichier`, `Intitule`, `TailleFichier`, `DMaj`)
									  VALUES ('".$session->ClientId."', '".$session->UserId."', 'PJ', 'local', '".$_FILES['ajoutfile']['name']."', '$chemin_destination', 0, '$extension', '".$_FILES['ajoutfile']['name']."', '".$_FILES['ajoutfile']['size']."', NOW()";
				$db->prepare($requeteTrDocument)->execute();
				
				$requeteTrDocumentAttache = "INSERT INTO `tr_doc_attache` (`fkClient` ,`fkDossier` ,`xType` ,`xNature` ,`fkDocPrincipal` ,`fkDocAttache` , `DMaj`)
							VALUES ('".$session->ClientId."', '".$session->UserId."', 'inconnu', NULL , '".$session->CourrierId."', '".$session->CourrierId."', NOW( ));";
				$db->prepare($requeteTrDocumentAttache)->execute();*/
				return true;
			}
			return false;
		}
	}
}	



?>