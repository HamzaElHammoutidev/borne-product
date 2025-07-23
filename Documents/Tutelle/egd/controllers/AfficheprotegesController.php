<?php

/**
 * AfficheprotegesController
 * 
 * @author
 * @version 
 */

require_once 'Zend/Controller/Action.php';

class AfficheprotegesController extends Zend_Controller_Action {
	/**
	 * The default action - show the home page
	 */
	public function indexAction() 
	{
		
		// TODO Auto-generated AfficheprotegesController::indexAction() default action
		$session=Zend_Registry::get('session');

		$this->view->title = "Liste des personnes protégées";
		$this->view->styleprotege = 'recherche';
		$requeteListeProteges = "SELECT	p.ID, p.xCivilite, p.Prenom, IF(d.topArchive=1,(CONCAT(IFNULL( CONCAT( p.NomUsage, ' née ', p.Nom ) , IFNULL( p.Nom, '' ) ),' =====> DOSSIER ARCHIVÉ')),(IFNULL( CONCAT( p.NomUsage, ' née ', p.Nom ) , IFNULL( p.Nom, '' ) ))) AS nom FROM `pe_personne` p LEFT JOIN do_dossier d ON (d.id=p.fkdossier) WHERE p.xType ='PeProtegee' and p.fkClient = ".$session->ClientId." ORDER BY nom;";
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		//die($requeteListeProteges);
		$result = $db->fetchAll($requeteListeProteges); 
		if($result)
		{
			$this->view->listeProteges = $result;
		}
	
		$this->view->ariane = array();
		$this->_helper->layout->setLayout('afficheproteges');
		
		$this->view->noConsult = false;
		if(ContextsManager::getInstance()->getRequest()->getParam("submit")=="valider")
		{
			$retour = $this->verifieAction();
			if(!$retour)
			{
				$this->view->noConsult = true;
			}
		}
		
	}
	
	/**
	 * Vérifie que l'utilisateur a le droit d'ouvrir le dossier en question
	 *
	 */
	private function verifieAction()
	{
		$session=Zend_Registry::get('session');
		$DossierNumero64 = "RG9zc2llck51bWVybw==";
		$numeroDossierProtege = ContextsManager::getInstance()->getRequest()->getParam('dossier');
		$requete = "SELECT fkClient FROM pe_personne WHERE ID='$numeroDossierProtege';";
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$result = $db->fetchAll($requete); 
		
		if($result)
		{
			if($result[0]['fkClient']==$session->ClientId)
			{
				$xml = base64_encode(urlencode('TRANS:DossierMP?SESSION_PersonneProtegeeId='.$numeroDossierProtege.'/act_Peprotegee_Synthese'));
				$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null,array("xml"=>$xml));				
			}
			else 
			{
				return false;
			}
		}
	}
}