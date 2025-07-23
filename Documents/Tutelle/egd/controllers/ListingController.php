<?php

/**
 * ListingController
 * 
 * @author
 * @version 
 */

require_once 'Zend/Controller/Action.php';

class ListingController extends Zend_Controller_Action {
	/**
	 * The default action - show the home page
	 */
	public function indexAction() 
	{
		$session=Zend_Registry::get('session');
//Zend_debug::dump($_SESSION);die();
		// On enlève les variable de session contenant les liens vers les menus
		
		unset($session->actionEnCours);
		unset($session->nouvellesActions);
		unset($session->dossiers);
		unset($session->archives);
		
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
					array('url' => $this->view->baseUrl()."/listing", 'libelle' => 'Listing')
				);
		$this->view->ariane = $ariane;
		// FIN fil d'ariane
		
		$liensUtiles = array(
					/*array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet'),
					array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet')*/
				);
		$this->view->liensUtiles = $liensUtiles;
		$this->view->title = "Liste des courriers";
		
		// Recherche de tous les numéros de document odt et leur URL ZOHO associée :
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$config = $db->getConfig();
		$dbecommerce = $config ["dbnameecommerce"];
		$requete = "SELECT d.Id AS id,
							d.URL_acces_doc AS adresseDocument,
							d.Doc_nom as nom,
							d.Url_Zoho AS urlZoho,
							d.DCreation AS dateCreation,
							d.Courrier_objet,
							d.destinataire,
							c.adr_id
							FROM `tr_document` d
							LEFT OUTER JOIN `".$dbecommerce."`.compte_client c ON c.ccl_id = d.fkClient
							WHERE d.fkClient = ".$session->ClientId."
							AND d.fkDossier = ".$session->DossierId."
							AND d.xType = 'DcCourrier'
							AND d.Doc_nom != ''
							ORDER BY d.DCreation DESC";
		$result = $db->fetchAll($requete);
		if(empty($result)){
			$this->view->listeUrl = '';
		} else {
			$page = Zend_paginator::factory($result);
			$page->setItemCountPerPage(10);
			$page->getItemsByPage($this->_getParam('page'));
			$page->setCurrentPageNumber($this->_getParam('page'));
			$this->view->listeUrl = $page;
		}
		
		// Liste de tous les format pdf liés aux fichier odt
//		$sqlpdf = "SELECT d.URL_acces_doc AS adresseDocument,
//							d.Stock_doc_nom as nom
//							FROM `tr_document` d
//							WHERE d.fkClient=".$session->ClientId."
//							AND d.fkDossier = ".$session->DossierId."
//							AND LOWER(d.xType) = 'dcpdf'
//							ORDER BY d.DCreation DESC";
//
//		$resultpdf = $db->fetchAll($sqlpdf);
//		$this->view->listepdf = $resultpdf;

		// Liste des pdf de ce dossier
		try {
			$this->listepdfAction();
		} catch (Exception $e){
			// histo dans fichier log
			$logger = Zend_Registry::get ( "logger" );
			$logger->debug ( 'action : listepdf | controller : Listing : Erreur sur la fonction listepdfAction()' );
		}
		
		// Liste des pieces jointe de ce dossier
		try {
			$this->listepiecejointeAction();
		} catch (Exception $e){
			// histo dans fichier log
			$logger = Zend_Registry::get ( "logger" );
			$logger->debug ( 'action : listepiecejointe | controller : Listing : Erreur sur la fonction listepiecejointeAction()' );
		}
		
		// Action du lien "format pdf" passage en methode GET de l'identifiant du document
		$idpdf = $this->_getParam('pdf');
		if(!empty($idpdf)){
			try {
				$this->downloadpdfAction($idpdf);
			} catch (ErrorException $e){
				$e->errorAction();
			}			
		}
		
		// Affichage
		$this->_helper->layout->setLayout('listing');
	}
	
	/**
	 * Téléchargement du fichier pdf
	 *
	 */
	private function downloadpdfAction($idpdf){
		
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$sql = "SELECT Doc_nom,URL_acces_doc FROM tr_document WHERE Id = ".$idpdf;
		$result = $db->fetchAll($sql);
		
		if($result){
			
			// Recherche du fichier equivalent mais au format pdf
			$tabtron = explode(".odt",$result[0]['URL_acces_doc']);
			$cheminpdf = $tabtron[0].".pdf";
			
			if (file_exists($cheminpdf)) {
				
				// Téléchargement du fichier sur le poste client
				if(preg_match('/msie|(microsoft internet explorer)/i', $_SERVER['HTTP_USER_AGENT'])) {
			        header('Cache-Control: must-revalidate, post-check=0, pre-check=0');
			        header('Pragma: public');
			    }else {
			    	header('Pragma: no-cache');
			    }
			    header('Content-Disposition: attachment; filename='.basename($cheminpdf));
				header('Content-Type: application/octet-stream');
				header('Content-Length: ' . filesize($cheminpdf));
				header('Content-Transfer-Encoding: binary');
			    header('Expires: 0');			    
			    readfile($cheminpdf);
			    exit;
			    
			}
			
		} else {
			
			// histo dans fichier log
			$logger = Zend_Registry::get ( "logger" );
			$logger->debug ( 'action:downloadpdf | controller:listing : Pas de résultat sur la récupération de l\'url du document' );
			throw new ErrorException('erreur sur la récupération de l\'Url du document !');
			
		}
	}
	
	/**
	 * Liste des piéces jointes d'un dossier d'un client
	 *
	 */
	private function listepiecejointeAction(){
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$sql = "SELECT Id,fkPersonne,fkBien,Doc_nom,URL_acces_doc,DCreation
				FROM tr_document
				WHERE fkClient = ".$session->ClientId."
				AND fkDossier = ".$session->DossierId."
				AND LOWER(xType) = 'dcpiecejointe'
				ORDER BY DCreation DESC";
		$result = $db->fetchAll($sql);
		if(empty($result)){
			$this->view->listepiecejointe = '';
		} else {
			$this->view->listepiecejointe = $result;
		}
	}
	
	/**
	 * liste des pdf liés à un courrier d'un dossier d'un client
	 *
	 */
	private function listepdfAction(){
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$sql = "SELECT Id,Doc_nom as nom,URL_acces_doc AS adresseDocument
				FROM tr_document
				WHERE fkClient = ".$session->ClientId."
				AND fkDossier = ".$session->DossierId."
				AND LOWER(xType) = 'dcpdf'
				ORDER BY DCreation DESC";
		$result = $db->fetchAll($sql);
		if(empty($result)){
			$this->view->listepdf = '';
		} else {
			$this->view->listepdf = $result;
		}
	}
}