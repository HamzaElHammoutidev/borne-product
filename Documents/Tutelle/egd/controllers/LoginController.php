<?php

require_once 'Zend/Controller/Action.php';

class PortailController extends Zend_Controller_Action 
{

	public function indexAction() 
	{
		$session= Zend_Registry::get('session');
		$logger= Zend_Registry::get('logger');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();	
		
		if ($this->getRequest()->isPost())
            $this->handle_login();

		// On désactive le layout complet (le cadre avec menu, etc) pour n'afficher que la vue de login dans la page.
		$this->_helper->layout->disableLayout();
		
		// On (ré)initialise le ProcessName au lieu de le supprimer afin de pouvoir l'utiliser dans les frm sans risque d'erreur
		// (Copié depuis AccueilController, je ne sais pas vraiment à quoi ça sert - MCO)
    	$session->ProcessName = '';

    	$requete = "SELECT * FROM ecommerce.news ORDER BY id DESC LIMIT 5";
		$this->view->news = $db->fetchAll($requete);
	}

	private function handle_login() {

		$db = Zend_Db_Table_Abstract::getDefaultAdapter();	

		$username = $this->getRequest()->getPost('login');
		$password = $this->getRequest()->getPost('password');
		
		$requete = "SELECT jos_username AS username FROM ecommerce.utilisateur where jos_username = '".$username."'";
		$result = $db->fetchAll($requete);

		$user_test = $result[0]["username"];

		if (strtolower($user_test) == strtolower($username))
		{
			$requete = "SELECT jos_users_id AS id_joomla FROM ecommerce.utilisateur where jos_username = '".$username."'";
			$result = $db->fetchAll($requete);
			
			$id_joomla = $result[0]["id_joomla"];
			
			$requete = "SELECT jos_password AS real_pass from ecommerce.utilisateur where jos_username = '".$username."' and jos_users_id = ".$id_joomla;
			$result = $db->fetchAll($requete);
			
			$real_pass = $result[0]["real_pass"];
			$real_salt = substr($real_pass, strpos($real_pass, ":")+1);
			$str = $password.$real_salt;
			$test_hash = md5($str);
			$test_pass = $test_hash.":".$real_salt;
			
			if ($test_pass == $real_pass)
			{
				$profil = null;
				$options = null;
				$uti_id = null;
				$ccl_id = null;
				$ccl_statut_reg = null;
				$fta_id = null;
				$ccl_en_cours = null;
				$uti_type_user = null;
			
				$sql = "CALL ecommerce.PS_identifier_un_jos_user_v2(@text , ".$id_joomla.", '".$username."', @uti_id , @ccl_id , @profil, @options);";
				$db->query($sql);
			
				$requete = "SELECT @uti_id AS uti_id , @ccl_id AS ccl_id , @profil AS profil, @options AS options;";
				$result = $db->fetchAll($requete);

				$profil = $result[0]["profil"];
				$options = $result[0]["options"];
				$uti_id = $result[0]["uti_id"];
				$ccl_id = $result[0]["ccl_id"];
				
				$requete = "SELECT ccl.ccl_statut_reg AS ccl_statut_reg, ccl.fta_id AS fta_id, ccl.ccl_en_cours AS ccl_en_cours, uti.uti_type_user AS uti_type_user, uti.isAdmin AS isAdmin FROM ecommerce.compte_client ccl JOIN ecommerce.utilisateur uti ON uti.ccl_id = ccl.ccl_id WHERE uti.uti_id = ".$uti_id.";";
				$result = $db->fetchAll($requete);
				
				$ccl_statut_reg = $result[0]["ccl_statut_reg"];
				$fta_id = $result[0]["fta_id"];
				$ccl_en_cours = $result[0]["ccl_en_cours"];
				$uti_type_user = $result[0]["uti_type_user"];
				$uti_isAdmin = $result[0]["isAdmin"];
				
				$_SESSION["username"] = $username;
				$_SESSION["password"] = $password;
				
				$_SESSION["type_user"] = $uti_type_user;
				$_SESSION["isAdmin"] = $uti_isAdmin;
				$_SESSION["utilisateurId"] = $uti_id;
				$_SESSION["jos_users_id"] = $id_joomla;
				$_SESSION["fta_profil"] = $profil;
				$_SESSION["ccl_id"] = $ccl_id;
				$_SESSION["fta_id"] = $fta_id;
				$_SESSION["variableEnCours"] = $ccl_en_cours;
				$_SESSION['EGD']["Statut"] = $ccl_statut_reg;
				$_SESSION['EGD']["Profil"] = $profil;
				$_SESSION['EGD']["Options"] = $options;
				$_SESSION['EGD']["UserId"] = $id_joomla;
				$_SESSION['EGD']["ClientId"] = $ccl_id;
				$_SESSION['EGD']["fta_id"] = $fta_id;
				$_SESSION['EGD']["fta_profil"] = $profil;
				
				$xml = base64_encode(urlencode("TRANS:ACCUEIL/act_pageAccueil"));
				$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null,array("xml"=>$xml));
			}
			else
				$this->view->error = "mdp incorrect";
		}
		else
			$this->view->error = "username incorrect";
	}

}
