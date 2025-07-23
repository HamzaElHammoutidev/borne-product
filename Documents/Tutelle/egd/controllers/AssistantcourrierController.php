<?php

/**
 * AssistantcourrierController
 * 
 * @author
 * @version 
 */

require_once 'Zend/Controller/Action.php';
require_once "../application/classes/listeFonction.php";

class AssistantcourrierController extends Zend_Controller_Action {

	/**
	 * The default action - show the home page
	 */
	public function indexAction()
	{
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		
		
		// On enlève les variable de session contenant les liens vers les menus
		unset($session->actionEnCours);
		unset($session->nouvellesActions);
		unset($session->dossiers);
		unset($session->archives);
		
		$session->titremenu ="Courrier";
		$liensUtiles = array(
					/*array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet'),
					array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet')*/
				);
		$this->view->liensUtiles = $liensUtiles;
		$this->view->title = "Envoi des courriers";
		

		$requete = "SELECT Id AS idCourrier,
						   'Contrats' AS contrat,
						   courrier_destinataire AS tiers,
						   xStatut AS etat, 
						   Courrier_Envoi_NB_Couleur AS nb_couleur,
						   Courrier_Envoi_Affr AS type_envoi,	
						   ArchLegDuree AS archivage_legal,
						   ArchStdDuree AS archivage_std			  
						   FROM dccourrieremis WHERE TopSuppr=0 AND fkClient=".$session->ClientId." 
					  	   AND fkDossier=".$session->DossierId;
		$result = $db->fetchAll($requete);
		$tableau= array();
		foreach($result as $resultat)
		{
			$typeEnvoi = $resultat['type_envoi'];
			$typeEnvoi_long = '';
			if(!empty($typeEnvoi))
			{
				$requeteInterne = "SELECT LibelleLong FROM `tr_nomenclatures` WHERE Name='".$typeEnvoi."'";
				$resultatInterne = $db->fetchAll($requeteInterne);
				$typeEnvoi_long = $resultatInterne[0]['LibelleLong'];
			}
			$nb_couleur = $resultat['nb_couleur'];
			$nb_couleur_long = '';
			if(!empty($typeEnvoi))
			{
				$requeteInterne = "SELECT LibelleLong FROM `tr_nomenclatures` WHERE Name='".$nb_couleur."'";
				$resultatInterne = $db->fetchAll($requeteInterne);
				$nb_couleur_long = $resultatInterne[0]['LibelleLong'];
			}
			$archivage_legal = $resultat['archivage_legal'];
			if(!empty($archivage_legal))
			{
				$arch_legal ="Archivage Légal: ".$archivage_legal." an";
				if((int)$archivage_legal > 1)
				{
					$arch_legal .= "s";
				}
			}
			$archivage_std = $resultat['archivage_std'];
			if(!empty($archivage_std))
			{
				$arch_std ="Archivage Standard: ".$archivage_std." an";
				if((int)$archivage_std > 1)
				{
					$arch_std .= "s";
				}
			}
			
			$option = $typeEnvoi_long == ''?'':$typeEnvoi_long." ";
			$option .= $nb_couleur_long == ''?'':$nb_couleur_long."<br>";
			$option .= $arch_legal == ''?'':$arch_legal."<br>";
			$option .= $arch_std == ''?'':$arch_std;
			
			$tableau[] = array('id'=>$resultat['idCourrier'],'contrat'=>$resultat['contrat'],'tiers'=>$resultat['tiers'], 'etat'=>$resultat['etat'],'option'=>$option);
			
		}
		$post_valider = ContextsManager::getInstance()->getRequest()->getParam('valider','');
		if(!empty($post_valider))
		{
			// Quelle est l'action a réaliser ?		
			$action = ContextsManager::getInstance()->getRequest()->getParam('actions','');
			if($action=='envoyer')
			{
				$session->assistantNotification = 'envoi';
			}
			elseif($action == 'verifie')
			{
				$session->assistantNotification = 'active';		
			}
			$lesIdCourriersAEnvoyer = array();
			foreach ($tableau AS $info)
			{
				if($info['etat']== 'Initialise' || $info['etat']=='OkPourFusion' || $info['etat']=="Genere"|| $info['etat']=="OkPourEnvoi")
				{
					$idCourrier = $info['id'];
					$lesIdCourriersAEnvoyer[1][]=$idCourrier;
				}
			}
			if(!empty($lesIdCourriersAEnvoyer))
			{
				$session->courrierCoche = $lesIdCourriersAEnvoyer;
				$xml = base64_encode(urlencode("TRANS:DossierMP/act_AssCourrierPreparation"));
				$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array("xml"=>$xml));	
			}
			else
			{
				$this->view->message = "Aucun courrier à ".($action=='verifie'?'vérifier.':'envoyer.');
			}
		}
	
		Zend_View_Helper_PaginationControl::setDefaultViewPartial('common/pagination2.phtml');
		$page = Zend_paginator::factory($tableau);
		$page->setItemCountPerPage(4);
		$page->getItemsByPage($this->_getParam('page'));
		$page->setCurrentPageNumber($this->_getParam('page'));
		//zend_debug::dump($page);die();
		$this->view->listeCourrier = $page;
		
		// -------------------------- Type envoi ----------------------------
		$typeEnvoi = "SELECT LibelleLong, Name FROM tr_nomenclatures WHERE xType='NmDcCoEmisAffr' ORDER BY Ordre";
		$result = $db->fetchAll($typeEnvoi);
		
		$listeTypeEnvoi = array();
		foreach($result as $resultat)
		{
			if($resultat['Name']!='LRAR')
			{
				$listeTypeEnvoi[] = array('id'=>$resultat['Name'], 'libelle'=>$resultat['LibelleLong']);
			}
			else 
			{
				$formatRAR = "SELECT Name, LibelleCourt FROM tr_nomenclatures WHERE xType='NmDcCoEmisARDemat' ORDER BY Ordre";
				$resultRAR = $db->fetchAll($formatRAR);
				
				$listeFormatRAR = array();
				foreach($resultRAR as $resultat_RAR)
				{
					$listeTypeEnvoi[] = array('id'=>$resultat['Name'].'+'.$resultat_RAR['Name'], 'libelle'=>'Lettre recommandée avec '.$resultat_RAR['LibelleCourt']);
				}
			}
		}
		
		// -------------------------- Format Lettre RAR -------------------------------
		
		$this->view->listeFormatRAR = $listeFormatRAR;
	
		
		$this->view->listeTypeEnvoi = $listeTypeEnvoi;
		
		// -------------------------- NB/couleur ----------------------------
		$NBCouleur = "SELECT Name, LibelleLong FROM tr_nomenclatures WHERE xType='NmDcCoEmisNB_C' ORDER BY Ordre";
		$result = $db->fetchAll($NBCouleur);
		
		$listeNBCouleur = array();
		foreach($result as $resultat)
		{
			$listeNBCouleur[] = array('id'=>$resultat['Name'], 'libelle'=>$resultat['LibelleLong']);
		}
		$this->view->listeCouleur = $listeNBCouleur;
		
			
		$this->_helper->layout->setLayout('assistantcourrier');
	}
}