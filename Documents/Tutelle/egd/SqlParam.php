<?php

/**
 * Classe dont le rôle est de remplacer un paramètre de requête SQL provenant du xml par sa correspondance en session.
 * Le but est de répondre au cas d'édition d'un formulaire en popup avec un pré remplissage.
 * Le select de pré remplissage attends un id représenté sous la forme %SES_personne_id%.
 * La requête SQL "select nom from personne where id=%SES_personne_id%"
 * est donc à remplacer par :
 * "select nom from personne where id=4"
 * où $session->personne_id = 4
 */
class SqlParam {

	/**
	 * Le logger de la classe.
	 */
	var $logger;

	var $representation;

	var $value;

	/**
	 * Préfixe utilisé pour identifier un paramêtre SQL dynamique à  remplacer par son équivalent provenant du formulaire posté
	 */
	const PREFIX_FIELD = 'FIELD_';

	/**
	 * Préfixe utilisé pour identifier un paramêtre SQL dynamique à remplacer par son équivalent provenant de la réponse du SQL de l'écran 'n-1'
	 */
//	const PREFIX_OUTCTX = 'OUTCTX_';

	/**
	 * Préfixe utilisé pour identifier un paramêtre SQL dynamique à remplacer par son équivalent provenant de la session. Par exemple, un id de personne.
	 */
	const PREFIX_SES = 'SESSION_';
	const PREFIX_POST = 'POST_';


	public function __construct($representation) {
		// $representation vaut tout d'abord %SES_personne_id%
		//$this->logger = Zend_Registry::get("logger");
    	//$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par __construct de class SqlParam");

		$this->representation = substr($representation, 1, -1);
		// $representation vaut alors SES_personne_id
//		App_Debug::dump($this->representation, 'SqlParam->__construct : $representation vaut : ');


	}

	public function getValue($form=null)
	{
		$session=Zend_Registry::get('session');
		//$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par getValue de class SqlParam");
		if (Util::startswith($this->representation, self::PREFIX_SES))
		{
			$paramName = substr($this->representation, strlen(self::PREFIX_SES));
			$paramName64 = @base64_encode($paramName64);
//			App_Debug::dump($paramName, '$paramName : ');

			if (isset($session->$paramName))
			{
				$this->value = $session->$paramName;
			}
			else if (isset($session->$paramName64))
			{
				$this->value = $session->$paramName64;
			}
			else{
				// TODO : gérer exception personnalisée ?
				throw new Exception('[SqlParam->getValue] ParamInSessionNotFoundException. Le paramêtre attendu était " '.$paramName.' "');
			}
		}
		elseif (Util::startswith($this->representation, self::PREFIX_FIELD))
		{
			$fieldName = substr($this->representation, strlen(self::PREFIX_FIELD));

			//----------------------------------
			//	Remplacement du paramêtre par sa valeur
			//----------------------------------

			$this->value = $form->getValue($fieldName);

			if(empty($this->value))
			{
				throw new Exception('[SqlParam->getValue] ParamNotFoundException. Le paramètre attendu était " '.$paramName.' " pour '.$fieldName);
			}

		}
		elseif (Util::startswith($this->representation, self::PREFIX_POST))
		{
			$paramName = substr($this->representation, strlen(self::PREFIX_POST));

//			App_Debug::dump($paramName, '$paramName : ');
			$post_leparam = ContextsManager::getInstance()->getRequest()->getParam($paramName);
			$post_leparam64 = ContextsManager::getInstance()->getRequest()->getParam(base64_encode($paramName));


			if (isset($post_leparam))
			{
				//$session->$paramName=$_POST[$paramName];
				$this->value = $post_leparam;
			}
			elseif (isset($post_leparam64))
			{
				$this->value = base64_decode($post_leparam64);
			}
			else
			{
				// TODO : gérer exception personnalisée ?
				//
				throw new Exception('[SqlParam->getValue] ParamInSessionNotFoundException. Le paramêtre attendu était " '.$paramName.' "');
			}
		}

		return $this->value;
	}

	/**
	 * Renvoie la chaîne sql concaténée.
	 */
//	public function toString() {
//		$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par toString de class SqlParam");
//		return implode('', $this->splite);
//	}

}
