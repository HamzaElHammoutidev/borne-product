<?php

require_once 'Zend/Controller/Action.php';

class KeychainController extends Zend_Controller_Action {

  /*
  ** Création du mot de passe maitre
  */
  public function indexAction() {
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $session = Zend_Registry::get('session');

    $this->_helper->layout->setLayout('popup');
    $this->view->isPopup = true;

    $keychain = new Keychain($session->ClientId, $session->ctxUserId);

    if ($keychain->isReady()) {
      $this->view->stats = $keychain->getStats();
      $this->_helper->viewRenderer('info');
    }
    if ($this->getRequest()->isPost()) {
      $data = $this->getRequest()->getPost();
      if (!array_key_exists('keychain_password', $data))
        return $this->view->error = "Formulaire incomplet";
      if (strlen($data['keychain_password']) < 8)
        return $this->view->error = "Le mot de passe doit contenir au minimum 8 caractères.";
      $keychain->createKeyPairIfNotExists($data['keychain_password']);


      // On marque à TopMajAuth = 1 les dossiers sur lesquels cet utilisateur a les droits pour que le compte principal puisse rafraîchir les mots de passe
      $data = [ "TopMajAuth" => 1 ];
      $where = [
        'fkClient = ?' => $session->ClientId,
        '? IN (fkusertuteur, fkuseradmin, fkusercompta, fkUserPatrim, fkUserJuridi)' => $session->ctxUserId,
      ];
      $db->update('egd.do_dossier', $data, $where);

      $this->_helper->viewRenderer('success');
      $this->view->message = "Porte clé sécurisé créé !";
    }
  }

  /*
  ** Modification du mot de passe maitre
  */
  public function configAction() {
    $this->_helper->layout->setLayout('popup');
    $this->view->isPopup = true;
    $session = Zend_Registry::get('session');
    $keychain = new Keychain($session->ClientId, $session->ctxUserId);
    if (!$keychain->isReady()) {
      $action = base64_encode(urlencode('TRANS:/act_AuthPeUserPwd_Create'));
			return $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array('xml'=>$action));
    }
    if ($this->getRequest()->isPost()) {
      $data = $this->getRequest()->getPost();
      if (!array_key_exists('keychain_password', $data) || !array_key_exists('keychain_new_password', $data))
        return $this->view->error = "Formulaire incomplet";
      if (strlen($data['keychain_new_password']) < 8)
          return $this->view->error = "Le mot de passe doit contenir au minimum 8 caractères.";
      if (!$keychain->updateKeyPassword($data['keychain_password'], $data['keychain_new_password']))
        return $this->view->error = "Erreur dans la modification du mot de passe maître";

      $this->_helper->viewRenderer('success');
      $this->view->message = "Mot de passe maître modifié !";
    }
  }


  /*
  ** Création de mot de passe chiffré
  */
  public function saveAction() {
    $logger = Zend_Registry::get("logger");
    $session = Zend_Registry::get('session');
    $this->_helper->layout->setLayout('popup');
    $this->view->isPopup = true;
    $this->view->fkObligation = ContextsManager::getInstance()->getRequest()->getParam("ObligationId");
    $this->view->fkConnexion = ContextsManager::getInstance()->getRequest()->getParam("ConnexionId");

    if ($this->getRequest()->isPost()) {
      $data = $this->getRequest()->getPost();
      $data['keychain_fkDossier'] = $session->DossierId;
      $meta = [ "Crea_User" => $session->UserId ];
      if ($this->create_credentials($data, false, $meta)) {
        $this->view->error = "Impossible de chiffrer les données";
      }
      else {
        $this->_helper->viewRenderer('success');
        $this->view->message = "Données chiffrées enregistrées !";
      }
    }
  }

  /*
  ** Lecture de mot de passe chiffré
  */
  public function readAction() {

    $logger = Zend_Registry::get("logger");
    $this->_helper->layout->setLayout('popup');
    $this->view->isPopup = true;
    $this->view->credentialId = ContextsManager::getInstance()->getRequest()->getParam("id2read");
    // todo : vérifier que les credentials en question existent bien pour cet utilisateur, afficher une erreur le cas échéant.

    if ($this->getRequest()->isPost()) {
      $data = $this->getRequest()->getPost();

      $session = Zend_Registry::get('session');
      $keychain = new Keychain($session->ClientId, $session->UserId);
      $decryptedData = $keychain->read($data['keychain_id'], $data['keychain_password']);
      if ($decryptedData !== null) {
        $logger->debug("[KEYCHAIN] [KeychainController::readAction] Password successfuly decrypted. Id :".$data['keychain_id']);
        $this->view->data = $decryptedData;
      }
      else {
        $logger->debug("[KEYCHAIN] [KeychainController::readAction] Password decryption error. Id :".$data['keychain_id']);
        $this->view->error = "Mot de passe incorrect.";
      }
    }
  }

  /*
  ** Modification de mot de passe chiffré
  */
  public function updateAction() {
    $logger = Zend_Registry::get("logger");
    $session = Zend_Registry::get('session');

    $this->_helper->layout->setLayout('popup');
    $this->view->isPopup = true;

    $credentialId = ContextsManager::getInstance()->getRequest()->getParam("id2update");
    $keychain = new Keychain($session->ClientId, $session->UserId);
    $credentials = $keychain->getCredentials($credentialId);

    if (!$credentials) {
      $this->view->error = "Identifiants de connexion inconnus";
      return;
    }

    $this->view->credentials = $credentials;

    if ($this->getRequest()->isPost()) {
      $data = $this->getRequest()->getPost();

      if (!$keychain->read($credentials['id'], $data['keychain_master_password'])) {
        $logger->debug("[KEYCHAIN] [KeychainController::updateAction] Password decryption error. Id :".$credentials['id']);
        $this->view->error = "<i>Super mot de passe</i> incorrect.";
        return;
      }

      $keychain->deleteCredentials($credentials['uniqid']);

      $new_credentials = [
        'keychain_login' =>  (!empty($data["keychain_login"]) ? $data["keychain_login"] : $credentials["login"]),
        'keychain_password' => (!empty($data["keychain_password"]) ? $data["keychain_password"] : $credentials["password"]),
        'keychain_comment' => $data["keychain_comment"],
        'keychain_fkDossier' => $credentials['fkDossier'],
        'keychain_fkObligation' => $credentials['fkObligation'],
        'keychain_fkConnexion' => $credentials['fkConnexion'],
      ];
      $meta = [
        "Crea_Date" => $credentials['Crea_Date'],
        "Crea_User" => $credentials['Crea_User'],
        "Maj_Date" => new Zend_Db_Expr('NOW()'),
        "Maj_User" => $session->UserId,
        "No_Encrypt" => empty($data["keychain_password"]) // ne pas réencoder le mot de passe s'il n'a pas été modifié
      ];
      $this->create_credentials($new_credentials, $credentials["uniqid"], $meta);

      $this->_helper->viewRenderer('success');
      $this->view->message = "Identifiants modifiés avec succès !";
    }
  }


  /*
  ** Recréation de tous les mots de passe d'un dossier
  */
  public function refreshAction() {
    $logger = Zend_Registry::get("logger");
    $session = Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();

    $this->_helper->layout->setLayout('popup');
    $this->view->isPopup = true;

    // Vérification des droits
    $query = $db->select()
                ->from('utilisateur', 'uti_type_user', 'ecommerce')
                ->where('ccl_id = ?', $session->ClientId)
                ->where('jos_users_id = ?', $session->UserId);
    $user = $db->fetchRow($query);
    if ($user['uti_type_user'] !== 'principal')
      return $this->view->error = "Seul l'utilisateur principal peut effectuer cette action";

    // On récupère la liste de tous les dossiers qui nécessitent une mise à jour (TopMajAuth = 1)
    $query = $db->select()
                ->from('do_dossier', 'Id', 'egd')
                ->where('fkClient = ?', $session->ClientId)
                ->where('TopMajAuth = ?', 1);
    $dossiers = $db->fetchAll($query);
    $this->view->count = count($dossiers);

    if ($this->getRequest()->isPost()) {
      $data = $this->getRequest()->getPost();
      $keychain = new Keychain($session->ClientId, $session->UserId);
      if (!$keychain->validPassword($data["keychain_password"]))
        return $this->view->error = "Mot de passe incorrect";

      $passCount = 0;

      // Pour chaque dossier :
      foreach($dossiers as $dossier) {
        // 1. Récupérer la liste de tous les mots de passe liés à ce dossier qui appartiennent au superuser.
        $allCredentials = $keychain->getAllCredentials($dossier['Id'], $data["keychain_password"]);
        $passCount += count($allCredentials);
        // 2. Pour chaque mot de passe :
        foreach($allCredentials as $credentials) {
          // 2.1 Supprimer toutes les entrées
          $keychain->deleteCredentials($credentials['uniqid']);
          $new_credentials = [
            'keychain_login' => $credentials['login'],
            'keychain_password' => $credentials['clear_password'],
            'keychain_comment' => $credentials['commentaires'],
            'keychain_fkDossier' => $credentials['fkDossier'],
            'keychain_fkObligation' => $credentials['fkObligation'],
            'keychain_fkConnexion' => $credentials['fkConnexion'],
          ];
          $meta = [
            "Crea_Date" => $credentials['Crea_Date'],
            "Crea_User" => $credentials['Crea_User'],
            "Maj_Date" => new Zend_Db_Expr('NOW()'),
            "Maj_User" => $session->UserId
          ];
          // 2.2 Recréer les entrées
          $this->create_credentials($new_credentials, $credentials["uniqid"], $meta);
        }
        // 3 on passe le flag TopMajAuth à 0 pour le dossier
        $set = ["TopMajAuth" => 0];
        $where = [
          "fkClient = ?" => $session->ClientId,
          "Id = ?" => $dossier['Id']
        ];
        $db->update('egd.do_dossier', $set, $where);
      }

      $this->_helper->viewRenderer('success');
      $this->view->message = "Tous les mots de passe ont été recréés avec succès.<br>Total : ".$passCount." mot".($passCount > 1 ? "s" : "")." de passe dans ".count($dossiers)." dossier".(count($dossiers) > 1 ? "s" : "").".";
    }
  }

  /*
  ** Suppression de mot de passe chiffré
  */
  public function deleteAction() {
    $logger = Zend_Registry::get("logger");
    $session = Zend_Registry::get('session');

    $this->_helper->layout->setLayout('popup');
    $this->view->isPopup = true;

    $credentialId = ContextsManager::getInstance()->getRequest()->getParam("id2delete");
    $keychain = new Keychain($session->ClientId, $session->UserId);
    $credentials = $keychain->getCredentials($credentialId);

    if (!$credentials) {
      $this->view->error = "Identifiants de connexion inconnus";
      return;
    }

    $this->view->credentials = $credentials;

    if ($this->getRequest()->isPost()) {
      $data = $this->getRequest()->getPost();
      if ($data['confirm'] === $credentials['uniqid']) {
        $keychain->deleteCredentials($credentials['uniqid']);
        $this->_helper->viewRenderer('success');
        $this->view->message = "Mot de passe supprimé avec succès !";
      }
    }
  }

  private function create_credentials($data, $uniqid = false, $meta = []) {
    $session = Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $logger = Zend_Registry::get("logger");

    $type = $data['keychain_fkConnexion'] ? 'CXBQ' : 'CXDOC';
    $fk = 'NULL';
    if ($type == 'CXBQ' && $data['keychain_fkConnexion']) {
	$fk = $data['keychain_fkConnexion'];
    }
    else if ($type == 'CXDOC' && $data['keychain_fkObligation']) {
	$fk = $data['keychain_fkObligation'];
    }

    // todo : utiliser le connecteur zend pour protéger la requête ?
    $requete = "SELECT AuthCredentials_UserAccessList(".intval($session->ClientId).",".intval($data['keychain_fkDossier']).", ".$fk.", '".$type."') AS access";
    $logger->debug("[KEYCHAIN] [KeychainController::create_credentials] Access list query : ".$requete);
    $access = $db->fetchRow($requete)["access"];

    $accessList = array_unique(explode(',', $access));

    $logger->debug("[KEYCHAIN] [KeychainController::create_credentials] Access list (".$type.") : ".$access);
    $logger->debug("[KEYCHAIN] [KeychainController::create_credentials] Creating keychain entry for the following users : ".implode(",", $accessList));

    $error = false;

    if ($uniqid === false)
      $uniqid = uniqid();
    foreach($accessList as $userId) {
      $logger->debug("[KEYCHAIN] [KeychainController::create_credentials] Creating keychain entry. FkClient = ".$session->ClientId.", FkUser = ".$userId);
      $keychain = new Keychain($session->ClientId, $userId);
      if (!$keychain->isReady()) {
        $logger->debug("[KEYCHAIN] [KeychainController::create_credentials] Master password not set for this user - SKIP");
        continue;
      }

      if ( !$keychain->save(
          $data['keychain_login'],
          $data['keychain_password'],
          $data['keychain_comment'],
          $data['keychain_fkDossier'],
          $data['keychain_fkObligation'],
          $data['keychain_fkConnexion'],
          $uniqid,
          $meta
        )) {
        $error = true;
        break;
      }
    }

    return $error;
  }

}
