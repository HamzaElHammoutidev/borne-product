<?php

/**
 * PreparationcourrierController
 *
 * @author
 * @version
 */

function jasperize_text($src)
{
  //$logger = Zend_Registry::get("loggerCourriers");
  //$logger->debug('AVANT remplace : ' . $src);
  // GBA 2011-03-17 Rustine Bug Jasper (ne restitue pas la taille de la police définie dans le texte html.
  //On contourne cela par un replace des tailles à l enregistrement puis à l inverse a la restitution

  // BLE 2019-09-24 - Ajustement des recherches/remplace en début de tableau pour remédier pour bug de formatage editeur de texte + Interprétation Jasper
  //$src = str_ireplace('</ul><div><br></div>', '</ul>', $src);

  // BLE 2019-09-24 : simplification de la syntaxe <br>
  $src = str_ireplace('<br />', '<br>', $src);


  $search = array("\r", "\n", "</ul><br>", "</ul>", "<br> <ul>", "em>", "strong>", "&rsquo;", "font-size: 10px;", "font-size: 11px;", "font-size: 12px;", "#AMP#", "&lt;");
  $replace = array("", "", "</ul>", "</ul><br>", "<ul>", "i>", "b>", "&#39;", "font-size: 7px;", "font-size: 8px;", "font-size: 9px;", "&", "");

  $src = str_ireplace($search, $replace, $src);
  //$logger->debug('APRES remplace : ' . $src);

  //BLE 2020-04-01 - Résolution du problème de saut de ligne : substitution des balises "div" superflues par de simples "<br>"
  $src = jasperize_text_cleanSautDeLigne($src);

  return $src;
}


function jasperize_text_cleanSautDeLigne($src)
{

	//BLE 2020-04-01 - Résolution du problème de saut de ligne : substitution des balises "div" superflues par de simples "<br>"

    //-- Traitement des <DIV> sans texte
	$src = str_ireplace('<div><span style="text-decoration: underline;"><br></span></div>', '<br>', $src);

	$src = str_ireplace('<div><br></div>', '', $src);
	$src = str_ireplace('<div>&nbsp;</div>', '', $src);
	$src = str_ireplace('<div><i><br></i></div>','', $src);
	$src = str_ireplace('<div><b><br></b></div>','', $src);

	$src = str_ireplace('<p><br></p>', '', $src);
	$src = str_ireplace('<p>&nbsp;</p>', '', $src);
	$src = str_ireplace('<p><i><br></i></p>','', $src);
	$src = str_ireplace('<p><b><br></b></p>','', $src);

	//-- Suppression et Remplacement des balises <DIV>
	$src = str_ireplace('<div />', '', $src);
	$src = str_ireplace('<div/>', '', $src);
	$src = str_ireplace('</div>','', $src);
	$src = str_ireplace('<div>','<br>', $src);
	$src = preg_replace('/<div(((?!>).)*)>/','<br>', $src);

	//-- Suppression et Remplacement des balises <P>
	$src = str_ireplace('<p />', '', $src);
	$src = str_ireplace('<p/>', '', $src);
	$src = str_ireplace('</p>','', $src);
	$src = str_ireplace('<p>','<br><br>', $src);
	$src = preg_replace('/<p(((?!>).)*)>/','<br><br>', $src);

	//-- Suppression des balises <TABLE>, <THEAD>, <TH>, <TBODY>, <TR>, <TD>
	$src = preg_replace('/<table(((?!>).)*)>/','', $src);
	$src = str_ireplace('</table>', '', $src);
	$src = preg_replace('/<thead(((?!>).)*)>/','', $src);
	$src = str_ireplace('</thead>', '', $src);
	$src = preg_replace('/<tr(((?!>).)*)>/','', $src);
	$src = str_ireplace('</tr>', '', $src);
	$src = preg_replace('/<th(((?!>).)*)>/','', $src);
	$src = str_ireplace('</th>', '', $src);
	$src = preg_replace('/<tbody(((?!>).)*)>/','', $src);
	$src = str_ireplace('</tbody>', '', $src);
	$src = preg_replace('/<td(((?!>).)*)>/','', $src);
	$src = str_ireplace('</td>', '', $src);

	//-- Remplacement des caractères spéciaux
	$src = str_ireplace('❑','[_]', $src);
	$src = str_ireplace('➢','-', $src);

	return $src ;
}



require_once 'Zend/Controller/Action.php';
require_once "../application/classes/listeFonction.php";

class PreparationcourrierController extends Zend_Controller_Action
{
  public function vignetteAction()
  {
    $this->_helper->layout->disableLayout();
    $session = Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $params = ContextsManager::getInstance()->getRequest()->getParams();
    $DocumentId = base64_decode($params['Prm02']);
    $sql = "SELECT * FROM tr_document WHERE fkClient=" . $session->ClientId . " AND Id = " . $DocumentId;
    $this->view->fileInfo = $db->fetchAll($sql);
    $this->view->ClientId = $session->ClientId;
    $this->view->DocumentId = $DocumentId;
  }

  /**
   * The default action - show the home page
   */


  public function indexAction()
  {
    $messErreur = "";
    $session = Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();

    /* bloc personne protégé */
    $idPersonne = $session->PersonneProtegeeId;
    $sql = "SELECT `fkClient`,`DossierId`,`DossierRef`,`PersonneId`,`Identite`,`Prenom`,`NomUsage`,`FichierPhoto`,`SituationPersonnelle`,CONCAT(ifnull(`Adresse`,''),'\nTél : ',ifnull(`TelFixe`,'')) AS `Adresse`,`ProjetDeVie`,`Mesure` FROM `synt_dossier` WHERE `PersonneId` = '" . $idPersonne . "' LIMIT 1";
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $result = $db->fetchAll($sql);
    $session->infoPersonneProtegee = $result[0];
    $session->DossierId = $result[0]["DossierId"];



    if (!empty($session->messageSuppression)) {
      $this->view->message = $session->messageSuppression;
      $messErreur = "<br>";
      unset($session->messageSuppression);
    }

    $post_adresseChangement = ContextsManager::getInstance()->getRequest()->getParam("adresseChangement");
    //$page = $this->_getParam('page');
    $page = ContextsManager::getInstance()->getRequest()->getParam("page");

    //Destruction des courriers cochés si on arrive sur la page sans variables post
    $post_idCourrier = ContextsManager::getInstance()->getRequest()->getParam("idCourrier");
    $post_changeOrdre = ContextsManager::getInstance()->getRequest()->getParam("changeOrdre");
    $post_envoyer = ContextsManager::getInstance()->getRequest()->getParam("envoyer");
    $post_supprimer = ContextsManager::getInstance()->getRequest()->getParam("supprimer");
    if (
      !isset($post_caseCochee) &&
      !isset($post_envoyer) &&
      !isset($post_supprimer) &&
      !isset($post_changeOrdre) &&
      !isset($post_idCourrier) &&
      !isset($page) &&
      empty($session->assistantNotification)
    ) {
      unset($session->courrierCoche);
    }

    $page = ($page == '' ? 1 : $page);
    $this->view->numeroPage = $page;
    if (!empty($post_adresseChangement)) {
      $lepost = ContextsManager::getInstance()->getRequest()->getParams();
      //Zend_debug::dump($lepost);die();
      $session->lePostPreparationCourrier = $lepost;
      $this->modifSession($lepost['check'], $page); //On enregistre les modifications effectuées
      //redirection vers la bonne page
      //$this->getHelper('redirector')->gotoSimpleAndExit('index', 'preparationcourrier',null,array('page'=>$post_adresseChangement));
      $xml = base64_encode(urlencode("TRANS:/../act_AssCourrierPreparation?POST_page=" . $post_adresseChangement));
      $xml = str_replace("%3D", "=", $xml);
      //$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array("xml"=>$xml,'page'=>$post_adresseChangement));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
    }
    if (!empty($session->lePostPreparationCourrier)) {
      ContextsManager::getInstance()->getRequest()->setParams($session->lePostPreparationCourrier);
      unset($session->lePostPreparationCourrier);
    }
    // On enlève les variable de session contenant les liens vers les menus
    unset($session->actionEnCours);
    unset($session->nouvellesActions);
    unset($session->dossiers);
    unset($session->archives);



    $xml = base64_encode("DOWN://act_AssCourrierPreparation_Create");
    $tableau[] = array("url" => array('controller' => "index", 'action' => "index", "xml" => $xml), "libelle" => "Nouveau courrier");
    $session->nouvellesActions = $tableau;
    $session->titremenu = "Courrier";

    $liensUtiles = array(
      /*array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet'),
          array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet')*/);
    $this->view->liensUtiles = $liensUtiles;
    $this->view->title = "Courriers";

    $logger = Zend_Registry::get("logger");

    if (!empty($post_supprimer)) {
      $lepost = ContextsManager::getInstance()->getRequest()->getParams();
      $this->modifSession($lepost['check'], $page); //On enregistre les modifications effectuées

      if (empty($session->courrierCoche)) {
        $this->view->message = $messErreur . "Aucun courrier sélectionné";
        $messErreur = "<br>";
      } else {
        // Appel à la PS de suppression :
        $registry = Zend_Registry::getInstance();
        $dbConfig = $registry->get('dbConfig');

        $mysqli = new mysqli(
          $dbConfig->db->params->host,
          $dbConfig->db->params->username,
          $dbConfig->db->params->password,
          $dbConfig->db->params->dbname
        ) or die('Error connecting to mysql: ' . mysqli_error($mysqli));

        // Passage en UTF8 des infos
        $requeteInit = "SET NAMES UTF8;";
        $mysqli->multi_query($requeteInit);

        foreach ($session->courrierCoche as $page => $reste) {
          foreach ($reste as $idCourrier) {
            $sql = "CALL PS_DcGenerique_Delete_Val(@xml, " . $session->UserId . ", " . $session->ClientId . ", " . $session->DossierId
              . ", '" . $idCourrier . "'); SELECT @xml;";

            $logger->debug('preparationcourrier / index pour la suppression : exécution de la requête : ' . $sql);
            $res = $mysqli->multi_query($sql);

            if ($res) {
              $results = 0;
              do {
                if ($result = $mysqli->store_result()) {
                  $xml = $result->fetch_row();

                  $result->free();
                  if ($xml[0] != "<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>") {
                    //throw new Exception("Erreur de suppression d'un courrier");
                    $this->view->message .= $messErreur . "Erreur lors de la suppression du courrier n°.$idCourrier.<br>";
                    $messErreur = "<br>";
                  }
                }
              } while ($mysqli->next_result());
            } else {
              //throw new Exception("Erreur d'appel à la fonction");
              $this->view->message .= $messErreur . "Erreur d'appel à la procédure PS_DcGenerique_Delete_Val.<br>";
              $messErreur = "<br>";
            }
          }
        }
        $mysqli->close();
        unset($session->courrierCoche);
      }
    }
    /*Zend_debug::dump($session->ClientId,"client id = ");
    Zend_debug::dump($session->DossierId, "dossier id = ");die();*/
    //DMaj
    $requete = "SELECT Id, DCreation, courrier_destinataire, courrier_objet
          FROM dccourrieremis
          WHERE fkClient=" . $session->ClientId . "
              AND fkDossier=" . $session->DossierId . "
              AND xStatut IN ('Initialise', 'OkPourFusion', 'Genere', 'OkPourEnvoi')
              AND TopSuppr=0 ";


    // Appel à la fontion de tri :
    // par défaut, c'est la date par ordre décroissant:


    $actif = ContextsManager::getInstance()->getRequest()->getParam('actif');
    $croissant = ContextsManager::getInstance()->getRequest()->getParam('croissant');
    $decroissant = ContextsManager::getInstance()->getRequest()->getParam('decroissant');
    if (!empty($post_changeOrdre)) {
      $orberBy_array = triOrder($post_changeOrdre, $actif, $croissant, $decroissant);
      $ordre = $orberBy_array['ordre'];
      $actif = $orberBy_array['actif'];
    } else {
      $ordre = ($croissant == 'oui' ? 'croissant' : 'decroissant');
    }

    if (empty($actif)) {
      $actif = 'date';
      $ordre = 'decroissant';
    }

    $orderBy = "ORDER BY ";
    if ($actif == 'date') {
      $orderBy .= "DCreation"; //DMaj
    } elseif ($actif == 'destinataire') {
      $orderBy .= "courrier_destinataire";
    } elseif ($actif == 'objet') {
      $orderBy .= "courrier_objet";
    }

    $fc = Zend_Controller_Front::getInstance();
    if ($ordre == 'croissant') {
      $this->view->icone = "<img src='" . $fc->getBaseUrl() . "/img/icone_down.gif'>";
      $this->view->croissant = 'oui';
      $this->view->decroissant = "";
      $orderBy .= " ASC";
    } else {
      $this->view->icone = "<img src='" . $fc->getBaseUrl() . "/img/icone_up.gif'>";
      $this->view->croissant = '';
      $this->view->decroissant = "oui";
      $orderBy .= " DESC";
    }
    $this->view->actif = $actif;

    $requete .= $orderBy;

    $logger->debug('Requete de garnissage de la page de préparation des courriers : ' . $requete);
    $result = $db->fetchAll($requete);

    $tableau = array();
    foreach ($result as $resultat) {
      $date = conversionDateEGD($resultat["DCreation"], false);  //DMaj
      $tableau[] = array('id' => $resultat['Id'], 'date' => $date, 'destinataire' => $resultat["courrier_destinataire"], 'objet' => $resultat["courrier_objet"]);
    }

    $this->verifPageSession($tableau, (int) nombre_page_preparation_courrier);

    Zend_View_Helper_PaginationControl::setDefaultViewPartial('common/pagination3.phtml');
    $page = Zend_paginator::factory($tableau);
    $page->setItemCountPerPage((int) nombre_page_preparation_courrier);
    $page->getItemsByPage($this->_getParam('page'));
    $page->setCurrentPageNumber($this->_getParam('page'));
    $this->view->listeCourrier = $page;
    $numeroPage = ($this->view->numeroPage == '' ? 1 : $this->view->numeroPage);

    $this->_helper->layout->setLayout('preparationcourrier');


    //if(!empty($post_caseCochee)|| $post_caseCochee==='0')
    $page = $this->_getParam('page');

    if (!empty($post_idCourrier)) {
      $session->CourrierId = $post_idCourrier;
      $session->DocumentId = $post_idCourrier;
      $xml = base64_encode("DOWN://act_AssCourrierPreparation_Update");
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
    }
    if (!empty($post_envoyer) || $session->assistantNotification == 'active' || $session->assistantNotification == 'envoi') {
      $redirectionVersConfirmation = false;
      if (empty($session->assistantNotification)) {
        $lepost = ContextsManager::getInstance()->getRequest()->getParams();
        $this->modifSession($lepost['check'], $page); //On enregistre les modifications effectuées
      } else {

        if ($session->assistantNotification == 'envoi') {
          $redirectionVersConfirmation = true;
        }
        unset($session->assistantNotification);
      }
      // Des courriers ont été cochés?
      if (empty($session->courrierCoche)) // NON
      {
        $this->view->message .= $messErreur . "Aucun courrier sélectionné";
        $messErreur = "<br>";
      } else {
        // Mettre les courriers cochés à l'état "prêt à envoyer"
        $registry = Zend_Registry::getInstance();
        $dbConfig = $registry->get('dbConfig');

        $mysqli = new mysqli(
          $dbConfig->db->params->host,
          $dbConfig->db->params->username,
          $dbConfig->db->params->password,
          $dbConfig->db->params->dbname
        ) or die('Error connecting to mysql: ' . mysqli_error($mysqli));

        // Passage en UTF8 des infos
        $requeteInit = "SET NAMES UTF8;";
        $mysqli->multi_query($requeteInit);


        $logger = Zend_Registry::get("logger");
        foreach ($session->courrierCoche as $page => $reste) {
          foreach ($reste as $idCourrier) {
            $logger->debug('num courrier = ' . $idCourrier);
            //test pour savoir si le courrier doit être fusionné
            $db = Zend_Db_Table_Abstract::getDefaultAdapter();
            $select = "SELECT `xStatut` FROM `tr_document` WHERE `tr_document`.`Id` =" . $idCourrier;
            $result = $db->fetchAll($select);
            if ($result[0]['xStatut'] == 'Initialise' || $result[0]['xStatut'] == 'OkPourFusion') {
              //fusion du courrier
              $this->preparerAction($idCourrier);
            } //fin de fusion du courrier

            $sql = "CALL PS_DcCourrierEmis_UpdateStatut_Val(@xml, " . $session->UserId . ", " . $session->ClientId . ", " . $session->DossierId
              . ", '" . $idCourrier . "', 'OkPourEnvoi'); SELECT @xml;";

            $logger->debug('preparationcourrier / index pour l\'envoi de courrier : exécution de la requête : ' . $sql);
            $res = $mysqli->multi_query($sql);

            if ($res) {
              $results = 0;
              do {
                if ($result = $mysqli->store_result()) {
                  $xml = $result->fetch_row();

                  $result->free();
                  if ($xml[0] != "<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>") {
                    //throw new Exception("Erreur de l'envoi d'un courrier");
                    $this->view->message .= $messErreur . "Erreur lors de l'envoi du courrier n°.$idCourrier.<br>";
                    $messErreur = "<br>";
                  }
                  $logger->debug('Réponse appel update Statut : ' . $xml[0]);
                }
              } while ($mysqli->next_result());
            } else {
              //throw new Exception("Erreur d'appel à la fonction");
              $this->view->message .= $messErreur . "Erreur d'appel à la procédure PS_DcCourrierEmis_UpdateStatut_Val.<br>";
              $messErreur = "<br>";
            }
          }
        }
        $mysqli->close();

        if ($redirectionVersConfirmation) {
          $listeEnvoi = array();
          foreach ($session->courrierCoche as $page => $reste) {
            foreach ($reste as $idCourrier) {
              $listeEnvoi[$idCourrier]['check'] = 'on';
            }
          }
          $session->courrierCocheEnvoi[1] = $listeEnvoi;
          unset($session->courrierCoche);
          $xml = base64_encode(urlencode("TRANS:DossierMP/act_AssCourrierEnvoi/act_AssCourrierEnvoi_Confirm"));
          $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
        } else {
          unset($session->courrierCoche);
          $xml = base64_encode(urlencode("TRANS:/../act_AssCourrierPreparation"));
          $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
        }
        //$this->getHelper('redirector')->gotoSimpleAndExit('index', 'preparationcourrier');
      }
    }
  }

  public function nouveauAction()
  {

    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $session = Zend_Registry::get('session');

    unset($session->actionEnCours);
    unset($session->nouvellesActions);
    unset($session->dossiers);
    unset($session->archives);

    $liensUtiles = array(
      /*array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet'),
          array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet')*/);
    $this->view->liensUtiles = $liensUtiles;

    $logger = Zend_Registry::get("logger");
    $this->view->title = "Courriers";

    $post_ligne = ContextsManager::getInstance()->getRequest()->getParam("ligne");
    if ($post_ligne == '##retourAction##') {
      $this->_forward('index');
    } else {

      $sql= "SELECT Valeur FROM tr_preference WHERE fkClient = :fkClient AND fkUser = 0 AND Name = 'MasqueModeleTaq'";

      $data = ["fkClient" => strval($session->ClientId)];
      $result = $db->query($sql,$data)->fetchAll();
      $pref_valeur = $result[0]['Valeur'];
	  
  	  $sql= "SELECT FIND_IN_SET('EDITEURV2',cc.Options) AS topEditeurV2 FROM ecommerce.compte_client cc WHERE cc.ccl_id=".$session->ClientId;

      $data = ["fkClient" => strval($session->ClientId)]; 
      $result = $db->query($sql)->fetchAll();
      $topEditeurV2 = $result[0]['topEditeurV2'];
      
      $condition = $pref_valeur == 1
        //? 'ct.m_fkClient = :fkClient AND ct.v_fkClient = :fkClient'
        ? "ct.m_fkClient = :fkClient AND ct.v_fkClient = :fkClient AND ct.v_xType = 'CourrierType'"
        //: "(ct.m_fkClient = 0 OR ct.m_fkClient = :fkClient) AND (ct.v_fkClient = 0 OR ct.v_fkClient = :fkClient)";
        : "ct.m_fkClient = :fkClient AND ct.v_fkClient = :fkClient AND ct.v_xType IN ('CourrierType','CourrierTypeRef')";
      $condition2 = $pref_valeur == 1
        ? 0
        : "ct.m_fkClient = 0 AND ct.v_fkClient IN (0,:fkClient) AND ct.m_xType = 'CourrierType'";

      $sql = "
        (SELECT
          IF(m_xType = 'CourrierType',ct.m_fkClient,0) AS 'm_fkClient',
          IF(v_xType = 'CourrierType',ct.v_fkClient,0) AS 'v_fkClient',
          ct.m_xNatureLibelleLong AS m_xNatureLibelle,
          CONCAT(ct.m_Intitule, '<br/>', IF(ct.m_topActif = 0, ' <font style= \"color:red;\"><i>Inactif </i></font>',''), ' <i><b>', IF(".$topEditeurV2." > 0, IF(ct.m_topCollabora = 1,'(Nouvel éditeur)',''),''),'</b></i>') AS 'm_Intitule',
          -- CONCAT(ct.m_Intitule, ' <br/><i>', IF(ct.m_topCollabora = 1 AND ".$topEditeurV2." > 0,'<b>(nouveau modèle)</b>',''),'</i>') AS 'm_Intitule',
          IFNULL(ct.m_Description, '&nbsp;') AS m_Description,
          CONCAT('TRANS:/../', ct.m_xActionChoixSources) AS m_xActionChoixSources,
          CONCAT(HtmlToText_v2(ct.v_Intitule), IF(ct.v_topActif = 0, ' <font style= \"color:red;\"><i> - Inactive</i></font>','')) AS var_Intitule,
          ct.v_Description,
          ct.m_Name,
          ct.v_Id -- ,
        FROM ctvariante ct
        JOIN (SELECT IFNULL(hur.fkUser,0) AS id
            FROM hab_role hr
            LEFT JOIN hab_user_role hur
              ON hur.fkRole = hr.Id
              AND hur.fkUser = " . $session->UserId . "
            WHERE hr.LibelleCourt = 'ModeleCourrier') hab
        WHERE
          {$condition}
          AND ct.v_xStatut = 'Permanent'
          AND IF(hab.id = 0,ct.m_topActif = 1,1)
          AND ct.m_topArchive = 0
          AND ct.m_topSuppr = 0
          AND IF(hab.id = 0,ct.v_topActif = 1,1)
          AND ct.v_topArchive = 0
          AND ct.v_topSuppr = 0
        )
        UNION
        (SELECT
          ct.m_fkClient AS 'm_fkClient',
          ct.v_fkClient AS 'v_fkClient',
          ct.m_xNatureLibelleLong AS m_xNatureLibelle,
          CONCAT(ct.m_Intitule, IF(ct.m_topActif = 0, ' <i>(Modèle inactif)</i>',''), ' <br/><i><b>', IF(".$topEditeurV2." > 0, IF(ct.m_topCollabora = 1,'(Nouvel éditeur)',''),''),'</b></i>') AS 'm_Intitule',
          -- CONCAT(ct.m_Intitule, ' <br/><i>', IF(ct.m_topCollabora = 1 AND ".$topEditeurV2." > 0,'<b>(nouveau modèle)</b>',''),'</i>') AS 'm_Intitule',
          IFNULL(ct.m_Description, '&nbsp;') AS m_Description,
          CONCAT('TRANS:/../', ct.m_xActionChoixSources) AS m_xActionChoixSources,
          CONCAT(HtmlToText_v2(ct.v_Intitule), IF(ct.v_topActif = 0, ' <i>(Variante inactive)</i>','')) AS var_Intitule,
          ct.v_Description,
          ct.m_Name,
          ct.v_Id -- ,
        FROM ctvariante ct
        JOIN (SELECT IFNULL(hur.fkUser,0) AS id
            FROM hab_role hr
            LEFT JOIN hab_user_role hur
              ON hur.fkRole = hr.Id
              AND hur.fkUser = " . $session->UserId . "
            WHERE hr.LibelleCourt = 'ModeleCourrier') hab
        LEFT JOIN (SELECT id AS 'ModelesCopies' FROM cor_ct_modele WHERE fkClient = :fkClient AND xType = 'CourrierTypeRef' LIMIT 1) a
          ON 1=1
        WHERE
          {$condition2}
          AND ISNULL(ModelesCopies)
          AND ct.v_xStatut = 'Permanent'
          AND IF(hab.id = 0,ct.m_topActif = 1,1)
          AND ct.m_topArchive = 0
          AND ct.m_topSuppr = 0
          AND IF(hab.id = 0,ct.v_topActif = 1,1)
          AND ct.v_topArchive = 0
          AND ct.v_topSuppr = 0
        )
    UNION
    (SELECT
        IF(m_xType = 'CourrierType',ct.m_fkClient,0) AS 'm_fkClient',
        IF(v_xType = 'CourrierType',ct.v_fkClient,0) AS 'v_fkClient',
        'Favori' AS m_xNatureLibelle, 
        CONCAT(ct.m_Intitule, '<br/>', IF(ct.m_topActif = 0, ' <font style= \"color:red;\"><i>Inactif </i></font>',''), ' <i><b>', IF(".$topEditeurV2." > 0, IF(ct.m_topCollabora = 1,'(Nouvel éditeur)',''),''),'</b></i>') AS 'm_Intitule',
        IFNULL(ct.m_Description, ' ') AS m_Description, 
        CONCAT('TRANS:/../', ct.m_xActionChoixSources) AS m_xActionChoixSources, 
        CONCAT(HtmlToText_v2(ct.v_Intitule), IF(ct.v_topActif = 0, ' (Variante inactive)','')) AS var_Intitule, 
        ct.v_Description, 
        ct.m_Name, 
        ct.v_Id 
    FROM ctvariante ct
    JOIN (SELECT IFNULL(hur.fkUser,0) AS id
            FROM hab_role hr
            LEFT JOIN hab_user_role hur
              ON hur.fkRole = hr.Id
              AND hur.fkUser = " . $session->UserId . "
            WHERE hr.LibelleCourt = 'ModeleCourrier') hab
    WHERE
          {$condition}
      AND ct.m_Favori = 1
      AND ct.v_xStatut = 'Permanent'
      AND IF(hab.id = 0,ct.m_topActif = 1,1)
      AND ct.m_topArchive = 0
      AND ct.m_topSuppr = 0
      AND IF(hab.id = 0,ct.v_topActif = 1,1)
      AND ct.v_topArchive = 0
      AND ct.v_topSuppr = 0
    )

        ORDER BY 3, 4, 7;
      ";
	  
      $result = $db->query($sql, $data)->fetchAll();

      $logger->debug("Nouveau courrier : requete jouée : " . $sql);

      $this->view->process_name = "prc_Publipostage";
      $this->view->requete = $result;
      $this->view->mask = $pref_valeur == 0 ? true : false;

      $sql= "SELECT IF(COUNT(ccl.ccl_id) > 0, 1,0) AS Editeurv2
            FROM ecommerce.compte_client ccl
            LEFT JOIN egd.cor_ct_modele ct ON ct.fkClient=ccl.ccl_id
              WHERE ccl.ccl_id=".$session->ClientId." AND ccl.Options LIKE '%EditeurV2%'
              AND ct.xNature = 'Master'
              AND ct.topCollabora=0
              AND ccl.ccl_date_creation > 20240705;";

      $result = $db->query($sql)->fetchAll();
      $editeurv2 = $result[0]['Editeurv2'];
      $this->view->affiche = $editeurv2 == 0 ? true : false;

      $post_action = ContextsManager::getInstance()->getRequest()->getParam("actionSubmit");
      if (!empty($post_action)) {
        // Appel à la PS
        $modele = ContextsManager::getInstance()->getRequest()->getParam("modele");
        $variante = (int) ContextsManager::getInstance()->getRequest()->getParam("variante");
        $data = [
          "userId" => $session->UserId,
          "clientId" => $session->ClientId,
          "variante" => $variante,
        ];
        if ($session->ProcessName === 'prc_CourrierPreparation') {
			
			
          $query = "
            CALL PS_DcCourrierEmis_Create_Val(
              @xml,
              :userId,
              :clientId,
              :dossierId,
              :modele,
              :variante,
              :personId,
              :obligationId,
              :bienId);
          ";
          $data['dossierId'] = $session->DossierId;
          $data['modele'] = $modele;
          $data['personId'] = empty($session->PersonneId) ? 'NULL' : $session->PersonneId;
          $data['obligationId'] =  empty($session->ObligationId) ? 'NULL' : $session->ObligationId;
          $data['bienId'] = empty($session->BienId) ? 'NULL' : $session->BienId;
        }
        if ($session->ProcessName === 'prc_Publipostage')
          $query = "
            CALL PS_DcMoCorEmisVariante_CreateCopy_Val(
              @xml,
              :userId,
              :clientId,
              null,
              :variante,
              null,
              'Temporaire')
          ";

        $logger->debug('[preparationcourrier] / nouveau : exécution de la requête : ' .  print_r([
          "query" => $query,
          "data" => $data
        ], true));

        if (isset($query)) {
          $init = $db->query($query, $data);
          while ($init->nextRowset());
          $stmt = $db->query("SELECT @xml");
          $xml = $stmt->fetchAll()[0]['@xml'];
          $xml = simplexml_load_string($xml);
          $logger->debug('xml' . print_r($xml, true));
          foreach ($xml->param as $value) {
            if ((string) $value->paramName === 'app_code_retour' && (string) $xml->param[0]->paramValue !== '001')
              throw new Exception("[preparationCourrier PS_DcCourrierEmis_Create_Val failed]" . print_r($xml, true));
            if ((string) $value->paramName === 'ctx_NumCourrierEmisAffecte')
              $id2update = (int) $value->paramValue;
            if ((string) $value->paramName === 'DocumentId')
              $documentId = (int) $value->paramValue;
            if ((string) $value->paramName === 'id2update')
              $id2update = (int) $value->paramValue;
            if ((string) $value->paramName === 'ProcessName')
              $ProcessName = $value->paramValue;
          }
          //$action = $session->ProcessName === 'prc_Publipostage' ? 'TRANS:/act_DcMoCorEmisVariante_UpdateTexte' : $post_action;
          $action = $session->ProcessName === 'prc_Publipostage' ? 'act_DcMoCorEmisVariante_UpdateTexte' : $post_action;
          //$action = $session->ProcessName === 'prc_Publipostage' ? 'act_DcMoCorEmisVariante_UpdateTexte' : $post_action;
		  $logger->debug('condition check : '.$ProcessName);
		  if ($ProcessName == 'prc_PubliCollabora'){
			$logger->debug('condition OK : prc_PubliCollabora ');
			$session->ProcessName = 'prc_PubliCollabora';
			$action = 'DOWN:/act_DcCourrierEmis_PubliCreateCollabora';
		  }
          $params = [
            'xml' => base64_encode(urlencode($action)),
            base64_encode('id2update') => base64_encode($id2update)
          ];
          $session->id2update = $id2update;

          if (isset($documentId)){
			$session->DocumentId = $documentId;

			//$params[base64_encode('DocumentId')] = base64_encode($documentId);
            //$params[base64_encode('documentId')] = base64_encode($documentId);
            //$params['SESSION_DocumentId'] = $documentId;
            //$params[base64_encode('SESSION_DocumentId')] = base64_encode($documentId);
          }
		  
		  $logger->debug('avant redirection : $ProcessName='.$ProcessName.' | $action='.$action.' | $id2update='.$id2update);
		  
          $this
            ->getHelper('redirector')
            ->gotoSimpleAndExit('index', 'index', null, $params);
        } else throw new Exception("[PreparationCourrier.nouveauAction] no process_name provided");
      }
      $this->_helper->layout->setLayout('nouveaucourrier');
    }
  }

  public function detailAction()
  {
    $session = Zend_Registry::get('session');
    $logger = Zend_Registry::get("logger");
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $liensUtiles = array(
      /*array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet'),
          array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet')*/);
    $this->view->liensUtiles = $liensUtiles;

    unset($session->actionEnCours);
    unset($session->nouvellesActions);
    unset($session->dossiers);
    unset($session->archives);

    //$xmlNouveau = base64_encode("TRANS:DossierMP//act_AssCourrierPreparation//act_AssCourrierPreparation_Create");
    //$xmlSupprimer = base64_encode(urlencode("TRANS:/../act_AssCourrierPreparation_Delete"));
    //$tableau[] = array("url"=>array('controller'=>"index",'action'=>"index","xml"=>$xmlNouveau), "libelle"=>"Nouveau courrier");
    //$tableau = array();
    //$tableau[] = array("url"=>array('controller'=>"index",'action'=>"index","xml"=>$xmlSupprimer), "libelle"=>"Supprimer");
    //$session->nouvellesActions=$tableau;
    $session->titremenu = "Courrier";
    $session->titremenu = "Courrier";
    $this->view->title = "Courriers";


    // --------------- Doit-on le fusionner ? ------------------------------------------
    $post_fusionner = ContextsManager::getInstance()->getRequest()->getParam("fusionner");
    if (!empty($post_fusionner)) {
      $this->preparerAction();
    }
    $post_adresseVisu = ContextsManager::getInstance()->getRequest()->getParam("adresseVisu");
    $post_visualiser = ContextsManager::getInstance()->getRequest()->getParam("visualiser");
    if ($post_adresseVisu && !empty($post_visualiser)) {
      // Téléchargement du fichier sur le poste client
      if (preg_match('/msie|(microsoft internet explorer)/i', $_SERVER['HTTP_USER_AGENT'])) {
        header('Cache-Control: must-revalidate, post-check=0, pre-check=0');
        header('Pragma: public');
      } else {
        header('Pragma: no-cache');
      }
      header('Content-Disposition: attachment; filename=' . basename($post_adresseVisu));
      header('Content-Type: application/octet-stream');
      header('Content-Length: ' . filesize($post_adresseVisu));
      header('Content-Transfer-Encoding: binary');
      header('Expires: 0');
      readfile($post_adresseVisu);
      exit;
    }

    // Récupération du numéro de courrier et chargement des informations adéquates
    if (!empty($session->CourrierId)) {
      $idCourrier = $session->CourrierId;


      $requete = "SELECT dcc.URL_acces_doc, ctv.v_NomFichier AS modele, ctv.m_Intitule AS modele_intitule , dcc.c_resume,dcc.Url_Zoho, ctv.m_xActionChoixSources , dcc.xStatut, dcc.v_Intitule, dcc.m_Intitule, dcc.v_NomFichierVignette, dcc.Courrier_Envoi_NB_Couleur, dcc.Courrier_Envoi_Affr, dcc.Courrier_Envoi_ARDemat, dcc.ArchLegDuree, dcc.ArchStdDuree
            FROM dccourrieremis_completeread dcc
              LEFT JOIN ctvariante ctv ON (ctv.m_Name=dcc.xModele AND ctv.v_intitule=dcc.v_intitule)
            WHERE fkClient=" . $session->ClientId . "
              AND fkDossier=" . $session->DossierId . " AND Id=" . $idCourrier;
      $logger->debug("Detail Courrier : la requete jouée est : " . $requete);
      $result = $db->fetchAll($requete);
      foreach ($result as $resultat) {
        $modele = $resultat['modele'];

        //$lien = root_doc_client.$session->ClientId.DIRECTORY_SEPARATOR.$modele."_".$idCourrier.".pdf";
        $lien = $resultat['URL_acces_doc'];
        $this->view->ouvrirNouvelleFenetre = 0;
        // ----------- A-t-on demandé à modifier sous zoho ? ---------------------------------
        $post_modifier = ContextsManager::getInstance()->getRequest()->getParam("modifier");
        $post_adresseOdt = ContextsManager::getInstance()->getRequest()->getParam("adresseOdt");
        if (!empty($post_modifier)) {

          if ($post_adresseOdt && !empty($post_adresseOdt)) {
            // Téléchargement du fichier sur le poste client
            if (preg_match('/msie|(microsoft internet explorer)/i', $_SERVER['HTTP_USER_AGENT'])) {
              header('Cache-Control: must-revalidate, post-check=0, pre-check=0');
              header('Pragma: public');
            } else {
              header('Pragma: no-cache');
            }
            header('Content-Disposition: attachment; filename=' . basename($post_adresseOdt));
            header('Content-Type: application/octet-stream');
            header('Content-Length: ' . filesize($post_adresseOdt));
            header('Content-Transfer-Encoding: binary');
            header('Expires: 0');
            readfile($post_adresseOdt);
            exit;
          }
        }

        //détermination de l'emplacement de la vignette si elle existe:
        $lienVignetteGenere = repertoire_client_court . $session->ClientId . DIRECTORY_SEPARATOR . "vignette" . DIRECTORY_SEPARATOR . $modele . "_" . $idCourrier . "_vignette.jpg";

        $donnees = str_replace("\n", "<br>", $resultat['c_resume']);

        $tableau['courrier'] = array(
          'modele' => $resultat['modele_intitule'],
          'donnees' => $donnees,
          'vignette' => $resultat['v_NomFichierVignette'],
          'vignetteGenere' => $lienVignetteGenere,
          'adresseFusion' => "fusion.php",
          'lienModification' => $resultat['m_xActionChoixSources'],
          'adresseVisu' => $lien,
          'urldoc' => $resultat[URL_acces_doc]
        );

        // Les options d'envoi
        $nbCouleur = $resultat['Courrier_Envoi_NB_Couleur'];
        $typeEnvoi = $resultat['Courrier_Envoi_Affr'];
        $formatRAR = $resultat['Courrier_Envoi_ARDemat'];
        $dureeArchLegal = $resultat['ArchLegDuree'];
        $dureeArchDuree = $resultat['ArchStdDuree'];

        $this->view->code = $resultat['xStatut'];
      }

      $requetePJ = "SELECT d_Intitule AS 'intitule' FROM dccourrieremis_piecejointe
              WHERE fkClient=" . $session->ClientId . "
                AND fkDossier=" . $session->DossierId . "
                AND a_fkDocPrincipal=$idCourrier";

      $logger->debug("Detail Courrier : récupération des noms de fichiers des PJ : " . $requetePJ);
      $result = $db->fetchAll($requetePJ);
      $this->view->listePJ = $result;


      $requeteInfos = "SELECT Name, LibelleLong FROM tr_nomenclatures
            WHERE Name='" . $nbCouleur . "'
            OR Name='" . $typeEnvoi . "'";
      $logger->debug("Detail Courrier : Recherche des infos liées aux options d'envoi : " . $requeteInfos);
      // Recherche des infos liées aux options d'envoi:

      $result = $db->fetchAll($requeteInfos);
      foreach ($result as $donnees) {
        if ($donnees['Name'] == $nbCouleur) {
          $info_couleur = $donnees['LibelleLong'];
        }
        if ($donnees['Name'] == $typeEnvoi) {
          $info_typeEnvoi = "Type d'envoi : " . $donnees['LibelleLong'];
          if (!empty($formatRAR)) {
            if ($formatRAR == 'AR') {
              $info_typeEnvoi .= " papier";
            } else {
              $info_typeEnvoi .= " électronique";
            }
          }
        }
      }


      if ($dureeArchLegal != 0) {
        $s = "s";
        if ($dureeArchLegal == 1) {
          $s = "";
        }
        $info_dureeArchLegal = "Archivage légal : " . $dureeArchLegal . " an" . $s;
      } else {
        $info_dureeArchLegal = "Pas d'archivage légal";
      }

      if ($dureeArchDuree != 0) {
        $s = "s";
        if ($dureeArchDuree == 1) {
          $s = "";
        }
        $info_dureeArchDuree = "Archivage standard : " . $dureeArchDuree . " an" . $s;
      } else {
        $info_dureeArchDuree = "Pas d'archivage standard";
      }
      if (empty($info_typeEnvoi) && empty($info_couleur) && $info_dureeArchLegal == "Pas d'archivage légal" && $info_dureeArchDuree == "Pas d'archivage standard") {
        $this->view->vide = "Aucune option choisie pour ce courrier.";
      }
      $this->view->info_typeEnvoi = $info_typeEnvoi;
      $this->view->info_couleur = $info_couleur;
      $this->view->info_dureeArchLegal = $info_dureeArchLegal;
      $this->view->info_dureeArchDuree = $info_dureeArchDuree;
    }
    $post_actionModifier = ContextsManager::getInstance()->getRequest()->getParam("actionModifier");
    if (!empty($post_actionModifier)) {
      // Récupération du nom du formulaire à appeler :
      $actionToDo = $resultat['m_xActionChoixSources'];
      $arrayRedirection = array(
        'controller' => "index", 'action' => 'index', 'xml' => base64_encode($actionToDo),
        base64_encode('popupEdition') => base64_encode('true'), base64_encode('id2update') => base64_encode($session->CourrierId)
      );
      //$redirection = $this->view->baseUrl().'/index/index/xml/'.base64_encode($actionToDo."/popupEdition/true/id2update/".$session->CourrierId);
      $this->view->openInPopup = $arrayRedirection;
      $this->view->openNewPopup = 1;
    }

    $post_actionToDo = ContextsManager::getInstance()->getRequest()->getParam("actionToDo");
    if (!empty($post_actionToDo)) {
      $adresse = "";
      $fc = Zend_Controller_Front::getInstance();
      $baseUrl = $fc->getBaseUrl();
      if ($post_actionToDo == 'pieceJointe') {
        $session->initSessionPJ = 'oui';
        $xml = base64_encode(urlencode("TRANS:/../act_AssCourrierPreparation_UpdatePieceJointe"));
        $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
      } elseif ($post_actionToDo == 'optionEnvoi') {
        $xml = base64_encode(urlencode("TRANS:/../act_AssCourrierPreparation_UpdateOptionEnvoi"));
        $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
      }
    }
    $post_retour = ContextsManager::getInstance()->getRequest()->getParam("retour");
    if (!empty($post_retour)) {
      $xml = base64_encode(urlencode("UP:?POST_idCourrier=0"));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
    }

    // ---------------- Le document n'est pas fusionné : ------------------------------
    /*$this->view->code='nongenere';
    $tableau['courrier']= array('modele'=>'Notification aux banques pour une curatelle simple',
                  'donnees'=>'Destinataire : Mme Ingrid DUPONT Née DULIOR<br>Objet : Xxxxxxxxxxxxxx<br>Contrat : Xxxxxxxxx<br>Bien : Xxxxxxxxxxxxx',
                  'vignette'=>"../../vignette_modele.PNG",
                  'adresseFusion'=>"fusion.php",
                  'lienModification'=>"#");
    */

    $this->view->elements = $tableau;

    $this->_helper->layout->setLayout('detailcourrier');
  }



  public function updateAction()
  {

    $session = Zend_Registry::get('session');
    $post_validated = ContextsManager::getInstance()->getRequest()->getParam("actionSubmit");
    $logger = Zend_Registry::get("logger");
    $loggerCourriers = Zend_Registry::get("loggerCourriers");

    $logger->debug("post_validated = " . $post_validated);


    if ($post_validated == "Enregistrer" || $post_validated == "Autosave" || $post_validated == "Refresh" || $post_validated == "Voir" || $post_validated == "Signer_Resp" || $post_validated == "Signer_Sup") {
      $db = Zend_Db_Table_Abstract::getDefaultAdapter();
      $session->dcType = "";
      // On récupère les valeurs du formulaire
      $cour_Expediteur = $db->quote(jasperize_text(ContextsManager::getInstance()->getRequest()->getParam("cour_Expediteur")));
      $cour_Destinataire = $db->quote(ContextsManager::getInstance()->getRequest()->getParam("cour_Destinataire"));
      $cour_Ref = $db->quote(jasperize_text(ContextsManager::getInstance()->getRequest()->getParam("cour_Ref")));
      $cour_Objet = $db->quote(jasperize_text(ContextsManager::getInstance()->getRequest()->getParam("cour_Objet")));
      $cour_LieuDate = $db->quote(jasperize_text(ContextsManager::getInstance()->getRequest()->getParam("cour_LieuDate")));
      $cour_Corps1 = $db->quote(jasperize_text(ContextsManager::getInstance()->getRequest()->getParam("cour_Corps1")));
      $cour_Signataire = $db->quote(jasperize_text(ContextsManager::getInstance()->getRequest()->getParam("cour_Signataire")));
      $cour_SignataireSup = $db->quote(jasperize_text(ContextsManager::getInstance()->getRequest()->getParam("cour_SignataireSup")));
      $cour_Annexe = $db->quote(jasperize_text(ContextsManager::getInstance()->getRequest()->getParam("cour_Annexe")));
      $dcType = ContextsManager::getInstance()->getRequest()->getParam("dcType");
      $EditIntitule = $db->quote(ContextsManager::getInstance()->getRequest()->getParam("EditIntitule"));
      $EditDescription = $db->quote(ContextsManager::getInstance()->getRequest()->getParam("EditDescription"));
      $AfficheEnTete = ContextsManager::getInstance()->getRequest()->getParam("AfficheEnTete");
      $AffichePiedDePage = ContextsManager::getInstance()->getRequest()->getParam("AffichePiedDePage");
      // On appelle les variables Prm01 et Prm02 afin que le nom affiche dans la page html du client ne soit parlant
      if ($post_validated == "Signer_Resp" || $post_validated == "Signer_Sup") {
        $DossierId = $session->DossierId;
        $DocumentId = $session->DocumentId;
      } else {
        $DossierId = ContextsManager::getInstance()->getRequest()->getParam("Prm01");
        $DocumentId = ContextsManager::getInstance()->getRequest()->getParam("Prm02");
      }

      $loggerCourriers->debug(print_r([
        "action" => $post_validated,
        "dcType" => $dcType,
        "userId" => $session->UserId,
        "clientId" => $session->ClientId,
        "dossierId" => $DossierId,
        "docId" => $DocumentId,
        "cour_Expediteur" => $cour_Expediteur,
        "cour_Destinataire" => $cour_Destinataire,
        "cour_Ref" => $cour_Ref,
        "cour_Objet" => $cour_Objet,
        "cour_LieuDate" => $cour_LieuDate,
        "cour_Corps1" => $cour_Corps1,
        "cour_SignataireSup" => $cour_SignataireSup,
        "cour_Signataire" => $cour_Signataire,
        "cour_Annexe" => $cour_Annexe
      ], true));

      // Et on appelle la procédure stockée qui met à jour le courrier / modele
      if ($dcType === 'DcCourrierEmis')
        $sql = "CALL PS_DcCourrierEmis_UpdateTexte_Val_v3(@xml, " . $session->UserId . ", " . $session->ClientId . ", " . $DossierId . ", " . $DocumentId . "
                , " . $cour_Expediteur . "
                , " . $cour_Destinataire . "
                , " . $cour_Ref . "
                , " . $cour_Objet . "
                , " . $cour_LieuDate . "
                , " . $cour_Corps1 . "
                , " . $cour_SignataireSup . "
                , " . $cour_Signataire . "
                , " . $cour_Annexe . "
                );";
      else
        $sql = "CALL PS_DcMoCorEmisVariante_Update_Val(
                  @xml,
                  " . $session->UserId . ",
                  " . $session->ClientId . ",
                  " . $session->id2update . ",
                  '" . $session->EditxModele . "',
                  null,
                  HtmlToText_v2(" . $EditIntitule . "),
                  HtmlToText_v2(" . $EditDescription . ")
                  , 'Courrier'
                  , null
                  , null
                  , " . $cour_Destinataire . "
                  , " . $cour_Ref . "
                  , " . $cour_Objet . "
                  , " . $cour_LieuDate . "
                  , " . $cour_Corps1 . "
                  , " . $cour_Signataire . "
                  , " . $cour_Annexe . "
                  , '" . $AfficheEnTete . "'
                  , '" . $AffichePiedDePage . "'
                  );";
      $db = Zend_Db_Table_Abstract::getDefaultAdapter();
      $logger->debug("SQL Update courrier/modele : " . $sql);

      $db->getConnection()->query($sql); // Ajout de ->getConnection() : voir Mantis #115

      // OPTION SIGN_VAL
      if (($post_validated == "Signer_Resp" || $post_validated == "Signer_Sup") && $dcType === 'DcCourrierEmis') {
        if ($post_validated == "Signer_Resp")
          $sql = "CALL PS_DcCourrierEmis_UpdateStatut_Val_V2(@xml, " . $session->UserId . ", " . $session->ClientId . ", " . $DossierId . ", " . $DocumentId . ", 'SignatureResp');";
        else
          $sql = "CALL PS_DcCourrierEmis_UpdateStatut_Val_V2(@xml, " . $session->UserId . ", " . $session->ClientId . ", " . $DossierId . ", " . $DocumentId . ", 'SignatureSup');";

        $db = Zend_Db_Table_Abstract::getDefaultAdapter();
        $logger->debug("SQL Signature responsable courrier : " . $sql);
        $db->getConnection()->query($sql);
      }

      // On génère le courrier en silencieux si on est dans un contexte courrier)
      if ($dcType == 'DcCourrierEmis' && $post_validated !== "Autosave") {
        $sql = "SELECT * FROM dccourrieremis WHERE fkClient=" . $session->ClientId . " AND Id = " . $DocumentId;
        $fileInfo = $db->fetchAll($sql);
        // $cmd = '/usr/bin/wget "'.$fileInfo[0]['Url_JasperSilent'].'" -O "silent_report.out"';
        $logger->debug("Generation silencieuse du courrier après modification : " . $fileInfo[0]['Url_JasperSilent']);
        $context = stream_context_set_default(array(
          'ssl'                => array(
          'peer_name'          => 'generic-server',
          'verify_peer'        => TRUE,
          'verify_peer_name'   => FALSE,
          'allow_self_signed'  => TRUE
           )));
        $api = $fileInfo[0]['Url_JasperSilent'];
        $silentReport = file_get_contents($api, FALSE, $context);
        $logger->debug("Silent report : " . $silentReport);
        // echo `$cmd`;

        // Création des miniatures
        $repvignette = root_doc_client . $session->ClientId . DIRECTORY_SEPARATOR . 'vignette';
        if (!is_dir($repvignette))
          $ret = mkdir($repvignette);
        $commande = "/usr/bin/convert -density 200 -resize 500 -quality 75 -monochrome " . $fileInfo[0]['URL_acces_doc'] . " " . $repvignette . DIRECTORY_SEPARATOR . $DocumentId . "_vignette.jpg";
        exec($commande);
        if (is_file($repvignette . DIRECTORY_SEPARATOR . $DocumentId . "_vignette-0.jpg")) {
          $commande = "rm -rf " . $repvignette . DIRECTORY_SEPARATOR . $DocumentId . "_vignette.jpg && ln -s " . $repvignette . DIRECTORY_SEPARATOR . $DocumentId . "_vignette-0.jpg " . $repvignette . DIRECTORY_SEPARATOR . $DocumentId . "_vignette.jpg";
          exec($commande);
        }
      }


      /*Laurent Pouyet 04/06/2011
       * appel au BMP pour charger page suivante
       *
       * Mallory 30/01/2012
       * appel uniquement en mode non ajax
       */
      if ($post_validated == "Enregistrer") {
        $res = BPM_noeudSuivant();
        if ($res['next'])
          $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, $res['index']);
        else
          $this->getHelper('redirector')->gotoContextAndExit($res['index']);
      }
      /* Mallory 18/02/2013
       * Téléchargement du fichier sans redirection
       * TODO : Remplacer par un appel au helper de download
       */ else if ($post_validated == "Voir" || $post_validated == "Signer_Resp" || $post_validated == "Signer_Sup") {
        //$file = $this->_helper->getHelper('sendFile');
        //$docparam = $file->docSearch($session->DocumentId, $session->ClientId);
        //$options = array("filename" => $docparam['realname'], "cache" => array("no-cache" => true, "public" => true));
        //$file->direct($docparam['path'], 'application/pdf', $options);
        $response = $this->getResponse();
        $response->setHttpResponseCode(200);
        $response->setHeader('Content-Type', 'application/pdf', true);
        $response->setHeader('Content-Length', filesize($fileInfo[0]['URL_acces_doc']), true);
        $response->setHeader('Content-Disposition', 'attachment; filename="' . $fileInfo[0]['Doc_nom'] . '"', true);
        $response->setHeader('Cache-Control', 'public, no-cache', true);
        $response->setHeader('Pragma', 'no-cache', true);
        $response->sendHeaders();
        set_time_limit(0);
        readfile($fileInfo[0]['URL_acces_doc']);
        exit;
      }
    }
    if ($post_validated == "Annuler") {
      $session->dcType = "";
      $logger->debug("Annulation de modification de courrier");
      $xml = $dcType == 'dDcCourrierEmis' ? base64_encode(urlencode("TRANS:/../act_DcCourrierEmis_CompleteRead")) : base64_encode(urlencode("UP"));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
    }
  }

  public function supprimerAction()
  {
    $session = Zend_Registry::get('session');
    if (!empty($session->CourrierId)) {
      $registry = Zend_Registry::getInstance();
      $dbConfig = $registry->get('dbConfig');
      $logger = Zend_Registry::get("logger");
      $mysqli = new mysqli(
        $dbConfig->db->params->host,
        $dbConfig->db->params->username,
        $dbConfig->db->params->password,
        $dbConfig->db->params->dbname
      ) or die('Error connecting to mysql: ' . mysqli_error($mysqli));

      // Passage en UTF8 des infos
      $requeteInit = "SET NAMES UTF8;";
      $mysqli->multi_query($requeteInit);

      $sql = "CALL PS_DcGenerique_Delete_Val (@xml
                                              , " . $session->UserId . "
                                              , " . $session->ClientId . "
                                              , " . $session->DossierId . "
                                              , " . $session->CourrierId . ") ;SELECT @xml;";
      $logger->debug('preparationcourrier / supprimer : exécution de la requête : ' . $sql);
      $res = $mysqli->multi_query($sql);

      if ($res) {
        $results = 0;
        do {
          if ($result = $mysqli->store_result()) {
            $xml = $result->fetch_row();



            if (!empty($xml)) {

              $string = '<?xml version="1.0"?>' . $xml[0];
              //$config = new Zend_Config($configXML, 'staging');
              $xmlInfo = simplexml_load_string($string);
            }
            $flagOK = 0;
            foreach ($xmlInfo->param as $param) {
              $paramName = (string) $param->paramName;
              $paramValue = (string) $param->paramValue;
              //zend_debug::dump($paramName, 'param name : ' );
              //zend_debug::dump($paramValue, 'param value : ');die();
              if ($paramName == "app_code_retour") {
                if ($paramValue != "001" && $flagOK == 0) {
                  throw new Exception("Erreur de suppression du courrier");
                }
                $flagOK = 1;
              } elseif ($paramName == "ctx_NumCourrierEmisAffecte") {
                // Récupération du numéro de courrier
                $idCourrier = (int) $paramValue;
              }
            }
            $result->free();
          }
        } while ($mysqli->next_result());
      } else {
        throw new Exception("Erreur d'appel à la fonction");
      }

      $mysqli->close();
      $session->messageSuppression = "Le courrier a bien été supprimé.";
      $xml = base64_encode(urlencode("TRANS:/../act_AssCourrierPreparation"));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
    }
  }

  public function piecesjointesAction()
  {
    $session = Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $logger = Zend_Registry::get("logger");



    $liensUtiles = array(
      /*array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet'),
          array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet')*/);
    $this->view->liensUtiles = $liensUtiles;

    unset($session->actionEnCours);
    unset($session->nouvellesActions);
    unset($session->dossiers);
    unset($session->archives);
    if ($session->initSessionPJ == 'oui') {
      unset($session->pieceJointes);
      unset($session->pieceJointesAjout);
      unset($session->idEnleve);
      unset($session->idAjout);
      $session->initSessionPJ = 'non';
    }
    //$xmlNouveau = base64_encode("TRANS:DossierMP//act_AssCourrierPreparation//act_AssCourrierPreparation_Create");
    //$xmlSupprimer = base64_encode(urlencode("TRANS:/../act_AssCourrierPreparation_Delete"));
    //$tableau[] = array("url"=>array('controller'=>"index",'action'=>"index","xml"=>$xmlNouveau), "libelle"=>"Nouveau courrier");
    //$tableau = array();
    //$tableau[] = array("url"=>array('controller'=>"index",'action'=>"index","xml"=>$xmlSupprimer), "libelle"=>"Supprimer");
    //$session->nouvellesActions=$tableau;
    /*$tableau[] = array("url"=>array('controller'=>"preparationcourrier",'action'=>"nouveau"), "libelle"=>"Nouveau courrier");
    $tableau[] = array("url"=>array('controller'=>"preparationcourrier",'action'=>"supprimer"), "libelle"=>"Supprimer");
    $session->nouvellesActions=$tableau;*/
    $session->titremenu = "Courrier";
    $this->view->title = "Courriers";

    $tableau = array();
    /*$tableau['courrier']= array('donnees'=>'Destinataire : Mme Ingrid DUPONT Née DULIOR<br>Objet : Xxxxxxxxxxxxxx<br>Contrat : Xxxxxxxxx<br>Bien : Xxxxxxxxxxxxx',
                  'vignette'=>"../../vignette_modele.PNG",
                  'adresseModification'=>"Modification.php",
                  'adresseVisu'=>"Visualisation.php");
    $this->view->elements = $tableau;*/

    // Récupération du numéro de courrier et chargement des informations adéquates
    if (!empty($session->CourrierId)) {
      $idCourrier = $session->CourrierId;
    } else {
      throw new Exception("Erreur : pas de courrier sélectionné!");
    }


    //unset($session->idCourrier_temp);
    //die("Id courier bien reçu ".$idCourrier);
    $requete = "SELECT URL_acces_doc, xStatut, v_Intitule, m_Intitule, c_resume_short, v_NomFichierVignette FROM dccourrieremis_completeread WHERE fkClient=" . $session->ClientId . "
            AND fkDossier=" . $session->DossierId . " AND Id=" . $idCourrier;
    $result = $db->fetchAll($requete);


    foreach ($result as $resultat) {
      $resume = str_replace("\n", "<br>", $resultat['c_resume_short']);
      $tableau['courrier'] = array(
        'modele' => $resultat['m_Intitule'] . " " . $resultat['v_Intitule'],
        'donnees' => $resume,

      );
      $this->view->code = $resultat['x_Statut'];
      $this->view->elements = $tableau;
    }

    // On souhaite ajouter un fichier :
    $fkDocAttache = 0;
    $post_ajout = ContextsManager::getInstance()->getRequest()->getParam("ajout");
    if (!empty($post_ajout)) {
      // Ajout sur le serveur de pièces jointes
      $pos_point = strrpos($_FILES['userfile']['name'], ".");
      $pos_point = strlen($_FILES['userfile']['name']) - $pos_point;
      if ($pos_point !== false)
        $ext = strtolower(substr($_FILES['userfile']['name'], -1 * $pos_point));
      else
        $ext = "";

      if (
        !empty($_FILES['userfile']) &&
        !empty($_FILES['userfile']['name']) &&
        strcmp($ext, '.pdf') == 0
      ) {
        try {
          $fkDocAttache = $this->ajoutpjAction();
          //unset($session->pieceJointes);
        } catch (Error $e) {

          $logger->debug('action:index | controller:Courrier : erreur sur ajoutpjAction()');
          $e->erroraction();
        }
      }
    }

    $pieceJointes = array();
    if (!empty($session->pieceJointes) && $session->pieceJointes['vide'] != 'oui') {
      //zend_debug::dump($session->pieceJointes);die("oui")
      $pieceJointes = $session->pieceJointes;
    } elseif ($session->pieceJointes['vide'] == 'oui') {
      $pieceJointes = array();
    } else {
      $requetePJ = "SELECT Id, d_Intitule AS 'intitule', DMaj, d_xNature AS 'nature', a_fkDocPrincipal FROM dccourrieremis_piecejointe
              WHERE fkClient=" . $session->ClientId . "
                AND fkDossier=" . $session->DossierId . "
                AND a_fkDocPrincipal=$idCourrier";

      $requetePJ = "SELECT doc.Id AS id, doc.DCreation AS `dateChgt`
                      ,IFNULL(doc.Intitule,'') AS 'intitule'
                      ,IFNULL(doc.xNature,'') AS 'nature'
                      ,IFNULL(doc.DateReelle,'') AS 'dateReelle'
                      ,IFNULL(ob.Intitule,'') AS 'contrat'
                      ,IF(pe.Denomination='inconnu','',pe.Denomination) AS 'correspondant'
                      ,IFNULL(bi.Intitule,'') AS 'bien'
                FROM dcdocpjcourrier doc
                    LEFT JOIN ob_obligation ob ON (doc.fkOblig=ob.Id)
                    LEFT JOIN pegenerique pe ON (doc.fkPersonne=pe.Id)
                    LEFT JOIN bi_bien bi ON (doc.fkBien=bi.Id)
                WHERE doc.fkclient=" . $session->ClientId . " AND (doc.fkDossier=" . $session->DossierId . " OR doc.fkDossier=0)"
        . " AND doc.id IN (SELECT a_fkDocAttache FROM dccourrieremis_piecejointe WHERE a_fkDocPrincipal=" . $idCourrier . ")
                 AND doc.xFormatFichier IN ('pdf');";
      $logger->debug("Requete de rechercher des PJ attachées au courrier : \n" . $requetePJ);
      $result = $db->fetchAll($requetePJ);
      $pieceJointes = $result;

      foreach ($pieceJointes as $num => $infos) {
        $date = conversionDateEGD($infos["dateChgt"], false, 'court');
        $dateReelle = conversionDateEGD($infos["dateReelle"], false, 'court');
        $pieceJointes[$num]['dateChgt'] = $date;
        $pieceJointes[$num]['dateReelle'] = $dateReelle;
      }

      //die("oui");
    }

    // Ajout de la dernière PJ
    if ($fkDocAttache != 0) {
      /*$requetePJ = "SELECT Id, d_Intitule AS 'intitule', DMaj, d_xNature AS 'nature', a_fkDocPrincipal FROM dccourrieremis_piecejointe
              WHERE fkClient=".$session->ClientId."
                AND fkDossier=".$session->DossierId."
                AND a_fkDocAttache=$fkDocAttache";*/

      $requeteLastPJ = "SELECT doc.Id AS id, doc.DCreation AS `dateChgt`
                      ,IFNULL(doc.Intitule,'') AS 'intitule'
                      ,IFNULL(doc.xNature,'') AS 'nature'
                      ,IFNULL(doc.DateReelle,'') AS 'dateReelle'
                      ,IFNULL(ob.Intitule,'') AS 'contrat'
                      ,IF(pe.Denomination='inconnu','',pe.Denomination) AS 'correspondant'
                      ,IFNULL(bi.Intitule,'') AS 'bien'
                FROM dcdocpjcourrier doc
                    LEFT JOIN ob_obligation ob ON (doc.fkOblig=ob.Id)
                    LEFT JOIN pegenerique pe ON (doc.fkPersonne=pe.Id)
                    LEFT JOIN bi_bien bi ON (doc.fkBien=bi.Id)
                WHERE doc.fkclient=" . $session->ClientId . " AND (doc.fkDossier=" . $session->DossierId . " OR doc.fkDossier=0)"
        . " AND doc.id IN (" . $fkDocAttache . ")
                 AND doc.xFormatFichier IN ('pdf');";

      //Zend_debug::dump($requetePJ);
      $logger->debug("Requete de rechercher de la dernière PJ attachée au courrier : \n" . $requeteLastPJ);
      $result = $db->fetchAll($requeteLastPJ);
      $pieceJointesTemp = $result;
      foreach ($pieceJointesTemp as $num => $infos) {
        $date = conversionDateEGD($infos["dateChgt"], false, 'court');
        $dateReelle = conversionDateEGD($infos["dateReelle"], false, 'court');
        $pieceJointesTemp[$num]['dateChgt'] = $date;
        $pieceJointesTemp[$num]['dateReelle'] = $dateReelle;
      }
      $pieceJointes = array_merge($pieceJointes, $pieceJointesTemp);
      //Zend_debug::dump($pieceJointes);die();
    }

    $pieceJointesAjout = array();
    if (!empty($session->pieceJointesAjout) && $session->pieceJointesAjout['vide'] != 'oui') {
      $pieceJointesAjout = $session->pieceJointesAjout;
    } elseif ($session->pieceJointesAjout['vide'] == 'oui') {
      $pieceJointesAjout = array();
    } else {
      $requetePJAjout = "SELECT trd.Id, trd.Intitule AS 'intitule', trd.DMaj, trd.xNature AS 'nature' FROM tr_document trd LEFT JOIN tr_doc_attache trda ON trda.fkDocAttache = trd.Id WHERE trd.fkClient=" . $session->ClientId . "
                AND trd.fkDossier=" . $session->DossierId . "
                AND trd.xType = 'PJ'
              AND fkDocAttache IS NULL;";

      $requetePJAjout = "SELECT doc.Id AS id, doc.DCreation AS `dateChgt`
                      ,IFNULL(doc.Intitule,'') AS 'intitule'
                      ,IFNULL(doc.xNature,'') AS 'nature'
                      ,IFNULL(doc.DateReelle,'') AS 'dateReelle'
                      ,IFNULL(ob.Intitule,'') AS 'contrat'
                      ,IF(pe.Denomination='inconnu','',pe.Denomination) AS 'correspondant'
                      ,IFNULL(bi.Intitule,'') AS 'bien'
                FROM dcdocpjcourrier doc
                    LEFT JOIN ob_obligation ob ON (doc.fkOblig=ob.Id)
                    LEFT JOIN pegenerique pe ON (doc.fkPersonne=pe.Id)
                    LEFT JOIN bi_bien bi ON (doc.fkBien=bi.Id)
                WHERE doc.fkclient=" . $session->ClientId . " AND (doc.fkDossier=" . $session->DossierId . " OR doc.fkDossier=0)"
        . " AND doc.id NOT IN (SELECT a_fkDocAttache FROM dccourrieremis_piecejointe WHERE a_fkDocPrincipal=" . $idCourrier . ")
                 AND doc.xFormatFichier IN ('pdf');";
      $logger->debug("Pieces jointes préparation courrier : requete jouée : " . $requetePJAjout);
      $result = $db->fetchAll($requetePJAjout);
      //Zend_debug::dump($result);die();
      $pieceJointesAjout = $result;



      foreach ($pieceJointesAjout as $num => $infos) {
        $date = conversionDateEGD($infos["dateChgt"], false, 'court');
        $dateReelle = conversionDateEGD($infos["dateReelle"], false, 'court');
        $pieceJointesAjout[$num]['dateChgt'] = $date;
        $pieceJointesAjout[$num]['dateReelle'] = $dateReelle;
      }
      /*foreach ($result AS $infos)
      {
        $date = conversionDateEGD($infos["DMaj"], false, 'court');
        $dateReelle = conversionDateEGD($infos["DMaj"], false, 'court');
        $pieceJointesAjout[] = array('id'=>$infos['Id'], 'dateChgt'=>$date,'intitule'=>$infos['intitule'], 'nature'=>$infos['nature'], 'dateReelle'=>$dateReelle, 'contrat'=>'','correspondant'=>'','bien'=>"");
      }*/
    }


    if (!is_array($session->idEnleve)) {
      $session->idEnleve = array();
    }
    if (!is_array($session->idAjout)) {
      $session->idAjout = array();
    }


    $tempo = array();
    $post_idEnleve = ContextsManager::getInstance()->getRequest()->getParam("idEnleve");
    if (!empty($post_idEnleve)) {
      foreach ($pieceJointes as $donnees) {

        if ($donnees['id'] == $post_idEnleve) {
          $trouve = 0;
          $pieceJointesAjout[] = $donnees;
          if (!empty($session->idAjout)) {
            foreach ($session->idAjout as $cle => $idAjout) {
              if ($idAjout == $post_idEnleve) {
                unset($session->idAjout[$cle]);
                $trouve = 1;
              }
            }
          }
          if ($trouve == 0) {
            $session->idEnleve[] = $post_idEnleve;
          }
        } else {
          $tempo[] = $donnees;
        }
      }
      $pieceJointes = $tempo;
    }


    $tempo = array();
    $post_idAjout = ContextsManager::getInstance()->getRequest()->getParam("idAjout");
    if (!empty($post_idAjout)) {
      foreach ($pieceJointesAjout as $donnees) {
        if ($donnees['id'] == $post_idAjout) {
          $pieceJointes[] = $donnees;
          $trouve = 0;
          if (!empty($session->idEnleve)) {
            foreach ($session->idEnleve as $cle => $idAjout) {
              if ($idAjout == $post_idAjout) {
                unset($session->idEnleve[$cle]);
                $trouve = 1;
              }
            }
          }
          if ($trouve == 0) {
            $session->idAjout[] = $post_idAjout;
          }
        } else {
          $tempo[] = $donnees;
        }
      }
      $pieceJointesAjout = $tempo;
    }

    $logger = Zend_Registry::get("logger");
    $post_actionSubmit = ContextsManager::getInstance()->getRequest()->getParam("actionSubmit");
    if ($post_actionSubmit == 'suspendre' || $post_actionSubmit == 'preparer') {
      // Si on vient de choisir l'enlever un attachement alors :
      if (!empty($session->idEnleve)) {
        $registry = Zend_Registry::getInstance();
        $dbConfig = $registry->get('dbConfig');

        $mysqli = new mysqli(
          $dbConfig->db->params->host,
          $dbConfig->db->params->username,
          $dbConfig->db->params->password,
          $dbConfig->db->params->dbname
        ) or die('Error connecting to mysql: ' . mysqli_error($mysqli));

        // Passage en UTF8 des infos
        $requeteInit = "SET NAMES UTF8;";
        $mysqli->multi_query($requeteInit);
        foreach ($session->idEnleve as $idEnleve) {

          $req = "SELECT Id FROM `dccourrieremis_piecejointe` WHERE a_fkDocAttache=" . $idEnleve . " AND a_fkDocPrincipal=" . $session->CourrierId . " AND fkClient=" . $session->ClientId . " AND fkDossier=" . $session->DossierId;
          $db = Zend_Db_Table_Abstract::getDefaultAdapter();
          $result = $db->fetchAll($req);

          $idDccourrieremis_piecejointe = $result[0]['Id'];
          if (!empty($idDccourrieremis_piecejointe)) {
            $sql = "CALL PS_DcAttache_Delete_Val (@xml, " . $session->UserId . ", " . $session->ClientId . ", " . $session->DossierId . ", " . $idDccourrieremis_piecejointe . "
                          , 0
                          , 0
                          , 0); SELECT @xml;";
            $logger->debug('preparationcourrier / piecesjointes : exécution de la requête : ' . $sql);
            $res = $mysqli->multi_query($sql);
            if ($res) {
              $results = 0;
              do {
                if ($result = $mysqli->store_result()) {
                  $xml = $result->fetch_row();
                  $result->free();
                  //Zend_debug::dump($xml);die();
                  if ($xml[0] != "<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>") {
                    throw new Exception("Erreur enlèvement de la pièce jointe");
                  }
                }
              } while ($mysqli->next_result());
            } else {
              throw new Exception("Erreur d'appel à la fonction");
            }
          }
        }
        $mysqli->close();
        unset($session->idEnleve);
      }

      if (!empty($session->idAjout)) {
        $registry = Zend_Registry::getInstance();
        $dbConfig = $registry->get('dbConfig');

        $mysqli = new mysqli(
          $dbConfig->db->params->host,
          $dbConfig->db->params->username,
          $dbConfig->db->params->password,
          $dbConfig->db->params->dbname
        ) or die('Error connecting to mysql: ' . mysqli_error($mysqli));

        // Passage en UTF8 des infos
        $requeteInit = "SET NAMES UTF8;";
        $mysqli->multi_query($requeteInit);

        foreach ($session->idAjout as $idAjout) {
          $sql = "CALL PS_DcAttache_Create_Val (@xml, " . $session->UserId . ", " . $session->ClientId . ", " . $session->DossierId . ", $idCourrier, " . $idAjout . ", '', '',''); SELECT @xml;";
          //die($sql);
          $res = $mysqli->multi_query($sql);
          $logger->debug('preparationcourrier / piecesjointes : exécution de la requête : ' . $sql);

          if ($res) {
            $results = 0;
            do {
              if ($result = $mysqli->store_result()) {
                $xml = $result->fetch_row();
                $result->free();
                //Zend_debug::dump($xml);die();
                if ($xml[0] != "<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>") {
                  throw new Exception("Erreur ajout de la pièce jointe");
                }
              }
            } while ($mysqli->next_result());
          } else {
            throw new Exception("Erreur d'appel à la fonction");
          }
        }
        $mysqli->close();
        unset($session->idAjout);
      }
    }


    //Zend_debug::dump($result);die();


    if (!empty($pieceJointes)) {
      // ---------------------- TRI DU PREMIER TABLEAU -----------------------------------
      $actif = 'date_chgt';
      $ordre = 'decroissant';
      $post_changeOrdre = ContextsManager::getInstance()->getRequest()->getParam("changeOrdre");
      $post_croissant = ContextsManager::getInstance()->getRequest()->getParam('croissant');
      $post_decroissant = ContextsManager::getInstance()->getRequest()->getParam('decroissant');
      $post_actif = ContextsManager::getInstance()->getRequest()->getParam('actif');
      if (!empty($post_changeOrdre)) {
        $orberBy_array = triOrder($post_changeOrdre, $post_actif, $post_croissant, $post_decroissant);
        $ordre = $orberBy_array['ordre'];
        $actif = $orberBy_array['actif'];
      }

      // Tri pour le array_multisorit
      foreach ($pieceJointes as $key => $row) {
        $intitule[$key]  = $row['intitule'];
        $nature[$key] = $row['nature'];
        $contrat[$key]  = $row['contrat'];
        $correspondant[$key]  = $row['correspondant'];
        $bien[$key] = $row['bien'];
      }

      $comparaison = array();
      if ($actif == 'date_chgt') {
        $pieceJointes = triTableau($pieceJointes, 'dateChgt', $ordre);
      } elseif ($actif == 'intitule') {
        $comparaison = $intitule;
      } elseif ($actif == 'nature') {
        $comparaison = $nature;
      } elseif ($actif == 'date_reelle') {
        $pieceJointes = triTableau($pieceJointes, 'dateReelle', $ordre);
      } elseif ($actif == 'contrat') {
        $comparaison = $contrat;
      } elseif ($actif == 'correspondant') {
        $comparaison = $correspondant;
      } elseif ($actif == 'bien') {
        $comparaison = $bien;
      }


      $comparaison_lowercase = array_map('strtolower', $comparaison);

      // Sort the data with volume descending, edition ascending
      // Add $data as the last parameter, to sort by the common key
      if ($ordre == 'croissant') {
        array_multisort($comparaison_lowercase, SORT_ASC, SORT_STRING, $pieceJointes);
      } elseif ($ordre == 'decroissant') {
        array_multisort($comparaison_lowercase, SORT_DESC, SORT_STRING, $pieceJointes);
      }

      if (!empty($post_actif) && empty($post_changeOrdre)) {
        $actif = $post_actif;
        if (!empty($post_croissant)) {
          $ordre = 'croissant';
        }
        if (!empty($post_decroissant)) {
          $ordre = 'decroissant';
        }
      }

      $fc = Zend_Controller_Front::getInstance();
      if ($ordre == 'croissant') {
        $this->view->icone = "<img src='" . $fc->getBaseUrl() . "/img/icone_down.gif'>";
        $this->view->croissant = 'oui';
        $this->view->decroissant = "";
      } else {
        $this->view->icone = "<img src='" . $fc->getBaseUrl() . "/img/icone_up.gif'>";
        $this->view->croissant = '';
        $this->view->decroissant = "oui";
      }
      $this->view->actif = $actif;
    } else {
      $pieceJointes['vide'] = 'oui';
    }


    if (!empty($pieceJointesAjout)) {
      // --------------- TRI DU SECOND TABLEAU ----------------------------------

      $actif_PJ = 'date_chgt';
      $ordre_PJ = 'decroissant';
      $post_changeOrdre_PJ = ContextsManager::getInstance()->getRequest()->getParam("changeOrdre_PJ");
      $post_croissant_PJ = ContextsManager::getInstance()->getRequest()->getParam('croissant_PJ');
      $post_decroissant_PJ = ContextsManager::getInstance()->getRequest()->getParam('decroissant_PJ');
      $post_actif_PJ = ContextsManager::getInstance()->getRequest()->getParam('actif_PJ');
      if (!empty($post_changeOrdre_PJ)) {
        $orberBy_array = triOrder($post_changeOrdre_PJ, $post_actif_PJ, $post_croissant_PJ, $post_decroissant_PJ);
        $ordre_PJ = $orberBy_array['ordre'];
        $actif_PJ = $orberBy_array['actif'];
      }


      // Tri pour le array_multisort
      foreach ($pieceJointesAjout as $key => $row) {
        $intitule_PJ[$key]  = $row['intitule'];
        $nature_PJ[$key] = $row['nature'];
        $contrat_PJ[$key]  = $row['contrat'];
        $correspondant_PJ[$key]  = $row['correspondant'];
        $bien_PJ[$key] = $row['bien'];
      }

      //Zend_debug::dump($pieceJointesAjout); die();
      $comparaison_PJ = array();
      if ($actif_PJ == 'date_chgt') {
        $pieceJointesAjout = triTableau($pieceJointesAjout, 'dateChgt', $ordre_PJ);
      } elseif ($actif_PJ == 'intitule') {
        $comparaison_PJ = $intitule_PJ;
      } elseif ($actif_PJ == 'nature') {
        $comparaison_PJ = $nature_PJ;
      } elseif ($actif_PJ == 'date_reelle') {
        $pieceJointesAjout = triTableau($pieceJointesAjout, 'dateReelle', $ordre_PJ);
      } elseif ($actif_PJ == 'contrat') {
        $comparaison_PJ = $contrat_PJ;
      } elseif ($actif_PJ == 'correspondant') {
        $comparaison_PJ = $correspondant_PJ;
      } elseif ($actif_PJ == 'bien') {
        $comparaison_PJ = $bien_PJ;
      }

      // Sort the data with volume descending, edition ascending
      // Add $data as the last parameter, to sort by the common key
      if (!empty($comparaison_PJ)) {
        $comparaison_PJ_lowercase = array_map('strtolower', $comparaison_PJ);
        if ($ordre_PJ == 'croissant') {
          array_multisort($comparaison_PJ_lowercase, SORT_ASC, SORT_STRING, $pieceJointesAjout);
        } elseif ($ordre_PJ == 'decroissant') {
          array_multisort($comparaison_PJ_lowercase, SORT_DESC, SORT_STRING, $pieceJointesAjout);
        }
      }
      //Zend_debug::dump($comparaison_PJ);die();
      if (!empty($post_actif_PJ) && empty($post_changeOrdre_PJ)) {
        $actif_PJ = $post_actif_PJ;
        if (!empty($post_croissant_PJ)) {
          $ordre_PJ = 'croissant';
        }
        if (!empty($post_decroissant_PJ)) {
          $ordre_PJ = 'decroissant';
        }
      }

      $fc = Zend_Controller_Front::getInstance();

      if ($ordre_PJ == 'croissant') {
        $this->view->icone_PJ = "<img src='" . $fc->getBaseUrl() . "/img/icone_down.gif'>";
        $this->view->croissant_PJ = 'oui';
        $this->view->decroissant_PJ = "";
      } else {
        $this->view->icone_PJ = "<img src='" . $fc->getBaseUrl() . "/img/icone_up.gif'>";
        $this->view->croissant_PJ = '';
        $this->view->decroissant_PJ = "oui";
      }
      $this->view->actif_PJ = $actif_PJ;
    } else {
      $pieceJointesAjout['vide'] = 'oui';
    }


    $session->pieceJointes = $pieceJointes;
    $session->pieceJointesAjout = $pieceJointesAjout;

    $this->view->pieceJointes = $pieceJointes;
    $this->view->pieceJointesAjout = $pieceJointesAjout;


    $post_actionSubmit = ContextsManager::getInstance()->getRequest()->getParam("actionSubmit");
    if (!empty($post_actionSubmit)) {
      unset($session->pieceJointes);
      unset($session->pieceJointesAjout);
    }
    if ($post_actionSubmit == 'preparer') {
      //$this->getHelper('redirector')->gotoSimpleAndExit('index', 'preparationcourrier');
      $xml = base64_encode(urlencode("TRANS:/../act_AssCourrierPreparation_UpdateOptionEnvoi"));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
    }
    if ($post_actionSubmit == 'annuler') {
      $xml = base64_encode(urlencode("TRANS:/../act_AssCourrierPreparation_Update"));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
      //$this->getHelper('redirector')->gotoSimpleAndExit('detail', 'preparationcourrier');
    }
    if ($post_actionSubmit == 'suspendre') {
      // Correction vue avec Guillaume
      //$xml = base64_encode("TRANS:DossierMP//..//act_AssCourrierPreparation");
      $xml = base64_encode(urlencode("TRANS:/../act_AssCourrierPreparation_Update"));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
      //$this->getHelper('redirector')->gotoSimpleAndExit('index', 'preparationcourrier');
    }
    $this->_helper->layout->setLayout('piecesjointescourrier');
  }

  public function optionsenvoiAction()
  {
    $session = Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $liensUtiles = array(
      /*array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet'),
          array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet')*/);
    $this->view->liensUtiles = $liensUtiles;

    unset($session->actionEnCours);
    unset($session->nouvellesActions);
    unset($session->dossiers);
    unset($session->archives);

    $logger = Zend_Registry::get("logger");

    //$xmlNouveau = base64_encode("TRANS:DossierMP//act_AssCourrierPreparation//act_AssCourrierPreparation_Create");
    //$xmlSupprimer = base64_encode("TRANS:/../act_AssCourrierPreparation_Delete");
    //$tableau[] = array("url"=>array('controller'=>"index",'action'=>"index","xml"=>$xmlNouveau), "libelle"=>"Nouveau courrier");
    //$tableau = array();
    //$tableau[] = array("url"=>array('controller'=>"index",'action'=>"index","xml"=>$xmlSupprimer), "libelle"=>"Supprimer");
    //$session->nouvellesActions=$tableau;
    /*$tableau[] = array("url"=>array('controller'=>"preparationcourrier",'action'=>"nouveau"), "libelle"=>"Nouveau courrier");
    $tableau[] = array("url"=>array('controller'=>"preparationcourrier",'action'=>"supprimer"), "libelle"=>"Supprimer");
    $session->nouvellesActions=$tableau;*/
    $session->titremenu = "Courrier";
    $this->view->title = "Courriers";

    if (!empty($session->CourrierId)) {
      $idCourrier = $session->CourrierId;
    } else {
      throw new Exception("Erreur : pas de courrier sélectionné!");
    }



    // ----------------------- Résumé ----------------
    $requete = "SELECT xStatut, v_Intitule, m_Intitule, c_resume_short, v_NomFichierVignette ,Courrier_Envoi_NB_Couleur,Courrier_Envoi_Affr,Courrier_Envoi_ARDemat,ArchLegDuree,ArchStdDuree FROM dccourrieremis_completeread WHERE fkClient=" . $session->ClientId . "
            AND fkDossier=" . $session->DossierId . " AND Id=" . $idCourrier;
    $result = $db->fetchAll($requete);

    foreach ($result as $resultat) {
      $resume = str_replace("\n", "<br>", $resultat['c_resume_short']);
      $tableau['courrier'] = array(
        'modele' => $resultat['m_Intitule'] . " " . $resultat['v_Intitule'],
        'donnees' => $resume,
        'vignette' => $resultat['v_NomFichierVignette'],
        'adresseFusion' => "fusion.php",
        'lienModification' => "#"
      );
      // Les options d'envoi
      $this->view->nbCouleur_selected = $resultat['Courrier_Envoi_NB_Couleur'];
      $this->view->typeEnvoi_selected = $resultat['Courrier_Envoi_Affr'];
      $this->view->formatRAR_selected = $resultat['Courrier_Envoi_ARDemat'];
      $this->view->dureeArchLegal_selected = $resultat['ArchLegDuree'];
      $this->view->dureeArchStandard_selected = $resultat['ArchStdDuree'];

      $this->view->code = $resultat['x_Statut'];
      $this->view->elements = $tableau;
    }

    // -------------------------- Type envoi ----------------------------
    $typeEnvoi = "SELECT LibelleLong, Name FROM tr_nomenclatures WHERE xType='NmDcCoEmisAffr' ORDER BY Ordre";
    $result = $db->fetchAll($typeEnvoi);

    $listeTypeEnvoi = array();
    foreach ($result as $resultat) {
      $listeTypeEnvoi[] = array('id' => $resultat['Name'], 'libelle' => $resultat['LibelleLong']);
    }
    $this->view->listeTypeEnvoi = $listeTypeEnvoi;

    // -------------------------- NB/couleur ----------------------------
    $NBCouleur = "SELECT Name, LibelleLong FROM tr_nomenclatures WHERE xType='NmDcCoEmisNB_C' ORDER BY Ordre";
    $result = $db->fetchAll($NBCouleur);

    $listeNBCouleur = array();
    foreach ($result as $resultat) {
      $listeNBCouleur[] = array('id' => $resultat['Name'], 'libelle' => $resultat['LibelleLong']);
    }
    $this->view->listeNBCouleur = $listeNBCouleur;

    // -------------------------- Format Lettre RAR -------------------------------
    $formatRAR = "SELECT Name, LibelleLong FROM tr_nomenclatures WHERE xType='NmDcCoEmisARDemat' ORDER BY Ordre";
    $result = $db->fetchAll($formatRAR);

    $listeFormatRAR = array();
    foreach ($result as $resultat) {
      $listeFormatRAR[] = array('id' => $resultat['Name'], 'libelle' => $resultat['LibelleLong']);
    }
    $this->view->listeFormatRAR = $listeFormatRAR;

    // -------------------------- Format Archivage standard -------------------------------
    $ArchivageStandard = "SELECT * FROM nmdccoemisarchstd ORDER BY ordre ASC";
    $result = $db->fetchAll($ArchivageStandard);
    $this->view->listeArchivageStandard = $result;

    // -------------------------- Format Archivage légal -------------------------------
    $ArchivageLegal = "SELECT * FROM nmdccoemisarchlegal ORDER BY ordre ASC";
    $result = $db->fetchAll($ArchivageLegal);
    $this->view->listeArchivageLegal = $result;
    $post_actionSubmit = ContextsManager::getInstance()->getRequest()->getParam("actionSubmit");
    if (!empty($post_actionSubmit)) {
      // ----------- Enregistrement des données ----------------
      if ($post_actionSubmit == 'envoyer' || $post_actionSubmit == 'suspendre') {
        // Récupération des infos :
        $TypeEnvoi = ContextsManager::getInstance()->getRequest()->getParam("typeEnvoi");
        $formatAccuse = 'NULL';
        if ($TypeEnvoi == 'LRAR') {
          $post_formatAccuse = ContextsManager::getInstance()->getRequest()->getParam("formatAccuse");
          $formatAccuse = "'" . $post_formatAccuse . "'";
        }

        $NBCouleur = ContextsManager::getInstance()->getRequest()->getParam("couleur");
        $archLegal = ContextsManager::getInstance()->getRequest()->getParam("archleg");
        $archStandard = ContextsManager::getInstance()->getRequest()->getParam("archstd");

        $requete = "UPDATE  `tr_document` SET
                `DMaj` = NOW( ) ,
                `Courrier_Envoi_NB_Couleur` = '$NBCouleur',
                `Courrier_Envoi_Affr` = '$TypeEnvoi',
                `Courrier_Envoi_ARdemat` = $formatAccuse,
                `ArchLegDuree` = '$archLegal',
                `ArchStdDuree` = '$archStandard',
                `ArchDateDeb` = NOW( ) WHERE `tr_document`.`Id` =" . $session->CourrierId;
        //die($requete);
        $db->prepare($requete)->execute();
      }

      // -------------- Redirections --------------------------
      $post_actionSubmit = ContextsManager::getInstance()->getRequest()->getParam("actionSubmit");
      if ($post_actionSubmit == 'envoyer') {
        // Vérification de la fusion Zoho
        $this->preparerAction($session->CourrierId);

        //$fc = Zend_Controller_Front::getInstance();
        //Changement du statut du courrier
        $registry = Zend_Registry::getInstance();
        $dbConfig = $registry->get('dbConfig');

        $mysqli = new mysqli(
          $dbConfig->db->params->host,
          $dbConfig->db->params->username,
          $dbConfig->db->params->password,
          $dbConfig->db->params->dbname
        ) or die('Error connecting to mysql: ' . mysqli_error($mysqli));

        // Passage en UTF8 des infos
        $requeteInit = "SET NAMES UTF8;";
        $mysqli->multi_query($requeteInit);

        $sql = "CALL PS_DcCourrierEmis_UpdateStatut_Val(@xml, " . $session->UserId . ", " . $session->ClientId . ", " . $session->DossierId
          . ", '" . $session->CourrierId . "', 'OkPourEnvoi'); SELECT @xml;";

        $logger->debug('preparationcourrier / optionsEnvoi pour l\'envoi de courrier : exécution de la requête : ' . $sql);
        $res = $mysqli->multi_query($sql);

        if ($res) {
          $results = 0;
          do {
            if ($result = $mysqli->store_result()) {
              $xml = $result->fetch_row();

              $result->free();
              //Zend_debug::dump($xml);die();
              if ($xml[0] != "<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>") {
                throw new Exception("Erreur de l'envoi d'un courrier");
              }
            }
          } while ($mysqli->next_result());
        } else {
          throw new Exception("Erreur d'appel à la fonction");
        }

        $xml = base64_encode(urlencode("TRANS:DossierMP/act_AssCourrierEnvoi"));
        $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
        //$this->getHelper('redirector')->gotoSimpleAndExit('index', 'envoicourrier');
        //zend_debug::dump($redirection);die();

      }
      if ($post_actionSubmit == 'annuler') {
        $xml = base64_encode(urlencode("TRANS:/../act_AssCourrierPreparation_Update"));
        $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
        //$this->getHelper('redirector')->gotoSimpleAndExit('detail', 'preparationcourrier');

      }
      if ($post_actionSubmit == 'suspendre') {
        // Correction vue avec Guillaume
        //$xml = base64_encode("TRANS:DossierMP//..//act_AssCourrierPreparation");
        $xml = base64_encode(urlencode("TRANS:/../act_AssCourrierPreparation_Update"));
        $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xml));
        //$this->getHelper('redirector')->gotoSimpleAndExit('index', 'preparationcourrier');
      }
    }
    if (empty($redirection))
      $this->_helper->layout->setLayout('optionsenvoicourrier');
  }

  /**
   * Upload de pièces jointes sur le serveur
   *
   */
  private function ajoutpjAction()
  {
    $session = Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $logger = Zend_Registry::get("logger");
    if ($_FILES['userfile']['error']) {
      switch ($_FILES['userfile']['error']) {
        case 1: // UPLOAD_ERR_INI_SIZE
          $logger = Zend_Registry::get("logger");
          $logger->debug('action : ajoutpjAction | controller : courrier : Echec upload, Le fichier dépasse la limite autorisée par le serveur');
          throw new Exception('Le fichier dépasse la limite autorisée par le serveur !');
          break;
        case 2: // UPLOAD_ERR_FORM_SIZE
          $logger = Zend_Registry::get("logger");
          $logger->debug('action : ajoutpjAction | controller : courrier : Echec upload, Le fichier dépasse la limite autorisée dans le formulaire HTML');
          throw new Exception('Le fichier dépasse la limite autorisée dans le formulaire HTML !');
          break;
        case 3: // UPLOAD_ERR_PARTIAL
          $logger = Zend_Registry::get("logger");
          $logger->debug('action : ajoutpjAction | controller : courrier : Echec upload, L\'envoi du fichier a été interrompu pendant le transfert');
          throw new exception('L\'envoi du fichier a été interrompu pendant le transfert !');
          break;
        case 4: // UPLOAD_ERR_NO_FILE
          $logger = Zend_Registry::get("logger");
          $logger->debug('action : ajoutpjAction | controller : courrier : Echec upload, Le fichier que vous avez envoyé a une taille nulle');
          throw new Exception('Le fichier que vous avez envoyé a une taille nulle !');
          break;
      }
    } else {
      // Insertion dans la BDD
      $idDossier = $session->DossierId == '' ? 'NULL' : $session->DossierId;
      $PersonneId = $session->PersonneId == '' ? 'NULL' : $session->PersonneId;
      $ObligationId = $session->ObligationId == '' ? 'NULL' : $session->ObligationId;
      $BienId = $session->BienId == '' ? 'NULL' : $session->BienId;
      $sql = "CALL PS_DcDocRecus_Init_Val(
          @xml,
          " . $session->UserId . ",
          " . $session->ClientId . ",
          " . $idDossier . ",
          'DcDocRecus',
          Null,
          Null ,
          " . $db->quote($_FILES['userfile']['name']) . ",
          " . $PersonneId . ",
          " . $ObligationId . ",
          " . $BienId . ");SELECT @xml;";
      //die($sql);
      $registry = Zend_Registry::getInstance();
      $dbConfig = $registry->get('dbConfig');

      $mysqli = new mysqli(
        $dbConfig->db->params->host,
        $dbConfig->db->params->username,
        $dbConfig->db->params->password,
        $dbConfig->db->params->dbname
      ) or die('Error connecting to mysql: ' . mysqli_error($mysqli));

      // Passage en UTF8 des infos
      $requeteInit = "SET NAMES UTF8;";
      $mysqli->multi_query($requeteInit);

      $res = $mysqli->multi_query($sql);
      if ($res) {
        $results = 0;
        do {
          // Explication : (par convention du projet TUTELLE, ie une P.S. renvoie 1 OUT qui est le xml)
          // La multi query effectuée est :
          // 1° un appel à la procédure stockée : ne renvoie rien
          // 2° un appel au select pour récupérer le OUT de la proc stock.
          //
          // donc le premier passage $mysqli->store_result() vaut FALSE
          // au deuxième passage $mysqli->store_result() vaut TRUE, et sa valeur est le contexte XML de sortie de la proc. stock.

          if ($resultatSQL = $mysqli->store_result()) {
            $xml = $resultatSQL->fetch_row();
            if (!empty($xml)) {

              $string = '<?xml version="1.0"?>' . $xml[0];
              //$config = new Zend_Config($configXML, 'staging');
              $xmlInfo = simplexml_load_string($string);
            }
            $flagOK = 0;
            foreach ($xmlInfo->param as $param) {
              $paramName = (string) $param->paramName;
              $paramValue = (string) $param->paramValue;
              //zend_debug::dump($paramName, 'param name : ' );
              //zend_debug::dump($paramValue, 'param value : ');die();
              if ($paramName == "app_code_retour") {
                if ($paramValue != "001" && $flagOK == 0) {
                  throw new Exception("Erreur de création du courrier");
                }
                $flagOK = 1;
              } elseif ($paramName == "ctx_IdAffecte") {
                // Récupération du numéro de courrier
                $idDocument = (int) $paramValue;
                $res = true;
              }
            }
            $resultatSQL->free();
          }
        } while ($mysqli->next_result());
      } else {
        //throw new Exception("Erreur d'appel à la fonction");
      }
      $mysqli->close();

      // existence du répertoire d'upload
      if (is_dir(root_doc_client . $session->ClientId)) {
        $chemin_destination = root_doc_client . $session->ClientId;
      } else {

        $ret = mkdir(root_doc_client . $session->ClientId);
        if (false === $ret) {
          $logger = Zend_Registry::get("logger");
          $logger->debug('action : ajoutpjAction | controller : courrier : Echec de la création du répertoire ' . root_doc_client . $session->ClientId);
          throw new Exception('Echec sur la création du répertoire du client, contacter l\'administrateur.');
        } else {
          $chemin_destination = root_doc_client . $session->ClientId;
        }
      }

      // existence du répertoire dossier_n°DossierId
      /*
      if(is_dir(root_doc_client.$session->ClientId.'/dossier'.$session->DossierId))
      {
        $chemin_destination = root_doc_client.$session->ClientId.'/dossier'.$session->DossierId;
      }
      else
      {
        $ret = mkdir(root_doc_client.$session->ClientId.'/dossier'.$session->DossierId);
        if(false === $ret)
        {
          $logger = Zend_Registry::get("logger");
          $logger->debug ( 'action : ajoutpjAction | controller : courrier : Echec de la création du répertoire '.root_doc_client.$session->ClientId.'/dossier_'.$session->DossierId);
          throw new Exception('Echec sur la création du répertoire \'dossier'.$session->DossierId.'\', contacter l\'administrateur.');
        }
        else
        {
          $chemin_destination = root_doc_client.$session->ClientId.'/dossier'.$session->DossierId;

        }
      }*/

      $url = $chemin_destination . DIRECTORY_SEPARATOR . $_FILES['userfile']['name'];
      $extension_array = explode('.', $url);
      $nombrePoint = count($extension_array) - 1;
      $extension = $extension_array[$nombrePoint];
      $ret = move_uploaded_file($_FILES['userfile']['tmp_name'], $url);
      if (false === $ret) {
        $logger->debug('action : ajoutpjAction | controller : courrier : Echec sur le chargement du fichier temporaire :' . $_FILES['upjointe']['tmp_name']);
        throw new Exception('Echec sur le chargement du fichier temporaire !');
      } else {
        if (empty($session->client_piece_jointe)) {
          $session->client_piece_jointe = array();
        }
        if (!in_array($url, $session->client_piece_jointe)) {
          array_push($session->client_piece_jointe, $url);
        }

        /*$db = Zend_Db_Table_Abstract::getDefaultAdapter();


        $requeteTrDocument = "INSERT INTO `tr_document` (`fkClient`, `fkDossier`, `xType`,  `xStockage`, `Doc_nom`, `URL_acces_doc`, `TopSuppr`, `xFormatFichier`, `Intitule`, `TailleFichier`, `DMaj`, `xStatut`)
                    VALUES ('".$session->ClientId."', '".$session->DossierId."', 'PJ', 'local', '".$_FILES['userfile']['name']."', '$chemin_destination', 0, '$extension', '".$_FILES['userfile']['name']."', '".$_FILES['userfile']['size']."', NOW(), 'Téléchargé');";
        $db->prepare($requeteTrDocument)->execute();
        $fkDocAttache = $db->lastInsertId();*/

        // Création de la vignette
        $repvignette = $chemin_destination . DIRECTORY_SEPARATOR . 'vignette';
        if (!is_dir($repvignette)) {
          // Création du répertoire
          $ret = mkdir($repvignette, 0755);
          if (false === $ret) {

            $logger->debug('action : ajoutPjAction | controller : Preparationcourrier : Echec de la création du répertoire ' . $repvignette);
            // Note du fichier en erreur
            $raison = 'Echec sur la création du repertoire des vignettes.';
            $taberrorfile[$i] = array($idDocument . ".jpg", $raison);
          } else {
            $repvignette = $chemin_destination . DIRECTORY_SEPARATOR . 'vignette';
          }
        }

        // Création de la vignette   -density 600
        $commande = "/usr/bin/convert -resize 100% " . $url . "[0] " . $repvignette . DIRECTORY_SEPARATOR . $idDocument . "_vignette.jpg";
        $logger->debug("Préparation courrier : création vignette : execution de la commande: " . $commande);
        exec($commande);
        // Insertion de l'image en BDD //TailleFichier = ".$ko.",
        clearstatcache();
        $chemin = $repvignette . 'vignette' . DIRECTORY_SEPARATOR . $idDocument . "_vignette.jpg";


        // Mise à jour des infos du fichier :
        $koFichierInit = (int) round(($_FILES['userfile']['size'] / 1024));
        // Calcul du nombre de pages d'un PDF
        if (strtolower($ext[$nombrePoint]) == 'pdf') {
          $nombre_page = $this->retourneNombrePagePdf($url);
        } else {
          $nombre_page = 'NULL';
        }

        $sqlMAJ = "CALL PS_DcDocRecus_Upload_Val(
              @xml,
              " . $session->UserId . ",
              " . $session->ClientId . ",
              " . $idDossier . ",
              " . $idDocument . ",
              'DcDocRecus' ,
              'FileSystemTAQ',
              Null,
              '" . $idDocument . "." . $ext[$nombrePoint] . "',
              '" . $url . "',
              '" . $chemin . "',
              '" . $extension . "',
              " . $koFichierInit . ",
              " . $nombre_page . ")";

        $registry = Zend_Registry::getInstance();
        $dbConfig = $registry->get('dbConfig');

        $mysqli = new mysqli(
          $dbConfig->db->params->host,
          $dbConfig->db->params->username,
          $dbConfig->db->params->password,
          $dbConfig->db->params->dbname
        ) or die('Error connecting to mysql: ' . mysqli_error($mysqli));

        // Passage en UTF8 des infos
        $requeteInit = "SET NAMES UTF8;";
        $mysqli->multi_query($requeteInit);

        $res = $mysqli->multi_query($sqlMAJ);

        if ($res) {
          $results = 0;
          do {
            // Explication : (par convention du projet TUTELLE, ie une P.S. renvoie 1 OUT qui est le xml)
            // La multi query effectuée est :
            // 1° un appel à la procédure stockée : ne renvoie rien
            // 2° un appel au select pour récupérer le OUT de la proc stock.
            //
            // donc le premier passage $mysqli->store_result() vaut FALSE
            // au deuxième passage $mysqli->store_result() vaut TRUE, et sa valeur est le contexte XML de sortie de la proc. stock.

            if ($resultatSQL = $mysqli->store_result()) {
              $xml = $resultatSQL->fetch_row();
              if ($xml[0] = "<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>") {
                $res = true;
              }
              $resultatSQL->free();
            }
          } while ($mysqli->next_result());
        } else {
          throw new Exception("Erreur d'appel à la fonction");
        }
        $mysqli->close();


        // Attachement du fichier à faire ????

        $registry = Zend_Registry::getInstance();
        $dbConfig = $registry->get('dbConfig');

        $mysqli = new mysqli(
          $dbConfig->db->params->host,
          $dbConfig->db->params->username,
          $dbConfig->db->params->password,
          $dbConfig->db->params->dbname
        ) or die('Error connecting to mysql: ' . mysqli_error($mysqli));

        // Passage en UTF8 des infos
        $requeteInit = "SET NAMES UTF8;";
        $mysqli->multi_query($requeteInit);

        $sql = "CALL PS_DcAttache_Create_Val (@xml, " . $session->UserId . ", " . $session->ClientId . ", " . $session->DossierId . ", " . $session->CourrierId . ", " . $idDocument . ", '', '',''); SELECT @xml;";
        //die($sql);
        $res = $mysqli->multi_query($sql);
        $logger = Zend_Registry::get("logger");
        $logger->debug('preparationcourrier / piecesjointes : exécution de la requête : ' . $sql);

        if ($res) {
          $results = 0;
          do {
            if ($result = $mysqli->store_result()) {
              $xml = $result->fetch_row();
              $result->free();
              //Zend_debug::dump($xml);die();
              if ($xml[0] != "<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>") {
                throw new Exception("Erreur ajout de la pièce jointe");
              }
            }
          } while ($mysqli->next_result());
        } else {
          throw new Exception("Erreur d'appel à la fonction");
        }

        $mysqli->close();
        return $idDocument;
      }
      return false;
    }
  }

  public function preparerAction($id_courrier = null)
  {
    $session = Zend_Registry::get('session');
    // ----------------- FUSION DU DOCUMENT ---------------------------------

    if (is_null($id_courrier)) {
      $id_courrier = $session->CourrierId;
    }

    // Gel des adresses :
    $registry = Zend_Registry::getInstance();
    $dbConfig = $registry->get('dbConfig');
    $logger = Zend_Registry::get("logger");
    $mysqli = new mysqli(
      $dbConfig->db->params->host,
      $dbConfig->db->params->username,
      $dbConfig->db->params->password,
      $dbConfig->db->params->dbname
    ) or die('Error connecting to mysql: ' . mysqli_error($mysqli));

    // Passage en UTF8 des infos
    $requeteInit = "SET NAMES UTF8;";
    $mysqli->multi_query($requeteInit);
    $sql = "CALL PS_DcCourrierEmis_UpdateAdrEnveloppe_Val (@xml
                                              , " . $session->UserId . "
                                              , " . $session->ClientId . "
                                              , " . $session->DossierId . "
                                              , " . $id_courrier . ") ;SELECT @xml;";
    $logger->debug('preparationcourrier / detail, avant fusion : exécution de la requête : ' . $sql);
    $res = $mysqli->multi_query($sql);

    if ($res) {
      $results = 0;
      do {
        if ($result = $mysqli->store_result()) {
          $xml = $result->fetch_row();



          if (!empty($xml)) {

            $string = '<?xml version="1.0"?>' . $xml[0];
            //$config = new Zend_Config($configXML, 'staging');
            $xmlInfo = simplexml_load_string($string);
          }
          $flagOK = 0;
          foreach ($xmlInfo->param as $param) {
            $paramName = (string) $param->paramName;
            $paramValue = (string) $param->paramValue;
            //zend_debug::dump($paramName, 'param name : ' );
            //zend_debug::dump($paramValue, 'param value : ');die();
            if ($paramName == "app_code_retour") {
              if ($paramValue != "001" && $flagOK == 0) {
                throw new Exception("Erreur de gel des adresses du courrier");
              }
              $flagOK = 1;
            }
          }
          $result->free();
        }
      } while ($mysqli->next_result());
    } else {
      throw new Exception("Erreur d'appel à la fonction");
    }
    // Récupération des informations liées au numéro de courrier

    $requete = "SELECT ctv.v_NomFichier AS modele , xStatut
          FROM dccourrieremis_completeread dcc
            LEFT JOIN ctvariante ctv ON (ctv.m_Name=dcc.xModele AND ctv.v_intitule=dcc.v_intitule)
          WHERE fkClient=" . $session->ClientId . "
            AND fkDossier=" . $session->DossierId . " AND Id=" . $id_courrier;

    $logger->debug("Requête déterminant le modele de doc et le statut: " . $requete);
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $resultat = $db->fetchAll($requete);
    if ($resultat) {
      foreach ($resultat as $donnees) {
        $modele = $donnees['modele'];
        $statut = $donnees['xStatut'];
      }
    }
    // Si le statut est Ok pour Fusion alors, on fusionne :
    if ($statut == 'OkPourFusion') {

      $fkClient64 = base64_encode($session->ClientId);
      $fkDossier64 = base64_encode($session->DossierId);
      $idjoomla64 = base64_encode($session->UserId);
      $modele64 = base64_encode($modele);

      // Champs OBLIGATOIRES:
      $options = "FKDOSSIER=$fkDossier64&MODELE=$modele64&FKCLIENT=$fkClient64&IDJOOMLA=$idjoomla64";

      // Récupération des autres options :
      $autres_options = retourneOptionCourrier($session->ClientId, $session->DossierId, $id_courrier);
      if ($autres_options !== FALSE) {
        $options .= $autres_options;
      }

      $adresse_lien_fichier = path_fusion . "?" . $options;

      $logger->debug("Demande de fusion : " . $adresse_lien_fichier);

      $client = new Zend_Http_Client($adresse_lien_fichier);
      try {
        $response = $client->request();
      } catch (Zend_Http_Client_Exception $e) {
        $erreur = "Un fichier n'a pas été généré suite à l'appel de \n<<< $adresse_lien_fichier >>>...\nLa réponse du header est la suivante : \n";
        $erreur = $e->getCode() . ': ' . $e->getMessage() . "\n";

        $logger->crit($erreur);
        //$db->rollBack();
        // Suppression de l'insertion précédente
        //$this->rollbackinsertfusionAction($lastInsertId,$modele);
        //$adresse_redirection = dirname($_SERVER['REQUEST_URI']);
        throw new exception("Une erreur est survenue lors de la création de votre fichier. Celui ci n'a pas été créé.");
        //$mess =  "<script language=\"Javascript\">alert('Une erreur est survenue lors de la création de votre fichier. Celui ci n\'a pas été créé.');</script>";
        //echo $mess;
        //die();
      }

      $url = $response->getHeader('Url');

      if ($url == "") {
        //$db->rollBack();
        // Suppression de l'insertion précédente
        //$this->rollbackinsertfusionAction($lastInsertId,$modele);
        $erreur = "Un fichier n'a pas été généré suite à l'appel de \n<<< $adresse_lien_fichier >>>...\nLa réponse du header est la suivante : \n";
        $arrayHeaders = $response->getHeaders();
        foreach ($arrayHeaders as $key => $value) {
          $erreur .= $key . " : " . $value . "\n";
        }
        $erreur .= "\n et le body contient :\n" . $response->getBody();
        $logger->crit($erreur);
        //$adresse_redirection = dirname($_SERVER['REQUEST_URI']);
        $mess =  "<script language=\"Javascript\">alert('Une erreur est survenue, il n\'y a pas d\'adresse du document. Celui ci n\'a pas été créé.');</script>";
        echo $mess;
        //die();
      } else {
        $idDossier = $session->DossierId == '' ? 'NULL' : $session->DossierId;
        $idDocument = $id_courrier;
        $nomFichier = $modele . '_' . $id_courrier . ".odt";
        $adresseDeduite = root_doc_client . $session->ClientId . DIRECTORY_SEPARATOR . $nomFichier;

        $sqlMAJ = "CALL PS_DcCourrierEmis_UpdateFusion_Val(
              @xml,
              " . $session->UserId . ",
              " . $session->ClientId . ",
              " . $idDossier . ",
              " . $idDocument . ",
              'DcCourrierEmis' ,
              'FileSystemTAQ',
              '" . $adresse_lien_fichier . "&MODIF=" . base64_encode(1) . "',
              '" . $nomFichier . "',
              '" . $adresseDeduite . "');SELECT @xml;";

        $res = $mysqli->multi_query($sqlMAJ);

        if ($res) {
          $results = 0;
          do {
            // Explication : (par convention du projet TUTELLE, ie une P.S. renvoie 1 OUT qui est le xml)
            // La multi query effectuée est :
            // 1° un appel à la procédure stockée : ne renvoie rien
            // 2° un appel au select pour récupérer le OUT de la proc stock.
            //
            // donc le premier passage $mysqli->store_result() vaut FALSE
            // au deuxième passage $mysqli->store_result() vaut TRUE, et sa valeur est le contexte XML de sortie de la proc. stock.

            if ($resultatSQL = $mysqli->store_result()) {
              $xml = $resultatSQL->fetch_row();
              if ($xml[0] = "<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>") {
                $res = true;
              }
              $resultatSQL->free();
            }
          } while ($mysqli->next_result());
        } else {
          throw new Exception("Erreur d'appel à la fonction");
        }

        //$config = $db->getConfig();
        //$adresseDeduite = $config ["repertoireFichiers"];


        $adresse_lien_fichier_edition = $adresse_lien_fichier . "&MODIF=" . base64_encode("1");
        /*$requeteInsertion = "UPDATE `tr_document`  SET `URL_acces_doc` = '".$adresseAdresseTelechargement."', `Url_Zoho` = '$adresse_lien_fichier_edition', `Doc_nom`='$nomFichier' WHERE `tr_document`.`Id` = ".$session->CourrierId.";";

        $db->query($requeteInsertion);*/
        //$db->commit();
        //$logger->debug("Execution de la mise à jour du document fusionné dans tr_document : ".$requeteInsertion);

        /*$session->urlZoho = $url;
        $session->nomFichierZoho= $nomFichier;
        $adresse_redirection = dirname($_SERVER['REQUEST_URI']);
        $adresse_redirection .= "/choix";
        $echo = "<script language=\"Javascript\">document.location = \"$adresse_redirection/\"; </script>";
        echo $echo;
        die();*/


        // ----------------------- GENERATION DU PDF --------------------------------------

        // Variables
        $racinefichier = root_doc_client;
        // Requête sql
        $db = Zend_Db_Table_Abstract::getDefaultAdapter();

        // Adresse de la fusion du document
        $adresse_lien_fichier = path_genpdf . "?" . $options . "&MODIF=MQ==&FLAGPDF=MQ==";
        $logger->debug("Execution d'appel à la fusion pour transformation en PDF : " . $adresse_lien_fichier);
        //die($adresse_lien_fichier);
        // Envoi de la requête au serveur de fucion de ovh
        try {
          $client = new Zend_Http_Client($adresse_lien_fichier); // rajouter ",$config" en local
          $client->request();
        } catch (ErrorException $e) {
          // histo dans fichier log
          $logger = Zend_Registry::get("logger");
          $logger->debug('action:genpdf | controller:gestionfichier : erreur sur Zend_Http_Client');
          $e->errorAction();
        }



        // Contrôle de l'existance du fichier pdf dans le répertoire des documents (/tmp/)
        // formatage du nom de fichier
        $tab = explode(".odt", $adresseDeduite);

        $nomfichier = $tab[0] . ".pdf";
        if (false === file_exists($nomfichier)) {
          // histo dans fichier log
          $logger = Zend_Registry::get("logger");
          $logger->debug('action:genpdf | controller:gestionfichier : Le format pdf n\'a pas été généré : ' . $nomfichier);
          throw new Exception('Erreur lors de la génération du format pdf, contactez l\'administrateur.');
        }

        // Taille du PDF
        $data = filesize($nomfichier);
        $taille = 'NULL';
        if (false !== $data) {
          $taille = (int) round(($data / 1024));
        }
        /*else
        {
          try
          {
            // Nouvelle entrée dans table 'egd.tr_document' pour le pdf généré
            $this->insertdocumentAction($nomfichier,$result[0]['Courrier_xType'],$result[0]['emetteur'],$result[0]['destinataire']);
            // Affichage
            //$this->_redirect ('listing/index');
          }
          catch (ErrorException $e)
          {
            // histo dans fichier log
            $logger = Zend_Registry::get ( "logger" );
            $logger->debug ( 'action:genpdf | controller:gestionfichier : Echec de l\'insertion du pdf dans tr_document' );
            $e->errorAction();
          }
        }*/


        // --------------------------- Création de la vignette ---------------------------
        $logger = Zend_Registry::get("logger");
        $newnamedoc = str_replace(".odt", "", $nomFichier);

        $url = root_doc_client . $session->ClientId . '/' . $newnamedoc . ".pdf";
        $logger->debug('Nom du fichier PDF créé : ' . $newnamedoc);

        // Répertoire des vignettes
        if (is_dir(root_doc_client . $session->ClientId . '/vignette')) {
          $repvignette = root_doc_client . $session->ClientId . '/vignette';
        } else {
          $ret = mkdir(root_doc_client . $session->ClientId . '/vignette');
          if (false === $ret) {
            $logger->debug('action : ajoutpjAction | controller : courrier : Echec de la création du répertoire ' . root_doc_client . $session->ClientId . '/vignette');
            throw new Exception('Echec sur la création du répertoire \'dossier' . $session->DossierId . '\', contacter l\'administrateur.');
          } else {
            $repvignette = root_doc_client . $session->ClientId . '/vignette';
          }
        }

        //$url = $chemin_destination.DIRECTORY_SEPARATOR.$newnamedoc.".pdf";
        $logger->debug('Répertoire de la vignette : ' . $repvignette);
        // Création de la vignette   -density 600
        $commande = "/usr/bin/convert -resize 100% " . $url . "[0] " . $repvignette . DIRECTORY_SEPARATOR . $newnamedoc . "_vignette.jpg";
        $logger->debug("Préparation courrier : création vignette : execution de la commande: " . $commande);
        exec($commande);
        // Insertion de l'image en BDD //TailleFichier = ".$ko.",
        clearstatcache();
        $chemin = $repvignette . DIRECTORY_SEPARATOR . $newnamedoc . "_vignette.jpg";

        // Mise à jour de la table avec la vignette et le PDF Généré :


        $nombre_page = $this->retourneNombrePagePdf($url);

        $sqlMAJ = "CALL PS_DcCourrierEmis_UpdateConvertPdf_Val(
              @xml,
              " . $session->UserId . ",
              " . $session->ClientId . ",
              " . $idDossier . ",
              " . $idDocument . ",
              'DcCourrierEmis' ,
              'FileSystemTAQ',
              Null,
              '" . $newnamedoc . ".pdf',
              '" . $url . "',
              '" . $chemin . "',
              'pdf',
              " . $taille . ",
              " . $nombre_page . ")";

        $res = $mysqli->multi_query($sqlMAJ);

        if ($res) {
          $results = 0;
          do {
            // Explication : (par convention du projet TUTELLE, ie une P.S. renvoie 1 OUT qui est le xml)
            // La multi query effectuée est :
            // 1° un appel à la procédure stockée : ne renvoie rien
            // 2° un appel au select pour récupérer le OUT de la proc stock.
            //
            // donc le premier passage $mysqli->store_result() vaut FALSE
            // au deuxième passage $mysqli->store_result() vaut TRUE, et sa valeur est le contexte XML de sortie de la proc. stock.

            if ($resultatSQL = $mysqli->store_result()) {
              $xml = $resultatSQL->fetch_row();
              if ($xml[0] = "<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>") {
                $res = true;
              }
              $resultatSQL->free();
            }
          } while ($mysqli->next_result());
        } else {
          throw new Exception("Erreur d'appel à la fonction");
        }



        /*$sql2 = "INSERT INTO tr_document SET
            fkClient = ".$session->ClientId.",
            Doc_nom = '".$newnamedoc.".jpeg',
            URL_acces_doc = '".$chemin."',
            DCreation = now(),
            xFormatFichier  = 'jpeg'";
        if(!empty($ko))
        {
          $sql2 .= $ko;
        }
        if(0 !== $session->DossierId)
        {
          $sql2 .= ",fkDossier = ".$session->DossierId;
        }
        //Zend_debug::dump($sql2);die();
        $res2 = $db->prepare($sql2)->execute();
        // Mise à jour du nom du fichier dans tr_document.URL_acces_doc
        $sql = "UPDATE tr_document SET URL_acces_doc = ".$db->quote($newnamedoc)."
            WHERE fkClient = ".$session->ClientId;
        if(0 !== $session->DossierId)
        {
          $sql .= " AND fkDossier = ".$session->DossierId;
        }
        else
        {
          $sql .= " AND fkDossier IS NULL";
        }
        $sql .= " AND Doc_nom = ".$db->quote($result['name']);
        $res = $db->prepare($sql)->execute();*/
        if (false === $res) {
          // histo dans fichier log
          $logger = Zend_Registry::get("logger");
          $logger->debug('action : chargementAction | controller : Ged : Echec de màj du nom du document :' . $sql);
          // Note du fichier en erreur
          $raison = 'Echec sur le référencement du document en base de données.';
          $taberrorfile[$i] = array($result['name'], $raison);
        } else {
          // Liste des chargements réussis
          $tabko = explode(' = ', $ko);
          $tabvalidfile[] = array($nom, $tabko[1]);

          // Maintenant que tout est controlé, on change le statut du courrier :
          $sql = "CALL PS_DcCourrierEmis_UpdateStatut_Val(@xml, " . $session->UserId . ", " . $session->ClientId . ", " . $session->DossierId
            . ", '" . $idDocument . "', 'Genere'); SELECT @xml;";
          $res = $mysqli->multi_query($sql);

          if ($res) {
            $results = 0;
            do {
              // Explication : (par convention du projet TUTELLE, ie une P.S. renvoie 1 OUT qui est le xml)
              // La multi query effectuée est :
              // 1° un appel à la procédure stockée : ne renvoie rien
              // 2° un appel au select pour récupérer le OUT de la proc stock.
              //
              // donc le premier passage $mysqli->store_result() vaut FALSE
              // au deuxième passage $mysqli->store_result() vaut TRUE, et sa valeur est le contexte XML de sortie de la proc. stock.

              if ($resultatSQL = $mysqli->store_result()) {
                $xml = $resultatSQL->fetch_row();
                if ($xml[0] = "<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>") {
                  $res = true;
                }
                $resultatSQL->free();
              }
            } while ($mysqli->next_result());
          } else {
            throw new Exception("Erreur d'appel à la fonction de mise à jour du statut");
          }

          $mysqli->close();
        }
      }
    }
  }

  /**
   * Insertion du Pdf généré dans la table egd.tr_document
   *
   * @param string $nomfichier
   */
  private function insertdocumentAction($nomfichier, $courriertype, $emetteur, $destinataire)
  {

    // Recherche de doublon
    $ret = $this->doublonpdfAction($nomfichier);
    if (false === $ret) {
      // formatage de nom de fichier
      $nomdoc = substr($nomfichier, (strrpos($nomfichier, "/") + 1));
      // BDD
      $db = Zend_Db_Table_Abstract::getDefaultAdapter();
      // Requête dans tr_document
      $sql = "INSERT INTO tr_document
          SET fkClient = " . $session->ClientId . ",
            fkDossier = " . $session->DossierId . ",
            xType = 'DcPdf',
            fkPersonne  = '" . $session->PersonneProtegeeId . "',
            Doc_nom = '" . $nomdoc . "',
            URL_acces_doc  = '" . $nomfichier . "',
            DCreation = now(),
            Courrier_xType = " . $db->quote($courriertype) . ",
            emetteur = " . $db->quote($emetteur) . ",
            destinataire = " . $db->quote($destinataire);
      $result = $db->prepare($sql)->execute();
      if (false === $result) {
        // histo dans fichier log
        $logger = Zend_Registry::get("logger");
        $logger->debug('action:updatedocumentAction | controller:gestionfichier : Echec de l\'insertion du pdf dans tr_document :' . $sql);
        throw new Exception('Echec de l\'insertion du pdf en base de données, contacter l\'administrateur.');
      }
    }
  }

  /**
   * Recherche du doublon du document pdf dans tr_document
   *
   * @param string $nomfichier
   * @return boolean true si doublon sinon false
   */
  private function doublonpdfAction($nomfichier)
  {
    if (!empty($nomfichier)) {
      $sql = "SELECT count(id) as nbr FROM tr_document WHERE fkClient = '" . $session->ClientId . "' AND
                                  fkDossier = '" . $session->DossierId . "' AND
                                  fkPersonne = '" . $session->PersonneProtegeeId . "' AND
                                  URL_acces_doc = '" . $nomfichier . "'";
      $db = Zend_Db_Table_Abstract::getDefaultAdapter();
      $result = $db->fetchAll($sql);
      if (empty($result[0]['nbr'])) {
        return false; // Pas de doublon
      }
      return true;
    } else {
      // histo dans fichier log
      $logger = Zend_Registry::get("logger");
      $logger->debug('action:doublonpdfAction | controller:gestionfichier : erreur sur recherche du doublon :' . $sql);
      throw new Exception('Echec sur la recherche du doublon, contacter l\'administrateur.');
    }
  }

  private function retourneNombrePagePdf($f)
  {
    $handle = @fopen($f, "r");
    if ($handle) {
      while (!feof($handle)) {
        $buffer = fgets($handle, 4096);
        if (preg_match("/Type\s*\/Page[^s]/", $buffer)) {
          ++$i;
        }
      }
      fclose($handle);
    }
    $i = 0 + $i;
    return $i;
  }

  private function modifSession($post, $page = 1)
  {
    $session = Zend_Registry::get('session');
    if (!empty($post)) {
      if (empty($session->courrierCoche)) {
        $session->courrierCoche = array();
      }
      $session->courrierCoche[$page] = array();
      // Récupération de l'Id du courrier en fonction du numéro du check
      foreach ($post as $id => $on) {
        if ($on == 'on') {
          $session->courrierCoche[$page][] = $id;
        }
      }
    } else {
      $session->courrierCoche[$page] = array();
    }
  }

  private function verifPageSession($tableau, $nombreParPage)
  {
    $session = Zend_Registry::get('session');
    $nouvelleSessionCourrierCoche = array();

    //unset($session->courrierCoche);die;
    if (empty($session->courrierCoche)) {
      $session->courrierCoche = array();
    }

    $compte = 0;
    $page = 0;
    foreach ($tableau as $infos) {
      if (($compte % $nombreParPage) == 0) {
        $page++;
      }
      foreach ($session->courrierCoche as $numpage => $reste) {
        foreach ($reste as $cle => $id) {
          if ($infos['id'] == $id) {
            $nouvelleSessionCourrierCoche[$page][] = $id;
          }
        }
      }
      $compte++;
    }
    $session->courrierCoche = $nouvelleSessionCourrierCoche;
  }
}
