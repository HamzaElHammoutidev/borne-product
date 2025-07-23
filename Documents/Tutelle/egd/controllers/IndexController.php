<?php
require_once 'Zend/Controller/Action.php';
require_once "../application/classes/listeFonction.php";
class IndexController extends Zend_Controller_Action {


  public function indexAction()
  {
    $session=Zend_Registry::get('session');

    // On enlève les variable de session contenant les liens vers les menus
    unset($session->actionEnCours);
    unset($session->nouvellesActions);
    unset($session->dossiers);
    unset($session->archives);
    unset($session->titremenu);

    $db = Zend_Db_Table_Abstract::getDefaultAdapter();

  

    if(isset($session->uploadSPECIFIQUE))
    {
      $nombreSpecifique = count($session->uploadSPECIFIQUE);

      
      
      for($compteSpecifique=0; $compteSpecifique<$nombreSpecifique; $compteSpecifique++)
      {
        $nomUpload = $session->uploadSPECIFIQUE[$compteSpecifique]['nom'];
        $type = $session->uploadSPECIFIQUE[$compteSpecifique]['type'];

        


        if(isset($_FILES[$nomUpload]))
        { 
          $adresseCourante = $_SERVER['DOCUMENT_ROOT'];
          if($_SERVER['HTTP_HOST'] == "localhost")
          {
            $adresseDeduite = dirname($adresseCourante);
            $adresseDeduite .= "/tmp/";
          }
          else
          {
            $adresseDeduite = dirname(dirname($adresseCourante));
            $adresseDeduite .= "/kleedev/tmp/".$session->ClientId."/";
          }
          $dossier = $adresseDeduite;
          
          if(is_array($_FILES[$nomUpload]['name']))
            $nombreUpload = count($_FILES[$nomUpload]['name']);
          else 
          {
            $nombreUpload =1;
            $tableau = array();
            $tableau['name'][0] = $_FILES[$nomUpload]['name'];
            $tableau['type'][0] = $_FILES[$nomUpload]['type'];
            $tableau['tmp_name'][0] = $_FILES[$nomUpload]['tmp_name'];
            $tableau['error'][0] = $_FILES[$nomUpload]['error'];
            $tableau['size'][0] = $_FILES[$nomUpload]['size'];
            $_FILES[$nomUpload]= $tableau;
          }
            
          for($i=0; $i<$nombreUpload;$i++)
          {
            $fichier = basename($_FILES[$nomUpload]['name'][$i]);
            if($fichier != "")
            {
              $taille_maxi = 100000;
              $taille = filesize($_FILES[$nomUpload]['tmp_name'][$i]);
              $nomUniqueStockage = genererSequence($fichier);
              //$extensions = array('.png', '.gif', '.jpg', '.jpeg');
              $extension = strrchr($_FILES[$nomUpload]['name'][$i], '.'); 
              $nomUniqueStockage .= "_".$session->ClientId;
    
              //Début des vérifications de sécurité...
              /*if(!in_array($extension, $extensions)) //Si l'extension n'est pas dans le tableau
              {
                $erreur = 'Vous devez uploader un fichier de type png, gif, jpg, jpeg, txt ou doc...';
              }*/
              if($taille>$taille_maxi)
                $erreur = 'Le fichier est trop gros...';
              if(!isset($erreur)) //S'il n'y a pas d'erreur, on upload
              {
                //On formate le nom du fichier ici et on le stockera dans la BDD
                $fichier = strtr($fichier, 
                'ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÒÓÔÕÖÙÚÛÜÝàáâãäåçèéêëìíîïðòóôõöùúûüýÿ', 
                'AAAAAACEEEEIIIIOOOOOUUUUYaaaaaaceeeeiiiioooooouuuuyy');
                $fichier = preg_replace('/([^.a-z0-9]+)/i', '-', $fichier);
                     
                if(move_uploaded_file($_FILES[$nomUpload]['tmp_name'][$i], $dossier . $nomUniqueStockage)) //Si la fonction renvoie TRUE, c'est que ça a fonctionné...
                {
                  /* Insertion dans la BDD de ces valeurs pour les retrouver par la suite */
                    $date = date("Y-m-j");
                  $dateTime = $date." ".date("H:i:s");
                  
                  $nomExtension = str_replace(".","",$extension);
                  
                  $sqlSet = "SET NAMES UTF8;";
                  
                    $requete = "INSERT INTO `tr_document` (`fkClient` ,`fkDossier` , `xType`,`Stock_doc_id` ,`Doc_nom` ,`URL_acces_doc`, `xStatut` ,`xFormatFichier` ,`DCreation` ,`fkUserCreation`)"
                               . "VALUES ('".$session->ClientId."', '".$session->DossierId."' , '$type', '$nomUniqueStockage' ,'$fichier','".$dossier.$nomUniqueStockage."', 'téléchargé', '".$nomExtension."' , '$dateTime' , '".$session->UserId."');";
                    $db->prepare($sqlSet)->execute();
                    $result = $db->prepare($requete)->execute();
                  if($result==true && $db->lastInsertId()!= 0  )
                    echo 'Upload effectué avec succès !';
                }
                else //Sinon (la fonction renvoie FALSE).
                  echo 'Echec de l\'upload !';
              }
              else
                echo $erreur;	
            }
          }
        }
      }
      unset($session->uploadSPECIFIQUE);
    }
    
    if(isset($paramSession) && $paramSession != NULL)
    {
      $session->UserId = $paramSession;
      
      // Initialisation du compte client et utilisateur ECommerce:
      require_once "../application/classes/Monetaire.php";
      $objmonetaire = new Monetaire($session->UserId);
      // Récupération du numéro de client dans la BDD ecommerce
      $session->ClientId = $objmonetaire->getClientId();
      $session->Profil = 'PAR'; //$objmonetaire->getTypeOffre();
      $session->Statut = $objmonetaire->getStatut();
      
      $config = $db->getConfig();
      $tableEcommerce = $config["dbnameecommerce"];
      $tableJoomla = $config["dbusersjoomla"];

      $requete_retour = "SELECT retourGeneral FROM `$tableJoomla`.jos_users WHERE id=".$session->UserId;
      
      $result = $db->fetchAll($requete_retour);
      if($result==true && !empty($result[0]["retourGeneral"]))
        $session->RETOUR_GENERAL = $result[0]["retourGeneral"];
      else
        $session->RETOUR_GENERAL = "specifique_accueil/index/";
      $session->ECRAN_RETOUR = "";
      $session->CompteBancaireId = 0;
      $xml = base64_encode(urlencode("TRANS:ACCUEIL/act_pageAccueil"));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null,array("xml"=>$xml));
    }
    elseif(empty($session->UserId))
    {
      $this->view->liensUtiles = array();
      $this->view->ariane = array();
      $this->view->lien_protege = "#";
    }
    else 
    {
      //SES : 20230321 - Bug requête sql avec variables session vides
      /*if(!isset($session->EntiteId))
        $session->EntiteId='null';
      if(!isset($session->DossierId))
        $session->DossierId='null';
      if(!isset($session->PersonneProtegeeId))
        $session->PersonneProtegeeId='null'; 
      if(!isset($session->ObligationId))
        $session->ObligationId = 'NULL';
      if(!isset($session->BienId))
        $session->BienId = 'NULL';
      if(!isset($session->DocumentId))
        $session->DocumentId = 'NULL';
      if(!isset($session->PersonneId))
        $session->PersonneId = 'NULL';
      if(!isset($session->CompteBancaireId))
        $session->CompteBancaireId = 'NULL';*/
      
      //SES : 20230321 - Bug requête sql avec variables session vides
      if(!isset($session->EntiteId) || trim($session->EntiteId) == '')
        $session->EntiteId='null';
      if(!isset($session->DossierId) || trim($session->DossierId) == '')
        $session->DossierId='null';
      if(!isset($session->PersonneProtegeeId) || trim($session->PersonneProtegeeId) == '')
        $session->PersonneProtegeeId='null'; 
      if(!isset($session->ObligationId) || trim($session->ObligationId) == '')
        $session->ObligationId = 'NULL';
      if(!isset($session->BienId) || trim($session->BienId) == '')
        $session->BienId = 'NULL';
      if(!isset($session->DocumentId) || trim($session->DocumentId) == '')
        $session->DocumentId = 'NULL';
      if(!isset($session->PersonneId) || trim($session->PersonneId) == '')
        $session->PersonneId = 'NULL';
      if(!isset($session->CompteBancaireId) || trim($session->CompteBancaireId) == '')
        $session->CompteBancaireId = 'NULL';

      /************************************************************/
      $fc = Zend_Controller_Front::getInstance();
          $baseUrl =  $fc->getBaseUrl();
      $this->view->lien_protege = $baseUrl."/protege/index/";
      $encode = base64_encode("domiciliationForm");

      $decode = base64_decode("RktDTElFTlQ9MSZGS0RPU1NJRVI9MSZJRD0xMDAxJk1PREVMRT1UdXRlbGxlRWRpdGlvbkxldHRyZUdlbmVyaXF1ZQ");

      $xmlParam = ContextsManager::getInstance()->getRequest()->getParam('xml');
      
      $recherche = base64_decode($xmlParam);
      
      $this->view->title = "Accueil";
      
      if($xmlParam != "envoi_fichier")
      {
        $xmlParam64 = urldecode(base64_decode($xmlParam));
        
        /* Appel bouchon RPM */
        if(preg_match("/^TRANS/",strtoupper($xmlParam)) || preg_match("/^TRANS/",strtoupper(base64_decode($xmlParam)))
        || preg_match("/^DOWN/",strtoupper($xmlParam))  || preg_match("/^DOWN/",strtoupper(base64_decode($xmlParam)))
        || preg_match("/^UP/",strtoupper($xmlParam) )   || preg_match("/^UP/",strtoupper(base64_decode($xmlParam)))
        || preg_match("/^NONE/",strtoupper($xmlParam) )   || preg_match("/^NONE/",strtoupper(base64_decode($xmlParam)))
        )
        {

          //var_dump($xmlParam64);die;
          /*
          $updaterSessionInfosProtegee = false ; 
          if (ereg("^TRANS",strtoupper($xmlParam)) || ereg("^TRANS",strtoupper(base64_decode($xmlParam))))
          {
            $updaterSessionInfosProtegee = true ; 
          }*/
          
          
          if(preg_match("/^TRANS/",strtoupper(base64_decode($xmlParam))) ||  preg_match("/^DOWN/",strtoupper(base64_decode($xmlParam))) 
            || preg_match("/^UP/",strtoupper(base64_decode($xmlParam))) || preg_match("/^NONE/",strtoupper(base64_decode($xmlParam))))
            $xmlParam = $xmlParam64;
          $popupEdition = ContextsManager::getInstance()->getRequest()->getParam(base64_encode('popupEdition'));
          $logger=Zend_Registry::get('logger');
          $isAjax = ContextsManager::getInstance()->getRequest()->getParam('ajax');
          $logger->debug('[INDEX CONTROLLER]: xmlParam = ' . $xmlParam/* . ' isAjax = ' . $isAjax*/);
          
          $isPopup = false;
          $isPost = $this->getRequest()->isPost();
          if(isset($popupEdition) && strtolower(base64_decode($popupEdition)) == 'true')
          {
            $logger=Zend_Registry::get('logger');
            $logger->debug("[INDEX CONTROLLER]: Il s'agit d'une popup");
            $isPopup=true;
          }
                    $logger=Zend_Registry::get('logger');
          $retour = traductionContenu($xmlParam,$isPopup,$isPost,$isAjax);/** LPO appel fichier listeFonction traduction contenu
                                          **	retourne array action si XML existe		
                                          **/
          //$logger->debug('[INDEX CONTROLLER]: isAjax = ' . $isAjax);
          if(is_array($retour))
          {
            if(isset($retour['redirection']) && $retour['redirection']=='oui')
            {
              $controller = $retour['controller'];
              $action = $retour['action'];
              $logger->debug('[INDEX CONTROLLER] LPO ACTION = '.$action.' '.$controller.''.$tableauParam); /** LPO DEBUG */
              $tableauParam = $retour['param'];
                            $logger=Zend_Registry::get('logger');
              //$tableauParam = array_merge($tableauParam,array('xml'=>ContextsManager::getInstance()->getRequest()->getParam('xml')));
              $logger=Zend_Registry::get('logger');$logger->debug('[INDEX CONTROLLER]: forward');
              $this->_forward($action,$controller,null,$tableauParam);
              return;
              //$this->getHelper('redirector')->gotoSimpleAndExit($action,$controller,null,$tableauParam );
            }
            elseif(isset($retour['modeUP'])) 
            {
              $lastIndex = $retour['modeUP'];
              $logger=Zend_Registry::get('logger');
              $logger->debug('[INDEX CONTROLLER]: lastIndex '.$lastIndex);
              $this->getHelper('redirector')->gotoContextAndExit($lastIndex); /** last index = context précédent **/
            }
            elseif(isset($retour['modeNONE'])) {
              $logger=Zend_Registry::get('logger');
              $xmlParam = $retour['xmlName'];
              $this->view->actionEnCours = $retour['actionEnCours'];
              $logger->debug('[INDEX CONTROLLER]: LPO modeNone xmlName = '. $xmlParam . ' action en cours = ' . $retour['actionEnCours']);
              ContextsManager::getInstance()->getRequest()->setParams(array('xml'=>base64_encode($xmlParam))); /** Bypass condition $isAjax ligne 261 **/
              $this->_forward('display', 'xmlform');
              return;
              //$this->getHelper('redirector')->gotoContextAndExit($lastIndex);
            }
            else
            {
              $xmlParam = $retour['xmlName'];
              $this->view->actionEnCours = $retour['actionEnCours'];
              $logger->debug('[INDEX CONTROLLER]: action en cours = ' . $this->view->actionEnCours . ' xmlParam = ' . $xmlParam);
            }
          
          }
          
          ContextsManager::getInstance()->getRequest()->setParams(array('xml'=>base64_encode($xmlParam)));
          if($isAjax)
            ContextsManager::getInstance()->getRequest()->setParams(array('xml'=>base64_encode($xmlParam),'ajax'=>true));
          $this->_forward('display', 'xmlform');
          return;
        }
        elseif(preg_match("/^act_/",$xmlParam)||preg_match("/^act_/",base64_decode($xmlParam)))
        {
          
          if(preg_match("/^act_/",base64_decode($xmlParam)))
            $xmlParam = base64_decode($xmlParam);
          $parametres = explode("/",$xmlParam);
          if($parametres)
          {
            $nombre = count($parametres);
            for($i=1; $i<$nombre;$i=$i+2)
            {
              //$_POST[$parametres[$i]]=$parametres[($i+1)];
              ContextsManager::getInstance()->getRequest()->setParams(array($parametres[$i]=>$parametres[($i+1)]));
            }
            $xmlParam = $parametres[0];
            $xmlParamSauv = $xmlParam;
          }
          
          if(!ContextsManager::getInstance()->hasRestoredContext() && !$this->getRequest()->isPost())
          {
            $popupEdition = ContextsManager::getInstance()->getRequest()->getParam(base64_encode('popupEdition'));
            
            if(empty($popupEdition))
              $retour = traductionContenu($xmlParam);
            else
            {
              //$requete = "SELECT Fil_Intitule_Type,Fil_Intitule_Valeur,xForm,Fil_Chemin_Acces FROM ihm_action_form WHERE xAction=hab_ActionAutorisee(".$session->UserId.", ".$session->ClientId.", ".$session->EntiteId.", ".$session->DossierId.", '$xmlParam') AND xProfil='".$session->Profil."' ORDER BY (FIND_IN_SET(Options,'".$session->Options."')) DESC LIMIT 1";
              $requete = "CALL hab_FrmAffiche(".$session->UserId.", ".$session->ClientId.", ".$session->EntiteId.", ".$session->DossierId.", '$xmlParam', '".$session->Profil."', '".$session->Options."')";
              $resultat = $db->fetchAll($requete);
              $xmlParam = $resultat[0]['xForm'];
            }
              
          
            if(is_array($retour))
            {
              if(isset($retour['redirection']) && $retour['redirection']=='oui')
              {
                $controller = $retour['controller'];
                $action = $retour['action'];
                $tableauParam = $retour['param'];
                $this->getHelper('redirector')->gotoSimpleAndExit($action,$controller,null,$tableauParam );
              }
              elseif(isset($retour['modeUP']))
              {
                $lastIndex = $retour['modeUP'];
                $this->getHelper('redirector')->gotoContextAndExit($lastIndex);
                
              }
              else
              {
                $xmlParam = $retour['xmlName'];
                $this->view->actionEnCours = $retour['actionEnCours'];
              }
            }
          }
          else
          {
            
            //$requete = "SELECT Fil_Intitule_Type,Fil_Intitule_Valeur,xForm,Fil_Chemin_Acces FROM ihm_action_form WHERE xAction=hab_ActionAutorisee(".$session->UserId.", ".$session->ClientId.", ".$session->EntiteId.", ".$session->DossierId.", '$xmlParam') AND xProfil='".$session->Profil."' ORDER BY (FIND_IN_SET(Options,'".$session->Options."')) DESC LIMIT 1";
            $requete = "CALL hab_FrmAffiche(".$session->UserId.", ".$session->ClientId.", ".$session->EntiteId.", ".$session->DossierId.", '$xmlParam', '".$session->Profil."', '".$session->Options."')";
            $resultat = $db->fetchAll($requete);
            $xmlParam = $resultat[0]['xForm'];
            
          }
          //ContextsManager::getInstance()->getCurrentContext()->push($session->Fil_Intitule_Valeur);
          ContextsManager::getInstance()->getCurrentContext()->setTransition(NULL);
          $array = array();
          $array['xml']=base64_encode($xmlParam);
          
          if($xmlParam != "")
          {
            
            $toEncode = "";
            $nombre = count($parametres);
            for($i=1; $i<$nombre;$i=$i+2)
            {
              $array[base64_encode($parametres[$i])]=base64_encode($parametres[($i+1)]);
            }

            $xmlParam64 = base64_encode($xmlParam.$toEncode);

            $session->post_var = ContextsManager::getInstance()->getRequest()->getParams();
            $session->xmlPrecedentAct = $xmlParam;
            
            $session->ActionName = $xmlParamSauv;
            
            ContextsManager::getInstance()->getRequest()->setParams($array);

            /*
            $sql = "SELECT `fkClient`,`DossierId`,`DossierRef`,`PersonneId`,`Identite`,`Prenom`,`NomUsage`,`FichierPhoto`,`SituationPersonnelle`,
            CONCAT(ifnull(`Adresse`,''),'\nTél : ',ifnull(`TelFixe`,'')) AS `Adresse`,`ProjetDeVie`,`Mesure` FROM `synt_dossier` WHERE `PersonneId` = '1' LIMIT 1"; 
            //$logger->debug('SQL info: '.$sql);
            $db = Zend_Db_Table_Abstract::getDefaultAdapter();
            $result = $db->fetchAll($sql);
            //$session->infoPersonneProtegee = $result[0];
        
            */
          
            $this->_forward('display', 'xmlform');
            return;
            //$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,$array);
            //$this->_forward('display', 'xmlform', null, array('xml' => $xmlParam));
          }
          else
          {
            //$this->getHelper('redirector')->gotoSimpleAndExit('index', 'accueil');
            $xml = base64_encode(urlencode("TRANS:ACCUEIL/act_pageAccueil"));
            $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null,array("xml"=>$xml));
          }
          
        }
      
        //$requete = "SELECT Libelle FROM nav_mitem WHERE FormAAfficher = '$xmlParam64';";
        $requete = "SELECT '1' AS Libelle;";
        
        $resultat = $db->fetchAll($requete);
        $arraySupp = array();
        if(empty($resultat))
        {
          $libelle = $session->libellePrecedent;
          $xmlParamAriane = $session->xmlPrecedent;
          $arrayResultat = explode("/",$xmlParam64);
          $deuxiemeRecherche = $arrayResultat[0];
          $requete = "SELECT controller, rubrique, libelle FROM `specifique` WHERE nom_xml = '$deuxiemeRecherche';";
          $resultat = $db->fetchAll($requete);
          
          if(!empty($arrayResultat[1]))
          {
            if($resultat[0]["rubrique"]==$arrayResultat[1])
            {
              if(empty($resultat[0]["libelle"]))
              {
                $id = $arrayResultat[2];
                $requete = "SELECT concat(Prenom,' ',NomUsage) AS nom FROM pe_personne WHERE ID='$id'";
                $resultat = $db->fetchAll($requete);
                $nom = $resultat[0]['nom'];
              }
              else
              {
                $nom = $resultat[0]["libelle"];
              }
              $arraySupp = array(array('url' => '', 'libelle' => $nom));
            }
          }
          else 
          {
            if(isset($session->post_var))
            {
              foreach ($session->post_var as $key=>$val)
              {
                $requete = "SELECT concat(Prenom,' ',NomUsage) AS nom FROM pe_personne WHERE ID='$val'";
                $resultat = $db->fetchAll($requete);
                $nom = $resultat[0]['nom'];
              }
              $arraySupp = array(array('url' => '', 'libelle' => $nom));
            }
            /*elseif(!empty($resultat[0]["controller"]) && !empty($resultat[0]["rubrique"]))
            {
              //$adresseForward = "/".$resultat[0]["controller"]."/".$resultat[0]["rubrique"];
              //Zend_debug::dump($adresseForward);die();
              //$this->_redirect($adresseForward);
              $this->gereFilAriane($xmlParam64);
              $this->getHelper('redirector')->gotoSimpleAndExit($resultat[0]["rubrique"], $resultat[0]["controller"]);
            }*/
          }
        }
        else
        {
          $libelle = $resultat[0]['Libelle'];
          $session->libellePrecedent = $libelle;
          $session->xmlPrecedent = $xmlParam;
          $xmlParamAriane = $xmlParam;
        }
        
        $identite = "";
        if(!empty($session->PersonneProtegeeId))
        {
          //$session->PersonneProtegeeId=1001;
          $sql = "SELECT Denomination_PN FROM peprotegee_completeread WHERE fkClient = ".$session->ClientId ." AND fkDossier= ".$session->DossierId ." LIMIT 1";
          //$sql = "SELECT Identite FROM `synt_dossier` WHERE `PersonneId` = ".$session->PersonneProtegeeId ." LIMIT 1"; 
          $result = $db->fetchAll($sql);
          
          $identite = $result[0]["Identite"];
        }
        

        $this->view->ariane = $ariane;
        // -------------------------------------------------
        // Menu de gauche (à terme, à remplacer par les select SQL)
        // -------------------------------------------------
        
        $request_personne_id = ContextsManager::getInstance()->getRequest()->getParam('personne_id');
        if(isset($request_personne_id))
          $session->personne_id= $request_personne_id;
        else
          $session->personne_id= 1;
  
      }	
  
      $encode = base64_encode("parametre");
      $xmlParametre = ContextsManager::getInstance()->getRequest()->getParam($encode);
      if(isset($xmlParam) && $xmlParam!="envoi_fichier")
      {
        $xmlParam = str_replace("%3D%3D","==",$xmlParam);
        $xmlParam = base64_decode($xmlParam);		
        
        
        /*if($session->ecran_precedent==$xmlParam)
        {
          $requete_titre = "SELECT titre_menu, ecran_suivant, ecran_courant FROM nav_ecran WHERE ecran_courant='$xmlParam' OR ecran_suivant='$xmlParam'";
          $resultat = $db->fetchAll($requete_titre);
          $this->view->titremenu =  $resultat[0]['titre_menu'];
          
          $parametre_ecran = $xmlParam;
          //Zend_Debug::dump($resultat);die();
          if($resultat[0]['ecran_suivant'] == $xmlParam)
          {
            $parametre_ecran = $resultat[0]['ecran_courant'];
            
            //Encodage en base64 : 
            $xmlParam = base64_encode($parametre_ecran);
          }
          elseif($resultat[0]['ecran_courant'] == $xmlParam)
          {
            $parametre_ecran = $resultat[0]['ecran_suivant'];
            
            $xmlParam = $parametre_ecran;
          }
        }	*/
      }
      else if($xmlParam!="envoi_fichier")
      {
        $xml = base64_encode(urlencode("TRANS:ACCUEIL/act_pageAccueil"));
        $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null,array("xml"=>$xml));
      }
      //Cas des popup : adressage
      $position = strpos($xmlParam, '/');
      
      
      if($position != FALSE)
      {
        $donnees = explode("/", $xmlParam);
        // Le premier élément est le nom du fichier
        $xmlParam = $donnees[0];
        
        // Ensuite, ce sont des couples d'informations:
        for ($i=1; $i < (count($donnees)-1);$i++)
        {
          if ($donnees[$i+1])
          {
            //$_POST[$donnees[$i]]=$donnees[$i+1];
            ContextsManager::getInstance()->getRequest()->setParams(array($donnees[$i]=>$donnees[($i+1)]));
            
            $i++;
          }
        }
      }
      $post_redirect =ContextsManager::getInstance()->getRequest()->getParam('redirect');
      if(isset($post_redirect))
      {
        echo "<script type=\"text/javascript\"> ";
        echo "alert(\"Le fichier n'a pas ete trouve!\");";
        echo "</script>";
        //unset($_POST['redirect']);
        ContextsManager::getInstance()->getRequest()->setParam('redirect', null);
      }
      $pos = strpos($xmlParam, '?');
      if($pos != FALSE)
      {
        $donnees = explode("?", $xmlParam);
        $xmlParam = $donnees[0];
        $parametre = $donnees[1];
        
        $donnees_parametre = explode("&",$parametre);
        
        for($i=0;$i< count($donnees_parametre);$i++)
        {
          $listeValeur = explode("=",$donnees_parametre[$i]);
          $cle = $listeValeur[0];		
          //$_POST[$cle]=$listeValeur[1];
          ContextsManager::getInstance()->getRequest()->setParams(array($cle=>$listeValeur[1]));
        }
        
      }
      $this->view->xmlParam = $xmlParam;
      
      if (isset($xmlParam)) 
      {
        if($xmlParam=="envoi_fichier")
        {
          $filename =ContextsManager::getInstance()->getRequest()->getParam('filename');
          $request_adresse =ContextsManager::getInstance()->getRequest()->getParam('adresse');
          if (isset($filename))
          {
            // ne conserver que le nom du fichier : le nom que verra s'afficher l'utilisateur
            $courant = dirname(dirname(dirname(__FILE__)));
            $adresseFichier = $courant."\\public\\fichiers\\".$filename;
  
            // Téléchargement du fichier sur le poste client
            if(preg_match('/msie|(microsoft internet explorer)/i', $_SERVER['HTTP_USER_AGENT']))
            {
              header('Cache-Control: must-revalidate, post-check=0, pre-check=0');
              header('Pragma: public');
            }
            else
              header('Pragma: no-cache');
            // Envoi du fichier
            //header('Content-Transfer-Encoding: none');
            header('Content-Transfer-Encoding: binary');
            header('Content-Type: '.mime_content_type($adresseFichier));
            header('Content-Disposition: attachment; filename="'.$filename.'"');
            header('Content-length: '.filesize($adresseFichier));
            //header("Pragma: no-cache");
            //header("Cache-Control: must-revalidate, post-check=0, pre-check=0, public");
            header("Expires: 0");
            flush();
            readfile($adresseFichier);
            exit();
          } 
          elseif (isset($request_adresse))
          {
            $adresseFichier = base64_decode($request_adresse);
            $request_realName =ContextsManager::getInstance()->getRequest()->getParam('realName');
            if(isset($filename ))
            {
              $filename = $filename;
              $adresseFichier .= $filename;
            }
            elseif(isset($request_realName))
              $filename = base64_decode($request_realName);
            
            $post_exec =(int)ContextsManager::getInstance()->getRequest()->getParam('exec');
            if($post_exec==1)
            {
              // Execution d'un script de suppression de saut de ligne
              $commande = "/home/exploitation/bugzohodoubleline.sh ".$adresseFichier;
              exec($commande);
              clearstatcache();
            }
            
            // Téléchargement du fichier sur le poste client
            if(preg_match('/msie|(microsoft internet explorer)/i', $_SERVER['HTTP_USER_AGENT']))
            {
              header('Cache-Control: must-revalidate, post-check=0, pre-check=0');
              header('Pragma: public');
            }
            else
              header('Pragma: no-cache');
            // Envoi du fichier
            //header('Content-Transfer-Encoding: none');
            header('Content-Transfer-Encoding: binary');
            header('Content-Type: '.mime_content_type($adresseFichier));
            header('Content-Disposition: attachment; filename="'.$filename.'"');
            header('Content-length: '.filesize($adresseFichier));
            //header("Pragma: no-cache");
            //header("Cache-Control: must-revalidate, post-check=0, pre-check=0, public");
            header("Expires: 0");
            flush();
            readfile($adresseFichier);
            exit();
            
          }
        }
        else
        {
          // Le nom du formulaire est en "frm"
          // Si jamais on poste le formulaire ou si on est en mode edition, pas besoin de l'ajouter au fil d'ariane:
          $popupEdition = ContextsManager::getInstance()->getRequest()->getParam('popupEdition');
          $popupEdition64 = ContextsManager::getInstance()->getRequest()->getParam(base64_encode('popupEdition'));
          
          if(!$this->getRequest()->isPost() && empty($popupEdition) && empty($popupEdition64))
            recupereInfos($xmlParam);
          $this->_forward('display', 'xmlform', null, array('xml' => $xmlParam));
          }
      }

      // -------------------------------------------------
      // Liens utiles (à terme, à remplacer par les select SQL)
      // -------------------------------------------------
      $liensUtiles = array(
      //			array('url' => '#', 'libelle' => 'Lorem ipsumA'),
      //			array('url' => '#', 'libelle' => 'Dolor sit amet')
          );
      $this->view->liensUtiles = $liensUtiles;
  
      // -------------------------------------------------
      // Si formulaire dynamique : _forward vers xmlFormController, action display
      // -------------------------------------------------
      // Si un parametre xml est passé, on forward vers le controller xmlForm
      // But : indexcontroller continue d'alimenter ariane, gauche, et lus
      // et le ventre est rendue par xmlForm/display
      //$xmlParam = ContextsManager::getInstance()->getRequest()->getParam('xml');
      /*if (isset($xmlParam)) 
      {
        // Transférer la nouvelle action dans le contrôleur et le module courant :
        //$this->_redirect('xmlForm/display/xml/' . $xmlParam);
          $this->_forward('display', 'xmlform', null, array('xml' => $xmlParam));
      }*/
    }
  }
}

function genererSequence($nomFichier)
{
  $nomFichier = str_shuffle($nomFichier);
  $toto = array("a","b","c","d","e","f","g","h","i","j","k","l","m","n","o","p","q","r","s","t","u","v","w","x","y","z","A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z");	
  shuffle($toto);
  $sequence = $nomFichier.mt_rand(0,1000000).$toto[mt_rand(0,51)].$toto[mt_rand(0,51)].$toto[mt_rand(0,51)].mt_rand(0,1000000).$toto[mt_rand(0,51)].$toto[mt_rand(0,51)].$toto[mt_rand(0,51)].mt_rand(0,1000000);
  //$sequence64 = base64_encode($sequence);
  return $sequence;
}


function executeRequete($table)
{ $session = Zend_Registry::get('session');
  $db = Zend_Db_Table_Abstract::getDefaultAdapter();
  $logger = Zend_Registry::get('logger');
  // DKH 14/03/2024: Ajouter le frm dans les conditions de la requête ci-dessous
  $requete = "SELECT Libelle, InfoBulle, Url FROM $table WHERE fkClient IN (0,".$session->ClientId.") AND xAction='".$session->ActionName."' AND xProfil='".$session->Profil."' AND IF(OptionsConcernees='*',1,FIND_IN_SET(OptionsConcernees,'".$session->Options."')) GROUP BY fkClient, xAction, Libelle ORDER BY Poids ASC, Libelle ASC";
  if($table == 'liassistance')
  { $requete.=" LIMIT 3";
  }
  $logger->debug('Liens utiles et assistance : Execution de la requête : '.$requete);
  // Récupération de la liste des éléments (liens utiles ou assistance) :
  $resultat = $db->fetchAll($requete);
  foreach($resultat AS $infos)
  { $libelle = $infos['Libelle'];
    $infobulle = $infos['InfoBulle'];
    // Traitement des quotes :
    $infobulle = str_replace("'","’",$infobulle);
    
    $url = $infos['Url'];
    // Traitement du remplacement des mots clés dans l'url

  if(!empty(aide_lienUtile))
      $url = str_replace('$aide$',aide_lienUtile,$url);
  if(!empty(espace_gestion_lienUtile))
     $url = str_replace('$espace_gestion$',espace_gestion_lienUtile,$url);
  if(!empty(espace_editorial_lienUtile))
    $url = str_replace('$espace_editorial$',espace_editorial_lienUtile,$url);
  if(!empty(espace_solution_lienUtile))
      $url = str_replace('$espace_solution$',espace_solution_lienUtile,$url);
    if(!empty(espace_ecommerce_lienUtile))	   
      $url = str_replace('$espace_ecommerce$',espace_ecommerce_lienUtile,$url);
    // Fin traitement
    
    echo "<li><a href='$url' title='$infobulle' target='_blank'>$libelle</a></li>";
  }
}