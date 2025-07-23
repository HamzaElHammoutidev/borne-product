<?php

/**
 * FusionController
 * 
 * @author
 * @version 
 */

require_once 'Zend/Controller/Action.php';
require_once "../application/classes/listeFonction.php";
class FusionController extends Zend_Controller_Action {
  
  /**
   * The default action - show the home page
   */
  public function indexAction() 
  {
    // URL DE BASE
    $fc = Zend_Controller_Front::getInstance();
        $base = $fc->getBaseUrl();
    $session=Zend_Registry::get('session');
    

    // Message retour vers client
    $messageretour = '';
    
    //Variable d'état de la page ( filtre et fusion)
    $this->view->etatfusion = 'filtre';
    // Variable DossierId
    if(!empty($session->DossierId)){
      $dossierid = $session->DossierId;
      // Check du filtre
      $this->view->filtrecheck = 'parclasse';
    } else {
      $dossierid = 0;
      // Check du filtre
      $this->view->filtrecheck = 'tous';
    }
    // variable de filtre SQL
    $where = '';
    
    $this->view->title = "Fusion de documents";
    $this->view->styleged = 'ged';
    $this->view->messageretour = '';
    
  
    
    $liensUtiles = array(
          /*array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet'),
          array('url' => '#', 'libelle' => 'Lorem ipsum'),
          array('url' => '#', 'libelle' => 'Dolor sit amet')*/
        );
    $this->view->liensUtiles = $liensUtiles;
    
    // traitement des données au travers de la pagination
    // Page courante
    $paginator = $this->_getParam('page');
    $post_etatfusion = ContextsManager::getInstance()->getRequest()->getParam('etatfusion');
    if($post_etatfusion == 'fusion'){
      $paginator = 'novide';
    }
    // Nom du futur document
    $post_nomdocfusion = ContextsManager::getInstance()->getRequest()->getParam('nomdocfusion');
    if(!empty($post_nomdocfusion)){
      $session->navpaginator['nomfusion'] = $post_nomdocfusion;
    }
    // Mise en session des paramétres pour la navigation dans paginator
    $this->navpaginationAction($paginator);
    // tableau pour le javascript et controle de l'ordre des pages
//Zend_debug::dump($session->navpaginator);die();
    $this->view->javasession = $session->navpaginator['select'];
    
    
    // Traitement du $_POST de fusion.phtml
    // Check du filtre
    $post_filtre = ContextsManager::getInstance()->getRequest()->getParam('filtre');
    if(!empty($post_filtre)){
      $this->view->filtrecheck = $post_filtre;

      switch ($post_filtre){
        case 'tous' :
          $where = '';
          break;
        case 'classe' :
          $where = ' AND fkDossier IS NOT NULL AND (fkPersonne IS NOT NULL OR fkOblig IS NOT NULL OR fkBien IS NOT NULL)';
          break;
        case 'parclasse' :
          $where = ' AND fkDossier IS NOT NULL AND fkPersonne IS NULL AND fkOblig IS NULL AND fkBien IS NULL';
          break;
        case 'noclasse' :
          $where = ' AND fkDossier IS NULL AND fkPersonne IS NULL AND fkOblig IS NULL AND fkBien IS NULL';
          break;
        default :
          $where = '';
          break;
      }
    }
    // Traitement de la fusion
    if($post_etatfusion == 'fusion'){
      if(!empty($post_nomdocfusion)){
        // Contrôle intégrité des données
        $ret = $this->nbfusionAction();
        if(false === $ret){
          $this->view->messageretour = 'Sélection de 2 documents minimum pour la fusion !';
        } else {
          // Fusion...
          $this->mapfusionAction($dossierid);
          // Destruction de la sessiondes documents pour la fusion
          $session->navpagination = array();
          unset($session->navpaginator);
        }
      } else {
        $this->view->messageretour = 'Un nom est obligatoire pour le document créé par la fusion.';
      }
  
    }
    // Appel de la liste des documents de fusion
    $tabliste = $this->listefusionAction($dossierid,$where);
    if(empty($tabliste)) {
      $this->view->messageretour = 'Pas de documents à fusionner.';
      $this->view->retour = 1;
    } else {
      $this->view->listedoc = $tabliste;
    }
    
    // Affichage
    $this->_helper->layout->setLayout('fusion');
  }
  
  /*
   * Liste des documents de fusion et de leur vignette
   * 
   * @return array() ou false si pas de documents
   */
  private function listefusionAction($dossierid,$where){
    
    $session=Zend_Registry::get('session');
    /* Appele d'une précédure SQL Listant les documents en filtrant par état du document*/
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    // Tableau de la liste des pdf et de leur vignette
    $tabretour = array();
    // indentation pour $tabretour
    $i = 0;
    // Tableau des pdf
    $tabpdf = array();
    // Tableau des vignettes
    $tabvignette = array();
    // tableau référent de la pagination
    $tabpag = array();
     
    // Requete des pdf
    $sql = "SELECT Id as id, Intitule as nom, DCreation as date, Stock_doc_id as Vignette 
        FROM tr_document 
        WHERE fkClient = ".$session->ClientId."
        AND xFormatFichier = 'pdf' AND TopSuppr = 0".$where;
    if(!empty($dossierid) && $dossierid != 'null')
    {
      $sql .= " AND fkDossier = ".$dossierid;
    }
    //Zend_debug::dump($sql);die();
    $res = $db->fetchAll($sql);
    if(!empty($res))
    {
      foreach ($res as $k => $val)
      {
        $nomVignette = str_replace('.pdf','_vignette.jpg',$val['Vignette']);
        $nomVignette = str_replace('.PDF','_vignette.jpg',$nomVignette);
        $date = conversionDateEGD($val['date'],false, 'long');
        $tabpag[] = array('id' => $val['id'], 'nom' => $val['nom'], 'date' => $date);
        $tabvign[] = array('id' => $val['id'], 'nom' => $nomVignette, 'date' => $date);
        $tabpdf = array('id' => $val['id'], 'nom' => $val['nom'], 'date' => $date);
        $tabvignette = array('id' => $val['id'], 'nom' => $nomVignette, 'date' => $date);
        // Tableau de retour de la procédure SQL
        $tabretour[$i] = array($tabpdf,$tabvignette);
        $i++;
      }


      // Nombre de ligne pour l'ordre de fusion
      $nbligne=0;
      foreach($tabretour as $k) {
        $nbligne++;
      }
      $this->view->nbligne = $nbligne;

      // Paginator
      $page = Zend_paginator::factory($tabretour);
      $nb_page = (int)nombre_page_fusion;
      
      $page->setItemCountPerPage($nb_page);
      $page->getItemsByPage($this->_getParam('page'));
      $page->setCurrentPageNumber($this->_getParam('page'));
      $this->view->paginator = $page;
//zend_debug::dump($tabvign);die();
    }
    return $tabretour;
  }

  /*
   * Fusion de plusieur pdf en un nouveau pdf
   * 
   * @return Message d'invalidation ou de validation de la fusion
   */
  private function mapfusionAction($dossierid)
  {
    $session=Zend_Registry::get('session');
    // Chemin des document sur serveur
    $cheminpdf = root_doc_client.$session->ClientId.DIRECTORY_SEPARATOR;
    
    // Tableau de résultats de retour vers client
    $tabretour = array();
    
    // organisation des tableaux en fonction de l'ordre de fusion des documents
    $tabordrefusion = array();
    $tabdate = array();
    $tabnom = array();
    $i = 0;
    foreach($session->navpaginator['select'] as $k => $v){
      if(!empty($v)){
        $tabordrefusion[$v] = $session->navpaginator['iddoc'][$k];
        $tabdate[$v] = $session->navpaginator['datedoc'][$k];
        $tabnom[$v] = $session->navpaginator['nomdoc'][$k];
        $i++;
      }
    }
    ksort($tabordrefusion);
    ksort($tabdate);
    ksort($tabnom);
    
    // recherche de la date la plus ancienne
    $tabcompare = array();
    // convertion en timestamp
    foreach ($tabdate as $k => $v){
      $tabcompare[] = strtotime($v);
    }
    // Tri en ordre croissant et en gardant les clés correspondantes
    asort($tabcompare);
    foreach($tabcompare as $k => $v){
      $datefusion = $tabdate[$k+1];
      break;
    }
    // Tableau de fusion
    $tabfusion = array();
    foreach ($tabordrefusion as $k => $v){
      
      $adressePDF = $this->getCheminPdf($v);
      //Zend_debug::dump($adressePDF);
      $tabfusion[] = $adressePDF;
    }
    //die();
    // Insertion en Bdd dans egd.tr_document. Récupération de l'identifiant pour le renommage du nom de fichier
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $idDossier = $session->DossierId == ''?'NULL':$session->DossierId;
    $PersonneId = $session->PersonneId == ''?'NULL':$session->PersonneId;
    $ObligationId = $session->ObligationId == ''?'NULL':$session->ObligationId;
    $BienId = $session->BienId == ''?'NULL':$session->BienId;
    $post_nomdocfusion = ContextsManager::getInstance()->getRequest()->getParam('nomdocfusion');
    $sql = "CALL PS_DcDocRecus_Init_Val(
        @xml, 
        ".$session->UserId.", 
        ".$session->ClientId.", 
        ".$idDossier.", 
        'DcDocRecus', 
        Null, 
        Null , 
        ".$db->quote($post_nomdocfusion.'.pdf').", 
        ".$PersonneId.", 
        ".$ObligationId.", 
        ".$BienId.");SELECT @xml;";
    //die($sql);
    $registry = Zend_Registry::getInstance();
    $dbConfig = $registry->get('dbConfig');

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
        // Explication : (par convention du projet TUTELLE, ie une P.S. renvoie 1 OUT qui est le xml)
        // La multi query effectuée est :
        // 1° un appel à la procédure stockée : ne renvoie rien
        // 2° un appel au select pour récupérer le OUT de la proc stock.
        //
        // donc le premier passage $mysqli->store_result() vaut FALSE
        // au deuxième passage $mysqli->store_result() vaut TRUE, et sa valeur est le contexte XML de sortie de la proc. stock.
        
        if ($resultatSQL = $mysqli->store_result()) 
        {
          $xml = $resultatSQL->fetch_row(); 
          if(!empty($xml))
          {
            
            $string = '<?xml version="1.0"?>'.$xml[0];
            //$config = new Zend_Config($configXML, 'staging');
            $xmlInfo = simplexml_load_string($string);
            
          }
          $flagOK = 0;
          foreach ($xmlInfo->param as $param) 
          {
            $paramName = (string)$param->paramName;
            $paramValue = (string)$param->paramValue;
            //zend_debug::dump($paramName, 'param name : ' );
            //zend_debug::dump($paramValue, 'param value : ');die();
            if($paramName=="app_code_retour")
            {
              if($paramValue != "001" && $flagOK == 0)
              {
                throw new Exception("Erreur de création du courrier");
              }
              $flagOK = 1;
            }
            elseif($paramName=="ctx_IdAffecte")
            {
              // Récupération du numéro de courrier
              $idDocument = (int)$paramValue;
              $res = true;
            }
          }
          $resultatSQL->free();
        }
      } 
      while($mysqli->next_result());
      
    }
    else 
    {
      //throw new Exception("Erreur d'appel à la fonction");
    }
    $mysqli->close();
    
    // insertion en Bdd du document fusionné
    /*$db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
    $sql = "INSERT INTO tr_document SET fkClient = ".$session->ClientId.",
                      Stock_doc_nom  = ".$db->quote($_POST['nomdocfusion'].'.pdf').",
                      xFormatFichier = 'pdf',
                      DCreation =  ".$db->quote($datefusion);
    if(0 !== $dossierid){
      $sql .= ",fkDossier = ".$dossierid;
    }
    $res = $db->prepare($sql)->execute();
    $newnamedoc = $db->lastInsertId();*/
  
    if($res)
    {
      // Fusion
      
      require_once '../application/classes/ConcatPdf.php';
      $pdf = new concat_pdf();
      $pdf->setFiles($tabfusion); 
      $pdf->concat();
      
      // Nom du document fusionné
      $nomfusion = $cheminpdf.$idDocument.'.pdf'; 
          
      $pdf->Output($nomfusion, 'F');
      // Contrôle de l'existence du fichier de fusion sur le serveur
      if(file_exists($nomfusion))
      {
        // Quelle est la taille du fichier?
        $data = filesize($nomfusion);
        $taille = 'NULL';
        if(false !== $data)
        {
          $taille = (int)round($data/1024);
        }
        
        // Création de la vignette   -density 600
        $chemin = $cheminpdf.'vignette'.DIRECTORY_SEPARATOR.$idDocument."_vignette.jpg";
        $commande = "/usr/bin/convert -resize 100% ".$nomfusion."[0] ".$chemin;
        exec($commande);
        // Insertion de l'image en BDD //TailleFichier = ".$ko.",
        clearstatcache();
        
        
        // Calcul du nombre de pages d'un PDF
        $nombre_page = $this->retourneNombrePagePdf ( $nomfusion);
        
        $sqlMAJ = "CALL PS_DcDocRecus_Upload_Val(
              @xml, 
              ".$session->UserId.", 
              ".$session->ClientId.", 
              ".$idDossier.", 
              ".$idDocument.", 
              'DcDocRecus' , 
              'FileSystemTAQ', 
              Null, 
              '".$idDocument.".pdf', 
              '".$nomfusion."', 
              '".$chemin."', 
              'pdf', 
              ".$taille.", 
              ".$nombre_page.")";

        $registry = Zend_Registry::getInstance();
        $dbConfig = $registry->get('dbConfig');
    
        $mysqli = new mysqli($dbConfig->db->params->host,
              $dbConfig->db->params->username,
              $dbConfig->db->params->password,
              $dbConfig->db->params->dbname)or die ('Error connecting to mysql: ' . mysqli_error($mysqli));

        // Passage en UTF8 des infos
        $requeteInit="SET NAMES UTF8;";
        $mysqli->multi_query($requeteInit);
    
        $res = $mysqli->multi_query($sqlMAJ);
  
        if( $res ) 
        {
          $results = 0;
          do 
          {
            // Explication : (par convention du projet TUTELLE, ie une P.S. renvoie 1 OUT qui est le xml)
            // La multi query effectuée est :
            // 1° un appel à la procédure stockée : ne renvoie rien
            // 2° un appel au select pour récupérer le OUT de la proc stock.
            //
            // donc le premier passage $mysqli->store_result() vaut FALSE
            // au deuxième passage $mysqli->store_result() vaut TRUE, et sa valeur est le contexte XML de sortie de la proc. stock.
            
            if ($resultatSQL = $mysqli->store_result()) 
            {
              $xml = $resultatSQL->fetch_row(); 
              if($xml[0]="<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>")
              {
                $res = true;
              }
              $resultatSQL->free();
            }
          } 
          while($mysqli->next_result());
          
        } 
        else 
        {
          throw new Exception("Erreur d'appel à la fonction");
        }
        $mysqli->close();
        
        /*$sql2 = "INSERT INTO tr_document SET
                      fkClient = ".$session->ClientId.",
                      Stock_doc_nom = '".$newnamedoc.".jpeg',
                      URL_acces_doc = '".$newnamedoc."',
                      DCreation = now(),
                      xFormatFichier  = 'jpeg'";
        if(!empty($ko)){
          $sql2 .= $ko;
        }
        if(0 !== $dossierid){
          $sql2 .= ",fkDossier = ".$dossierid;
        }
        //Zend_debug::dump($sql);die();
        $res2 = $db->prepare($sql2)->execute();*/
                  
                  

        // Update du nom de fichier en base
        /*$sql = "UPDATE tr_document SET URL_acces_doc = ".$newnamedoc." WHERE Id = ".$newnamedoc;
        $res = $db->prepare($sql)->execute();*/
        if ($res)
        {
          // Tableau de résultat
          $this->view->messageretour = '<b>Réussite</b> de la création du document : '.$post_nomdocfusion.'.pdf , fusionné à partir des documents suivants :';
          $this->view->tabretour = $tabnom;
          $session->navpagination = array();
          unset($session->navpagination);
          //exit;
        } 
        else 
        {
          $logger = Zend_Registry::get("logger");
          $logger->debug ( 'action:mapfusion | controller:Fusion : Echec sur la mise à jour du nom du document en Bdd SQL = '.$sql);
          // Tableau de résultat
          $this->view->messageretour = '<b>Echec</b> de la création du document : '.$post_nomdocfusion.'.pdf , tentative de fusion à partir des documents suivants :';
          $this->view->tabretour = $tabnom;
        }
      } 
      else 
      {
        $logger = Zend_Registry::get("logger");
        $logger->debug ( 'action:mapfusion | controller:Fusion : Le document de fusion n\'a pas été créé sur le serveur');
        // Tableau de résultat
        $this->view->messageretour = '<b>Echec</b> de la création du document : '.$post_nomdocfusion.'.pdf , tentative de fusion à partir des documents suivants :';
        $this->view->tabretour = $tabnom;
      }
    } 
    else 
    {
      $logger = Zend_Registry::get("logger");
      $logger->debug ( 'action:mapfusion | controller:Fusion : Echec sur l\'insertion du document en Bdd SQL = '.$sql);
      // Tableau de résultat
      $this->view->messageretour = '<b>Echec</b> de la création du document : '.$post_nomdocfusion.'.pdf , tentative de fusion à partir des documents suivants :';
      $this->view->tabretour = $tabnom;
    }
  }
  
  /*
   * contrôle qu'il y ai au moins 2 documents pour la fusion
   * 
   * @return boolean true si ok sinon false
   */
  private function nbfusionAction()
  {
    $session=Zend_Registry::get('session');
    //Zend_debug::dump($session->navpaginator);die;
    $nbfusion = 0;
    foreach ($session->navpaginator['select'] as $k => $v)
    {
      if(!empty($v))
      {
        $nbfusion++;
      }
    }
    if($nbfusion < 2)
    {
      return false;
    } 
    else 
    {
      return true;
    }
  }
  
  /*
   * Mise en session et tri des selections de doc pour la fusion
   */
  private function navpaginationAction($paginator){
    // Marqueur de doublon
    $session = Zend_Registry::get('session');
    $flag = false;
    $post_select = ContextsManager::getInstance()->getRequest()->getParam('select');
    $post_iddoc = ContextsManager::getInstance()->getRequest()->getParam('iddoc');
    $post_datedoc = ContextsManager::getInstance()->getRequest()->getParam('datedoc');
    $post_nomdoc = ContextsManager::getInstance()->getRequest()->getParam('nomdoc');
    if(!empty($paginator)){
      foreach($post_select as $k => $v){
        if(!empty($v)){
          foreach ($session->navpaginator['iddoc'] as $l => $w){
            if($post_iddoc[$k] == $w){
              $flag = true;
            }
          }
          if(false === $flag){
            $session->navpaginator['select'][] = $v;
            $session->navpaginator['iddoc'][] = $post_iddoc[$k];
            $session->navpaginator['datedoc'][] = $post_datedoc[$k];
            $session->navpaginator['nomdoc'][] = $post_nomdoc[$k];
          }
        }
      }
    }
  }
  
  private function getCheminPdf($id)
  {
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $requete = "SELECT URL_acces_doc FROM tr_document WHERE Id=".$id;
    $resultat = $db->fetchAll($requete);
    return $resultat[0]['URL_acces_doc'];
  }
  
  private function deleteDir($dirPath)
  {
    if (! is_dir($dirPath)) {
      throw new InvalidArgumentException('$dirPath must be a directory');
    }
    if (substr($dirPath, strlen($dirPath) - 1, 1) != '/') {
      $dirPath .= '/';
    }
    $files = glob($dirPath . '*', GLOB_MARK);
    foreach ($files as $file) {
      if (is_dir($file)) {
        self::deleteDir($file);
      } else {
        unlink($file);
      }
    }
    rmdir($dirPath);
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

  public function fusionrapportAction()
  {
    
    $session=Zend_Registry::get('session');
    $registry = Zend_Registry::getInstance();
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $logger= $registry->get('logger');
    $cheminpdf = root_doc_client.$session->ClientId.DIRECTORY_SEPARATOR;

    // Tableau de résultats de retour vers client
   
    //liste des documents rattachés à un rapport
    $requete = "SELECT dc.Stock_doc_id
          , dc.URL_acces_doc
          , IFNULL(dc.xStockage, 'FileSystemTAQ') AS storageType
          , dc.Id
          FROM tr_doc_attache a 
          LEFT JOIN tr_document dc
            ON (dc.fkClient = a.fkClient AND dc.Id = a.fkDocAttache)
          LEFT JOIN dcrapport_shortread rp
            ON (rp.fkClient = a.fkClient AND rp.Id = a.fkDocPrincipal)
          WHERE a.fkClient = ".$_SESSION["EGD"]["ClientId"]."  
          AND a.fkDocPrincipal=".$_SESSION["EGD"]["DocumentId"]." 
          AND a.xType != 'DcFusionne' 
          ORDER BY a.Ordre;";
    $docsAttach = $db->fetchAll($requete);
    
    

    $requete = "SELECT COUNT(a.fkDocAttache) AS nbr
          FROM tr_doc_attache a 
          LEFT JOIN tr_document dc
            ON (dc.fkClient = a.fkClient AND dc.Id = a.fkDocAttache)
          WHERE a.fkClient = ".$_SESSION["EGD"]["ClientId"]."  AND a.fkDocPrincipal=".$_SESSION["EGD"]["DocumentId"]." AND a.xType != 'DcFusionne' 
              ;";
    $nbrdocAttach = $db->fetchAll($requete);
    

    $requete = "SELECT Id AS docId
        , URL_acces_doc
              , Intitule 
              , Courrier_xModele
          FROM tr_document 
          WHERE fkClient = ".$_SESSION["EGD"]["ClientId"]." AND Id =".$_SESSION["EGD"]["DocumentId"];
    $chemindocRapport= $db->fetchAll($requete);
  
    $logger->debug("[APO/SES] : requete ".$requete);

    $requete = "SELECT dattach.xNature
          FROM tr_doc_attache dattach
          WHERE dattach.fkClient = ".$_SESSION["EGD"]["ClientId"]." AND dattach.xType = 'DcFusionne' AND dattach.fkDocPrincipal=".$_SESSION["EGD"]["DocumentId"];

    $docfusionxNature= $db->fetchAll($requete);
// echo $docfusionxNature[0]["xNature"];


    if($docfusionxNature[0]["xNature"]=="CourrierEmis"){
      $requete = "SELECT IFNULL(p.Valeur,0) AS pgBlch
            FROM tr_preference p
            WHERE p.fkClient IN (0,".$_SESSION["EGD"]["ClientId"].")
            AND p.fkEntite IN (0,".$_SESSION["EGD"]["EntiteId"].")
            AND p.fkUser IN (0,".$_SESSION["EGD"]["UserId"].")
            AND p.Name = 'FusionPdfAjoutIntercalaireCourrier'
            AND p.xType = 'PrPreference'
            ORDER BY p.fkUser DESC, p.fkEntite DESC, p.fkClient DESC
            LIMIT 1;";
      $pageblanche= $db->fetchAll($requete);
      
      // tester la préférence de page Annexe
      $requete = "SELECT IFNULL(p.Valeur,0) AS pgAnn
            FROM tr_preference p
            WHERE p.fkClient IN (0,".$_SESSION["EGD"]["ClientId"].")
            AND p.fkEntite IN (0,".$_SESSION["EGD"]["EntiteId"].")
            AND p.fkUser IN (0,".$_SESSION["EGD"]["UserId"].")
            AND p.Name = 'FusionPdfPgAnnCour'
            AND p.xType = 'PrPreference'
            ORDER BY p.fkUser DESC, p.fkEntite DESC, p.fkClient DESC
            LIMIT 1;";
      $pageannexe= $db->fetchAll($requete);
    }
    else{
      $requete = "SELECT IFNULL(p.Valeur,0) AS pgBlch
            FROM tr_preference p
            WHERE p.fkClient IN (0,".$_SESSION["EGD"]["ClientId"].")
            AND p.fkEntite IN (0,".$_SESSION["EGD"]["EntiteId"].")
            AND p.fkUser IN (0,".$_SESSION["EGD"]["UserId"].")
            AND p.Name = 'FusionPdfAjoutIntercalaire'
            AND p.xType = 'PrPreference'
            ORDER BY p.fkUser DESC, p.fkEntite DESC, p.fkClient DESC
            LIMIT 1;";
      $pageblanche= $db->fetchAll($requete);

      // tester la préférence de page Annexe
      $requete = "SELECT IFNULL(p.Valeur,0) AS pgAnn
            FROM tr_preference p
            WHERE p.fkClient IN (0,".$_SESSION["EGD"]["ClientId"].")
            AND p.fkEntite IN (0,".$_SESSION["EGD"]["EntiteId"].")
            AND p.fkUser IN (0,".$_SESSION["EGD"]["UserId"].")
            AND p.Name = 'FusionPdfPgAnnRap'
            AND p.xType = 'PrPreference'
            ORDER BY p.fkUser DESC, p.fkEntite DESC, p.fkClient DESC
            LIMIT 1;";
      $pageannexe= $db->fetchAll($requete);
    }

    // end page Annexes
    $i = 0;
    $aMesFichierAConcat = array();
    // $nombre_page = $this->retourneNombrePagePdf ( $chemindocRapport[0]["URL_acces_doc"]);
    // $nombre_page = exec("pdftk ".$chemindocRapport[0]["URL_acces_doc"]." dump_data | grep NumberOfPages | sed 's/[^0-9]*//'");
    // 20230809 - APOSES - Modification de pdftk par qpdf pour fusion et calcul des pages d'un PDF
    $nombre_page = exec("qpdf --show-npages ".$chemindocRapport[0]["URL_acces_doc"]);
    $aMesFichierAConcat = $chemindocRapport[0]["URL_acces_doc"];

    //-- Insertion de la page "Annexes" -> recalcul du nb pages -> Insertion page blanche selon préférence et nb pages doc
    if($nbrdocAttach[0]["nbr"] != 0) {
      if(intval($nombre_page)%2 == 1 && $pageblanche[0]["pgBlch"] == 1)
        $aMesFichierAConcat .= " /home/taq-portail/fichier_client/modeles/0/0_Page_Blanche.pdf";
      if($pageannexe[0]["pgAnn"] == 1){
        $aMesFichierAConcat .= " /home/taq-portail/fichier_client/modeles/0/0_Page_Annexe.pdf";
        if($pageblanche[0]["pgBlch"] == 1)
          $aMesFichierAConcat .= " /home/taq-portail/fichier_client/modeles/0/0_Page_Blanche.pdf";
      }
    }

    //-- Boucle sur les PJ ordonnées pour insertion et insertion page blanche selon préférence et nb pages doc
    if(file_exists($chemindocRapport[0]["URL_acces_doc"])){
      $rapportDir = '/home/exploitation/fusionpdf/tmpfolder/'.$_SESSION["EGD"]["UserId"].'_'.$chemindocRapport[0]['docId'];
      while($i < $nbrdocAttach[0]["nbr"]){
        if(strtolower($docsAttach[$i]['storageType']) === 'objectstorage'){
          $logger->crit("APO/SES : [FUSIONPDF] debut objectstorage");
          $objStorage = ObjectStorage::instance();
          $logger->debug('[DownloadController] reading file from objectStorage');
          $file = $objStorage->getFile($docsAttach[$i]['Stock_doc_id'], $_SESSION["EGD"]["ClientId"]);
          $logger->crit("APO/SES : [FUSIONPDF] : ".$rapportDir);
          if (!is_dir($rapportDir))
            mkdir($rapportDir, 0775);
          $cheminDocAttach = $rapportDir.'/'.$docsAttach[$i]['Stock_doc_id'];
          $logger->crit("APO/SES : [FUSIONPDF] : ".$cheminDocAttach);

          $f = fopen($cheminDocAttach, 'x');
          fwrite($f, $file);
          fclose($f);
        } else {
          $logger->debug('[DownloadController] reading file from fileSystem');
          $cheminDocAttach = $docsAttach[$i]["URL_acces_doc"];
        }
        if(file_exists($cheminDocAttach)){
          // $nombre_page = exec("pdftk ".$cheminDocAttach." dump_data | grep NumberOfPages | sed 's/[^0-9]*//'");
          
          // if (is_null($nombre_page) OR $nombre_page == ''){
            // if ($session->UserId == 1780 || $session->UserId == 5307)
              // $logger->crit("Nombre_page is_null : ".$cheminDocAttach);
            // $nombre_page = exec("qpdf --show-npages ".$cheminDocAttach);         
          // }
          
          // 20230809 - APOSES - Modification de pdftk par qpdf pour fusion et calcul des pages d'un PDF
          $nombre_page = exec("qpdf --show-npages ".$cheminDocAttach); 
          
          $aMesFichierAConcat.= ' '.$cheminDocAttach;
          if ($session->UserId == 1780 || $session->UserId == 5307)
            $logger->crit("Nombre_page : ".$nombre_page." | cheminDocAttach : ".$cheminDocAttach);
          if ($nombre_page%2 == 1 && $pageblanche[0]["pgBlch"] == 1 && $i < ($nbrdocAttach[0]["nbr"] - 1))
            $aMesFichierAConcat .= " /home/taq-portail/fichier_client/modeles/0/0_Page_Blanche.pdf";
        }
        else{
          $Erreur= 1;
          $listeDocErreur.= $docsAttach[$i]['Id'].',';
        }
        $i++;
      }
      if($Erreur == 1){
        $xmlfin = base64_encode(urlencode('TRANS:/act_DcCourrierEmis_ValidationPDF?SESSION_ProcessName=prc_CourrierEmis_ChoixPJ#et#POST_Code_Erreur='.$Erreur.'#et#POST_id2update='.$listeDocErreur));
        $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
      }
    }
    else{
      $Erreur=2;
      $xmlfin = base64_encode(urlencode('TRANS:/act_DcCourrierEmis_ValidationPDF?SESSION_ProcessName=prc_CourrierEmis_ChoixPJ#et#POST_Code_Erreur='.$Erreur.'#et#POST_id2update='.$chemindocRapport[0]['docId']));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
    }
    //require_once "../application/classes/ConcatPdf.php";
    // $pdf = new concat_pdf();
    // $pdf->setFiles($aMesFichierAConcat);
    // $pdf->concat();
    
    // Nom du document fusionné
    $nomfusion = $cheminpdf.$_SESSION["EGD"]["ClientId"].'_'.$_SESSION["EGD"]["DocumentId"].'_'.$chemindocRapport[0]["Courrier_xModele"].'_avecPJ.pdf';
    
    // fusion des documents en 1 seul
    // $cmd = 'pdftk '.$aMesFichierAConcat.' cat output '.$nomfusion;
    // 20230809 - APOSES - Modification de pdftk par qpdf pour fusion et calcul des pages d'un PDF
    $cmd = "qpdf --empty --pages ".$aMesFichierAConcat." -- ".$nomfusion;
    
    $logger->debug("Fusion des fichiers pdf : ".$cmd);
    if ($session->UserId == 1780 || $session->UserId == 5307)
      $logger->crit("Fusion des fichiers pdf : ".$cmd);
    
    exec($cmd);

    if (is_dir($rapportDir))
      $this->deleteDir($rapportDir);

    $data = filesize($nomfusion);
    $taille = 'NULL';
    if(false !== $data)
    {
      $taille = (int)round($data/1024.2);
    }
    $chemin = $cheminpdf.'vignette'.DIRECTORY_SEPARATOR.$_SESSION["EGD"]["DocumentId"]."_vignette.jpg";
    
    // $nombre_page = $this->retourneNombrePagePdf($nomfusion);
    // 20230809 - APOSES - Modification de pdftk par qpdf pour fusion et calcul des pages d'un PDF
    $nombre_page = exec("qpdf --show-npages ".$nomfusion);

    $db->query("CALL PS_DcDocFusionne_Update_Val(@xml, 
                          ".$_SESSION["EGD"]["UserId"].", 
                          ".$_SESSION["EGD"]["ClientId"].", 
                          ".$_SESSION["EGD"]["DossierId"].", 
                          ".$_SESSION["EGD"]["DocumentId"].", 
                          '".str_replace("'","\'",$chemindocRapport[0]["Intitule"])."', 
                          '".$nomfusion."' , 
                          ".$taille.", 
                          ".$nombre_page.")");

    switch ($docfusionxNature[0]["xNature"]) {
    case 'CRG':
      $xmlfin = base64_encode(urlencode('TRANS:/act_DcRpCRGA_List/act_DcRpChapitre_CompleteRead'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
      break;
    case 'IP':
      $xmlfin = base64_encode(urlencode('TRANS:/act_DcRpIP_List/act_DcRpChapitreDate_CompleteRead'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
      break;
    case 'DIPM':
      $xmlfin = base64_encode(urlencode('TRANS:/act_DcRpDIPM_List/act_DcRpChapitreDate_CompleteRead'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
      break;
    case 'CRD':
      $xmlfin = base64_encode(urlencode('TRANS:/act_DcRpDIPM_List/act_DcRpChapitre_CompleteRead'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
      break;
    case 'CourrierEmis':
      $xmlfin = base64_encode(urlencode('TRANS:/act_DcCourrierEmis_List/act_DcCourrierEmis_CompleteRead'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
      break;
    default :
      $logger->debug("xNature inconnue");
      $xmlfin = base64_encode(urlencode('TRANS:DossierMP/act_Peprotegee_Synthese'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
      break;
    }
  }

  public function fusionetarchiveAction()
  {
    $session=Zend_Registry::get('session');
    $registry = Zend_Registry::getInstance();
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $logger= $registry->get('logger');
    $cheminpdf = root_doc_client.$session->ClientId.DIRECTORY_SEPARATOR;
    
    //Id du document créer
    $requete = "SELECT  Id
               ,Intitule 
               ,xNature
          FROM tr_document 
          WHERE fkClient = ".$_SESSION["EGD"]["ClientId"]." AND Id = ".$_SESSION["EGD"]["DocumentId"] ;
    $DocCreer = $db->fetchAll($requete);
    
    // Liste des document fusionner ou archiver
    $requete = "SELECT dc.URL_acces_doc 
              ,REPLACE(dc.Doc_nom,'/','_') AS nom
          FROM tr_doc_attache a 
          LEFT JOIN tr_document dc
            ON(dc.fkClient = a.fkClient AND dc.Id = a.fkDocAttache)
          WHERE a.fkClient = ".$_SESSION["EGD"]["ClientId"]." AND a.fkDocPrincipal= ".$DocCreer[0]["Id"];
    $docs= $db->fetchAll($requete);    
    
    $requete = "SELECT Count(dc.Id) AS nbr
          FROM tr_doc_attache a 
          LEFT JOIN tr_document dc
            ON(dc.fkClient = a.fkClient AND dc.Id = a.fkDocAttache)
          WHERE a.fkClient = ".$_SESSION["EGD"]["ClientId"]." AND a.xType != 'DcFusionne' AND a.fkDocPrincipal=".$DocCreer[0]["Id"] ;
    $nbrdocAttach = $db->fetchAll($requete);
  
    if($DocCreer[0]["xNature"] == 'DcDocFusion'){
      $i = 0;
      while($i< $nbrdocAttach[0]["nbr"]+1)
      {
        try {
          if(file_exists($docs[$i]["URL_acces_doc"])){
            $aMesFichierAConcat.=  $docs[$i]["URL_acces_doc"].' ';
          }
        }catch (Exception $e) {
          $logger->crit("Echec de la création du document, Chemin URL d\'un des documents rattachés est invalide");
        }
      $i++;
      } 
      // Nom du document fusionné
      $nomfusion = $cheminpdf.$_SESSION["EGD"]["ClientId"].'_'.$DocCreer[0]["Id"].'.pdf';
      // fusion des documents en 1 seul
      
      
      // $cmd = 'pdftk '.$aMesFichierAConcat.'cat output '.$nomfusion;
      // 20230809 - APOSES - Modification de pdftk par qpdf pour fusion et calcul des pages d'un PDF
      $cmd = "qpdf --empty --pages ".$aMesFichierAConcat." -- ".$nomfusion;
      
      $logger->debug("Fusion des fichiers pdf : ".$cmd);
      exec($cmd);
      $data = filesize($nomfusion);
      
      $taille = 'NULL';
      if($data !== false)
      {
        $taille = (int)round(($data/1024));
      }

      $chemin = $cheminpdf.'vignette'.DIRECTORY_SEPARATOR.$_SESSION["EGD"]["DocumentId"]."_vignette.jpg";
    
      // $nombre_page = $this->retourneNombrePagePdf ( $nomfusion);
      // 20230809 - APOSES - Modification de pdftk par qpdf pour fusion et calcul des pages d'un PDF
      $nombre_page = exec("qpdf --show-npages ".$nomfusion);
  

      $Update = "UPDATE tr_document SET 	Doc_nom = '".$DocCreer[0]["Intitule"].".pdf',
                  URL_acces_doc = '".$nomfusion."',
                  TailleFichier = ".$taille.",
                  NbPages = ".$nombre_page.",
                  DMaj = NOW()
                  WHERE fkClient = ".$_SESSION["EGD"]["ClientId"]." AND Id = ".$DocCreer[0]["Id"]."; ";
      $db->query($Update);

      $xmlfin = base64_encode(urlencode('TRANS:MonBureau/act_CliBoiteOutils/act_Asstr_DcDocFusion_Filtre/act_Asstr_DcDocFusion'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
    }

    elseif($DocCreer[0]["xNature"] == 'DcDocZip'){
      // Création du fichier zip
      $j = 0;
      //var_dump($docs);die;
      $zip = new ZipArchive();

      $nomzip = $cheminpdf.$_SESSION["EGD"]["ClientId"].'_'.$DocCreer[0]["Id"].'.zip';

      if($zip->open($nomzip, ZipArchive::CREATE) === true){
        
        while($j < $nbrdocAttach[0]["nbr"]+1)
        {
          try {
            if(file_exists($docs[$j]["URL_acces_doc"])){
              $zip->addFile($docs[$j]["URL_acces_doc"],$docs[$j]["nom"]);
            }
          }catch (Exception $e) {
            $logger->crit("Echec de la création de l\'archive, Chemin URL d\'un des documents rattachés est invalide");
          }
        $j++;
        } 
        $zip->close();

        $Update = "UPDATE tr_document SET 	Doc_nom = '".$DocCreer[0]["Intitule"].".zip',
                    URL_acces_doc = '".$nomzip."',
                    DMaj = NOW()
                    WHERE fkClient = ".$_SESSION["EGD"]["ClientId"]." AND Id = ".$DocCreer[0]["Id"]."; ";
        $db->query($Update);

        $xmlfin = base64_encode(urlencode('TRANS:MonBureau/act_CliBoiteOutils/act_Asstr_DcDocFusion_Filtre/act_Asstr_DcDocFusion'));
        $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
      }
      else{
        throw new Exception("Impossible d\'ouvrir l\'archive");
      }
    }
  }
}
?>
