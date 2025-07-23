<?php

require_once 'Zend/Controller/Action.php';

class BillController extends Zend_Controller_Action
{

    public function preDispatch()
    {
        error_reporting(E_ALL);
        ini_set('display_errors', 1);
        $this->logger = Zend_Registry::get("logger");
        parent::preDispatch();
        Budgea::config("budgeaBillSection");
        Budgea::createProximaUserIfNotExists("bill");
    }

    public function redirectAction()
    {
        $config = new Zend_Config_Ini('config.ini', 'budgeaBillSection');
        $this->_helper->layout->setLayout('popup_v2');
        $this->_helper->viewRenderer('redirect');
        $this->view->client_api_url = $config->budgea->client_api_url;
        $this->view->token = Budgea::instance()->getPassword();
    }

    public function createAction()
    {
        $this->_helper->layout->setLayout('popup_v2');
        $this->_helper->viewRenderer('webview');

        $params = [
            'code' => Budgea::instance()->getToken(),
            'redirect_uri' => adresseEgd . 'bill/redirect',
            'connector_capabilities' => "document"
        ];
        $this->view->webviewUrl = $this->getWebviewUrl('manage', $params, ['client_secret', 'client_id']);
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
            $this->toggleSubscriptionSync();
    }


    private function toggleSubscriptionSync()
    {
        $params = ContextsManager::getInstance()->getRequest()->getParams();
        $session = Zend_Registry::get('session');
        $db = Zend_Db_Table_Abstract::getDefaultAdapter();

        // 1. Récupération de l'id budgea à partir de l'id proxima
        $sql = "SELECT * FROM banque.subscription WHERE fkAgent = :fkAgent AND fkClient = :fkClient";
        $data = [
            "fkAgent" => $params['id2update'],
            "fkClient" => $session->ClientId
        ];
        $subscription_budgea = $db->query($sql, $data)->fetch();


        $res = [];
        // 2. Changement du statut chez budgea
        try {
            $res = Budgea::instance()->toggleSubscriptionStatus($subscription_budgea['id'], $params['Status']);
            $this->logger->info("RES(" . $subscription_budgea['id'] . ", " . $params['Status'] . ") = " . print_r($res, true));
        } catch (Exception $e) {
            $this->logger->crit("[BanqueController::synchroAction] Budgea error : " . $e->getMessage());
        }

        // 3. Changement de statut dans proxima

        try {
            $status = array_key_exists("id", $res) ? 1 : 0; // dans le cas d'une désactivation, le retour ne contient pas d'id
            $data = [
                "in_UserId" => 89,
                "in_fkClient" => $session->ClientId,
                "in_fkDossier" => $session->DossierId,
                "agentStatus" => $status,
                "Id" => $params['id2update']
            ];


            $sql = "CALL PS_EfAgCpteBanque_Synchro_Val(@xml, " . implode(",", array_values($data)) . ")";
            $db->query($sql);
            $res = $db->fetchRow("SELECT @xml");
            $data = simplexml_load_string($res['@xml']);

            if ($data->param->paramValue != "001")
                throw new Exception("Impossible de modifier l'état de l'agent");
        } catch (Exception $e) {
            $this->logger->crit("[BanqueController::synchroAction] Proxima error  : " . $e->getMessage());
        }
        $this->closePopUp(true);
    }


    private function getWebviewUrl($action, $data, $additionalData = [], $state = [])
    {
        $config = new Zend_Config_Ini('config.ini', 'budgeaBillSection');
        foreach ($additionalData as $key) {
            $data[$key] = $config->budgea->{$key};
        }
        if (count($state) > 0) {
            $stateString = base64_encode(json_encode($state));
            $data['state'] = $stateString;
        }
        $url = $config->budgea->api_url . '/auth/webview/fr/' . $action . '?' . http_build_query($data);
        $this->logger->crit("[BanqueController::getWebviewUrl] Webview URL : " . $url);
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
