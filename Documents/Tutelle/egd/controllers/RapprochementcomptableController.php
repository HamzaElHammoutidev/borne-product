<?php

/**
 * ClassementController
 * 
 * @author
 * @version 
 */

require_once 'Zend/Controller/Action.php';
require_once "../application/classes/listeFonction.php";

class RapprochementcomptableController extends Zend_Controller_Action {
	/**
	 * The default action - show the home page
	 */
	public function indexAction() 
	{
		$session=Zend_Registry::get('session');
		//gestion des logs
		$logger = Zend_Registry::get("logger");
		//construction de l'url de base
		$fc = Zend_Controller_Front::getInstance();
      	$baseUrl = $fc->getBaseUrl();
      	
      	//paramètres de bdd
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$post_orderBy = ContextsManager::getInstance()->getRequest()->getParam("orderBy");
		$post_filtreSelected = ContextsManager::getInstance()->getRequest()->getParam("filtreSelected");
			
		if(isset($session->UserId) && isset($session->ClientId) && isset($session->DossierId) && isset($session->PersonneProtegeeId))
		{
			//Initialisation des variables utilisées dans les requêtes sql
			$userID = $session->UserId;
			$clientID = $session->ClientId; 
			$dossierID = $session->DossierId;
			$personneProtegeeID=$session->PersonneProtegeeId;
			
			//Le formulaire a été validé, on doit sauvegarder les valeurs en BDD
			$post_actionToDo = ContextsManager::getInstance()->getRequest()->getParam("actionToDo");
			if(isset($post_actionToDo) && strcmp($post_actionToDo, "valider")==0)
			{
				//fonction d'enregistrement
				$lepost = ContextsManager::getInstance()->getRequest()->getParams();
				$this->saveTabSession($userID, $clientID, $dossierID, $lepost);
				//$action = base64_encode(urlencode('TRANS:/act_AssComptaRappro'));
				//$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array('xml'=>$action));
			}
			// Début Ajout GBA 15.01.2010 - Nouveau bouton valider sans rapprocher
			if(isset($post_actionToDo) && strcmp($post_actionToDo, "valider2")==0)
			{
				//fonction d'enregistrement
				$lepost = ContextsManager::getInstance()->getRequest()->getParams();
				$this->saveTabSession2($userID, $clientID, $dossierID, $lepost);
				//$action = base64_encode(urlencode('TRANS:/act_AssComptaRappro'));
				//$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array('xml'=>$action));
			}
      		// Fin Ajout GBA 15.01.2010

			//mise en place de la pagination des résultats
			$page = $this->_getParam('page');
			if(!empty($page))
			{
				$this->view->page = $page;
				$nouvellePage = 0;
				if($session->pageClassement != $page)
				{
					$nouvellePage = 1;
				}
				$session->pageClassement= $page;
			}
			else
			{
				//si première visite, alors on initialise les paramètres
				if((!isset($post_orderBy) || 
				   !isset($post_filtreSelected)) &&
				   !$session->rapprochementComptable["validation"]
				   )
				{
					$session->rapprochementComptable=array();
					$session->rapprochementComptable["filtreSelected"]=0;
					$session->rapprochementComptable["orderBy"]="DESC";
					$this->initTabSession($clientID, $dossierID); //initialisation du tableau de session	
				}
				$nouvellePage = 0;
				if($session->pageClassement !== 1)
				{
					$nouvellePage = 1;
				}
				$session->pageClassement = 1;
			}
			$post_adresseChangement = ContextsManager::getInstance()->getRequest()->getParam("adresseChangement");
			if(!empty($post_adresseChangement))
			{
				$lepost = ContextsManager::getInstance()->getRequest()->getParams();
				$this->modifTabSession($lepost);//On enregistre les modifications effectuées
				//redirection vers la bonne page
				$action = base64_encode(urlencode('TRANS:/act_AssComptaRappro?POST_page='.$post_adresseChangement));
				$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array('xml'=>$action));
			}
			
			//Gestion du message après validation
			if($session->rapprochementComptable["validation"])
			{
				$this->view->messRetour = $session->rapprochementComptable["messValidation"];
				$session->rapprochementComptable=array();
				//$session->rapprochementComptable["filtreSelected"]=0;
				//$session->rapprochementComptable["orderBy"]="DESC";
				$this->initTabSession($clientID, $dossierID); //initialisation du tableau de session;
			}
			
			//Si l'on veut filtrer le tableau
			if(isset($post_filtreSelected) && strcmp($post_filtreSelected,$session->rapprochementComptable["filtreSelected"])!=0)
			{
				$session->rapprochementComptable["filtreSelected"]= $post_filtreSelected;
				$this->initTabSession($clientID, $dossierID);
			}
			
			//S'il l'on veut trier le tableau			
			if(isset($post_orderBy) && strcmp($post_orderBy,$session->rapprochementComptable["orderBy"])!=0)
			{
				$lepost = ContextsManager::getInstance()->getRequest()->getParams();
				$this->modifTabSession($lepost);//On enregistre les modifications effectuées
				$this->trierTabSession();
				$session->rapprochementComptable["orderBy"]= $post_orderBy;
			}
			//die();
			$this->view->filtreSelected = $session->rapprochementComptable["filtreSelected"];
			$this->view->orderBy = $session->rapprochementComptable["orderBy"];
			
			//Initialisation des éléments du formulaire
			//initialisation de la liste pour le filtre
			$reqComptes = "SELECT pc.CleComptable AS IDLISTE, 
			                          CONCAT(pc.CleComptable, 
			                                 ' : ', 
			                                 IFNULL(UPPER(c.Intitule),'Sans intitulé'), 
			                                 ' - ', 
			                                 IFNULL(c.RIB, 'RIB?'), 
			                                 ' (' ,
			                                 (SELECT COUNT(*)
			                                  FROM `cpta_ecriture` e
	     							          WHERE e.`fkClient`=".$clientID." AND 
		     								        e.`fkDossier`=".$dossierID." AND
			     							        (e.`xCleComptableSource`=pc.CleComptable OR 
				     						         e.`xCleComptable`=pc.CleComptable
					     					        ) AND 
						     				        NOT(e.xStatut='Rappro') AND
							     			        e.`DateComptable` <= NOW()
								     		  ),
									     	  ' écrit. non rapp.)'
										      ) AS 'LIBELLE'
						              FROM obcomptebancaire_completeread c
						  			  LEFT JOIN cpta_plancomptable pc ON (pc.fkclient=c.fkclient AND pc.fkDossier=c.fkdossier and pc.fkCompteBancaire=c.ID)
						  			  WHERE c.fkClient=".$clientID." AND
						  			        c.fkDossier=".$dossierID." AND
						  			        ISNULL(c.DateFin) 
						  			  ORDER BY pc.CleComptable;";
			$this->view->listeComptes = $db->fetchAll($reqComptes);
			
			//Initialisation de la liste pour les categories comptables
			$reqCategorieComptable = "	(SELECT null AS Cle,'-- Choisir une catégorie --' as Libelle,'--' AS cadre)
										UNION
										(SELECT DISTINCT p.CleComptable AS Cle, CONCAT(p.CleComptable, ' - ', p.LibelleLong) AS Libelle
										    , CONCAT(p.N2_Code, ' - ', p.N2_LibelleLong) AS cadre 
										    FROM cpta_ecriturecomptable u
										    LEFT JOIN cpta_plancomptable_completeread p ON (((p.fkClient=u.fkClient AND p.fkdossier=u.fkdossier) OR (p.fkClient=0 AND p.fkdossier=0)) AND u.xCleComptable=p.CleComptable)
										    WHERE u.fkClient=".$clientID." AND u.fkdossier=".$dossierID." AND p.CleComptable NOT LIKE '54%%1'
										    
										)
										UNION
										(
										SELECT CleComptable AS Cle, CONCAT(CleComptable, ' - ', LibelleLong) AS Libelle
										    , CONCAT('_TOUS_',N2_Code, ' - ', N2_LibelleLong) AS cadre
										                    FROM cpta_plancomptable_completeread
										                    WHERE (fkClient = ".$clientID." AND fkdossier=".$dossierID." AND Visible=1 AND CleComptable!='99999')
										)
										ORDER BY IF(LEFT(cadre,2)='99',0,cadre),Cle";
			
			$this->view->listeCategorieComptable = $db->fetchAll($reqCategorieComptable);
			
			//Initialisation de la liste des modes de paiements
			$reqModePaiement = "SELECT Name as Name, LibelleCourt as Libelle FROM nmmodepaiement;";
			$this->view->listeModePaiement = $db->fetchAll($reqModePaiement);
			
			//Initialisation de la liste des contrats
			$reqContrat = "SELECT Id AS Id,
			                      CONCAT(IFNULL(Intitule,''),' - ',IFNULL(Reference,'')) AS Libelle,
			                      fkTiersRelation AS ValAuto_Tiers,
			                      DefCodeCompta AS ValAuto_CC,
			                      DefModePaiement AS ValAuto_MP,
								  fkBien AS ValAuto_Bien
			               FROM obgenerique ob
			               WHERE fkClient=".$clientID." AND 
			                     fkDossier=".$dossierID." AND (ISNULL(ob.DateFin) OR ob.DateFin > NOW()) ORDER BY Libelle";
			$this->view->listeContrat = $db->fetchAll($reqContrat);
			
			//Initialisation de la liste des correspondants
			$reqCorrespondant = "SELECT IF(p.xType = 'PeFournisseur', n.LibelleLong, m.Libelle) AS Categorie,
	                                     p.ID AS Id, 
	                                     p.Denomination AS Denomination
	                              FROM (pe_relationsociale rs
	                                    LEFT JOIN pegenerique p ON (p.ID = rs.fkPE1 AND (p.fkClient = rs.fkClient OR p.fkClient = 0) AND (p.fkDossier = rs.fkDossier OR p.fkDossier = 0))
	                                    LEFT JOIN nmcatfournastel n ON (p.xCategorie = n.Name)
	                                    LEFT JOIN mm_entite m ON ( p.xType = m.Name )
	                                   )
	                              WHERE (rs.fkClient = $clientID OR 
	                                     rs.fkClient = 0) AND 
	                                    rs.fkPE2 = ".$personneProtegeeID."
								ORDER BY Categorie,Denomination;";								 
	                            /* UNION
	                             (SELECT CONCAT( '_TOUS_', IF( p.xType = 'PeFournisseur', n.LibelleLong, m.Libelle)) AS Categorie, 
	                                     p.Id AS Id, 
	                                     p.Denomination AS Denomination
	                              FROM pegenerique_shortread p
	                              LEFT JOIN pe_relationsociale rs ON (p.ID = rs.fkPE1)
	                              LEFT JOIN nmcatfournastel n ON ( p.xCategorie = n.Name )
	                              LEFT JOIN mm_entite m ON ( p.xType = m.Name ) 
	                              WHERE (p.fkClient =".$clientID." AND 
	                                     p.xType NOT IN ('PeProche','PeProtegee')) OR
	                                    (rs.fkClient = ".$clientID." AND 
	                                     rs.xType != 'RsLienProche')
	                             )
	                             ORDER BY Categorie,Denomination;"; */
			$this->view->listeCorrespondant = $db->fetchAll($reqCorrespondant);
			
			//Initialisation de la liste des biens
			$reqBien = "SELECT Id AS Id, 
			                   Intitule AS Libelle
			            FROM bi_bien
						WHERE fkClient=".$clientID." AND 
			                  fkDossier=".$dossierID." ORDER BY Intitule";
			$this->view->listeBiens = $db->fetchAll($reqBien);
			
			Zend_View_Helper_PaginationControl::setDefaultViewPartial('common/pagination3.phtml');
			if(!empty($session->rapprochementComptable["tabModif"]))
			{
				//Zend_debug::dump($session->rapprochementComptable["tabModif"]);die();
				$listeRapprochementComptable = $session->rapprochementComptable;
				$page = Zend_paginator::factory($listeRapprochementComptable["tabModif"]);
				$nb_page = (int)nombre_page_affectations_comptables;
				
				$numero_page = $this->_getParam('page');
				if(empty($numero_page))
				{
					$numero_page=ContextsManager::getInstance()->getRequest()->getParam('page');
				}
				$page->setItemCountPerPage($nb_page);
				$page->getItemsByPage($numero_page);
				$page->setCurrentPageNumber($numero_page);
			}
			else
			{
				$page = array();
			}
			$this->view->listeDonnees = $page;
		}
		else
		{
			$this->view->messErreur = "Vous devez être identifiés et une personne protégée doit être sélectionnée.";			
		}
		$this->_helper->layout->setLayout('rapprochementcomptable');
	}
	
	//Fonction d'initialisation du tableau de session // Commentaires
	private function initTabSession($clientID, $dossierID){
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$reqDonnees = "SELECT ec.xType,
		                      ec.Id,
		                      ec.DateComptable,
		                      ec.xCleComptable,
		                      ec.Libelle,
							  ec.Commentaires,
		                      ec.MontantDebit,
		                      ec.MontantCredit,
		                      ec.xModePaiement,
		                      ec.NumPiece,
		                      ec.fkObligation,
		                      ec.fkTiers,
		                      ec.fkBien
		               FROM ecgenerique ec
					   LEFT JOIN cpta_operation_c op
							ON (op.fkClient = ec.fkClient AND op.fkDossier = ec.fkDossier AND op.Id = ec.Id)
		               WHERE ec.fkClient=".$clientID." AND
		                     ec.fkDossier=".$dossierID." AND
		                     ec.xType IN ('EcGenerique','OpGenerique') AND
							 op.xType!='OpDepRecVent' ";
		if(isset($session->rapprochementComptable["filtreSelected"]) && $session->rapprochementComptable["filtreSelected"]==99999) 
			$reqDonnees.="AND ec.xCleComptable='".$session->rapprochementComptable["filtreSelected"]."' ";
		else
			$reqDonnees.="AND ec.xStatut<>'Rappro' ";							 
		if(isset($session->rapprochementComptable["filtreSelected"]) && $session->rapprochementComptable["filtreSelected"]!=0 && $session->rapprochementComptable["filtreSelected"]!=99999) 
			$reqDonnees.="AND ec.xCleComptableSource='".$session->rapprochementComptable["filtreSelected"]."' ";
		else
			$reqDonnees.="AND ec.xCleComptableSource LIKE '54%0' ";
		$reqDonnees.="ORDER BY ec.DateComptable ".$session->rapprochementComptable["orderBy"];
		$session->rapprochementComptable["tabModif"] = array();
		$result = $db->fetchAll($reqDonnees);

		foreach($result as $element)
		{
			$session->rapprochementComptable["tabModif"][$element["Id"]] = array();
			$session->rapprochementComptable["tabModif"][$element["Id"]]["checked"]=false;
			$session->rapprochementComptable["tabModif"][$element["Id"]]["Id"]=$element["Id"];
			$session->rapprochementComptable["tabModif"][$element["Id"]]["xType"]=$element["xType"];
			$session->rapprochementComptable["tabModif"][$element["Id"]]["DateComptable"]=$element["DateComptable"];
			$session->rapprochementComptable["tabModif"][$element["Id"]]["xCleComptable"]=$element["xCleComptable"];
			$session->rapprochementComptable["tabModif"][$element["Id"]]["Libelle"]=$element["Libelle"];
			$session->rapprochementComptable["tabModif"][$element["Id"]]["Commentaires"]=str_ireplace("\n", "<br/>", $element["Commentaires"]);
			$session->rapprochementComptable["tabModif"][$element["Id"]]["MontantDebit"]=$element["MontantDebit"];
			$session->rapprochementComptable["tabModif"][$element["Id"]]["MontantCredit"]=$element["MontantCredit"];
			$session->rapprochementComptable["tabModif"][$element["Id"]]["xModePaiement"]=$element["xModePaiement"];
			$session->rapprochementComptable["tabModif"][$element["Id"]]["NumPiece"]=(is_null($element["NumPiece"])) ? "NULL" : $element["NumPiece"];
			$session->rapprochementComptable["tabModif"][$element["Id"]]["fkObligation"]=$element["fkObligation"];
			$session->rapprochementComptable["tabModif"][$element["Id"]]["fkTiers"]=$element["fkTiers"];
			$session->rapprochementComptable["tabModif"][$element["Id"]]["fkBien"]=$element["fkBien"];
		}
	}
	
	//Fonction de trie du tableau en session (inversement du tableau vu que par défault il est trié par date décroissante via la requête)
	private function trierTabSession(){
		$session=Zend_Registry::get('session');
		$session->rapprochementComptable["tabModif"]=array_reverse($session->rapprochementComptable["tabModif"], true);
	}
	
	//Fonction de modification du tableau en session
	private function modifTabSession($donnees){
		$session=Zend_Registry::get('session');
		$i=0;
		foreach($donnees["Id"] as $ligne)
		{
			if(isset($session->rapprochementComptable["tabModif"][$ligne]))
			{
				// SES 20221105 : on ne supprime plus les /
				/*if (get_magic_quotes_gpc()) {
				    $Libelle = stripslashes($donnees["Libelle"][$i]);
				    $xModePaiement = stripslashes($donnees["xModePaiement"][$i]);
				} else {*/
				    $Libelle = $donnees["Libelle"][$i];
				    $xModePaiement = $donnees["xModePaiement"][$i];
				//}
				
				//Case cochée / décochée
				if(isset($donnees["check"][$i]) && strcmp($donnees["check"][$i], "on")==0) {
					$session->rapprochementComptable["tabModif"][$ligne]["checked"]=true;
				}
				else {
					$session->rapprochementComptable["tabModif"][$ligne]["checked"]=false;
				}
				//Sauvegarde du libellé et des valeurs des différentes listes
				$session->rapprochementComptable["tabModif"][$ligne]["Libelle"] = $Libelle; 
				$session->rapprochementComptable["tabModif"][$ligne]["xModePaiement"] = (strcmp($xModePaiement, "0")==0) ? "NULL" : $donnees["xModePaiement"][$i]; 
				$session->rapprochementComptable["tabModif"][$ligne]["fkObligation"] = ($donnees["fkObligation"][$i]==0) ? "NULL" : $donnees["fkObligation"][$i]; 
				$session->rapprochementComptable["tabModif"][$ligne]["xCleComptable"] = ($donnees["xCleComptable"][$i]==0) ? "NULL" : $donnees["xCleComptable"][$i]; 
				$session->rapprochementComptable["tabModif"][$ligne]["fkTiers"] = ($donnees["fkTiers"][$i]==0) ? "NULL" : $donnees["fkTiers"][$i]; 
				$session->rapprochementComptable["tabModif"][$ligne]["fkBien"] = ($donnees["fkBien"][$i]==0) ? "NULL" : $donnees["fkBien"][$i]; 
			}
			$i++;
		}
	}
	
	//Fonction de sauvegarde du tableau de session en base de données
	private function saveTabSession($userID, $clientID, $dossierID, $donnees){
		//Enregistrement dans le tableau de session des modifications effectuées
		$session=Zend_Registry::get('session');
		$this->modifTabSession($donnees);
		$nbAEnreg = 0;
		$nbEnreg = 0;
		$session->rapprochementComptable["validation"]=true;
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		foreach($session->rapprochementComptable["tabModif"] as $ligne)
		{
			//pour chaque ligne cochée, on appelle la procédure stockée de sauvegarde 
			if($ligne["checked"])
			{
				$nbAEnreg++;
				// Requete d'affectation des nouvelles valeurs
				// SES 20221105 : on ne rajoute plus les /
				/*if (get_magic_quotes_gpc()) {
				    $xType = addslashes($ligne["xType"]);
				    $Libelle = addslashes($ligne["Libelle"]);
				    $xModePaiement = addslashes($ligne["xModePaiement"]);
				    $NumPiece = addslashes($ligne["NumPiece"]);
				} else {*/
				    $xType = $ligne["xType"];
				    $Libelle = $ligne["Libelle"];
				    $xModePaiement = $ligne["xModePaiement"];
				    $NumPiece = $ligne["NumPiece"];
				//}
				if(strcmp($NumPiece, "NULL")!=0)
					$NumPiece="'".$NumPiece."'";
				if(strcmp($xModePaiement, "NULL")!=0)
					$xModePaiement="'".$xModePaiement."'";
				
				$reqAffectComptable = "CALL PS_AssCpta_Affecter_Val(
									    @xml
										, ".$userID."
										, ".$clientID."
										, ".$dossierID."
										, '".$xType."'
										, ".$ligne["Id"]."
										, ".$ligne["xCleComptable"]."
										, ".$db->quote($Libelle)."
										, ".$xModePaiement."
										, ".$NumPiece."
										, ".$ligne["fkObligation"]."
										, ".$ligne["fkTiers"]."
										, ".$ligne["fkBien"]."
									  , 'Rappro');
							    SELECT @xml;";
				$registry = Zend_Registry::getInstance();
				$dbConfig = $registry->get('dbConfig');
			
				$mysqli = new mysqli($dbConfig->db->params->host,
									 $dbConfig->db->params->username,
									 $dbConfig->db->params->password,
									 $dbConfig->db->params->dbname) or die ('Error connecting to mysql: ' . mysqli_error($mysqli));
	
				// Passage en UTF8 des infos
				$requeteInit="SET NAMES UTF8;";
				$mysqli->multi_query($requeteInit);		
				$res = $mysqli->multi_query($reqAffectComptable);
				
				if($res) 
				{
					$results = 0;
					do 
					{
						if ($result = $mysqli->store_result()) 
						{
							// Fonctionnement en sachant que seul du xml est retourné
							$xml = $result->fetch_row(); 
							$result->free();
							//Zend_debug::dump($xml);die();
							if($xml[0]=="<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>")
							{
								$nbEnreg++;
							}
							else
							{
								$session->rapprochementComptable["messValidation"].="<tr><td>".conversionDateEGD($ligne["DateComptable"],false, 'long')."</td><td>".$ligne["Libelle"]."</td></tr>";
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
			}
		}
		if($nbAEnreg-$nbEnreg>0)
		{
			$session->rapprochementComptable["messValidation"]= "Les affectations suivantes n'ont pas été enregistrées :<br><table>".$session->rapprochementComptable["messValidation"]."</table>";
		}
		if($nbAEnreg==0)
			$session->rapprochementComptable["messValidation"]="Vous devez sélectionner au moins une affectation.";
		elseif($nbEnreg!=0)
			$session->rapprochementComptable["messValidation"]="$nbEnreg affectation(s) enregistrée(s).".$session->rapprochementComptable["messValidation"];
	}
	// Début Ajout GBA 15.01.2010 - Nouveau bouton valider sans rapprocher
	//Fonction de sauvegarde du tableau de session en base de données
	private function saveTabSession2($userID, $clientID, $dossierID, $donnees){
		//Enregistrement dans le tableau de session des modifications effectuées
		$session=Zend_Registry::get('session');
		$this->modifTabSession($donnees);
		$nbAEnreg = 0;
		$nbEnreg = 0;
		$session->rapprochementComptable["validation"]=true;
		foreach($session->rapprochementComptable["tabModif"] as $ligne)
		{
			//pour chaque ligne cochée, on appelle la procédure stockée de sauvegarde 
			if($ligne["checked"])
			{
				$nbAEnreg++;
				// Requete d'affectation des nouvelles valeurs
				// SES 20221105 : on ne rajoute plus les /
				/*if (get_magic_quotes_gpc()) {
				    $xType = addslashes($ligne["xType"]);
				    $Libelle = addslashes($ligne["Libelle"]);
				    $xModePaiement = addslashes($ligne["xModePaiement"]);
				    $NumPiece = addslashes($ligne["NumPiece"]);
				} else {*/
				    $xType = $ligne["xType"];
				    $Libelle = $ligne["Libelle"];
				    $xModePaiement = $ligne["xModePaiement"];
				    $NumPiece = $ligne["NumPiece"];
				//}
				if(strcmp($NumPiece, "NULL")!=0)
					$NumPiece="'".$NumPiece."'";
				if(strcmp($xModePaiement, "NULL")!=0)
					$xModePaiement="'".$xModePaiement."'";
					
				
				$reqAffectComptable = "CALL PS_AssCpta_Affecter_Val(
									    @xml
										, ".$userID."
										, ".$clientID."
										, ".$dossierID."
										, '".$xType."'
										, ".$ligne["Id"]."
										, ".$ligne["xCleComptable"]."
										, '".$Libelle."'
										, ".$xModePaiement."
										, ".$NumPiece."
										, ".$ligne["fkObligation"]."
										, ".$ligne["fkTiers"]."
										, ".$ligne["fkBien"]."
									  , Null);
									SELECT @xml;";
				$registry = Zend_Registry::getInstance();
				$dbConfig = $registry->get('dbConfig');
			
				$mysqli = new mysqli($dbConfig->db->params->host,
									 $dbConfig->db->params->username,
									 $dbConfig->db->params->password,
									 $dbConfig->db->params->dbname) or die ('Error connecting to mysql: ' . mysqli_error($mysqli));
	
				// Passage en UTF8 des infos
				$requeteInit="SET NAMES UTF8;";
				$mysqli->multi_query($requeteInit);		
				$res = $mysqli->multi_query($reqAffectComptable);
				
				if($res) 
				{
					$results = 0;
					do 
					{
						if ($result = $mysqli->store_result()) 
						{
							// Fonctionnement en sachant que seul du xml est retourné
							$xml = $result->fetch_row(); 
							$result->free();
							//Zend_debug::dump($xml);die();
							if($xml[0]=="<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>")
							{
								$nbEnreg++;
							}
							else
							{
								$session->rapprochementComptable["messValidation"].="<tr><td>".conversionDateEGD($ligne["DateComptable"],false, 'long')."</td><td>".$ligne["Libelle"]."</td></tr>";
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
			}
		}
		if($nbAEnreg-$nbEnreg>0)
		{
			$session->rapprochementComptable["messValidation"]= "Les affectations suivantes n'ont pas été enregistrées :<br><table>".$session->rapprochementComptable["messValidation"]."</table>";
		}
		if($nbAEnreg==0)
			$session->rapprochementComptable["messValidation"]="Vous devez sélectionner au moins une affectation.";
		elseif($nbEnreg!=0)
			$session->rapprochementComptable["messValidation"]="$nbEnreg affectation(s) enregistrée(s).".$session->rapprochementComptable["messValidation"];
	}
	// Fin Ajout GBA 15.01.2010
}
?>