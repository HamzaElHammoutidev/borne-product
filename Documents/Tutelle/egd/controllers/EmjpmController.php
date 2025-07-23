<?php

require_once 'Zend/Controller/Action.php';
require_once 'Zend/Config/Ini.php';

class EmjpmController extends Zend_Controller_Action {

  public function dispatch($action)
  {
    $logger = Zend_Registry::get("logger");
    $logger->crit("[EMJPM] - dispatch - action = ".$action);
    
    if ($action === 'apimesuresAction') {
      $status = $this->_getParam('status');
      $this->apimesuresAction($status);
    } else {
      parent::dispatch($action);
    }
  }
  
  public function urlemjpmAction()
  {
    $configPath = realpath(dirname(__FILE__) . '/../config.ini');
    $config = new Zend_Config_Ini($configPath, 'emjpmApiSection');
    
    $logger = Zend_Registry::get("logger");
    $logger->crit("[EMJPM] - urlemjpm - DEBUT");
   
    $redirectUri      = $config->api->emjpm->redirectUri;
    $Url              = $config->api->emjpm->Url;
    $clientId         = $config->api->emjpm->clientId;
    $authorizationUrl = $config->api->emjpm->authorizationUrl;

    $session   = Zend_Registry::get('session');
    $uri       = "redirect_uri=".$redirectUri;
    $url       = $authorizationUrl."?client_id=".$clientId."&";
    $url_final = $url.$uri ;

    $this->_helper->redirector->goToUrl($url_final);
  }

  public function apiautoriseAction()
  {
    $session = Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
    $logger = Zend_Registry::get("logger");
    $logger->crit("[EMJPM] - apiautorise - DEBUT");
    
    $code = $this->_getParam('code');
    $fkclient = $session->ClientId;	
    $x_type = 'e-mjpm';


    // Vérifiez si l'entrée avec fkclient existe déjà
    $stmt = $db->prepare("SELECT id FROM api_tokens WHERE fkclient = ? and xType = 'e-mjpm'");
    $stmt->execute([$fkclient]);
    $exists = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($exists) { // Si elle existe, mettez à jour
      $stmt = $db->prepare("UPDATE api_tokens SET codeacces = ?, xType = ? WHERE fkclient = ? and xType = 'e-mjpm'");
      $result = $stmt->execute([$code, $x_type, $fkclient]);

      if ($result) {
        $logger->crit("[EMJPM] - apiautorise - Mise à jour réussie!");
        $this->update();
      } else {
        $logger->crit("[EMJPM] - apiautorise - Erreur lors de la mise à jour.");
      }
    } else { // Sinon, insérez une nouvelle entrée
      $stmt = $db->prepare("INSERT INTO api_tokens (fkclient, codeacces, xType) VALUES (?, ?, ?)");
      $result = $stmt->execute([$fkclient, $code, $x_type]);

      if ($result) {
        $logger->crit("[EMJPM] - apiautorise - Insertion réussie!");
        $this->createToken($code,$fkclient);

        $this->update();
      } else {
        $logger->crit("[EMJPM] - apiautorise - Erreur lors de l'insertion.");
      }
    }

    $xmlfin = base64_encode(urlencode('TRANS:/act_Autorisation_eMjpm'));
    $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
  }

  public function update()
  {
    $configPath = realpath(dirname(__FILE__) . '/../config.ini');
    $config = new Zend_Config_Ini($configPath, 'emjpmApiSection');
    
    $logger = Zend_Registry::get("logger");
    $logger->crit("[EMJPM] - update - DEBUT");
   
    $Url = $config->api->emjpm->Url;
    $status = $config->api->emjpm->status; // [en_cours | en_attente]

    $token = '';
    $refreshToken = '';
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $fkclient=$session->ClientId;
    $fkdossier =0;
    $userid =$session->UserId;

    $sql = 'SELECT * from api_tokens WHERE xType ="e-mjpm" and fkclient='.$fkclient;
    
    $tokens = $db->query($sql)->fetchAll();
    
    if( count($tokens) ==1 ){
      
      foreach ($tokens as $tok) {
        $token = $tok['access_token'];
        $refreshToken = $tok['refresh_token'];
        $codeClient  =$tok['codeacces'];
      }

      $url = $Url.'?status=' . $status;

      $headers = array('Authorization: Bearer ' . $token);

      $response = $this->makeRequest($url, $headers);
      $mesures = json_decode($response, true);

      if (isset($mesures['error']) && $mesures['error'] == 'invalid_token') {
        // Rafraîchir le token
        $token = $this->refreshToken($refreshToken,$fkclient);
        $headers = array('Authorization: Bearer ' . $token);
        
        $response = $this->makeRequest($url, $headers);
        $mesures = json_decode($response, true);
      }

      foreach ($mesures['mesures'] as $mesure) {
        try {
          $stmt = $db->prepare("CALL PS_EmjpmMesures_Create_Val(:userid,:formname,:actionname,:fkClient, :fkDossier, :xStatut, :fkIdExterne,
                              :code_postal, :ville, :annee_naissance, :date_nomination, :date_fin_mesure, :numero_dossier,
                              :numero_rg, :antenne_id, :latitude, :longitude, :pays, :lieu_vie, :type_etablissement,
                              :civilite, :cause_sortie, :date_premier_mesure, :date_protection_en_cours, :resultat_revision, :topImportee)");
          $stmt->bindValue(':userid', $userid, PDO::PARAM_INT);
          $stmt->bindValue(':formname', 'PS_EmjpmMesures_Create_Val' , PDO::PARAM_STR); 
          $stmt->bindValue(':actionname', 'PS_EmjpmMesures_Create_Val' , PDO::PARAM_STR); 
          $stmt->bindValue(':fkClient', $fkclient, PDO::PARAM_INT);
          $stmt->bindValue(':fkDossier', $fkdossier, PDO::PARAM_INT);
          $stmt->bindValue(':xStatut', 'en_attente', PDO::PARAM_STR); 
          $stmt->bindValue(':fkIdExterne', $mesure['id'], PDO::PARAM_INT);
          $stmt->bindValue(':code_postal', $mesure['code_postal'], PDO::PARAM_STR);
          $stmt->bindValue(':ville', $mesure['ville'], PDO::PARAM_STR);
          $stmt->bindValue(':annee_naissance', $mesure['annee_naissance'], PDO::PARAM_INT);
          $stmt->bindValue(':date_nomination', $mesure['date_nomination'], PDO::PARAM_STR);
          $stmt->bindValue(':date_fin_mesure', $mesure['date_fin_mesure'], PDO::PARAM_STR);
          $stmt->bindValue(':numero_dossier', $mesure['numero_dossier'], PDO::PARAM_STR);
          $stmt->bindValue(':numero_rg', $mesure['numero_rg'], PDO::PARAM_STR);
          $stmt->bindValue(':antenne_id', NULL, PDO::PARAM_NULL);
          $stmt->bindValue(':latitude', $mesure['latitude'], PDO::PARAM_STR);
          $stmt->bindValue(':longitude', $mesure['longitude'], PDO::PARAM_STR);
          $stmt->bindValue(':pays', $mesure['pays'], PDO::PARAM_STR);
          $stmt->bindValue(':lieu_vie', $mesure['lieu_vie'], PDO::PARAM_STR);
          $stmt->bindValue(':type_etablissement', $mesure['type_etablissement'], PDO::PARAM_STR);
          $stmt->bindValue(':civilite', $mesure['civilite'], PDO::PARAM_STR);
          $stmt->bindValue(':cause_sortie', $mesure['cause_sortie'], PDO::PARAM_STR);
          $stmt->bindValue(':date_premier_mesure', $mesure['date_premier_mesure'], PDO::PARAM_STR);
          $stmt->bindValue(':date_protection_en_cours', $mesure['date_protection_en_cours'], PDO::PARAM_STR);
          $stmt->bindValue(':resultat_revision', $mesure['resultat_revision'], PDO::PARAM_STR);
          $stmt->bindValue(':topImportee', true, PDO::PARAM_BOOL);

          $stmt->execute();

          $logger->crit("[EMJPM] - update - La procédure stockée a été exécutée avec succès pour la mesure " . $mesure['id']);
        } catch (Exception $e) {
          $logger->crit('[EMJPM] - update - Erreur lors de l\'exécution de la procédure stockée : ' . $e->getMessage());
        }
        
        if (isset($mesure['etats'])) {
          // 1. Supprimer tous les états pour le client spécifique
          try {
            $db->query("DELETE FROM emjpm_etats WHERE fkIdMesExterne =".$mesure['id']);
            $logger->crit("[EMJPM] - update - Les états précédents ont été supprimés avec succès.");
          } catch (Exception $e) {
            $logger->crit('[EMJPM] - update - Erreur lors de la suppression des états : ' . $e->getMessage());
          }
          
          foreach ($mesure['etats'] as $etat) {
            try {
              $stmt = $db->prepare("CALL PS_EmjpmEtats_Create_Val(:userid,:formname,:actionname,:p_fkClient, :p_fkDossier, :p_fkIdMesExterne, :p_date_changement_etat,
                                  :p_nature_mesure, :p_champ_mesure, :p_lieu_vie, :p_code_postal, :p_ville, :p_pays, :p_type_etablissement)");
              $stmt->bindValue(':userid', $userid, PDO::PARAM_INT);
              $stmt->bindValue(':formname', 'PS_EmjpmEtats_Create_Val' , PDO::PARAM_STR); 
              $stmt->bindValue(':actionname', 'PS_EmjpmEtats_Create_Val' , PDO::PARAM_STR); 
              $stmt->bindValue(':p_fkClient', $fkclient, PDO::PARAM_INT);
              $stmt->bindValue(':p_fkDossier', $fkdossier, PDO::PARAM_INT); // Ajustez si nécessaire
              $stmt->bindValue(':p_fkIdMesExterne', $mesure['id'], PDO::PARAM_INT);
              $stmt->bindValue(':p_date_changement_etat', $etat['date_changement_etat'], PDO::PARAM_STR);
              $stmt->bindValue(':p_nature_mesure', $etat['nature_mesure'], PDO::PARAM_STR);
              $stmt->bindValue(':p_champ_mesure', $etat['champ_mesure'], PDO::PARAM_STR);
              $stmt->bindValue(':p_lieu_vie', $etat['lieu_vie'], PDO::PARAM_STR);
              $stmt->bindValue(':p_code_postal', $etat['code_postal'], PDO::PARAM_STR);
              $stmt->bindValue(':p_ville', $etat['ville'], PDO::PARAM_STR);
              $stmt->bindValue(':p_pays', $etat['pays'], PDO::PARAM_STR);
              $stmt->bindValue(':p_type_etablissement', $etat['type_etablissement'], PDO::PARAM_STR);

              $stmt->execute();

              $logger->crit("[EMJPM] - update - La procédure stockée PS_EmjpmEtats_Create_Val a été exécutée avec succès pour l'état.");
            } catch (Exception $e) {
              $logger->crit('[EMJPM] - update - Erreur lors de l\'exécution de la procédure stockée PS_EmjpmEtats_Create_Val : ' . $e->getMessage());
            }
          }
        }
        
        if (isset($mesure['ressources'])){
          // Étape 1 : Supprimer les ressources existantes pour ce fkClient et cette mesure
          try {
            $db->query("DELETE FROM emjpm_ressources WHERE fkIdMesExterne =". $mesure['id']);
            $logger->crit("[EMJPM] - update - Les ressources existantes ont été supprimées avec succès.");
          } catch (Exception $e) {
            $logger->crit('[EMJPM] - update - Erreur lors de la suppression des ressources existantes : ' . $e->getMessage());
          }
          
          // Étape 2 : Insérer les nouvelles ressources
          foreach ($mesure['ressources'] as $ressource) {
            $prestations_sociales = $ressource['prestations_sociales'];
            
            if (is_array($prestations_sociales)) {
              $prestations_sociales = implode(', ', $prestations_sociales);
            }
            
            try {
              $stmt = $db->prepare("CALL PS_EmjpmRessources_Create_Val(:userid,:formname,:actionname,:fkClient, :fkDossier, :fkIdMesExterne, :annee, :niveau_ressource, :prestations_sociales)");
              $stmt->bindValue(':userid', $userid, PDO::PARAM_INT);
              $stmt->bindValue(':formname', 'PS_EmjpmRessources_Create_Val' , PDO::PARAM_STR); 
              $stmt->bindValue(':actionname', 'PS_EmjpmRessources_Create_Val' , PDO::PARAM_STR); 
              $stmt->bindValue(':fkClient', $fkclient, PDO::PARAM_INT);
              $stmt->bindValue(':fkDossier', $fkdossier, PDO::PARAM_INT);
              $stmt->bindValue(':fkIdMesExterne', $mesure['id'], PDO::PARAM_INT);
              $stmt->bindValue(':annee', $ressource['annee'], PDO::PARAM_STR);
              $stmt->bindValue(':niveau_ressource', $ressource['niveau_ressource'], PDO::PARAM_STR);
              $stmt->bindValue(':prestations_sociales', $prestations_sociales, PDO::PARAM_STR);

              $stmt->execute();
              $logger->crit("[EMJPM] - update - La ressource a été insérée avec succès.");
            } catch (Exception $e) {
              $logger->crit('[EMJPM] - update - Erreur lors de l\'insertion de la ressource : ' . $e->getMessage());
            }
          }
        }
        $logger->crit("[EMJPM] - update - ------------------------------------------------------------------------");
      }
          
    }else{
      $logger->crit('[EMJPM] - update - faut generer le token');
        $token = $this->createToken($codeClient,$fkclient);
    }
  }

  public function rafraichirAction()
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
    $logger = Zend_Registry::get("logger");
    $logger->crit("[EMJPM] - rafraichir - DEBUT");
    
    $token = '';
    $refreshToken = '';    
    $fkclient=$session->ClientId;
    $fkdossier =0;
    $userid =$session->UserId;  
    
    $configPath = realpath(dirname(__FILE__) . '/../config.ini');
    $config = new Zend_Config_Ini($configPath, 'emjpmApiSection');
   
    $Url = $config->api->emjpm->Url;
    $status = $config->api->emjpm->status; // [en_cours | en_attente]
    
    $sql = 'SELECT * from api_tokens WHERE xType ="e-mjpm" and fkclient='.$fkclient;
    
    $tokens = $db->query($sql)->fetchAll();
    
    if( count($tokens) ==1 ){
      foreach ($tokens as $tok) {
        $token = $tok['access_token'];
        $refreshToken = $tok['refresh_token'];
        $codeClient  =$tok['codeacces'];
      }
      
      $url = $Url.'?status=' . $status;
      $headers = array('Authorization: Bearer ' . $token);

      $response = $this->makeRequest($url, $headers);
      $mesures = json_decode($response, true);

      if (isset($mesures['error']) && $mesures['error'] == 'invalid_token') {
        // Rafraîchir le token
        $token = $this->refreshToken($refreshToken,$fkclient);
        $headers = array('Authorization: Bearer ' . $token);
        
        $response = $this->makeRequest($url, $headers);
        $mesures = json_decode($response, true);
      }
      
      // ETAPE 1 - suppression des données
      // 1.1 mesures
      try {
        $db->query("DELETE FROM emjpm_mesures WHERE fkClient = ".$fkclient);
        $logger->crit("[EMJPM] - rafraichir - Les mesures existantes ont été supprimées avec succès.");
      } catch (Exception $e) {
        $logger->crit('[EMJPM] - rafraichir - Erreur lors de la suppression des mesures : ' . $e->getMessage());
      }
      
      // 1.2 états
      try {
        $db->query("DELETE FROM emjpm_etats WHERE fkClient = ".$fkclient);
        $logger->crit("[EMJPM] - rafraichir - Les états précédents ont été supprimés avec succès.");
      } catch (Exception $e) {
        $logger->crit('[EMJPM] - rafraichir - Erreur lors de la suppression des états : ' . $e->getMessage());
      }
      
      // 1.3 ressources
      try {
        $db->query("DELETE FROM emjpm_ressources WHERE fkClient = ".$fkclient);
        $logger->crit("[EMJPM] - rafraichir - Les ressources existantes ont été supprimées avec succès.");
      } catch (Exception $e) {
        $logger->crit('[EMJPM] - rafraichir - Erreur lors de la suppression des ressources : ' . $e->getMessage());
      }
      
      // ETAPE 2 - insertion des nouvelles données
      // 2.1 mesures
      foreach ($mesures['mesures'] as $mesure) {
        try {
          $stmt = $db->prepare("CALL PS_EmjpmMesures_Create_Val(:userid,:formname,:actionname,:fkClient, :fkDossier, :xStatut, :fkIdExterne,
                              :code_postal, :ville, :annee_naissance, :date_nomination, :date_fin_mesure, :numero_dossier,
                              :numero_rg, :antenne_id, :latitude, :longitude, :pays, :lieu_vie, :type_etablissement,
                              :civilite, :cause_sortie, :date_premier_mesure, :date_protection_en_cours, :resultat_revision, :topImportee)");
          
          $stmt->bindValue(':userid', $userid, PDO::PARAM_INT);	
          $stmt->bindValue(':formname', 'PS_EmjpmMesures_Create_Val' , PDO::PARAM_STR); 
          $stmt->bindValue(':actionname', 'PS_EmjpmMesures_Create_Val' , PDO::PARAM_STR); 
          $stmt->bindValue(':fkClient', $fkclient, PDO::PARAM_INT);
          $stmt->bindValue(':fkDossier', $fkdossier, PDO::PARAM_INT);
          $stmt->bindValue(':xStatut', 'en_attente' , PDO::PARAM_STR); 
          $stmt->bindValue(':fkIdExterne', $mesure['id'], PDO::PARAM_INT);
          $stmt->bindValue(':code_postal', $mesure['code_postal'], PDO::PARAM_STR);
          $stmt->bindValue(':ville', $mesure['ville'], PDO::PARAM_STR);
          $stmt->bindValue(':annee_naissance', $mesure['annee_naissance'], PDO::PARAM_INT);
          $stmt->bindValue(':date_nomination', $mesure['date_nomination'], PDO::PARAM_STR);
          $stmt->bindValue(':date_fin_mesure', $mesure['date_fin_mesure'], PDO::PARAM_STR);
          $stmt->bindValue(':numero_dossier', $mesure['numero_dossier'], PDO::PARAM_STR);
          $stmt->bindValue(':numero_rg', $mesure['numero_rg'], PDO::PARAM_STR);
          $stmt->bindValue(':antenne_id', NULL, PDO::PARAM_NULL); // Ajustez cette valeur si nécessaire
          $stmt->bindValue(':latitude', $mesure['latitude'], PDO::PARAM_STR);
          $stmt->bindValue(':longitude', $mesure['longitude'], PDO::PARAM_STR);
          $stmt->bindValue(':pays', $mesure['pays'], PDO::PARAM_STR);
          $stmt->bindValue(':lieu_vie', $mesure['lieu_vie'], PDO::PARAM_STR);
          $stmt->bindValue(':type_etablissement', $mesure['type_etablissement'], PDO::PARAM_STR);
          $stmt->bindValue(':civilite', $mesure['civilite'], PDO::PARAM_STR);
          $stmt->bindValue(':cause_sortie', $mesure['cause_sortie'], PDO::PARAM_STR);
          $stmt->bindValue(':date_premier_mesure', $mesure['date_premier_mesure'], PDO::PARAM_STR);
          $stmt->bindValue(':date_protection_en_cours', $mesure['date_protection_en_cours'], PDO::PARAM_STR);
          $stmt->bindValue(':resultat_revision', $mesure['resultat_revision'], PDO::PARAM_STR);
          $stmt->bindValue(':topImportee', true, PDO::PARAM_BOOL);

          $stmt->execute();

          $logger->crit("[EMJPM] - rafraichir - La procédure stockée a été exécutée avec succès pour la mesure " . $mesure['id']);
        } catch (Exception $e) {
          $logger->crit('[EMJPM] - rafraichir - Erreur lors de l\'exécution de la procédure stockée : ' . $e->getMessage());
        }
        
        // 2.2 états
        if (isset($mesure['etats'])) {
          foreach ($mesure['etats'] as $etat) {
            try {
              $stmt = $db->prepare("CALL PS_EmjpmEtats_Create_Val(:userid,:formname,:actionname,:p_fkClient, :p_fkDossier, :p_fkIdMesExterne, :p_date_changement_etat,
                                  :p_nature_mesure, :p_champ_mesure, :p_lieu_vie, :p_code_postal, :p_ville, :p_pays, :p_type_etablissement)");
              $stmt->bindValue(':userid', $userid, PDO::PARAM_INT);
              $stmt->bindValue(':formname', 'PS_EmjpmEtats_Create_Val' , PDO::PARAM_STR); 
              $stmt->bindValue(':actionname', 'PS_EmjpmEtats_Create_Val' , PDO::PARAM_STR);
              $stmt->bindValue(':p_fkClient', $fkclient, PDO::PARAM_INT);
              $stmt->bindValue(':p_fkDossier', $fkdossier, PDO::PARAM_INT); // Ajustez si nécessaire
              $stmt->bindValue(':p_fkIdMesExterne', $mesure['id'], PDO::PARAM_INT);
              $stmt->bindValue(':p_date_changement_etat', $etat['date_changement_etat'], PDO::PARAM_STR);
              $stmt->bindValue(':p_nature_mesure', $etat['nature_mesure'], PDO::PARAM_STR);
              $stmt->bindValue(':p_champ_mesure', $etat['champ_mesure'], PDO::PARAM_STR);
              $stmt->bindValue(':p_lieu_vie', $etat['lieu_vie'], PDO::PARAM_STR);
              $stmt->bindValue(':p_code_postal', $etat['code_postal'], PDO::PARAM_STR);
              $stmt->bindValue(':p_ville', $etat['ville'], PDO::PARAM_STR);
              $stmt->bindValue(':p_pays', $etat['pays'], PDO::PARAM_STR);
              $stmt->bindValue(':p_type_etablissement', $etat['type_etablissement'], PDO::PARAM_STR);

              $stmt->execute();

              $logger->crit("[EMJPM] - rafraichir - La procédure stockée PS_EmjpmEtats_Create_Val a été exécutée avec succès pour l'état.");
            } catch (Exception $e) {
              $logger->crit('[EMJPM] - rafraichir - Erreur lors de l\'exécution de la procédure stockée PS_EmjpmEtats_Create_Val : ' . $e->getMessage());
            }
          }
        }
        
        // 2.3 ressources
        if (isset($mesure['ressources'])){
          foreach ($mesure['ressources'] as $ressource) {
            $prestations_sociales = $ressource['prestations_sociales'];
            if (is_array($prestations_sociales)) {
              $prestations_sociales = implode(', ', $prestations_sociales);
            }
            
            // Insérer la ressource ici
            try {
              $stmt = $db->prepare("CALL PS_EmjpmRessources_Create_Val(:userid,:formname,:actionname,:fkClient, :fkDossier, :fkIdMesExterne, :annee, :niveau_ressource, :prestations_sociales)");
              $stmt->bindValue(':userid', $userid, PDO::PARAM_INT);
              $stmt->bindValue(':formname', 'PS_EmjpmRessources_Create_Val' , PDO::PARAM_STR); 
              $stmt->bindValue(':actionname', 'PS_EmjpmRessources_Create_Val' , PDO::PARAM_STR);
              $stmt->bindValue(':fkClient', $fkclient, PDO::PARAM_INT);
              $stmt->bindValue(':fkDossier', $fkdossier, PDO::PARAM_INT);
              $stmt->bindValue(':fkIdMesExterne', $mesure['id'], PDO::PARAM_INT);
              $stmt->bindValue(':annee', $ressource['annee'], PDO::PARAM_STR);
              $stmt->bindValue(':niveau_ressource', $ressource['niveau_ressource'], PDO::PARAM_STR);
              $stmt->bindValue(':prestations_sociales', $prestations_sociales, PDO::PARAM_STR);

              $stmt->execute();
              $logger->crit("[EMJPM] - rafraichir - La ressource a été insérée avec succès.");
            } catch (Exception $e) {
              $logger->crit('[EMJPM] - rafraichir - Erreur lors de l\'insertion de la ressource : ' . $e->getMessage());
            }
          }
        }

        $logger->crit("[EMJPM] - rafraichir - ------------------------------------------------------------------------");
      }
    }else{
      $logger->crit('[EMJPM] - rafraichir - faut generer le token');
      $token = $this->createToken($codeClient,$fkclient);
    }
    $xmlfin = base64_encode(urlencode('TRANS:/act_ApieMPJM_Liste'));
    $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
  }

  public function apimesuresAction($status)
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
    $logger = Zend_Registry::get("logger");
    $logger->crit("[EMJPM] - apimesures - DEBUT");
    
    $configPath = realpath(dirname(__FILE__) . '/../config.ini');
    $config = new Zend_Config_Ini($configPath, 'emjpmApiSection');
    $Url = $config->api->emjpm->Url;
    $token = '';
    $refreshToken = '';
    $fkclient=$session->ClientId;
    
    $sql = 'SELECT * from api_tokens WHERE xType ="e-mjpm" and fkclient='.$fkclient;
    $tokens = $db->query($sql)->fetchAll();
    
    if( count($tokens) ==1 ){
      foreach ($tokens as $tok) {
        $token = $tok['access_token'];
        $refreshToken = $tok['refresh_token'];
        $codeClient  =$tok['codeacces'];
      }
      
      $url = $Url.'?status=' . $status;
      $headers = array('Authorization: Bearer ' . $token);

      $response = $this->makeRequest($url, $headers);
      $mesures = json_decode($response, true);

      if (isset($mesures['error']) && $mesures['error'] == 'invalid_token') {
        // Rafraîchir le token
        $token = $this->refreshToken($refreshToken,$fkclient);
        $headers = array('Authorization: Bearer ' . $token);
        
        $response = $this->makeRequest($url, $headers);
        $mesures = json_decode($response, true);
      }
      
      foreach ($mesures['mesures'] as $mesure) {
        $logger->crit("[EMJPM] - apimesures - ID de la mesure: " . $mesure['id']);
        $logger->crit("[EMJPM] - apimesures - Code postal: " . $mesure['code_postal']);
        $logger->crit("[EMJPM] - apimesures - Ville: " . $mesure['ville']);
        $logger->crit("[EMJPM] - apimesures - Année de naissance: " . $mesure['annee_naissance']);
        $logger->crit("[EMJPM] - apimesures - Date de nomination: " . $mesure['date_nomination']);
        $logger->crit("[EMJPM] - apimesures - Date fin de mesure: " . $mesure['date_fin_mesure']);
        $logger->crit("[EMJPM] - apimesures - Numéro de dossier: " . $mesure['numero_dossier']);
        $logger->crit("[EMJPM] - apimesures - Numéro RG: " . $mesure['numero_rg']);
        $logger->crit("[EMJPM] - apimesures - Latitude: " . $mesure['latitude']);
        $logger->crit("[EMJPM] - apimesures - Longitude: " . $mesure['longitude']);
        $logger->crit("[EMJPM] - apimesures - Pays: " . $mesure['pays']);
        $logger->crit("[EMJPM] - apimesures - Lieu de vie: " . $mesure['lieu_vie']);
        $logger->crit("[EMJPM] - apimesures - Type établissement: " . $mesure['type_etablissement']);
        $logger->crit("[EMJPM] - apimesures - Civilité: " . $mesure['civilite']);
        $logger->crit("[EMJPM] - apimesures - Cause sortie: " . $mesure['cause_sortie']);
        $logger->crit("[EMJPM] - apimesures - Date première mesure: " . $mesure['date_premier_mesure']);
        $logger->crit("[EMJPM] - apimesures - Date protection en cours: " . $mesure['date_protection_en_cours']);
        $logger->crit("[EMJPM] - apimesures - Résultat révision: " . $mesure['resultat_revision']);
        
        if (isset($mesure['etats']) && is_array($mesure['etats'])) {
          $logger->crit("[EMJPM] - apimesures - --- Détails des états ---");
          foreach ($mesure['etats'] as $etat) {
            $logger->crit("[EMJPM] - apimesures - Date changement d'état: " . $etat['date_changement_etat']);
            $logger->crit("[EMJPM] - apimesures - Nature mesure: " . $etat['nature_mesure']);
            $logger->crit("[EMJPM] - apimesures - Champ mesure: " . $etat['champ_mesure']);
            $logger->crit("[EMJPM] - apimesures - Lieu de vie: " . $etat['lieu_vie']);
            $logger->crit("[EMJPM] - apimesures - Code postal: " . $etat['code_postal']);
            $logger->crit("[EMJPM] - apimesures - Ville: " . $etat['ville']);
            $logger->crit("[EMJPM] - apimesures - Pays: " . $etat['pays']);
            $logger->crit("[EMJPM] - apimesures - Type établissement: " . $etat['type_etablissement']);
          }
        }

        if (isset($mesure['ressources']) && is_array($mesure['ressources'])) {
          $logger->crit("[EMJPM] - apimesures - --- Détails des ressources ---");
          foreach ($mesure['ressources'] as $ressource) {
            $logger->crit("[EMJPM] - apimesures - Année: " . $ressource['annee']);
            $logger->crit("[EMJPM] - apimesures - Niveau ressource: " . $ressource['niveau_ressource']);
            if (isset($ressource['prestations_sociales']) && is_array($ressource['prestations_sociales'])) {
              $logger->crit("[EMJPM] - apimesures - Prestations sociales: " . implode(', ', $ressource['prestations_sociales']));
            }
          }
        }
        $logger->crit("[EMJPM] - apimesures ------------------------------------------------------------------------");
      }
    }else{
      $logger->crit('[EMJPM] - apimesures - faut generer le token'); 
      //	traitement a faire ici  
      $token = $this->createToken($codeClient,$fkclient);
    }
    $logger->crit('[EMJPM] - apimesures - FIN');
  }

  private function makeRequest($url, $headers)
  {
    $logger = Zend_Registry::get("logger");
    $logger->crit("[EMJPM] - makeRequest - DEBUT");
    
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    $response = curl_exec($ch);

    if(curl_errno($ch)) {
      // En cas d'erreur lors de l'exécution de cURL, l'afficher
      $logger->crit('[EMJPM] Erreur cURL : ' . curl_error($ch));
    }

    curl_close($ch);
    return $response;
  }

  private function createToken($codeClient, $fkclient)
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
    $logger = Zend_Registry::get("logger");
    $logger->crit("[EMJPM] - createToken - DEBUT");

    $configPath = realpath(dirname(__FILE__) . '/../config.ini');
    $config = new Zend_Config_Ini($configPath, 'emjpmApiSection');
   
    $clientSecret = $config->api->emjpm->clientSecret;
    $clientId = $config->api->emjpm->clientId;
    $redirectUri = $config->api->emjpm->redirectUri;
    $refreshUrl = $config->api->emjpm->refreshUrl;

    $clientId = $clientId; 
    $clientSecret = $clientSecret;  
    $redirectUri = $redirectUri; 
    $grantType = 'authorization_code';
    $url = $refreshUrl;
    
    $postData = http_build_query(array(
      'client_id' => $clientId,
      'redirect_uri' => $redirectUri,
      'client_secret' => $clientSecret,
      'code' => $codeClient,
      'grant_type' => $grantType
    ));

    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
    curl_setopt($ch, CURLOPT_POST, 1);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $postData);
    curl_setopt($ch, CURLOPT_HTTPHEADER, array('Content-Type: application/x-www-form-urlencoded'));
    
    $response = curl_exec($ch);
    $data = json_decode($response, true);
    curl_close($ch);

    if (isset($data['access_token'])) {
      $requete = "UPDATE api_tokens SET access_token = ?, refresh_token = ?, date_maj = NOW() WHERE xType ='e-mjpm' and fkclient = ?";

      $nouveauAccessToken = $data['access_token'];
      $nouveauRefreshToken = $data['refresh_token'];
      $valeurFkclient = $fkclient;

      $stmt = $db->prepare($requete);
      $result = $stmt->execute([$nouveauAccessToken, $nouveauRefreshToken, $valeurFkclient]);

      if($result) {
        $logger->crit('[EMJPM] - createToken - Mise à jour effectuée avec succès !');
      } else {
        $logger->crit('[EMJPM] - createToken - Erreur lors de la mise à jour.');
      }
      
      return $data['access_token'];
    } else {
      // Gestion d'erreur
      $logger->crit('[EMJPM] - createToken - Erreur lors du création du token. Response = '.print_r($response, true));
      $logger->crit('[EMJPM] - createToken - URL = '.$url);
      $logger->crit('[EMJPM] - createToken - postData : client_id='.$clientId.'|redirect_uri='.$redirectUri.'|client_secret='.$clientSecret.'|code='.$codeClient.'|grant_type='.$grantType);}
  }

  private function refreshToken($refreshToken, $fkclient)
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
    $logger = Zend_Registry::get("logger");
    $logger->crit("[EMJPM] - refreshToken - DEBUT");
    
    $configPath = realpath(dirname(__FILE__) . '/../config.ini');
    $config = new Zend_Config_Ini($configPath, 'emjpmApiSection');
   
    $clientSecret = $config->api->emjpm->clientSecret;
    $clientId = $config->api->emjpm->clientId;
    $redirectUri = $config->api->emjpm->redirectUri;
    $refreshUrl = $config->api->emjpm->refreshUrl;
    
    $clientId     =     $clientId; 
    $clientSecret =     $clientSecret;
    $redirectUri  =     $redirectUri; 
    $grantType    =     'refresh_token';
    $refreshUrl = $refreshUrl;
    
    $postData = http_build_query(array(
      'client_id' => $clientId,
      'redirect_uri' => $redirectUri,
      'client_secret' => $clientSecret,
      'refresh_token' => $refreshToken,
      'grant_type' => $grantType
    ));

    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $refreshUrl);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
    curl_setopt($ch, CURLOPT_POST, 1);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $postData);
    curl_setopt($ch, CURLOPT_HTTPHEADER, array('Content-Type: application/x-www-form-urlencoded'));
    
    $response = curl_exec($ch);
    $data = json_decode($response, true);
    curl_close($ch);

     // print_r( $response);

    if (isset($data['access_token'])) {
      $requete = "UPDATE api_tokens SET access_token = ?, refresh_token = ?, date_maj = NOW() WHERE fkclient = ?";

      $nouveauAccessToken = $data['access_token'];
      $nouveauRefreshToken = $data['refresh_token'];
      $valeurFkclient = $fkclient;

      $stmt = $db->prepare($requete);
      $result = $stmt->execute([$nouveauAccessToken, $nouveauRefreshToken, $valeurFkclient]);

      if($result) {
        $logger->crit('[EMJPM] - refreshToken - Mise à jour effectuée avec succès !');
      } else {
        $logger->crit('[EMJPM] - refreshToken - Erreur lors de la mise à jour.');
      }
      return $data['access_token'];
    } else {
      // Gestion d'erreur
      $logger->crit('[EMJPM] - refreshToken - Erreur lors du rafraîchissement du token');
    }
  }  
}

?>
