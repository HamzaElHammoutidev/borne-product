<?php

/**
 * DossierrapideController
 * 
 * @author
 * @version 
 */

require_once 'Zend/Controller/Action.php';

class DossierrapideController extends Zend_Controller_Action {
	/**
	 * The default action - show the home page
	 */
	public function indexAction() 
	{
		$session=Zend_Registry::get('session');
		$this->view->title = "Création rapide d'un dossier";
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		if(!is_null($session->ClientId) && !is_null($session->DossierId)) {
            /***************************************
             *  Traitement des papiers d'identité  *
             ***************************************/
            //Liste des types de papier d'identité
        	$requeteListeNatureIdentite = "SELECT Name, 
            									  LibelleLong 
            							   FROM nmobnature 
            							   WHERE Filtre='ObPapierIdentite';";
            $resultatListeNatureIdentite = $db->fetchAll($requeteListeNatureIdentite);
            $this->view->listeNatureIdentite = $resultatListeNatureIdentite;
            
            //Liste des lieux
            $requeteListeLieuIdentite = "SELECT ID, 
            									Denomination, 
            									Nature_LibelleLong AS LibelleLong 
                                         FROM pegenerique_completeread
                                         WHERE (fkClient=0 AND p2_id=ValeurConstante('MinInterieur')) 
                                            OR (fkClient=".$session->ClientId." 
                                            AND xType='PeFournisseur' AND xCategorie='46')
                                         ORDER BY LibelleLong, Denomination;";
            $resultatListeLieuIdentite = $db->fetchAll($requeteListeLieuIdentite);
            $this->view->listeLieuIdentite = $resultatListeLieuIdentite;
            
            //Données du dossier
            $requeteDonneesIdentite = "SELECT ID,
                                              donneeListe,
                                              ACTION_FORM,
                                              xNature,
                                              Reference,
                                              DATE_FORMAT(DateDebut,'%d/%m/%Y') AS DateDebut,
                                              fkTiersRelation,
                                              IF(ISNULL(ID),0,1) AS siExist 
                                       FROM asssyn_obpapiersidentite
                                       WHERE fkClient=".$session->ClientId." 
                                         AND fkDossier =".$session->DossierId.";";
            $resultatDonneesIdentite = $db->fetchAll($requeteDonneesIdentite);
            $this->view->donneesIdentite = $resultatDonneesIdentite;
            
            /**************************************
             *  Traitement des comptes bancaires  *
             **************************************/
            /*//Liste des banques
            $requeteListeBanqueBanque = "SELECT ID AS ID, 
                                                CONCAT(IFNULL(denomination,''),' (',IFNULL(codebanque,''),')') as denomination 
                                         FROM pebanque_shortread
                                         ORDER BY denomination;";
            $resultatListeBanqueBanque = $db->fetchAll($requeteListeBanqueBanque);
            $this->view->listeBanqueBanque = $resultatListeBanqueBanque;
            
            //liste des agences disponibles
            $requeteListeAgenceBanque = "SELECT DISTINCT p.fkClient AS fkClient, 
                                                         p.fkDossier AS fkDossier, 
                                                         p.ID AS ID, 
                                                         p.RaisonSociale AS LIBELLE, 
                                                         rs.fkPE2 AS IDCOMPARAISON
                                         FROM `pe_relationsociale` r
                                         JOIN pe_personne p ON (r.fkPE1=p.id AND p.xType='PeAgenceBancaire')			
                                         JOIN pe_relationsociale rs ON (rs.fkPE1 = p.ID AND rs.xType = 'RsHierarchique')
                                         WHERE r.fkClient=".$session->ClientId.";";
            $resultatListeAgenceBanque = $db->fetchAll($requeteListeAgenceBanque);
            $this->view->listeAgenceBanque = $resultatListeAgenceBanque;*/
            
            //liste des agences disponibles
            $requeteListeAgenceBanque = "SELECT DISTINCT rs.fkPE2 AS IDCOMPARAISON, 
            											 CONCAT(IFNULL(rs.pe2_Denomination, ''), ' (', IFNULL(LPAD(bq.codebanque, 5, '0'), ''), ')') AS Organisme_Denomination, 
            											 rs.fkPE1 AS ID, 
            											 CONCAT(IFNULL(rs.pe_Denomination, ''), ' (', IFNULL(LPAD(ag.codeagence, 5, '0'), ''), ')') AS LIBELLE
            							 FROM rsrelationsociale_completeread rs
            							 JOIN peroob_compatible ro ON (ro.fkClient IN (rs.fkClient, 0) AND
            							 							   ro.fkDossier IN (rs.fkDossier, 0) AND
            							 							   ro.RoleType = 'TiersContrat' AND
            							 							   ro.d_Name IN ('ObCompteBancaire') AND ro.Id = rs.fkPE2)
            							 LEFT JOIN pebanque_shortread bq ON (bq.ID = rs.fkPE2)
            							 LEFT JOIN peagencebancaire_shortread ag ON (ag.ID = rs.fkPE1)
            							 WHERE rs.fkClient IN (0, ".$session->ClientId.") AND
            							 	   rs.fkDossier IN (0, ".$session->DossierId.") AND
            							 	   rs.xType = 'RsHierarchique'
            							 ORDER BY Organisme_Denomination, LIBELLE;";
            $resultatListeAgenceBanque = $db->fetchAll($requeteListeAgenceBanque);
            $this->view->listeAgenceBanque = $resultatListeAgenceBanque;
            
            //Liste des organismes sociaux
            $resultatListeBanqueBanque = array();
            $i=0;
            $previousId = null;
            foreach($resultatListeAgenceBanque as $agence){
            	if($previousId!=$agence["IDCOMPARAISON"]){
	            	$resultatListeBanqueBanque[$i]["ID"] = $agence["IDCOMPARAISON"];
	            	$resultatListeBanqueBanque[$i]["denomination"] = $agence["Organisme_Denomination"];
	            	$previousId=$agence["IDCOMPARAISON"];
	            	$i++;
            	}
            }
            $this->view->listeBanqueBanque = $resultatListeBanqueBanque;
            
            //liste des types de compte disponibles
            $requeteListeNatureBanque = "SELECT Name as Name, 
                                                LibelleLong as LibelleLong, 
                                                Name AS JsBase_Compare, 
                                                LibelleLong AS intitule_input 
                                         FROM nmcptebqtype 
                                         ORDER BY LibelleLong;";
            $resultatListeNatureBanque = $db->fetchAll($requeteListeNatureBanque);
            $this->view->listeNatureBanque = $resultatListeNatureBanque;
            
            //Données associées au dossier
            $requeteDonneesBanque = "SELECT fkTiersContrat AS Banque, 
                                            fkTiersRelation AS Agence,
                                            xNature AS Nature,
                                            CodeBanque,
                                            Indicatif,
                                            NumCompte, 
                                            cle, 
                                            DATE_FORMAT(DateDebut,'%d/%m/%Y') AS Date,
                                            ID,
                                            ACTION_FORM,
                                            IF(ISNULL(ID),0,1) AS siExist 
                                     FROM asssyn_obcomptebancaire
                                     WHERE fkClient=".$session->ClientId." 
                                       AND fkDossier =".$session->DossierId.";";
            $resultatDonneesBanque = $db->fetchAll($requeteDonneesBanque);
            $this->view->donneesBanque = $resultatDonneesBanque;
            
            /*****************************************
             *  Traitement de la couverture sociale  *
             *****************************************/
            //Liste des types de couvertures sociales
            $requeteListeNatureCouvSoc = "SELECT Name, 
            									 LibelleLong 
            							  FROM nmobnature 
            							  WHERE Filtre='ObAssMut';";
            $resultatListeNatureCouvSoc = $db->fetchAll($requeteListeNatureCouvSoc);
            $this->view->listeNatureCouvSoc = $resultatListeNatureCouvSoc;
            
            /*//Liste des organismes sociaux
            $requeteListeOrganismeCouvSoc = "SELECT Id, 
                                                    Denomination 
                                             FROM peroob_compatible
                                             WHERE fkClient IN (0,".$session->ClientId.")
                                               AND fkDossier IN (0,".$session->DossierId.")
                                               AND RoleType='TiersContrat'
                                             GROUP BY Id, Denomination;";
            $resultatListeOrganismeCouvSoc = $db->fetchAll($requeteListeOrganismeCouvSoc);
            $this->view->listeOrganismeCouvSoc = $resultatListeOrganismeCouvSoc;
            
            //Liste des agences
            $requeteListeAgenceCouvSoc = "SELECT ID, 
                                                 Denomination,
                                                 p2_id
                                          FROM pegenerique_completeread
                                          ORDER BY Denomination;";
            $resultatListeAgenceCouvSoc = $db->fetchAll($requeteListeAgenceCouvSoc);
            $this->view->listeAgenceCouvSoc = $resultatListeAgenceCouvSoc;*/
            
            //Liste des agences
            $requeteListeAgenceCouvSoc = "SELECT rs.fkPE2 AS p2_id, 
            									 rs.pe2_Denomination AS Organisme_Denomination, 
            									 rs.fkPE1 AS ID, 
            									 rs.pe_Denomination AS Denomination
										  FROM rsrelationsociale_completeread rs
										  JOIN peroob_compatible ro 
										    ON (ro.fkClient IN (rs.fkClient, 0)AND 
										        ro.fkDossier IN (rs.fkDossier, 0) AND 
										        ro.RoleType = 'TiersContrat' AND 
										        ro.d_Name IN ('ObAssMut') AND 
										        ro.Id = rs.fkPE2)
										  WHERE rs.fkClient IN (0, ".$session->ClientId.") AND
										  		rs.fkDossier IN (0, ".$session->DossierId.") AND
										  		rs.xType = 'RsHierarchique'
										  ORDER BY Organisme_Denomination, Denomination;";
            $resultatListeAgenceCouvSoc = $db->fetchAll($requeteListeAgenceCouvSoc);
            $this->view->listeAgenceCouvSoc = $resultatListeAgenceCouvSoc;
            
            //Liste des organismes sociaux
            $resultatListeOrganismeCouvSoc = array();
            $i=0;
            $previousId = null;
            foreach($resultatListeAgenceCouvSoc as $agence){
            	if($previousId!=$agence["p2_id"]){
	            	$resultatListeOrganismeCouvSoc[$i]["Id"] = $agence["p2_id"];
	            	$resultatListeOrganismeCouvSoc[$i]["Denomination"] = $agence["Organisme_Denomination"];
	            	$previousId=$agence["p2_id"];
	            	$i++;
            	}
            }
            $this->view->listeOrganismeCouvSoc = $resultatListeOrganismeCouvSoc;
            
            //Données du dossier concernant la sécu
            $requeteDonneesSecuCouvSoc = "SELECT ID,
                                                 donneeListe,
                                                 ACTION_FORM,
                                                 xNature,
                                                 Reference,
                                                 DATE_FORMAT(DateEcheance,'%d/%m/%Y') AS DateEcheance,
                                                 fkTiersContrat,
                                                 fkTiersRelation,
                                                 IF(ISNULL(ID),0,1) AS siExist
                                          FROM asssyn_obassmut
                                          WHERE fkClient=".$session->ClientId." 
                                            AND fkDossier =".$session->DossierId."
                                            AND xNature='ObAssMut_Secu'
                                          LIMIT 1;";
            $resultatDonneesSecuCouvSoc = $db->fetchAll($requeteDonneesSecuCouvSoc);
            $this->view->donneesSecuCouvSoc = $resultatDonneesSecuCouvSoc;
            
            //Données du dossier autres que sécu
            $requeteDonneesCouvSoc = "SELECT ID,
                                             donneeListe,
                                             ACTION_FORM,
                                             xNature,
                                             Reference,
                                             DATE_FORMAT(DateEcheance,'%d/%m/%Y') AS DateEcheance,
                                             fkTiersRelation,
											 fkTiersContrat,
                                             IF(ISNULL(ID),0,1) AS siExist 
                                      FROM asssyn_obassmut
                                      WHERE fkClient=".$session->ClientId." 
                                        AND fkDossier =".$session->DossierId."
                                        AND xNature<>'ObAssMut_Secu'
                                      LIMIT 1;";
            $resultatDonneesCouvSoc = $db->fetchAll($requeteDonneesCouvSoc);
            $this->view->donneesCouvSoc = $resultatDonneesCouvSoc;
            
            /************************************
             *  Traitement des impôts et taxes  *
             ************************************/
            //Liste des types d'impôts
            $requeteListeNatureImpot = "SELECT Name, 
            								   LibelleLong 
            							FROM nmobnature 
            							WHERE Filtre='ObImpots';";
            $resultatListeNatureImpot = $db->fetchAll($requeteListeNatureImpot);
            $this->view->listeNatureImpot = $resultatListeNatureImpot;
            
            //Liste des trésoreries
            $requeteListeTresorerieImpot = "SELECT ID, 
            									   Denomination 
            								FROM pegenerique_completeread
            								WHERE (fkClient=0 OR fkClient=".$session->ClientId.") 
            								  AND (p2_id=ValeurConstante('MinFinances')  OR (xType='PeFournisseur' AND xCategorie='22'))
            								ORDER BY Denomination;";
            $resultatListeTresorerieImpot = $db->fetchAll($requeteListeTresorerieImpot);
            $this->view->listeTresorerieImpot = $resultatListeTresorerieImpot;
            
            //Liste des modes de paiements
            $requeteListePaiementImpot = "SELECT Name, 
            									 LibelleCourt
            							  FROM nmmodepaiement
            							  ORDER BY Ordre;";
            $resultatListePaiementImpot = $db->fetchAll($requeteListePaiementImpot);
            $this->view->listePaiementImpot = $resultatListePaiementImpot;
            
            //Données du dossier
            $requeteDonneesImpot = "SELECT xNature, 
            							   fkTiersRelation, 
            							   Reference, 
            							   Budget, 
            							   DefModePaiement AS Paiement
            						FROM asssyn_obimpots
            						WHERE fkClient=".$session->ClientId." 
            						  AND fkDossier=".$session->DossierId."
            						ORDER BY Id 
            						LIMIT 3;";
            $resultatDonneesImpot = $db->fetchAll($requeteDonneesImpot);
            $this->view->donneesImpot = $resultatDonneesImpot;
            
            /********************************************
             *  Traitement des logements et commodités  *
             ********************************************/
            //liste des moyens de paiement /|\ Commun au logements et aux commodités /|\
            $requeteListePaiementLogementCommodite = "SELECT Name,
            												 LibelleLong
            										  FROM nmmodepaiement
            										  ORDER BY Ordre;";
            $resultatListePaiementLogementCommodite = $db->fetchAll($requeteListePaiementLogementCommodite);
            $this->view->listePaiementLogement = $resultatListePaiementLogementCommodite;
            $this->view->listePaiementCommodite = $resultatListePaiementLogementCommodite;
            
            //Liste des contrats de logement
            $requeteListeContratLogement = "SELECT Name, 
            									   LibelleLong
            								FROM nmobnature 
            								WHERE Filtre='ObHeberg';";
            $resultatListeContratLogement = $db->fetchAll($requeteListeContratLogement);
            $this->view->listeContratLogement = $resultatListeContratLogement;
            
            //Liste des bailleurs/hébergeurs du logement
            $requeteListeBailleurLogement = "SELECT ID, Denomination, Nature_LibelleLong AS LibelleLong 
            																	FROM pegenerique_completeread 
            																	WHERE fkClient IN (0,".$session->ClientId.") 
            																	AND xType='PeFournisseur' AND xCategorie IN (10,11,15,18,20,36) 
            																	ORDER BY LibelleLong, Denomination;";
            $resultatListeBailleurLogement = $db->fetchAll($requeteListeBailleurLogement);
            $this->view->listeBailleurLogement = $resultatListeBailleurLogement;
            
            //Données associées au contrat
            $requeteDonneesLogement = "SELECT xNature,
            								  fkTiersContrat,
            								  Reference,
            								  DATE_FORMAT(DateDebut,'%d/%m/%Y') AS DateDebut,
            								  DureePreavis,
            								  DefModePaiement AS Prelevement_Auto
            						   FROM asssyn_obheberg
            						   WHERE fkClient=".$session->ClientId." 
            						     AND fkDossier=".$session->DossierId."
            						   ORDER BY Id
            						   LIMIT 1;";
            $resultatDonneesLogement = $db->fetchAll($requeteDonneesLogement);
            $this->view->donneesLogement = $resultatDonneesLogement;
            
            //Liste des prestations
            $requeteListePrestationCommodite = "SELECT Name,
            										   LibelleLong
            									FROM nmobnature
            									WHERE Filtre='ObUtilities';";
            $resultatListePrestationCommodite = $db->fetchAll($requeteListePrestationCommodite);
            $this->view->listePrestationCommodite = $resultatListePrestationCommodite;
            
            //Liste des fournisseurs
            $requeteListeFournisseurCommodite = "SELECT ID, Denomination, Nature_LibelleLong AS LibelleLong 
            																	FROM pegenerique_completeread 
            																	WHERE fkClient IN (0,".$session->ClientId.") 
            																	AND xType='PeFournisseur' AND xCategorie IN (2,5,6,7,42,44) 
            																	ORDER BY LibelleLong, Denomination;";
            $resultatListeFournisseurCommodite = $db->fetchAll($requeteListeFournisseurCommodite);
            $this->view->listeFournisseurCommodite = $resultatListeFournisseurCommodite;
            
            //Données associées au dossier
            $requeteDonneesCommodite = "SELECT Id,
            								   xNature,
            								   fkTiersContrat,
            								   Reference,
            								   DATE_FORMAT(DateDebut,'%d/%m/%Y') AS DateDebut,
            								   DureePreavis,
            								   DefModePaiement AS Prelevement_Auto
            							FROM asssyn_obutilities
            							WHERE fkClient=".$session->ClientId."
            							  AND fkDossier=".$session->DossierId."
            							ORDER BY Id
            							LIMIT 3;";
            $resultatDonneesCommodite = $db->fetchAll($requeteDonneesCommodite);
            $this->view->donneesCommodite = $resultatDonneesCommodite;
            
            /****************************
             *  Traitement des revenus  *
             ****************************/
            //Liste des types de revenu
            $requeteListeNatureRevenu = "SELECT Name,
												LibelleLong
										 FROM nmobnature
										 WHERE Filtre='ObRevenu'
										    OR Filtre='ObPensionRetraite';";
            $resultatListeNatureRevenu = $db->fetchAll($requeteListeNatureRevenu);
            $this->view->listeNatureRevenu = $resultatListeNatureRevenu;
            
			//Liste des employeurs
			/*$requeteListeEmployeurRevenu = "SELECT Id,
												   Denomination
											FROM peroob_compatible
											WHERE fkClient IN (0,".$session->ClientId.")
											  AND fkDossier IN (0,".$session->DossierId.")
											  AND RoleType='TiersContrat'
                                            GROUP BY Id, Denomination;";
            $resultatListeEmployeurRevenu = $db->fetchAll($requeteListeEmployeurRevenu);
            $this->view->listeEmployeurRevenu = $resultatListeEmployeurRevenu;
            
            //Liste des agences
            $requeteListeAgenceRevenu = "SELECT ID,
            									Denomination,
            									p2_id
            							 FROM pegenerique_completeread
            							 WHERE (fkClient=0 OR fkClient=".$session->ClientId.")
            							 ORDER BY Denomination;";
            $resultatListeAgenceRevenu = $db->fetchAll($requeteListeAgenceRevenu);
            $this->view->listeAgenceRevenu = $resultatListeAgenceRevenu;*/
            
            //Liste des agences
            $requeteListeAgenceRevenu = "SELECT DISTINCT rs.fkPE2 AS p2_id,
            											 rs.pe2_Denomination AS Organisme_Denomination,
            											 rs.fkPE1 AS ID,
            											 rs.pe_Denomination AS Denomination
            							 FROM rsrelationsociale_completeread rs
            							 JOIN peroob_compatible ro ON (ro.fkClient IN (rs.fkClient, 0) AND
            							 							   ro.fkDossier IN (rs.fkDossier, 0) AND
            							 							   ro.RoleType = 'TiersContrat' AND
            							 							   ro.d_Name IN ('ObRevenu', 'ObPensionRetraite') AND
            							 							   ro.Id = rs.fkPE2)
            							 WHERE rs.fkClient IN (0, ".$session->ClientId.") AND
            							 	   rs.fkDossier IN (0, ".$session->DossierId.") AND rs.xType = 'RsHierarchique'
            							 ORDER BY Organisme_Denomination, Denomination;";
            $resultatListeAgenceRevenu = $db->fetchAll($requeteListeAgenceRevenu);
            $this->view->listeAgenceRevenu = $resultatListeAgenceRevenu;
            
            //Liste des employeurs
            $resultatListeEmployeurRevenu = array();
            $i=0;
            $previousId = null;
            foreach($resultatListeAgenceRevenu as $agence){
            	if($previousId!=$agence["p2_id"]){
	            	$resultatListeEmployeurRevenu[$i]["Id"] = $agence["p2_id"];
	            	$resultatListeEmployeurRevenu[$i]["Denomination"] = $agence["Organisme_Denomination"];
	            	$previousId=$agence["p2_id"];
	            	$i++;
            	}
            }
            $this->view->listeEmployeurRevenu = $resultatListeEmployeurRevenu;
            
            //Liste des moyens de paiement
            $requeteListePaiementRevenu = "SELECT Name,
            									  LibelleCourt
            							   FROM nmmodepaiement
            							   ORDER BY Ordre;";
            $resultatListePaiementRevenu = $db->fetchAll($requeteListePaiementRevenu);
            $this->view->listePaiementRevenu = $resultatListePaiementRevenu;
            
            //Données associées au dossier
            $requeteDonneesRevenu = "SELECT xNature,
            								fkTiersContrat,
            								fkTiersRelation,
            								Reference,
            								DATE_FORMAT(DateDebut,'%d/%m/%Y') AS DateDebut,
            								DefModePaiement
            						 FROM asssyn_obrevret
            						 WHERE fkClient=".$session->ClientId."
            						   AND fkDossier=".$session->DossierId."
            						 ORDER BY Id
            						 LIMIT 3;";
            $resultatDonneesRevenu = $db->fetchAll($requeteDonneesRevenu);
            $this->view->donneesRevenu = $resultatDonneesRevenu;
            
            /********************************
             *  Traitement des allocations  *
             ********************************/
            //Liste des types d'allocation
            $requeteListeNatureAlloc = "SELECT Name,
            								   LibelleLong
            							FROM nmobnature
            							WHERE Filtre='ObAllocAutre';";
            $resultatListeNatureAlloc = $db->fetchAll($requeteListeNatureAlloc);
            $this->view->listeNatureAlloc = $resultatListeNatureAlloc;
            
			/*//Liste des organismes
			$requeteListeOrganismeAlloc = "SELECT Id,
												  Denomination
										   FROM peroob_compatible
										   WHERE fkClient IN (0,".$session->ClientId.")
										     AND fkDossier IN (0,".$session->DossierId.")
										     AND RoleType='TiersContrat'
                                           GROUP BY Id, Denomination;";
            $resultatListeOrganismeAlloc = $db->fetchAll($requeteListeOrganismeAlloc);
            $this->view->listeOrganismeAlloc = $resultatListeOrganismeAlloc;
            
			 //Liste des agences
            $requeteListeAgenceAlloc = "SELECT ID,
            								   Denomination,
            								   p2_id
            							FROM pegenerique_completeread
            							WHERE (fkClient=0 OR fkClient=".$session->ClientId.")
            							ORDER BY Denomination;";
            $resultatListeAgenceAlloc = $db->fetchAll($requeteListeAgenceAlloc);
            $this->view->listeAgenceAlloc = $resultatListeAgenceAlloc;*/
            
            //Liste des agences
            $requeteListeAgenceAlloc = "SELECT rs.fkPE2 AS p2_id,
            								   rs.pe2_Denomination AS Organisme_Denomination,
            								   rs.fkPE1 AS ID,
            								   rs.pe_Denomination AS Denomination
            							FROM rsrelationsociale_completeread rs
            							JOIN peroob_compatible ro ON (ro.fkClient IN (rs.fkClient, 0) AND 
            														  ro.fkDossier IN (rs.fkDossier, 0) AND
            														  ro.RoleType = 'TiersContrat' AND
            														  ro.d_Name IN ('ObAllocAutre') AND
            														  ro.Id = rs.fkPE2)
            							WHERE rs.fkClient IN (0, ".$session->ClientId.") AND
            								  rs.fkDossier IN (0, ".$session->DossierId.") AND
            								  rs.xType = 'RsHierarchique'
            							ORDER BY Organisme_Denomination, Denomination;";
            $resultatListeAgenceAlloc = $db->fetchAll($requeteListeAgenceAlloc);
            $this->view->listeAgenceAlloc = $resultatListeAgenceAlloc;
            
            //Liste des organismes
            $resultatListeOrganismeAlloc = array();
            $i=0;
            $previousId = null;
            foreach($resultatListeAgenceAlloc as $agence){
            	if($previousId!=$agence["p2_id"]){
	            	$resultatListeOrganismeAlloc[$i]["Id"] = $agence["p2_id"];
	            	$resultatListeOrganismeAlloc[$i]["Denomination"] = $agence["Organisme_Denomination"];
	            	$previousId=$agence["p2_id"];
	            	$i++;
            	}
            }
            $this->view->listeOrganismeAlloc = $resultatListeOrganismeAlloc;

            //Liste des moyens de paiement
            $requeteListePaiementAlloc = "SELECT Name,
            									 LibelleCourt
            							  FROM nmmodepaiement
            							  ORDER BY Ordre;";
            $resultatListePaiementAlloc = $db->fetchAll($requeteListePaiementAlloc);
            $this->view->listePaiementAlloc = $resultatListePaiementAlloc;
            
            //Données associées au dossier
            $requeteDonneesAlloc = "SELECT xNature,
            							   fkTiersContrat,
            							   fkTiersRelation,
            							   Reference,
            							   DATE_FORMAT(DateDebut,'%d/%m/%Y') AS DateDebut,
            							   DefModePaiement
            						FROM asssyn_oballocautre
            						WHERE fkClient=".$session->ClientId."
            						  AND fkDossier=".$session->DossierId."
            						ORDER BY Id
            						LIMIT 3;";
            $resultatDonneesAlloc = $db->fetchAll($requeteDonneesAlloc);
            $this->view->donneesAlloc = $resultatDonneesAlloc;
            
            //Traitement des erreurs
            if(isset($session->dossierRapide["messErreur"]))
                $this->view->messErreur=$session->dossierRapide["messErreur"];
            if(isset($session->dossierRapide["messErreurIdentite"]))
                $this->view->messErreurIdentite=nl2br($session->dossierRapide["messErreurIdentite"]);
            if(isset($session->dossierRapide["messErreurBanque"]))
                $this->view->messErreurBanque=nl2br($session->dossierRapide["messErreurBanque"]);
            if(isset($session->dossierRapide["messErreurCouvSoc"]))
                $this->view->messErreurCouvSoc=nl2br($session->dossierRapide["messErreurCouvSoc"]);
            if(isset($session->dossierRapide["messErreurImpot"]))
                $this->view->messErreurImpot=nl2br($session->dossierRapide["messErreurImpot"]);
            if(isset($session->dossierRapide["messErreurLogement"]))
                $this->view->messErreurLogement=nl2br($session->dossierRapide["messErreurLogement"]);
            if(isset($session->dossierRapide["messErreurCommodite"]))
                $this->view->messErreurCommodite=nl2br($session->dossierRapide["messErreurCommodite"]);
            if(isset($session->dossierRapide["messErreurRevenu"]))
                $this->view->messErreurRevenu=nl2br($session->dossierRapide["messErreurRevenu"]);
            if(isset($session->dossierRapide["messErreurAlloc"]))
                $this->view->messErreurAlloc=nl2br($session->dossierRapide["messErreurAlloc"]);
            if(isset($session->dossierRapide["donneesErreurIdentite"]))
                $this->view->donneesErreurIdentite = $session->dossierRapide["donneesErreurIdentite"];
            if(isset($session->dossierRapide["donneesErreurBanque"]))
                $this->view->donneesErreurBanque = $session->dossierRapide["donneesErreurBanque"];
            if(isset($session->dossierRapide["donneesErreurCouvSoc"]))
                $this->view->donneesErreurCouvSoc = $session->dossierRapide["donneesErreurCouvSoc"];
            if(isset($session->dossierRapide["donneesErreurImpot"]))
                $this->view->donneesErreurImpot = $session->dossierRapide["donneesErreurImpot"];
            if(isset($session->dossierRapide["donneesErreurLogement"]))
                $this->view->donneesErreurLogement = $session->dossierRapide["donneesErreurLogement"];
            if(isset($session->dossierRapide["donneesErreurCommodite"]))
                $this->view->donneesErreurCommodite = $session->dossierRapide["donneesErreurCommodite"];
            if(isset($session->dossierRapide["donneesErreurRevenu"]))
                $this->view->donneesErreurRevenu = $session->dossierRapide["donneesErreurRevenu"];
            if(isset($session->dossierRapide["donneesErreurAlloc"]))
                $this->view->donneesErreurAlloc = $session->dossierRapide["donneesErreurAlloc"];
            unset($session->dossierRapide);
            
            $this->_helper->layout->setLayout('dossierrapide');
		}
        else {
            $this->getHelper('redirector')->gotoSimpleAndExit('index', 'accueil');
        }
	}

	public function sqlAction() 
	{
		//Récupération de la session et du contexte
		$session=Zend_Registry::get('session');
		$logger=Zend_Registry::get('logger');
		
		$varPost = ContextsManager::getInstance()->getRequest()->getParams ();
		
		$messErreur=null;
		$messErreurIdentite=null;
		$messErreurBanque=null;
		$messErreurCouvSoc=null;
		$messErreurImpot=null;
		$messErreurLogement=null;
		$messErreurCommodite=null;
		$messErreurRevenu=null;
		$messErreurAlloc=null;
		$donneeErreurIdentite=null;
		$donneeErreurBanque=null;
		$donneeErreurCouvSoc=null;
		$donneeErreurImpot=null;
		$donneeErreurLogement=null;
		$donneeErreurCommodite=null;
		$donneeErreurRevenu=null;
		$donneeErreurAlloc=null;
		
		//Instanciation d'un objet de bdd
		$registry = Zend_Registry::getInstance();
		$dbConfig = $registry->get('dbConfig');
		$mysqli = new mysqli($dbConfig->db->params->host,
				$dbConfig->db->params->username,
				$dbConfig->db->params->password,
				$dbConfig->db->params->dbname);
		
		if($mysqli) {
			// Passage en UTF8 des infos
			$requeteInit="SET NAMES UTF8;";
			$mysqli->multi_query($requeteInit);		
	
			/*************************************
			 * Traitement des papiers d'identité *
			 *************************************/
			$nbIdentite = count($varPost['siExistIdentite']);
			for($i=0; $i<$nbIdentite;$i++) {
				$siExist = $varPost['siExistIdentite'][$i];
				$nature = $varPost['natureIdentite'][$i]; 
				$numero = $varPost['numeroIdentite'][$i];
				$lieu = $varPost['lieuIdentite'][$i];
				$date = $varPost['dateIdentite'][$i];
				if(strcmp($date, "")!=0)
					list($jourDate, $moisDate , $anneeDate) = explode("/",$date);
				
				//vérification de la cohérence des données
				if(strcmp($nature, "")!=0 &&
				   strcmp($numero, "")!=0 &&
				   strcmp($lieu, "")!=0 &&
				   strcmp($date, "")!=0 &&
				   @checkdate($moisDate, $jourDate, $anneeDate) &&
				   !$siExist){
				
					//requête d'enregistrement des comptes bancaires
					$requeteIdentite = "CALL PS_asssyn_obpapiersidentite_Create_Val (
												@xml, 
												$session->UserId, 
												$session->ClientId, 
												$session->DossierId, 
												'$nature', 
												'$numero', 
												'$anneeDate-$moisDate-$jourDate', 
												'$lieu'
										  );
										  SELECT @xml;";
					$logger->debug($requeteIdentite);
					$res = $mysqli->multi_query($requeteIdentite);
			
					if( $res ) 
					{
						do 
						{
							if ($result = $mysqli->store_result()) 
							{
								
								$xml = $result->fetch_row(); 
								$result->free();
								$xmlObj = new SimpleXMLElement($xml[0]);
								 
								if(NULL == $xmlObj->xpath("//param[paramName='app_code_retour' and paramValue='001']"))
								{
									$erreurIdentite .= "Un problème est survenu lors de l'enregistrement de la pièce d'identité n°$i\n";
									$donneesErreurIdentite[]=array("name"=>$nature, "Reference"=>$numero, "fkTiersRelation"=>$lieu, "dateDebut"=>$date);	
								}
							}
						} 
						while($mysqli->next_result());
					} 
					else 
					{
						$erreurIdentite .= "Une erreur est survenue au cours de l'enregistrement des papiers d'identité n°".($i+1)."(erreur n°".$mysqli->errno." : ".$mysqli->error ."). Merci de réitérer votre demande ultérieurement.\n";
						$donneesErreurIdentite[]=array("name"=>$nature, "Reference"=>$numero, "fkTiersRelation"=>$lieu, "dateDebut"=>$date);
					}
				}//fi
			}//rof
			
			/************************************
			 * Traitement des données bancaires *
			 ************************************/
			$nbBanque = count($varPost['siExistBanque']);
			for($i=0; $i<$nbBanque;$i++) {
				$siExist = $varPost['siExistBanque'][$i];
				$banque = $varPost['banqueBanque'][$i]; 
				$agence = $varPost['agenceBanque'][$i];
				$nature = $varPost['natureBanque'][$i];
				$code = $varPost['codeBanque'][$i];
				$indicatif = $varPost['indicatifBanque'][$i];
				$numCompte = $varPost['numCompteBanque'][$i];
				$cle = $varPost['cleBanque'][$i];
				$date = $varPost['dateBanque'][$i];
				if(strcmp($date, "")!=0)
					list($jourDate, $moisDate , $anneeDate) = explode("/",$date);
				//vérification de la cohérence des données
				if(strcmp($banque, "")!=0 &&
				   strcmp($agence, "")!=0 &&
				   strcmp($nature, "")!=0 &&
				   strcmp($code, "")!=0 &&
				   strcmp($indicatif, "")!=0 &&
				   strcmp($numCompte, "")!=0 &&
				   strcmp($cle, "")!=0 &&
				   strcmp($date, "")!=0 &&
				   @checkdate($moisDate, $jourDate, $anneeDate) &&
				   !$siExist){
				
					//requête d'enregistrement des comptes bancaires
					$requeteCompte = "CALL PS_asssyn_obcomptebancaire_Validate (
										@xml, 
										$session->UserId, 
										$session->ClientId, 
										$session->DossierId, 
										'$nature', 
										'$code', 
										'$indicatif', 
										'$numCompte', 
										'$cle', 
										'$anneeDate-$moisDate-$jourDate', 
										$banque, 
										$agence
									  );
									  SELECT @xml;"; 
					$logger->debug($requeteCompte);
					$res = $mysqli->multi_query($requeteCompte);
					
					if( $res ) 
					{
						do 
						{
							if ($result = $mysqli->store_result()) 
							{
								
								$xml = $result->fetch_row(); 
								$result->free();
								$xmlObj = new SimpleXMLElement($xml[0]);
								
								if(NULL == $xmlObj->xpath("//param[paramName='app_code_retour' and paramValue='001']"))
								{
									$erreurBanque .= "Un problème est survenu lors de l'enregistrement du compte bancaire n°$i\n";
									$donneesErreurBanque[]=array("Banque"=>$banque, "Agence"=>$agence, "Nature"=>$nature, "CodeBanque"=>$code, "Indicatif"=>$indicatif, "NumCompte"=>$numCompte, "cle"=>$cle, "Date"=>$date);
								}
							}
						} 
						while($mysqli->next_result());
					} 
					else 
					{
						$erreurBanque .= "Une erreur est survenue au cours de l'enregistrement du compte n°".($i+1)."(erreur n°".$mysqli->errno." : ".$mysqli->error ."). Merci de réitérer votre demande ultérieurement.\n";
						$donneesErreurBanque[]=array("Banque"=>$banque, "Agence"=>$agence, "Nature"=>$nature, "CodeBanque"=>$code, "Indicatif"=>$indicatif, "NumCompte"=>$numCompte, "cle"=>$cle, "Date"=>$date);
					}
				}//fi
			}//rof
			
			/***************************************
			 * Traitement des couvertures sociales *
			 ***************************************/
			$nbCouvSoc = count($varPost['siExistCouvSoc']);
			for($i=0; $i<$nbCouvSoc;$i++) {
				$siExist = $varPost['siExistCouvSoc'][$i];
				$nature = $varPost['natureCouvSoc'][$i]; 
				$organisme = $varPost['organismeCouvSoc'][$i];
				$agence = $varPost['agenceCouvSoc'][$i];
				$reference = $varPost['referenceCouvSoc'][$i];
				$date = $varPost['dateCouvSoc'][$i];
				if(strcmp($date, "")!=0)
					list($jourDate, $moisDate , $anneeDate) = explode("/",$date);
				
				//vérification de la cohérence des données
				if(strcmp($nature, "")!=0 &&
				   strcmp($organisme, "")!=0 &&
				   strcmp($agence, "")!=0 &&
				   strcmp($reference, "")!=0 &&
				   ((strcmp($date, "")!=0 && @checkdate($moisDate, $jourDate, $anneeDate)) || strcmp($date, "")==0) &&
				   !$siExist){
					$dateEnreg = (empty($date))?"":$anneeDate."-".$moisDate."-".$jourDate;
					//requête d'enregistrement des comptes bancaires
					$requeteCouvSoc = "CALL PS_asssyn_obassmut_Create_Val (
											@xml, 
											$session->UserId, 
											$session->ClientId, 
											$session->DossierId, 
											'$nature', 
											'$reference', 
											'$dateEnreg',
											$organisme,
											$agence
									   );
									   SELECT @xml;";
					$logger->debug($requeteCouvSoc);
					$res = $mysqli->multi_query($requeteCouvSoc);
					
					if( $res ) 
					{
						do 
						{
							if ($result = $mysqli->store_result()) 
							{
								
								$xml = $result->fetch_row(); 
								$result->free();
								$xmlObj = new SimpleXMLElement($xml[0]);
								
								if(NULL == $xmlObj->xpath("//param[paramName='app_code_retour' and paramValue='001']"))
								{
									$erreurCouvSoc .= "Un problème est survenu lors de l'enregistrement des informations de couverture sociale n°$i\n";
									$donneesErreurCouvSoc[$i]=array("xNature"=>$nature,"fkTiersContrat"=>$organisme,"fkTiersRelation"=>$agence,"Reference"=>$reference,"DateEcheance"=>$date);
								}
							}
						} 
						while($mysqli->next_result());
					} 
					else 
					{
						$erreurCouvSoc .= "Une erreur est survenue au cours de l'enregistrement des informations de couverture sociale n°".($i+1)."(erreur n°".$mysqli->errno." : ".$mysqli->error ."). Merci de réitérer votre demande ultérieurement.\n";
						$donneesErreurCouvSoc[$i]=array("xNature"=>$nature,"fkTiersContrat"=>$organisme,"fkTiersRelation"=>$agence,"Reference"=>$reference,"DateEcheance"=>$date);
					}
				}//fi
			}//rof
			
			/**********************************
			 * Traitement des impôts et taxes *
			 **********************************/
			$nbImpot = count($varPost['siExistImpot']);
			for($i=0; $i<$nbImpot;$i++) {
				$siExist = $varPost['siExistImpot'][$i];
				$nature = $varPost['natureImpot'][$i]; 
				$tresorerie = $varPost['tresorerieImpot'][$i];
				$reference = $varPost['referenceImpot'][$i];
				$budget = $varPost['budgetImpot'][$i];
				$paiement = $varPost['paiementImpot'][$i] or "";
				
				//vérification de la cohérence des données
				if(strcmp($nature, "")!=0 &&
				   strcmp($tresorerie, "")!=0 &&
				   strcmp($reference, "")!=0 &&
				   strcmp($budget, "")!=0 &&
				   !$siExist) {
					//requête d'enregistrement des impots/taxes
					$requeteImpot = "CALL PS_asssyn_obimpots_Create_Val (
											@xml, 
											$session->UserId, 
											$session->ClientId, 
											$session->DossierId, 
											'$nature', 
											'$tresorerie', 
											'$reference',
											$budget,
											'$paiement'
									   );
									   SELECT @xml;";
					$logger->debug($requeteImpot);
					$res = $mysqli->multi_query($requeteImpot);
					
					if( $res ) 
					{
						do 
						{
							if ($result = $mysqli->store_result()) 
							{
								
								$xml = $result->fetch_row(); 
								$result->free();
								$xmlObj = new SimpleXMLElement($xml[0]);
								
								if(NULL == $xmlObj->xpath("//param[paramName='app_code_retour' and paramValue='001']"))
								{
									$erreurImpot .= "Un problème est survenu lors de l'enregistrement des informations relatives aux impôts ou taxes n°$i\n";
									$donneesErreurImpot[$i]=array("xNature"=>$nature,"fkTiersRelation"=>$tresorerie,"Reference"=>$reference,"Budget"=>$budget,"Paiement"=>$paiement);
								}
							}
						} 
						while($mysqli->next_result());
					} 
					else 
					{
						$erreurImpot .= "Une erreur est survenue au cours de l'enregistrement des informations relatives aux impôts ou taxes n°".($i+1)."(erreur n°".$mysqli->errno." : ".$mysqli->error ."). Merci de réitérer votre demande ultérieurement.\n";
						$donneesErreurImpot[$i]=array("xNature"=>$nature,"fkTiersRelation"=>$tresorerie,"Reference"=>$reference,"Budget"=>$budget,"Paiement"=>$paiement);
					}
				}//fi
			}//rof
			
			/****************************
			 * Traitement des logements *
			 ****************************/
			$nbLogement = count($varPost['siExistLogement']);
			for($i=0; $i<$nbLogement;$i++) {
				$siExist = $varPost['siExistLogement'][$i];
				$contrat = $varPost['contratLogement'][$i]; 
				$bailleur = $varPost['bailleurLogement'][$i];
				$reference = $varPost['referenceLogement'][$i];
				$date = $varPost['dateLogement'][$i];
				if(strcmp($date, "")!=0)
					list($jourDate, $moisDate , $anneeDate) = explode("/",$date);
				$preavis = $varPost['preavisLogement'][$i];
				$paiement = $varPost['paiementLogement'][$i];
				
				//vérification de la cohérence des données
				if(strcmp($contrat, "")!=0 &&
				   strcmp($bailleur, "")!=0 &&
				   strcmp($reference, "")!=0 &&
				   ((strcmp($date, "")!=0 && @checkdate($moisDate, $jourDate, $anneeDate)) || strcmp($date, "")==0) &&
				   !$siExist) {
					//requête d'enregistrement des logements
					$requeteLogement = "CALL PS_asssyn_obheberg_Create_Val (
											@xml, 
											$session->UserId, 
											$session->ClientId, 
											$session->DossierId, 
											'$contrat', 
											'$bailleur', 
											'$reference',
											'$anneeDate-$moisDate-$jourDate',
											$preavis,
											null,
											'$paiement'
									   );
									   SELECT @xml;";
					$logger->debug($requeteLogement);
					$res = $mysqli->multi_query($requeteLogement);
					if( $res ) 
					{
						do 
						{
							if ($result = $mysqli->store_result()) 
							{
								$xml = $result->fetch_row(); 
								$result->free();
								$xmlObj = new SimpleXMLElement($xml[0]);
								
								if(NULL == $xmlObj->xpath("//param[paramName='app_code_retour' and paramValue='001']"))
								{
									$erreurLogement .= "Un problème est survenu lors de l'enregistrement du logement\n";
									$donneesErreurLogement[$i]=array("xNature"=>$contrat,"fkTiersContrat"=>$bailleur,"Reference"=>$reference,"DateDebut"=>$date,"DureePreavis"=>$preavis,"DefModePaiement"=>$paiement);
								}
							}
						} 
						while($mysqli->next_result());
					} 
					else 
					{
						$erreurLogement .= "Une erreur est survenue au cours de l'enregistrement du logement (erreur n°".$mysqli->errno." : ".$mysqli->error ."). Merci de réitérer votre demande ultérieurement.\n";
						$donneesErreurLogement[$i]=array("xNature"=>$contrat,"fkTiersContrat"=>$bailleur,"Reference"=>$reference,"DateDebut"=>$date,"DureePreavis"=>$preavis,"DefModePaiement"=>$paiement);
					}
				}//fi
			}//rof
			
			/*****************************
			 * Traitement des commodités *
			 *****************************/
			$nbCommodite = count($varPost['siExistCommodite']);
			for($i=0; $i<$nbCommodite;$i++) {
				$siExist = $varPost['siExistCommodite'][$i];
				$prestation = $varPost['prestationCommodite'][$i]; 
				$fournisseur = $varPost['fournisseurCommodite'][$i];
				$reference = $varPost['referenceCommodite'][$i];
				$date = $varPost['dateCommodite'][$i];
				if(strcmp($date, "")!=0)
					list($jourDate, $moisDate , $anneeDate) = explode("/",$date);
				$preavis = $varPost['preavisCommodite'][$i];
				$paiement = $varPost['paiementCommodite'][$i];
				
				//vérification de la cohérence des données
				if(strcmp($prestation, "")!=0 &&
				   strcmp($fournisseur, "")!=0 &&
				   strcmp($reference, "")!=0 &&
				   ((strcmp($date, "")!=0 && @checkdate($moisDate, $jourDate, $anneeDate)) || strcmp($date, "")==0) &&
				   !$siExist) {
					//requête d'enregistrement des commodités
					$requeteCommodite = "CALL PS_asssyn_obutilities_Create_Val (
											@xml, 
											$session->UserId, 
											$session->ClientId, 
											$session->DossierId, 
											'$prestation', 
											'$fournisseur', 
											'$reference',
											'$anneeDate-$moisDate-$jourDate',
											$preavis,
											null,
											'$paiement'
									   );
									   SELECT @xml;";
					$logger->debug($requeteCommodite);
					$res = $mysqli->multi_query($requeteCommodite);
					
					if( $res ) 
					{
						do 
						{
							if ($result = $mysqli->store_result()) 
							{
								
								$xml = $result->fetch_row(); 
								$result->free();
								$xmlObj = new SimpleXMLElement($xml[0]);
								
								if(NULL == $xmlObj->xpath("//param[paramName='app_code_retour' and paramValue='001']"))
								{
									$erreurCommodite .= "Un problème est survenu lors de l'enregistrement de la commodité n°".($i+1)."\n";
									$donneesErreurCommodite[$i]=array("xNature"=>$prestation,"fkTiersContrat"=>$fournisseur,"Reference"=>$reference,"DateDebut"=>$date,"DureePreavis"=>$preavis,"DefModePaiement"=>$paiement);
								}
								
								/*if($xml[0]!="<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>")
								{
									$erreurCommodite .= "Un problème est survenu lors de l'enregistrement de la commodité n°".($i+1)."\n";
									$donneesErreurCommodite[$i]=array("xNature"=>$prestation,"fkTiersContrat"=>$fournisseur,"Reference"=>$reference,"DateDebut"=>$date,"DureePreavis"=>$preavis,"DefModePaiement"=>$paiement);
								}*/
							}
						} 
						while($mysqli->next_result());
					} 
					else 
					{
						$erreurCommodite .= "Une erreur est survenue au cours de l'enregistrement de la commodité n°".($i+1)." (erreur n°".$mysqli->errno." : ".$mysqli->error ."). Merci de réitérer votre demande ultérieurement.\n";
						$donneesErreurCommodite[$i]=array("xNature"=>$prestation,"fkTiersContrat"=>$fournisseur,"Reference"=>$reference,"DateDebut"=>$date,"DureePreavis"=>$preavis,"DefModePaiement"=>$paiement);
					}
				}//fi
			}//rof
			
			/**************************
			 * Traitement des revenus *
			 **************************/
			$nbRevenu = count($varPost['siExistRevenu']);
			for($i=0; $i<$nbRevenu;$i++) {
				$siExist = $varPost['siExistRevenu'][$i];
				$nature = $varPost['natureRevenu'][$i]; 
				$employeur = $varPost['employeurRevenu'][$i];
				$agence = $varPost['agenceRevenu'][$i];
				$reference = $varPost['referenceRevenu'][$i];
				$date = $varPost['dateRevenu'][$i];
				if(strcmp($date, "")!=0)
					list($jourDate, $moisDate , $anneeDate) = explode("/",$date);
				$paiement = $varPost['paiementRevenu'][$i];
								
				//vérification de la cohérence des données
				if(strcmp($nature, "")!=0 &&
				   strcmp($employeur, "")!=0 &&
				   strcmp($agence, "")!=0 &&
				   strcmp($reference, "")!=0 &&
				   ((strcmp($date, "")!=0 && @checkdate($moisDate, $jourDate, $anneeDate)) || strcmp($date, "")==0) &&
				   !$siExist) {
					//requête d'enregistrement des commodités
					$requeteRevenu = "CALL PS_asssyn_obrevret_Create_Val (
											@xml, 
											$session->UserId, 
											$session->ClientId, 
											$session->DossierId, 
											'$nature', 
											'$employeur', 
											'$agence',
											'$reference',
											'$anneeDate-$moisDate-$jourDate',
											null,
											null,
											'$paiement'
									   );
									   SELECT @xml;";
					$logger->debug($requeteRevenu);
					$res = $mysqli->multi_query($requeteRevenu);
					
					if( $res ) 
					{
						do 
						{
							if ($result = $mysqli->store_result()) 
							{
								
								$xml = $result->fetch_row(); 
								$result->free();
								$xmlObj = new SimpleXMLElement($xml[0]);
								
								if(NULL == $xmlObj->xpath("//param[paramName='app_code_retour' and paramValue='001']"))
								{
									$erreurRevenu .= "Un problème est survenu lors de l'enregistrement du revenu/salaire n°".($i+1)."\n";
									$donneesErreurRevenu[$i]=array("xNature"=>$nature,"fkTiersContrat"=>$employeur,"fkTiersRelation"=>$agence,"Reference"=>$reference,"DateDebut"=>$date,"DefModePaiement"=>$paiement);
								}
							}
						} 
						while($mysqli->next_result());
					} 
					else 
					{
						$erreurRevenu .= "Une erreur est survenue au cours de l'enregistrement du revenu n°".($i+1)." (erreur n°".$mysqli->errno." : ".$mysqli->error ."). Merci de réitérer votre demande ultérieurement.\n";
						$donneesErreurRevenu[$i]=array("xNature"=>$nature,"fkTiersContrat"=>$employeur,"fkTiersRelation"=>$agence,"Reference"=>$reference,"DateDebut"=>$date,"DefModePaiement"=>$paiement);
					}
				}//fi
			}//rof

			/*************************
			 * Traitement des allocs *
			 *************************/
			$nbAlloc = count($varPost['siExistAlloc']);
			for($i=0; $i<$nbAlloc;$i++) {
				$siExist = $varPost['siExistAlloc'][$i];
				$nature = $varPost['natureAlloc'][$i]; 
				$organisme = $varPost['organismeAlloc'][$i];
				$agence = $varPost['agenceAlloc'][$i];
				$reference = $varPost['referenceAlloc'][$i];
				$date = $varPost['dateAlloc'][$i];
				if(strcmp($date, "")!=0)
					list($jourDate, $moisDate , $anneeDate) = explode("/",$date);
				$paiement = $varPost['paiementAlloc'][$i];
				
               //vérification de la cohérence des données
				if(strcmp($nature, "")!=0 &&
				   strcmp($organisme, "")!=0 &&
				   strcmp($agence, "")!=0 &&
				   strcmp($reference, "")!=0 &&
				   ((strcmp($date, "")!=0 && @checkdate($moisDate, $jourDate, $anneeDate)) || strcmp($date, "")==0) &&
				   !$siExist) {
                    //requête d'enregistrement des commodités
					$requeteAlloc = "CALL PS_asssyn_oballocautre_Create_Val (
											@xml, 
											$session->UserId, 
											$session->ClientId, 
											$session->DossierId, 
											'$nature', 
											'$organisme', 
											'$agence',
											'$reference',
											'$anneeDate-$moisDate-$jourDate',
											null,
											null,
											'$paiement'
									   );
									   SELECT @xml;";
					$logger->debug($requeteAlloc);
					$res = $mysqli->multi_query($requeteAlloc);
					
					if( $res ) 
					{
						do 
						{
							if ($result = $mysqli->store_result()) 
							{
								
								$xml = $result->fetch_row(); 
								$result->free();
								$xmlObj = new SimpleXMLElement($xml[0]);
								
								if(NULL == $xmlObj->xpath("//param[paramName='app_code_retour' and paramValue='001']"))
								{
									$erreurAlloc .= "Un problème est survenu lors de l'enregistrement du revenu/allocation n°".($i+1)."\n";
									$donneesErreurAlloc[$i]=array("xNature"=>$nature,"fkTiersContrat"=>$organisme,"fkTiersRelation"=>$agence,"Reference"=>$reference,"DateDebut"=>$date,"DefModePaiement"=>$paiement);
								}
							}
						} 
						while($mysqli->next_result());
					} 
					else 
					{
						$erreurAlloc .= "Une erreur est survenue au cours de l'enregistrement du revenu/allocation n°".($i+1)." (erreur n°".$mysqli->errno." : ".$mysqli->error ."). Merci de réitérer votre demande ultérieurement.\n";
						$donneesErreurAlloc[$i]=array("xNature"=>$nature,"fkTiersContrat"=>$organisme,"fkTiersRelation"=>$agence,"Reference"=>$reference,"DateDebut"=>$date,"DefModePaiement"=>$paiement);
					}
				}//fi
			}//rof
			$mysqli->close();
		}
		else {
			$erreur = "Connexion à la base de données impossible. Merci de réitérer votre demande ultérieurement.";
		}
		
		
		//Traitement des erreurs
		if(isset($erreur))
			$session->dossierRapide["messErreur"]=$erreur;
		if(isset($erreurIdentite))
			$session->dossierRapide["messErreurIdentite"]=$erreurIdentite;
		if(isset($erreurBanque))
			$session->dossierRapide["messErreurBanque"]=$erreurBanque;
		if(isset($erreurCouvSoc))
			$session->dossierRapide["messErreurCouvSoc"]=$erreurCouvSoc;
		if(isset($erreurImpot))
			$session->dossierRapide["messErreurImpot"]=$erreurImpot;
		if(isset($erreurLogement))
			$session->dossierRapide["messErreurLogement"]=$erreurLogement;
		if(isset($erreurCommodite))
			$session->dossierRapide["messErreurCommodite"]=$erreurCommodite;
		if(isset($erreurRevenu))
			$session->dossierRapide["messErreurRevenu"]=$erreurRevenu;
		if(isset($erreurAlloc))
			$session->dossierRapide["messErreurAlloc"]=$erreurAlloc;
		if(isset($donneesErreurIdentite))
			$session->dossierRapide["donneesErreurIdentite"] = $donneesErreurIdentite;
		if(isset($donneesErreurBanque))
			$session->dossierRapide["donneesErreurBanque"] = $donneesErreurBanque;
		if(isset($donneesErreurCouvSoc))
			$session->dossierRapide["donneesErreurCouvSoc"] = $donneesErreurCouvSoc;
		if(isset($donneesErreurImpot))
			$session->dossierRapide["donneesErreurImpot"] = $donneesErreurImpot;
		if(isset($donneesErreurLogement))
			$session->dossierRapide["donneesErreurLogement"] = $donneesErreurLogement;
		if(isset($donneesErreurCommodite))
			$session->dossierRapide["donneesErreurCommodite"] = $donneesErreurCommodite;
		if(isset($donneesErreurRevenu))
			$session->dossierRapide["donneesErreurRevenu"] = $donneesErreurRevenu;
		if(isset($donneesErreurAlloc))
			$session->dossierRapide["donneesErreurAlloc"] = $donneesErreurAlloc;
		
		$xml = base64_encode(urlencode("TRANS:DossierMP/../act_DossierRapide"));
		$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array("xml"=>$xml));
	}
}