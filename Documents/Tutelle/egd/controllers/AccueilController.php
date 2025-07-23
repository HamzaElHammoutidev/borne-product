<?php

/**
 * AccueilController
 *
 * @author
 * @version
 */

require_once 'Zend/Controller/Action.php';

class AccueilController extends Zend_Controller_Action
{
	// 2014-03-30 MCO : Refresh sur la page d'accueil
	// + créer fichier /application/views/scripts/accueil/refresh.phtml

	/* Afficher les erreurs */
	// public function preDispatch()
  //  {
  //      error_reporting(E_ALL);
  //      ini_set('display_errors', 1);
  //      $this->logger = Zend_Registry::get("logger");
  //      parent::preDispatch();
  //  }

	public function refreshAction()
	{
		$session= Zend_Registry::get('session');
		$logger= Zend_Registry::get('logger');

		$registry = Zend_Registry::getInstance();
		$dbConfig = $registry->get('dbConfig');
		$mysqli = new mysqli(	$dbConfig->db->params->host,
								$dbConfig->db->params->username,
								$dbConfig->db->params->password,
								$dbConfig->db->params->dbname)or die ('Error connecting to mysql: ' . mysqli_error($mysqli));
		$query = "CALL egd.`PS_AccueilRefresh`(0,".$session->ClientId.",0,".$session->UserId.")";
		$res = $mysqli->query($query);
		if (!$res)
			$logger->debug("Home refresh : erreur d'execution de la PS");
		$this->indexAction();
	}
	// 2014-03-30 MCO : END

	/**
	 * The default action - show the home page
	 */
	public function indexAction()
	{
		$session= Zend_Registry::get('session');
		$logger= Zend_Registry::get('logger');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();

		/** LPO fil d'ariane bug*/
		//ContextsManager::getInstance()->getCurrentContext()->set(0,'Accueil');
		ContextsManager::getInstance()->getCurrentContext()->setId('Accueil');
		// On enlève les variable de session contenant les liens vers les menus
		unset($session->actionEnCours);
		unset($session->nouvellesActions);
		unset($session->dossiers);
		unset($session->archives);
		unset($session->DossierId);
		unset($session->PersonneId);
		unset($session->PersonneProtegeeId);
		//unset($session->ActionName);

		// LCH 14/11/2013
    // On (ré)initialise le ProcessName au lieu de le supprimer afin de pouvoir l'utiliser dans les frm sans risque d'erreur
		// unset($session->ProcessName);
    $session->ProcessName = '';
    // FIN LCH 14/11/2013

	// SES 07/09/2022
	$session->ActionPrecedente = '';

		// LCH 30/11/2020
    // On initialise WkfPrcId et WkfActId afin de pouvoir les utiliser dans les frm sans risque d'erreur
    $session->WkfPrcId = 'Null';
    $session->WkfActId = 'Null';
    // FIN LCH 30/11/2020

		$this->view->title = "Bienvenue";

		// BAB 2010-10-04 : Création du dossier fichier_client/ID ici, afin qu'il ne soit pas créé plus tard par tomcat.
		// Pour les droits, voir le umask dans suphp.conf
		$chemin_client = root_doc_client.$session->ClientId;
		if(!is_dir($chemin_client))
		{
			$logger->debug ( 'action : indexAction | controller : Accueil : Création du répertoire '.$chemin_client);
			$ret = mkdir($chemin_client);
			if(false === $ret)
			{
				$logger->err( 'action : indexAction | controller : Accueil : Echec de la création du répertoire '.$chemin_client);
				throw new Exception('Erreur dans la création de votre répertoire client.');
			}
		}

		// création des sous-répertoires "graphique" et "vignette".
		// (!) Pas de vérification que chemin_client existe car le test ci-dessus est bloqant.
		$chemin_graphique = $chemin_client.DIRECTORY_SEPARATOR.'graphique';
		if(!is_dir($chemin_graphique))
		{
			$logger->debug ( 'action : indexAction | controller : Accueil : Création du répertoire '.$chemin_graphique);
			$ret = mkdir($chemin_graphique);
			if(false === $ret)
			{
				$logger->err ( 'action : indexAction | controller : Accueil : Echec de la création du répertoire '.$chemin_graphique);
				throw new Exception('Erreur dans la création de votre répertoire "graphique".');
			}
		}

		$chemin_vignette = $chemin_client.DIRECTORY_SEPARATOR.'vignette';
		if(!is_dir($chemin_vignette))
		{
			$logger->debug ( 'action : indexAction | controller : Accueil : Création du répertoire '.$chemin_vignette);
			$ret = mkdir($chemin_vignette);
			if(false === $ret)
			{
				$logger->err ( 'action : indexAction | controller : Accueil : Echec de la création du répertoire '.$chemin_vignette);
				throw new Exception('Erreur dans la création de votre répertoire "vignette".');
			}
		}
		// BAB : fin création dossiers client
    // YBA 09-04-2020 : Publipostage
    $session->TypeEnvoi        = '';
    $session->Affranchissement = '';
    $session->Couleur          = '';
    if(!isset($session->ctxDcCourrierEmisPubliPostDestFiltre))  	$session->ctxDcCourrierEmisPubliPostDestFiltre 		= '||';       // TypeEnvoi|Categorie|Denomination
    if(!isset($session->ctxDcCourrierEmisPubliPostPJFiltre))    	$session->ctxDcCourrierEmisPubliPostPJFiltre   		= '||||||||'; // Dossier|Type|Nature|Intitule|DateMin|DateMax|Contrat|Correspondant|Bien

    if(!isset($session->ctxDcCourrierEmisChoixPJFiltre))        	$session->ctxDcCourrierEmisChoixPJFiltre       		= '||||||||'; // Dossier|Type|Nature|Intitule|DateMin|DateMax|Contrat|Correspondant|Bien

    if(!isset($session->ctxcfgUsrDoc_Directe_CreateMultiFiltre))	$session->ctxcfgUsrDoc_Directe_CreateMultiFiltre	= '||||||||'; // Dossier|Type|Nature|Intitule|DateMin|DateMax|Contrat|Correspondant|Bien

	if(!isset($session->ctxDcRpChapitreChoixPJFiltre))        	$session->ctxDcRpChapitreChoixPJFiltre       		= '||||||||'; // Dossier|Type|Nature|Intitule|DateMin|DateMax|Contrat|Correspondant|Bien

	if(!isset($session->ctxDcRpChapitreDateChoixPJFiltre))        	$session->ctxDcRpChapitreDateChoixPJFiltre       		= '||||||||'; // Dossier|Type|Nature|Intitule|DateMin|DateMax|Contrat|Correspondant|Bien

		if(!isset($session->ctxMail))
		{ $requete = "SELECT FIND_IN_SET('Mail',ifnull('".$session->Options."',''))>0 AS 'Option'";
			$logger->debug('AccueilController : la requête suivante va être exécutée : '.$requete);
			$result = $db->fetchAll($requete);
			$session->ctxMail   = $result[0]['Option'];
		}

	  // SES 05-03-2018 : variable pour l'option SIGN_VAL
	  if(isset($session->ctxSignVal))  $session->ctxSignVal = '';
    // LCH 06-06-2016 : test de l'option AGDMSG
    //if(!isset($session->ctxAgdmsg))  if(strpos($session->Options, "AGDMSG")>0) $session->ctxAgdmsg = 1;
		if(!isset($session->ctxAgdmsg))
		{ $requete = "SELECT FIND_IN_SET('AGDMSG',ifnull('".$session->Options."',''))>0 AS 'Option'";
			$logger->debug('AccueilController : la requête suivante va être exécutée : '.$requete);
			$result = $db->fetchAll($requete);
			$session->ctxAgdmsg   = $result[0]['Option'];
		}

    // SES 20-11-2017 : test de l'option MAIL_MP
    //if(!isset($session->ctxMailMp))  if(strpos($session->Options, "MAIL_MP")>0) $session->ctxMailMp = 1;
		if(!isset($session->ctxMailMp))
		{ $requete = "SELECT FIND_IN_SET('MAIL_MP',ifnull('".$session->Options."',''))>0 AS 'Option'";
			$logger->debug('AccueilController : la requête suivante va être exécutée : '.$requete);
			$result = $db->fetchAll($requete);
			$session->ctxMailMp   = $result[0]['Option'];
		}
  	// GBA 23-08-2018 : test de l'option PORTECLES
    //if(!isset($session->ctxPorteCles))  if(strpos($session->Options, "PORTECLE")>0) $session->ctxPorteCles = 1;
		if(!isset($session->ctxPorteCles))
		{ $requete = "SELECT FIND_IN_SET('PORTECLE',ifnull('".$session->Options."',''))>0 AS 'Option'";
			$logger->debug('AccueilController : la requête suivante va être exécutée : '.$requete);
			$result = $db->fetchAll($requete);
			$session->ctxPorteCles   = $result[0]['Option'];
		}

		//-- 24/03/2022 - On force le refresh des Options en session (pour Module courriers V2)
		if(isset($session->refreshOptions))
		{
			if($session->refreshOptions == 1){
				$requete = "SELECT ccl.Options FROM ecommerce.compte_client ccl WHERE ccl.ccl_id = ".$session->ClientId.";";
				$logger->debug('AccueilController : la requête suivante va être exécutée : '.$requete);
				$result = $db->fetchAll($requete);
				$session->Options  = $result[0]["Options"];
				$session->refreshOptions  = 0;

				// on refresh le menu
				$session->menu1 = $session->menu2 =  null;
				$this->addMenuInSession($session,$db);

				// on refresh le contexte
				//ContextsManager::getInstance()->getCurrentContext()->set(0,'Accueil');
			}
		}


    // LCH 20-04-2013 : initialisation et valeurs par défaut des variables de filtrage et tri des listes
    $DDeb = new DateTime(date("Y-m-d"));
    $DDeb->modify('1 month ago');
    if(!isset($session->ctxDate1mois))  $session->ctxDate1mois = $DDeb->format("Y-m-d");
    if(!isset($session->ctxDateToday))  $session->ctxDateToday = date("Y-m-d");
    if(!isset($session->ctxDateYesterday))  $session->ctxDateYesterday = date_format(date_create("yesterday"),"Y-m-d");
    if(!isset($session->ctxDateDebSemaine))  $session->ctxDateDebSemaine = date_format(date_create("Monday this week"),"Y-m-d");

    if(!isset($session->FiltreName))  $session->FiltreName = '';
	if(!isset($session->FiltreName_sqlString))  $session->FiltreName_sqlString = '';

	// SES 14-04-2021 : act_DcDocRecus_RechercheResult
    if(!isset($session->ctxActDcDocRecusRecherche))  $session->ctxActDcDocRecusRecherche = '';
	if(!isset($session->ctxActDcDocRecusRecherche_sqlString))  $session->ctxActDcDocRecusRecherche_sqlString = '';

	// MAN 15-04-2021 : act_DcCourrierEmis_RechercheResult
    if(!isset($session->ctxActDcCourrierEmisRecherche))  $session->ctxActDcCourrierEmisRecherche = '';
	if(!isset($session->ctxActDcCourrierEmisRecherche_sqlString))  $session->ctxActDcCourrierEmisRecherche_sqlString = '';

	// MAN 20-04-2021 : act_AssTr_EcGenerique_Recherche
    if(!isset($session->ctxActAssTrEcGeneriqueRecherche))  $session->ctxActAssTrEcGeneriqueRecherche = '';
	if(!isset($session->ctxActAssTrEcGeneriqueRecherche_sqlString))  $session->ctxActAssTrEcGeneriqueRecherche_sqlString = '';

	// MAN 22-04-2021 : act_EcGenerique_Recherche
    if(!isset($session->ctxActEcGeneriqueRecherche))  $session->ctxActEcGeneriqueRecherche = '';
	if(!isset($session->ctxActEcGeneriqueRecherche_sqlString))  $session->ctxActEcGeneriqueRecherche_sqlString = '';

	// MAN 19-04-2021 : act_frm_TiersPriveRechercheResult
    if(!isset($session->ctxActPeProcheRecherche))  $session->ctxActPeProcheRecherche = '';
	if(!isset($session->ctxActPeProcheRecherche_sqlString))  $session->ctxActPeProcheRecherche_sqlString = '';

	// MAN 19-04-2021 : act_frm_TiersPriveRechercheResult
    if(!isset($session->ctxActTiersPriveRecherche))  $session->ctxActTiersPriveRecherche = '';
	if(!isset($session->ctxActTiersPriveRecherche_sqlString))  $session->ctxActTiersPriveRecherche_sqlString = '';

    //if(!isset($session->ctxActAssTrBpTacheDocListFiltre))  $session->ctxActAssTrBpTacheDocListFiltre = '|'.$session->UserId.'|NonTraite|'.$session->ctxDate1mois.'|'.$session->ctxDateToday;
    if(!isset($session->ctxActAssTrBpTacheDocListTri))  $session->ctxActAssTrBpTacheDocListTri = '';

    if(!isset($session->ctxActBpTacheDocCRTri))   $session->ctxActBpTacheDocCRTri = '';

    // LCH 01-07-2013 : act_AssCpta_AAffecter
    if(!isset($session->ctxActAssCptaAAffecterFiltre))  $session->ctxActAssCptaAAffecterFiltre = '|'.$session->UserId;
    if(!isset($session->ctxActAssCptaAAffecterTri))  $session->ctxActAssCptaAAffecterTri = '';
    // LCH 04-02-2017 : act_AssCpta_MultiVirt
	if(!isset($session->ctxActAssCptaMultiVirtFiltre))  $session->ctxActAssCptaMultiVirtFiltre = '|'.$session->UserId.'|ObGenerique|ObAssurRCMP';
    if(!isset($session->ctxActAssCptaMultiVirtTri))  $session->ctxActAssCptaMultiVirtTri = '';
 	// MAN 05-01-2022 : Initialisation des filtres lors du premier appel
	if(!isset($session->ctxActAssCptaMultiVirtFiltre_sqlStringInit)){
    $requete = "SELECT CleanChevrons(fn_Cpta_ExtractStringToSQL('frm_AssCpta_MultiVirt_filtre', '".$session->ctxActAssCptaMultiVirtFiltre."')) AS Filtre_sqlString";
	$logger->debug('AccueilController : '.$requete);
	$result = $db->fetchAll($requete);
	$session->ctxActAssCptaMultiVirtFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
    }
	$session->ctxActAssCptaMultiVirtFiltre_sqlString = $session->ctxActAssCptaMultiVirtFiltre_sqlStringInit;

	// MAN 05-01-2022 : Initialisation des filtres lors du premier appel
	if(!isset($session->ctxActAssCptaMultiVirtFiltreHaving_sqlStringInit)){
    $requete = "SELECT CleanChevrons(fn_Cpta_ExtractStringToSQL('frm_AssCpta_MultiVirt_filtre_Having', '".$session->ctxActAssCptaMultiVirtFiltre."')) AS Filtre_sqlString";
	$logger->debug('AccueilController : '.$requete);
	$result = $db->fetchAll($requete);
	$session->ctxActAssCptaMultiVirtFiltreHaving_sqlStringInit = $result[0]['Filtre_sqlString'];
    }
	$session->ctxActAssCptaMultiVirtFiltreHaving_sqlString = $session->ctxActAssCptaMultiVirtFiltreHaving_sqlStringInit;
	// LCH 03-07-2014 : act_AssCon_Contribution_List
    if(!isset($session->ctxActAssConContributionListFiltre))  $session->ctxActAssConContributionListFiltre = '|'.$session->UserId.'||3ans';
    if(!isset($session->ctxActAssConContributionListTri))  $session->ctxActAssConContributionListTri = '';
	// MAN 05-01-2022 : Initialisation des filtres lors du premier appel
	if(!isset($session->ctxActAssConContributionListFiltre_sqlStringInit)){
    $requete = "SELECT CleanChevrons(fn_Cpta_ExtractStringToSQL('frm_AssCon_Contribution_List_filtre', '".$session->ctxActAssConContributionListFiltre."')) AS Filtre_sqlString";
	$logger->debug('AccueilController : '.$requete);
	$result = $db->fetchAll($requete);
	$session->ctxActAssConContributionListFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
    }
	$session->ctxActAssConContributionListFiltre_sqlString = $session->ctxActAssConContributionListFiltre_sqlStringInit;

	if(!isset($session->ctxActAssConContributionListFiltreCount_sqlStringInit)){
    $requete = "SELECT CleanChevrons(fn_Cpta_ExtractStringToSQL('frm_AssCon_Contribution_List_filtre_Count', '".$session->ctxActAssConContributionListFiltre."')) AS Filtre_sqlString";
	$logger->debug('AccueilController : '.$requete);
	$result = $db->fetchAll($requete);
	$session->ctxActAssConContributionListFiltreCount_sqlStringInit = $result[0]['Filtre_sqlString'];
    }
	$session->ctxActAssConContributionListFiltreCount_sqlString = $session->ctxActAssConContributionListFiltreCount_sqlStringInit;

    // LCH 19-08-2014 : act_AssCon_Facture_List
    if(!isset($session->ctxActAssConFactureListFiltre))  $session->ctxActAssConFactureListFiltre = '|'.$session->UserId.'||||||||||';
    if(!isset($session->ctxActAssConFactureListTri))  $session->ctxActAssConFactureListTri = '';
	// MAN 05-01-2022 : Initialisation des filtres lors du premier appel
	if(!isset($session->ctxActAssConFactureListFiltre_sqlStringInit)){
    $requete = "SELECT CleanChevrons(fn_Cpta_ExtractStringToSQL('frm_AssCon_Facture_List_filtre', '".$session->ctxActAssConFactureListFiltre."')) AS Filtre_sqlString";
	$logger->debug('AccueilController : '.$requete);
	$result = $db->fetchAll($requete);
	$session->ctxActAssConFactureListFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
    }
	$session->ctxActAssConFactureListFiltre_sqlString = $session->ctxActAssConFactureListFiltre_sqlStringInit;
	// DKH 14/06/2023:
	if(!isset($session->ctxAssTrFactAssietteListFiltre))  $session->ctxAssTrFactAssietteListFiltre = '|'.$session->UserId.'||||||||||';
	if(!isset($session->ctxAssTrFactAssietteListFiltre_sqlStringInit)){
    $requete = "SELECT CleanChevrons(fn_Cpta_ExtractStringToSQL('frm_AssCon_Facture_List_filtre', '".$session->ctxAssTrFactAssietteListFiltre."')) AS Filtre_sqlString";
	$logger->debug('AccueilController : '.$requete);
	$result = $db->fetchAll($requete);
	$session->ctxAssTrFactAssietteListFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
    }
	$session->ctxAssTrFactAssietteListFiltre_sqlString = $session->ctxAssTrFactAssietteListFiltre_sqlStringInit;
	// FIN DKH

    // LCH 19-08-2014 : act_AssCon_FlRegler
    if(!isset($session->ctxActAssConFlReglerFiltre))  $session->ctxActAssConFlReglerFiltre = '|'.$session->UserId.'|'.date('Y').'|'.date('m').'|'.date('m').'|EncaisstMJPM|VirtEbicsOk';
    if(!isset($session->ctxActAssConFlReglerTri))  $session->ctxActAssConFlReglerTri = '';
	// MAN 05-01-2022 : Initialisation des filtres lors du premier appel
	if(!isset($session->ctxActAssConFlReglerFiltre_sqlStringInit)){
    $requete = "SELECT CleanChevrons(fn_Cpta_ExtractStringToSQL('frm_AssCon_ReglerMultiMP_filtre', '".$session->ctxActAssConFlReglerFiltre."')) AS Filtre_sqlString";
	$logger->debug('AccueilController : '.$requete);
	$result = $db->fetchAll($requete);
	$session->ctxActAssConFlReglerFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
    }
	$session->ctxActAssConFlReglerFiltre_sqlString = $session->ctxActAssConFlReglerFiltre_sqlStringInit;

	if(!isset($session->ctxActAssConFlReglerFiltreHavingTmp_sqlStringInit)){
    $requete = "SELECT CleanChevrons(fn_Cpta_ExtractStringToSQL('frm_AssCon_ReglerMultiMP_filtre_HavingTmp', '".$session->ctxActAssConFlReglerFiltre."')) AS Filtre_sqlString";
	$logger->debug('AccueilController : '.$requete);
	$result = $db->fetchAll($requete);
	$session->ctxActAssConFlReglerFiltreHavingTmp_sqlStringInit = $result[0]['Filtre_sqlString'];
    }
	$session->ctxActAssConFlReglerFiltreHavingTmp_sqlString = $session->ctxActAssConFlReglerFiltreHavingTmp_sqlStringInit;


	if(!isset($session->ctxActAssConFlReglerFiltreHavingGlobal_sqlStringInit)){
    $requete = "SELECT CleanChevrons(fn_Cpta_ExtractStringToSQL('frm_AssCon_ReglerMultiMP_filtre_HavingGlobal', '".$session->ctxActAssConFlReglerFiltre."')) AS Filtre_sqlString";
	$logger->debug('AccueilController : '.$requete);
	$result = $db->fetchAll($requete);
	$session->ctxActAssConFlReglerFiltreHavingGlobal_sqlStringInit = $result[0]['Filtre_sqlString'];
    }
	$session->ctxActAssConFlReglerFiltreHavingGlobal_sqlString = $session->ctxActAssConFlReglerFiltreHavingGlobal_sqlStringInit;

    // LCH 19-09-2014 : act_AssTr_BpTacheSynt_List
    if(!isset($session->ctxActAssTrBpTacheSyntListFiltre))  $session->ctxActAssTrBpTacheSyntListFiltre = '|'.$session->UserId;
    if(!isset($session->ctxActAssTrBpTacheSyntListTri))  $session->ctxActAssTrBpTacheSyntListTri = '';
    // MAN 04-05-2021 : act_AssTr_BpTacheSynt_List
	if(!isset($session->ctxActAssTrBpTacheSyntListFiltre_sqlString))  $session->ctxActAssTrBpTacheSyntListFiltre_sqlString = '';
    // LCH 21-06-2013 : act_AssTr_CpSyntBalMens_List
    if(!isset($session->ctxActAssTrCpSyntBalMensListFiltre))  $session->ctxActAssTrCpSyntBalMensListFiltre = '|'.$session->UserId;
    if(!isset($session->ctxActAssTrCpSyntBalMensListTri))  $session->ctxActAssTrCpSyntBalMensListTri = '';
    // LCH 10-02-2015 : act_CliStatDDCS_xxx
    if(!isset($session->ctxActCliStatDDCSFiltre))  $session->ctxActCliStatDDCSFiltre = date('Y');
    if(!isset($session->ctxActCliStatDDCSTri))  $session->ctxActCliStatDDCSTri = '';
    // LCH 21-05-2016 : act_BpAgdEntree_xxx
    if(!isset($session->ctxMonAgenda))
    { $requete = "SELECT Id
                    FROM bp_agenda
                    WHERE fkClient=".$session->ClientId."
                      AND fkUserOwner=".$session->UserId."
                      AND topSuppr=0
                    ORDER BY topDef DESC LIMIT 1";
      $logger->debug('AccueilController : la requête suivante va être exécutée : '.$requete);
      $result = $db->fetchAll($requete);
      $session->ctxMonAgenda = $result[0]['Id'];
    }

	    if(!isset($_SESSION["Heuredeconex"]))
    {
        $requete = "
        SELECT hu.DTFin as DTFin
          FROM peusers p
          JOIN hab_user_connexion hu
            ON hu.fkClient = p.fkClient
            AND hu.fkUser IN (0,p.jos_users_id)
            AND hu.fkProfil IN (0,p.fkProfil)
            AND hu.TopActif = 1
            AND FIND_IN_SET(DAYOFWEEK(NOW())-1,hu.Jours)
          WHERE p.fkClient = ".$session->ClientId."
          AND p.jos_users_id = ".$session->UserId."
          ORDER BY hu.fkUser DESC, hu.fkProfil DESC, hu.fkClient DESC LIMIT 1";

        $logger->debug('AccueilController : la requête suivante va être exécutée : '.$requete);
        $result = $db->fetchAll($requete);
        $_SESSION["Heuredeconex"] = $result[0]['DTFin'];
    }


    if(!isset($session->ctxActBpAgdEntreeFiltre))  $session->ctxActBpAgdEntreeFiltre = $session->ctxMonAgenda.'|'.$session->ctxDateToday;
    if(!isset($session->ctxActBpAgdEntreeListJourFiltre)) $session->ctxActBpAgdEntreeListJourFiltre = $session->ctxDateToday;
	if(!isset($session->ctxActCliSuivActivAASyntListTri))  $session->ctxActCliSuivActivAASyntListTri = '';
    // MAN 04-05-2021 : act_CliSuivActivAASynt_List
	if(!isset($session->ctxActCliSuivActivAASyntListFiltre)){
		$requete = "SELECT CleanChevrons(fn_Misc_ExtractStringToSQL('frm_CliSuivActivAASynt_List_filtre', '|".$session->UserId."')) AS Filtre_sqlString";
		$result = $db->fetchAll($requete);
		$session->ctxActCliSuivActivAASyntListFiltre = '|'.$session->UserId;
		if(!isset($session->ctxActCliSuivActivAASyntListFiltre_sqlString))  $session->ctxActCliSuivActivAASyntListFiltre_sqlString = $result[0]['Filtre_sqlString'];
    }

    // YBA 02-05-2019 : act_BpCptr_List
	$sqlFkGroupe 		= "SELECT IFNULL(grp_id,'-1') AS fkGroupeId FROM peusers WHERE fkClient=".$session->ClientId." AND jos_users_id=".$session->UserId.";";
    $logger->debug('AccueilController : la requête suivante va être exécutée : '.$sqlFkGroupe);
    $res 				= $db->fetchAll($sqlFkGroupe);
    $session->GroupeId 	= $res[0]["fkGroupeId"];
	//if(!isset($session->ctxActBpCptrListEquipesFiltre))  	$session->ctxActBpCptrListEquipesFiltre 	= $session->GroupeId.'||';								//	'-1||';		// fkEquipe|fkTypGprCptr|fkTypCptr
	//if(!isset($session->ctxActBpCptrListUsersFiltre))  	$session->ctxActBpCptrListUsersFiltre 		= $session->GroupeId.'|'.$session->UserId.'|-1||';		//	'-1|-1|||';								// fkEquipe|fkUser|fkFonction|fkTypGprCptr|fkTypCptr
	//if(!isset($session->ctxActBpCptrListDossiersFiltre))  $session->ctxActBpCptrListDossiersFiltre 	= $session->GroupeId.'|'.$session->UserId.'|-1|-1||';	//	'-1|-1|-1|-1||';					// fkEquipe|fkUser|fkFonction|fkDossier|fkTypGprCptr|fkTypCptr

	// YBA 29-08-2024 : Variable de filtre de frm_BpCptr_Equipes_List.xml
	if(!isset($session->ctxActBpCptrListEquipesFiltre)){	// fkEquipe|fkTypGprCptr|fkTypCptr
		$requete 	= "SELECT CONCAT('".$session->GroupeId."||') AS Filtre
						, CleanChevrons(fn_BpCptr_ExtractStringToSQL('frm_BpCptr_Equipes_List_Filtre_1',".$session->ClientId.", CONCAT('".$session->GroupeId."||'))) AS Filtre_1_sqlString
						, CleanChevrons(fn_BpCptr_ExtractStringToSQL('frm_BpCptr_Equipes_List_Filtre_2',".$session->ClientId.", CONCAT('".$session->GroupeId."||'))) AS Filtre_2_sqlString";
		$logger->debug('AccueilController : YBA : '.$requete);
		$result 	= $db->fetchAll($requete);
		$session->ctxActBpCptrListEquipesFiltre 					= $result[0]['Filtre'];
		$session->ctxActBpCptrListEquipesFiltreInit 				= $result[0]['Filtre'];
		$session->ctxActBpCptrListEquipesFiltre_1_sqlString 		= $result[0]['Filtre_1_sqlString'];
		$session->ctxActBpCptrListEquipesFiltre_1_sqlStringInit 	= $result[0]['Filtre_1_sqlString'];		
		$session->ctxActBpCptrListEquipesFiltre_2_sqlString 		= $result[0]['Filtre_2_sqlString'];
		$session->ctxActBpCptrListEquipesFiltre_2_sqlStringInit 	= $result[0]['Filtre_2_sqlString'];		
	}
	// YBA 29-08-2024 : Variable de filtre de frm_BpCptr_Users_List.xml
	if(!isset($session->ctxActBpCptrListUsersFiltre)){	// fkEquipe|fkUser|fkFonction|fkTypGprCptr|fkTypCptr
		$requete 	= "SELECT CONCAT('".$session->GroupeId."|".$session->UserId."|-1||') AS Filtre
						, CleanChevrons(fn_BpCptr_ExtractStringToSQL('frm_BpCptr_Users_List_Filtre_1',".$session->ClientId.", CONCAT('".$session->GroupeId."|".$session->UserId."|-1||'))) AS Filtre_1_sqlString
						, CleanChevrons(fn_BpCptr_ExtractStringToSQL('frm_BpCptr_Users_List_Filtre_2',".$session->ClientId.", CONCAT('".$session->GroupeId."|".$session->UserId."|-1||'))) AS Filtre_2_sqlString
						, CleanChevrons(fn_BpCptr_ExtractStringToSQL('frm_BpCptr_Users_List_Filtre_3',".$session->ClientId.", CONCAT('".$session->GroupeId."|".$session->UserId."|-1||'))) AS Filtre_3_sqlString
						, CleanChevrons(fn_BpCptr_ExtractStringToSQL('frm_BpCptr_Users_List_Filtre_4',".$session->ClientId.", CONCAT('".$session->GroupeId."|".$session->UserId."|-1||'))) AS Filtre_4_sqlString";
		$logger->debug('AccueilController : YBA : '.$requete);
		$result 	= $db->fetchAll($requete);
		$session->ctxActBpCptrListUsersFiltre 	= $result[0]['Filtre'];
		$session->ctxActBpCptrListUsersFiltreInit = $session->ctxActBpCptrListUsersFiltre;
		$session->ctxActBpCptrListUsersFiltre_1_sqlString 		= $result[0]['Filtre_1_sqlString'];
		$session->ctxActBpCptrListUsersFiltre_1_sqlStringInit 	= $result[0]['Filtre_1_sqlString'];
		$session->ctxActBpCptrListUsersFiltre_2_sqlString 		= $result[0]['Filtre_2_sqlString'];
		$session->ctxActBpCptrListUsersFiltre_2_sqlStringInit 	= $result[0]['Filtre_2_sqlString'];
		$session->ctxActBpCptrListUsersFiltre_3_sqlString 		= $result[0]['Filtre_3_sqlString'];
		$session->ctxActBpCptrListUsersFiltre_3_sqlStringInit 	= $result[0]['Filtre_3_sqlString'];
		$session->ctxActBpCptrListUsersFiltre_4_sqlString 		= $result[0]['Filtre_4_sqlString'];
		$session->ctxActBpCptrListUsersFiltre_4_sqlStringInit 	= $result[0]['Filtre_4_sqlString'];
	}
	// YBA 29-08-2024 : Variable de filtre de frm_BpCptr_Dossiers_List.xml
	if(!isset($session->ctxActBpCptrListDossiersFiltre)){	// fkEquipe|fkUser|fkFonction|fkDossier|fkTypGprCptr|fkTypCptr
		$requete 	= "SELECT CONCAT('".$session->GroupeId."||') AS Filtre
						, CleanChevrons(fn_BpCptr_ExtractStringToSQL('frm_BpCptr_Dossiers_List_Filtre',".$session->ClientId.", CONCAT('".$session->GroupeId."|".$session->UserId."|-1|-1||'))) AS Filtre_sqlString";
		$logger->debug('AccueilController : YBA : '.$requete);
		$result 	= $db->fetchAll($requete);
		$session->ctxActBpCptrListDossiersFiltre 				= $result[0]['Filtre'];
		$session->ctxActBpCptrListDossiersFiltre_sqlString 		= $result[0]['Filtre_sqlString'];	
	}
	 
	  // YBA 20-06-2019 : act_AssTr_DossAbsSecuriteSociale_List
    if(!isset($session->UserTuteurId))  		$session->UserTuteurId 		= ''; // => A enlever completement
	  if(!isset($session->ctxActDossiersSansNIRListFiltre))  						$session->ctxActDossiersSansNIRListFiltre 						= $session->GroupeId.'|'.$session->UserId.'|'; 				//'-1|-1|'; 		// fkEquipe|fkUser|fkRole
		// YBA 15-10-2019 : act_GesBanqueAnomalie_List
	  if(!isset($session->ctxActCpteBanqueSoldeBancaireKOListFiltre))  	$session->ctxActCpteBanqueSoldeBancaireKOListFiltre 	= $session->GroupeId.'|'.$session->UserId.'||-1'; 		//'-1|-1||-1'; 	// fkEquipe|fkUser|fkRole|fkDossier
		// YBA 15-10-2019 : act_AssTr_DossAbsAssurance_MRH_List
	  if(!isset($session->ctxActDossiersSansMRHListFiltre))  						$session->ctxActDossiersSansMRHListFiltre 						= $session->GroupeId.'|'.$session->UserId.'|'; 				//'-1|-1||-1'; 	// fkEquipe|fkUser|fkRole|fkDossier
		// YBA 15-10-2019 : act_AssTr_DossAbsAssurance_RC_List
		if(!isset($session->ctxActDossiersSansRCListFiltre))  						$session->ctxActDossiersSansRCListFiltre 							= $session->GroupeId.'|'.$session->UserId.'|'; 				//'-1|-1|'; 		// fkEquipe|fkUser|fkRole
		// YBA 15-10-2019 : act_AssTr_DossAbsAssurance_PNO_List
	  if(!isset($session->ctxActDossiersSansPNOListFiltre))  						$session->ctxActDossiersSansPNOListFiltre 						= $session->GroupeId.'|'.$session->UserId.'|'; 				//'-1|-1||-1'; 	// fkEquipe|fkUser|fkRole|fkDossier
		// YBA 01-07-2019 : act_DossiersAvecComptesAvecSoldeMin %SESSION_GroupeId%|%SESSION_UserId%||-1
	  if(!isset($session->ctxActCpteBanqueSoldeMinListFiltre))  				$session->ctxActCpteBanqueSoldeMinListFiltre 					= $session->GroupeId.'|'.$session->UserId.'||-1'; 		//'-1|-1||-1'; 	// fkEquipe|fkUser|fkRole|fkDossier
		// YBA 05-10-2020 : act_frm_AssTr_ArgentVieNonUtilise_List %SESSION_GroupeId%|%SESSION_UserId%||-1
	  if(!isset($session->ctxActCpteBanqueArgentVieNonUtiliseListFiltre)) $session->ctxActCpteBanqueArgentVieNonUtiliseListFiltre = $session->GroupeId.'|'.$session->UserId.'||-1'; //'-1|-1||-1'; 	// fkEquipe|fkUser|fkRole|fkDossier


		/*if(!isset($session->seuilDossiersAvecComptesAvecSoldeMin))
    { //$sqlDossiersAvecComptesAvecSoldeMin = "SELECT ValeurPreference_v3('".$session->UserId."', '".$session->ClientId."', '".$session->EntiteId."', '".$session->DossierId."','CpteBanqueSoldeMin','STD') AS Seuil;";
      $sqlDossiersAvecComptesAvecSoldeMin = "SELECT ValeurPreference_v3('".$session->UserId."', '".$session->ClientId."', 0, 0,'CpteBanqueSoldeMin','STD') AS Seuil;";
      $logger->debug('AccueilController : la requête suivante va être exécutée : '.$sqlDossiersAvecComptesAvecSoldeMin);
      $res = $db->fetchAll($sqlDossiersAvecComptesAvecSoldeMin);
      $session->seuilDossiersAvecComptesAvecSoldeMin = $res[0]['Seuil'];
    }*/
		// YBA 01-07-2019 : act_DossiersAvecComptesAvecSoldeMax
	  if(!isset($session->ctxActCpteBanqueSoldeMaxListFiltre))  				$session->ctxActCpteBanqueSoldeMaxListFiltre 					= $session->GroupeId.'|'.$session->UserId.'||-1'; //'-1|-1||-1'; 	// fkEquipe|fkUser|fkRole|fkDossier
		/*if(!isset($session->seuilDossiersAvecComptesAvecSoldeMax))
    { //$sqlDossiersAvecComptesAvecSoldeMax = "SELECT ValeurPreference_v3('".$session->UserId."', '".$session->ClientId."', '".$session->EntiteId."', '".$session->DossierId."','CpteBanqueSoldeMax','STD') AS Seuil;";
      $sqlDossiersAvecComptesAvecSoldeMax = "SELECT ValeurPreference_v3('".$session->UserId."', '".$session->ClientId."', 0, 0,'CpteBanqueSoldeMax','STD') AS Seuil;";
      $logger->debug('AccueilController : la requête suivante va être exécutée : '.$sqlDossiersAvecComptesAvecSoldeMax);
      $res = $db->fetchAll($sqlDossiersAvecComptesAvecSoldeMax);
      $session->seuilDossiersAvecComptesAvecSoldeMax = $res[0]['Seuil'];
    }*/

		// YBA 16-03-2020 : act_AssTr_DcCourrierEmis_ValidationMAIL
		// if(!isset($session->ctxActAssTrDcCourrierEmisValidationMAILFiltre)) $session->ctxActAssTrDcCourrierEmisValidationMAILFiltre = '-1|-1|-1|-1|-1'; //.$session->UserId; // typeEnvoi|fkRedacteur|fkSignataire|fkEntite|fkEnCharge
    if(!isset($session->ctxActAssTrDcCourrierEmisValidationMAILFiltre)){
		  $requete = "SELECT PrPrefEcranFiltre_GetFiltre(IF('".$session->ClientId."'='',0,'".$session->ClientId."'), IF('".$session->DossierId."'='',0,'".$session->DossierId."'), IF('".$session->UserId."'='',0,'".$session->UserId."'), 'AssTr_DcCourrierEmis_ValidationMAIL') AS Filtre";
			$logger->debug('AccueilController : la requête suivante va être exécutée : '.$requete);
			$result = $db->fetchAll($requete);
			$session->ctxActAssTrDcCourrierEmisValidationMAILFiltre = $result[0]['Filtre'];
    }
		if(!isset($session->ctxActAssTrDcCourrierEmisValidationMAILFiltreInit)) $session->ctxActAssTrDcCourrierEmisValidationMAILFiltreInit = $session->ctxActAssTrDcCourrierEmisValidationMAILFiltre;

		// YBA 24-05-2019 : act_AssTr_DcCourrierEmis_Cpt_ValidationMAIL
    if(!isset($session->EntiteId_Mail))  					$session->EntiteId_Mail 		= '0';
	  if(!isset($session->ctxActDcCourrierEmisListFiltre))  						$session->ctxActDcCourrierEmisListFiltre 							= $session->GroupeId.'|'.$session->UserId.'||-1'; //'-1|-1||-1'; 	// fkEquipe|fkUser|fkRole|fkDossier
		// YBA 17-10-2019 : act_MsgMailIn_NonLus_ListMAIL_MP
		if(!isset($session->ctxActMsgMailInNonLusListFiltre))   						$session->ctxActMsgMailInNonLusListFiltre 						= $session->GroupeId.'|'.$session->UserId.'||-1'; //'-1|-1||-1'; 	// fkEquipe|fkUser|fkRole|fkDossier

		// YBA 21-10-2020 : act_AssTr_DossiersCRGAEnvoyer_List %SESSION_GroupeId%|%SESSION_UserId%||-1
	  if(!isset($session->ctxActDossiersCRGAEnvoyerListFiltre))        $session->ctxActDossiersCRGAEnvoyerListFiltre          = $session->GroupeId.'|'.$session->UserId.'||-1'; //'-1|-1||-1'; 	    // fkEquipe|fkUser|fkRole|fkDossier

		// YBA 08-01-2021 : act_AssTR_DossRenouvellementMesure
		if(!isset($session->ctxActDossRenouvellementMesureFiltre))  	$session->ctxActDossRenouvellementMesureFiltre   = $session->GroupeId.'|'.$session->UserId.'||'; 		//'-1|-1||'; 		// fkEquipe|fkUser|fkRole|fkTypeChecklistDetail

		// YBA 22-01-2020 : act_AssTr_DossContratASH_List %SESSION_GroupeId%|%SESSION_UserId%||-1|
		if(!isset($session->ctxActDossContratASHFiltre))              $session->ctxActDossContratASHFiltre             = $session->GroupeId.'|'.$session->UserId.'||-1|'; //'-1|-1||'; 	    // fkEquipe|fkUser|fkRole|fkDossier|intituleAdresse

		// YBA 03-11-2020 : act_frm_BpCptr_Exclusion_List
		if(!isset($session->ctxActBpCptrListExclusionFiltre))  		$session->ctxActBpCptrListExclusionFiltre 	= $session->GroupeId.'|'.$session->UserId.'||-1|||';	                    //	'-1|-1||-1||';	// fkEquipe|fkUser|fkRole|fkDossier|fkTypGprCptr|fkTypCptr|fkTypeChecklistDetail

		// YBA 19-11-2020 : act_BpCptr_Checklists
	  if(!isset($session->ctxActBpCptrChecklistsFiltre))  	    $session->ctxActBpCptrChecklistsFiltre 	    = $session->GroupeId.'||'; 													                //	'-1|';						// fkEquipe|fkTypCptr|fkTypeChecklistDetail

		// YBA 24-03-2020 : act_AssTR_ObASH
		if(!isset($session->ctxActAssTrObASHFiltre))  						$session->ctxActAssTrObASHFiltre 						= '-1|'.$session->UserId; 	                                        // fkEntite|fkUser

		// YBA 18-05-2021 : act_AssTR_DossSsPapIdentite
		if(!isset($session->ctxActDossSsPapIdentiteFiltre))  		  $session->ctxActDossSsPapIdentiteFiltre   	= $session->GroupeId.'|'.$session->UserId.'||-1|'; 			//'-1|-1||'; 		// fkEquipe|fkUser|fkRole|fkDossier|fkTypeChecklistDetail

		// YBA 18-05-2021 : act_AssTR_DossMesTermNonArch
		if(!isset($session->ctxActDossMesTermNonArchFiltre))  		$session->ctxActDossMesTermNonArchFiltre   	= $session->GroupeId.'|'.$session->UserId.'|'; 		//'-1|-1|'; 		// fkEquipe|fkUser|fkRole

		// YBA 22-07-2021 : act_AssTR_DossMesEnAnomalie
		if(!isset($session->ctxActDossMesEnAnomalieFiltre))  		  $session->ctxActDossMesEnAnomalieFiltre   	= $session->GroupeId.'|'.$session->UserId.'||-1|'; 		//'-1|-1||-1|'; 		// fkEquipe|fkUser|fkRole|fkDossier|fkTypeChecklistDetail


    // LCH 09-09-2014 : act_CliSuivActivMJPMSynt_List
    if(!isset($session->ctxActCliSuivActivMJPMSyntListFiltre))  $session->ctxActCliSuivActivMJPMSyntListFiltre = '|'.$session->UserId;
    if(!isset($session->ctxActCliSuivActivMJPMSyntListTri))  $session->ctxActCliSuivActivMJPMSyntListTri = '';
    // LCH 21-06-2013 : act_CpSyntBalMens_List
    if(!isset($session->ctxActCpSyntBalMensListFiltre))  $session->ctxActCpSyntBalMensListFiltre = '';
    if(!isset($session->ctxActCpSyntBalMensListTri))  $session->ctxActCpSyntBalMensListTri = '';
    // LCH 20-09-2014 : act_PeUser_List
    if(!isset($session->ctxActPeUserListFiltre))  $session->ctxActPeUserListFiltre = '';
    if(!isset($session->ctxActPeUserListTri))  $session->ctxActPeUserListTri = '';
    // LCH 20-05-2014 : act_SitAssiette_CreateMulti
    // if(!isset($session->ctxActSitAssietteCreateMultiFiltre))  $session->ctxActSitAssietteCreateMultiFiltre = '|'.$session->UserId.'||3ans';
    if(!isset($session->ctxActSitAssietteCreateMultiFiltre))  $session->ctxActSitAssietteCreateMultiFiltre = '|||3ans';
	// DKH 14/06/2023
	if(!isset($session->ctxActSitAssietteDeleteMultiFiltre))  $session->ctxActSitAssietteDeleteMultiFiltre = '||3ans';
	if(!isset($session->ctxActSitAssietteValidMultiFiltre))  $session->ctxActSitAssietteValidMultiFiltre = '||3ans';
	if(!isset($session->ctxActRessAssietteDeleteMultiFiltre))  $session->ctxActRessAssietteDeleteMultiFiltre = '|'.$session->UserId.'|||';
	if(!isset($session->ctxActRessAssietteValidMultiFiltre))  $session->ctxActRessAssietteValidMultiFiltre = '|'.$session->UserId.'|||';
	// fin DKH
	
	// DKH 31/10/2023: écran "HISTORIQUE DES MOUVEMENTS ADMINISTRATIFS" dans le menu tableau de bord
	if(!isset($session->ctxActAssTrHistoMvmtAdminFiltre)) $session->ctxActAssTrHistoMvmtAdminFiltre = date("Y").'||';
	if(!isset($session->ctxActAssTrHistoMvmtAdminFiltre_sqlString)) $session->ctxActAssTrHistoMvmtAdminFiltre_sqlString = 'AND YEAR(t.DEcheance)='.date("Y");
	// FIN DKH
    if(!isset($session->ctxActSitAssietteCreateMultiTri))  $session->ctxActSitAssietteCreateMultiTri = '';
    // LCH 10-09-2015 : act_VirementAValider_List
    if(!isset($session->ctxActVirementAValiderListFiltre))  $session->ctxActVirementAValiderListFiltre = '';
    if(!isset($session->ctxActVirementAValiderListTri))  $session->ctxActVirementAValiderListTri = '';
    // GBA 18-09-2015 : act_TiersPriveParNom_List
    if(!isset($session->ctxActTiersPriveParNomListFiltre))  $session->ctxActTiersPriveParNomListFiltre = 'NULL'; //permet que la requete basee sur le filtre ne retourne rien
    if(!isset($session->ctxActTiersPriveParNomListTri))  $session->ctxActTiersPriveParNomListTri = '';


    // LCH 03-11-2015 : Gestion de la saisie des destinataires pour la Messagerie
    if(!isset($session->ctxBpMsgDestinataires))  $session->ctxBpMsgDestinataires = '0';

	// YBA 25-07-2019 : act_MsgMailIn_All_ListMAIL_MP
	$session->ctxActMsgMailIn_All_ListMAIL_MPFiltre = '|' . $session->UserId . '|||0||';
	// BLE 12-04-2021 : Introduction de la génération dynamique de la clause WHERE (portant sur les filtres utilisateur)
	if(!isset($session->ctxActMsgMailIn_All_ListMAIL_MPFiltre_sqlStringInit)){
    $requete = "SELECT CleanChevrons(fn_MsgMailIn_ExtractStringToSQL('frm_MsgMailIn_All_ListMAIL_MP_Filtre', '".$session->ctxActMsgMailIn_All_ListMAIL_MPFiltre."')) AS Filtre_sqlString";
	$logger->debug('AccueilController : '.$requete);
	$result = $db->fetchAll($requete);
	$session->ctxActMsgMailIn_All_ListMAIL_MPFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
    }
	$session->ctxActMsgMailIn_All_ListMAIL_MPFiltre_sqlString = $session->ctxActMsgMailIn_All_ListMAIL_MPFiltre_sqlStringInit;

	if (!isset($session->ctxActMsgMailIn_DeleteMulti)) $session->ctxActMsgMailIn_DeleteMulti = '';

	// SES 05-08-2021 : act_DcMoCourrierEmis_ActionCollabora
	if (!isset($session->ctxActDcMoCourrierEmisActionCollabora)) $session->ctxActDcMoCourrierEmisActionCollabora = '';

	// BLE 04-06-2020 : act_AssTr_PeProtegeeToDelete_*
	if (!isset($session->ctxActAssTr_PeProtegeeToDeleteFiltre)) $session->ctxActAssTr_PeProtegeeToDeleteFiltre = '';
	if (!isset($session->ctxActAssTr_PeProtegeeToDelete_DeleteMulti)) $session->ctxActAssTr_PeProtegeeToDelete_DeleteMulti = '';

	// SES 04-06-2020 : act_AssTr_DcDocRecusToDelete_*
	if (!isset($session->ctxActAssTr_DcDocRecusToDeleteFiltre)) $session->ctxActAssTr_DcDocRecusToDeleteFiltre = '';
	if (!isset($session->ctxActAssTr_DcDocRecusToDelete_DeleteMulti)) $session->ctxActAssTr_DcDocRecusToDelete_DeleteMulti = '';

	// SES 04-06-2020 : act_AssTr_DcCourrierEmisToDelete_*
	if (!isset($session->ctxActAssTr_DcCourrierEmisToDeleteFiltre)) $session->ctxActAssTr_DcCourrierEmisToDeleteFiltre = '';
	if (!isset($session->ctxActAssTr_DcCourrierEmisToDelete_DeleteMulti)) $session->ctxActAssTr_DcCourrierEmisToDelete_DeleteMulti = '';

	if (!isset($session->ctxActAssTr_DcCourrierEmisToRestore_RestoreMulti)) $session->ctxActAssTr_DcCourrierEmisToRestore_RestoreMulti = '';
	// RBE 27-11-2023 : act_AssTr_DcDocRecusToRestore_*
	if (!isset($session->ctxActAssTr_DcDocRecusToRestore_RestoreMulti)) $session->ctxActAssTr_DcDocRecusToRestore_RestoreMulti = '';
	// RBE 27-11-2023 : act_AssTr_DcRapportToRestore_*
	if (!isset($session->ctxActAssTr_DcRapportToRestore_RestoreMulti)) $session->ctxActAssTr_DcRapportToRestore_RestoreMulti = '';
	// RBE 27-11-2023 : act_AssTr_MsgMailInToRestore_*
	if (!isset($session->ctxActAssTr_MsgMailInToRestoreFiltre)) $session->ctxActAssTr_MsgMailInToRestoreFiltre = '';
	if (!isset($session->ctxActAssTr_MsgMailInToRestore_RestoreMulti)) $session->ctxActAssTr_MsgMailInToRestore_RestoreMulti = '';
	if(!isset($session->ctxActAssTr_MsgMailInToRestoreFiltre_sqlStringInit)){
    $requete = "SELECT CleanChevrons(fn_MsgMailIn_ExtractStringToSQL('frm_AssTr_MsgMailInToRestore_Filtre', '".$session->ctxActAssTr_MsgMailInToRestoreFiltre."')) AS Filtre_sqlString";
		$logger->debug('AccueilController : '.$requete);
		$result = $db->fetchAll($requete);
		$session->ctxActAssTr_MsgMailInToRestoreFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
		$session->ctxActAssTr_MsgMailInToRestoreFiltre_sqlString = $session->ctxActAssTr_MsgMailInToRestoreFiltre_sqlStringInit;
	}
  //01-08-2024 : act_AssTr_DcCourrierEmisToRestore_Filtre
  if (!isset($session->ctxActAssTr_DcCourrierEmisToRestoreFiltre) OR !isset($session->ctxActAssTrDcCourrierEmisToRestoreFiltre_sqlString)) {
    $requete = "SELECT CONCAT('|', DATE_ADD(CURDATE(), INTERVAL -1 MONTH), '|', CURDATE()) AS Filtre
                  , CleanChevrons(fn_DcCourrierEmis_ExtractStringToSQL('frm_AssTr_DcCourrierEmisToRestore_Filtre', CONCAT('|', DATE_ADD(CURDATE(), INTERVAL -1 MONTH), '|', CURDATE()))) AS Filtre_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssTr_DcCourrierEmisToRestoreFiltre = $result[0]['Filtre'];
    $session->ctxActAssTr_DcCourrierEmisToRestoreFiltreInit = $result[0]['Filtre'];
    $session->ctxActAssTrDcCourrierEmisToRestoreFiltre_sqlString = $result[0]['Filtre_sqlString'];
    $session->ctxActAssTrDcCourrierEmisToRestoreFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
  }
  // 05-08-2024 : act_AssTr_DcDocRecusToRestore_Filtre
  if (!isset($session->ctxActAssTr_DcDocRecusToRestoreFiltre) OR !isset($session->ctxActAssTrDcDocRecusToRestoreFiltre_sqlString)) {
    $requete = "SELECT CONCAT(DATE_ADD(CURDATE(), INTERVAL -1 WEEK), '|', DATE_ADD(CURDATE(), INTERVAL 1 DAY)) AS Filtre
                  , CleanChevrons(fn_DcDocRecus_ExtractStringToSQL('frm_AssTr_DcDocRecusToRestore_Filtre', CONCAT(DATE_ADD(CURDATE(), INTERVAL -1 WEEK), '|', DATE_ADD(CURDATE(), INTERVAL 1 DAY)))) AS Filtre_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssTr_DcDocRecusToRestoreFiltre = $result[0]['Filtre'];
    $session->ctxActAssTr_DcDocRecusToRestoreFiltreInit = $result[0]['Filtre'];
    $session->ctxActAssTrDcDocRecusToRestoreFiltre_sqlString = $result[0]['Filtre_sqlString'];
    $session->ctxActAssTrDcDocRecusToRestoreFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
  }
  // 06-08-2024 : act_AssTr_DcRapportToRestore_Filtre
  if (!isset($session->ctxActAssTr_DcRapportToRestoreFiltre) OR !isset($session->ctxActAssTrDcRapportToRestoreFiltre_sqlString)) {
    $requete = "SELECT CONCAT(DATE_ADD(CURDATE(), INTERVAL -1 WEEK), '|', DATE_ADD(CURDATE(), INTERVAL 1 DAY)) AS Filtre
                  , CleanChevrons(fn_Misc_ExtractStringToSQL('frm_AssTr_DcRapportToRestore_Filtre', CONCAT(DATE_ADD(CURDATE(), INTERVAL -1 WEEK), '|', DATE_ADD(CURDATE(), INTERVAL 1 DAY)))) AS Filtre_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssTr_DcRapportToRestoreFiltre = $result[0]['Filtre'];
    $session->ctxActAssTr_DcRapportToRestoreFiltreInit = $result[0]['Filtre'];
    $session->ctxActAssTrDcRapportToRestoreFiltre_sqlString = $result[0]['Filtre_sqlString'];
    $session->ctxActAssTrDcRapportToRestoreFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
  }
	// RBE 18-12-2023 : act_DcRapport_Filtre
	if (!isset($session->ctxActDcRapportFiltre)) $session->ctxActDcRapportFiltre = '';
	// MAN 23-04-2021 : act_frm_VirementAValider_*
	if(!isset($session->ctxActVirementAValiderFiltre)){
		$requete = "SELECT PrPrefEcranFiltre_GetFiltre(IF('".$session->ClientId."'='',0,'".$session->ClientId."'), IF('".$session->DossierId."'='',0,'".$session->DossierId."'), IF('".$session->UserId."'='',0,'".$session->UserId."'), 'VirementAValider_List') AS Filtre
					 , CleanChevrons(fn_Cpta_ExtractStringToSQL('frm_VirementAValider_Filtre', PrPrefEcranFiltre_GetFiltre(IF('".$session->ClientId."'='',0,'".$session->ClientId."'), IF('".$session->DossierId."'='',0,'".$session->DossierId."'), IF('".$session->UserId."'='',0,'".$session->UserId."'), 'VirementAValider_List'))) AS Filtre_sqlString";
		$result = $db->fetchAll($requete);
		$logger->debug('AccueilController : SES : '.$requete);
		// SES 22-05-2020 : act_frm_VirementAValider_*
		$session->ctxActVirementAValiderFiltre = $result[0]['Filtre'];
		if(!isset($session->ctxActVirementAValiderFiltre_sqlString))  $session->ctxActVirementAValiderFiltre_sqlString = $result[0]['Filtre_sqlString'];
    }

	// APO 08-12-2020 : act_PeHab_List
    if(!isset($session->ctxActPeHabListFiltre))  $session->ctxActPeHabListFiltre = '';

  // BLE 29-11-2020 : act_AssTr_DcDocRecus_Classer_*
  // BLE 17-12-2020 : Ajout de la gestion via les préférences de filtres
  if(!isset($session->ctxActAssTrDcDocRecusClasserFiltre)){
    $requete = "SELECT PrPrefEcranFiltre_GetFiltre(IF('".$session->ClientId."'='',0,'".$session->ClientId."'), IF('".$session->DossierId."'='',0,'".$session->DossierId."'), IF('".$session->UserId."'='',0,'".$session->UserId."'), 'AssTr_DcDocRecus_ClasserGED') AS Filtre
					 , CleanChevrons(fn_DcDocRecus_ExtractStringToSQL('frm_AssTr_DcDocRecus_ClasserGED', PrPrefEcranFiltre_GetFiltre(IF('".$session->ClientId."'='',0,'".$session->ClientId."'), IF('".$session->DossierId."'='',0,'".$session->DossierId."'), IF('".$session->UserId."'='',0,'".$session->UserId."'), 'AssTr_DcDocRecus_ClasserGED'))) AS Filtre_sqlString";
	$result = $db->fetchAll($requete);
    $session->ctxActAssTrDcDocRecusClasserFiltre = $result[0]['Filtre'];
	if(!isset($session->ctxActAssTrDcDocRecusClasser_sqlString))  $session->ctxActAssTrDcDocRecusClasser_sqlString = $result[0]['Filtre_sqlString'];
    }
  if(!isset($session->ctxActAssTrDcDocRecusClasserFiltreInit)) $session->ctxActAssTrDcDocRecusClasserFiltreInit = $session->ctxActAssTrDcDocRecusClasserFiltre;
  if(!isset($session->ctxActAssTrDcDocRecusClasser_sqlStringInit)) $session->ctxActAssTrDcDocRecusClasser_sqlStringInit = $session->ctxActAssTrDcDocRecusClasser_sqlString;

  // SES 10-05-2021 : act_AssTr_DcDocRecus_Affecter_*
  if(!isset($session->ctxActAssTrDcDocRecusAffecterFiltre)){
    $requete = "SELECT PrPrefEcranFiltre_GetFiltre(IF('".$session->ClientId."'='',0,'".$session->ClientId."'), IF('".$session->DossierId."'='',0,'".$session->DossierId."'), IF('".$session->UserId."'='',0,'".$session->UserId."'), 'AssTr_DcDocRecus_AffecterGED') AS Filtre
					 , CleanChevrons(fn_DcDocRecus_ExtractStringToSQL('frm_AssTr_DcDocRecus_AffecterGED', PrPrefEcranFiltre_GetFiltre(IF('".$session->ClientId."'='',0,'".$session->ClientId."'), IF('".$session->DossierId."'='',0,'".$session->DossierId."'), IF('".$session->UserId."'='',0,'".$session->UserId."'), 'AssTr_DcDocRecus_AffecterGED'))) AS Filtre_sqlString";
	$result = $db->fetchAll($requete);
    $session->ctxActAssTrDcDocRecusAffecterFiltre = $result[0]['Filtre'];
	if(!isset($session->ctxActAssTrDcDocRecusAffecter_sqlString))  $session->ctxActAssTrDcDocRecusAffecter_sqlString = $result[0]['Filtre_sqlString'];
    }
  if(!isset($session->ctxActAssTrDcDocRecusAffecterFiltreInit)) $session->ctxActAssTrDcDocRecusAffecterFiltreInit = $session->ctxActAssTrDcDocRecusAffecterFiltre;
  if(!isset($session->ctxActAssTrDcDocRecusAffecter_sqlStringInit)) $session->ctxActAssTrDcDocRecusAffecter_sqlStringInit = $session->ctxActAssTrDcDocRecusAffecter_sqlString;

	// YBA 18-06-2021 : act_AssTr_ObActeGestionPat_List
	$requete = "SELECT CONCAT(YEAR(CURDATE())-1,'-',SUBSTR(CONCAT('00',MONTH(CURDATE())),-2),'-01') AS Dmin, DATE_FORMAT(CURDATE(),'%Y-%m-%d') AS Dmax";
	$result = $db->fetchAll($requete);
	$Dmin_act_AssTr_ObActeGestionPat_List = $result[0]['Dmin'];
	$Dmax_act_AssTr_ObActeGestionPat_List = $result[0]['Dmax'];
	if(!isset($session->ctxActAssTrObActeGestionPatListFiltre))  						$session->ctxActAssTrObActeGestionPatListFiltre 					= '|||||'.$Dmin_act_AssTr_ObActeGestionPat_List.'|'.$Dmax_act_AssTr_ObActeGestionPat_List.'|'; // fkDossier|Entite|Mjpm|Nature|Statut|Dmin|Dmax|Recherche
	if(!isset($session->ctxActAssTrObActeGestionPatListFiltre_sqlString))  	$session->ctxActAssTrObActeGestionPatListFiltre_sqlString = " AND (ISNULL(o.DateDebut) OR o.DateDebut > '".$Dmin_act_AssTr_ObActeGestionPat_List."' OR o.DateDebut = '".$Dmin_act_AssTr_ObActeGestionPat_List."') AND (ISNULL(o.DateFin) OR ((o.DateFin < '".$Dmax_act_AssTr_ObActeGestionPat_List."' OR o.DateFin = '".$Dmax_act_AssTr_ObActeGestionPat_List."') AND o.DateFin > '".$Dmin_act_AssTr_ObActeGestionPat_List."'))";

	// YBA 20-09-2021 : act_CorrespPeNatureCorrespondants_List
	if(!isset($session->ctxCorrespPeNatureCorrespondantsListFiltre))  						$session->ctxCorrespPeNatureCorrespondantsListFiltre 					 = '||'; // oldCategorie|xCategorie|Recherche
	if(!isset($session->ctxCorrespPeNatureCorrespondantsListFiltre_sqlString))  	$session->ctxCorrespPeNatureCorrespondantsListFiltre_sqlString = '';

	// YBA 22-09-2021 : act_CorrespObNatureContrats_List
	if(!isset($session->ctxCorrespObNatureContratsListFiltre))  						$session->ctxCorrespObNatureContratsListFiltre 					 = '||'; // oldNature|xNature|Recherche
	if(!isset($session->ctxCorrespObNatureContratsListFiltre_sqlString))  	$session->ctxCorrespObNatureContratsListFiltre_sqlString = '';


  // APO 15-12-2020 : act_PrPrefPreaContrats_*
  if (!isset($session->ctxPrPrefPreaContrats_Filtre)) $session->ctxPrPrefPreaContrats_Filtre = '';
  if (!isset($session->ctxPrPrefPreaContrats_List)) $session->ctxPrPrefPreaContrats_List = '';

  // APO 25-01-2021 : AssTr_DcDocRepriseGED_List*
  if (!isset($session->ctxAssTr_DcDocRepriseGED)) $session->ctxAssTr_DcDocRepriseGED = '';

  // APO 01-02-2021 : variable pour le rôle (gestion des habilitations)
  if(isset($session->RoleId))  $session->RoleId = '';

  // APO 03-02-2021 : variable pour le rôle (gestion des habilitations)
  if(isset($session->ProfilId))  $session->ProfilId = '';

	// APO 29-03-2021 : act_MsgMailIn_ListMAIL_MP
    $session->ctxActMsgMailIn_ListMAIL_MPFiltre = '||';
	if(!isset($session->ctxActMsgMailIn_ListMAIL_MPFiltre_sqlStringInit)){
    $requete = "SELECT CleanChevrons(fn_MsgMailIn_ExtractStringToSQL('frm_MsgMailIn_ListMAIL_MP_Filtre', '".$session->ctxActMsgMailIn_ListMAIL_MPFiltre."')) AS Filtre_sqlString";
	$logger->debug('AccueilController : '.$requete);
	$result = $db->fetchAll($requete);
	$session->ctxActMsgMailIn_ListMAIL_MPFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
    }
	$session->ctxActMsgMailIn_ListMAIL_MPFiltre_sqlString = $session->ctxActMsgMailIn_ListMAIL_MPFiltre_sqlStringInit;

	// APO 29-03-2021 : act_MsgMailIn_ListMAIL_MP_Update
	if (!isset($session->ctxActMsgMailIn_UpdateMulti)) $session->ctxActMsgMailIn_UpdateMulti = '|';

	// APO 03-02-2021 : variable pour le rôle (gestion des habilitations)
	if(isset($session->ProfilId))  $session->ProfilId = '';

	// APO 01-04-2021 : variable pour le filtre de gestion des horaires de connexion
	if(!isset($session->ctxActPeHorTyp))  $session->ctxActPeHorTyp = '';

  // APO 06-05-2021 : Variable de filtres de frm_AssTr_BpTacheDoc_List_Filtre.xml
  if(!isset($session->ctxActAssTrBpTacheDocListFiltre)){
    $requete = "SELECT CONCAT('-1||NonTraite|',DATE_ADD(CURDATE(), INTERVAL -1 YEAR),'|',CURDATE(),'|') AS Filtre
                     , CleanChevrons(fn_Bp_ExtractStringToSQL('frm_AssTr_BpTacheDoc_List_Filtre', CONCAT('-1||NonTraite|',DATE_ADD(CURDATE(), INTERVAL -1 YEAR),'|',CURDATE(),'|'))) AS Filtre_sqlString";
    $logger->debug('AccueilController : APO : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssTrBpTacheDocListFiltre = $result[0]['Filtre'];
    }
    if(!isset($session->ctxActAssTrBpTacheDocListFiltre_sqlString))$session->ctxActAssTrBpTacheDocListFiltre_sqlString = $result[0]['Filtre_sqlString'];

  // SES 05-07-2021 : Variable de filtres de frm_AssTr_BpTacheDocUser_List_Filtre.xml
  if(!isset($session->ctxActAssTrBpTacheDocUserListFiltre)){
    $requete = "SELECT CONCAT ( 'NonTraite|', PrPrefEcranFiltre_GetFiltre(IF('".$session->ClientId."'='',0,'".$session->ClientId."'), IF('".$session->DossierId."'='',0,'".$session->DossierId."'), IF('".$session->UserId."'='',0,'".$session->UserId."'), 'AssTr_BpTacheDocUser_List')) AS Filtre
				, CleanChevrons(fn_Bp_ExtractStringToSQL('frm_AssTr_BpTacheDocUser_List_Filtre', CONCAT ( 'NonTraite|',PrPrefEcranFiltre_GetFiltre(IF('".$session->ClientId."'='',0,'".$session->ClientId."'), IF('".$session->DossierId."'='',0,'".$session->DossierId."'), IF('".$session->UserId."'='',0,'".$session->UserId."'), 'AssTr_BpTacheDocUser_List')))) AS Filtre_sqlString";

    $result = $db->fetchAll($requete);
    $session->ctxActAssTrBpTacheDocUserListFiltre = $result[0]['Filtre'];
    }
  if(!isset($session->ctxActAssTrBpTacheDocUserListFiltre_sqlString))$session->ctxActAssTrBpTacheDocUserListFiltre_sqlString = $result[0]['Filtre_sqlString'];

  // APO 11-08-2022 : Variable BPM
  if(!isset($session->ctxActBpTacheDocCRFiltre)){
    $requete = "SELECT CONCAT_WS( '|'
                                , ''                            -- pas de filtre sur Entité
                                , ExtractString('".$session->ctxActAssTrBpTacheDocUserListFiltre."','|', 3)   -- Filtre sur User
                                , ExtractString('".$session->ctxActAssTrBpTacheDocUserListFiltre."','|', 1)   -- Filtre sur xStatut
                                , ''   -- Filtre sur DateDebut
                                , ''   -- Filtre sur DateFin
                                , ExtractString('".$session->ctxActAssTrBpTacheDocUserListFiltre."','|', 2)   -- Filtre sur xProcessType
                                , ExtractString('".$session->ctxActAssTrBpTacheDocUserListFiltre."','|', 4)   -- Filtre sur xOrigin
                                , ExtractString('".$session->ctxActAssTrBpTacheDocUserListFiltre."','|', 5)   -- Filtre sur fkDossier
                                , ExtractString('".$session->ctxActAssTrBpTacheDocUserListFiltre."','|', 6)   -- Filtre sur Intitule
                                , ExtractString('".$session->ctxActAssTrBpTacheDocUserListFiltre."','|', 7)   -- Filtre sur NumChrono
                                , ExtractString('".$session->ctxActAssTrBpTacheDocUserListFiltre."','|', 8)   -- Filtre sur Emetteur
                                , ''
                                , ''
                                , ExtractString('".$session->ctxActAssTrBpTacheDocUserListFiltre."','|', 9)   -- Filtre sur EtatDossier
                                ) AS Filtre2";
    $result = $db->fetchAll($requete);
    $session->ctxActBpTacheDocCRFiltre = $result[0]['Filtre2'];
  }
	if(!isset($session->ctxActAssTrBpTacheDocUserListFiltreInit)) $session->ctxActAssTrBpTacheDocUserListFiltreInit = $session->ctxActAssTrBpTacheDocUserListFiltre;
	if(!isset($session->ctxActAssTrBpTacheDocUserListFiltre_sqlStringInit)) $session->ctxActAssTrBpTacheDocUserListFiltre_sqlStringInit = $session->ctxActAssTrBpTacheDocUserListFiltre_sqlString;

   // DKH 24-01-2023 : Variable de filtres de frm_AssTr_RcRecoMonoEcritureDossier_List_Filtre.xml
   if(!isset($session->ctxAssTrRcRecoMonoEcritureDossierListFiltre)){
	$requete = "SELECT '-1||-1|-1|-1|-1' AS Filtre
						, CleanChevrons(fn_Bp_ExtractStringToSQL('frm_AssTr_RcRecoMonoEcritureDossier_List_Filtre', '-1||-1|-1|-1|-1')) AS Filtre_sqlString";
	$result = $db->fetchAll($requete);
	$session->ctxAssTrRcRecoMonoEcritureDossierListFiltre = $result[0]['Filtre'];
   }
	if(!isset($session->ctxAssTrRcRecoMonoEcritureDossierListFiltre_sqlString))$session->ctxAssTrRcRecoMonoEcritureDossierListFiltre_sqlString = $result[0]['Filtre_sqlString'];

	// DKH 20-10-2023 : Variable de filtres de frm_AssTr_ObDetteCreance_List_filtre.xml
	if(!isset($session->ctxActAssTrObdetteCreanceListFiltre)){
		$requete = "SELECT CONCAT('||".$session->UserId."|||',DATE_ADD(CURDATE(), INTERVAL -3 MONTH),'|',CURDATE(),'|Dette||0|') AS Filtre
							, CleanChevrons(fn_Ob_ExtractStringToSQL('frm_AssTr_ObDetteCreance_List_filtre', CONCAT('||".$session->UserId."|||',DATE_ADD(CURDATE(), INTERVAL -3 MONTH),'|',CURDATE(),'|Dette||0|'))) AS Filtre_sqlString";
		$result = $db->fetchAll($requete);
		$session->ctxActAssTrObdetteCreanceListFiltre = $result[0]['Filtre'];
    $session->ctxActAssTrObdetteCreanceListFiltreInit = $result[0]['Filtre'];
    if(!isset($session->ctxActAssTrObdetteCreanceListFiltre_sqlString)){
      $session->ctxActAssTrObdetteCreanceListFiltre_sqlString = $result[0]['Filtre_sqlString'];
      $session->ctxActAssTrObdetteCreanceListFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
    }
		 }
	

	// APO/SES 15-09-2022 : Variable de filtres de frm_AssTr_BpTacheCourWkf_List_Filtre.xml
	if(!isset($session->ctxActAssTrBpTacheCourWkfListFiltre)){
		$requete = "SELECT PrPrefEcranFiltre_GetFiltre(IF('".$session->ClientId."'='',0,'".$session->ClientId."'), IF('".$session->DossierId."'='',0,'".$session->DossierId."'), IF('".$session->UserId."'='',0,'".$session->UserId."'), 'AssTr_BpTacheCourWkf_List') AS Filtre
					, CleanChevrons(fn_Bp_ExtractStringToSQL('frm_AssTr_BpTacheCourWkf_List_Filtre', PrPrefEcranFiltre_GetFiltre(IF('".$session->ClientId."'='',0,'".$session->ClientId."'), IF('".$session->DossierId."'='',0,'".$session->DossierId."'), IF('".$session->UserId."'='',0,'".$session->UserId."'), 'AssTr_BpTacheCourWkf_List'))) AS Filtre_sqlString";

		$result = $db->fetchAll($requete);
		$session->ctxActAssTrBpTacheCourWkfListFiltre = $result[0]['Filtre'];
    }
	if(!isset($session->ctxActAssTrBpTacheCourWkfListFiltre_sqlString))$session->ctxActAssTrBpTacheCourWkfListFiltre_sqlString = $result[0]['Filtre_sqlString'];
  if(!isset($session->ctxActAssTrBpTacheCourWkfListFiltreInit)) $session->ctxActAssTrBpTacheCourWkfListFiltreInit = $session->ctxActAssTrBpTacheCourWkfListFiltre;
	if(!isset($session->ctxActAssTrBpTacheCourWkfListFiltre_sqlStringInit)) $session->ctxActAssTrBpTacheCourWkfListFiltre_sqlStringInit = $session->ctxActAssTrBpTacheCourWkfListFiltre_sqlString;

	// APO 07-05-2021 : Variable de filtres de frm_BpTache_ChoixDoc_filtre.xml
	if(!isset($session->ctxActBpTacheChoixDocListFiltre))  $session->ctxActBpTacheChoixDocListFiltre = '';
	if(!isset($session->ctxActBpTacheChoixDocListFiltre_sqlString))  $session->ctxActBpTacheChoixDocListFiltre_sqlString = '';

	// APO 10-05-2021 : Variable de filtres de frm_AssTr_BpTacheDocUser_List.xml
	if(!isset($session->ctxActAssTrBpTacheDocUserList_sqlString))  $session->ctxActAssTrBpTacheDocUserList_sqlString = '';

	// YBA 03-03-2022 : Variable de filtre de frm_DcDocRepriseGED_Iris_List101450.xml
	if(!isset($session->ctxActDcDocRepriseGED_Iris_List101450Filtre))  $session->ctxActDcDocRepriseGED_Iris_List101450Filtre = '';

	// APO 26-04-2021 : act_PrPrefConfigUser_List
	if(!isset($session->ctxActPrPrefConfigUserList))  $session->ctxActPrPrefConfigUserList = '';

	// CDE 28-04-2022 : act_Asstr_RiRib_Recherche
	if(!isset($session->ctxActAssTrRiRibRecherche))  $session->ctxActAssTrRiRibRecherche = '';
	if(!isset($session->ctxActAssTrRiRibRecherche_sqlString))  $session->ctxActAssTrRiRibRecherche_sqlString = '';


	// APO 18-01-2022 : act_DcMoCourrierEmis_Filtre
	if(!isset($session->ctxActDcMoCourrierEmisFiltre))  $session->ctxActDcMoCourrierEmisFiltre = '||3|||';

	// RBE 08-06-2022 : act_PrPrefChapitreRapport
	if(!isset($session->ctxActPrPrefChapitreRapport))  $session->ctxActPrPrefChapitreRapport = '';

	// CDE 07-07-2022 : act_AssTr_DcDocRecu_NatureErreur_Filtre
    $requete = "SELECT DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL -1 MONTH),'%Y-%m-%d') AS Dmin, DATE_FORMAT(CURDATE(),'%Y-%m-%d') AS Dmax";
    $result = $db->fetchAll($requete);
    $Dmin_ActAssTr_DcDocRecusNatureErreur_Filtre = $result[0]['Dmin'];
    $Dmax_ActAssTr_DcDocRecusNatureErreur_Filtre = $result[0]['Dmax'];
    if (!isset($session->ctxActAssTr_DcDocRecusNatureErreurFiltre)) $session->ctxActAssTr_DcDocRecusNatureErreurFiltre = $Dmin_ActAssTr_DcDocRecusNatureErreur_Filtre.'|'.$Dmax_ActAssTr_DcDocRecusNatureErreur_Filtre.'|||';
    if (!isset($session->ctxActAssTr_DcDocRecusNatureErreurFiltre_sqlString)) $session->ctxActAssTr_DcDocRecusNatureErreurFiltre_sqlString = "AND d.DCreation BETWEEN ".$Dmin_ActAssTr_DcDocRecusNatureErreur_Filtre." AND ".$Dmax_ActAssTr_DcDocRecusNatureErreur_Filtre;


	// APO 06-07-2022 : act_AssTr_DcGenerique_Filtre
	if(!isset($session->ctxActAssTrDcGeneriqueFiltre))  $session->ctxActAssTrDcGeneriqueFiltre = '';
	if(!isset($session->ctxActAssTrDcGeneriqueFiltre_sqlString))  $session->ctxActAssTrDcGeneriqueFiltre_sqlString = '';

	// RBE 05/09/2022 / Variable de filtres de frm_CorrespCpta_Codes_Comptables_List et frm_CorrespCpta_Codes_Comptables_List_filtre
	if(!isset($session->ctxCorrespCpta_CodesComptables_ListFiltre))  $session->ctxCorrespCpta_CodesComptables_ListFiltre = '||||||';
	if(!isset($session->ctxCorrespCpta_CodesComptables_ListFiltre_sqlString))  $session->ctxCorrespCpta_CodesComptables_ListFiltre_sqlString = '';

	//CDE 13-09-2022 : act_Asstr_CmdGenerique_Recherche
	if(!isset($session->ctxActAsstrCmdGeneriqueRecherche))  $session->ctxActAsstrCmdGeneriqueRecherche = '';
	if(!isset($session->ctxActAsstrCmdGeneriqueRecherche_sqlString))  $session->ctxActAsstrCmdGeneriqueRecherche_sqlString = '';


	// CDM 05-04-2022 : act_PrPrefPreference_List
  if(!isset($session->ctxActPrPrefPreferenceFiltre))  $session->ctxActPrPrefPreferenceFiltre = '';

	// CDE 05-04-2022
	if(!isset($session->AfficheEcranConfigClient))
	{ $sqlAccesConfigClient = "SELECT isTAQ AS AccesConfig FROM ecommerce.utilisateur WHERE  jos_users_id ='".$session->UserId."';";
		$logger->debug('AccueilController : la requête suivante va être exécutée : '.$sqlAccesConfigClient);
		$res = $db->fetchAll($sqlAccesConfigClient);
		$session->AfficheEcranConfigClient = $res[0]['AccesConfig'];
	}

	// CDE 21-04-2022 : act_PrPrefPreference_List
	if(!isset($session->ctxActPrPrefConstanceFiltre))  $session->ctxActPrPrefConstanceFiltre = '';

	// CDE 22-09-2022 : act_PeUser_UpdateMulti
	if (!isset($session->ctxActPeUser_UpdateMulti)) $session->ctxActPeUser_UpdateMulti = '|';

	//CDE 09/09/2022 : act_PrPrefCourrierWkf_List_Filtre
	if (!isset($session->ctxPrPrefCourrierWkfFiltre)) $session->ctxPrPrefCourrierWkfFiltre = '';

	// CDE 19-12-2022 : act_AssTr_DcDocFusion_Filtre
	$requete = "SELECT DATE_FORMAT( DATE_ADD(CURDATE(), INTERVAL -1 MONTH),'%Y-%m-%d') AS Dmin, DATE_FORMAT(CURDATE(),'%Y-%m-%d') AS Dmax";
	$result = $db->fetchAll($requete);
	$Dmin_act_AssTr_DcDocFusion = $result[0]['Dmin'];
	$Dmax_act_AssTr_DcDocFusion = $result[0]['Dmax'];
	if (!isset($session->ctxActAssTr_DcDocFusion_Filtre)) $session->ctxActAssTr_DcDocFusion_Filtre = $Dmin_act_AssTr_DcDocFusion.'|'.$Dmax_act_AssTr_DcDocFusion.'|||||';
	if(!isset($session->ctxActAssTr_DcDocFusion_Filtre_sqlString))  $session->ctxActAssTr_DcDocFusion_Filtre_sqlString = " AND d.DCreation BETWEEN '".$Dmin_act_AssTr_DcDocFusion."' AND '".$Dmax_act_AssTr_DcDocFusion."'" ;

	// CDE 20-12-2022 : act_AssTr_DcDocFusionValidation
	if (!isset($session->ctxActAssTr_DcDocFusionValidationMulti)) $session->ctxActAssTr_DcDocFusionValidationMulti = '|';

	// APO 21/11/2022 : act_AssTr_StatMonProximaDossier_List
  if(!isset($session->ctxActAssTrStatMonProximaDossierFiltre))  $session->ctxActAssTrStatMonProximaDossierFiltre = '';
  //if(!isset($session->ctxActAssTrStatMonProximaDossierFiltre))  $session->ctxActAssTrStatMonProximaDossierFiltre = '';
	// APO 21/11/2022 : act_AssTr_StatMonProximaMJPM_List
  if(!isset($session->ctxActAssTrStatMonProximaMJPMFiltre))  $session->ctxActAssTrStatMonProximaMJPMFiltre = '';
  //if(!isset($session->ctxActAssTrStatMonProximaMJPMFiltre))  $session->ctxActAssTrStatMonProximaMJPMFiltre = '';

	// APO 10/08/2023 : act_AssCpta_AAffecter74900_RechercheRessult
  if(!isset($session->ctxAssCpta_AAffecter74900Recherche))  $session->ctxAssCpta_AAffecter74900Recherche = '';
  if(!isset($session->ctxAssCpta_AAffecter74900Recherche_sqlString))  $session->ctxAssCpta_AAffecter74900Recherche_sqlString = '';

	// MCA 12-07-2023 : act_PeSuivie_Recherche
	if(!isset($session->ctxActPeSuivieRecherche))  $session->ctxActPeSuivieRecherche = '';
	if(!isset($session->ctxActPeSuivieRecherche_sqlString))  $session->ctxActPeSuivieRecherche_sqlString = '';

	//CDE 09/08/2023
	if(!isset($session->ctxActAssTrDcCourrierEmisValidationMAILFiltre_sqlString)){
		$requete = "SELECT fn_DcCourrierEmis_ExtractStringToSQL('frm_AssTr_DcCourrierEmis_ValidationMAIL_Filtre',CONCAT_WS('|', '".$session->ctxActAssTrDcCourrierEmisValidationMAILFiltreInit."')) AS Filtre_sqlString";
		$logger->debug('AccueilController : '.$requete);
		$result = $db->fetchAll($requete);
		$session->ctxActAssTrDcCourrierEmisValidationMAILFiltre_sqlString = $result[0]['Filtre_sqlString'];
	}

  if(!isset($session->ctxActAssTrDcCourrierEmisValidationMAILFiltreInit_sqlString)) $session->ctxActAssTrDcCourrierEmisValidationMAILFiltreInit_sqlString = $session->ctxActAssTrDcCourrierEmisValidationMAILFiltre_sqlString;

  // APO 29-08-2023 : Variable de filtres Suppléances de frm_AssTr_BpTache_List_Filtre.xml
  if(!isset($session->ctxActAssTr_BpTacheListeSupplFiltre)){
    $requete = "SELECT CONCAT('|SUBSTITUTES|||1|||||".$session->UserId."||".$session->ClientId."') AS Filtre
                     , CleanChevrons(fn_Bp_ExtractStringToSQL('frm_AssTr_BpTache_List_Filtre', CONCAT('|SUBSTITUTES|||1|||||".$session->UserId."||".$session->ClientId."'))) AS Filtre_sqlString";
    $logger->debug('AccueilController : APO : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssTr_BpTacheListeSupplFiltre = $result[0]['Filtre'];
    $session->ctxActAssTr_BpTacheListeSupplFiltreInit = $session->ctxActAssTr_BpTacheListeSupplFiltre;
    if(!isset($session->ctxActAssTr_BpTacheListeSupplFiltre_sqlString)){
      $session->ctxActAssTr_BpTacheListeSupplFiltre_sqlString = $result[0]['Filtre_sqlString'];
      $session->ctxActAssTr_BpTacheListeSupplFiltre_sqlStringInit = $session->ctxActAssTr_BpTacheListeSupplFiltre_sqlString;
    }
  }

  if(!isset($session->ctxActAssTr_BpTacheListeFiltre)){
    $requete = "SELECT CONCAT('|".$session->UserId."|||1|||||".$session->UserId."||".$session->ClientId."') AS Filtre
                     , CleanChevrons(fn_Bp_ExtractStringToSQL('frm_AssTr_BpTache_List_Filtre', CONCAT('|".$session->UserId."|||1|||||".$session->UserId."||".$session->ClientId."'))) AS Filtre_sqlString";
    $logger->debug('AccueilController : APO : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssTr_BpTacheListeFiltre = $result[0]['Filtre'];
    $session->ctxActAssTr_BpTacheListeFiltreInit = $session->ctxActAssTr_BpTacheListeFiltre;
    if(!isset($session->ctxActAssTr_BpTacheListeFiltre_sqlString)){
      $session->ctxActAssTr_BpTacheListeFiltre_sqlString = $result[0]['Filtre_sqlString'];
      $session->ctxActAssTr_BpTacheListeFiltre_sqlStringInit = $session->ctxActAssTr_BpTacheListeFiltre_sqlString;
    }
  }

	// APO 07-09-2023 : Filtres pour écran tableau de bord "Toutes les mesures actives"
  if(!isset($session->ctxActCliObMesureProtection))  $session->ctxActCliObMesureProtection = '|||1';
	if(!isset($session->ctxActCliObMesureProtection_sqlStringInit)){
    $requete = "SELECT CleanChevrons(fn_Ob_ExtractStringToSQL('frm_CliObMesureProtection_List_filtre', '".$session->ctxActCliObMesureProtection."')) AS Filtre_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActCliObMesureProtection_sqlStringInit = $result[0]['Filtre_sqlString'];
    $session->ctxActCliObMesureProtection_sqlStringInit = $result[0]['Filtre_sqlString'];
    }
  if(!isset($session->ctxActCliObMesureProtection_sqlString))  $session->ctxActCliObMesureProtection_sqlString = $session->ctxActCliObMesureProtection_sqlStringInit;

	// APO 07-09-2023 : Filtres pour écran tableau de bord "Tous les contrats"
  if(!isset($session->ctxActAssTrObGenerique))  $session->ctxActAssTrObGenerique = '|'.$session->UserId.'||||0|0';
	if(!isset($session->ctxActAssTrObGenerique_sqlStringInit)){
    $requete = "SELECT CleanChevrons(fn_Ob_ExtractStringToSQL('frm_AssTr_ObGenerique_List_filtre', '".$session->ctxActAssTrObGenerique."')) AS Filtre_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssTrObGenerique_sqlStringInit = $result[0]['Filtre_sqlString'];
    $session->ctxActAssTrObGenerique_sqlStringInit = $result[0]['Filtre_sqlString'];
    }
  if(!isset($session->ctxActAssTrObGenerique_sqlString))  $session->ctxActAssTrObGenerique_sqlString = $session->ctxActAssTrObGenerique_sqlStringInit;

  // APOSES 12-12-2023 : act_PrPrefPreaContrats_*
  if (!isset($session->ctxPrPrefProcessCollDoc_Filtre)) $session->ctxPrPrefProcessCollDoc_Filtre = '';
  
  // ABA 28-05-2024 : act_DcDocRecus_List
  if (!isset($session->ctxActDcDocRecus_sqlString)) $session->ctxActDcDocRecus_sqlString = '';
  
  // ABA 28-05-2024 : act_PeProtegee_List
  if (!isset($session->ctxActPeProtegeeFiltre_sqlString)) $session->ctxActPeProtegeeFiltre_sqlString = '';
  
  // ABA 05-06-2024 : act_AssCpta_ARapprocher
  if (!isset($session->ctxActAssCpta_ARapprocher_sqlString)) {
    $requete = "SELECT CleanChevrons(fn_Cpta_ExtractStringToSQL('frm_AssCpta_ARapprocher', '|".$session->UserId."')) AS Filtre_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssCpta_ARapprocher_sqlString = $result[0]['Filtre_sqlString'];
  }
  
  // ABA 30-05-2024 : act_AssTr_PeProtegee_List
  if (!isset($session->ctxActAssTr_PeProtegeeList_sqlString)) {
    $requete = "SELECT CleanChevrons(fn_Pe_ExtractStringToSQL('frm_AssTr_PeProtegee_List', '|".$session->UserId."|0|')) AS Filtre_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssTr_PeProtegeeList_sqlString = $result[0]['Filtre_sqlString'];
	}
  // ABA 02-07-2024 CONCAT('|',DATE_ADD(CURDATE(), INTERVAL -1 MONTH), '|', CURDATE()) AS Filtre
  if (!isset($session->ctxActAssTr_DcDocRecusToDeleteFiltre_sqlString)) {
    $requete = "SELECT CONCAT(DATE_ADD(CURDATE(), INTERVAL -1 WEEK), '|', DATE_ADD(CURDATE(), INTERVAL 1 DAY)) AS Filtre
                  , CleanChevrons(fn_DcDocRecus_ExtractStringToSQL('frm_AssTr_DcDocRecusToDelete_Filtre', CONCAT(DATE_ADD(CURDATE(), INTERVAL -1 WEEK), '|', DATE_ADD(CURDATE(), INTERVAL 1 DAY)))) AS Filtre_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssTr_DcDocRecusToDeleteFiltre_sqlString = $result[0]['Filtre_sqlString'];
    $session->ctxActAssTr_DcDocRecusToDeleteFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
    $session->ctxActAssTr_DcDocRecusToDeleteFiltreInit = $result[0]['Filtre'];
  }
  // ABA 01-07-2027 
  if (!isset($session->ctxActAssTr_DcCourrierEmisToDeleteFiltre_sqlString)) {
	$requete = "SELECT CONCAT('|',DATE_ADD(CURDATE(), INTERVAL -1 MONTH), '|', CURDATE()) AS Filtre
					, CleanChevrons(fn_DcCourrierEmis_ExtractStringToSQL('frm_AssTr_DcCourrierEmisToDelete_Filtre', CONCAT('|',DATE_ADD(CURDATE(), INTERVAL -1 MONTH), '|', CURDATE()))) AS Filtre_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssTr_DcCourrierEmisToDeleteFiltre_sqlString = $result[0]['Filtre_sqlString'];
    $session->ctxActAssTr_DcCourrierEmisToDeleteFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
	$session->ctxActAssTr_DcCourrierEmisToDeleteFiltreInit = $result[0]['Filtre'];
  }

  // ABA 04-06-2024 : fn_Cpta_ExtractStringToSQL
  if(!isset($session->ctxActAssCpta_AAffecter_sqlString)){
    $requete = "SELECT CleanChevrons(fn_Cpta_ExtractStringToSQL('frm_AssCpta_AAffecter', '|".$session->UserId."')) AS Filtre_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssCpta_AAffecter_sqlString = $result[0]['Filtre_sqlString'];
    $session->ctxActAssCpta_AAffecter_sqlStringInit = $result[0]['Filtre_sqlString'];
  }

  // ABA 29-05-2024 : act_AssTr_ObCompteBancaire_List
  if (!isset($session->ctxActAssTr_ObCompteBancaire_List_sqlString)) {
    $requete = "SELECT CleanChevrons(fn_Ob_ExtractStringToSQL( 'frm_AssTr_ObCompteBancaire_List', '|".$session->UserId."|||||||0')) AS Filre_lien
                     , CleanChevrons(fn_Ob_ExtractStringToSQL( 'frm_AssTr_ObCompteBancaire_List', '|".$session->UserId."|||||||0||1')) AS Filtre_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssTr_ObCompteBancaire_List_sqlString = $result[0]['Filtre_sqlString'];
    $session->ctxActAssTr_ObCompteBancaire_List_sqlStringInit = $result[0]['Filtre_sqlString'];
    $session->ctxActAssTr_ObCompteBancaire_List_sqlStringInitLien = $result[0]['Filre_lien'];
  }

  // ABA 15-07-2024 : act_AssTr_ObCompteBancaire_ListDate
  if (!isset($session->ctxAssTrObCompteBancaireListDate_sqlString)) {
    $requete = "SELECT CleanChevrons(fn_Cpta_ExtractStringToSQL('frm_AssTr_ObCompteBancaire_List_Date', '|".$session->UserId."|||||||0')) AS Filtre_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxAssTrObCompteBancaireListDate_sqlString = $result[0]['Filtre_sqlString'];
    $session->ctxAssTrObCompteBancaireListDate_sqlStringInit = $result[0]['Filtre_sqlString'];
  }

  // ABA 29-05-2024 : act_AssTr_BpAlerte_Liste
  if (!isset($session->ctxActAssTr_BpAlerteListeFiltre_sqlString)) {
    $requete = "SELECT CleanChevrons(fn_Bp_ExtractStringToSQL('frm_AssTr_BpAlerte_List', '|".$session->UserId."||Active')) AS Filtre_sqlString
           , CleanChevrons(fn_Bp_ExtractStringToSQL('frm_AssTr_BpAlerte_List', '|".$session->UserId."|')) AS FiltreLien
           , CleanChevrons(fn_Bp_ExtractStringToSQL('frm_AssTr_BpAlerte_List', '|SUBSTITUTES||Active|".$session->ClientId."|".$session->UserId."')) AS Filtre_suppleances";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssTr_BpAlerteListeFiltre_sqlString = $result[0]['Filtre_sqlString'];
    $session->ctxActAssTr_BpAlerteListeFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];

    // Init variables de session pour les liens
    $session->ctxActAssTr_BpAlerteListeFiltre_sqlStringInitLien = $result[0]['FiltreLien'];
  
    // ABA 13-06-2024 : act_AssTr_BpAlerte_Liste : suppléances
    $session->ctxActAssTr_BpAlerteListeFiltre_sqlString_suppleances = $result[0]['Filtre_suppleances'];
  }
  
  // ABA 31-07-2024 : act_AssTr_EfCxBanque_List
  if (!isset($session->ctxAssTrEfCxBanqueList_sqlString)) $session->ctxAssTrEfCxBanqueList_sqlString = '';
  
  // ABA 23-07-2024 : [Optim] Écran Suppression de dossiers archivés
  if (!isset($session->ctxActAssTr_PeProtegeeToDeleteFiltre_sqlString)) {
    $requete = "SELECT CONCAT('||||||1900-01-01|', CURDATE()) AS Filtre
                     , CleanChevrons(fn_Pe_ExtractStringToSQL('frm_AssTr_PeProtegeeToDelete_Filtre', CONCAT('||||||1900-01-01|', CURDATE()))) AS Filtre_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssTr_PeProtegeeToDeleteFiltre_sqlString = $result[0]['Filtre_sqlString'];
    $session->ctxActAssTr_PeProtegeeToDeleteFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
    $session->ctxActAssTr_PeProtegeeToDeleteFiltreInit = $result[0]['Filtre'];
  }
  // ABA 09-07-2024 : 
  if (!isset($session->ctxAssTrDcRpDIPMList_sqlString)) {
    $session->ctxAssTrDcRpDIPMList_sqlString = '';
  } 
  
  // ABA 04-07-2024 : Act_AssTr_DcRpCRGA_List
  if (!isset($session->ctxActAssTrDcRpCRGAList_sqlString)) {
    $session->ctxActAssTrDcRpCRGAList_sqlString = '';
  }
  
  // ABA 09-07-2024 : act_AssTr_DcRpIP_List
  if (!isset($session->ctxAssTrDcRpIPList_sqlString)) {
	  $session->ctxAssTrDcRpIPList_sqlString = '';
  }

  // ABA 11-07-2024 : act_AssTr_ObASH_List
  if (!isset($session->ctxActAssTrObASHFiltre_sqlString)) {
    $requete = "SELECT CleanChevrons(fn_Ob_ExtractStringToSQL('frm_AssTr_ObASH_Filtre', '-1|".$session->UserId."|-1')) AS Filtre_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxActAssTrObASHFiltre_sqlString = $result[0]['Filtre_sqlString'];
    $session->ctxActAssTrObASHFiltre_sqlStringInit = $result[0]['Filtre_sqlString'];
	$session->ctxActAssTrObASHFiltreInit = "-1|$session->UserId|-1";
  }

  // 18-07-2024 : act_AssTr_ObGenerique_ListDossier
  if(!isset($session->ctxAssTrObGeneriqueListDossier1_sqlString))
  {
    $requete = "SELECT CleanChevrons(fn_Ob_ExtractStringToSQL('frm_AssTr_ObGenerique_ListDossier', '|".$session->UserId."||ObSecuriteSociale||0|0')) AS Filtre1_sqlString
                     , CleanChevrons(fn_Ob_ExtractStringToSQL('frm_AssTr_ObGenerique_ListDossier2', '|".$session->UserId."||ObSecuriteSociale||0|0')) AS Filtre2_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxAssTrObGeneriqueListDossier1_sqlString = $result[0]['Filtre1_sqlString'];
    $session->ctxAssTrObGeneriqueListDossier1_sqlStringInit = $result[0]['Filtre1_sqlString'];
    $session->ctxAssTrObGeneriqueListDossier2_sqlString = $result[0]['Filtre2_sqlString'];
    $session->ctxAssTrObGeneriqueListDossier2_sqlStringInit = $result[0]['Filtre2_sqlString'];
  }

  // ABA 26-07-2024 : frm_AssTr_CAF_List
  if (!isset($session->ctxAssTrCAFList_sqlString)) {
    $session->ctxAssTrCAFList_sqlString = '';
  }
  
  // ABA 29-07-2024 : act_AssTr_BuPrevisionne_lList
  if (!isset($session->ctxAssTrBuPrevisionnelList_sqlString)) {
    $session->ctxAssTrBuPrevisionnelList_sqlString = '';
  }
  // ABA 30-07-2024 : act_AssTr_BiGenerique_List
  if (!isset($session->ctxAssTrBiGeneriqueList_sqlString)) {
	$requete = "SELECT CleanChevrons(fn_Misc_ExtractStringToSQL('frm_AssTr_BiGenerique_List', '|".$session->UserId."|||0')) AS Filtre_sqlString";
    $logger->debug('AccueilController : '.$requete);
    $result = $db->fetchAll($requete);
    $session->ctxAssTrBiGeneriqueList_sqlString = $result[0]['Filtre_sqlString'];
    $session->ctxAssTrBiGeneriqueList_sqlStringInit = $result[0]['Filtre_sqlString'];
}
  
  //si le fkUserCopy n'est pas renseigné ou à 0 on met 1 (c'est un id user qui n'est utilisé par personne)
  $sqlFkUserCopy = "SELECT IF(ISNULL(fkUserCopy) OR fkUserCopy=0, 1,fkUserCopy) AS fkUserCopy FROM peusers WHERE fkClient='".$session->ClientId."' AND jos_users_id='".$session->UserId."';";
  $logger->debug('AccueilController : la requête suivante va être exécutée : '.$sqlFkUserCopy);
  $res = $db->fetchAll($sqlFkUserCopy);
  $fkUserCopy = $res[0]["fkUserCopy"];
  
  // 25-07-2024 - act_PrPrefPreaContrats_Filtre: [Optim] Écran Préférences contrats 
	if (!isset($session->ctxPrPrefPreaContratsFiltre_sqlString)) {
    $session->ctxPrPrefPreaContratsFiltre_sqlString = '';
	}
    // LCH 13-07-2016 : Liste explicite de dossiers à inclure sur la page d'accueil
    if(!isset($session->AccueilListDos))
    { $sqlAccueilListAllDos = "SELECT ValeurPreference_v3('".$session->UserId."', '".$session->ClientId."', 0, 0,'AccueilListAllDos','STD') AS ListDos;";
      $logger->debug('AccueilController : la requête suivante va être exécutée : '.$sqlAccueilListAllDos);
      $res = $db->fetchAll($sqlAccueilListAllDos);
      $session->AccueilListDos = $res[0]['ListDos'];
    }
    if(!isset($session->AccueilListDos))
    { $sqlAccueilListDos = "SELECT IFNULL(GROUP_CONCAT(ValeurTxt SEPARATOR ','),'') AS ListDos FROM tr_preference
                              WHERE fkClient='".$session->ClientId."' AND fkEntite=0 AND fkDossier=0 AND fkUser='".$session->UserId."'
                                AND xType='PrPrefAccueilListDos' AND Validite_xType='*' AND Validite_xNature='*' AND Name='AccueilListDos';";
      $logger->debug('AccueilController : la requête suivante va être exécutée : '.$sqlAccueilListDos);
      $res = $db->fetchAll($sqlAccueilListDos);
      $session->AccueilListDos = $res[0]['ListDos'];
    }
    if($session->AccueilListDos=='') { $sqlConditionAccueilListDos = ""; }
    elseif($session->AccueilListDos=='1'){ $sqlConditionAccueilListDos = " OR 1"; }
    else { $sqlConditionAccueilListDos = " OR d.Id IN (".$session->AccueilListDos.")"; }

		$sql = "SELECT DISTINCT p.id AS id
                  , p.Denomination_Courante_NP AS NomComplet
                  , d.fkDossier AS DossierId
                  , IFNULL( CONCAT( 'Nom d''usage : ' , IFNULL(p.NomUsage,'-'), '\n'
                                  , 'Nom de naissance : ' , IFNULL(p.Nom,'-'), '\n'
                                  , 'Date de naissance : ' , IFNULL(DATE_FORMAT(p.DateNaissance,'%d/%m/%Y'),'-'), '\n'
                                  , 'Lieu de naissance : ' , IFNULL(p.LieuNaissance,'-'), '\n'
																	, 'Numéro chrono : ' , IFNULL(dos.Ref,'-'), '\n'
                                  )
                          , ''
                          ) AS InfoDossier
            FROM hab_user_acces_c d
              JOIN peprotegee_completeread p ON (p.fkClient=d.fkClient AND p.fkDossier=d.fkDossier)
							LEFT JOIN do_dossier dos ON dos.fkClient = p.fkClient AND dos.id = d.fkDossier
            WHERE d.fkClient = '".$session->ClientId."' AND d.topArchive=0
              AND d.fkUser IN (".$session->UserId.",".$fkUserCopy.") AND d.xType='habUsrDosAcces' AND topAccueil='1'
            ORDER BY NomComplet ASC";
		//$logger->debug('AccueilController : TEST ');
		$logger->debug('AccueilController : la requête suivante va être exécutée : '.$sql);
		//$sql="SELECT fkPersProtegee AS id, xCivilite AS civilite, NomUsage, Nom FROM pe_personne, do_dossier WHERE do_dossier.fkClient = '".$session->ClientId."' AND do_dossier.fkClient = pe_personne.fkClient AND pe_personne.ID = fkPersProtegee ORDER BY IFNULL(NomUsage,Nom) ASC";

		$result = $db->fetchAll($sql);
		$session->dossierClient = $result;

		$session->PersonneProtegeeId='null';
		unset($session->libellePrecedent);

		if($session->Profil=='PROLIGHT')
		{
			$requete = "SELECT a.picto_fichier AS image, a.LibelleLong AS titre, a.Presentation AS texte,
						a.xAction AS ACTION_FORM, a.ParamName, a.ParamValue
						FROM vprolight_accueil a
						WHERE (a.fkClient=".$session->ClientId." OR a.fkClient=0)
						AND (a.Profils ='*' OR FIND_IN_SET('".$session->Profil."', a.Profils))
						AND (a.Statuts ='*' OR FIND_IN_SET('".$session->Statut."', a.Statuts) )
						ORDER BY a.Ordre";
			$logger->debug('AccueilController : la requête suivante va être exécutée : '.$requete);
			$result = $db->fetchAll($requete);
			$session->actions = $result;
			$this->_helper->layout->setLayout('accueil_light');
		}
		else
		{
			$requete = "SELECT t.Id
			, t.xTacheType as Tache
			, t.fkDossier
			, t.DEcheance as Date
			, IF(t.fkDossier=0,'-',CONCAT(IFNULL(p.NomUsage,IFNULL(p.Nom,'')),' ', IFNULL(p.Prenom,''))) AS nom
			, CONCAT(IF(t.fkDossier=0,'*** GLOBAL ***',p.Denomination_NP),' - ', t.Libelle) AS Libelle
			, IF(LENGTH(t.Libelle)<80,t.Libelle, CONCAT(SUBSTR(t.Libelle, 1, 80), '...')) AS ShortLibelle
			, t.Annotation
			, t.Importance
			, t.Ordre
			, CONCAT(IF( t.fkDossier=0
                 , 'TRANS:MonBureau/'
                 , CONCAT('TRANS:DossierMP?SESSION_DossierId=', t.fkDossier , '&SESSION_PersonneProtegeeId=', IFNULL(p.Id,'0'),'/../')
                 )
              , 'act_BpTache_UpdateSuivi?SESSION_BpId=', t.Id
              ) AS META_NAVIGATION
			FROM `bptache_completeread` t
			LEFT JOIN peprotegee_completeread p ON (t.fkClient=p.fkClient AND t.fkDossier=p.fkDossier)
			WHERE t.fkClient=".$session->ClientId." AND t.fkUserEnCharge=".$session->UserId." AND t.xType='BpTache' AND t.xStatut NOT IN ('Annulee','Validee') ORDER BY t.DEcheance ASC;";
			$logger->debug('AccueilController : la requête suivante va être exécutée : '.$requete);
			$result = $db->fetchAll($requete);
			$session->tache = $result;

			$requete = "  SELECT nm.LibelleCourt, c.Valeur,
						  CASE c.xNature
							WHEN 'CourrierMailAValider' THEN replace(nm.Filtre,'#SESSION_DcCourrierEmisValidationMail_FiltreInit#','".$session->ctxActAssTrDcCourrierEmisValidationMAILFiltreInit."')
							WHEN 'DocAAffecter' 		THEN replace(replace(nm.Filtre, '#SESSION_AssTrDcDocRecusAffecter_sqlStringInit#', '".str_replace("'",'"',$session->ctxActAssTrDcDocRecusAffecter_sqlStringInit)."'),'#SESSION_AssTrDcDocRecusAffecter_FiltreInit#','".$session->ctxActAssTrDcDocRecusAffecterFiltreInit."')
							WHEN 'DocAClasser' 			THEN replace(replace(nm.Filtre, '#SESSION_AssTrDcDocRecusClasser_sqlStringInit#', '".str_replace("'",'"',$session->ctxActAssTrDcDocRecusClasser_sqlStringInit)."'),'#SESSION_AssTrDcDocRecusClasser_FiltreInit#','".$session->ctxActAssTrDcDocRecusClasserFiltreInit."')
							WHEN 'DocATraiter' 			THEN replace(replace(nm.Filtre, '#SESSION_AssTrBpTacheDocUserListFiltre_sqlStringInit#', '".str_replace("'",'"',$session->ctxActAssTrBpTacheDocUserListFiltre_sqlStringInit)."'),'#SESSION_AssTrBpTacheDocUserListFiltreInit#','".$session->ctxActAssTrBpTacheDocUserListFiltreInit."')
							WHEN 'CourrierAConsulter' 	THEN replace(replace(nm.Filtre, '#SESSION_AssTrBpTacheCourWkfListFiltre_sqlStringInit#', '".str_replace("'",'"',$session->ctxActAssTrBpTacheCourWkfListFiltre_sqlStringInit)."'),'#SESSION_AssTrBpTacheCourWkfListFiltreInit#','".$session->ctxActAssTrBpTacheCourWkfListFiltreInit."')
							WHEN 'VirtAValiderMJPM' 	THEN replace(nm.Filtre, '#SESSION_ctxActVirementAValiderFiltre_sqlString#', '".str_replace("'",'"',$session->ctxActVirementAValiderFiltre_sqlString)."')
							WHEN 'VirtAValiderSup'		THEN replace(nm.Filtre, '#SESSION_ctxActVirementAValiderFiltre#', '".str_replace("'",'"',$session->ctxActVirementAValiderFiltre)."')
							WHEN 'VirtAValiderEnvoi'	THEN replace(nm.Filtre, '#SESSION_ctxActVirementAValiderFiltre#', '".str_replace("'",'"',$session->ctxActVirementAValiderFiltre)."')
							ELSE nm.Filtre
						  END as Filtre, nm.Ordre
						  FROM bp_compteur c
						  LEFT JOIN nmbpcompteur nm ON nm.Name=c.xNature
						  WHERE c.fkclient=".$session->ClientId." and c.fkuser=".$session->UserId."
						  AND c.xType='CptrUser'
						  ORDER BY nm.Ordre;";

			$logger->debug('AccueilController : la requête suivante va être exécutée : '.$requete);
			$result = $db->fetchAll($requete);
			$session->alerte1 = $result;
			//WHEN 'DocATraiter' 			THEN replace(replace(nm.Filtre, '#SESSION_AssTrBpTacheDocUserListFiltre_sqlStringInit#', '".str_replace("'",'"',$session->ctxActAssTrBpTacheDocUserListFiltre_sqlStringInit)."'),'#SESSION_AssTrBpTacheDocUserListFiltreInit#','".$session->ctxActAssTrBpTacheDocUserListFiltreInit."')
			// $requete = "SELECT t.Id

			/*$requete = "
			SELECT A.Id, A.fkDossier, A.Nom, A.Libelle, A.Date, A.META_NAVIGATION, A.META_NAVIGATION_DELETE, A.Info
			FROM (
					SELECT t.Id
					, t.fkDossier
					, IF(t.fkDossier=0,'-',CONCAT(IFNULL(p.NomUsage,IFNULL(p.Nom,'')),' ', IFNULL(p.Prenom,''))) as Nom
					, t.xNature_LibelleCourt AS Libelle
					, DATE_FORMAT(t.DCreation, '%d/%m/%Y') as Date
					, t.Lien AS META_NAVIGATION
					, CONCAT('DOWN:act_BpAlerte_Delete?POST_id2delete=', t.Id) AS META_NAVIGATION_DELETE
					, t.info AS Info
					, t.ordre AS 'ordre'
					, t.DCreation AS 'DCreation'
					FROM `bpalerte` t
					LEFT JOIN peprotegee_completeread p ON (t.fkClient=p.fkClient AND t.fkDossier=p.fkDossier)
					LEFT JOIN do_dossier do ON (do.fkClient=t.fkClient AND do.Id=t.fkDossier)
					WHERE t.fkClient=".$session->ClientId." AND t.xStatut != 'Traitee' AND t.fkUser=".$session->UserId." AND (do.topArchive=0 OR ISNULL(do.topArchive))
					UNION
					SELECT c.Id + 900000000 AS 'Id'
					, 0 AS 'fkDossier'
					, '-' AS 'Nom'
					, nm.LibelleCourt AS 'Libelle'
					, DATE_FORMAT(NOW(), '%d/%m/%Y') AS 'Date'
					, 'TRANS:MonBureau?SESSION_ProcessName=&SESSION_FiltreName=|%SESSION_UserId%|0|||&SESSION_DossierId=0&SESSION_PersonneProtegeeId=0/act_MsgMailIn_All_ListMAIL_MP' AS 'META_NAVIGATION'
					, 'TRANS:MonBureau?SESSION_ProcessName=&SESSION_FiltreName=|%SESSION_UserId%|0|||&SESSION_DossierId=0&SESSION_PersonneProtegeeId=0/act_MsgMailIn_All_ListMAIL_MP' AS 'META_NAVIGATION_DELETE'
					, CONCAT(nm.LibelleCourt, ' : ', Valeur) AS 'Info'
					, 0 AS 'ordre'
					, c.DCreation AS 'DCreation'
					FROM bp_compteur c
					LEFT JOIN nmbpcompteur nm ON nm.Name=c.xNature
					WHERE c.fkClient=".$session->ClientId." AND c.fkUser=".$session->UserId." AND c.xType='CptrUser' AND c.xNature='MailMPNonLu' AND c.Valeur > 0
				  ) A
			ORDER BY A.ordre ASC, A.DCreation ASC;";
			$logger->debug('AccueilController : la requête suivante va être exécutée : '.$requete);
			$result = $db->fetchAll($requete);
			$session->alerte = $result;*/

			$requete = "SELECT COUNT(*) AS cmpt, t.xNature_LibelleCourt AS Libelle
			FROM `bpalerte` t
			LEFT JOIN do_dossier do ON (do.fkClient=t.fkClient AND do.Id=t.fkDossier)
			WHERE t.fkClient=".$session->ClientId." AND t.xStatut != 'Traitee' AND t.fkUser=".$session->UserId." AND (do.topArchive=0 OR ISNULL(do.topArchive)) AND t.xNature NOT IN('RibAValider','DocATraiter','DocAAffecter','SoldeBancaireKO', 'CourrierMailAValider', 'VirtAConfirmer')
			GROUP BY  t.xNature_LibelleCourt
			ORDER BY t.ordre ASC, t.DCreation ASC";
			$logger->debug('AccueilController : la requête suivante va être exécutée : '.$requete);
			$result = $db->fetchAll($requete);
			$session->cats = $result;

			$requete = "SELECT t.Id
			, t.fkDossier
			, IF(t.fkDossier=0,'-',CONCAT(IFNULL(p.NomUsage,IFNULL(p.Nom,'')),' ', IFNULL(p.Prenom,''))) as Nom
			, t.xNature_LibelleCourt AS Libelle
			, DATE(t.DCreation) as Date
			, t.Lien AS META_NAVIGATION
			, CONCAT('DOWN:act_BpAlerte_Delete?POST_id2delete=', t.Id) AS META_NAVIGATION_DELETE
			, t.info_2 AS Info
			FROM `bpalerte` t
			LEFT JOIN peprotegee_completeread p ON (t.fkClient=p.fkClient AND t.fkDossier=p.fkDossier)
			LEFT JOIN do_dossier do ON (do.fkClient=t.fkClient AND do.Id=t.fkDossier)
			WHERE t.fkClient=".$session->ClientId." AND t.xStatut != 'Traitee' AND t.fkUser=".$session->UserId." AND (do.topArchive=0 OR ISNULL(do.topArchive)) AND t.xNature NOT IN('RibAValider','DocATraiter','DocAAffecter','SoldeBancaireKO', 'CourrierMailAValider', 'VirtAConfirmer')
			ORDER BY t.ordre ASC, t.DCreation ASC;
			//ORDER BY IF(t.xNature IN('RibAValider','VirtAConfirmer','DocATraiter','DocAAffecter','SoldeBancaireKO', 'CourrierMailAValider'),1,0) DESC, t.DCreation ASC";
			$logger->debug('AccueilController : la requête suivante va être exécutée : '.$requete);
			$result = $db->fetchAll($requete);
			$session->alerte2 = $result;

			if($session->Profil == 'PAR')
				$this->_helper->layout->setLayout('accueil_par');
			else
				$this->_helper->layout->setLayout('accueil');
		}
		if (!isset($session->menu1) || !isset($session->menu2))
			$this->addMenuInSession($session, $db);
	}
    /** LPO ajout des menu en session */
    private function    addMenuInSession($session, $db) {
			//alert($session->Options);
			//alert($fkUser);
            $sqlEspaceGestion = 'SELECT  fkClient, fkUser, NG, ND FROM nav_mitem WHERE fkClient IN (0, '.$session->ClientId.') AND fkUser IN (0, '.$session->UserId.')  AND xNavProfil="'.$session->Profil.'"'
								.' AND Name="DossierMP" AND (ISNULL(Options) OR FIND_IN_SET(Options,"'.$session->Options.'") > 0) ORDER BY fkClient DESC, fkUser DESC LIMIT 1';
            $res = $db->fetchAll($sqlEspaceGestion);
            $EspaceND = (isset($res[0]['ND'])?$res[0]['ND']:0);
            $EspaceNG = (isset($res[0]['NG'])?$res[0]['NG']:0);
            $fkClient = $res[0]['fkClient'];
            $fkUser = $res[0]['fkUser'];
        if (!isset($session->menu1)) {
            $sqlMenu1 = 'SELECT NG, ND FROM nav_mitem WHERE fkClient='.$fkClient.' AND fkUser='.$fkUser.' AND xNavProfil="'.$session->Profil.'" AND Position="Menu1" AND NG > '.$EspaceNG.' AND ND < '.$EspaceND
							.' AND (ISNULL(Options) OR FIND_IN_SET(Options,"'.$session->Options.'") > 0) GROUP BY fkPere, Libelle';
            $res = $db->fetchAll($sqlMenu1);
            $Menu1ND = (isset($res[0]['ND'])?$res[0]['ND']:0);
            $Menu1NG = (isset($res[0]['NG'])?$res[0]['NG']:0);
            $sqlMenu1Entries = 'SELECT NG, ND, xType, xNavProfil, Libelle, InfoBulle, ClasseCSS, CmdParam, CmdAttributsComp FROM nav_mitem WHERE fkClient='
                                .$fkClient.' AND fkUser='.$fkUser.' AND xNavProfil="'.$session->Profil.'" AND NG > '.$Menu1NG.' AND ND < '.$Menu1ND
								.' AND (ISNULL(Options) OR FIND_IN_SET(Options,"'.$session->Options.'") > 0) GROUP BY fkPere, Libelle ORDER BY NG';
            $res = $db->fetchAll($sqlMenu1Entries);
            $session->menu1 = $res;
        }
        if (!isset($session->menu2)) {
            $sqlMenu2 = 'SELECT NG, ND FROM nav_mitem WHERE fkClient='.$fkClient.' AND fkUser='.$fkUser.' AND xNavProfil="'.$session->Profil.'" AND Position="Menu2" AND NG > '.$EspaceNG.' AND ND < '.$EspaceND
							.' AND (ISNULL(Options) OR FIND_IN_SET(Options,"'.$session->Options.'") > 0) GROUP BY fkPere, Libelle';
            $res = $db->fetchAll($sqlMenu2);
            $Menu2ND = (isset($res[0]['ND'])?$res[0]['ND']:0);
            $Menu2NG = (isset($res[0]['NG'])?$res[0]['NG']:0);
            $sqlMenu2Entries = 'SELECT NG, ND, xType, xNavProfil, Libelle, InfoBulle, ClasseCSS, CmdParam, CmdAttributsComp FROM nav_mitem WHERE fkClient='
                                .$fkClient.' AND fkUser='.$fkUser.' AND xNavProfil="'.$session->Profil.'" AND NG > '.$Menu2NG.' AND ND < '.$Menu2ND
								.' AND (ISNULL(Options) OR FIND_IN_SET(Options,"'.$session->Options.'") > 0) GROUP BY fkPere, Libelle ORDER BY NG';
            $res = $db->fetchAll($sqlMenu2Entries);
            $session->menu2 = $res;
        }
    }

	// TRANS:DossierMP?SESSION_DossierId=', t.fkDossier , '&SESSION_PersonneProtegeeId=', IFNULL(p.Id,'0') , '/../
}
