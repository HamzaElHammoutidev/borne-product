<?php

require_once 'Zend/Controller/Action.php';

class BanqueController extends Zend_Controller_Action
{

    public function preDispatch()
    {
        error_reporting(E_ALL);
        ini_set('display_errors', 1);
        $this->logger = Zend_Registry::get("logger");
        parent::preDispatch();
        Budgea::config("budgeaSection");
        Budgea::createProximaUserIfNotExists("bank");
    }

    public function redirectAction()
    {
        $this->_helper->layout->setLayout('popup_v2');
        $this->_helper->viewRenderer('redirect');
    }

    public function createAction()
    {
        $this->_helper->layout->setLayout('popup_v2');
        $this->_helper->viewRenderer('webview');

        $params = [
            'code' => Budgea::instance()->getToken(),
            'redirect_uri' => adresseEgd . 'banque/redirect',
            'connector_capabilities' => "bank"
        ];
        $this->view->webviewUrl = $this->getWebviewUrl('manage', $params, ['client_secret', 'client_id']);
    }

    public function userupdateAction()
    {
        $session = Zend_Registry::get('session');
        $db = Zend_Db_Table_Abstract::getDefaultAdapter();
        $params = ContextsManager::getInstance()->getRequest()->getParams();

        $this->_helper->layout->setLayout('popup_v2');
        $this->_helper->viewRenderer('webview');

        // 1. get connector
        $sql = "SELECT * FROM banque.connection WHERE fkClient = :fkClient AND fkDossier = :fkDossier and fkConnexion = :fkConnexion";
        $data = [
            "fkClient" => $session->ClientId,
            "fkDossier" => $session->DossierId,
            "fkConnexion" => $params['id2update']
        ];
        $connection = $db->query($sql, $data)->fetch();
        if (!$connection)
            die('Connecteur introuvable');

        // 2. redirect to webview
        $data = [
            'code' => Budgea::instance()->getToken(),
            'redirect_uri' => adresseEgd . 'banque/redirect',
            'connection_id' => $connection['id'],
        ];
        $this->view->webviewUrl = $this->getWebviewUrl('reconnect', $data, ['client_secret', 'client_id']);
    }

    public function synchroAction()
    {
        $params = ContextsManager::getInstance()->getRequest()->getParams();

        $this->_helper->layout->setLayout('popup_v2');
        $this->view->isPopup = true;
        $this->view->budgeaToken = Budgea::instance()->getToken();
        $this->view->synchroAction = $params['Status'] == 0 ? 'activer' : 'désactiver';

        if ($this->getRequest()->getPost('annuler'))
            $this->closePopUp();

        if ($this->getRequest()->getPost('valider'))
            $this->toggleAccountSync();
    }

    private function toggleAccountSync()
    {
        $params = ContextsManager::getInstance()->getRequest()->getParams();
        $session = Zend_Registry::get('session');
        $db = Zend_Db_Table_Abstract::getDefaultAdapter();

        // 1. Récupération de l'id budgea à partir de l'id proxima
        $sql = "SELECT * FROM banque.account WHERE fkAgent = :fkAgent AND fkClient = :fkClient";
        $data = [
            "fkAgent" => $params['id2update'],
            "fkClient" => $session->ClientId
        ];
        $compte_budgea = $db->query($sql, $data)->fetch();

        // 2. Changement du statut chez budgea
        try {
            $res = Budgea::instance()->toggleAccountStatus($compte_budgea['id'], $params['Status']);
            $this->logger->info("RES(" . $compte_budgea['id'] . ", " . $params['Status'] . ") = " . print_r($res, true));
        } catch (Exception $e) {
            $this->logger->crit("[BanqueController::synchroAction] Budgea error : " . $e->getMessage());
        }

        sleep(1); // petite pause le temps de recevoir et traiter le webhook de budgea
        $this->closePopUp(true);
    }


    private function getWebviewUrl($action, $data, $additionalData = [], $state = [])
    {
        $config = new Zend_Config_Ini('config.ini', 'budgeaSection');
        foreach ($additionalData as $key) {
            $data[$key] = $config->budgea->{$key};
        }
        if (count($state) > 0) {
            $stateString = base64_encode(json_encode($state));
            $data['state'] = $stateString;
        }
        $url = $config->budgea->api_url . '/auth/webview/fr/' . $action . '?' . http_build_query($data);
        $this->logger->debug("[BanqueController::getWebviewUrl] Webview URL : " . $url);
		//$this->logger->crit("[BanqueController::getWebviewUrl] Webview URL : " . $url);
        return $url;
    }

    private function closePopUp($refreshParent = false)
    {
        echo "<script language='javascript'>";
        if ($refreshParent)
            echo "window.opener.location.reload();";
        echo "window.close();";
        echo "</script>";
        exit();
    }
}
