<?php

/**
 * Deconnexion de l'espace actuelle et retour vers le portail
 * 
 * @author David Pedra prestation DIAPASON
 * @version 1.00.00
 */

require_once 'Zend/Controller/Action.php';

class DeconnexionController extends Zend_Controller_Action {
	/**
	 * The default action - show the home page
	 */
	public function indexAction() 
	{
		// On enlève les variable de session contenant les liens vers les menus
		unset($_SESSION);
		session_destroy();
		$this->_redirect('/');
		/*$array = array();
		$array['xml'] = 'bla';
		$array['message'] ='digodjogij';
		$this->getHelper('redirector')->gotoSimpleAndExit('sql', 'ecrire',null,$array);
		//var_dump($this->view->url(array('protege','index')));die;
		//$this->_redirect("/".$this->view->url(array('protege','index')));
		//
		// TODO Auto-generated ListePersonnesProtegeesController::indexAction() default action*/
	}
}
?>