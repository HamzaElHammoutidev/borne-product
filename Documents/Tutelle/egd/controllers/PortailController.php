<?php


require_once 'Zend/Controller/Action.php';


class PortailController extends Zend_Controller_Action
{

	public function preDispatch()
	{
		// error_reporting(E_ALL);
		// ini_set('display_errors', 1);
		parent::preDispatch();
	}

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
    	$loggedIn = !empty($_SESSION["EGD"]["ClientId"]);

    	$this->view->loggedIn = $loggedIn;
    	$this->view->template = $loggedIn ? 'news' : 'home';

    	if ($loggedIn)
		{
			$currentPage = intval($this->getRequest()->getParam('page', 1));
			$currentPage = max($currentPage, 1); // page minimum : 1
			$this->view->currentPage = $currentPage;
			$limit = 5;
			$offset = ($currentPage - 1) * $limit;
			$requete = "SELECT * ".
						"FROM ecommerce.support_client s ".
						"LEFT JOIN ecommerce.compte_client c ON c.ccl_id=".$_SESSION["EGD"]["ClientId"]." ".
						"WHERE xType = 'news' ".
						"AND Published = 1 ".
						"AND (s.OptionsConcernees = '*' OR FIND_IN_SET(s.OptionsConcernees, c.Options) > 0) ".
						"ORDER BY Id DESC LIMIT $offset, $limit";
			$this->view->news = $db->fetchAll($requete);
			$this->view->username = $session->username;	
			// DKH 20/02/2024 : ajouter le logo de client s'il existe 
			$requete = "SELECT Stock_doc_id ".
						"FROM egd.tr_document ".
						"WHERE fkClient=".$_SESSION["EGD"]["ClientId"]." AND fkDossier = 0 ".
						"AND xType = 'DcLogo' AND xNature = 'Logo' ".
						"AND TopSuppr = 0 LIMIT 1 ";
			$this->view->LogoClient = $db->fetchOne($requete);
			// FIN DKH		
    	}
    	else {
    		$requete = "SELECT Texte FROM ecommerce.support_client WHERE xType = 'home'";
			$homepage = $db->fetchRow($requete);
			$this->view->homepage = $homepage;			
    	}
	}

	public function zendeskAction() {

		$this->view->loggedIn = $this->ensureLogin();
		$this->_helper->layout->disableLayout();
		$this->_helper->viewRenderer('index');


		$key       = "v7gF94fBGjEplyFCNP3vaLHCipN4pTPSIYQmIrGWqWLX8Jpy";
		$subdomain = "tutelleauquotidien";
		$now       = time();
		$token = array(
		  "jti"   => md5($now . rand()),
		  "iat"   => $now,
		  "name"  => ($_SESSION['civilite'] ? $_SESSION['civilite']." " : "").$_SESSION['lastname']." ".$_SESSION['firstname'],
		  "email" => $_SESSION['email'],
		  "external_id" => $_SESSION['EGD']['UserId']
		);

		$jwt = \Firebase\JWT\JWT::encode($token, $key);


		$location = "https://" . $subdomain . ".zendesk.com/access/jwt?jwt=" . $jwt;
		if(isset($_GET["return_to"]))
		  $location .= "&return_to=" . urlencode($_GET["return_to"]);

		// debug
		// $decoded = \Firebase\JWT\JWT::decode($jwt, $key, array('HS256'));
		// echo "<pre>".print_r($decoded, true)."</pre>";
		// echo "<pre>".print_r($location, true)."</pre>";
		// die();

		header("Location: " . $location);

	}

	public function resetAction()
	{
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();

		$key = $this->getRequest()->getParam('key');
		$requete = "SELECT jos_username FROM ecommerce.utilisateur WHERE reset_key = ".$db->quote($key);
		$result = $db->fetchRow($requete);
		if (!$result) {
			$_SESSION["flash"] = [
				"text" => "Impossible de réinitialiser le mot de passe, le code de sécurité est invalide.",
				"level" => "danger"
			];
			return $this->_redirect('/portail');
		}


		if ($this->getRequest()->isPost())
		{
			$new_password_clear = $this->getRequest()->getPost('password');
			$salt = md5(uniqid());
			$new_password_hashed = md5($new_password_clear.$salt);
			$data = [
				"jos_password" => $new_password_hashed.":".$salt,
				"reset_key" => new Zend_Db_Expr("NULL"),
				"jos_block" => 0,
				"jos_blockTry" => 0,
				"last_password_update" => date("Y-m-d")
			];
			$where = [
				"reset_key IS NOT NULL",
				"reset_key = ?" => $this->getRequest()->getParam('key')
			];
			$result = $db->update('ecommerce.utilisateur', $data, $where);

			$_SESSION["flash"] = [
				"text" => "Vous pouvez dès maintenant vous connecter avec votre nouveau mot de passe",
				"level" => "success"
			];
			return $this->_redirect('/portail');
		}

		$this->_helper->layout->disableLayout();
		$this->_helper->viewRenderer('index');
		$this->view->template = "passwordupdate";
	}

	public function resetblockAction()
	{
		$this->_helper->layout->disableLayout();
		$this->_helper->viewRenderer('index');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();

		// On tente de débloquer le compte en db
		$data = [
			"reset_key" => new Zend_Db_Expr("NULL"),
			"jos_block" => 0,
			"jos_blockTry" => 0
		];
		$where = [
			"reset_key IS NOT NULL",
			"reset_key = ?" => $this->getRequest()->getParam('key')
		];
		$result = $db->update('ecommerce.utilisateur', $data, $where);

		if ($result === 1) { // si une entrée a bien été modifiée en db
			$_SESSION["flash"] = [
				"text" => "Votre compte a bien été débloqué. Vous pouvez désormais vous connecter avec votre mot de passe habituel",
				"level" => "success"
			];
		}
		else { // sinon, la clé ne correspond à aucun compte bloqué
			$_SESSION["flash"] = [
				"text" => "Impossible de débloquer le compte, le code de sécurité est invalide.",
				"level" => "danger"
			];
		}

		$this->_redirect('/portail');
	}

	private function ensureLogin()
	{
		if (empty($_SESSION["EGD"]["ClientId"]))
		{
			$this->_redirect('/portail');
			return false;
		}
		return true;
	}

	private function log_connection() {
		$browser = new Browser();

		$data = array(
			"fkClient" => $_SESSION["EGD"]["ClientId"],
			"fkUser" => $_SESSION["EGD"]["UserId"],
			"os" => $browser->getPlatform(),
			"langue" => $_COOKIE["language"],
			"navigateur" => $browser->getBrowser(),
			"version" => $browser->getVersion(),
			"resolution" => $_COOKIE["resolution"],
			"tablette" => $browser->isTablet(),
			"mobile" => $browser->isMobile(),
			"ip" => $_SERVER["REMOTE_ADDR"]
		);

		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$db->insert('egd.log_connexion', $data);
	}

	private function handle_reset_password()
	{  
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		// + simplification : on fait directement un update. Si une entrée été modifiée -> OK sinon -> email inconnu.
		$email = $this->getRequest()->getPost('email');
		$requete = "SELECT jos_name AS lastname, jos_firstname AS firstname FROM ecommerce.utilisateur WHERE jos_email = ".$db->quote($email);
		$result = $db->fetchRow($requete);

		$hiddenForgetvalue = $this->getRequest()->getPost('forget');

		if ($result)
		{
			$lastname = $result["lastname"];
			$firstname = $result["firstname"];

			if ($hiddenForgetvalue == 'forgetpassword')
			{
				$key = md5(uniqid(rand(), true)); // todo : remplacer par un hash davantage aléatoire

				$sql = "UPDATE ecommerce.utilisateur SET reset_key = '".$key."' WHERE jos_email = ".$db->quote($email)." limit 1";
				$db->query($sql);

				$mail = new Zend_Mail('UTF-8');
				$mail->setBodyHtml('Bonjour '.$firstname.' '.$lastname.',<br/>Une demande de changement de mot de passe a été effectué pour votre compte, si vous n\'êtes pas a l\'origine de cette demande veuillez ignorer ce mail.<br/>Sinon voici le lien pour procéder au changement de mot de passe : '.path_portail.'portail/reset?key='.$key.'<br/>Cordialement,<br/>Tutelle au quotidien.')
					 ->setFrom(emailTechTAQ, 'Tutelle au quotidien')
					 ->addTo($email, $lastname." ".$firstname)
					 ->setSubject('Demande de modification du mot de passe Proxima')
					 ->send();
			}
			else if ($hiddenForgetvalue == 'forgetusername')
			{
				$requete = "SELECT jos_username AS username FROM ecommerce.utilisateur WHERE jos_email = ".$db->quote($email)." limit 1";
				$result = $db->fetchAll($requete);
				$username = $result[0]["username"];

				$mail = new Zend_Mail('UTF-8');
				$mail->setBodyHtml('Bonjour '.$firstname.' '.$lastname.',<br/>Une demande de récupération d\'identifiant a été effectué pour votre compte.<br/>Voici votre identifiant : <b>'.$username.'</b><br/>Cordialement,<br/>Tutelle au quotidien.')
					 ->setFrom(emailTechTAQ, 'Tutelle au quotidien')
					 ->addTo($email, $lastname." ".$firstname)
					 ->setSubject('Demande de récupération d\'identifiant Proxima')
					 ->send();
			}
		}

		$_SESSION["flash"] = [
			"text" => "Un mail vous a été envoyé.",
			"level" => "success"
		];
		$this->_redirect('/portail');
	}

	private function handle_login()
	{
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();

		$username = $this->getRequest()->getPost('login');
		$password = $this->getRequest()->getPost('password');

		$email = $this->getRequest()->getPost('email');

		// TODO : Déplacer la gestion de mot de passe oublié dans une route dédiée
		if ($email != NULL)
		{
			$this->handle_reset_password();
		}
		else if ($username != NULL && $password != NULL)
		{
			$requete = "SELECT 	jos_username AS username,
								jos_users_id AS id_joomla,
								jos_email AS email,
								jos_name AS lastname,
								jos_firstname AS firstname,
								jos_civilite AS civilite,
								uti_si_actif AS actif,
								jos_block AS block,
								jos_blockTry AS blockTry,
								jos_password AS password,
								topDblAuthen AS doubleAuth,
								DblAuthen_DateConnexion AS dateconnexion,
								DATE_FORMAT(l.date,'%d/%m/%Y %T') AS lastvisitDate,
								l.ip AS lastvisitIp,
								DATEDIFF(NOW(), last_password_update) AS check_pass_update
								FROM ecommerce.utilisateur u
								LEFT JOIN egd.log_connexion l ON l.fkClient = u.ccl_id AND l.fkUser = u.jos_users_id
								WHERE jos_username = ".$db->quote($username)."
								ORDER BY l.date DESC
								LIMIT 1";
			$user = $db->fetchRow($requete);

			if (!$user)
				return $this->view->error = "Identifiant ou mot de passe incorrect.";
			if ($user["actif"] == 0)
				return $this->view->error = "Votre compte Proxima est désactivé.";
			if ($user["block"] && $user["blockTry"] == 5)
				return $this->view->error = "Votre compte Proxima a été bloqué. Veuillez consulter votre boite mail pour plus d'information.";
			if ($user["block"])
				return $this->view->error = "Votre compte Proxima est bloqué.";
			$salt = substr($user["password"], strpos($user["password"], ":")+1);
			$test_pass = md5($password.$salt).":".$salt;
			if ($test_pass !== $user["password"]) {
				// Si un mauvais mot de passe a été entré plus de 5 fois, on bloque le compte. Sinon, on incrémente le compteur
				if ($user["blockTry"] < 5)
				{
					$sql = "UPDATE ecommerce.utilisateur SET jos_blockTry = jos_blockTry + 1 WHERE jos_users_id = ".$user["id_joomla"]." limit 1" ;
					$db->query($sql);
					return $this->view->error = "Identifiant ou mot de passe incorrect.";
				}
				else
				{
					$key = md5(uniqid(rand(), true));
					$sql = "UPDATE ecommerce.utilisateur SET jos_block = 1, reset_key = '".$key."' WHERE jos_users_id = ".$user["id_joomla"]." limit 1" ;
					$db->query($sql);
					$mail = new Zend_Mail('UTF-8');
					$mail->setBodyHtml('Bonjour '.$user["firstname"].' '.$user["lastname"].',<br/>Votre compte a été bloqué après 5 erreurs d\'identification, veuillez cliquer sur ce lien pour débloquer votre compte Proxima : '.path_portail.'portail/resetblock?key='.$key.'<br/>Cordialement,<br/>Tutelle au quotidien.')
						 ->setFrom(emailTechTAQ, 'Tutelle au quotidien')
						 ->addTo($user["email"], $user["lastname"]." ".$user["firstname"])
						 ->setSubject('Compte bloqué')
						 ->send();
					$mailADMIN = new Zend_Mail('UTF-8');
					$mailADMIN->setBodyHtml('Le compte '.$user["username"].' a été bloqué, username = '.$user["username"].' IP = '.$_SERVER['REMOTE_ADDR'].'')
							  ->setFrom(emailTechTAQ, 'Tutelle au quotidien')
							  ->addTo(emailTechTAQ, 'Tutelle au quotidien')
							  ->setSubject('Le compte '.$user["username"].' a été bloqué')
							  ->send();
					return $this->view->error = "Votre compte Proxima a été bloqué. Veuillez consulter votre boite mail pour plus d'information.";
				}
			}
			// récupération des informations de compte nécessaires
			$db->query("CALL ecommerce.PS_identifier_un_jos_user_v3(@text, ".$user["id_joomla"].", ".$db->quote($user["username"]).", ".$db->quote($_SERVER['REMOTE_ADDR']).", @uti_id , @ccl_id , @profil, @options)");	
			$requete = "SELECT @uti_id AS uti_id , @ccl_id AS ccl_id , @profil AS profil, @options AS options, @text AS text;";
			$profile = $db->fetchRow($requete);

			$autorisation = new SimpleXMLElement($profile["text"]);
			if ($autorisation->param[0]->paramValue == 0)
				return $this->view->error = $autorisation->param[1]->paramValue;

			// On met tout en session
			$_SESSION["username"] = $user["username"];
			$_SESSION["password"] = $user["password"];
			$_SESSION["email"] = $user["email"];
			$_SESSION["firstname"] = $user["firstname"];
			$_SESSION["lastname"] = $user["lastname"];
			$_SESSION["civilite"] = $user["civilite"];
			$_SESSION["lastvisitDate"] = $user["lastvisitDate"];
			$_SESSION["lastvisitIp"] = $user["lastvisitIp"];
			$_SESSION["jos_users_id"] = $user["id_joomla"];
			// récupération des informations de compte nécessaires
			$requete = "SELECT @uti_id AS uti_id , @ccl_id AS ccl_id , @profil AS profil, @options AS options;";
			$profile = $db->fetchRow($requete);
			$requete = "SELECT ccl.ccl_statut_reg, ccl.fta_id, ccl.ccl_en_cours, uti.uti_type_user, uti.isAdmin FROM ecommerce.compte_client ccl JOIN ecommerce.utilisateur uti ON uti.ccl_id = ccl.ccl_id WHERE uti.uti_id = ".$profile["uti_id"];
			$account = $db->fetchRow($requete);

			$_SESSION["type_user"] = $account["uti_type_user"];
			$_SESSION["isAdmin"] = $account["isAdmin"];
			$_SESSION["utilisateurId"] = $profile["uti_id"];
			$_SESSION["fta_profil"] = $profile["profil"];

			$_SESSION["ccl_id"] = $profile["ccl_id"];
			$_SESSION["fta_id"] = $account["fta_id"];
			$_SESSION["variableEnCours"] = $account["ccl_en_cours"];
			$_SESSION["EGD"] = [
				"Statut" => $account["ccl_statut_reg"],
				"Profil" => $profile["profil"],
				"Options" => $profile["options"],
				"UserId" => $user["id_joomla"],
				"ClientId" => $profile["ccl_id"],
				"fta_id" => $account["fta_id"],
				"fta_profil" => $profile["profil"],
			];

			$requete = $requete = "SELECT Valeur FROM egd.tr_preference WHERE Name = 'Ident2FAFrequence' AND fkClient = ".$profile["ccl_id"];
			$frequence = $db->fetchRow($requete);
			$Derniere_connex = date('Y-m-d', strtotime($user["dateconnexion"] . " + ".$frequence["Valeur"] ." day"));
			$today = date("Y-m-d");

			if($user["doubleAuth"]== 1 && ($today >= $Derniere_connex|| $user["dateconnexion"] == NULL)){
				$newcode = rand(100000,999999);

				$sql = "UPDATE ecommerce.utilisateur 
						SET DblAuthent_Code = '".$newcode."' 
						WHERE jos_users_id = ".$_SESSION["jos_users_id"]." LIMIT 1";
				$db->query($sql);
				return $this->_redirect('/portail/doubleauth');

			}

			
			// On est en ligne => on remet le blockTry a 0
			$sql = "UPDATE ecommerce.utilisateur SET jos_blockTry = 0 WHERE jos_users_id = ".$user["id_joomla"]." LIMIT 1";
			$db->query($sql);

			// Check si le mdp du users n'a pas été changé depuis plus de x jours
			$requete = "SELECT ecc.day_password_update AS day_password_update, eu.check_password_update AS check_password_update FROM ecommerce.compte_client ecc LEFT JOIN ecommerce.utilisateur eu ON ecc.ccl_id = eu.ccl_id WHERE ecc.ccl_id = ".$profile["ccl_id"]." AND eu.jos_users_id = ".$user["id_joomla"];
			$check_day = $db->fetchRow($requete);

			if (($user["check_pass_update"] >= $check_day["day_password_update"] && $check_day["check_password_update"] == 1) || is_null($user["check_pass_update"]))
			{
				$_SESSION["day_password_update"] = $check_day["day_password_update"];
				return $this->_redirect('portail/passwordexpired');
			}

			// On log en base de données les informations de l'utilisateur


			$this->log_connection();
			return $this->_redirect('/portail');
		}
		else
			$this->view->error = "Veuillez remplir les champs suivant";
	}

	public function passwordexpiredAction()
	{
		$this->view->loggedIn = $this->ensureLogin();
		$this->_helper->layout->disableLayout();

		$db = Zend_Db_Table_Abstract::getDefaultAdapter();

		if ($this->getRequest()->isPost())
		{
			$new_password_clear = $this->getRequest()->getPost('password');

			$salt = substr($_SESSION["password"], strpos($_SESSION["password"], ":")+1);
			$test_pass = md5($new_password_clear.$salt).":".$salt;
			if ($test_pass !== $_SESSION["password"])
			{
				$salt = md5(uniqid());
				$new_password_hashed = md5($new_password_clear.$salt);

				// On met a jour le mdp
				$sql = "UPDATE ecommerce.utilisateur SET jos_password = '".$new_password_hashed.":".$salt."', jos_block = 0, jos_blockTry = 0, last_password_update = '".date("Y-m-d")."' WHERE jos_users_id = ".$_SESSION["jos_users_id"]." LIMIT 1";
				$db->query($sql);

				$_SESSION["flash"] = [
				"text" => "Votre mot de passe a été changé avec succès.",
				"level" => "success"
				];

				return $this->_redirect('/portail');
			}
			$_SESSION["flash"] = [
				"text" => "Votre nouveau mot de passe doit être différent du précédent",
				"level" => "danger"
			];
		}

	}

	/*
	** Gestion en ajax de la fonctionnalité lue/non lue temporaire (uniquement en session) des alertes proxima
	*/
	function alertAction() {

		$this->_helper->layout->disableLayout();

		if (empty($_SESSION["EGD"]["ClientId"])) {
			return null; // accès interdit si l'utilisateur n'est pas connecté
		}

		if ($this->getRequest()->isPost()) {
			$action = $this->getRequest()->getPost('action');
			$id = $this->getRequest()->getPost('id');

			if ($action === "hide") {
				// si on a déjà des alertes ignorées...
				if (isset($_SESSION['alert_ignore'])) {
					// ...et que l'alerte actuelle n'est pas encore dans la liste, on append
					 if (!in_array($id, $_SESSION['alert_ignore'])) {
						 $_SESSION['alert_ignore'][] = $id;
					 }
				}
				// sinon on initialise le tableau avec la valeur à ignorer
				else
					$_SESSION['alert_ignore'] = [$id];
			}

			echo json_encode([
				"action" => $action,
				"id" => $id
			]);
			exit;
		}
	}

	function doubleauthAction() {

		$this->_helper->layout->disableLayout();
		

		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$actuallink = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? "https" : "http") . "://$_SERVER[HTTP_HOST]/portail";

		$this->view->actuallink = $actuallink;

		$requete = "SELECT 	DblAuthent_Type AS Auth_Type
						  , DblAuthent_Code AS Auth_Code
						  , DblAuthen_Date  AS Auth_Date
						  , jos_email		AS Mail
						  , jos_name 		AS lastname
						  , jos_firstname 	AS firstname
					FROM ecommerce.utilisateur 
					WHERE jos_users_id = ".$_SESSION["jos_users_id"]."
					LIMIT 1";
		$user = $db->fetchRow($requete);

		$code_dblauth = $this->getRequest()->getPost('code_dblauth');
		
		if($user["Auth_Type"] == 1 && $_SESSION["nbrpassage"] != 1){
			$mail = new Zend_Mail('UTF-8');
			$mail->setBodyHtml('<i>Ceci est un message automatique, merci de ne pas y répondre.</i>
								<br/><br/>
								Bonjour '.$user["firstname"].' '.$user["lastname"].',
								<br/><br/>
								Voici le code de validation pour vous connecter à votre espace de gestion Proxima : <b>'.$user["Auth_Code"].'</b>.<br/>
								(Attention, ce code est valable pour une durée de 10 minutes. Au-delà, vous devrez renouveler votre identification ou bien cliquer sur le lien "Envoyer un nouveau code de validation".)
								<br/><br/>
								Si vous n\'êtes pas à l\'origine de cette demande, nous vous invitons à contacter votre administrateur Proxima ou notre service Support.
								<br/><br/>
								À bientôt sur votre espace de gestion<img src="https://pro.tutelleauquotidien.fr/img/logo-proxima.png" style="vertical-align: middle;height:40px;margin-left:5px;" title="Proxima"/>.
								<br/>Tutelle Au Quotidien')
					->setFrom('donotreply@tutelleauquotidien.fr', 'Tutelle au quotidien')
					->addTo($user["Mail"], $user["lastname"]." ".$user["firstname"])
					->setSubject('Votre connexion à Proxima - code de validation	')
					->send();
			$newDate = date("Y-m-d H:i");
			$delai = date("Y-m-d H:i", strtotime($newDate. ' +10 minutes')); 
			$sql = "UPDATE ecommerce.utilisateur SET DblAuthen_Date = '".$delai."' WHERE jos_users_id = ".$_SESSION["jos_users_id"]." LIMIT 1";
			$db->query($sql);
			$_SESSION["nbrpassage"] = 1;
		}

    	if ( $code_dblauth == $user["Auth_Code"])
		{ 
			$mtn = date("Y-m-d H:i");
			if($user["Auth_Date"]<$mtn){
			$newcode = rand(100000,999999);

			$sql = "UPDATE ecommerce.utilisateur 
					SET DblAuthent_Code = '".$newcode."' 
						,DblAuthen_DateConnexion = NOW()
					WHERE jos_users_id = ".$_SESSION["jos_users_id"]." LIMIT 1";
			$db->query($sql);
			return $this->view->error = "Le code d'authentification n'est plus valide.";
			}
			
			$currentPage = intval($this->getRequest()->getParam('page', 1));
			$currentPage = max($currentPage, 1); // page minimum : 1
			$this->view->currentPage = $currentPage;
			$limit = 5;
			$offset = ($currentPage - 1) * $limit;
			$requete = "SELECT * ".
						"FROM ecommerce.support_client s ".
						"LEFT JOIN ecommerce.compte_client c ON c.ccl_id=".$_SESSION["EGD"]["ClientId"]." ".
						"WHERE xType = 'news' ".
						"AND Published = 1 ".
						"AND (s.OptionsConcernees = '*' OR FIND_IN_SET(s.OptionsConcernees, c.Options) > 0) ".
						"ORDER BY Id DESC LIMIT $offset, $limit";
			$this->view->news = $db->fetchAll($requete);
			$this->view->username = $session->username;
			
			$newcode = rand(100000,999999);

			$sql = "UPDATE ecommerce.utilisateur 
					SET DblAuthen_DateConnexion = NOW()
					WHERE jos_users_id = ".$_SESSION["jos_users_id"]." LIMIT 1";
			$db->query($sql);
			$_SESSION["nbrpassage"] = 0;
			return $this->_redirect('/portail');
    	}
    	elseif($code_dblauth != $user["Auth_Code"] && $code_dblauth != null ) {
			return $this->view->error = "code d'authentification incorrect.";
		} 
    	

		// 	var_dump($user); die();

		// $code_dblauth = $this->getRequest()->getPost('code_dblauth');
		// if($code_dblauth != $_SESSION['alert_ignore'])
	}

	public function destroysessionAction()
	{
		$this->_helper->layout->disableLayout();
		session_destroy();
		$_SESSION =[];
		return $this->_redirect('/portail');
	}

	public function generecodeAction()
	{
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$newcode = rand(100000,999999);

		$sql = "UPDATE ecommerce.utilisateur 
				SET DblAuthent_Code = '".$newcode."' 
				WHERE jos_users_id = ".$_SESSION["jos_users_id"]." LIMIT 1";
		$db->query($sql);
	
		$requete = "SELECT 	DblAuthent_Type AS Auth_Type
						, DblAuthent_Code AS Auth_Code
						, DblAuthen_Date  AS Auth_Date
						, jos_email		AS Mail
						, jos_name 		AS lastname
						, jos_firstname 	AS firstname
				FROM ecommerce.utilisateur 
				WHERE jos_users_id = ".$_SESSION["jos_users_id"]."
				LIMIT 1";
		$user = $db->fetchRow($requete);

		$mail = new Zend_Mail('UTF-8');
			$mail->setBodyHtml('<i>Ceci est un message automatique, merci de ne pas y répondre.</i>
								<br/><br/>
								Bonjour '.$user["firstname"].' '.$user["lastname"].',
								<br/><br/>
								Voici le code de validation pour vous connecter à votre espace de gestion Proxima : <b>'.$user["Auth_Code"].'</b>.<br/>
								(Attention, ce code est valable pour une durée de 10 minutes. Au-delà, vous devrez renouveler votre identification ou bien cliquer sur le lien "Envoyer un nouveau code de validation".)
								<br/><br/>
								Si vous n\'êtes pas à l\'origine de cette demande, nous vous invitons à contacter votre administrateur Proxima ou notre service Support.
								<br/><br/>
								À bientôt sur votre espace de gestion<img src="https://pro.tutelleauquotidien.fr/img/logo-proxima.png" style="vertical-align: middle;height:40px;margin-left:5px;" title="Proxima"/>.
								<br/>Tutelle Au Quotidien')
					->setFrom('donotreply@tutelleauquotidien.fr', 'Tutelle au quotidien')
					->addTo($user["Mail"], $user["lastname"]." ".$user["firstname"])
					->setSubject('Votre connexion à Proxima - code de validation')
					->send();
			$newDate = date("Y-m-d H:i");
			$delai = date("Y-m-d H:i", strtotime($newDate. ' +10 minutes')); 
			$sql = "UPDATE ecommerce.utilisateur SET DblAuthen_Date = '".$delai."' WHERE jos_users_id = ".$_SESSION["jos_users_id"]." LIMIT 1";
			$db->query($sql);

			$_SESSION["flash"] = [
				"text" => "Un nouveau code vous a été envoyé.",
				"level" => "success"
			];

		return $this->_redirect('/portail/doubleauth');
	}
	
}
