<?php
/**
 * ErrorController - The default error controller class
 *
 * @author
 * @version
 */

require_once 'Zend/Controller/Action.php';

class ErrorController extends Zend_Controller_Action {

    private $_exception;
    private static $errorMessage;
    private static $httpCode;

    /**
     * gestion du type d'erreur
     *
     */
    public function preDispatch(){

    	//$this->_helper->viewRenderer->setNoRender(true); // ne rend aucune vue automatiquement

    	$this->_exception = $this->_getParam('error_handler');
        $this->_response->clearBody(); // on vide le contenu de la réponse

        //$this->_response->append('error',null); // on ajoute un segment 'error' dans la réponse
    	//Zend_debug::dump($this->_exception->type);
    	//die("errer");
        switch ($this->_exception->type) {
            case Zend_Controller_Plugin_ErrorHandler::EXCEPTION_NO_CONTROLLER:
            case Zend_Controller_Plugin_ErrorHandler::EXCEPTION_NO_ACTION:
                self::$httpCode = 404;
                self::$errorMessage = 'Page introuvable';
            break;
            case Zend_Controller_Plugin_ErrorHandler::EXCEPTION_OTHER:
            	switch (get_class($this->_exception->exception)) {
            		case 'Zend_View_Exception' :
            			self::$httpCode = 500;
            			self::$errorMessage = 'Erreur de traitement d\'une vue, contactez l\'administrateur.';
            		break;
            		case 'Zend_Db_Exception' :
            			self::$httpCode = 503;
            			self::$errorMessage = 'Erreur de traitement dans la base de données, contactez l\'administrateur.';
            		break;
            		case 'Metier_Exception' :
            			self::$httpCode = 200;
            			self::$errorMessage = 'Erreur de traitement de métier, contactez l\'administrateur.';
            		break;
            		case 'Zend_Form_Exception' :
            			self::$httpCode = 500;
            			self::$errorMessage = 'Erreur sur le traitement du formulaire, contactez l\'administrateur.';
            		break;
            		case 'PDOException' :
            			self::$httpCode = 503;
            			self::$errorMessage = 'Erreur sur le traitement de PDO, contactez l\'administrateur.';
            		break;
            		case 'Zend_Uri_Exception' :
            			self::$httpCode = 503;
            			self::$errorMessage = 'Erreur sur l\'adresse de fusion du document, contactez l\'administrateur.';
            		break;
            		case 'Zend_Db_Statement_Exception' :
            			self::$httpCode = 503;
            			self::$errorMessage = 'Erreur de traitement dans la base de données, contactez l\'administrateur.';
            		break;
            		default:
            			self::$httpCode = 500;
            			self::$errorMessage = 'Veuillez contacter nos services techniques en indiquant le code/message suivant si présent :<br />'.$this->_exception->exception->getMessage();
            			// Mode DEBUG

            			/*self::$errorMessage = 'Erreur :<br />CLASS : '.get_class($this->_exception->exception)
            									.'<br />CODE : '.$this->_exception->exception->getCode()
            									.'<br />FILE : '.$this->_exception->exception->getFile()
            									.'<br />LIGNE : '.$this->_exception->exception->getLine()
            									.'<br /><br />contactez l\'administrateur du site';*/
            			// Fin Mode debug
            		break;
            	}
            break;
    	}
    }

    /**
     * Affichage de l'erreur
     *
     */
    public function errorAction()
    {
    	$session=Zend_Registry::get('session');
    	$session->erreurTrouvee = 1;
		//  DEBUT Fil d'ariane
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$form = base64_decode(ContextsManager::getInstance()->getLiveRequest()->getParam('xml', 0));
		$Ajaxform = $this->_getParam('form', 0);
		$formCourrier =traductionContenu(urldecode(base64_decode(ContextsManager::getInstance()->getLiveRequest()->getParam('xml', 0))));
		// var_dump("RBE TEST ");
		// var_dump($formcourrier);die;
		$identite="";
		if(!empty($session->PersonneProtegeeId))
		{
      // LCH 12/09/2012 : modif pour pb de perf
      // AVANT :
      // $sql = "SELECT Identite FROM `synt_dossier` WHERE `PersonneId` = ".$session->PersonneProtegeeId ." LIMIT 1";
      // APRES :
      $sql = "SELECT Denomination_PN AS Identite FROM peprotegee_completeread WHERE fkClient=".$session->ClientId." AND Id=".$session->PersonneProtegeeId;
			//die($sql);
			$result = $db->fetchAll($sql);
			$identite = $result[0]["Identite"];
		}
		if(!empty($identite))
		{
			$ariane = array(
					array('url' => $this->view->baseUrl(), 'libelle' => 'Accueil'),
					array('url' => $this->view->baseUrl()."/protege/", 'libelle' => $identite),
					array('url' => $this->view->baseUrl()."/listing", 'libelle' => 'Erreur')
				);
		}
		else
		{
			$ariane = array(
					array('url' => $this->view->baseUrl(), 'libelle' => 'Accueil'),
					array('url' => $this->view->baseUrl()."/listing", 'libelle' => 'Erreur')
				);
		}
		$this->view->ariane = $ariane;
		// FIN fil d'ariane
		$liensUtiles = array(
					/*array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet'),
					array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet')*/
				);
		$this->view->liensUtiles = $liensUtiles;
		// Zend_debug::dump(self::$errorMessage);
    	$this->getResponse()->setHttpResponseCode(self::$httpCode);
    	$this->_errorMessage .= self::$errorMessage;
 			// Mode debug
 			$logger = Zend_Registry::get("logger");
			if($Ajaxform == 0 && $form == ""){
				$logger->crit("\n------------------- Erreur : ----------------------\n".'- Message : '.$this->_exception->exception->getMessage()
										. "\n- Code : ".$this->_exception->exception->getCode()
										. "\n- File : ".$this->_exception->exception->getFile()
										. "\n- Ligne : ".$this->_exception->exception->getLine()
										. "\n- Action : ".$session->ActionName
										. "\n---------------------------------------------------");
			}
			elseif(strpos($form, "frm") !== true){
				$logger->crit("\n------------------- Erreur : ----------------------\n".'- Message : '.$this->_exception->exception->getMessage()
    								. "\n- Code : ".$this->_exception->exception->getCode()
            						. "\n- File : ".$this->_exception->exception->getFile()
            						. "\n- Ligne : ".$this->_exception->exception->getLine()
									. "\n- XML : ".$formCourrier['xmlName'].".xml"	
									. "\n- Action : ".$session->ActionName
            						. "\n---------------------------------------------------");
			}elseif($Ajaxform == 0){
				$logger->crit("\n------------------- Erreur : ----------------------\n".'- Message : '.$this->_exception->exception->getMessage()
    								. "\n- Code : ".$this->_exception->exception->getCode()
            						. "\n- File : ".$this->_exception->exception->getFile()
            						. "\n- Ligne : ".$this->_exception->exception->getLine()
									. "\n- XML : ".$form.".xml"	
										. "\n- Action : ".$session->ActionName
            						. "\n---------------------------------------------------");
			}else{
				$logger->crit("\n------------------- Erreur : ----------------------\n".'- Message : '.$this->_exception->exception->getMessage()
    								. "\n- Code : ".$this->_exception->exception->getCode()
            						. "\n- File : ".$this->_exception->exception->getFile()
            						. "\n- Ligne : ".$this->_exception->exception->getLine()
									. "\n- XML : ".$Ajaxform.".xml"	
									. "\n- Action : ".$session->ActionName
            						. "\n---------------------------------------------------");
			}
    		/*$this->_errorMessage .= '<p style="margin-left:0;text-align:center;">------------------------------------------------------------------------------------------------------------<br />MODE DEBUG (temporaire) :</p>'
    								. '<br /> - Message : '.$this->_exception->exception->getMessage()
    								. '<br /> - Code : '.$this->_exception->exception->getCode()
            						. '<br /> - File : '.$this->_exception->exception->getFile()
            						. '<br /> - Ligne : '.$this->_exception->exception->getLine()
            						. '<br /><br /><p style="margin-left:0;">';
           $tabmess = explode('#',$this->_exception->exception->getTraceAsString());
           foreach ($tabmess as $k){
           		if(!empty($k)){
           			$this->_errorMessage .= '&nbsp;#'.$k.'<br />';
           		}
           }
           $this->_errorMessage .= '</p>';
           //Zend_debug::dump(get_class_methods($this->_exception->exception));die();*/
			// Fin mode debug

    	$this->view->title = 'Erreur de l\'application';
    	$erreurMessage = str_replace("!","",$this->_errorMessage);
    	$arrayErreur = explode('<b><br><br> >>>> Voici un extrait : </b><br><br>',$erreurMessage);

	$session=Zend_Registry::get('session');
    	$arrayErreur[0] .= "<br>Identifiant de l'erreur : ".$session->requestId;

    	$this->view->message = $arrayErreur[0];
      $this->view->code = $session->requestId;
		 unset($session->erreurTrouvee);
    }
}
