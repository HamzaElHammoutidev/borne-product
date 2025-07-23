<?php

/**
 * EnvoicourrierController
 * 
 * @author
 * @version 
 */

require_once 'Zend/Controller/Action.php';
require_once "../application/classes/listeFonction.php";
require_once "../application/classes/Monetaire.php";

class EnvoicourrierController extends Zend_Controller_Action 
{
	/**
	 * The default action - show the home page
	 */
	public function indexAction()
	{
		$session=Zend_Registry::get('session');	
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		//cas du clic sur le lien du courrier pour afficher le détail
		$post_idCourrier = ContextsManager::getInstance()->getLiveRequest()->getParam("idCourrier");
		$post_actionToDo = ContextsManager::getInstance()->getLiveRequest()->getParam("actionToDo");
		if(!is_null($post_idCourrier) && !is_null($post_actionToDo) && strcmp($post_actionToDo, "detailCourrier")==0)
		{
			$session->CourrierId=$post_idCourrier;
			$xml = base64_encode("DOWN:act_DcCourrierEmis_CompleteRead?SESSION_DocumentId=".$post_idCourrier);
			$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array("xml"=>$xml));
		}
		
		if(!empty($session->PersonneProtegeeId))
		{
      // LCH 12/09/2012 : modif pour pb de perf
      // AVANT :
      // $sql = "SELECT Identite FROM `synt_dossier` WHERE `PersonneId` = ".$session->PersonneProtegeeId ." LIMIT 1";
      // APRES :
      $sql = "SELECT Denomination_PN AS Identite FROM peprotegee_completeread WHERE fkClient=".$session->ClientId." AND Id=".$session->PersonneProtegeeId;
			$result = $db->fetchAll($sql);
			$identite = $result[0]["Identite"];
		}
		
		
		// On enlève les variable de session contenant les liens vers les menus
		unset($session->actionEnCours);
		unset($session->nouvellesActions);
		unset($session->dossiers);
		unset($session->archives);
		
		//Destruction des courriers cochés si on arrive sur la page sans variables post
		$page = $this->_getParam('page');
		$post_changeOrdre = ContextsManager::getInstance()->getRequest()->getParam("changeOrdre");
		if(!isset($post_actionToDo) && 
		   !isset($post_changeOrdre) &&
		   !isset($post_idCourrier) &&
		   !isset($page)
		   )
		{
			//die('ui');
			unset($session->courrierCocheEnvoi);
		}
		$lepost = ContextsManager::getInstance()->getRequest()->getParams();
		$post_adresseChangement = ContextsManager::getInstance()->getRequest()->getParam("adresseChangement");
		$page = $this->_getParam('page');
		$page = ($page==''?1:$page);
		$this->view->numeroPage = $page;
		
		if(!empty($session->lePostEnvoiCourrier))
		{
			ContextsManager::getInstance()->getRequest()->setParams($session->lePostEnvoiCourrier);
			unset($session->lePostEnvoiCourrier);
		}
		
		$liensUtiles = array(
					/*array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet'),
					array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet')*/
				);
		$this->view->liensUtiles = $liensUtiles;
		$this->view->title = "Envoi des courriers";
		
			$requete = "SELECT dc.Id, dc.DCreation, dc.xStatut, dc.cour_Destinataire AS courrier_destinataire, dc.Intitule AS courrier_objet, dc.Courrier_Envoi_NB_Couleur, dc.Courrier_Envoi_Affr, dc.Courrier_Envoi_ARDemat, dc.ArchLegDuree, dc.ArchStdDuree
			FROM dccourrieremis dc
			WHERE dc.fkClient=".$session->ClientId." AND dc.fkDossier=".$session->DossierId." AND dc.xStatut='OkPourEnvoi' AND dc.topSuppr=0 ";
		
		if(!empty($post_idCourrier))
		{
			$idCourrier = $post_idCourrier;
			$type = ContextsManager::getInstance()->getRequest()->getParam("typeOption");
			$numeroOption = ContextsManager::getInstance()->getRequest()->getParam("numeroOption");
			$formatAccuse = 'NULL';
			if($type=='type')
			{
				$typeEnvoi = $numeroOption;
				$arrayTypeEnvoi = explode("+", $typeEnvoi);
				if(count($arrayTypeEnvoi)==2)
				{
					$formatAccuse = $arrayTypeEnvoi[1];
					$typeEnvoi = $arrayTypeEnvoi[0];
				}
				else
				{
					$formatAccuse = "NULL";
				}
				$sql = "UPDATE  `tr_document` SET 
							`DMaj` = NOW( ) ,
							`Courrier_Envoi_Affr` = '$typeEnvoi',
							`Courrier_Envoi_ARdemat` = '$formatAccuse'
							WHERE `tr_document`.`Id` =".$idCourrier;
			}
				
			elseif($type=='couleur')
			{
				$couleur = $numeroOption;
				$sql = "UPDATE  `tr_document` SET 
							`DMaj` = NOW( ) ,
							`Courrier_Envoi_NB_Couleur` = '$couleur'
							WHERE `tr_document`.`Id` =".$idCourrier;
			}
				
			elseif($type=='archivage_legal')
			{
				$archivage_legal = $numeroOption;
				$sql = "UPDATE  `tr_document` SET 
							`DMaj` = NOW( ) ,
							`ArchLegDuree` = '$archivage_legal'
							WHERE `tr_document`.`Id` =".$idCourrier;
			}
				
			
			elseif($type=='archivage_standard')
			{
				$archivage_standard = $numeroOption;
				$sql = "UPDATE  `tr_document` SET 
							`DMaj` = NOW( ) ,
							`ArchStdDuree` = '$archivage_standard'
							WHERE `tr_document`.`Id` =".$idCourrier;
				
			}
			if(!empty($sql))
			{
				$db->prepare($sql)->execute();
			}
		}
		$this->modifSession($lepost,$page);//On enregistre les modifications effectuées
		if(!empty($post_adresseChangement))
		{
			$session->lePostEnvoiCourrier = $lepost;
			//redirection vers la bonne page
			$this->getHelper('redirector')->gotoSimpleAndExit('index', 'envoicourrier',null,array('page'=>$post_adresseChangement));
		}
		//Zend_debug::dump($session->courrierCocheEnvoi);die();
		$orderBy = $this->triGlobal($post_changeOrdre);
		$requete .= $orderBy;
		$result = $db->fetchAll($requete);
		
		$tableau= array();
		foreach($result as $resultat)
		{
			$date = conversionDateEGD($resultat['DCreation'],false, 'court');
			$typeEnvoi = $resultat['Courrier_Envoi_Affr'];
			if(!empty($resultat['Courrier_Envoi_ARDemat']))
			{
				$typeEnvoi = $resultat['Courrier_Envoi_Affr'].'+'.$resultat['Courrier_Envoi_ARDemat'];
			}
			$tableau[] = array('check'=>'','id'=>$resultat['Id'],'date'=>$date, 'destinataire'=>$resultat['courrier_destinataire'], 
								'objet'=>$resultat['courrier_objet'], 'typeEnvoi'=>$typeEnvoi, 'couleur'=>$resultat['Courrier_Envoi_NB_Couleur'], 'archivage_legal'=>$resultat['ArchLegDuree'], 'archivage_standard'=>$resultat['ArchStdDuree']);
			
		}

		// passer à la page suivante
		$actionToDo = ContextsManager::getInstance()->getRequest()->getParam('actionToDo');
		if($actionToDo=="envoyer" || $session->assistantNotification == 'envoi')
		{
			unset( $session->assistantNotification);
			
			// Des cases ont-elles été cochées ?
			if(empty($session->courrierCocheEnvoi)) // NON
			{
				$this->view->message = "Aucun courrier sélectionné";
			}
			else // OUI
			{
				foreach ($session->courrierCocheEnvoi AS $page=>$reste)	
				{                           
					foreach ($reste AS $idCourrier => $donnees)
					{  
						if($donnees['check']=='on')
						{
							//Maj des infos du courrier
							//type de courrier
							$post_type = ContextsManager::getInstance()->getRequest()->getParam('type');
							//Zend_debug::dump($post_type);die;
							$arrayTypeEnvoi = explode("+", $post_type[$idCourrier]);
							if(count($arrayTypeEnvoi)==2)
							{
								$formatAccuse = "'".$arrayTypeEnvoi[1]."'";
								$typeEnvoi = $arrayTypeEnvoi[0];
							}
							else
							{
								$typeEnvoi =$post_type[$idCourrier];
								$formatAccuse = "NULL";
							}
							//noir et blanc ou couleur
							$post_couleur = ContextsManager::getInstance()->getRequest()->getParam('couleur');
							$couleur = $post_couleur[$idCourrier];
							
							//archivage legal
							$post_archivage_legal = ContextsManager::getInstance()->getRequest()->getParam('archivage_legal');
							$archivage_legal = $post_archivage_legal[$idCourrier];
							
							//archivage standard
							$post_archivage_standard = ContextsManager::getInstance()->getRequest()->getParam('archivage_standard');
							$archivage_standard = $post_archivage_standard[$idCourrier];;
							
							$sql = "UPDATE  `tr_document` SET 
										`DMaj` = NOW( ) ,
										`Courrier_Envoi_Affr` = '$typeEnvoi',
										`Courrier_Envoi_ARdemat` = $formatAccuse,
										`Courrier_Envoi_NB_Couleur` = '$couleur',
										`ArchLegDuree` = '$archivage_legal',
										`ArchStdDuree` = '$archivage_standard'
										WHERE `tr_document`.`Id` =".$idCourrier;
							//die($sql);
							$db->prepare($sql)->execute();
							
							// Recherche du nom de fichier ODT :
							$requete = "SELECT Doc_nom AS nom, NbPages FROM tr_document WHERE fkClient = ".$session->ClientId." AND fkDossier = ".$session->DossierId." AND Id = ".$idCourrier;
							$resultat = $db->fetchAll($requete);
							$nomDoc = str_replace('.odt','',$resultat[0]['nom']);
							$fichier = root_doc_client.$session->ClientId.'/'.$nomDoc.".pdf";
							$nombre_page_total = 0;
							if(true === file_exists($fichier))
							{
								if(!empty($resultat[0]['NbPages']))
								{
									$nombre_page = (int)$resultat[0]['NbPages'];
								}
								else
								{
									$nombre_page = $this->retourneNombrePagePdf ( $fichier );
									// Mise à jour de la BDD :
									$update = "UPDATE `tr_document` SET `NbPages` = '$nombre_page',`DMaj` = NOW( ) WHERE `tr_document`.`Id` =".$idCourrier. " AND fkClient = ".$session->ClientId." AND fkDossier = ".$session->DossierId;
									$db->query($update);
								}
								$nombre_page_total += $nombre_page;
							}
							
							// Des fichiers sont-ils attachés ?
							$requete = "SELECT Doc_nom AS nom, trda.fkDocAttache, NbPages FROM tr_document trd
										LEFT JOIN tr_doc_attache trda ON trda.fkDocAttache = trd.Id
										WHERE trda.fkDocPrincipal = ".$idCourrier." AND trda.fkClient = ".$session->ClientId." AND trda.fkDossier = ".$session->DossierId;
							$resultat = $db->fetchAll($requete);
							if($resultat)
							{
								foreach ($resultat AS $infos)
								{
									if(!empty($resultat[0]['NbPages']))
									{
										$nombre_page = (int)$resultat[0]['NbPages'];
									}
									else
									{
										$nomFichier = $infos['nom'];
										$id_du_courrier = $infos['fkDocAttache'];
										// Est-ce un PDF ?
										$arrayExplode = explode('.pdf',$nomFichier.'#KLEE#');
										if(!empty($arrayExplode[1]) && $arrayExplode[1] == '#KLEE#')
										{
											// C'est bien un PDF, on compte donc le nombre de pages :
											$fichier = root_doc_client.$session->ClientId.DIRECTORY_SEPARATOR.'upload'.DIRECTORY_SEPARATOR.'dossier'.$session->DossierId.DIRECTORY_SEPARATOR.$nomFichier;
											$nombre_page = $this->retourneNombrePagePdf ( $fichier );
										}
										else
										{
											$nombre_page = 1;
										}
										// Mise à jour de la BDD :
										$update = "UPDATE `tr_document` SET `NbPages` = '$nombre_page',`DMaj` = NOW( ) WHERE `tr_document`.`Id` =".$id_du_courrier. " AND fkClient = ".$session->ClientId." AND fkDossier = ".$session->DossierId;
										$db->query($update);
									}
									$nombre_page_total += $nombre_page;
								}
							}
						}
					}
				}
				//Zend_debug::dump($nombre_page,'TEST KLEE nombre page : ');die();
				
				$xml = base64_encode(urlencode("TRANS:DossierMP/act_AssCourrierEnvoi/act_AssCourrierEnvoi_Confirm"));
				$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array("xml"=>$xml));
				//$this->getHelper('redirector')->gotoSimpleAndExit('envoi', 'envoicourrier');				
			}
			
		}

		if(!empty($session->courrierCocheEnvoi))
		{
			foreach($session->courrierCocheEnvoi AS $page=>$reste)
			{
				foreach($reste AS $id=>$sauvegarde)
				{
					foreach($tableau AS $position => $infos)
					{
						if($infos['id'] == $id)
						{
							$tableau[$position]['typeEnvoi'] = $sauvegarde['type'];
							$tableau[$position]['couleur'] = $sauvegarde['couleur'];
							$tableau[$position]['archivage_legal'] = $sauvegarde['archivage_legal'];
							$tableau[$position]['archivage_standard'] = $sauvegarde['archivage_standard'];
							$tableau[$position]['check'] = $sauvegarde['check'];
						}
					}
				}
			}
		}
		// cocher des cases
		/*$post_caseCochee = ContextsManager::getInstance()->getRequest()->getParam('caseCochee');
		if(!is_null($post_caseCochee))
		{
			if(empty($session->courrierCoche))
			{
				$session->courrierCoche=array();
			}
			
			$flagPresent = 0;
			foreach ($session->courrierCoche as $cle=>$donnees)
			{
				if($donnees == $post_caseCochee)
				{
					$flagPresent = 1;
					$emplacement=$cle;
				}
			}
			if($flagPresent == 0)
			{
				$session->courrierCoche[] = $post_caseCochee;
			}
			else
			{
				if(count($session->courrierCoche)==1)
				{
					unset($session->courrierCoche);
				}
				else
				{
					unset($session->courrierCoche[$emplacement]);
				}
			}
			
			$arrayTempo = array();
			foreach($tableau as $cle=>$infos)
			{
			
				if($infos['id']== $post_caseCochee)
				{
					$position = $cle;
					$post_type = ContextsManager::getInstance()->getRequest()->getParam('type');
					$post_couleur = ContextsManager::getInstance()->getRequest()->getParam('couleur');
					$post_archivage_legal = ContextsManager::getInstance()->getRequest()->getParam('archivage_legal');
					$post_archivage_standard = ContextsManager::getInstance()->getRequest()->getParam('archivage_standard');
					$arrayTempo = array('id'=>$infos['id'],'date'=>$infos['date'], 'destinataire'=>$infos['destinataire'], 
					'objet'=>$infos['objet'], 'typeEnvoi'=>$post_type[$post_caseCochee], 'couleur'=>$post_couleur[$post_caseCochee], 'archivage_legal'=>$post_archivage_legal[$post_caseCochee], 'archivage_standard'=>$post_archivage_standard[$post_caseCochee]);
		
				}
			}
			if(!empty($arrayTempo))
			{
				$tableau[$position] = $arrayTempo;
			}
		}
		*/
		//$session->tableau = $tableau;
		//Zend_debug::dump($session->courrierCocheEnvoi);die;
		Zend_View_Helper_PaginationControl::setDefaultViewPartial('common/pagination3.phtml');
		$page = Zend_paginator::factory($tableau);
		$page->setItemCountPerPage((int)nombre_page_envoi_courrier);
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
			$listeTypeEnvoi[] = array('id'=>$resultat['Name'], 'libelle'=>$resultat['LibelleLong']);
		}
		$formatRAR = "SELECT Name, LibelleLong FROM tr_nomenclatures WHERE xType='NmDcCoEmisARDemat' ORDER BY Ordre";
		$resultRAR = $db->fetchAll($formatRAR);
		$listeFormatRAR = array();
		foreach($resultRAR as $resultat)
		{
			$listeFormatRAR[] = array('id'=>$resultat['Name'], 'libelle'=>$resultat['LibelleLong']);
		}
		
		/*$this->view->listeTypeEnvoi = $listeTypeEnvoi;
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
				$formatRAR = "SELECT Name, LibelleLong FROM tr_nomenclatures WHERE xType='NmDcCoEmisARDemat' ORDER BY Ordre";
				$resultRAR = $db->fetchAll($formatRAR);
				
				$listeFormatRAR = array();
				foreach($resultRAR as $resultat_RAR)
				{
					$listeTypeEnvoi[] = array('id'=>$resultat['Name'].'+'.$resultat_RAR['Name'], 'libelle'=>$resultat_RAR['LibelleLong']);
				}
			}
		}*/
		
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
		
		// -------------------------- Format Archivage standard -------------------------------
		$ArchivageStandard = "SELECT * FROM nmdccoemisarchstd ORDER BY ordre ASC";
		$result = $db->fetchAll($ArchivageStandard);
		$this->view->listeArchivageStandard = $result;
		
		// -------------------------- Format Archivage légal -------------------------------
		$ArchivageLegal = "SELECT * FROM nmdccoemisarchlegal ORDER BY ordre ASC";
		$result = $db->fetchAll($ArchivageLegal);
		$this->view->listeArchivageLegal = $result;
		
			
		$this->_helper->layout->setLayout('listeenvoicourrier');
	}
	
	public function envoiAction()
	{
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		
		if(empty($session->courrierCocheEnvoi))
		{
			$xml = base64_encode(urlencode("TRANS:DossierMP/act_AssCourrierEnvoi"));
			$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array("xml"=>$xml));
			//$this->getHelper('redirector')->gotoSimpleAndExit('index', 'envoicourrier');
		}
		
		// On enlève les variable de session contenant les liens vers les menus
		unset($session->actionEnCours);
		unset($session->nouvellesActions);
		unset($session->dossiers);
		unset($session->archives);
		
		$tableau[] = array("url"=>array('controller'=>"preparationcourrier",'action'=>"nouveau"), "libelle"=>"Nouveau courrier");
		$session->nouvellesActions=$tableau;
		$session->titremenu ="Courrier";
		
		$liensUtiles = array(
					/*array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet'),
					array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet')*/
				);
		$this->view->liensUtiles = $liensUtiles;
		$this->view->title = "Envoi des courriers";
		
		$tableauTarifs = $this->retourTarif();
		
		$somme = $tableauTarifs['somme'];
		
		$this->view->encours = $somme;
		
		$in = "";
		
		foreach ($session->courrierCocheEnvoi AS $page=>$reste)	
		{                           
			foreach ($reste AS $idCourrier => $donnees)
			{  
				if($donnees['check']=='on')
				{
					$in .= $idCourrier. ",";
				}
			}
		}
		if(empty($in))
		{
			$xml = base64_encode(urlencode("TRANS:DossierMP/act_AssCourrierEnvoi"));
			$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array("xml"=>$xml));
			//$this->getHelper('redirector')->gotoSimpleAndExit('index', 'envoicourrier');
		}
		$in = substr($in, 0, -1);
		$requete = "SELECT Id, DCreation AS date, c_Destinataire AS courrier_destinataire, Intitule AS courrier_objet FROM dccourrieremis_completeread WHERE fkClient=".$session->ClientId." 
					  AND fkDossier=".$session->DossierId." AND Id IN($in)";
		$post_adresseChangement = ContextsManager::getInstance()->getRequest()->getParam("adresseChangement");
		$page = $this->_getParam('page');
		$page = ($page==''?1:$page);
		$this->view->numeroPage = $page;
		
		if(!empty($session->lePostEnvoiCourrier))
		{
			ContextsManager::getInstance()->getRequest()->setParams($session->lePostEnvoiCourrier);
			unset($session->lePostEnvoiCourrier);
		}
		$this->modifSession($lepost,$page);//On enregistre les modifications effectuées
		if(!empty($post_adresseChangement))
		{
			$session->lePostEnvoiCourrier = $lepost;
			//redirection vers la bonne page
			$this->getHelper('redirector')->gotoSimpleAndExit('envoi', 'envoicourrier',null,array('page'=>$post_adresseChangement));
		}
		
		$post_changeOrdre = ContextsManager::getInstance()->getRequest()->getParam("changeOrdre");
		$orderBy = $this->triGlobal($post_changeOrdre);
		/*// Appel à la fontion de tri :
		// par défaut, c'est la date par ordre décroissant:
		$actif = 'date';
		$ordre= 'decroissant';
		$post_idCourrier = ContextsManager::getInstance()->getRequest()->getParam('idCourrier');
		$post_caseCochee = ContextsManager::getInstance()->getRequest()->getParam('caseCochee');
		if(!empty($post_changeOrdre )||!empty($session->tri_donnees))
		{
			if(!empty($post_changeOrdre) && empty($post_idCourrier) && empty($post_caseCochee))
			{
				$post_actif = ContextsManager::getInstance()->getRequest()->getParam('actif');
				$post_croissant = ContextsManager::getInstance()->getRequest()->getParam('croissant');
				$post_decroissant = ContextsManager::getInstance()->getRequest()->getParam('decroissant');
				$orberBy_array = triOrder($post_changeOrdre,$post_actif,$post_croissant,$post_decroissant);
				$ordre = $orberBy_array['ordre'];
				$actif = $orberBy_array['actif'];
				$session->tri_donnees=array('ordre'=>$ordre, 'actif'=>$actif);
			}
			elseif(!empty($session->tri_donnees))
			{
				$ordre =$session->tri_donnees['ordre'];
				$actif = $session->tri_donnees['actif'];
			}
		}
		
		$orderBy = " ORDER BY LOWER(";
		if($actif == 'date')
		{
			$orderBy .= "DCreation";
		}
		
		elseif($actif == 'destinataire')
		{
			$orderBy .= "c_Destinataire";
		}
		elseif($actif == 'objet')
		{
			$orderBy .= "c_objet";
		}
		elseif($actif == 'montant')
		{
			$orderBy= "";
		}
		
		
		$fc = Zend_Controller_Front::getInstance();
		if($ordre=='croissant')
		{
			$this->view->icone = "<img src='".$fc->getBaseUrl()."/img/icone_down.gif'>";
			$this->view->croissant = 'oui';
			$this->view->decroissant = "";
			if(!empty($orderBy))
			{
				$orderBy .= ") ASC";
			}
			
		}
		else
		{
			$this->view->icone = "<img src='".$fc->getBaseUrl()."/img/icone_up.gif'>";
			$this->view->croissant = '';
			$this->view->decroissant = "oui";
			
			if(!empty($orderBy))
			{
				$orderBy .= ") DESC";
			}
		}
		$this->view->actif=$actif;
		*/
		$requete .= $orderBy;
		$result = $db->fetchAll($requete);
		
		$tableau= array();
		foreach($result as $resultat)
		{
			$date = conversionDateEGD($resultat['date'],false, 'court');
			$tarif = 0;
			foreach ($tableauTarifs AS $infos)
			{
				if($infos['id']==$resultat['Id'])
				{
					$tarif = $infos['tarif'];
					break;
				}
			}
			$tableau[] = array('id'=>$resultat['Id'],'date'=>$date, 'destinataire'=>str_replace("\n","<br>",$resultat['courrier_destinataire']), 
								'objet'=>$resultat['courrier_objet'], 'tarif'=>$tarif);
		}
		
		if($actif == 'montant')
		{
			// Tri du tableau selon le montant:
			$tableauDesTarifs = array();
			foreach($tableau AS $infos)
			{
				$tableauDesTarifs[$infos['id']] = $infos['tarif'];
			}
			if($ordre == 'croissant')
			{
				asort($tableauDesTarifs);
			}
			else 
			{
				arsort($tableauDesTarifs);
			}
			
			$tableauInter = array();
			foreach ($tableauDesTarifs AS $cle=>$array)
			{
				foreach ($tableau AS $array_tableau)
				{
					if($array_tableau['id'] == $cle)
					{
						$tableauInter[] = $array_tableau;
					}
				}
			}
			$tableau = $tableauInter;
		}
		Zend_View_Helper_PaginationControl::setDefaultViewPartial('common/pagination3.phtml');
		$page = Zend_paginator::factory($tableau);
		$page->setItemCountPerPage((int)nombre_page_envoi_courrier);
		$page->getItemsByPage($this->_getParam('page'));
		$page->setCurrentPageNumber($this->_getParam('page'));
		//zend_debug::dump($page);die();
		$this->view->listeCourrier = $page;
		$this->view->tableauTarif = $tableauTarifs;
		
		$post_envoyerCourrier = ContextsManager::getInstance()->getRequest()->getParam('envoyerCourrier');
		$post_annuler = ContextsManager::getInstance()->getRequest()->getParam('annuler');
		$post_reapprovisionner = ContextsManager::getInstance()->getRequest()->getParam('reapprovisionner');
			
		if(!empty($post_envoyerCourrier))
		{
			$xml = base64_encode(urlencode("TRANS:DossierMP/act_AssCourrierEnvoi/act_AssCourrierEnvoi_TarifConfirm"));
			$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array("xml"=>$xml));
			//$this->getHelper('redirector')->gotoSimpleAndExit('envoi', 'envoicourrier');
			
		}
		elseif(!empty($post_annuler))
		{
			$xml = base64_encode(urlencode("TRANS:DossierMP/act_AssCourrierEnvoi"));
			$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array("xml"=>$xml));
			//$this->getHelper('redirector')->gotoSimpleAndExit('index', 'envoicourrier');
		}
		elseif(!empty($post_reapprovisionner))
		{
			$this->getHelper('redirector')->gotoSimpleAndExit('approvisionner', 'envoicourrier');
		}
		else
		{
			//Calcul de l'autorisation de découvert
			$config = new Zend_Config_Ini(dirname(__FILE__) . '/../config.ini', 'dbSection');
			$bddEcommerce = $config->db->params->dbnameecommerce;
			$requeteCcl = "SELECT ccl_en_cours, fta.fta_id, fta.fta_profil, fta.fta_decouvert, fta.fta_decouvert_devise FROM `".$bddEcommerce."`.compte_client ccl JOIN `".$bddEcommerce."`.offre_tarifaire fta ON ccl.fta_id = fta.fta_id WHERE ccl.ccl_id=".$session->ClientId;
			$resultCcl = $db->fetchAll($requeteCcl);
			$this->view->autorisationDecouvert = 0;
			if(strcasecmp("EUR", $resultCcl[0]["fta_decouvert_devise"])!=0)
			{
				
				if(strcasecmp($resultCcl[0]["fta_profil"],"SA")!=0) {
					require_once(adresseEquipementEcommerce);
					$equipement = new Equipement(false, null, null, $bddEcommerce);
					
					$abo = $equipement->aboEnCours($session->ClientId);
					$requetePrixAbo = "SELECT tar.tar_prix FROM `".$bddEcommerce."`.tarif_completeread tar WHERE tar_fta_id=".$resultCcl[0]["fta_id"]." AND tar.pro_reference LIKE '".$abo[0]["pro_reference"]."'";
					$resultPrixAbo = $db->fetchAll($requetePrixAbo);
					if(!empty($resultPrixAbo))
						$this->view->autorisationDecouvert = -1*$resultPrixAbo[0]["tar_prix"]*($resultCcl[0]["fta_decouvert"]/100);
				}
			}
			else
			{
				$this->view->autorisationDecouvert = -1*$resultCcl[0]["fta_decouvert"];
			}
			
			$this->_helper->layout->setLayout('tarifenvoicourrier');
			
			/*if($session->Profil=="PAR")
				$this->_helper->layout->setLayout('tarifenvoicourrier');
			else
				$this->_helper->layout->setLayout('confirmationenvoicourrier');
				//$this->getHelper('redirector')->gotoSimpleAndExit('confirmation', 'envoicourrier');*/
		}
	}
	
	public function confirmationAction()
	{
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		
		//cas du clic sur le lien du courrier pour afficher le détail
		$post_idCourrier = ContextsManager::getInstance()->getRequest()->getParam("idCourrier");
		$post_actionToDo = ContextsManager::getInstance()->getRequest()->getParam("actionToDo");
		
		if(!is_null($post_idCourrier) && !is_null($post_actionToDo) && strcmp($post_actionToDo, "detailCourrier")==0)
		{
			$session->CourrierId=$post_idCourrier;
			$xml = base64_encode("DOWN:act_DcCourrierEmis_CompleteRead?SESSION_DocumentId=".$post_idCourrier);
			$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array("xml"=>$xml));
			//$session->CourrierId=$post_idCourrier;
			//$this->getHelper('redirector')->gotoSimpleAndExit('detail', 'preparationcourrier');
		}
		
		// On enlève les variable de session contenant les liens vers les menus
		unset($session->actionEnCours);
		unset($session->nouvellesActions);
		unset($session->dossiers);
		unset($session->archives);
		
		$tableau[] = array("url"=>array('controller'=>"preparationcourrier",'action'=>"nouveau"), "libelle"=>"Nouveau courrier");
		$session->nouvellesActions=$tableau;
		$session->titremenu ="Courrier";
		
		$liensUtiles = array(
				);
		$this->view->liensUtiles = $liensUtiles;
		$this->view->title = "Envoi des courriers";
		
		$in = "";
		$nombreCourrier=0;
		foreach ($session->courrierCocheEnvoi AS $page=>$reste)	
		{                           
			foreach ($reste AS $courrierCoche =>$donnees)
			{  
				if($donnees['check']=='on')
				{
					$nombreCourrier++;
					$in.=$courrierCoche.",";
				}
				else
				{
					unset($session->courrierCocheEnvoi[$page][$courrierCoche]);
				}
			}
		}
		$in=substr($in, 0, -1);
		$requete = "SELECT dc.Id, dc.DCreation, dc.c_Destinataire, dc.Intitule, GROUP_CONCAT(pj.d_Intitule SEPARATOR '<br/>') AS PiecesJointes
		FROM dccourrieremis_completeread dc
		LEFT JOIN dccourrieremis_piecejointe pj ON (pj.fkClient = dc.fkClient AND pj.a_fkDocPrincipal = dc.Id)
		WHERE dc.fkClient=".$session->ClientId." AND dc.fkDossier=".$session->DossierId." AND dc.Id IN($in)
		GROUP BY Id";
		
		// Appel à la fontion de tri :
		// par défaut, c'est la date par ordre décroissant:
		$actif = 'date';
		$ordre= 'decroissant';
		$post_idCourrier = ContextsManager::getInstance()->getRequest()->getParam('idCourrier');
		$post_caseCochee = ContextsManager::getInstance()->getRequest()->getParam('caseCochee');
		$post_changeOrdre = ContextsManager::getInstance()->getRequest()->getParam("changeOrdre");
		if(!empty($post_changeOrdre )||!empty($session->tri_donnees))
		{
			if(!empty($post_changeOrdre) && empty($post_idCourrier) && empty($post_caseCochee))
			{
				$post_actif = ContextsManager::getInstance()->getRequest()->getParam('actif');
				$post_croissant = ContextsManager::getInstance()->getRequest()->getParam('croissant');
				$post_decroissant = ContextsManager::getInstance()->getRequest()->getParam('decroissant');
				$orberBy_array = triOrder($post_changeOrdre,$post_actif,$post_croissant,$post_decroissant);
				$ordre = $orberBy_array['ordre'];
				$actif = $orberBy_array['actif'];
				$session->tri_donnees=array('ordre'=>$ordre, 'actif'=>$actif);
			}
			elseif(!empty($session->tri_donnees))
			{
				$ordre =$session->tri_donnees['ordre'];
				$actif = $session->tri_donnees['actif'];
			}
		}
		$orderBy = " ORDER BY LOWER(";
		if($actif == 'date')
		{
			$orderBy .= "dc.DCreation";
		}
		
		elseif($actif == 'destinataire')
		{
			$orderBy .= "dc.c_Destinataire";
		}
		elseif($actif == 'objet')
		{
			$orderBy .= "dc.Intitule";
		}
		
		
		$fc = Zend_Controller_Front::getInstance();
		if($ordre=='croissant')
		{
			$this->view->icone = "<img src='".$fc->getBaseUrl()."/img/icone_down.gif'>";
			$this->view->croissant = 'oui';
			$this->view->decroissant = "";
			if(!empty($orderBy))
			{
				$orderBy .= ") ASC";
			}
			
		}
		else
		{
			$this->view->icone = "<img src='".$fc->getBaseUrl()."/img/icone_up.gif'>";
			$this->view->croissant = '';
			$this->view->decroissant = "oui";
			
			if(!empty($orderBy))
			{
				$orderBy .= ") DESC";
			}
		}
		$this->view->actif=$actif;
		
		$requete .= $orderBy;
		
		$result = $db->fetchAll($requete);
		
		//zend_debug::dump($result);die();
		$tableau= array();
		foreach($result as $resultat)
		{
			$date = conversionDateEGD($resultat['DCreation'],false, 'court');
			$tableau[] = array('id'=>$resultat['Id'],'date'=>$date, 'destinataire'=>$resultat['c_Destinataire'], 
								'objet'=>$resultat['Intitule'], 'PiecesJointes'=>$resultat['PiecesJointes']);
		}
		
		Zend_View_Helper_PaginationControl::setDefaultViewPartial('common/pagination3.phtml');
		$page = Zend_paginator::factory($tableau);
		$page->setItemCountPerPage((int)nombre_page_envoi_courrier);
		$page->getItemsByPage($this->_getParam('page'));
		$page->setCurrentPageNumber($this->_getParam('page'));
		//zend_debug::dump($page);die();
		$this->view->listeCourrier = $page;
		
		$post_ok = ContextsManager::getInstance()->getRequest()->getParam("ok");
		$post_annuler = ContextsManager::getInstance()->getRequest()->getParam("annuler");
		if(!empty($post_ok))
		{
			$post_confirmation = ContextsManager::getInstance()->getRequest()->getParam("confirmation");
			if(empty($post_confirmation))
			{
				$this->view->message = "Vous devez cocher la case <br>\"J'ai validé le(s) courrier(s) [...]\"<br>pour pouvoir envoyer les courriers.";
				$this->_helper->layout->setLayout('confirmationenvoicourrier');
			}
			elseif(!empty($session->courrierCocheEnvoi))
			{
			// On change le statut des courriers à "EnvoiEnCours" afin que l'automate sache quels sont les courriers à envoyer.
				$in = "";
				$nombreCourrier=0;
				$registry = Zend_Registry::getInstance();
				$dbConfig = $registry->get('dbConfig');
				$logger = Zend_Registry::get("logger");
				
				
				// Insertion du fichier qui va permettre de préparer la commande
				include_once(adressePayboxEcommerce);
				
				foreach ($session->courrierCocheEnvoi AS $page=>$reste)	
				{                          
					foreach ($reste AS $courrierCoche =>$donnees)
					{  
						if($donnees['check']=='on')
						{
							// On vérifie sur le statut est bien "OkPourEnvoi"
							$requeteOkPourEnvoi = "SELECT xStatut FROM tr_document WHERE fkClient=".$session->ClientId." AND fkDossier=".$session->DossierId." AND Id=".$courrierCoche;
							$resultatOkPourEnvoi = $db->fetchAll($requeteOkPourEnvoi);
							$logger->debug('Envoi Courrier : vérification du statut du courrier : '.$requeteOkPourEnvoi);
							if($resultatOkPourEnvoi)
							{
								$statut = $resultatOkPourEnvoi[0]['xStatut'];
							}
							if($statut=="OkPourEnvoi")
							{
								$sql = "CALL PS_DcCourrierEmis_UpdateStatut_Val(@xml, ".$session->UserId.", ".$session->ClientId.", ".$session->DossierId
							  			.", '".$courrierCoche."', 'EnvoiEnCours'); SELECT @xml;";
								$logger->debug('Envoi Courrier : changement du statut pour envoi courrier.');
							  	$mysqli = new mysqli($dbConfig->db->params->host,
										$dbConfig->db->params->username,
										$dbConfig->db->params->password,
										$dbConfig->db->params->dbname)or die ('Error connecting to mysql: ' . mysqli_error($mysqli));
			
								// Passage en UTF8 des infos
								$requeteInit="SET NAMES UTF8;";
								$mysqli->multi_query($requeteInit);
								if( $mysqli->multi_query($sql) ) 
								{
									$results = 0;
									do 
									{
										if ($result = $mysqli->store_result()) 
										{
											$xml = $result->fetch_row(); 
											$result->free();
											//Zend_debug::dump($xml);die();
											if($xml[0]!="<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>")
											{
												throw new Exception("Erreur MAJ statut courrier EnvoiEnCours");
											}
							
										}
									} 
									while($mysqli->next_result());	
								} 
								else 
								{
									throw new Exception("Erreur d'appel à la PS PS_DcCourrierEmis_UpdateStatut_Val");
								}
								$mysqli->close();
								$tableEcommerce = $dbConfig->db->params->dbnameecommerce;
								
								/**** Récupération d'information pour le prix et la référence du courrier, de l'archivage légal et de l'archivage standard  ****/
								$retour = getProductCourrier(null,$courrierCoche,$tableEcommerce,$session->ClientId,$session->DossierId,$session->fta_id);
								
								foreach ($retour AS $cle=>$reste)
								{
									if($reste['TAG'] == 'options_courrier')
									{
										$options_courrier = $reste['pro_reference'];
									}
									if($reste['TAG'] == 'archivage_legal')
									{
										$archivage_legal = $reste['pro_reference'];
									}
									if($reste['TAG'] == 'archivage_standard')
									{
										$archivage_standard = $reste['pro_reference'];
									}
								}
								/**** Préparation de la commande ****/
								if(!empty($options_courrier))
								{
									$cde_id = preparerCommande(null,$tableEcommerce, $session->UserId, $session->ClientId, $options_courrier,1,$courrierCoche);
									
									/**** Ajout des lignes de commande pour l'archivage ****/
									$retour_legal = true;
									$retour_standard = true;
									if(!empty($archivage_legal))
										$retour_legal = ajouterCommande(null,$tableEcommerce, $session->UserId, $session->ClientId, $cde_id, $archivage_legal,1,$courrierCoche);
									
									if(!empty($archivage_standard))
										$retour_standard = ajouterCommande(null,$tableEcommerce, $session->UserId, $session->ClientId, $cde_id, $archivage_standard,1,$courrierCoche);
									
									if(!$retour_legal || !$retour_standard)	
									{
										throw new Exception("Impossible d'ajouter une ligne de commande pour :".(!$retour_legal?"\n-l'archivage légal":"").(!$retour_standard?"\n-l'archivage standard":""));
									}
									/**** Validation de la commande ****/
									validerCommande(null,$tableEcommerce, $session->UserId, $session->ClientId, $cde_id);
									
									/**** Production de la commande ****/
									produire($cde_id,null,$tableEcommerce);
								}
								else
								{
									throw new Exception("Le produit de courrier n'est pas répertorié en base");
								}
							}
						}
						else
						{
							unset($session->courrierCocheEnvoi[$page][$courrierCoche]);
						}
					}
				}
				$xml = base64_encode(urlencode("TRANS:DossierMP/act_AssCourrierEnvoi/act_AssCourrierEnvoi_Validation"));
				$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array("xml"=>$xml));
			}
			else
			{
				throw new Exception('Perte d\'information sur les fichiers à envoyer');
			}
			
		}
		elseif(!empty($post_annuler))
		{
			unset($session->courrierCocheEnvoi);
			$xml = base64_encode(urlencode("TRANS:DossierMP/act_AssCourrierEnvoi"));
			$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array("xml"=>$xml));
			//$this->getHelper('redirector')->gotoSimpleAndExit('index', 'envoicourrier');
		}
		else
		{
			$this->_helper->layout->setLayout('confirmationenvoicourrier');
		}
	}
	
	public function envoieffectueAction()
	{
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		
		// On enlève les variable de session contenant les liens vers les menus
		unset($session->actionEnCours);
		unset($session->nouvellesActions);
		unset($session->dossiers);
		unset($session->archives);
		
		$post_retour = ContextsManager::getInstance()->getRequest()->getParam("retour");
		if(!empty($post_retour))
		{
			if(isset($session->courrierCocheEnvoi))
			{
				unset($session->courrierCocheEnvoi);
			}
			$xml = base64_encode(urlencode("TRANS:DossierMP/act_AssCourrierEnvoi"));
			$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array("xml"=>$xml));
		}
		
		$tableau[] = array("url"=>array('controller'=>"preparationcourrier",'action'=>"nouveau"), "libelle"=>"Nouveau courrier");
		$session->nouvellesActions=$tableau;
		$session->titremenu ="Courrier";
		
		$liensUtiles = array(
					/*array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet'),
					array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet')*/
				);
		$this->view->liensUtiles = $liensUtiles;
		$this->view->title = "Envoi des courriers";
		
		
		$in = "";
		$nombreCourrier = count($session->courrierCocheEnvoi);
		$compte = 0;
		foreach ($session->courrierCocheEnvoi AS $page=>$reste)	
		{                           
			foreach ($reste AS $idCourrier => $donnees)
			{  
				if($donnees['check']=='on')
				{
					$in .= $idCourrier. ",";
				}
			}
		}
		if(empty($in))
		{
			$xml = base64_encode(urlencode("TRANS:DossierMP/act_AssCourrierEnvoi"));
			$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array("xml"=>$xml));
		}
		$in = substr($in, 0, -1);
		$requete = "SELECT Id, DCreation AS date, c_Destinataire as courrier_destinataire, Intitule AS courrier_objet,xStatut AS statut FROM dccourrieremis_completeread WHERE fkClient=".$session->ClientId." 
					  AND fkDossier=".$session->DossierId." AND Id IN($in)";
		
		$post_changeOrdre = ContextsManager::getInstance()->getRequest()->getParam("changeOrdre");
		$orderBy = $this->triGlobal($post_changeOrdre);
		// Appel à la fontion de tri :
		// par défaut, c'est la date par ordre décroissant:
		
		$requete .= $orderBy;
		$logger = Zend_Registry::get("logger");
		$logger->debug("Requete envoi courrier = ".$requete);
		$result = $db->fetchAll($requete);
		//zend_debug::dump($result);die();
		$tableau= array();
		$fc = Zend_Controller_Front::getInstance();
		foreach($result as $resultat)
		{
			$date = conversionDateEGD($resultat['date'],false, 'court');
			$statutBrut = $resultat['statut'];
			/*if($statutBrut == 'PretAEnvoyer')
			{
				$statut = "Prêt à envoyer";
			}
			else*/if($statutBrut == 'EnvoiEnCours')
			{
				$statut = "Envoi en cours";
			}
			elseif($statutBrut == 'Envoye')
			{
				$statut = 'Envoyé';
			}
			elseif($statutBrut =='EchecEnvoi')
			{
				$statut = 'Echec de l\'envoi';
			}
			
			
			
			/*if(!empty($session->reponseCourrier))
			{
				foreach($session->reponseCourrier AS $reponse)
				{
					if($reponse['id']== $resultat['Id'])
					{
						//Zend_debug::dump($reponse['envoi']);
						if($reponse['envoi']===true)
						{
							$statut = 'Envoyé';
							$tousCourriers = array();
							$tousCourriers[] = $resultat['Id'];
							// Facture de l'envoi
							//$this->retourTarif($tousCourriers,null,'facture');
						}
						else
						{
							$id64 = base64_encode($reponse['id']);
							$statut = "Erreur envoi :<br><a href='#' onClick='javascript:window.open(\"".$fc->getBaseUrl()."/envoicourrier/erreur/id/$id64\",\"popup\",\"width=600,height=90,location=no,resizable=no,scrollbar=no,directories=no,menubar=no,status=no,toolbar=no\")'>Voir le message d'erreur</a>";
						}
					}
				}
			}
			else 
			{
				$statut = "Courrier non envoyé.";
			}*/
			
			$tableau[] = array('id'=>$resultat['Id'],'date'=>$date, 'destinataire'=>$resultat['courrier_destinataire'], 
								'objet'=>$resultat['courrier_objet'], 'statut'=>$statut);
			
		}
				
		if($actif == 'statut')
		{
			// Tri du tableau selon le montant:
			$tableauDesStatuts = array();
			foreach($tableau AS $infos)
			{
				$tableauDesStatuts[$infos['id']] = $infos['statut'];
			}
			if($ordre == 'croissant')
			{
				asort($tableauDesStatuts);
			}
			else 
			{
				arsort($tableauDesStatuts);
			}
			
			$tableauInter = array();
			foreach ($tableauDesStatuts AS $cle=>$array)
			{
				foreach ($tableau AS $array_tableau)
				{
					if($array_tableau['id'] == $cle)
					{
						$tableauInter[] = $array_tableau;
					}
				}
			}
			$tableau = $tableauInter;
		}
		
		Zend_View_Helper_PaginationControl::setDefaultViewPartial('common/pagination2.phtml');
		$page = Zend_paginator::factory($tableau);
		$page->setItemCountPerPage((int)nombre_page_envoi_courrier);
		$page->getItemsByPage($this->_getParam('page'));
		$page->setCurrentPageNumber($this->_getParam('page'));
		//zend_debug::dump($page);die();
		$this->view->listeCourrier = $page;
		$this->_helper->layout->setLayout('envoieffectuecourrier');
		
	}
	
	//Fonction qui retourne le prix et le produit d'un courrier
	/*public function getProductCourrier($idCour, $bddEcommerce) {
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$nombrePage = 1;
		// Connexion à la base EGD afin de récupérer les options :
		$requete = "SELECT Id, NbPages, Courrier_Envoi_NB_Couleur,Courrier_Envoi_Affr,Courrier_Envoi_ARDemat,ArchLegDuree,ArchStdDuree 
					FROM dccourrieremis_completeread WHERE fkClient=".$session->ClientId." 
					  AND fkDossier=".$session->DossierId." AND Id=".$idCour;
		$result = $db->fetchAll($requete);
		if(!empty($result))
		{
			foreach($result as $resultat)
			{
				$nbPages = $resultat['NbPages'];
				//Pages des pièces jointes
				$nbPagePJ = 0;
				//Récupération du nombre de pièce jointes
				$requetePJ = "SELECT URL_acces_doc AS url, a_fkDocAttache AS id FROM dccourrieremis_piecejointe d
								JOIN tr_document t ON t.Id=d.a_fkDocAttache
								WHERE d.fkClient=".$session->ClientId." 
							    AND d.fkDossier=".$session->DossierId."
							    AND d.a_fkDocPrincipal=$idCour"."
							    AND t.xFormatFichier='pdf'";
				
				$result = $db->fetchAll($requetePJ);
				if($result)
				{
					foreach ($result AS $infos)
					{
						$url = $infos['url'];
						$id = $infos['id'];
						$nbPagePJ = $this->retourneNombrePagePdf ( $url );
						// Update de la BDD
						$update = "UPDATE `tr_document` SET `NbPages` = '$nombre_page',`DMaj` = NOW( ) WHERE `tr_document`.`Id` =".$id. " AND fkClient = ".$session->ClientId." AND fkDossier = ".$session->DossierId;
						$db->query($update);
					}
				}
						
				if(!empty($nbPages))
				{
					$nombrePage = $nbPages;
				}
				else
				{
					$nombrePage = 0;
				}
				$typeEnvoi = $resultat['Courrier_Envoi_Affr'];
				
				if(!empty($resultat['Courrier_Envoi_ARDemat']))
				{
					$typeEnvoi = $resultat['Courrier_Envoi_Affr'].'+'.$resultat['Courrier_Envoi_ARDemat'];
				}
				
				$couleur= $resultat['Courrier_Envoi_NB_Couleur'];
				$archivage_legal = $resultat['ArchLegDuree'];
				$archivage_standard = $resultat['ArchStdDuree'];
			}
			
			// Nombre de pages avec les PJ
			$nombrePage = $nombrePage + $nbPagePJ;
			
			$options = $nombrePage.'+'.$couleur.'+'.$typeEnvoi;
			$archivage_legal = 'LEG'.$archivage_legal;
			$archivage_standard = "STD".$archivage_standard;
		}
		
		$tar_id = array();
		$prix_type = array();
		$pro_id = array();
		$pro_reference = array();
		
		$tabPrixPro = array();
		
		// ------ Recherche du tarif
		$requete = "(SELECT * FROM `".$bddEcommerce."`.`tarif_completeread` t 
					WHERE t.pro_courrier_options = '".$options."' AND t.fta_id=".$session->fta_id.")
					UNION
					(SELECT * FROM `".$bddEcommerce."`.`tarif_completeread` t
					WHERE t.pro_courrier_options = '".$archivage_legal."' AND t.fta_id=".$session->fta_id.")
					UNION
					(SELECT * FROM `".$bddEcommerce."`.`tarif_completeread` t
					WHERE t.pro_courrier_options = '".$archivage_standard."' AND t.fta_id=".$session->fta_id.")";
		$resultat = $db->fetchAll($requete);
		if(!empty($resultat))
		{
			foreach($resultat AS $donnee)
			{
				$tabPrixPro[] = array();
				$index = count($tabPrixPro)-1;
				
				$tabPrixPro[$index]['tar_id'] = $donnee['tar_id'];
				$tabPrixPro[$index]['tar_prix'] = $donnee['tar_prix'];
				$tabPrixPro[$index]['tar_pro_id'] = (int) $donnee['pro_id'];
				$tabPrixPro[$index]['pro_reference'] = $donnee['pro_reference'];
			}
		}
		return $tabPrixPro;
		
	}*/
	
	public function erreurAction()
	{
		$id_to_affiche = base64_decode(ContextsManager::getInstance()->getRequest()->getParam('id'));
		$session=Zend_Registry::get('session');
		foreach($session->reponseCourrier AS $reponse)
		{
			if($reponse['id']== $id_to_affiche)
			{
				$erreur = $reponse['message'];
				break;
			}
		}
		$this->view->title = "Erreur envoi";
		$this->view->erreur = $erreur;
		$this->_helper->layout->setLayout('erreurenvoicourrier');
	}
	
	/*
	 * Affichage d'informations en vue d'un rechargement de compte
	 */
	public function approvisionnerAction()
	{
		$session=Zend_Registry::get('session');
		$db= Zend_Db_Table_Abstract::getDefaultAdapter();
		$post_sendPayBox = ContextsManager::getInstance()->getRequest()->getParam('sendPayBox');
        if(!empty($post_sendPayBox))
        {
        	$post_choix = ContextsManager::getInstance()->getRequest()->getParam('choix');
			$post_choix = strtolower($post_choix);
        	$post_conditions = ContextsManager::getInstance()->getRequest()->getParam('conditions');
			$post_prix1 = ContextsManager::getInstance()->getRequest()->getParam('prix1');
			$post_prix2 = ContextsManager::getInstance()->getRequest()->getParam('prix2');
        	$erreur=false;
        	$sautLigne="";
        	if(!isset($post_conditions) || strcmp($post_conditions, "on")!=0)
        	{
        		$erreur=true;
        		$this->view->messErreur.=$sautLigne."Vous devez valider les conditions générales de vente.";
        		$sautLigne="<br>";
        		$this->view->conditions=false;
        	}
        	elseif(isset($post_conditions) && strcmp($post_conditions, "on")==0)
        	{
        		$this->view->conditions=true;
        	}
        	if(!isset($post_choix) || (strcmp($post_choix,"cb")!=0 && strcmp($post_choix,"cheque")!=0 && strcmp($post_choix,"tel")!=0))
        	{
        		$this->view->messErreur.=$sautLigne."Vous devez choisir votre mode de paiement.";
        		$sautLigne="<br>";
        	}
        	if(isset($post_choix) && strcmp($post_choix,"cb")==0 && isset($post_prix1) && isset($post_prix2) && !is_numeric($post_prix1.".".$post_prix2))
        	{
        		$erreur=true;
        		$this->view->messErreur.=$sautLigne."Merci de bien vouloir saisir un montant valide.";
        		$sautLigne="<br>";
        	}
        	$this->view->prix1 = (isset($post_prix1)) ? $post_prix1 : "";
        	$this->view->prix2 = (isset($post_prix2)) ? $post_prix2 : "";
        	
        	$this->view->erreur=$erreur;
        	if($erreur)
        	{
        		switch($post_choix)
        		{
        			case "cb":
        						$this->view->cb = true;
        						break;
        			case "tel":
        						$this->view->tel = true;
        						break;
        			case "cheque":
        						$this->view->cheque = true;
        						break;
        			default:
        						$this->view->cb = false;
        						$this->view->tel = false;
        						$this->view->cheque = false;
        						break;
        		}
        	}
        	else
        	{
        		
        		$session->resultat_post = ContextsManager::getInstance()->getRequest()->getParams();
        		$this->getHelper('redirector')->gotoSimpleAndExit('resultat', 'envoicourrier');		
        	}
        	
        }
        $this->_helper->layout->setLayout('approvisionner');	
	}
	/*
	 * Affichage d'informations en vue d'un rechargement de compte
	 */
	public function resultatAction()
	{
		$db= Zend_Db_Table_Abstract::getDefaultAdapter();
		$session=Zend_Registry::get('session');
		$post_choix = strtolower($post_choix);
        $post_prix1 = ContextsManager::getInstance()->getRequest()->getParam('prix1');
		$post_prix2 = ContextsManager::getInstance()->getRequest()->getParam('prix2');
	    
		/*$post_choix = ContextsManager::getInstance()->getRequest()->getParam('choix');
		$post_choix = strtolower($post_choix);
        $post_confirmation = ContextsManager::getInstance()->getRequest()->getParam('confirmation');
		$post_montant = ContextsManager::getInstance()->getRequest()->getParam('montant');
		$post_prix1 = ContextsManager::getInstance()->getRequest()->getParam('prix1');
		$post_prix2 = ContextsManager::getInstance()->getRequest()->getParam('prix2');
	    var_dump($post_choix, $post_confirmation, $post_montant, $post_prix1, $post_prix2);
		die();
		if(!empty($session->resultat_post))
		{
			ContextsManager::getInstance()->getRequest()->setParams($session->resultat_post);
			//Cas ou le client a choisis le mode cb
			if(isset($post_choix) && strcmp($post_choix,"cb")==0 && isset($post_prix1) && isset($post_prix2) && is_numeric($post_prix1.".".$post_prix2))
        	{
        		$this->view->montant = floatval($post_prix1.".".$post_prix2)*100;
        		$this->view->message = "Vous allez être envoyé vers le site de paiement sécurisé afin de recharger votre compte ...";
        		$this->view->confirm = true;
        	}
        	elseif(isset($post_choix) && strcmp($post_choix,"cheque")==0)
        	{
        		$this->view->message = "Vous avez choisis le mode de paiment par chèque.<br>Afin de créditer votre compte, merci d'établir un chèque daté et signé à l'ordre de « TutelleAuQuotidien.fr », et de l'envoyer muni du <a href='' title='Télécharger le bon de commande'>bon de commande</a> dûment rempli à l'adresse suivante :<br>TutelleAuQuotidien.fr<br>xxxxxxx<br><br>A réception du chèque, votre compte sera crédité du montant indiqué.";
        	}
        	elseif(isset($post_choix) && strcmp($post_choix,"tel")==0)
        	{
        		$this->getHelper('redirector')->gotoSimpleAndExit('index', 'envoicourrier');
        	}
        	else
        	{
        		$this->view->message = "Une erreur est survenue.";
        	} 
        	unset($session->resultat_post);
		}
        elseif(isset($post_confirmation) && isset($post_montant) && $post_confirmation && is_numeric($post_montant))*/
        if(isset($post_choix) && isset($post_prix1) && isset($post_prix2) && is_numeric(floatval($post_prix1.".".$post_prix2)*100))
        {
        	
			include_once(adressePayboxEcommerce);
			include_once(adresseClassPaybox);
			// commande du courrier
			// TODO Intégrer les appels à liste fonction
			$this->_redirect(sendPayBoxAbo(floatval($post_prix1.".".$post_prix2)*100,'courrier',null,0, adresseEgd, null, 'ecommerce')); // 0 = $cde_id;
			/*$array = $this->sendPayBox($session->UserId, $post_montant,'courrier',null,0, adresseEgd); // 0 = $cde_id;
			//$array = $this->sendPayBox($session->UserId, $_POST["montant"]);
            $PBX_LANGUE ='FRA';
            $MOD = '/home/kleedev/www/paybox/cgi-bin/modulev2.cgi';
            // Attention il faut donner le bon chemin vers votre module : modulev2.cgi
            $PBX = ' PBX_MODE='.$array['PBX_MODE'].' PBX_LANGUE='.$array['PBX_LANGUE'].' PBX_SITE='.$array['PBX_SITE'].' PBX_RANG='.$array['PBX_RANG'].' PBX_IDENTIFIANT='.$array['PBX_IDENTIFIANT'].' PBX_TOTAL='.$array['PBX_TOTAL'].' PBX_DEVISE='.$array['PBX_DEVISE'].' PBX_CMD='.$array['PBX_CMD'].' PBX_PORTEUR='.$array['PBX_PORTEUR'].' PBX_RETOUR='.$array['PBX_RETOUR'].' PBX_EFFECTUE='.$array['PBX_EFFECTUE'].' PBX_REFUSE='.$array['PBX_REFUSE'].' PBX_ANNULE='.$array['PBX_ANNULE'];
            echo shell_exec($MOD.$PBX);die();*/
        }
        else
        {
        	$this->view->message = "Une erreur est survenue.";
        }
        $this->_helper->layout->setLayout('resultat_appro');		
        	
	}
	public function crediterAction()
	{
		$session=Zend_Registry::get('session');
		$db= Zend_Db_Table_Abstract::getDefaultAdapter();
		$post_retour = ContextsManager::getInstance()->getRequest()->getParam('retour');
		if(!isset($post_retour ))
        {
        	$param="?retour=erreur";
        }
        else
        {
        	$post_param = ContextsManager::getInstance()->getRequest()->getParam('param');
			if(isset($post_param))
        	{
        		$cle = "aéf42!§;:MKLOP==";
				$reapprov=base64_decode($post_param);
				$reapprov = str_replace($cle, '', $reapprov);
				$reapprov=base64_decode($reapprov);
				$reapprov = explode("/", $reapprov);
        		if($this->crediter($reapprov[0],($reapprov[1]/100)))
					$param = array('retour'=>'succes');
        		else
					$param = array('retour'=>'erreur');
        			
        	}
        	else
        	{
        		$param = array('retour'=>'erreur');
        	}
        }
		$this->getHelper('redirector')->gotoSimpleAndExit('resultat', 'envoicourrier',null,$param);
       
	}
	/*
	 * Affichage d'informations en vue d'un rechargement de compte
	 */
	private function sendPayBox($idJoomla, $montant,$type='reapprov',$nouvelle_fta_id=0,$cde_id, $baseUrl,$infosJoomla=null,$table=null)
	{
		$arrayDonnee=array();
	
		$db= Zend_Db_Table_Abstract::getDefaultAdapter();        	
        $config = $db->getConfig();
		$bddjoomla = $config["dbusersjoomla"];
		$bddecommerce = $config['dbnameecommerce'];
		$requete = "SELECT ju.email, u.ccl_id FROM `$bddecommerce`.utilisateur u JOIN `$bddjoomla`.jos_users ju ON u.jos_users_id=ju.id WHERE ju.id=$idJoomla";
		$resultat = $db->fetchAll($requete);
		if(count($resultat)!=0 && $resultat[0]["ccl_id"]>0)
		{
			$mail = $resultat[0]["email"];
			$id =$resultat[0]["ccl_id"];
		}
		else
		{
			$this->getHelper('redirector')->gotoSimpleAndExit('index', 'forbidden');
		}
	  		
		$lic_id = $this->mosMakePassword(16);
		$cle = "aéf42!§;:MKLOP==";
		$reapprov=base64_encode($cle.base64_encode($id."/".$montant));
		if($type=='courrier')
		{
			 $arrayDonnee = array('PBX_MODE' =>"4", // appel en ligne de commande
	   			'PBX_LANGUE' => "FRA",
				'PBX_SITE' => "1999888", // Site Paybox
				'PBX_RANG' => "99", // Rang Paybox
				'PBX_IDENTIFIANT' => "2", // Identifiant Paybox
				'PBX_TOTAL' => $montant, // la valeur en centième d'euros, soit 1000 = 10,00 € *
				'PBX_DEVISE' => "978",
				'PBX_CMD' => $lic_id, // Le numéro de la commande *
				'PBX_PORTEUR' => $mail,// l'email du client pour qu'il reçoive son ticket *
				'PBX_RETOUR' => "auto:A;amount:M;ident:R;trans:T;carte:C;tran:S;dat:D;erreur:E",
				'PBX_EFFECTUE' => $baseUrl.'envoicourrier/crediter?retour=succes&param='.$reapprov,
				'PBX_REFUSE' => $baseUrl.'envoicourrier/resultat?retour=refus',
				'PBX_ANNULE' =>$baseUrl.'envoicourrier/resultat?retour=annule'
			);
		}
		

		return array_map('escapeshellarg',$arrayDonnee);   
	
	}

	/* fonction de joomla pour créer des mots de passes
	 * utilisée dans la fonction de génération du tableau pour le paiement par CB via PayBox
	 * */
    private function mosMakePassword($length) {
        $salt = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        $len = strlen($salt);
        $makepass="";
        mt_srand(10000000*(double)microtime());
        for ($i = 0; $i < $length; $i++)
            $makepass .= $salt[mt_rand(0,$len - 1)];
    	return $makepass;
    }
    
    
    /*fonction créditer pour créditer un compte*/
    private function crediter($ccl_id, $prix)
	{
		$db= Zend_Db_Table_Abstract::getDefaultAdapter();
		$config = $db->getConfig();
		$bddecommerce = $config["dbnameecommerce"];
		if(!empty($ccl_id) && is_numeric($prix))
		{
			$update = "UPDATE `$bddecommerce`.`compte_client` SET `ccl_en_cours` = ( IFNULL(`ccl_en_cours`, 0) + $prix ) WHERE `$bddecommerce`.`compte_client`.`ccl_id` =".$ccl_id.";";	
	        $db->query($update);
	        $this->paiement($ccl_id, $prix);
	        return true;
		}
		return false;
	}
	
	/*fonction de paiement*/
	private function paiement($ccl_id, $montant, $rib=null, $type='CB')
	{
		$db= Zend_Db_Table_Abstract::getDefaultAdapter();
		$config = $db->getConfig();
		$bddecommerce = $config["dbnameecommerce"];
		if($type == 'CB')
		{
			$spa_id = 1;
			$mop_id = 1;
			$date_recept = 'NOW()';
		}
		if($type == 'CHEQUE' || $type == 'PRELEVEMENT')
		{
			$spa_id = 2;
			$mop_id = 2;
			$date_recept = 'NULL';
		}
		if(!empty($rib))
		{
			$prb_id = "'".$rib."'";
		}
		else
		{
			$prb_id = "NULL";
		}
		
		$requeteSelect = "INSERT INTO `$bddecommerce`.`paiement` (`ccl_id` ,`spa_id` ,`prb_id` ,`mop_id` ,`pai_date` ,`pai_montant` ,`pai_num_cheque` ,`pai_identifiant_partenaire` ,`pai_date_reception_paiement`)
						VALUES ('$ccl_id', '$spa_id', $prb_id , '$mop_id', NOW( ) , '$montant', NULL , NULL , $date_recept);";
		$db->query($requeteSelect);
	}

	
	
	
	private function moduleenvoiAction($idCourrier)
	{
		$logger = Zend_Registry::get("logger");
		$session=Zend_Registry::get('session');
		//$this->tabcourrier=array();
		$this->courrier_attach = array();
		if(!is_array($session->erreur))
		{
			$session->erreur = array();
		}
		// Requête de récupération des données utiles
		// Courrier_Envoi_NB_Couleur 	Courrier_Envoi_Affr 	Courrier_Envoi_ARdemat 	Courrier_Envoi_NbPg 	ArchLegDuree ArchStdDuree
		
		$requete = "SELECT d.emetteur,d.destinataire,d.Doc_nom,d.URL_acces_doc,d.Courrier_Envoi_NB_Couleur,d.Courrier_Envoi_Affr,d.Courrier_Envoi_ARDemat, Intitule AS courrier_objet 
					FROM tr_document d 
					WHERE d.Id = " . $idCourrier . " AND fkClient = " . $session->ClientId . " 
					AND fkDossier = " . $session->DossierId . " ";
				//	AND fkUserCreation  = " . $session->PersonneProtegeeId . ";";
		
		$db = Zend_Registry::getInstance ()->get( 'db' );
		$logger->debug("Envoi courrier : execution de la requete : ".$requete);
		$resultat = $db->fetchAll ( $requete );
		// et rassembler les données dans le tableau $tares
		$tabres = array();
		//zend_debug::dump($requete);die();
		foreach($resultat[0] as $k => $v)
		{
			$tabres[$k] = $v;
		}
		if(empty($resultat[0]['emetteur']))
		{
			// Pas emetteur, on va le cherche dans ecommerce.compte_client et ecommerce.adresse
			$db = Zend_Db_Table_Abstract::getDefaultAdapter();
			$config = $db->getConfig('dbSection');
			$dbecommerce = $config ["dbnameecommerce"];
			$sql = "SELECT a.adr_adresse1,adr_adresse2,adr_adresse3,adr_adresse4,adr_ville,adr_code_postal,adr_nom_pays FROM `".$dbecommerce."`.adresse a,`".$dbecommerce."`.compte_client c WHERE c.adr_id = a.adr_id AND c.ccl_id = " . $session->ClientId;
			$result = $db->fetchAll($sql);
			// Formatage du bloc adresse de l'expéditeur
			$addexpe = '';
			if($result)
			{
				$addexpe .= trim(stripslashes($result[0]['adr_adresse1']));
				if(!empty($result[0]['adr_adresse2']))
				{
					$addexpe .= "\n".stripslashes($result[0]['adr_adresse2']);
				}
				if(!empty($result[0]['adr_adresse3']))
				{
					$addexpe .= "\n".stripslashes($result[0]['adr_adresse3']);
				}
				if(!empty($result[0]['adr_adresse4']))
				{
					$addexpe .= "\n".stripslashes($result[0]['adr_adresse4']);
				}
				if(!empty($result[0]['adr_code_postal']))
				{
					$addexpe .= "\n".stripslashes($result[0]['adr_code_postal']."  ".strtoupper($result[0]['adr_ville']));
				}
				if(!empty($result[0]['adr_nom_pays']))
				{
					$addexpe .= "\n".strtoupper(stripslashes($result[0]['adr_nom_pays']));
				}
				// mise à jour de tabres
				$tabres['emetteur'] = $addexpe;
			}
		}
	
		//Objet
		$this->tabcourrier ['Subject'] = utf8_decode($tabres['courrier_objet']);
		
		// Coordonnées
		$this->tabcourrier ['FromBlockAddress'] = utf8_decode(trim($tabres['emetteur']));
		$this->tabcourrier ['ToBlockAddress'] = utf8_decode(trim($tabres['destinataire']));
		
		// récupération des données d'expéditeur :
		$requete = "SELECT CONCAT(Denomination_NP,' - fkDossier=',fkDossier) AS FromName FROM peprotegee_completeread WHERE fkClient=".$session->ClientId." AND fkDossier=".$session->DossierId;
		$result = $db->fetchAll($requete);
		$fromName = $result[0]['FromName'];
		$requete = "SELECT CONCAT(ccl_raison_sociale,' - fkClient=',ccl_id) AS FromCompany FROM peclient WHERE ccl_id=".$session->ClientId;
		$result = $db->fetchAll($requete);
		$fromCompany = $result[0]['FromCompany'];
		$this->tabcourrier ['FromName'] = utf8_decode(trim($fromName));
		$this->tabcourrier ['FromCompany'] = utf8_decode(trim($fromCompany));
		$this->tabcourrier ['FromDept'] = utf8_decode(trim('DocId='.$idCourrier));
		
		// Ajout des options d'envoi
		// NB - COULEUR
		if($tabres['Courrier_Envoi_NB_Couleur']=="NB")
		{
			$this->tabcourrier ['Color'] = "N";
		}
		else
		{
			$this->tabcourrier ['Color'] = "Y";
		}
		
		// Type envoi
		if($tabres['Courrier_Envoi_Affr']=="LSP")
		{
			$this->tabcourrier ['StampType'] = "U";
		}
		elseif($tabres['Courrier_Envoi_Affr']=="LSE")
		{
			$this->tabcourrier ['StampType'] = "E";
		}
		elseif($tabres['Courrier_Envoi_Affr']=="LR")
		{
			$this->tabcourrier ['StampType'] = "R1";
		}
		elseif($tabres['Courrier_Envoi_Affr']=="LRAR")
		{
			$this->tabcourrier ['StampType'] = "R1";
			if($tabres['Courrier_Envoi_ARDemat']=="AR")
			{
				$this->tabcourrier ['AskReceipt'] = "Y";
			}
		}
		
		if (! empty ( $tabres['URL_acces_doc'] )) 
		{
			// Recherche du pdf pour envoi du courrier
			$tabpdf = explode('.',$tabres['URL_acces_doc']);
			$pdf = $tabpdf[0].".pdf";
			array_push($this->courrier_attach, $pdf);
			
			// Ajout des pièces jointes de la BDD
			$requetePJ = "SELECT URL_acces_doc AS 'adresse' FROM dccourrieremis_piecejointe dcp LEFT JOIN tr_document trd ON trd.Id=dcp.a_fkDocAttache
							WHERE dcp.fkClient=".$session->ClientId." 
						    AND dcp.fkDossier=".$session->DossierId."
						    AND a_fkDocPrincipal=$idCourrier";
			$logger->debug("Ajout des pièces jointes liées au document : ".$requetePJ);
			$result = $db->fetchAll($requetePJ);
			
			foreach ($result AS $infos)
			{
				if(!in_array($infos['adresse'],$this->courrier_attach))
				{
					array_push($this->courrier_attach,$infos['adresse']);
				}
			}	

			
			// Histo dans fichier log	
			$logger = Zend_Registry::get("logger");
			$tab_print = print_r($this->tabcourrier, true);
			$logger->debug ( 'action : moduleenvoi | controller : Envoicourrier -> paramètres envoyés à Flydoc, contenu de tabcourrier : \n'."$tab_print");
			
			
			//Zend_debug::dump($requetePJ);die();
			// Appel au webservice
			$tabretour = RunWebService($this->m_Username, $this->m_Password, $this->tabcourrier,$this->courrier_attach);
			if (! empty ( $tabretour ) && is_array ( $tabretour )) 
			{
				// Sauvegarde des données de retour de fonction dans table histo_doc					
				$db = Zend_Db_Table_Abstract::getDefaultAdapter();
				$config = $db->getConfig();
				$dbEgd = $config ["dbname"];
				$sql = "INSERT INTO `".$dbEgd."`.histo_courrier 
						SET id_doc = " . $idCourrier . ",
							id_client = " . $session->ClientId . ",
							id_dossier = " . $session->DossierId . ",
							id_user = " . $session->UserId . ",
							shortstatus = " . $db->quote( $tabretour ['shortstatus'] ) . ",
							completiondatetime = " . $db->quote( $tabretour ['completiondatetime'] ) . ",
							costfull = '" . $tabretour ['costfull'] . "',
							envelopused = " . $db->quote( $tabretour ['envelopused'] ) . ",
							fromblockaddressoriginal = " . $db->quote( $tabretour ['fromblockaddressoriginal'] ) . ",
							mspfoldeddatetime = " . $db->quote ( $tabretour ['mspfoldeddatetime'] ) . ",
							mspprinteddatetime = " . $db->quote ( $tabretour ['mspprinteddatetime'] ) . ",
							mspstamptypefinal = " . $db->quote ( $tabretour ['mspstamptypefinal'] ) . ",
							nbblankpages = '" . $tabretour ['nbblankpages'] . "',
							nsheets = '" . $tabretour ['nsheets'] . "',
							productiondate = " . $db->quote ( $tabretour ['productiondate'] ) . ",
							registerednumber = " . $db->quote ( $tabretour ['registerednumber'] ) . ",
							returnedmaildate = " . $db->quote ( $tabretour ['returnedmaildate'] ) . ",
							toblockaddressoriginal = " . $db->quote ( $tabretour ['toblockaddressoriginal'] ) .",
							date_histo = now()";				
				$result = $db->prepare ( $sql )->execute();

				// Traitement du message de retour d'envoi de courrier
				if($tabretour ['message'] === 'success')
				{
					// INUTILE !!!
					// Sauvegarde des pièces jointes liées dans tr_document
					/*if(!empty($session->client_piece_jointe))
					{
						foreach ($session->client_piece_jointe as $k => $val)
						{
							// Insertion en Bdd	
							try 
							{
								$this->insertpiecesjointesAction($val);
							} 
							catch (Exception $e)
							{
								$logger->debug ( 'action: insertpiecesjointes de gencourrier | controller: courrier : Echec surl\'insertion de piéces jointes : '.$e->getMessage().' pour : '.$val);
								continue;
							}
						}
					}
					else
					{
						$logger->debug ( 'action: moduleenvoiAction | controller: Envoicourrier : Pas de session[\'client_piece_jointe\'] pour l\'insertion des piéces jointes');
						$this->view->retourcourrier = 'Erreur sur la gestion des pièces jointes, contacter l\'administrateur.';
					}*/		
					$logger->debug ( "action: moduleenvoiAction | controller: Envoicourrier : Envoi courrier via webservice Flydoc : ". $tabretour ['message']);
					$session->reponseCourrier[] = array('id'=>$idCourrier, 'message'=>$tabretour ['message'], 'envoi'=>true);
					
					// ---- Changement de statut du courrier -----------------
					$sql = "CALL PS_DcCourrierEmis_UpdateStatut_Val(@xml, ".$session->UserId.", ".$session->ClientId.", ".$session->DossierId
										  .", '".$idCourrier."', 'Envoye'); SELECT @xml;";
				
					$logger->debug ( 'envoiCourrier / moduleenvoiAction : exécution de la requête : '.$sql);
					$registry = Zend_Registry::getInstance();
					$dbConfig = $registry->get('dbConfig');
					$logger = Zend_Registry::get("logger");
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
							if ($result = $mysqli->store_result()) 
							{
								$xml = $result->fetch_row(); 
								$result->free();
								//Zend_debug::dump($xml);die();
								if($xml[0]!="<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>")
								{
									throw new Exception("Erreur de l'envoi d'un courrier");
								}
	
							}
						} 
						while($mysqli->next_result());	
					} 
					else 
					{
						throw new Exception("Erreur d'appel à la PS PS_DcCourrierEmis_UpdateStatut_Val");
					}	
					$mysqli->close();		
				} 
				else 
				{
					$logger->debug ( "action: moduleenvoiAction | controller: Envoicourrier : Envoi courrier via webservice Flydoc : ". $tabretour ['message']);
					$session->reponseCourrier[] = array('id'=>$idCourrier, 'message'=>$tabretour ['message'], 'envoi'=>false);
				}
			} 
			else 
			{
				$logger->debug ( "action: moduleenvoiAction | controller: Envoicourrier : Envoi courrier via webservice Flydoc : Pas de données retour du webservice" );
				$session->reponseCourrier[] = array('id'=>$idCourrier, 'message'=>"Le webservice est inopérant !", 'envoi'=>false);
			}
		}
		else 
		{
			$logger->debug ( "action: moduleenvoiAction | controller: courrier : Envoi courrier via webservice Flydoc : URL_acces_doc vide dans tr_document BDD" );
			$session->reponseCourrier[] = array('id'=>$idCourrier, 'message'=>"Inexistance de l'url du document dans la base de données !", 'envoi'=>false);
		}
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
	
	private function retourTarif($tousCourriers=null,$objmonetaire=null,$typeAchat='commande')
	{
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$session=Zend_Registry::get('session');
		if(empty($tousCourriers))
		{
			$tousCourriers=$session->courrierCocheEnvoi;
		}
		// Récupération des tarifs
		$tableauTarifs = array();
		if(empty($objmonetaire))
		{
			$objmonetaire = new Monetaire($session->UserId);
		}
		$encours = $objmonetaire->getEnCours();
		
		$total = 0.00;
		foreach ($tousCourriers AS $page=>$reste)	
		{                           
			foreach ($reste AS $numero =>$donnees)
			{  
				if($donnees['check']=='on')
				{
					// Tout d'abord, on récupère l'adresse du fichier :
					$requete = "SELECT URL_acces_doc AS url FROM tr_document WHERE Id=".$numero. " AND fkClient = ".$session->ClientId." AND fkDossier = ".$session->DossierId;
					$resultat = $db->fetchAll($requete);
					$url = $resultat[0]['url'];
					
					$nombre_page = $this->retourneNombrePagePdf ( $url );
					// Update de la BDD
					$update = "UPDATE `tr_document` SET `NbPages` = '$nombre_page',`DMaj` = NOW( ) WHERE `tr_document`.`Id` =".$numero. " AND fkClient = ".$session->ClientId." AND fkDossier = ".$session->DossierId;
					$db->query($update);
					
					// On récupère ensuite ses PJ :
					$requetePJ = "SELECT URL_acces_doc AS url, a_fkDocAttache AS id FROM dccourrieremis_piecejointe d
									JOIN tr_document t ON t.Id=d.a_fkDocAttache
									WHERE d.fkClient=".$session->ClientId." 
								    AND d.fkDossier=".$session->DossierId."
								    AND d.a_fkDocPrincipal=$numero"."
								    AND t.xFormatFichier='pdf'";
					
					$result = $db->fetchAll($requetePJ);
					$nbPageTotal = 0;
					if($result)
					{
						foreach ($result AS $infos)
						{
							$url = $infos['url'];
							$id = $infos['id'];
							$nombre_page = $this->retourneNombrePagePdf ( $url );
							$nbPageTotal = $nbPageTotal+$nombre_page;
							// Update de la BDD
							$update = "UPDATE `tr_document` SET `NbPages` = '$nombre_page',`DMaj` = NOW( ) WHERE `tr_document`.`Id` =".$id. " AND fkClient = ".$session->ClientId." AND fkDossier = ".$session->DossierId;
							$db->query($update);
						}
					}
					$tarif = $objmonetaire->getTarifCourrier($numero,$nbPageTotal,$typeAchat);
					$total += $tarif;
					$tableauTarifs[] = array('id'=>$numero, 'tarif'=>$tarif);
				}
			}
			
		}
		$tableauTarifs['somme'] = $encours- $total;
		return $tableauTarifs;
	}
	
	private function modifSession($post,$page=1)
	{
		$session = Zend_Registry::get('session');
		$liste = array();
		if(!empty($post))
		{
			// Récupération du type d'envoi
			if(!empty($post['type']))
			{
				foreach ($post['type'] AS $id=>$valeur)
				{
					if(empty($liste[$id]))
					{
						$liste[$id]= array();
						$liste[$id]['check']='';
					}
					$liste[$id]['type']=$valeur;
				}
			}
			// Couleur ou Noir et Blanc?
			if(!empty($post['couleur']))
			{
				foreach ($post['couleur'] AS $id=>$valeur)
				{
					if(empty($liste[$id]))
					{
						$liste[$id]= array();
						$liste[$id]['check']='';
					}
					$liste[$id]['couleur']=$valeur;
				}
			}
			// Archivage légal
			if(!empty($post['archivage_legal']))
			{
				foreach ($post['archivage_legal'] AS $id=>$valeur)
				{
					if(empty($liste[$id]))
					{
						$liste[$id]= array();
						$liste[$id]['check']='';
					}
					$liste[$id]['archivage_legal']=$valeur;
				}
			}
			// Archivage standard
			if(!empty($post['archivage_standard']))
			{
				foreach ($post['archivage_standard'] AS $id=>$valeur)
				{
					if(empty($liste[$id]))
					{
						$liste[$id]= array();
						$liste[$id]['check']='';
					}
					$liste[$id]['archivage_standard']=$valeur;
				}
			}
			if(!empty($post['typeOption']))
			{
				$option = $post['typeOption'];
				$numOption = $post['numeroOption'];
				$id = $post['idCourrier'];
				if(empty($liste[$id]))
				{
					$liste[$id]= array();
					$liste[$id]['check']='';
				}
				$liste[$id][$option]=$numOption;
			}
			// Des cases sont-elles cochées ?
			if(!empty($post['check']))
			{
				foreach ($post['check'] AS $id=>$on)
				{
					$liste[$id]['check']=$on;
				}
			}
			
			
			if(empty($session->courrierCocheEnvoi))
			{
				$session->courrierCocheEnvoi=array();
			}
			if(!empty($liste))
			{
				$session->courrierCocheEnvoi[$page]=$liste;
			}
		}
	}
	
	private function triGlobal($post_changeOrdre)
	{
		// Appel à la fontion de tri :
		// par défaut, c'est la date par ordre décroissant:
		$actif = ContextsManager::getInstance()->getRequest()->getParam('actif');
		$croissant = ContextsManager::getInstance()->getRequest()->getParam('croissant');
		$decroissant = ContextsManager::getInstance()->getRequest()->getParam('decroissant');
		if(!empty($post_changeOrdre ))
		{
			$orberBy_array = triOrder($post_changeOrdre,$actif,$croissant,$decroissant);
			$ordre = $orberBy_array['ordre'];
			$actif = $orberBy_array['actif'];
		}
		else
		{
			$ordre = ($croissant=='oui'?'croissant':'decroissant');
		}
		if(empty($actif))
		{
			$actif='date';
			$ordre='decroissant';
		}
		
		$orderBy = " ORDER BY LOWER(";
		if($actif == 'date')
		{
			$orderBy .= "DCreation";
		}
		
		elseif($actif == 'destinataire')
		{
			$orderBy .= "courrier_destinataire";
		}
		elseif($actif == 'objet')
		{
			$orderBy .= "courrier_objet";
		}
		elseif($actif == 'typeEnvoi')
		{
			$orderBy .= "Courrier_Envoi_Affr";
		}
		elseif($actif == 'couleur')
		{
			$orderBy .= "Courrier_Envoi_NB_Couleur";
		}
		elseif($actif == 'archivage_legal')
		{
			$orderBy .= "ArchLegDuree";
		}
		elseif($actif == 'archivage_standard')
		{
			$orderBy .= "ArchStdDuree";
		}
		
		$fc = Zend_Controller_Front::getInstance();
		if($ordre=='croissant')
		{
			$this->view->icone = "<img src='".$fc->getBaseUrl()."/img/icone_down.gif'>";
			$this->view->croissant = 'oui';
			$this->view->decroissant = "";
			$orderBy .= ") ASC";
		}
		else
		{
			$this->view->icone = "<img src='".$fc->getBaseUrl()."/img/icone_up.gif'>";
			$this->view->croissant = '';
			$this->view->decroissant = "oui";
			$orderBy .= ") DESC";
		}
		
		$this->view->actif=$actif;
		if($actif=="montant" || $actif=="statut")
		{
			return "";
		}
		return $orderBy;
	}
}