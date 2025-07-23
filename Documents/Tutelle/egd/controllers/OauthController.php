<?php

require_once 'Zend/Controller/Action.php';
require_once(__DIR__.'/../classes/vendor/autoload.php');

define('AES_KEY', 'frih deh bi de hu');

class OauthController extends Zend_Controller_Action {

    public function indexAction() {
        error_reporting(E_ALL);
        ini_set('display_errors', 1);

        $this->_helper->layout->disableLayout();
        try {
            $client = $this->getGoogleAPIClient();
            $auth_url = $client->createAuthUrl();
            header('Location: ' . filter_var($auth_url, FILTER_SANITIZE_URL));
        }
        catch(\Exception $e) {
            echo "ERROR : ".$e->getMessage();
        }
    }

    public function checkAction() {
        $this->_helper->layout->disableLayout();
        $db = Zend_Db_Table_Abstract::getDefaultAdapter();
        $egd = $_SESSION["EGD"];

        $query = "SELECT fco.login, AES_DECRYPT(fco.pass,'".AES_KEY."') AS password
                FROM egd.facturier_connexion fco
                LEFT JOIN egd.facturier_provider fpr
                    ON fpr.id=fco.providerId
                WHERE fco.fkClient=".$egd["ClientId"]."
                  AND fco.fkUser=".$egd["UserId"]."
                  AND fpr.xType='MailSmtp'
                  AND fpr.providerName='SMTP'";


        $provider = $db->fetchRow($query);
        echo "<pre>".print_r($provider, true)."</pre>";
    }

    public function callbackAction() {
        $this->_helper->layout->disableLayout();
        error_reporting(E_ALL);
        ini_set('display_errors', 1);
        try {
            $client = $this->getGoogleAPIClient();
            $accessToken = $client->authenticate($_GET['code']);
            $gmailService = new Google_Service_Gmail($client);
            $me = $gmailService->users->getProfile('me');
            $this->updateMailConnexion($me, $accessToken);
        }
        catch(\Exception $e) {
            echo "ERROR : ".$e->getMessage();
        }

    }

    private function getGoogleAPIClient() {
        $config = new Zend_Config_Ini(__DIR__.'/../config.ini', 'oauthSection');
        $client = new Google_Client();
        $client->setClientId($config->oauth->client_id);
        $client->setClientSecret($config->oauth->client_secret);
        $client->setRedirectUri($config->oauth->redirect_uri);
        $client->addScope(Google_Service_Gmail::MAIL_GOOGLE_COM );
        $client->setAccessType("offline");
        $client->setApprovalPrompt("force");
        return $client;
    }

    private function updateMailConnexion($client, $accessToken) {
        $db = Zend_Db_Table_Abstract::getDefaultAdapter();
        $egd = $_SESSION["EGD"];

        $query = "SELECT fco.id as connexionId, fpr.id as providerId
                FROM egd.facturier_connexion fco
                LEFT JOIN egd.facturier_provider fpr
                    ON fpr.id=fco.providerId
                WHERE fco.fkClient=".$egd["ClientId"]."
                  AND fco.fkUser=".$egd["ctxUserId"]."
                  AND fpr.xType='MailSmtp'
                  AND fpr.providerName='SMTP'";


        $agent = $db->fetchRow($query);

        $query = "SELECT ID FROM egd.facturier_provider WHERE xType='MailSmtp' AND providerName='SMTP'";
        $provider = $db->fetchRow($query);


        if ($agent)
            $query = "CALL PS_Facturier(@Xml,
                                        ".$egd['UserId'].",
                                        ".$egd['ClientId'].",
                                        ".$egd['ctxUserId'].",
                                        0,
                                        'Update',
                                        ".$agent['connexionId'].",
                                        ".$db->quote($client['emailAddress']).",
                                        ".$db->quote($accessToken).",
                                        'smtp.gmail.com',
                                        587,
                                        '".AES_KEY."',
                                        ".$provider['ID'].")";
        else
            $query = "CALL PS_Facturier(@Xml,
                                        ".$egd['UserId'].",
                                        ".$egd['ClientId'].",
                                        ".$egd['ctxUserId'].",
                                        0,
                                        'Create',
                                        NULL,
                                        ".$db->quote($client['emailAddress']).",
                                        ".$db->quote($accessToken).",
                                        'smtp.gmail.com',
                                        587,
                                        '".AES_KEY."',
                                        ".$provider['ID'].")";

        $res = $db->query($query);
	echo "Proxima est d&eacute;sormais autoris&eacute; &agrave; envoyer des mails en votre nom. Merci de fermer cette page.";
/*        echo "<pre>".print_r($query, true)."</pre>";
        $res = $db->fetchRow("SELECT @Xml");
        echo "<pre>".print_r($res, true)."</pre>";*/

    }
}

?>

