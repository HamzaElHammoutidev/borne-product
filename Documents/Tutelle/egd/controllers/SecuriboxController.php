<?php

require_once 'Zend/Controller/Action.php';

class SecuriboxController extends Zend_Controller_Action
{



    public function createAction()
    {
        
        // $this->redirectAction();
        // die();
       
        
        //echo "string3";//die();
        //$this->logger->debug("[BanqueController::getWebviewUrl]  Start : ");
        //print_r(Securibox::WebView(10476));die();
        $session = Zend_Registry::get('session');
        $customerUserId = $session->ClientId;
        //Securibox::createUserIfnotexists($customerUserId, $user = array())

        $this->_helper->layout->setLayout('popup_v2');
        $this->_helper->viewRenderer('webview');
        //print_r(Securibox::WebView(10476));die();
        $this->view->webviewUrl = Securibox::WebView($session->DossierId);
        //die();
    }

    public function deleteAction()
    {
        $session = Zend_Registry::get('session');
        $db = Zend_Db_Table_Abstract::getDefaultAdapter();
        $logger = Zend_Registry::get("logger");

        $logger->crit("[SECBOX DELETE] BEGIN");
        
        $multiIds = explode("|", $session->MultiId);
        $facturierConnexionId = $multiIds[0];
        $customerAccountId = $multiIds[1];
        $logger->crit("[SECBOX DELETE] facturierConnexionId=".$facturierConnexionId);
        $logger->crit("[SECBOX DELETE] customerAccountId=".$customerAccountId);
        
        $res = Securibox::deleteCollecteur($customerAccountId);
        
        if ($res) {
          $sql = 'CALL PS_EfCxDocument_Delete_Val(@xml, '.$session->UserId.', '.$session->ClientId.', '.$session->DossierId.', 0, '.$facturierConnexionId.')';
          $logger->crit("[SECBOX DELETE] sql=".$sql);
          $db->query($sql);
          $res = $db->fetchRow("SELECT @xml");
          $data = simplexml_load_string($res['@xml']);
          
          if ($data->param->paramValue !== "001")
            $logger->crit("[SECBOX DELETE] Suppression KO PS - customerAccountId=".$customerAccountId);
        } else
          $logger->crit("[SECBOX DELETE] Suppression KO Api - customerAccountId=".$customerAccountId);
        
        $xmlfin = base64_encode(urlencode('TRANS:DossierMP/act_EfCxDocument_List'));
        $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array('xml' => $xmlfin));
    }

    public function redirectAction()
    {
        $this->_helper->layout->setLayout('popup_v2');
        $this->_helper->viewRenderer('redirect');
        
        /****************************************************
        // 20231229
        // Mise en commentaire suite mise en place des Webhooks
        /****************************************************
        
        /*
        $session = Zend_Registry::get('session');
        $db = Zend_Db_Table_Abstract::getDefaultAdapter();
        $logger = Zend_Registry::get("logger");

        $logger->debug("[SECBOX REDIRECT] BEGIN");
        $state = $this->_getParam('state');
        $Securibox = Securibox::instance();
        
        ##########################################################
        // // INIT - INSERTION DES AGENTS dans egd.facturier_provider
        // $agents = $Securibox->getAgents();
        
        // echo('INSERT INTO egd.facturier_provider(fkClient, fkDossier, xType, DcDr_xTypeParent, DcDr_xNatureParent, DcDr_xTypeChild, DcDr_xNatureChild, providerId, providerName, providerCategorie, period, inputName1, inputName2, inputName3, inputName4, inputType1, inputType2, inputInfo1, inputInfo2, inputInfo3, inputInfo4, display, MailServer, DCreation, DMAJ) VALUES');
        // foreach ($agents as $account) {
          // $logger->debug("(0, 0, 'Securibox', '', '', '', '', '".$account['id']."', '".str_replace("'", "\'", $account['displayName'])."', 'DocSecuribox', 'DAILY', '".$account['agentPeriodicity']."', '".$account['agentCurrentState']."', '".$account['defaultCategory']."', '".$account['categoryId']."', '".$account['agentId']."', '".$account['isMFA']."', '".$account['name']."', '".str_replace("'", "\'", $account['description'])."', '".$account['url']."', '".$account['category']."', 1, NULL, NOW(), NOW()),");
        // }
        ##########################################################
        
        $connections = $Securibox->getAccounts(null, $session->DossierId);
        
        foreach ($connections as $connection) {
          $newConnectionfkEntite= $Securibox->createConnectionIfNotExists($db, $session->ClientId, $session->DossierId, $connection);
          $documents = $Securibox->findDoc($connection['customerAccountId']);
          if($documents["message"] != "An error has occurred.") {
            foreach ($documents as $document) {
              $Securibox->createDocumentIfNotExists($db, $session->ClientId, $session->DossierId, $connection, $document, $newConnectionfkEntite);
            }
          }
        }
        
        $this->_helper->layout->setLayout('popup_v2');
        $this->_helper->viewRenderer('redirect');
        */
    }

    public function synchroAction()
    {
        $session = Zend_Registry::get('session');
        $db = Zend_Db_Table_Abstract::getDefaultAdapter();
        $params = ContextsManager::getInstance()->getRequest()->getParams();
        $agentId = $params['id2update'];

        //echo "$agentId - ".$session->DossierId." - ".$session->ClientId;die();
        //print_r($params);die();
        $this->_helper->layout->setLayout('popup_v2');
        $this->view->isPopup = true;
        //$this->view->budgeaToken = Budgea::instance()->getToken();
        $this->view->synchroAction = $params['Status'] == 0 ? 'activer' : 'désactiver';

        //print_r($this->getRequest());die();
        if ($this->getRequest()->getPost('annuler'))
            $this->closePopUp();

        if ($this->getRequest()->getPost('valider')){
            $sql = "SELECT * FROM banque.agents WHERE fkDossier = :fkDossier AND fkClient = :fkClient AND AgentID = :agentId";
            $data = [
                "fkDossier" => $session->DossierId,
                "fkClient" => $session->ClientId,
                "agentId" => $agentId
            ];
            $agentData = $db->query($sql, $data)->fetch();

            if ($agentData['agentStatus'] == 0) {
                $sql = "UPDATE banque.agents set agentStatus = 1 WHERE fkDossier = :fkDossier AND fkClient = :fkClient AND AgentID = :agentId";
                $data = [
                    "fkDossier" => $session->DossierId,
                    "fkClient" => $session->ClientId,
                    "agentId" => $agentId
                ];
                $agentData = $db->query($sql, $data)->fetch();
            }else{
                $sql = "UPDATE banque.agents set agentStatus = 0 WHERE fkDossier = :fkDossier AND fkClient = :fkClient AND AgentID = :agentId";
                $data = [
                    "fkDossier" => $session->DossierId,
                    "fkClient" => $session->ClientId,
                    "agentId" => $agentId
                ];
                $agentData = $db->query($sql, $data)->fetch();
            }
            
            //print_r('all good');die();
            sleep(1); 
            $this->closePopUp(true);
        }

        
      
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
