<?php

/**
 * ListePersonnesProtegeesController
 * 
 * @author
 * @version 
 */

require_once 'Zend/Controller/Action.php';

class ListepersonnesprotegeesController extends Zend_Controller_Action {
	/**
	 * The default action - show the home page
	 */
	public function indexAction() 
	{
		// On enl�ve les variable de session contenant les liens vers les menus
		unset($session->actionEnCours);
		unset($session->nouvellesActions);
		unset($session->dossiers);
		unset($session->archives);
		// TODO Auto-generated ListePersonnesProtegeesController::indexAction() default action
	}

}
?>