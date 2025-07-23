<?php 
/**
 * FormulaireController
 * 
 * @author KLEE GROUP
 * @version 0.1
 */
require_once 'Zend/Controller/Action.php';

class FormulaireController extends Zend_Controller_Action 
{
	/**
	 * The default action - show the home page
	 */
	public function indexAction() 
	{
		// FIL D'ARIANE VIDE pour l'occasion
		$ariane = array();
		
		$liensUtiles = array(
					/*array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet'),
					array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet')*/
				);
		// Envoi des données à la vue
		$this->view->liensUtiles = $liensUtiles;
		$this->view->ariane = $ariane;
		
		
		if(!empty($_POST['valider']))
		{
			// Faire ici les actions liées au bouton valider
		}
	}
}	


?>