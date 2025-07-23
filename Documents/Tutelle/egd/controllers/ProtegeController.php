<?php

/**
 * ProtegeController
 * 
 * @author
 * @version 
 */

require_once 'Zend/Controller/Action.php';

// repertoire jpgragh
$repertoire = repertoire_jpgraph;

class ProtegeController extends Zend_Controller_Action {
  /**
   * The default action - show the home page
   */
  public function indexAction()
  {
    $session=Zend_Registry::get('session');
    
    // On enlève les variables de session contenant les liens vers les menus
    unset($session->actionEnCours);
    unset($session->nouvellesActions);
    unset($session->dossiers);
    unset($session->archives);
    unset($session->info_graphique);
    
    $logger = Zend_Registry::get('logger');
    $liensUtiles = array(
          /*array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet'),
          array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet')*/
        );
    $this->view->liensUtiles = $liensUtiles;
    $this->view->title = "Synthèse générale";
    
    /*// Récupération du numéro de personne que l'on vient de cliquer! 
    $DossierNumero64 = base64_encode('DossierNumero');
    $adresse = $_SERVER['REQUEST_URI'];
    $array = array();
    $array = explode("/protege/index/", $adresse);
    if($array[1])
    {
      //$contenu = ;
      $donnees = array();
      $donnees = explode("/",$array[1]);
      $nombre = count($donnees);
      for($i=0; $i<$nombre;$i=$i+2)
      {
        if($donnees[$i]==$DossierNumero64)
        {
          $numEncode = str_replace("%3D","=",$donnees[$i+1]);
          $idPersonne = base64_decode($numEncode);
          //$session->PersonneId = $idPersonne;
          $session->PersonneProtegeeId= $idPersonne;
        }
      }
    }*/
    if(!empty($session->PersonneProtegeeId))
      $idPersonne = $session->PersonneProtegeeId;
    else
      die("Erreur : pas de récupération du numéro de personne");
    /*laurent Pouyet appel procedure*/
                $registry = Zend_Registry::getInstance();
                $dbConfig = $registry->get('dbConfig');
                $mysqli = new mysqli($dbConfig->db->params->host,
                        $dbConfig->db->params->username,
                        $dbConfig->db->params->password,
                        $dbConfig->db->params->dbname)or die ('Error connecting to mysql: ' . mysqli_error($mysqli));
                $proc = "CALL PS_DosSynt_Check(@xml, ".$session->UserId.", ".$session->ClientId.", null, ".$idPersonne.", 0);";
        //$proc = "CALL PS_DosSynt_Check(@xml, ".$session->UserId.", ".$session->ClientId.", ".$session->DossierId.", 0);";
                $logger->debug('PROTEGE CONTROLLER PS = ' . $proc);
                $mysqli->multi_query($proc);
              $sql = "SELECT DISTINCT d.fkClient AS fkClient
                                      , d.Id AS DossierId
                                      , d.Ref AS DossierRef
                                      , d.Ref2 AS DossierRef2
                                      , IFNULL(d.topArchive,0) AS topArchive
                                      , p.Id AS PersonneId
                                      , CONCAT(ifnull(concat(p.Prenom, ' '), ''), ifnull(ifnull(p.NomUsage, p.Nom), 'X')) AS `Identite`
                                      , p.Prenom AS `Prenom`
                                      , p.NomUsage AS `NomUsage`
                                      , p.FichierPhoto AS `FichierPhoto`
                                      , d.cSynt_PeSitPerso AS `SituationPersonnelle`
                                      , CONCAT(d.cSynt_PeSitPerso
                                              , '. Dossier créé le ', DATE_FORMAT(d.Crea_Date,'%d%/%m%/%Y')
                                              , IFNULL(CONCAT(' par ', u.trigramme), '')) AS `SituationPersonnelle_Infobulle`
                                      , IFNULL(d.numAllocataireCAF,'') AS 'NumAllocCAF'
                                      , CONCAT(ifnull(ifnull(p.Adresse, 'Adresse inconnue'),''),IFNULL(CONCAT('\nTél. : ',p.TelFixe),''), '\n', SUBSTRING_INDEX(GROUP_CONCAT(IFNULL(CONCAT(co.NatureCourt, ' : ',co.Valeur),'') ORDER BY co.Id DESC SEPARATOR '\n'),'\n',2)) AS `Adresse`
                                      , co2.Valeur AS `Mail`
                                      , (SELECT ifnull(FormaterNumSS(ss.Reference),'') FROM ob_obligation ss WHERE ss.fkClient = d.fkClient AND ss.fkDossier = d.Id AND ss.xType='ObGenerique' AND ss.xNature='ObSecuriteSociale' AND (ISNULL(ss.DateFin) OR ss.DateFin > NOW()) ORDER BY ss.Id DESC LIMIT 1) AS `NIR`
                                      , 'Pas de projet défini' AS `ProjetDeVie`
                                      , d.cSynt_PeMesure AS `Mesure`
                          FROM ((do_dossier d
                                LEFT JOIN peprotegee_completeread p ON (p.fkClient=d.fkClient AND p.fkDossier=d.Id AND p.Id=d.fkPersProtegee))
                                LEFT JOIN cocoordonnee co ON (co.fkClient=d.fkClient AND co.fkDossier=d.Id AND co.fkPers=d.fkPersProtegee AND co.xNature IN ('MobPerso','FixeDom','FixePro','MobPro'))
                                LEFT JOIN cocoordonnee co2 ON (co2.fkClient=d.fkClient AND co2.fkDossier=d.Id AND co2.fkPers=d.fkPersProtegee AND co2.xNature IN ('EmailGestion')))
                                LEFT JOIN peusers_shortread u ON u.fkClient=d.fkClient AND u.jos_users_id = d.Crea_User
                        WHERE p.Id='".$idPersonne."' AND d.fkClient='". $session->ClientId."' LIMIT 1";
                                        $db = Zend_Db_Table_Abstract::getDefaultAdapter();
                            $result = $db->fetchAll($sql);
                            //Zend_debug::dump($sql);die();
                            $session->infoPersonneProtegee = $result[0];
                            $session->DossierId = $result[0]["DossierId"];
                            $identite = $result[0]["Identite"];
                            if($identite=="")
                            {
                              $identite = "Erreur";
                            }
                            $sql = "SELECT DATE_FORMAT(IFNULL(DATE_SUB(o.DateEcheance, INTERVAL IFNULL(o.DureePreavis, pr.Valeur) MONTH), '20990101'),'%Y%m%d') AS 'DatePreavis'
                                        , DATE_FORMAT(DATE_SUB(DATE_ADD(p.DateNaissance, INTERVAL 18 YEAR), INTERVAL IFNULL(o.DureePreavis, pr.Valeur) MONTH),'%Y%m%d') AS 'DateMajorite'
                                        , DATE_FORMAT(DATE_ADD(p.DateNaissance, INTERVAL 18 YEAR),'%d/%m/%Y') AS 'Majeur'
                                    FROM obmesureprotection_shortread o
                                    LEFT JOIN peprotegee_shortread p ON (p.fkClient = o.fkClient AND p.fkDossier = o.fkDossier)
                                    LEFT JOIN tr_preference pr ON pr.fkClient = 0 AND pr.Name = 'FinMesureMineur'
                                    LEFT JOIN mm_entite e ON e.Name = o.xType
                                    WHERE o.fkClient=". $session->ClientId." AND o.fkDossier=". $session->DossierId."
                                      AND ExtractValue(e.xml_Config, '/Protection') = 'Mineur'
                                    ORDER BY o.DateAudience DESC
                                    LIMIT 1";
                            $alertemineur = $db->fetchAll($sql);

                            // var_dump($alertemineur[0]);die;
                            
                            if(COUNT($alertemineur) == 1) {
                              $PreavisMesure = new DateTime($alertemineur[0]["DatePreavis"]);
                              $MajoriteMineur = new DateTime($alertemineur[0]["DateMajorite"]);
                              $currentDateTime = new DateTime();
                              
                              if ($PreavisMesure > $MajoriteMineur)
                                $smallerDate = $MajoriteMineur;
                              else
                                $smallerDate = $PreavisMesure;
                              if($currentDateTime >= $smallerDate)
                                $afficheAlerteMineur = '<br><font color="red"><b> Majeur le '.$alertemineur[0]["Majeur"].'</b></font>';
                              else
                                $afficheAlerteMineur = '';
                            }
                            else
                              $afficheAlerteMineur = '';
                            
                            // var_dump($smallerDate);die;
                            $this->view->afficheAlerteMineur = $afficheAlerteMineur;

                            ContextsManager::getInstance()->getCurrentContext()->set(1,$identite);
                            ContextsManager::getInstance()->getCurrentContext()->setId('DossierMP');
                            /*$ariane = array(
                                  array('url' => $this->view->baseUrl(), 'libelle' => 'Accueil'),
                                  array('url' => '', 'libelle' => $identite, 'supp'=>$this->view->baseUrl()."/protege/")
                                  //array('url' => '', 'libelle' => utf8_encode($result[0]["Identite"]))
                                );
                            $session->fil_ariane=$ariane;    
                            $this->view->ariane = $ariane;*/
                            
                            // TACHES
                            $requeteTaches = "SELECT  Id
                                              , xTacheType AS Tache
                                              , DEcheance AS Date
                                          --    , CONCAT('Ech. ',IFNULL(DATE_FORMAT(DEcheance, '%d/%m/%Y'),'ASAP'),' - ',LEFT(Libelle,20),'...') AS Libelle 
                                              , CONCAT(IFNULL(DATE_FORMAT(DEcheance, '%d/%m/%y'),'Au plus tôt'),' - ',Libelle) AS Libelle
                                              , Libelle AS LibelleComplet
                                              , Annotation
                                              , Importance
                                              , CONCAT('TRANS:act_BpTache_UpdateSuivi?SESSION_BpId=', Id) AS META_NAVIGATION
                                              , ( SELECT count(*) FROM bp_tache
                                                  WHERE xType = 'BpTache' 
                                                    AND xStatut NOT IN ('Annulee','Validee')
                                                    AND fkClient = $session->ClientId
                                                    AND fkDossier = $session->DossierId ) AS Nombre
                                      FROM bp_tache
                                      WHERE xType='BpTache' 
                                        AND xStatut NOT IN ('Annulee','Validee')
                                        AND fkClient=".$session->ClientId." 
                                        AND fkDossier=".$session->DossierId." 
                                      ORDER BY DEcheance ASC
                                      LIMIT 5;";
                            // Zend_debug::dump($requeteTaches);die();
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteTaches);
                            
                            $taches = $db->fetchAll($requeteTaches);
                            // $session->tache = $taches;
                            $this->view->taches = $taches;

                            // Mails non lus
                            $unreadMailsRequest = "SELECT m.id AS Id
                                , m.subject AS Objet
                                , m.from AS Emetteur
                                , IFNULL(DATE_FORMAT(m.DCreation, '%d/%m/%y'), '-') AS 'Date'
                                , IF(ISNULL(m.subject),'-', CONCAT(LEFT(m.subject, 20),IF(Length(m.subject) > 20, '...', ''))) AS Titre
                                , CONCAT('DOWN:act_MsgMailIn_CompleteReadMAIL_MP?SESSION_MailId=', m.id) AS Lien
                                , ( SELECT count(*) FROM msg_mail 
                                  WHERE fkClient = $session->ClientId
                                  AND fkDossier = $session->DossierId
                                  AND topRead = 0
                                  AND xType = 'MsgMailIn'
                                  AND TopSuppr = 0) AS Nombre
                              FROM msg_mail m
                              WHERE m.fkClient = $session->ClientId
                                AND m.fkDossier = $session->DossierId
                                AND m.topRead = 0
                                AND m.xType = 'MsgMailIn'
                                AND m.TopSuppr = 0
                              ORDER BY m.DCreation ASC
                              LIMIT 5;";

                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$unreadMailsRequest);
                            
                            $unreadMails = $db->fetchAll($unreadMailsRequest);
                            $this->view->unreadMails = $unreadMails;

                            /* CHECK LIST commenté car non utilisé
                            $requeteCheck = "SELECT xGroupeExigence, Libelle, Libelle_Infobulle  , Groupe , Ordre, Symbole  , Symbole_Infobulle , Action  
                                    FROM assqua_synthese_restit
                                      WHERE fkClient = ".$session->ClientId." AND fkDossier = ".$session->DossierId."
                                    ORDER BY Groupe, Ordre;  ";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteCheck);
                            $resultatCheck = $db->fetchAll($requeteCheck);
                            $this->view->resultatCheck = $resultatCheck;
                            */
                            // ALERTES
                            $requeteAlertes = "SELECT 
                                          t.xNature_LibelleLong AS 'Nature'
                                        , t.info AS 'Info'
                                        , DATE_FORMAT(t.DCreation, '%d/%m/%y') AS 'Date'
                                        , t.Lien AS META_NAVIGATION
                                        , CONCAT('TRANS:act_BpAlerte_Delete?POST_id2delete=', t.Id) AS META_NAVIGATION_DELETE
                                        FROM bpalerte t
                                        WHERE t.fkclient= ".$session->ClientId." AND t.fkdossier= ".$session->DossierId." AND xStatut != 'Traitee'
                                        GROUP BY t.xNature,t.fkobligation
                                        ORDER BY t.DCreation; ";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteAlertes);
                            $alertes = $db->fetchAll($requeteAlertes);
                            $this->view->alertes = $alertes;
                            
                            // CORRESPONDANTS FAVORIS
                            $requeteCorrespondants = "SELECT DISTINCT p.ID AS donneeListe
                                          , CONCAT(IF((ISNULL(p.LibelleCourt) || p.LibelleCourt = 'Fournisseur'),'',p.LibelleCourt),'|',IFNULL(p.Nature_LibelleCourt,'')) AS 'Catégorie'
                                          , CONCAT(
                                          p.Denomination_NP,'\n',
                                          IF(NOT ISNULL(emailpro.Valeur),HtmlMailTo(emailpro.Valeur),IFNULL(HtmlMailTo(emailperso.Valeur),''))
                                          ) AS 'Dénomination'
                                          , p.Adresse AS InfoBulle
                                          , CONCAT(
                                          IFNULL(CONCAT(IF(NOT ISNULL(fixepro.Valeur),fixepro.Valeur,IF(NOT ISNULL(fixedom.Valeur),fixedom.Valeur,ad.tel_fixe)), ' (fixe)'),''),
                                          IFNULL(CONCAT(' - ',IF(NOT ISNULL(mobpro.Valeur),mobpro.Valeur,mobperso.Valeur), ' (mob)'),''),
                                          IFNULL(CONCAT(' - ', fax.Valeur, ' (fax)'),'')
                                          )  AS 'Téléphone'
                                        , IF(NOT ISNULL(emailpro.Valeur),HtmlMailTo(emailpro.Valeur),IFNULL(HtmlMailTo(emailperso.Valeur),'')) AS Mail
                                        , CONCAT(
                                            CASE p.xType
                                            WHEN 'PeFournisseur' THEN p.Nature_LibelleCourt
                                            WHEN 'PeProche' THEN nm.LibelleCourt  
                                            ELSE p.LibelleCourt
                                            END
                                            , ' - '
                                            , p.Denomination_NP
                                            ) AS Libelle
                                        , 'LibelleComplet' AS LibelleComplet
                                        , CONCAT('TRANS:act_',p.xType,'_CompleteRead?SESSION_PersonneId=', p.Id, '#et#SESSION_AdresseId=', IFNULL(p.fkAdrParDefaut,0)) AS 'META_NAVIGATION'
                                      FROM (pe_relationsociale rs
                                        LEFT JOIN pegenerique p
                                        ON (p.ID = rs.fkPE1
                                          AND (p.fkClient = rs.fkClient OR p.fkClient = 0)
                                          AND (p.fkDossier = rs.fkDossier OR p.fkDossier = 0)))
                                        LEFT JOIN nmlienprochetype nm ON (nm.Name=rs.xNature)
                                        LEFT JOIN pe_coordonnee fixepro
                                        ON (fixepro.fkPers=p.ID AND fixepro.xNature='FixePro')
                                        LEFT JOIN pe_coordonnee fixedom
                                        ON (fixedom.fkPers=p.ID AND fixedom.xNature='FixeDom')
                                        LEFT JOIN pe_coordonnee mobpro
                                        ON (mobpro.fkPers=p.ID AND mobpro.xNature='MobPro')
                                        LEFT JOIN pe_coordonnee mobperso
                                        ON (mobperso.fkPers=p.ID AND mobperso.xNature='MobPerso')
                                        LEFT JOIN pe_coordonnee fax
                                        ON (fax.fkPers=p.ID AND fax.xNature='Fax')
                                        LEFT JOIN pe_coordonnee emailpro
                                        ON (emailpro.fkPers=p.ID AND emailpro.xNature='EmailPro')
                                        LEFT JOIN pe_coordonnee emailperso
                                        ON (emailperso.fkPers=p.ID AND emailperso.xNature='EmailPerso')
                                        LEFT JOIN adadresse ad
                                        ON (ad.fkPers=p.ID)
                                      WHERE (rs.fkClient = ".$session->ClientId." OR rs.fkClient = 0) AND rs.fkPE2 = ".$session->PersonneProtegeeId." AND rs.Favori=1
                                      GROUP BY p.ID
                                      ORDER BY rs.FavoriPoids;";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteCorrespondants);
                            $correspondant = $db->fetchAll($requeteCorrespondants);
                            $this->view->correspondant = $correspondant;
                            
                            // CONTRATS FAVORIS
                            $requeteContrats = "SELECT CONCAT(IF(ob.xType='ObGenerique' ,'', ob.Type_LibelleCourt)
                              , IFNULL(ob.Nature_LibelleCourt,'')
                              , ' - ', IFNULL(UPPER(ob.resume),'')) AS 'Libelle'
                              , CONCAT('Réf. : ',IFNULL(ob.Reference,'-'), ' / Correspondant : ', IFNULL(pe.Denomination_NP,'-')) AS 'InfoBulle'
                              , CONCAT('TRANS:act_',ob.xType,'_CompleteRead?POST_donneeListe=', ob.Id,'&SESSION_ObligationId=', ob.Id, '&SESSION_PersonneId=', pe.Id, '&SESSION_AdresseId=', IFNULL(pe.fkAdrParDefaut,0)) AS 'META_NAVIGATION'
                              FROM obgenerique ob
                              LEFT JOIN pegenerique pe ON (pe.Id=ob.fkTiersRelation)
                              WHERE ob.fkClient= ".$session->ClientId." AND ob.fkDossier= ".$session->DossierId." AND ob.Favori=1
                              AND ob.xType NOT IN ('ObDetteCreance','ObUnionCivile','ObSuccession','ObActeGestionPat','ObCompteBancaire') 
                              -- AND NOT EstFilleDe(ob.xType,'ObMesureProtection') 
                              AND ob.xType NOT IN ( SELECT fille_name
                              FROM mm_entite_estfillede
                              WHERE Mere_Name = 'ObMesureProtection' 
                              AND EstFilleDe = 1
                                      )  
                              ORDER BY ob.FavoriPoids;";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteContrats);
                            $contrat = $db->fetchAll($requeteContrats);
                            $this->view->contrat = $contrat;
                            
                            // NOTES FAVORITES
                            $requeteNotes = "SELECT IFNULL(CONCAT(IF(t.xType='BpNoteSante','SANTE - ',IF(t.xType='BpNoteProjet','PROJET VIE - ','')),UPPER(t.Libelle)),'') AS 'Libelle'
                              , IFNULL(IF(CHAR_LENGTH(t.Annotation)>200, CONCAT(LEFT(t.Annotation,197),'...'), t.Annotation),'') AS 'Detail'
                              , IFNULL(t.Annotation,'') AS 'InfoBulle'
                              , CONCAT('TRANS:act_', t.xType, '_Update?POST_id2update=', Id) AS 'META_NAVIGATION'
                              FROM bptache_completeread t
                              LEFT JOIN peusers j ON (j.jos_users_id=t.fkuser)
                              WHERE t.xType IN ('BpNote','BpNoteSante','BpNoteProjet') AND t.fkclient= ".$session->ClientId." AND t.fkdossier= ".$session->DossierId." AND t.Favori=1
                              ORDER BY t.xType DESC, t.FavoriPoids, t.Libelle;";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteNotes);
                            $note = $db->fetchAll($requeteNotes);
                            $this->view->note = $note;

                            // EVENEMENTS FAVORIS
                            $requeteEvenements = "SELECT IFNULL(CONCAT(IFNULL(DATE_FORMAT(t.DEcheance, '%d/%m/%y'),'NR'), ' - ', IF(t.xType='BpEvenementSante','SANTE - ',IF(t.xType='BpEvenementProjet','PROJET VIE - ','')),UPPER(t.Libelle)),'') AS 'Libelle'
                              , IFNULL(IF(CHAR_LENGTH(t.Annotation)>200, CONCAT(LEFT(t.Annotation,197),'...'), t.Annotation),'') AS 'Detail'
                              , IFNULL(t.Annotation,'') AS 'InfoBulle'
                              , CONCAT('TRANS:act_', t.xType, '_Update?POST_id2update=', Id) AS 'META_NAVIGATION'
                              FROM bptache_completeread t
                              LEFT JOIN peusers j ON (j.jos_users_id=t.fkuser)
                              WHERE t.xType IN ('BpEvenement','BpEvenementSante','BpEvenementProjet') AND t.fkclient= ".$session->ClientId." AND t.fkdossier= ".$session->DossierId." AND t.Favori=1
                              ORDER BY t.DEcheance DESC, t.xType DESC;";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteNotes);
                            $evenement = $db->fetchAll($requeteEvenements);
                            $this->view->evenement = $evenement;
                            // ASSURANCE MALADIE
                            $requeteSecu = "SELECT CONCAT(IFNULL(CONCAT(' - ', Guichet),''),IFNULL(CONCAT(' - ', Reference),'')) AS Reference
                            , CONCAT('TRANS:act_',ob.xType,'_CompleteRead?POST_donneeListe=', ob.Id,'&SESSION_ObligationId=', ob.Id, '&SESSION_PersonneId=', pe.Id, '&SESSION_AdresseId=', IFNULL(pe.fkAdrParDefaut,0)) AS 'META_NAVIGATION'
                            FROM obgenerique ob
                            LEFT JOIN pegenerique pe ON (pe.Id=ob.fkTiersRelation)
                            WHERE ob.fkclient= ".$session->ClientId." AND ob.fkdossier= ".$session->DossierId." AND ob.xType='ObGenerique' AND ob.xNature='ObSecuriteSociale' AND (ISNULL(ob.DateFin) OR ob.DateFin > NOW())
                            ORDER BY ob.DCreation DESC";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteSecu);
                            $assmaladie = $db->fetchAll($requeteSecu);
                            $this->view->assmaladie = $assmaladie;
                            
                            // COMPLEMENTAIRE SANTE
                            $requeteComplSante = "SELECT CONCAT(IFNULL(CONCAT(' - ', Guichet),''),IFNULL(CONCAT(' - ', Reference),'')) AS Reference
                            , CONCAT('TRANS:act_',ob.xType,'_CompleteRead?POST_donneeListe=', ob.Id,'&SESSION_ObligationId=', ob.Id, '&SESSION_PersonneId=', pe.Id, '&SESSION_AdresseId=', IFNULL(pe.fkAdrParDefaut,0)) AS 'META_NAVIGATION'
                            FROM obgenerique ob
                            LEFT JOIN pegenerique pe ON (pe.Id=ob.fkTiersRelation)
                            WHERE ob.fkclient= ".$session->ClientId." AND ob.fkdossier= ".$session->DossierId." AND ob.xType='ObGenerique' AND ob.xNature='ObComplSante' AND (ISNULL(ob.DateFin) OR ob.DateFin > NOW())
                            ORDER BY ob.DCreation DESC";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteComplSante);
                            $complsante = $db->fetchAll($requeteComplSante);
                            $this->view->complsante = $complsante;
                            
                            // MEDECIN TRAITANT
                            $requeteMedecin = "SELECT CONCAT(IFNULL(CONCAT(' - ', Guichet),''),IFNULL(CONCAT(' - ', Reference),'')) AS Reference
                            , CONCAT('TRANS:act_',ob.xType,'_CompleteRead?POST_donneeListe=', ob.Id,'&SESSION_ObligationId=', ob.Id, '&SESSION_PersonneId=', pe.Id, '&SESSION_AdresseId=', IFNULL(pe.fkAdrParDefaut,0)) AS 'META_NAVIGATION'
                            FROM obgenerique ob
                            LEFT JOIN pegenerique pe ON (pe.Id=ob.fkTiersRelation)
                            WHERE ob.fkclient= ".$session->ClientId." AND ob.fkdossier= ".$session->DossierId." AND ob.xType='ObGenerique' AND ob.xNature='ObMedecinTraitant' AND (ISNULL(ob.DateFin) OR ob.DateFin > NOW())
                            ORDER BY ob.DCreation DESC";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteMedecin);
                            $medecin = $db->fetchAll($requeteMedecin);
                            $this->view->medecin = $medecin;
                                
                            // NUMERO FISCAL
                            $requeteNumFiscal = "SELECT IF(COUNT(nf.Id) > 0, IF(IFNULL(nf.Reference,'') = '','Aucun', nf.Reference), 'Aucun') AS Reference
                            , CONCAT('TRANS:act_',nf.xType,'_CompleteRead?POST_donneeListe=', nf.Id,'&SESSION_ObligationId=', nf.Id, '&SESSION_PersonneId=', pe.Id, '&SESSION_AdresseId=', IFNULL(pe.fkAdrParDefaut,0)) AS 'META_NAVIGATION'
                            FROM ob_obligation nf
                            LEFT JOIN pegenerique pe ON (pe.Id=nf.fkTiersRelation)
                            WHERE nf.fkclient= ".$session->ClientId." AND nf.fkdossier= ".$session->DossierId." AND nf.xType='ObGenerique' AND nf.xNature='ObImpIR' AND (ISNULL(nf.DateFin) OR nf.DateFin > NOW())
                            ORDER BY nf.Id DESC LIMIT 1";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteNumFiscal);
                            $NumFiscal = $db->fetchAll($requeteNumFiscal);
                            $this->view->NumFiscal = $NumFiscal;
                            
                            // DOCUMENTS NON TRAITES
                            $requeteDocToDo = "SELECT CONCAT('En charge : ', IF(bp.fkUserEnCharge=0, '-', j.trigramme)) AS 'InfoBulle'
                            , CONCAT(DATE_FORMAT(d.DateReelle, '%d%/%m%/%y'), ' - ', d.Intitule) AS 'Libelle'
                            , CONCAT('TRANS:DossierMP?SESSION_ProcessName=/act_BpTacheDoc_List?SESSION_FiltreName=NonTraite/act_', IF(LEFT(d.xType,4)='DcRp','DcRapport',d.xType), '_CompleteRead?SESSION_ProcessName=&POST_donneeListeDoc=',d.Id, '&SESSION_DocumentId=', d.Id, '&SESSION_BpId=', IFNULL(bp.Id,'NULL')) AS 'META_NAVIGATION'
                            , CONCAT('NONE:act_DownloadFile?SESSION_id2download=',d.Id) AS 'META_NAVIGATION_DOWNLOAD'
                            , ( SELECT count(*) FROM bp_tache t
                                JOIN tr_document d ON d.fkClient = t.fkClient AND d.Id = t.fkDocument AND d.TopSuppr = 0
                                WHERE t.fkClient = $session->ClientId 
                                  AND t.fkDossier = $session->DossierId 
                                  AND t.xStatut = 'NonTraite'
                                  AND (t.xType='BpTacheDoc' OR (t.xType IN ('BpTacheDocWkf', 'BpTacheDocFacWkf')
                                                            AND t.fkUserEnCharge = $session->UserId)) ) AS Nombre
                            FROM bp_tache bp
                            JOIN tr_document d ON (d.fkClient=bp.fkClient AND d.Id=bp.fkDocument AND d.TopSuppr=0)
                            LEFT JOIN peusers j ON (j.jos_users_id=bp.fkuserencharge)
                            WHERE bp.fkClient= ".$session->ClientId." AND bp.fkDossier = ".$session->DossierId." AND bp.xStatut='NonTraite'
                            AND (bp.xType='BpTacheDoc' OR (bp.xType IN ('BpTacheDocWkf', 'BpTacheDocFacWkf') AND bp.fkUserEnCharge=".$session->UserId."))
                            ORDER BY d.DateReelle DESC, d.Id DESC
                            LIMIT 5";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteDocToDo);
                            $doctodo = $db->fetchAll($requeteDocToDo);
                            $this->view->doctodo = $doctodo;
                            
                            // DOCUMENTS FAVORIS
                            $requeteDoc = "SELECT DATE_FORMAT(d.DateReelle, '%d%/%m%/%Y') AS 'InfoBulle'
                            , d.Intitule AS 'Libelle'
                            , CONCAT('TRANS:act_', IF(LEFT(d.xType,4)='DcRp','DcRapport',d.xType), '_CompleteRead?POST_donneeListeDoc=',d.Id, '&SESSION_DocumentId=', d.Id, '&SESSION_BpId=', IFNULL(ta.Id,'NULL')) AS 'META_NAVIGATION'
                            , CONCAT('NONE:act_DownloadFile?SESSION_id2download=',d.Id) AS 'META_NAVIGATION_DOWNLOAD'
                            FROM dcgenerique d
                            LEFT JOIN bp_tache ta ON (ta.fkClient=d.fkClient AND ta.xType='BpTacheDoc' AND ta.fkDocument=d.Id)
                            LEFT JOIN nmdocnature nat ON (nat.Name=d.xNature)
                            WHERE d.fkClient= ".$session->ClientId." AND d.fkDossier= ".$session->DossierId." AND d.Favori=1
                            ORDER BY d.FavoriPoids, IFNULL(d.DateReelle, d.DCreation) DESC, nat.LibelleCourt
                            LIMIT 20;";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteDoc);
                            $doc = $db->fetchAll($requeteDoc);
                            $this->view->doc = $doc;
                            
                            $requeteNbDoc = "SELECT COUNT(Id) AS nbdoc
                            FROM dcgenerique d
                            WHERE d.fkClient= ".$session->ClientId." AND d.fkDossier= ".$session->DossierId." AND d.Favori=1;";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteNbDoc);
                            $nbdoc = $db->fetchAll($requeteNbDoc);
                            $this->view->nbdoc = $nbdoc;

                            // DERNIERS COURRIERS
                            $requeteCourrier = "SELECT CONCAT('INTITULE : ', IFNULL(d.Intitule,''), '\n', 'OBJET : ', IFNULL(HtmlToText_v2(REPLACE(cour_Objet,'Objet :','')),'-'),'\n', 'DESTINATAIRE : ', IFNULL(d.c_destinataire,''), '\n','DATE : ', IFNULL(DATE_FORMAT(d.c_date, '%d%/%m%/%y'),'')) AS 'InfoBulle'
                            , IF(HtmlToText_v2(cour_Objet)='' OR ISNULL(cour_Objet),d.Intitule,TRIM(REPLACE(REPLACE(cour_Objet,'Objet :',''),'<br />',' '))) AS 'Libelle'
                            , CONCAT('TRANS:act_DcCourrierEmis_CompleteRead?SESSION_DocumentId=',d.Id) AS 'META_NAVIGATION'
                            , CONCAT('NONE:act_DownloadFile?SESSION_id2download=',d.Id) AS 'META_NAVIGATION_DOWNLOAD'
                            FROM dccourrieremis_completeread d
                            WHERE d.fkClient= ".$session->ClientId." AND d.fkDossier= ".$session->DossierId." AND d.TopSuppr = 0
                            ORDER BY d.DCreation DESC LIMIT 3;";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteCourrier);
                            $courrier = $db->fetchAll($requeteCourrier);
                            $this->view->courrier = $courrier;
                            
                            // COMPTES DE GESTION
                            $requeteCRG = "(SELECT CONCAT('Comptes du ',DATE_FORMAT(d.Rapport_param03, '%d%/%m%/%y'),' au ',DATE_FORMAT(d.Rapport_param04, '%d%/%m%/%y')) AS 'Libelle'
                              , CONCAT('TRANS:act_',d.xType,'_CompleteRead?SESSION_DocumentId=',d.Id) AS 'META_NAVIGATION'
                              , CONCAT('NONE:act_DownloadFile?SESSION_id2download=',d.Id) AS 'META_NAVIGATION_DOWNLOAD'
                              FROM dcrapport d
                              WHERE d.fkclient= ".$session->ClientId." AND d.fkDossier= ".$session->DossierId." AND TopSuppr = 0 AND d.xNature='DcRpCRGAnnuel'
                              ORDER BY d.DCreation DESC LIMIT 3)";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteCRG);
                            $crg = $db->fetchAll($requeteCRG);
                            $this->view->crg = $crg;
                            
                            // INVENTAIRES
                            $requeteIP = "(SELECT CONCAT('Inventaire au ',DATE_FORMAT(d.Rapport_param03, '%d%/%m%/%y')) AS 'Libelle'
                              , CONCAT('TRANS:act_',d.xType,'_CompleteRead?SESSION_DocumentId=',d.Id) AS 'META_NAVIGATION'
                              , CONCAT('NONE:act_DownloadFile?SESSION_id2download=',d.Id) AS 'META_NAVIGATION_DOWNLOAD'
                              FROM dcrapport d
                              WHERE d.fkclient= ".$session->ClientId." AND d.fkDossier= ".$session->DossierId." AND TopSuppr = 0 AND d.xNature='DcRpIP'
                              ORDER BY d.DCreation DESC LIMIT 3)
                              ";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteIP);
                            $ip = $db->fetchAll($requeteIP);
                            $this->view->ip = $ip;
                            
                            // SITUATION FINANCIERE
                                        $requeteSituation = "SELECT CONCAT( '- ', FormaterMontant(d.cSynt_BuScMontant6)
                                                                , ' € / + ', FormaterMontant(d.cSynt_BuScMontant7)) AS `Budget_montant`
                                                                , 'Budget prévisionnel' AS `Budget_infobulle`
                                                                , IFNULL( CONCAT( 'TRANS:DossierMP?SESSION_ProcessName=/act_BuScenario_CompleteRead?SESSION_BudgetId=', d.cSynt_BuScId)
                                                                          , 'TRANS:DossierMP?SESSION_ProcessName=/act_BuPrevisionnel_AnneeList') AS `Budget_action`
                                                                , IFNULL( FormaterMontant(d.cSynt_PatMontant), 'NC') AS `Patrimoine_montant`
                                                                , 'Valeur totale évaluée du patrimoine (hors placements financiers)' AS `Patrimoine_infobulle`
                                                                , 'TRANS:DossierMP?SESSION_ProcessName=/act_BiGenerique_List' AS `Patrimoine_action`
                                                                , IFNULL(FormaterMontant(d.cSynt_ResMontant), 'NC') AS `Ressources_montant`
                                                                , CONCAT('Ressources ', IFNULL(d.cSynt_ResAnnee, ''), ' (assiette annuelle)') AS `Ressources_infobulle`
                                                                , 'TRANS:DossierMP?SESSION_ProcessName=/act_AssCon_Contribution' AS `Ressources_action`
                                                                , IFNULL(FormaterMontant(d.cSynt_ContribMontant), 'NC')  AS `Contribution_montant`
                                                                , 'Participation du majeur protégé au financement de sa mesure (montant mensuel)' AS `Contribution_infobulle`
                                                                , 'TRANS:DossierMP?SESSION_ProcessName=/act_AssCon_Contribution' AS `Contribution_action`
                                                                , d.DerniereMajCpta AS DerniereMajCpta
                                                            FROM do_dossier d
                                                            WHERE d.fkClient = ".$session->ClientId." AND d.Id = ".$session->DossierId.";";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteSituation);
                            $resultatSituation = $db->fetchAll($requeteSituation);
                            
                            $this->view->resultatSituation = $resultatSituation;
                            
                            // IMPRESSION SYNTHESE
                            
                            $requeteURLPrint="SELECT CONCAT(Valeur,`DcRpGenerique_JasperURL_Synthese`(".$session->ClientId.",
                                                                      ".$session->DossierId."
                                                , NULL, 
                                                                      789654112-(ABS(((".$session->ClientId."+".$session->DossierId.")*SQRT(".$session->ClientId.") DIV IF((".$session->DossierId."%".$session->ClientId.")=0,1,(".$session->DossierId."%".$session->ClientId."))))),
                                                                      'RpMoPeSynthese',
                                                                      'RpMoPeSynthese')) AS url
                            FROM tr_constante WHERE fkClient=0 AND Name='JasperReportPath' ;";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteURLPrint);
                            $resultatURLPrint = $db->fetchAll($requeteURLPrint);
                            $this->view->resultatURLPrint = $resultatURLPrint;
                            
                            // IMPRESSION SYNTHESE COMPTA
                            $requeteURLPrintCpta="SELECT CONCAT(Valeur,`DcRpGenerique_JasperURL_Synthese`(".$session->ClientId.",
                                                                      ".$session->DossierId."
                                                , NULL, 
                                                                      789654112-(ABS(((".$session->ClientId."+".$session->DossierId.")*SQRT(".$session->ClientId.") DIV IF((".$session->DossierId."%".$session->ClientId.")=0,1,(".$session->DossierId."%".$session->ClientId."))))),
                                                                      'RpMoRessDepMens12Der',
                                                                      'RpMoRessDepMens12Der')) AS url
                            FROM tr_constante WHERE fkClient=0 AND Name='JasperReportPath' ;";
                            $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteURLPrintCpta);
                            $resultatURLPrintCpta = $db->fetchAll($requeteURLPrintCpta);
                            $this->view->resultatURLPrintCpta = $resultatURLPrintCpta;
                            
                            // Soldes comptes bancaires
                            $requeteNbCpte="SELECT c.Id FROM obcomptebancaire_completeread c WHERE c.fkClient=".$session->ClientId." AND c.fkDossier =".$session->DossierId." AND c.Favori=1";
                            $nbcompte = $db->prepare($requeteNbCpte);
                            $nbcompte ->execute();
                            
                            $requeteSolde =  "SELECT c.Intitule AS nom
                        , IF(s.SoldeBancaire<0, CONCAT('<FONT color=\"red\">',FormaterMontant(s.SoldeBancaire),' €</FONT>'),CONCAT(FormaterMontant(s.SoldeBancaire),' €')) AS solde
                        , CONCAT('TRANS:DossierMP?SESSION_ProcessName=/act_GesBanque_List/', IF(c.xNature='ComptaPublique','act_GesBanqueCpPub_CompleteRead','act_GesBanque_CompleteRead'), '?SESSION_CompteBancaireCle=', c.CleComptable, '&SESSION_CompteBancaireId=', c.Id) AS action
                        , CONCAT('Solde bancaire au ',IFNULL(DATE_FORMAT(s.DateBancaire,'%d/%m/%Y'),'?'),' : ',FormaterMontant(s.SoldeBancaire),' € --- Solde comptable au ',IFNULL(DATE_FORMAT(s.DateComptable,'%d/%m/%Y'),'?'),' : ',FormaterMontant(s.SoldeComptable),' € --- ',IFNULL(c.RIB,''),' --- ',IFNULL(c.Agence,'')) AS info
                        from obcomptebancaire_completeread c
                        LEFT JOIN cpta_solde s ON (s.fkclient=c.fkclient and s.fkDossier=c.fkdossier and s.CleComptable=c.CleComptable)
                        WHERE c.fkClient=".$session->ClientId." AND c.fkDossier = ".$session->DossierId."
                          AND (c.DateFin IS NULL OR s.SoldeComptable !=0 OR c.Favori=1)
                        ORDER BY c.Favori DESC, c.FavoriPoids, c.Intitule ";
    if(($nbcompte->rowCount())<=3) {
      $requeteSolde = $requeteSolde. "LIMIT 3";
      }
    else {
      $requeteSolde = $requeteSolde."LIMIT ".($nbcompte->rowCount());
      }
    
    //SELECT LibelleCourt, SoldeActuel, Solde_action, 'test<br>test' FROM cpta_asstreso_config
    //          WHERE fkClient=".$session->ClientId." AND fkDossier = ".$session->DossierId;
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteSolde);
    $compte = $db->fetchAll($requeteSolde);
    $this->view->compte = $compte;
    
    // GRAPHIQUE
    if(strtoupper($session->Profil)=='PRO' || strtoupper($session->Profil)=='PAR')
    {  
      // GBA 2011-10-12 : On masque le bloc des soldes previsionnels et du graphique donc on n execute plus les requetes associées. On force donc action_creation à 0 (anciennement à 1)
      $action_creation = 0;
    
      $chemin_graphique = root_doc_client.$session->ClientId.DIRECTORY_SEPARATOR."graphique".DIRECTORY_SEPARATOR.$session->DossierId.".png";
      if(file_exists($chemin_graphique))
      {
        $stats = stat($chemin_graphique);
        $date_modif_timestamp = $stats['mtime'];
      
        $dateDerniereAction = "SELECT DerniereMajCpta FROM do_dossier WHERE fkClient=".$session->ClientId." AND Id = ".$session->DossierId;
        $logger->debug('ProtegeController : la requête suivante va être jouée : '.$dateDerniereAction);
        $resultatDate = $db->fetchAll($dateDerniereAction);
        
        if($resultatDate)
        {
          $dernierDate = $resultatDate[0]['DerniereMajCpta'];
        }
        if(!empty($dernierDate))
        {
          list($date, $heure) = explode(' ', $dernierDate);
          list($imageAnnee, $imageMois, $imageJour) = explode('-', $date);
          list($imageHeure, $imageMinute, $imageSeconde) = explode(':', $heure);
          
          $imageTimestamp = mktime($imageHeure, $imageMinute, $imageSeconde, $imageMois, $imageJour, $imageAnnee); //1233187200
          if($imageTimestamp < $date_modif_timestamp)
          {
            // LES DONNEES N'ONT PAS ETE MISES A JOUR
            // PAS DE RAPPEL A LA FONCTION
            $action_creation = 0;
            $graphique = $this->view->baseUrl().DIRECTORY_SEPARATOR."fichier_client".DIRECTORY_SEPARATOR.$session->ClientId.DIRECTORY_SEPARATOR."graphique".DIRECTORY_SEPARATOR.$session->DossierId.".png";
          }
        }
      }
      
      if($action_creation == 1)
      {
        // Récupération du nom des comptes : 
        $requeteNomCompte = "SELECT ValeurPreference(".$session->UserId.",".$session->ClientId.",".$session->DossierId.",'AssTreso_Cpt1Id') AS Compte1,
                      ValeurPreference(".$session->UserId.",".$session->ClientId.",".$session->DossierId.",'AssTreso_Cpt2Id') AS Compte2,
                      ValeurPreference(".$session->UserId.",".$session->ClientId.",".$session->DossierId.",'AssTreso_Cpt3Id') AS Compte3;";
        $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteNomCompte);
        
        $resultatNomCompte = $db->fetchAll($requeteNomCompte);
        //die($requeteNomCompte);
        if($resultatNomCompte)
        {
          foreach($resultatNomCompte AS $compte)
          {
            $cle1 = $compte['Compte1'];
            $cle2 = $compte['Compte2'];
            $cle3 = $compte['Compte3'];
          }
        }
  
        $requeteLibelle =  "SELECT xCleComptable, LibelleCourt, AxeY FROM cpta_asstreso_config
                  WHERE fkClient=".$session->ClientId." AND fkDossier = ".$session->DossierId;
        $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteLibelle);
        
        $resultatLibelle = $db->fetchAll($requeteLibelle);
        
        if($resultatLibelle)
        {
          foreach($resultatLibelle AS $libelle)
          {
            if($cle1 == $libelle['xCleComptable'])
            {
              $nomCompte1 = $libelle['LibelleCourt'];
              $asso_y1 = $libelle['AxeY'];
            }
            if($cle2 == $libelle['xCleComptable'])
            {
              $nomCompte2 = $libelle['LibelleCourt'];
              $asso_y2 = $libelle['AxeY'];
            }
            if($cle3 == $libelle['xCleComptable'])
            {
              $nomCompte3 = $libelle['LibelleCourt'];
              $asso_y3 = $libelle['AxeY'];
            }
          }
        }
        $requeteDonnees = "SELECT ec.xCleComptable AS xCleComptable
                                , c.c_Date AS c_Date
                                , (sum(ec.MontantCredit - ec.MontantDebit) * (-1)) AS Solde
              FROM (tr_calendrier c 
                    left join (tr_preference p 
                              join cpta_ecriturecomptable ec 
                              on (    (ec.fkClient = p.fkClient)
                                  and (ec.fkDossier = p.fkDossier)
                                  and (ec.xCleComptable = p.Valeur)
                                  )
                              )
                    on (ec.DateComptable <= c.c_Date)
                    )
              WHERE p.fkClient = ".$session->ClientId." 
                AND p.fkDossier = ".$session->DossierId."
                AND p.fkUser = 0
                AND p.Name regexp 'AssTreso_Cpt.Id'
                AND ec.xType = 'EcComptable'
                AND (c.c_Date BETWEEN (now() - interval 1 day) AND (now() + interval 45 day))
              GROUP BY ec.fkClient, ec.fkDossier, ec.xType, ec.xCleComptable, c.c_Date
              ORDER BY c.c_Date;";
                        
        $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteDonnees);  
        $resultatDonnees= $db->fetchAll($requeteDonnees);
        //Zend_debug::dump($resultatDonnees);die();
        if($resultatDonnees)
        {
          $datay1=array();
          $datay2=array();
          $datay3=array();
          $datax=array();
          $dateAncien = "";
          $valMax = 0;
          $valMin = 0;
          
          foreach($resultatDonnees AS $donnees)
          {
            if($donnees['Solde'] > $valMax)
            {
              $valMax = $donnees['Solde'];
            }
            elseif($donnees['Solde'] < $valMin)
            {
              $valMin = $donnees['Solde'];
            }
            if($dateAncien != $donnees['c_Date'])
            {
              $dateExplode = explode("-",$donnees['c_Date']);
              $date = $dateExplode[2]."/".$dateExplode[1];
              $datax[] = $date;
              $dateAncien = $donnees['c_Date'];
            }
            if($donnees['xCleComptable'] == $cle1)
            {
              $datay1[] = $donnees['Solde'];
            }
            elseif($donnees['xCleComptable'] == $cle2)
            {
              $datay2[] = $donnees['Solde'];
            
            }
            elseif($donnees['xCleComptable'] == $cle3)
            {
              //Zend_debug::dump("je passe");
              $datay3[] = $donnees['Solde'];
            }
            //$nomCompte1 = $compte['Compte1'];
            //$nomCompte2 = $compte['Compte2'];
            //$nomCompte3 = $compte['Compte3'];
          }
          /*Zend_debug::dump($valMax1,' 1 : ');
          Zend_debug::dump($valMax,' 2 : ');
          Zend_debug::dump($valMin,' 3 : ');die();*/
          
        }
        
        // Données 
        /*$datay1=array(-20,110,50,60);
        $datay2=array(35,90,190,190);
        $datay3=array(20,60,70,140);
        $datax=array("Jan","Feb","Mar","Avr","Mai","Jun");
        */
    
        // Création du graphe
        $graph = new Graph(260, 270,"auto"); //260//198   
        $valeurMaxX = count($datax)-1;
        
        $graph->SetScale( "textlin",$valMin,$valMax);
  
        // Enlève la bordure extérieure
        $graph->SetFrameBevel(0,false,'white') ;
        // Met un fond blanc
        $graph->SetBackgroundGradient('white','white',2,BGRAD_FRAME);
        $graph->img->SetMargin(12,5,5,80);
        //$graph->img->SetAntiAliasing(); 
        // Position de la légende
        //$graph->legend->Pos(0.01,0.85);
        $graph->legend->SetColor('black','white');
        $graph->legend->SetFillColor('white');
        $graph->legend->SetShadow(false); 
        $graph->legend->Pos(0.45,0.90,"bottom","center");
        $graph->legend->SetLayout(LEGEND_VER);
        $graph->legend->SetFont(FF_ARIAL,FS_NORMAL,8); 
        //$graph->legend->SetLineWeight(5); 
        //$graph->legend->SetFrameBevel(0,false,'white') ;
        // Couleur de la légende
        //$graph->legend->SetShadow('darkgray@0.5');
    
    
        //$valeur = $graph->GetLinesXMinMax();
        //Zend_debug::dump($valeur);die();
        // Liste des libellés en abscisse
        //Zend_debug::dump($datax);die();
        $graph->xaxis->SetTickLabels($datax);
        $graph->xaxis->SetTextLabelInterval(7); 
        $graph->xaxis->SetLabelAngle(0);
        // Titres et polices des axes 
        //$graph->xaxis->title->Set('Mois');
        //$graph->xaxis->title->SetFont(FF_ARIAL,FS_BOLD,11);
        //$graph->xaxis->title->SetColor('black');
        
        $graph->xaxis->SetFont(FF_ARIAL,FS_NORMAL,8);
        $graph->xaxis->SetColor('#752E7B');
        
        $graph->xaxis->SetPos('min');
        $graph->yaxis->SetFont(FF_ARIAL,FS_NORMAL,8);
        $graph->yaxis->SetColor('maroon');
        $graph->yaxis->SetLabelSide(SIDE_RIGHT);
        //$graph->yaxis->Scale->ticks->Set($valMin,$valMax);
        //$graph->yaxis->title->Set('Euros');
        //$graph->yaxis->title->SetFont(FF_FONT1,FS_BOLD);
        //$graph->yaxis->title->SetColor('black');
        $graph->xgrid->Show(false);
        $graph->ygrid->Show(false);
        //$graph->ygrid->SetColor('grey@0.5');
        
        // Titre du graphe
        //$graph->tabtitle->Set('Situation financière');
        // Marges hautes
        //$graph->tabtitle->SetMargin(3);
        //$graph->tabtitle->SetFont(FF_ARIAL,FS_NORMAL,11);
        
        $arrayAjoutY1 = array();
        $arrayAjoutY2 = array();
        if(!empty($datay1))
        {
          // Create the three var series we will combine
          $bplot1 = new LinePlot($datay1);
          // Creation des lineplot
          $lineplot1 =new LinePlot($datay1);
          // Choix des couleurs
          $lineplot1->SetColor("maroon");
          // Affichage de la legende associée
          $lineplot1->SetLegend(utf8_decode($nomCompte1));
          if($asso_y1 == "Y1")
          {
            $lineplot1->SetStyle("dotted");
            
            $arrayAjoutY1[] = $lineplot1;
            
          }
          else
          {
            $lineplot1->SetColor("darkolivegreen3");
            $arrayAjoutY2 = $lineplot1;
            
          }
          //Zend_debug::dump('1');
        }
        
        if(!empty($datay2))
        {
          $bplot2 = new LinePlot($datay2);
          $lineplot2 =new LinePlot($datay2);
          $lineplot2->SetColor("maroon");
          $lineplot2->SetLegend(utf8_decode($nomCompte2));
          
          //Zend_debug::dump('2');
          if($asso_y2 == "Y1"|| !empty($arrayAjoutY2))
          {
            if(empty($arrayAjoutY1) )
            {
              $lineplot2->SetStyle("dotted");
            }
            $arrayAjoutY1[] = $lineplot2;
          }
          else
          {
            $lineplot2->SetColor("darkolivegreen3");
            $arrayAjoutY2 = $lineplot2;
          }
        }
        
        if(!empty($datay3))
        {
          $bplot3 = new LinePlot($datay3);
          $lineplot3 =new LinePlot($datay3);
          $lineplot3->SetColor("maroon");
          $lineplot3->SetLegend(utf8_decode($nomCompte3));
          $arrayAjout[] = $lineplot3;
          if($asso_y3 == "Y1" || !empty($arrayAjoutY2))
          {
            $arrayAjoutY1[] = $lineplot3;
          }
          else
          {
            $lineplot3->SetColor("darkolivegreen3");
            $arrayAjoutY2 = $lineplot3;
          }
          //Zend_debug::dump('3');
        }
        //Zend_debug::dump($arrayAjout);die();
        // Ajout des plot au graphe
        
        if(!empty($arrayAjoutY1) || !empty($arrayAjoutY2))
        {
          //Zend_debug::dump($arrayAjout);die();
          if(!empty($arrayAjoutY1))
          {
            $graph->Add($arrayAjoutY1);
            //Zend_debug::dump($graph->GetMajor());die();
          }
          //Zend_debug::dump($arrayAjoutY2);die();
          if(!empty($arrayAjoutY2))
          {
            $graph->SetY2Scale("lin",$valMin,$valMax);
            $graph->AddY2($arrayAjoutY2);
            $graph->y2axis->SetColor('darkolivegreen3');
            $graph->y2axis->SetLabelSide(SIDE_LEFT);
            $graph->y2axis->SetFont(FF_ARIAL,FS_NORMAL,8);
            //$graph->y2axis->SetScale($valMin,$valMax);
          }
          if(is_dir(root_doc_client.$session->ClientId))
          {
            $chemin_destination = root_doc_client.$session->ClientId.DIRECTORY_SEPARATOR;
          } 
          else 
          {
            // Création du répertoire
            $cheminclient = root_doc_client.$session->ClientId;
            $ret = mkdir($cheminclient);
            if(false === $ret)
            {
              $logger = Zend_Registry::get("logger");
              $logger->debug ( 'action : indexAction | controller : Protege : Echec de la création du répertoire '.$cheminclient);
              // Note du fichier en erreur
              $raison = 'Echec sur la création du repertoire client.';
              $taberrorfile[$i] = array($result['name'],$raison);
            } 
            else 
            {
              $chemin_destination = root_doc_client.$session->ClientId.DIRECTORY_SEPARATOR;
            }
          }
          if(!empty($chemin_destination))
          {
            // création d'un répertoire contenant le graphique:
            if(is_dir($chemin_destination."graphique"))
            {
              $chemin_graphique = root_lien_image_client.$session->ClientId.DIRECTORY_SEPARATOR."graphique".DIRECTORY_SEPARATOR;
            } 
            else 
            {
              // Création du répertoire
              $cheminclient = $chemin_destination."graphique";
              $ret = mkdir($cheminclient);
              if(false === $ret)
              {
                $logger = Zend_Registry::get("logger");
                $logger->debug ( 'action : indexAction | controller : Protege : Echec de la création du répertoire '.$cheminclient);
                // Note du fichier en erreur
                $raison = 'Echec sur la création du repertoire client.';
                $taberrorfile[$i] = array($result['name'],$raison);
              } 
              else 
              {
                $chemin_graphique = root_lien_image_client.$session->ClientId.DIRECTORY_SEPARATOR."graphique".DIRECTORY_SEPARATOR;
              }
            }
            
            if(!empty($chemin_graphique))
            {
              $nom_image = $session->DossierId.".png";
              $chemin_graphique = $this->view->baseUrl().DIRECTORY_SEPARATOR."fichier_client".DIRECTORY_SEPARATOR.$session->ClientId.DIRECTORY_SEPARATOR."graphique".DIRECTORY_SEPARATOR;
              // Display the graph
              $chemin_destination = root_doc_client.$session->ClientId.DIRECTORY_SEPARATOR."graphique".DIRECTORY_SEPARATOR.$nom_image;
              $graph->Stroke($chemin_destination);
              $graphique = $chemin_graphique.$nom_image;
            }
            
          }    
        }

      }
      $this->view->graphique = $graphique;
    }
    
    //Zend_debug::dump($session->info_graphique,' action creation = ');die;
      
    if($session->Profil=='PAR')
    {
      $this->_helper->layout->setLayout('protege_par');
    }
    elseif($session->Profil=='PROLIGHT')
    {
      $this->_helper->layout->setLayout('protege_light');  
    }
    else
    {
      $this->_helper->layout->setLayout('protege');
    }
  }

  public function mineurAction()
  {
    $session=Zend_Registry::get('session');

    // On enlève les variables de session contenant les liens vers les menus
    unset($session->actionEnCours);
    unset($session->nouvellesActions);
    unset($session->dossiers);
    unset($session->archives);
    unset($session->info_graphique);
    
    $logger = Zend_Registry::get('logger');
    $liensUtiles = array(
          /*array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet'),
          array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet')*/
        );
    $this->view->liensUtiles = $liensUtiles;
    $this->view->title = "Synthèse générale";
    
    /*// Récupération du numéro de personne que l'on vient de cliquer! 
    $DossierNumero64 = base64_encode('DossierNumero');
    $adresse = $_SERVER['REQUEST_URI'];
    $array = array();
    $array = explode("/protege/index/", $adresse);
    if($array[1])
    {
      //$contenu = ;
      $donnees = array();
      $donnees = explode("/",$array[1]);
      $nombre = count($donnees);
      for($i=0; $i<$nombre;$i=$i+2)
      {
        if($donnees[$i]==$DossierNumero64)
        {
          $numEncode = str_replace("%3D","=",$donnees[$i+1]);
          $idPersonne = base64_decode($numEncode);
          //$session->PersonneId = $idPersonne;
          $session->PersonneProtegeeId= $idPersonne;
        }
      }
    }*/
    if(!empty($session->PersonneProtegeeId))
      $idPersonne = $session->PersonneProtegeeId;
    else
      die("Erreur : pas de récupération du numéro de personne");
    /*laurent Pouyet appel procedure*/
                $registry = Zend_Registry::getInstance();
                $dbConfig = $registry->get('dbConfig');
                $mysqli = new mysqli($dbConfig->db->params->host,
                        $dbConfig->db->params->username,
                        $dbConfig->db->params->password,
                        $dbConfig->db->params->dbname)or die ('Error connecting to mysql: ' . mysqli_error($mysqli));
                $proc = "CALL PS_DosSynt_Check(@xml, ".$session->UserId.", ".$session->ClientId.", null, ".$idPersonne.", 0);";
        //$proc = "CALL PS_DosSynt_Check(@xml, ".$session->UserId.", ".$session->ClientId.", ".$session->DossierId.", 0);";
                $logger->debug('PROTEGE CONTROLLER PS = ' . $proc);
                $mysqli->multi_query($proc);
              $sql = "SELECT DISTINCT d.fkClient AS fkClient
                                    , d.Id AS DossierId
                                    , d.Ref AS DossierRef
                                    , IFNULL(d.topArchive,0) AS topArchive
                                    , p.Id AS PersonneId
                                    , CONCAT(ifnull(concat(p.Prenom, ' '), ''), ifnull(ifnull(p.NomUsage, p.Nom), 'X')) AS `Identite`
                                    , p.Prenom AS `Prenom`
                                    , p.NomUsage AS `NomUsage`
                                    , p.FichierPhoto AS `FichierPhoto`
                                    , d.cSynt_PeSitPerso AS `SituationPersonnelle`
                                    , CONCAT(ifnull(ifnull(p.Adresse, 'Adresse inconnue'),''),IFNULL(CONCAT('\nTél. : ',p.TelFixe),''), '\n', SUBSTRING_INDEX(GROUP_CONCAT(IFNULL(CONCAT(co.NatureCourt, ' : ',co.Valeur),'') ORDER BY co.Id DESC SEPARATOR '\n'),'\n',2)) AS `Adresse`
                                    , co2.Valeur AS `Mail`
                                    , (SELECT ifnull(FormaterNumSS(ss.Reference),'') FROM ob_obligation ss WHERE ss.fkClient = d.fkClient AND ss.fkDossier = d.Id AND ss.xType='ObGenerique' AND ss.xNature='ObSecuriteSociale' AND (ISNULL(ss.DateFin) OR ss.DateFin > NOW()) ORDER BY ss.Id DESC LIMIT 1) AS `NIR`
                                    , 'Pas de projet défini' AS `ProjetDeVie`
                                    , d.cSynt_PeMesure AS `Mesure`
                        FROM ((do_dossier d
                              LEFT JOIN peprotegee_completeread p ON (p.fkClient=d.fkClient AND p.fkDossier=d.Id AND p.Id=d.fkPersProtegee))
                              LEFT JOIN cocoordonnee co ON (co.fkClient=d.fkClient AND co.fkDossier=d.Id AND co.fkPers=d.fkPersProtegee AND co.xNature IN ('MobPerso','FixeDom','FixePro','MobPro'))
                              LEFT JOIN cocoordonnee co2 ON (co2.fkClient=d.fkClient AND co2.fkDossier=d.Id AND co2.fkPers=d.fkPersProtegee AND co2.xNature IN ('EmailGestion')))
                      WHERE p.Id='".$idPersonne."' AND d.fkClient='". $session->ClientId."' LIMIT 1";
                $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $result = $db->fetchAll($sql);
    //Zend_debug::dump($sql);die();
    $session->infoPersonneProtegee = $result[0];
    $session->DossierId = $result[0]["DossierId"];
    $identite = $result[0]["Identite"];
    if($identite=="")
    {
      $identite = "Erreur";
    }
    $sql = "SELECT DATE_FORMAT(IFNULL(DATE_SUB(o.DateEcheance, INTERVAL IFNULL(o.DureePreavis, pr.Valeur) MONTH), '20990101'),'%Y%m%d') AS 'DatePreavis'
                 , DATE_FORMAT(DATE_SUB(DATE_ADD(p.DateNaissance, INTERVAL 18 YEAR), INTERVAL IFNULL(o.DureePreavis, pr.Valeur) MONTH),'%Y%m%d') AS 'DateMajorite'
                 , DATE_FORMAT(DATE_ADD(p.DateNaissance, INTERVAL 18 YEAR),'%d/%m/%Y') AS 'Majeur'
            FROM obmesureprotection_shortread o
            LEFT JOIN peprotegee_shortread p ON (p.fkClient = o.fkClient AND p.fkDossier = o.fkDossier)
            LEFT JOIN tr_preference pr ON pr.fkClient = 0 AND pr.Name = 'FinMesureMineur'
            LEFT JOIN mm_entite e ON e.Name = o.xType
            WHERE o.fkClient=". $session->ClientId." AND o.fkDossier=". $session->DossierId."
              AND ExtractValue(e.xml_Config, '/Protection') = 'Mineur'
            ORDER BY o.DateAudience DESC
            LIMIT 1";
    $alertemineur = $db->fetchAll($sql);

    // var_dump($alertemineur[0]);die;
    
    if(COUNT($alertemineur) == 1) {
      $PreavisMesure = new DateTime($alertemineur[0]["DatePreavis"]);
      $MajoriteMineur = new DateTime($alertemineur[0]["DateMajorite"]);
      $currentDateTime = new DateTime();
      
      if ($PreavisMesure > $MajoriteMineur)
        $smallerDate = $MajoriteMineur;
      else
        $smallerDate = $PreavisMesure;
      if($currentDateTime >= $smallerDate)
        $afficheAlerteMineur = '<br><font color="red"><b> Majeur le '.$alertemineur[0]["Majeur"].'</b></font>';
      else
        $afficheAlerteMineur = '';
    }
    else
      $afficheAlerteMineur = '';
    
    // var_dump($smallerDate);die;
    $this->view->afficheAlerteMineur = $afficheAlerteMineur;

    ContextsManager::getInstance()->getCurrentContext()->set(1,$identite);
    ContextsManager::getInstance()->getCurrentContext()->setId('DossierMP');
    /*$ariane = array(
          array('url' => $this->view->baseUrl(), 'libelle' => 'Accueil'),
          array('url' => '', 'libelle' => $identite, 'supp'=>$this->view->baseUrl()."/protege/")
          //array('url' => '', 'libelle' => utf8_encode($result[0]["Identite"]))
        );
    $session->fil_ariane=$ariane;    
    $this->view->ariane = $ariane;*/
    
    // TACHES
    $requeteTaches = "SELECT  Id
                      , xTacheType AS Tache
                      , DEcheance AS Date
                  --    , CONCAT('Ech. ',IFNULL(DATE_FORMAT(DEcheance, '%d/%m/%Y'),'ASAP'),' - ',LEFT(Libelle,20),'...') AS Libelle 
                      , CONCAT(IFNULL(DATE_FORMAT(DEcheance, '%d/%m/%y'),'Au plus tôt'),' - ',Libelle) AS Libelle
                      , Libelle AS LibelleComplet
                      , Annotation
                      , Importance
                      , CONCAT('TRANS:act_BpTache_UpdateSuivi?SESSION_BpId=', Id) AS META_NAVIGATION
                      , ( SELECT count(*) FROM bp_tache
                          WHERE xType = 'BpTache' 
                            AND xStatut NOT IN ('Annulee','Validee')
                            AND fkClient = $session->ClientId
                            AND fkDossier = $session->DossierId ) AS Nombre
              FROM bp_tache
              WHERE xType='BpTache' 
                AND xStatut NOT IN ('Annulee','Validee')
                AND fkClient=".$session->ClientId." 
                AND fkDossier=".$session->DossierId." 
              ORDER BY DEcheance ASC
              LIMIT 5;";
    // Zend_debug::dump($requeteTaches);die();
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteTaches);
    
    $taches = $db->fetchAll($requeteTaches);
    // $session->tache = $taches;
    $this->view->taches = $taches;

    // Mails non lus
    $unreadMailsRequest = "SELECT m.id AS Id
        , m.subject AS Objet
        , m.from AS Emetteur
        , IFNULL(DATE_FORMAT(m.DCreation, '%d/%m/%y'), '-') AS 'Date'
        , IF(ISNULL(m.subject),'-', CONCAT(LEFT(m.subject, 20),IF(Length(m.subject) > 20, '...', ''))) AS Titre
        , CONCAT('DOWN:act_MsgMailIn_CompleteReadMAIL_MP?SESSION_MailId=', m.id) AS Lien
        , ( SELECT count(*) FROM msg_mail 
          WHERE fkClient = $session->ClientId
          AND fkDossier = $session->DossierId
          AND topRead = 0
          AND xType = 'MsgMailIn'
          AND TopSuppr = 0) AS Nombre
      FROM msg_mail m
      WHERE m.fkClient = $session->ClientId
        AND m.fkDossier = $session->DossierId
        AND m.topRead = 0
        AND m.xType = 'MsgMailIn'
        AND m.TopSuppr = 0
      ORDER BY m.DCreation ASC
      LIMIT 5;";

    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$unreadMailsRequest);
    
    $unreadMails = $db->fetchAll($unreadMailsRequest);
    $this->view->unreadMails = $unreadMails;

    /* CHECK LIST commenté car non utilisé
    $requeteCheck = "SELECT xGroupeExigence, Libelle, Libelle_Infobulle  , Groupe , Ordre, Symbole  , Symbole_Infobulle , Action  
             FROM assqua_synthese_restit
              WHERE fkClient = ".$session->ClientId." AND fkDossier = ".$session->DossierId."
             ORDER BY Groupe, Ordre;  ";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteCheck);
    $resultatCheck = $db->fetchAll($requeteCheck);
    $this->view->resultatCheck = $resultatCheck;
    */
    // ALERTES
    $requeteAlertes = "SELECT 
                  t.xNature_LibelleLong AS 'Nature'
                , t.info AS 'Info'
                , DATE_FORMAT(t.DCreation, '%d/%m/%y') AS 'Date'
                , t.Lien AS META_NAVIGATION
                , CONCAT('TRANS:act_BpAlerte_Delete?POST_id2delete=', t.Id) AS META_NAVIGATION_DELETE
                FROM bpalerte t
                WHERE t.fkclient= ".$session->ClientId." AND t.fkdossier= ".$session->DossierId." AND xStatut != 'Traitee'
                GROUP BY t.xNature,t.fkobligation
                ORDER BY t.DCreation; ";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteAlertes);
    $alertes = $db->fetchAll($requeteAlertes);
    $this->view->alertes = $alertes;
    
    // CORRESPONDANTS FAVORIS
    $requeteCorrespondants = "SELECT DISTINCT p.ID AS donneeListe
                   , CONCAT(IF((ISNULL(p.LibelleCourt) || p.LibelleCourt = 'Fournisseur'),'',p.LibelleCourt),'|',IFNULL(p.Nature_LibelleCourt,'')) AS 'Catégorie'
                   , CONCAT(
                   p.Denomination_NP,'\n',
                   IF(NOT ISNULL(emailpro.Valeur),HtmlMailTo(emailpro.Valeur),IFNULL(HtmlMailTo(emailperso.Valeur),''))
                   ) AS 'Dénomination'
                   , p.Adresse AS InfoBulle
                   , CONCAT(
                   IFNULL(CONCAT(IF(NOT ISNULL(fixepro.Valeur),fixepro.Valeur,IF(NOT ISNULL(fixedom.Valeur),fixedom.Valeur,ad.tel_fixe)), ' (fixe)'),''),
                   IFNULL(CONCAT(' - ',IF(NOT ISNULL(mobpro.Valeur),mobpro.Valeur,mobperso.Valeur), ' (mob)'),''),
                   IFNULL(CONCAT(' - ', fax.Valeur, ' (fax)'),'')
                   )  AS 'Téléphone'
                 , IF(NOT ISNULL(emailpro.Valeur),HtmlMailTo(emailpro.Valeur),IFNULL(HtmlMailTo(emailperso.Valeur),'')) AS Mail
                 , CONCAT(
                    CASE p.xType
                    WHEN 'PeFournisseur' THEN p.Nature_LibelleCourt
                    WHEN 'PeProche' THEN nm.LibelleCourt  
                    ELSE p.LibelleCourt
                    END
                    , ' - '
                    , p.Denomination_NP
                    ) AS Libelle
                 , 'LibelleComplet' AS LibelleComplet
                , CONCAT('TRANS:act_',p.xType,'_CompleteRead?SESSION_PersonneId=', p.Id, '#et#SESSION_AdresseId=', IFNULL(p.fkAdrParDefaut,0)) AS 'META_NAVIGATION'
              FROM (pe_relationsociale rs
                LEFT JOIN pegenerique p
                ON (p.ID = rs.fkPE1
                  AND (p.fkClient = rs.fkClient OR p.fkClient = 0)
                  AND (p.fkDossier = rs.fkDossier OR p.fkDossier = 0)))
                LEFT JOIN nmlienprochetype nm ON (nm.Name=rs.xNature)
                LEFT JOIN pe_coordonnee fixepro
                ON (fixepro.fkPers=p.ID AND fixepro.xNature='FixePro')
                LEFT JOIN pe_coordonnee fixedom
                ON (fixedom.fkPers=p.ID AND fixedom.xNature='FixeDom')
                LEFT JOIN pe_coordonnee mobpro
                ON (mobpro.fkPers=p.ID AND mobpro.xNature='MobPro')
                LEFT JOIN pe_coordonnee mobperso
                ON (mobperso.fkPers=p.ID AND mobperso.xNature='MobPerso')
                LEFT JOIN pe_coordonnee fax
                ON (fax.fkPers=p.ID AND fax.xNature='Fax')
                LEFT JOIN pe_coordonnee emailpro
                ON (emailpro.fkPers=p.ID AND emailpro.xNature='EmailPro')
                LEFT JOIN pe_coordonnee emailperso
                ON (emailperso.fkPers=p.ID AND emailperso.xNature='EmailPerso')
                LEFT JOIN adadresse ad
                ON (ad.fkPers=p.ID)
              WHERE (rs.fkClient = ".$session->ClientId." OR rs.fkClient = 0) AND rs.fkPE2 = ".$session->PersonneProtegeeId." AND rs.Favori=1
              GROUP BY p.ID
              ORDER BY rs.FavoriPoids;";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteCorrespondants);
    $correspondant = $db->fetchAll($requeteCorrespondants);
    $this->view->correspondant = $correspondant;
    
    // CONTRATS FAVORIS
    $requeteContrats = "SELECT CONCAT(IF(ob.xType='ObGenerique' ,'', ob.Type_LibelleCourt)
       , IFNULL(ob.Nature_LibelleCourt,'')
      , ' - ', IFNULL(UPPER(ob.resume),'')) AS 'Libelle'
      , CONCAT('Réf. : ',IFNULL(ob.Reference,'-'), ' / Correspondant : ', IFNULL(pe.Denomination_NP,'-')) AS 'InfoBulle'
      , CONCAT('TRANS:act_',ob.xType,'_CompleteRead?POST_donneeListe=', ob.Id,'&SESSION_ObligationId=', ob.Id, '&SESSION_PersonneId=', pe.Id, '&SESSION_AdresseId=', IFNULL(pe.fkAdrParDefaut,0)) AS 'META_NAVIGATION'
      FROM obgenerique ob
      LEFT JOIN pegenerique pe ON (pe.Id=ob.fkTiersRelation)
      WHERE ob.fkClient= ".$session->ClientId." AND ob.fkDossier= ".$session->DossierId." AND ob.Favori=1
      AND ob.xType NOT IN ('ObDetteCreance','ObUnionCivile','ObSuccession','ObActeGestionPat','ObCompteBancaire') 
      -- AND NOT EstFilleDe(ob.xType,'ObMesureProtection') 
      AND ob.xType NOT IN ( SELECT fille_name
      FROM mm_entite_estfillede
      WHERE Mere_Name = 'ObMesureProtection' 
      AND EstFilleDe = 1
              )  
      ORDER BY ob.FavoriPoids;";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteContrats);
    $contrat = $db->fetchAll($requeteContrats);
    $this->view->contrat = $contrat;
    
    // NOTES FAVORITES
    $requeteNotes = "SELECT IFNULL(CONCAT(IF(t.xType='BpNoteSante','SANTE - ',IF(t.xType='BpNoteProjet','PROJET VIE - ','')),UPPER(t.Libelle)),'') AS 'Libelle'
      , IFNULL(IF(CHAR_LENGTH(t.Annotation)>200, CONCAT(LEFT(t.Annotation,197),'...'), t.Annotation),'') AS 'Detail'
      , IFNULL(t.Annotation,'') AS 'InfoBulle'
      , CONCAT('TRANS:act_', t.xType, '_Update?POST_id2update=', Id) AS 'META_NAVIGATION'
      FROM bptache_completeread t
      LEFT JOIN peusers j ON (j.jos_users_id=t.fkuser)
      WHERE t.xType IN ('BpNote','BpNoteSante','BpNoteProjet') AND t.fkclient= ".$session->ClientId." AND t.fkdossier= ".$session->DossierId." AND t.Favori=1
      ORDER BY t.xType DESC, t.FavoriPoids, t.Libelle;";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteNotes);
    $note = $db->fetchAll($requeteNotes);
    $this->view->note = $note;

    // EVENEMENTS FAVORIS
    $requeteEvenements = "SELECT IFNULL(CONCAT(IFNULL(DATE_FORMAT(t.DEcheance, '%d/%m/%y'),'NR'), ' - ', IF(t.xType='BpEvenementSante','SANTE - ',IF(t.xType='BpEvenementProjet','PROJET VIE - ','')),UPPER(t.Libelle)),'') AS 'Libelle'
      , IFNULL(IF(CHAR_LENGTH(t.Annotation)>200, CONCAT(LEFT(t.Annotation,197),'...'), t.Annotation),'') AS 'Detail'
      , IFNULL(t.Annotation,'') AS 'InfoBulle'
      , CONCAT('TRANS:act_', t.xType, '_Update?POST_id2update=', Id) AS 'META_NAVIGATION'
      FROM bptache_completeread t
      LEFT JOIN peusers j ON (j.jos_users_id=t.fkuser)
      WHERE t.xType IN ('BpEvenement','BpEvenementSante','BpEvenementProjet') AND t.fkclient= ".$session->ClientId." AND t.fkdossier= ".$session->DossierId." AND t.Favori=1
      ORDER BY t.DEcheance DESC, t.xType DESC;";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteNotes);
    $evenement = $db->fetchAll($requeteEvenements);
    $this->view->evenement = $evenement;

    // COMPLEMENTAIRE SANTE
    $requeteComplSante = "SELECT CONCAT(IFNULL(CONCAT(' - ', Guichet),''),IFNULL(CONCAT(' - ', Reference),'')) AS Reference
    , CONCAT('TRANS:act_',ob.xType,'_CompleteRead?POST_donneeListe=', ob.Id,'&SESSION_ObligationId=', ob.Id, '&SESSION_PersonneId=', pe.Id, '&SESSION_AdresseId=', IFNULL(pe.fkAdrParDefaut,0)) AS 'META_NAVIGATION'
    FROM obgenerique ob
    LEFT JOIN pegenerique pe ON (pe.Id=ob.fkTiersRelation)
    WHERE ob.fkclient= ".$session->ClientId." AND ob.fkdossier= ".$session->DossierId." AND ob.xType='ObGenerique' AND ob.xNature='ObComplSante' AND (ISNULL(ob.DateFin) OR ob.DateFin > NOW())
    ORDER BY ob.DCreation DESC";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteComplSante);
    $complsante = $db->fetchAll($requeteComplSante);
    $this->view->complsante = $complsante;
    
    // MEDECIN TRAITANT
    $requeteMedecin = "SELECT CONCAT(IFNULL(CONCAT(' - ', Guichet),''),IFNULL(CONCAT(' - ', Reference),'')) AS Reference
    , CONCAT('TRANS:act_',ob.xType,'_CompleteRead?POST_donneeListe=', ob.Id,'&SESSION_ObligationId=', ob.Id, '&SESSION_PersonneId=', pe.Id, '&SESSION_AdresseId=', IFNULL(pe.fkAdrParDefaut,0)) AS 'META_NAVIGATION'
    FROM obgenerique ob
    LEFT JOIN pegenerique pe ON (pe.Id=ob.fkTiersRelation)
    WHERE ob.fkclient= ".$session->ClientId." AND ob.fkdossier= ".$session->DossierId." AND ob.xType='ObGenerique' AND ob.xNature='ObMedecinTraitant' AND (ISNULL(ob.DateFin) OR ob.DateFin > NOW())
    ORDER BY ob.DCreation DESC";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteMedecin);
    $medecin = $db->fetchAll($requeteMedecin);
    $this->view->medecin = $medecin;
        
    // NUMERO FISCAL
    $requeteNumFiscal = "SELECT IF(COUNT(nf.Id) > 0, IF(IFNULL(nf.Reference,'') = '','Aucun', nf.Reference), 'Aucun') AS Reference
    , CONCAT('TRANS:act_',nf.xType,'_CompleteRead?POST_donneeListe=', nf.Id,'&SESSION_ObligationId=', nf.Id, '&SESSION_PersonneId=', pe.Id, '&SESSION_AdresseId=', IFNULL(pe.fkAdrParDefaut,0)) AS 'META_NAVIGATION'
    FROM ob_obligation nf
    LEFT JOIN pegenerique pe ON (pe.Id=nf.fkTiersRelation)
    WHERE nf.fkclient= ".$session->ClientId." AND nf.fkdossier= ".$session->DossierId." AND nf.xType='ObGenerique' AND nf.xNature='ObImpIR' AND (ISNULL(nf.DateFin) OR nf.DateFin > NOW())
    ORDER BY nf.Id DESC LIMIT 1";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteNumFiscal);
    $NumFiscal = $db->fetchAll($requeteNumFiscal);
    $this->view->NumFiscal = $NumFiscal;
    
    // DOCUMENTS NON TRAITES
    $requeteDocToDo = "SELECT CONCAT('En charge : ', IF(bp.fkUserEnCharge=0, '-', j.trigramme)) AS 'InfoBulle'
    , CONCAT(DATE_FORMAT(d.DateReelle, '%d%/%m%/%y'), ' - ', d.Intitule) AS 'Libelle'
    , CONCAT('TRANS:DossierMP?SESSION_ProcessName=/act_BpTacheDoc_List?SESSION_FiltreName=NonTraite/act_', IF(LEFT(d.xType,4)='DcRp','DcRapport',d.xType), '_CompleteRead?SESSION_ProcessName=&POST_donneeListeDoc=',d.Id, '&SESSION_DocumentId=', d.Id, '&SESSION_BpId=', IFNULL(bp.Id,'NULL')) AS 'META_NAVIGATION'
    , CONCAT('NONE:act_DownloadFile?SESSION_id2download=',d.Id) AS 'META_NAVIGATION_DOWNLOAD'
    , ( SELECT count(*) FROM bp_tache t
        JOIN tr_document d ON d.fkClient = t.fkClient AND d.Id = t.fkDocument AND d.TopSuppr = 0
        WHERE t.fkClient = $session->ClientId 
          AND t.fkDossier = $session->DossierId 
          AND t.xStatut = 'NonTraite'
          AND (t.xType='BpTacheDoc' OR (t.xType IN ('BpTacheDocWkf', 'BpTacheDocFacWkf')
                                    AND t.fkUserEnCharge = $session->UserId)) ) AS Nombre
    FROM bp_tache bp
    JOIN tr_document d ON (d.fkClient=bp.fkClient AND d.Id=bp.fkDocument AND d.TopSuppr=0)
    LEFT JOIN peusers j ON (j.jos_users_id=bp.fkuserencharge)
    WHERE bp.fkClient= ".$session->ClientId." AND bp.fkDossier = ".$session->DossierId." AND bp.xStatut='NonTraite'
    AND (bp.xType='BpTacheDoc' OR (bp.xType IN ('BpTacheDocWkf', 'BpTacheDocFacWkf') AND bp.fkUserEnCharge=".$session->UserId."))
    ORDER BY d.DateReelle DESC, d.Id DESC
    LIMIT 5";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteDocToDo);
    $doctodo = $db->fetchAll($requeteDocToDo);
    $this->view->doctodo = $doctodo;
    
    // DOCUMENTS FAVORIS
    $requeteDoc = "SELECT DATE_FORMAT(d.DateReelle, '%d%/%m%/%Y') AS 'InfoBulle'
    , d.Intitule AS 'Libelle'
    , CONCAT('TRANS:act_', IF(LEFT(d.xType,4)='DcRp','DcRapport',d.xType), '_CompleteRead?POST_donneeListeDoc=',d.Id, '&SESSION_DocumentId=', d.Id, '&SESSION_BpId=', IFNULL(ta.Id,'NULL')) AS 'META_NAVIGATION'
    , CONCAT('NONE:act_DownloadFile?SESSION_id2download=',d.Id) AS 'META_NAVIGATION_DOWNLOAD'
    FROM dcgenerique d
    LEFT JOIN bp_tache ta ON (ta.fkClient=d.fkClient AND ta.xType='BpTacheDoc' AND ta.fkDocument=d.Id)
    LEFT JOIN nmdocnature nat ON (nat.Name=d.xNature)
    WHERE d.fkClient= ".$session->ClientId." AND d.fkDossier= ".$session->DossierId." AND d.Favori=1
    ORDER BY d.FavoriPoids, IFNULL(d.DateReelle, d.DCreation) DESC, nat.LibelleCourt
    LIMIT 20;";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteDoc);
    $doc = $db->fetchAll($requeteDoc);
    $this->view->doc = $doc;
    
    $requeteNbDoc = "SELECT COUNT(Id) AS nbdoc
    FROM dcgenerique d
    WHERE d.fkClient= ".$session->ClientId." AND d.fkDossier= ".$session->DossierId." AND d.Favori=1;";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteNbDoc);
    $nbdoc = $db->fetchAll($requeteNbDoc);
    $this->view->nbdoc = $nbdoc;

    // DERNIERS COURRIERS
    $requeteCourrier = "SELECT CONCAT('INTITULE : ', IFNULL(d.Intitule,''), '\n', 'OBJET : ', IFNULL(HtmlToText_v2(REPLACE(cour_Objet,'Objet :','')),'-'),'\n', 'DESTINATAIRE : ', IFNULL(d.c_destinataire,''), '\n','DATE : ', IFNULL(DATE_FORMAT(d.c_date, '%d%/%m%/%y'),'')) AS 'InfoBulle'
    , IF(HtmlToText_v2(cour_Objet)='' OR ISNULL(cour_Objet),d.Intitule,TRIM(REPLACE(REPLACE(cour_Objet,'Objet :',''),'<br />',' '))) AS 'Libelle'
    , CONCAT('TRANS:act_DcCourrierEmis_CompleteRead?SESSION_DocumentId=',d.Id) AS 'META_NAVIGATION'
    , CONCAT('NONE:act_DownloadFile?SESSION_id2download=',d.Id) AS 'META_NAVIGATION_DOWNLOAD'
    FROM dccourrieremis_completeread d
    WHERE d.fkClient= ".$session->ClientId." AND d.fkDossier= ".$session->DossierId." AND d.TopSuppr = 0
    ORDER BY d.DCreation DESC LIMIT 3;";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteCourrier);
    $courrier = $db->fetchAll($requeteCourrier);
    $this->view->courrier = $courrier;
    
    // COMPTES DE GESTION
    $requeteCRG = "(SELECT CONCAT('Comptes du ',DATE_FORMAT(d.Rapport_param03, '%d%/%m%/%y'),' au ',DATE_FORMAT(d.Rapport_param04, '%d%/%m%/%y')) AS 'Libelle'
      , CONCAT('TRANS:act_',d.xType,'_CompleteRead?SESSION_DocumentId=',d.Id) AS 'META_NAVIGATION'
      , CONCAT('NONE:act_DownloadFile?SESSION_id2download=',d.Id) AS 'META_NAVIGATION_DOWNLOAD'
      FROM dcrapport d
      WHERE d.fkclient= ".$session->ClientId." AND d.fkDossier= ".$session->DossierId." AND TopSuppr = 0 AND d.xNature='DcRpCRGAnnuel'
      ORDER BY d.DCreation DESC LIMIT 3)";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteCRG);
    $crg = $db->fetchAll($requeteCRG);
    $this->view->crg = $crg;
    
    // INVENTAIRES
    $requeteIP = "(SELECT CONCAT('Inventaire au ',DATE_FORMAT(d.Rapport_param03, '%d%/%m%/%y')) AS 'Libelle'
      , CONCAT('TRANS:act_',d.xType,'_CompleteRead?SESSION_DocumentId=',d.Id) AS 'META_NAVIGATION'
      , CONCAT('NONE:act_DownloadFile?SESSION_id2download=',d.Id) AS 'META_NAVIGATION_DOWNLOAD'
      FROM dcrapport d
      WHERE d.fkclient= ".$session->ClientId." AND d.fkDossier= ".$session->DossierId." AND TopSuppr = 0 AND d.xNature='DcRpIP'
      ORDER BY d.DCreation DESC LIMIT 3)
      ";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteIP);
    $ip = $db->fetchAll($requeteIP);
    $this->view->ip = $ip;
    
    // SITUATION FINANCIERE
                $requeteSituation = "SELECT CONCAT( '- ', FormaterMontant(d.cSynt_BuScMontant6)
                                        , ' € / + ', FormaterMontant(d.cSynt_BuScMontant7)) AS `Budget_montant`
                                        , 'Budget prévisionnel' AS `Budget_infobulle`
                                        , IFNULL( CONCAT( 'TRANS:DossierMP?SESSION_ProcessName=/act_BuScenario_CompleteRead?SESSION_BudgetId=', d.cSynt_BuScId)
                                                  , 'TRANS:DossierMP?SESSION_ProcessName=/act_BuPrevisionnel_AnneeList') AS `Budget_action`
                                        , IFNULL( FormaterMontant(d.cSynt_PatMontant), 'NC') AS `Patrimoine_montant`
                                        , 'Valeur totale évaluée du patrimoine (hors placements financiers)' AS `Patrimoine_infobulle`
                                        , 'TRANS:DossierMP?SESSION_ProcessName=/act_BiGenerique_List' AS `Patrimoine_action`
                                        , IFNULL(FormaterMontant(d.cSynt_ResMontant), 'NC') AS `Ressources_montant`
                                        , CONCAT('Ressources ', IFNULL(d.cSynt_ResAnnee, ''), ' (assiette annuelle)') AS `Ressources_infobulle`
                                        , 'TRANS:DossierMP?SESSION_ProcessName=/act_AssCon_Contribution' AS `Ressources_action`
                                        , IFNULL(FormaterMontant(d.cSynt_ContribMontant), 'NC')  AS `Contribution_montant`
                                        , 'Participation du majeur protégé au financement de sa mesure (montant mensuel)' AS `Contribution_infobulle`
                                        , 'TRANS:DossierMP?SESSION_ProcessName=/act_AssCon_Contribution' AS `Contribution_action`
                                        , d.DerniereMajCpta AS DerniereMajCpta
                                    FROM do_dossier d
                                    WHERE d.fkClient = ".$session->ClientId." AND d.Id = ".$session->DossierId.";";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteSituation);
    $resultatSituation = $db->fetchAll($requeteSituation);
    
    $this->view->resultatSituation = $resultatSituation;
    
    // IMPRESSION SYNTHESE
    
    $requeteURLPrint="SELECT CONCAT(Valeur,`DcRpGenerique_JasperURL_Synthese`(".$session->ClientId.",
                                              ".$session->DossierId."
                        , NULL, 
                                              789654112-(ABS(((".$session->ClientId."+".$session->DossierId.")*SQRT(".$session->ClientId.") DIV IF((".$session->DossierId."%".$session->ClientId.")=0,1,(".$session->DossierId."%".$session->ClientId."))))),
                                              'RpMoPeSynthese',
                                              'RpMoPeSynthese')) AS url
    FROM tr_constante WHERE fkClient=0 AND Name='JasperReportPath' ;";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteURLPrint);
    $resultatURLPrint = $db->fetchAll($requeteURLPrint);
    $this->view->resultatURLPrint = $resultatURLPrint;
    
    // IMPRESSION SYNTHESE COMPTA
    $requeteURLPrintCpta="SELECT CONCAT(Valeur,`DcRpGenerique_JasperURL_Synthese`(".$session->ClientId.",
                                              ".$session->DossierId."
                        , NULL, 
                                              789654112-(ABS(((".$session->ClientId."+".$session->DossierId.")*SQRT(".$session->ClientId.") DIV IF((".$session->DossierId."%".$session->ClientId.")=0,1,(".$session->DossierId."%".$session->ClientId."))))),
                                              'RpMoRessDepMens12Der',
                                              'RpMoRessDepMens12Der')) AS url
    FROM tr_constante WHERE fkClient=0 AND Name='JasperReportPath' ;";
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteURLPrintCpta);
    $resultatURLPrintCpta = $db->fetchAll($requeteURLPrintCpta);
    $this->view->resultatURLPrintCpta = $resultatURLPrintCpta;
    
    // Soldes comptes bancaires
    $requeteNbCpte="SELECT c.Id FROM obcomptebancaire_completeread c WHERE c.fkClient=".$session->ClientId." AND c.fkDossier =".$session->DossierId." AND c.Favori=1";
    $nbcompte = $db->prepare($requeteNbCpte);
    $nbcompte ->execute();
    
    $requeteSolde =  "SELECT c.Intitule AS nom
                        , IF(s.SoldeBancaire<0, CONCAT('<FONT color=\"red\">',FormaterMontant(s.SoldeBancaire),' €</FONT>'),CONCAT(FormaterMontant(s.SoldeBancaire),' €')) AS solde
                        , CONCAT('TRANS:DossierMP?SESSION_ProcessName=/act_GesBanque_List/', IF(c.xNature='ComptaPublique','act_GesBanqueCpPub_CompleteRead','act_GesBanque_CompleteRead'), '?SESSION_CompteBancaireCle=', c.CleComptable, '&SESSION_CompteBancaireId=', c.Id) AS action
                        , CONCAT('Solde bancaire au ',IFNULL(DATE_FORMAT(s.DateBancaire,'%d/%m/%Y'),'?'),' : ',FormaterMontant(s.SoldeBancaire),' € --- Solde comptable au ',IFNULL(DATE_FORMAT(s.DateComptable,'%d/%m/%Y'),'?'),' : ',FormaterMontant(s.SoldeComptable),' € --- ',IFNULL(c.RIB,''),' --- ',IFNULL(c.Agence,'')) AS info
                        from obcomptebancaire_completeread c
                        LEFT JOIN cpta_solde s ON (s.fkclient=c.fkclient and s.fkDossier=c.fkdossier and s.CleComptable=c.CleComptable)
                        WHERE c.fkClient=".$session->ClientId." AND c.fkDossier = ".$session->DossierId."
                          AND (c.DateFin IS NULL OR s.SoldeComptable !=0 OR c.Favori=1)
                        ORDER BY c.Favori DESC, c.FavoriPoids, c.Intitule ";
    if(($nbcompte->rowCount())<=3) {
      $requeteSolde = $requeteSolde. "LIMIT 3";
      }
    else {
      $requeteSolde = $requeteSolde."LIMIT ".($nbcompte->rowCount());
      }
    
    //SELECT LibelleCourt, SoldeActuel, Solde_action, 'test<br>test' FROM cpta_asstreso_config
    //          WHERE fkClient=".$session->ClientId." AND fkDossier = ".$session->DossierId;
    $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteSolde);
    $compte = $db->fetchAll($requeteSolde);
    $this->view->compte = $compte;
    
    // GRAPHIQUE
    if(strtoupper($session->Profil)=='PRO' || strtoupper($session->Profil)=='PAR')
    {  
      // GBA 2011-10-12 : On masque le bloc des soldes previsionnels et du graphique donc on n execute plus les requetes associées. On force donc action_creation à 0 (anciennement à 1)
      $action_creation = 0;
    
      $chemin_graphique = root_doc_client.$session->ClientId.DIRECTORY_SEPARATOR."graphique".DIRECTORY_SEPARATOR.$session->DossierId.".png";
      if(file_exists($chemin_graphique))
      {
        $stats = stat($chemin_graphique);
        $date_modif_timestamp = $stats['mtime'];
      
        $dateDerniereAction = "SELECT DerniereMajCpta FROM do_dossier WHERE fkClient=".$session->ClientId." AND Id = ".$session->DossierId;
        $logger->debug('ProtegeController : la requête suivante va être jouée : '.$dateDerniereAction);
        $resultatDate = $db->fetchAll($dateDerniereAction);
        
        if($resultatDate)
        {
          $dernierDate = $resultatDate[0]['DerniereMajCpta'];
        }
        if(!empty($dernierDate))
        {
          list($date, $heure) = explode(' ', $dernierDate);
          list($imageAnnee, $imageMois, $imageJour) = explode('-', $date);
          list($imageHeure, $imageMinute, $imageSeconde) = explode(':', $heure);
          
          $imageTimestamp = mktime($imageHeure, $imageMinute, $imageSeconde, $imageMois, $imageJour, $imageAnnee); //1233187200
          if($imageTimestamp < $date_modif_timestamp)
          {
            // LES DONNEES N'ONT PAS ETE MISES A JOUR
            // PAS DE RAPPEL A LA FONCTION
            $action_creation = 0;
            $graphique = $this->view->baseUrl().DIRECTORY_SEPARATOR."fichier_client".DIRECTORY_SEPARATOR.$session->ClientId.DIRECTORY_SEPARATOR."graphique".DIRECTORY_SEPARATOR.$session->DossierId.".png";
          }
        }
      }
      
      if($action_creation == 1)
      {
        // Récupération du nom des comptes : 
        $requeteNomCompte = "SELECT ValeurPreference(".$session->UserId.",".$session->ClientId.",".$session->DossierId.",'AssTreso_Cpt1Id') AS Compte1,
                      ValeurPreference(".$session->UserId.",".$session->ClientId.",".$session->DossierId.",'AssTreso_Cpt2Id') AS Compte2,
                      ValeurPreference(".$session->UserId.",".$session->ClientId.",".$session->DossierId.",'AssTreso_Cpt3Id') AS Compte3;";
        $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteNomCompte);
        
        $resultatNomCompte = $db->fetchAll($requeteNomCompte);
        //die($requeteNomCompte);
        if($resultatNomCompte)
        {
          foreach($resultatNomCompte AS $compte)
          {
            $cle1 = $compte['Compte1'];
            $cle2 = $compte['Compte2'];
            $cle3 = $compte['Compte3'];
          }
        }
  
        $requeteLibelle =  "SELECT xCleComptable, LibelleCourt, AxeY FROM cpta_asstreso_config
                  WHERE fkClient=".$session->ClientId." AND fkDossier = ".$session->DossierId;
        $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteLibelle);
        
        $resultatLibelle = $db->fetchAll($requeteLibelle);
        
        if($resultatLibelle)
        {
          foreach($resultatLibelle AS $libelle)
          {
            if($cle1 == $libelle['xCleComptable'])
            {
              $nomCompte1 = $libelle['LibelleCourt'];
              $asso_y1 = $libelle['AxeY'];
            }
            if($cle2 == $libelle['xCleComptable'])
            {
              $nomCompte2 = $libelle['LibelleCourt'];
              $asso_y2 = $libelle['AxeY'];
            }
            if($cle3 == $libelle['xCleComptable'])
            {
              $nomCompte3 = $libelle['LibelleCourt'];
              $asso_y3 = $libelle['AxeY'];
            }
          }
        }
        $requeteDonnees = "SELECT ec.xCleComptable AS xCleComptable
                                , c.c_Date AS c_Date
                                , (sum(ec.MontantCredit - ec.MontantDebit) * (-1)) AS Solde
              FROM (tr_calendrier c 
                    left join (tr_preference p 
                              join cpta_ecriturecomptable ec 
                              on (    (ec.fkClient = p.fkClient)
                                  and (ec.fkDossier = p.fkDossier)
                                  and (ec.xCleComptable = p.Valeur)
                                  )
                              )
                    on (ec.DateComptable <= c.c_Date)
                    )
              WHERE p.fkClient = ".$session->ClientId." 
                AND p.fkDossier = ".$session->DossierId."
                AND p.fkUser = 0
                AND p.Name regexp 'AssTreso_Cpt.Id'
                AND ec.xType = 'EcComptable'
                AND (c.c_Date BETWEEN (now() - interval 1 day) AND (now() + interval 45 day))
              GROUP BY ec.fkClient, ec.fkDossier, ec.xType, ec.xCleComptable, c.c_Date
              ORDER BY c.c_Date;";
                        
        $logger->debug('ProtegeController : la requête suivante va être jouée : '.$requeteDonnees);  
        $resultatDonnees= $db->fetchAll($requeteDonnees);
        //Zend_debug::dump($resultatDonnees);die();
        if($resultatDonnees)
        {
          $datay1=array();
          $datay2=array();
          $datay3=array();
          $datax=array();
          $dateAncien = "";
          $valMax = 0;
          $valMin = 0;
          
          foreach($resultatDonnees AS $donnees)
          {
            if($donnees['Solde'] > $valMax)
            {
              $valMax = $donnees['Solde'];
            }
            elseif($donnees['Solde'] < $valMin)
            {
              $valMin = $donnees['Solde'];
            }
            if($dateAncien != $donnees['c_Date'])
            {
              $dateExplode = explode("-",$donnees['c_Date']);
              $date = $dateExplode[2]."/".$dateExplode[1];
              $datax[] = $date;
              $dateAncien = $donnees['c_Date'];
            }
            if($donnees['xCleComptable'] == $cle1)
            {
              $datay1[] = $donnees['Solde'];
            }
            elseif($donnees['xCleComptable'] == $cle2)
            {
              $datay2[] = $donnees['Solde'];
            
            }
            elseif($donnees['xCleComptable'] == $cle3)
            {
              //Zend_debug::dump("je passe");
              $datay3[] = $donnees['Solde'];
            }
            //$nomCompte1 = $compte['Compte1'];
            //$nomCompte2 = $compte['Compte2'];
            //$nomCompte3 = $compte['Compte3'];
          }
          /*Zend_debug::dump($valMax1,' 1 : ');
          Zend_debug::dump($valMax,' 2 : ');
          Zend_debug::dump($valMin,' 3 : ');die();*/
          
        }
        
        // Données 
        /*$datay1=array(-20,110,50,60);
        $datay2=array(35,90,190,190);
        $datay3=array(20,60,70,140);
        $datax=array("Jan","Feb","Mar","Avr","Mai","Jun");
        */
    
        // Création du graphe
        $graph = new Graph(260, 270,"auto"); //260//198   
        $valeurMaxX = count($datax)-1;
        
        $graph->SetScale( "textlin",$valMin,$valMax);
  
        // Enlève la bordure extérieure
        $graph->SetFrameBevel(0,false,'white') ;
        // Met un fond blanc
        $graph->SetBackgroundGradient('white','white',2,BGRAD_FRAME);
        $graph->img->SetMargin(12,5,5,80);
        //$graph->img->SetAntiAliasing(); 
        // Position de la légende
        //$graph->legend->Pos(0.01,0.85);
        $graph->legend->SetColor('black','white');
        $graph->legend->SetFillColor('white');
        $graph->legend->SetShadow(false); 
        $graph->legend->Pos(0.45,0.90,"bottom","center");
        $graph->legend->SetLayout(LEGEND_VER);
        $graph->legend->SetFont(FF_ARIAL,FS_NORMAL,8); 
        //$graph->legend->SetLineWeight(5); 
        //$graph->legend->SetFrameBevel(0,false,'white') ;
        // Couleur de la légende
        //$graph->legend->SetShadow('darkgray@0.5');
    
    
        //$valeur = $graph->GetLinesXMinMax();
        //Zend_debug::dump($valeur);die();
        // Liste des libellés en abscisse
        //Zend_debug::dump($datax);die();
        $graph->xaxis->SetTickLabels($datax);
        $graph->xaxis->SetTextLabelInterval(7); 
        $graph->xaxis->SetLabelAngle(0);
        // Titres et polices des axes 
        //$graph->xaxis->title->Set('Mois');
        //$graph->xaxis->title->SetFont(FF_ARIAL,FS_BOLD,11);
        //$graph->xaxis->title->SetColor('black');
        
        $graph->xaxis->SetFont(FF_ARIAL,FS_NORMAL,8);
        $graph->xaxis->SetColor('#752E7B');
        
        $graph->xaxis->SetPos('min');
        $graph->yaxis->SetFont(FF_ARIAL,FS_NORMAL,8);
        $graph->yaxis->SetColor('maroon');
        $graph->yaxis->SetLabelSide(SIDE_RIGHT);
        //$graph->yaxis->Scale->ticks->Set($valMin,$valMax);
        //$graph->yaxis->title->Set('Euros');
        //$graph->yaxis->title->SetFont(FF_FONT1,FS_BOLD);
        //$graph->yaxis->title->SetColor('black');
        $graph->xgrid->Show(false);
        $graph->ygrid->Show(false);
        //$graph->ygrid->SetColor('grey@0.5');
        
        // Titre du graphe
        //$graph->tabtitle->Set('Situation financière');
        // Marges hautes
        //$graph->tabtitle->SetMargin(3);
        //$graph->tabtitle->SetFont(FF_ARIAL,FS_NORMAL,11);
        
        $arrayAjoutY1 = array();
        $arrayAjoutY2 = array();
        if(!empty($datay1))
        {
          // Create the three var series we will combine
          $bplot1 = new LinePlot($datay1);
          // Creation des lineplot
          $lineplot1 =new LinePlot($datay1);
          // Choix des couleurs
          $lineplot1->SetColor("maroon");
          // Affichage de la legende associée
          $lineplot1->SetLegend(utf8_decode($nomCompte1));
          if($asso_y1 == "Y1")
          {
            $lineplot1->SetStyle("dotted");
            
            $arrayAjoutY1[] = $lineplot1;
            
          }
          else
          {
            $lineplot1->SetColor("darkolivegreen3");
            $arrayAjoutY2 = $lineplot1;
            
          }
          //Zend_debug::dump('1');
        }
        
        if(!empty($datay2))
        {
          $bplot2 = new LinePlot($datay2);
          $lineplot2 =new LinePlot($datay2);
          $lineplot2->SetColor("maroon");
          $lineplot2->SetLegend(utf8_decode($nomCompte2));
          
          //Zend_debug::dump('2');
          if($asso_y2 == "Y1"|| !empty($arrayAjoutY2))
          {
            if(empty($arrayAjoutY1) )
            {
              $lineplot2->SetStyle("dotted");
            }
            $arrayAjoutY1[] = $lineplot2;
          }
          else
          {
            $lineplot2->SetColor("darkolivegreen3");
            $arrayAjoutY2 = $lineplot2;
          }
        }
        
        if(!empty($datay3))
        {
          $bplot3 = new LinePlot($datay3);
          $lineplot3 =new LinePlot($datay3);
          $lineplot3->SetColor("maroon");
          $lineplot3->SetLegend(utf8_decode($nomCompte3));
          $arrayAjout[] = $lineplot3;
          if($asso_y3 == "Y1" || !empty($arrayAjoutY2))
          {
            $arrayAjoutY1[] = $lineplot3;
          }
          else
          {
            $lineplot3->SetColor("darkolivegreen3");
            $arrayAjoutY2 = $lineplot3;
          }
          //Zend_debug::dump('3');
        }
        //Zend_debug::dump($arrayAjout);die();
        // Ajout des plot au graphe
        
        if(!empty($arrayAjoutY1) || !empty($arrayAjoutY2))
        {
          //Zend_debug::dump($arrayAjout);die();
          if(!empty($arrayAjoutY1))
          {
            $graph->Add($arrayAjoutY1);
            //Zend_debug::dump($graph->GetMajor());die();
          }
          //Zend_debug::dump($arrayAjoutY2);die();
          if(!empty($arrayAjoutY2))
          {
            $graph->SetY2Scale("lin",$valMin,$valMax);
            $graph->AddY2($arrayAjoutY2);
            $graph->y2axis->SetColor('darkolivegreen3');
            $graph->y2axis->SetLabelSide(SIDE_LEFT);
            $graph->y2axis->SetFont(FF_ARIAL,FS_NORMAL,8);
            //$graph->y2axis->SetScale($valMin,$valMax);
          }
          if(is_dir(root_doc_client.$session->ClientId))
          {
            $chemin_destination = root_doc_client.$session->ClientId.DIRECTORY_SEPARATOR;
          } 
          else 
          {
            // Création du répertoire
            $cheminclient = root_doc_client.$session->ClientId;
            $ret = mkdir($cheminclient);
            if(false === $ret)
            {
              $logger = Zend_Registry::get("logger");
              $logger->debug ( 'action : indexAction | controller : Protege : Echec de la création du répertoire '.$cheminclient);
              // Note du fichier en erreur
              $raison = 'Echec sur la création du repertoire client.';
              $taberrorfile[$i] = array($result['name'],$raison);
            } 
            else 
            {
              $chemin_destination = root_doc_client.$session->ClientId.DIRECTORY_SEPARATOR;
            }
          }
          if(!empty($chemin_destination))
          {
            // création d'un répertoire contenant le graphique:
            if(is_dir($chemin_destination."graphique"))
            {
              $chemin_graphique = root_lien_image_client.$session->ClientId.DIRECTORY_SEPARATOR."graphique".DIRECTORY_SEPARATOR;
            } 
            else 
            {
              // Création du répertoire
              $cheminclient = $chemin_destination."graphique";
              $ret = mkdir($cheminclient);
              if(false === $ret)
              {
                $logger = Zend_Registry::get("logger");
                $logger->debug ( 'action : indexAction | controller : Protege : Echec de la création du répertoire '.$cheminclient);
                // Note du fichier en erreur
                $raison = 'Echec sur la création du repertoire client.';
                $taberrorfile[$i] = array($result['name'],$raison);
              } 
              else 
              {
                $chemin_graphique = root_lien_image_client.$session->ClientId.DIRECTORY_SEPARATOR."graphique".DIRECTORY_SEPARATOR;
              }
            }
            
            if(!empty($chemin_graphique))
            {
              $nom_image = $session->DossierId.".png";
              $chemin_graphique = $this->view->baseUrl().DIRECTORY_SEPARATOR."fichier_client".DIRECTORY_SEPARATOR.$session->ClientId.DIRECTORY_SEPARATOR."graphique".DIRECTORY_SEPARATOR;
              // Display the graph
              $chemin_destination = root_doc_client.$session->ClientId.DIRECTORY_SEPARATOR."graphique".DIRECTORY_SEPARATOR.$nom_image;
              $graph->Stroke($chemin_destination);
              $graphique = $chemin_graphique.$nom_image;
            }
            
          }    
        }

      }
      $this->view->graphique = $graphique;
    }
    
    //Zend_debug::dump($session->info_graphique,' action creation = ');die;

    $this->_helper->layout->setLayout('protege_mineur');

  }
        
  public function refreshAction() {
      $registry = Zend_Registry::getInstance();
      $session=Zend_Registry::get('session');
      $logger = Zend_Registry::get('logger');
      $dbConfig = $registry->get('dbConfig');
      $mysqli = new mysqli($dbConfig->db->params->host,
                  $dbConfig->db->params->username,
                  $dbConfig->db->params->password,
                  $dbConfig->db->params->dbname)or die ('Error connecting to mysql: ' . mysqli_error($mysqli));
      $proc = "CALL PS_DosSynt_Check(@xml, ".$session->UserId.", ".$session->ClientId.", ".$session->DossierId.", null, 1);";
      $logger->debug('actualisation des informations page synthese = ' . $proc);
      $mysqli->multi_query($proc);
      //$this->view->title = "Synthèse générale";
      $this->indexAction();
  }


}


?>