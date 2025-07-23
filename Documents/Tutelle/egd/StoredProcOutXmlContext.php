<?php

/**
 * Classe permettant de stocker le contexte de sortie d'une P.S. sous forme de SimpleXmlElement.
 * Permet de récupérer plus facilement le code retour, ainsi que les paramêtres de contexte à passer au prochain écran.
 */
class StoredProcOutXmlContext
{

	/**
	 * Le logger de la classe.
	 */
	var $logger;

	/**
	 * Le contexte XML de sortie encapsulé en SimpleXmlElement.
	 */
	var $xmlElement;

	/**
	 * Définit comment le message de warning est nommé dans le xml de sortie.
	 */
	const OUTCTX_KEY_NAME__WARNING_MESSAGE = 'app_warning_message';

	/**
	 * Définit comment le message de warning est nommé dans la variable $_SESSION.
	 */
	const SESSION_KEY_NAME__WARNING_MESSAGE = 'from_outXmlCtx_warning_message';

	/**
	 * Définit comment le message d'erreur est nommé dans le xml de sortie.
	 */
	const OUTCTX_KEY_NAME__ERROR_MESSAGE = 'app_error_message';

	/**
	 * Définit comment le message d'erreur est nommé dans la variable $_SESSION.
	 */
	const SESSION_KEY_NAME__ERROR_MESSAGE = 'from_outXmlCtx_error_message';


	/**
	 * Définit le nom du paramêtre code retour dans le xml de sortie d'une procédure
	 */
	const CODE_RETOUR_OUTCTX_NAME = 'app_code_retour';

	/**
	 * Définit le nom de la balise représentant le nom du paramêtre
	 */
	const PARAM_NAME_OUTCTX_NAME = 'paramName';

	/**
	 * Définit le nom de la balise représentant la valeur du paramêtre
	 */
	const PARAM_VALUE_OUTCTX_NAME = 'paramValue';

	/**
	 * Définit le préfixe utilisé pour représenter un paramètre venant du contexte de sortie xml,
	 * paramètre étant destiné au traitement de ce contexte.
	 */
	const OUTCTX_APPLICATIF_PARAM_PREFIX = 'app_';

	/**
	 * Définit le préfixe utilisé pour représenter un paramètre venant du contexte de sortie xml,
	 * paramètre étant destiné à être passé à l'appel de la procédure suivante.
	 */
	/* GBA 20100402 modif du param ci-dessous - remplacement de ctx_ par ctx car un bug (mantis #4892) empeche de travailler avec des variables avec underscore donc on les retire
	et il faut pouvoir setter des variables de type ctxXXX et pas seulement ctx_XXX
	*/
	const OUTCTX_METIER_PARAM_PREFIX = 'ctx';

	public function __construct($xmlStream)
	{
		$this->logger = Zend_Registry::get("logger");
		//$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par __construct de StoredProcOutXmlContext");

		try
		{
			$this->xmlElement = new SimpleXMLElement($xmlStream);
		}
		catch (exception $e)
		{
			// TODO : gérer exception personnalisée ?
			throw new Exception("[StoredProcOutXmlContext->__construct] TODO : new Exception : Problème lors de l'appel au constructeur de StoredProcOutXmlContext.php : <br />: {$e->getMessage()}");
		}
	}

	//----------------------------------------------------------------
	//
	//					FONCTIONS PUBLIQUES
	//
	//----------------------------------------------------------------


	/**
	 * Méthode renvoyant la valeur du code retour de l'objet ContexteXml courant
	 * @return string : le code retour.
	 */
	public function getCodeRetourAsString()
	{
		//$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par getCodeRetour de StoredProcOutXmlContext");

		$codeRetour = $this->getParamValueByIdentifier(self::CODE_RETOUR_OUTCTX_NAME);

		//App_Debug::dump($codeRetour);
		if ($codeRetour)
		{
			// L'élément a été trouvé
			//App_Debug::dump($codeRetour[0][0], 'ceci est le code retour : ');

			return $codeRetour;
		} else
		{
			$this->logger->debug('Impossible d\'identifier le code retour.');
			// throw new CodeRetourNotFoundException
		}
	}

	/**
	 * Méthode renvoyant le message de warning s'il existe, null le cas échéant
	 * @return string : le message de warning à afficher à l'écran 'n+1'
	 */
	public function getWarningMessage()
	{
		//$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par getWarningMessage de StoredProcOutXmlContext");

		$warningMessage = $this->getParamValueByIdentifier(self::OUTCTX_KEY_NAME__WARNING_MESSAGE);
		//		App_Debug::dump($warningMessage, 'Le message warning courant : ');

		if ($warningMessage)
		{
			// L'élément a été trouvé
			return $warningMessage;
		} else
		{
			// Il n'y a pas de message de warning
			return;
		}
	}

	public function getErrorMessage()
	{
		//$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par getErrorMessage de StoredProcOutXmlContext");

		$errorMessage = $this->getParamValueByIdentifier(self::OUTCTX_KEY_NAME__ERROR_MESSAGE);

		if ($errorMessage)
		{
			// L'élément a été trouvé
			return $errorMessage;
		} else
		{
			// Il n'y a pas de message de warning
			return;
		}
	}

	/**
	 * Boucle sur tous les paramêtres contenus dans le xml de sortie
	 * et les met dans la session pour que l'écran suivant puisse les passer au SQL.
	 * Règle :
	 * 18/08/2008 :
	 * 		les paramètres préfixés par "app_" ne sont pas sauvegardés. Ils le sont spécifiquement si besoin. (ex: les messages d'erreur, warning)
	 * 		seuls les paramètres préfixés par "ctx_" le sont
	 */
	public function propagerParamsInSession()
	{
		//$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par propagerParamsInSession de StoredProcOutXmlContext");

		//----------------------------------
		// On met en session tous les paramêtres retournés par la P.S.
		//----------------------------------
		//App_Debug::dump($this->xmlElement, '[StoredProcOutXmlContext->propagerParamsInSession] $ctxAsSimpleXml->xmlElement : ');
		//App_Debug::dump($session, '[StoredProcOutXmlContext->propagerParamsInSession] Dump de la session avant sauv des param : ');
		$session = Zend_Registry::get('session');
		foreach ($this->xmlElement->param as $param)
		{
			//			$this->logger->debug('Un paramêtre de sortie a été trouvé, il faut le mettre en session : ' . $param->paramName . '<br />');
			//			App_Debug::dump($param);

			if (Util::startswith($param->paramName, self::OUTCTX_APPLICATIF_PARAM_PREFIX))
			{
				// ----------------------------------------
				// Ces paramètres ne sont pas à propager
				//                ----------------------

				$this->logger->debug('[StoredProcOutXmlContext->propagerParamsInSession] un param qui nest pas a propager a été trouvé : '.$param->paramName.'<br />');

			}
			else
			{
				// variables autorisées a être positionnées via les retours xml des PS
				$authorize = array('ActionName','FiltreName','DocumentId','RegleComptableId','id2update','ModeleId','BpId','DossierId','PersonneProtegeeId','ProcessName','FiltreName_sqlString','MultiId','ActionPrecedente');
				if ((Util::startswith($param->paramName, self::OUTCTX_METIER_PARAM_PREFIX)) || in_array($param->paramName, $authorize))
				{
					// ----------------------------------------
					// Ces paramètres sont à propager
					//                ---------------

					$this->logger->debug('[StoredProcOutXmlContext->propagerParamsInSession] un param qui EST a propager a été trouvé : '.$param->paramName.' et a pour valeur '.addslashes((string )$param->paramValue).'<br />');

					// TODO : gérer un namespace de session pour éviter que deux form s'écrasent leur paramêtre mutuellement
					// 		si l'utilsateur a plusieurs fenêtres d'ouvertes par exemple
					$session_param_Name = (string)$param->paramName;
					if (Util::endswith($param->paramName, '_sqlString'))
					{
						$this->logger->debug('1. _sqlString');
						$session->$session_param_Name = (string)$param->paramValue;
					}
					else
					{
						$this->logger->debug('2. PAS_sqlString');
						$session->$session_param_Name = addslashes((string)$param->paramValue);
					}
				} else
				{
					$this->logger->debug('[StoredProcOutXmlContext->propagerParamsInSession] un param qui nest pas encore prise en compte a été trouvé : '.$param->paramName.'<br />');
				}
			}

		}
		//App_Debug::dump($session, '[StoredProcOutXmlContext->propagerParamsInSession] Dump de la session après sauv des param : ');
	}


	//----------------------------------------------------------------
	//
	//					FONCTIONS PRIVÉES
	//
	//----------------------------------------------------------------


	/**
	 * Méthode renvoyant la valeur du paramêtre dont le nom est passé.
	 * Ex : soit le paramêtre d'entrée : 'warning_message'
	 * La valeur retourné sera :
	 * <param>
	 * 	<paramName>warning_message</paramName>
	 * 	<paramValue>Ce texte est retourné par cette méthode</paramValue>
	 * </param>
	 * Le nom des balises "paramName" et "paramValue" étant défini en constante de la présente classe.
	 */
	private function getParamValueByIdentifier($identifier)
	{
		//$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par getParamValueByIdentifier de StoredProcOutXmlContext");
		$paramXpath = "param/".self::PARAM_NAME_OUTCTX_NAME."[.='$identifier']/parent::*/".self::PARAM_VALUE_OUTCTX_NAME;
		$paramBalise = $this->xmlElement->xpath($paramXpath);

		if ($paramBalise)
		{
			$retour = array();
			foreach ($paramBalise as $erreur)
				$retour[] = (string)$erreur[0];
			return $retour;
		}
        else
			return;
	}


	//----------------------------------------------------------------
	//
	//		NOTIONS DE STOCKAGE DANS LA SESSION
	//
	//----------------------------------------------------------------

	/**
	 * Méthode à améliorer, mettre en session plutôt que dans le registre (débug).
	 */
	public function saveWarningMessage()
	{
		//$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par saveWarningMessage de StoredProcOutXmlContext");

		$this->saveWhatMessage(StoredProcOutXmlContext::SESSION_KEY_NAME__WARNING_MESSAGE, $this->getWarningMessage());
	}

	/**
	 * Ajoute le message d'erreur du contexte courant dans le tableau de message d'erreur en session
	 */
	public function saveErrorMessage()
	{
		//$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par saveErrorMessage de StoredProcOutXmlContext");

		$this->saveWhatMessage(StoredProcOutXmlContext::SESSION_KEY_NAME__ERROR_MESSAGE, $this->getErrorMessage());
	}

	/**
	 * Méthode générique.
	 * Stocke le $message dans le tableau $_SESSION[$arrayMessageKey] en l'ajoutant à la fin si ce tableau est non nul
	 */
	private function saveWhatMessage($arrayMessageKey, $message)
	{

		$session = Zend_Registry::get('session');
		if (isset($session->$arrayMessageKey) && is_array($session->$arrayMessageKey))
			$messagesArray = $session->$arrayMessageKey;
		else
			$messagesArray = array();
		$messagesArray[] = $message;

		// On met le tableau en session
		$session->$arrayMessageKey = $messagesArray;
		//App_Debug::dump($session->$arrayMessageKey, '$_SESSION["' . $arrayMessageKey . '"] après : ');

	}

	// PB : ces méthodes ne peuvent pas être accédées là où il faut, cad dans la vue après avoir affiché les messages en question.
	//	public function clearWarningMessage() {
	//		$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par clearWarningMessage de StoredProcOutXmlContext");
	//
	//		$this->clearWhatMessage('warning_msg');
	//	}
	//
	//	public function clearErrorMessage() {
	//		$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par clearErrorMessage de StoredProcOutXmlContext");
	//
	//		$this->clearWhatMessage('error_msg');
	//	}
	//
	//	/**
	//	 * Nettoie le tableau $session->$arrayMessageKey s'il existe
	//	 */
	//	private function clearWhatMessage($arrayMessageKey) {
	//		$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par clearWhatMessage de StoredProcOutXmlContext");
	//
	//		if (isset($session->$arrayMessageKey)) {
	//			unset($session->$arrayMessageKey);
	//		}
	//	}


}
