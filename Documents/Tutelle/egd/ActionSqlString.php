<?php

/**
 * Classe dont le rôle est de remplacer les requêtes SQL provenant du xml
 * avec les paramêtres issues de l'application, des formulaires, ...
 */
class ActionSqlString {
	
	/**
	 * Le logger de la classe.
	 */
	var $logger;
	
	var $sqlString;
	
	var $splite;
	
	var $name;
	
	var $sep;
	
	var $form;
	
	/**
	 * Préfixe utilisé pour identifier un paramêtre SQL dynamique à  remplacer par son équivalent provenant du formulaire posté
	 */
	const PREFIX_FIELD = 'FIELD_';
	
	/**
	 * Préfixe utilisé pour identifier un paramêtre SQL dynamique à remplacer par son équivalent provenant de la réponse du SQL de l'écran 'n-1'
	 */
	const PREFIX_OUTCTX = 'OUTCTX_';
	
	/**
	 * Préfixe utilisé pour identifier un paramêtre SQL dynamique à remplacer par son équivalent provenant de la session. Par exemple, un id de personne.
	 */
	const PREFIX_SES = 'SESSION_';
	
	const PREFIX_POST = 'POST_';
	
	public function __construct($sqlString, $sep, $form) {
		//$this->logger = Zend_Registry::get("logger");
    	//$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par __construct de class ActionSqlString");
		
		$this->sep = $sep;
		$this->form = $form;	// Pour pouvoir accéder aux données du formulaire
		
		$this->sqlString = $sqlString;
//		App_Debug::dump($sqlString, 'ActionSqlString->__construct : $sqlString vaut : ');
		
		// Mettre % à la place de %% dans le cadre d'une date
		$explode = explode("%%%",$sqlString);
		$chaineSQL = $sqlString;
		if(count($explode)>1)
		{
			$chaineSQL = "";
			for ($i=0;$i<count($explode);$i++)
			{
				$chaineSQL .= $explode[$i];
				if(!empty($explode[$i]) && $i != (count($explode)-1))
				{
					if($i%2==0)
					{
						$chaineSQL .= "#KLEE#%";
					}
					else
					{
						$chaineSQL .= "%#KLEE#";
					}
				}
			}
		}
		$chaineSQL = str_replace("%%", "#KLEE#", $chaineSQL);
		$splite = explode('%', $chaineSQL);
		
		$chaineSQL = str_replace("#KLEE#", "%", $splite);
		// Mots clés trouvés #inf# ou #sup# ou #et#?
		$chaineSQL = str_replace("#inf# ", "< ", $chaineSQL);
		$chaineSQL = str_replace("#sup# ", "> ", $chaineSQL);
		$chaineSQL = str_replace("#et#", "&", $chaineSQL);
		$this->splite = $chaineSQL;
		
		
		//Zend_debug::dump($this->splite );
//		App_Debug::dump($this->splite, 'ActionSqlString->__construct : $splite vaut : ');
	}
	
	/**
	 * Remplace les noms de variables par leurs valeurs
	 * Ex : %FIELD_nom% devient $form->getValue('nom')
	 * Renvoie $this pour possibilité de chaîner
	 */
	public function populate() {
		$session=Zend_Registry::get('session');
		//$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par populate de class ActionSqlString");
	
		//----------------------------------
		//
		//	EXEMPLE DE TRANSFORMATION ATTENDUE :
		//
		//----------------------------------
		
		//Avant remplacement												Après remplacement
		//array(9) {														array(9) {                                                    
		//  [0] => string(40) "call tut_creerDossier2_Mesure("      [0] => string(40) "call tut_creerDossier2_Mesure("
		//  [1] => string(13) "FIELD_nomJuge"                                 [1] => string(3) "'DEVAUX'"                                      
		//  [2] => string(2) ", "                                             [2] => string(2) ", "                                       
		//  [3] => string(16) "FIELD_prenomJuge"                              [3] => string(3) "'Sylvain'"                                      
		//  [4] => string(2) ", "                                             [4] => string(2) ", "                                       
		//  [5] => string(18) "FIELD_dateJugement"                            [5] => string(12) "'2008-08-13'"                            
		//  [6] => string(2) ", "                                             [6] => string(2) ", "                                       
		//  [7] => string(17) "OUTCTX_dossier_id"                             [7] => string(3) "537"                                      
		//  [8] => string(21) ", @xml); select @xml;"                         [8] => string(21) ", @xml); select @xml;"                   
		//}                                                                 }                                                             
		
//		App_Debug::dump($this->splite, '[ActionSqlString->populate] : $this->splite vaut avant remplacement : ');
		for ($i = 1 ; $i < count($this->splite) ; $i++) { // Utiliser à la place un filterIterator ?
		
			// Si la chaîne contient une variable à remplacer :
			//App_Debug::dump($this->splite[$i], 'ActionSqlString->populate : $this->splite[$i] vaut : ');
			

			
			//----------------------------------
			//
			//	REMPLACEMENT DES : %FIELD_inputName%
			//
			//----------------------------------
			if (Util::startswith($this->splite[$i], self::PREFIX_FIELD)) {
				
				$fieldName = substr($this->splite[$i], strlen(self::PREFIX_FIELD));
				
				//App_Debug::dump(null, 'on a trouvé un champ dyn. dans la chaîne : ' . $this->splite[$i] . ' et on va le remplacer par sa valeur : ' . $this->form->getValue($fieldName));
				
				//----------------------------------
				//	Remplacement du paramêtre par sa valeur
				//----------------------------------
				$value = $this->form->getValue($fieldName);
				
				//$value = addslashes($value);
				//$value = str_replace("'","\'",$value);
				
				if(!empty($value) || $value === '0')
				{
					$value = addslashes($value);
					$this->splite[$i] = '\'' . $value . '\'';
				}
				else
				{
					$this->splite[$i] = 'null';
				}
				// Cas du passage d'un tableau
				if($this->splite[$i] == "'Array'")
				{
					
					$tableau_recu = $this->form->getValue($fieldName);
					
					$valeur = '\'';
					for ($compte = 0; $compte<count($tableau_recu); $compte++)
					{
						$value = $tableau_recu[$compte];
						//$value = addslashes($value);
						$valeur .= $value;
						if($compte != (count($tableau_recu)-1))
						{
							$valeur .= ';';
						}
					}
					//$valeur .= '\', \';\'';
					$valeur .= '\'';
					//Zend_debug::dump($valeur);die();
					$this->splite[$i] = $valeur;
				}
				
			} else if (Util::startswith($this->splite[$i], self::PREFIX_OUTCTX)) {
				//----------------------------------
				//
				//	REMPLACEMENT DES : %OUTCTX_paramName%
				//
				//----------------------------------
				$previousProcedureParamName = substr($this->splite[$i], strlen(self::PREFIX_OUTCTX));
				$this->name = $previousProcedureParamName;
				$infoMbox = new MboxDebug(MboxDebug::TYPE_INFO, 'Remplacement d\'un paramètre venant de l\'écran précédant');
				$infoMbox->addLine( '[ActionSqlString->populate] $previousProcedureParamName vaut  = ' . $previousProcedureParamName)
						->render();
				
				// Vérification que le paramêtre attendu existe bien dans la session
				App_Debug::dump($session, 'La session au moment du populate vaut : ');
				$champ = StoredProcOutXmlContext::OUTCTX_METIER_PARAM_PREFIX . $previousProcedureParamName;
				
				if (isset($session->$champ)) {
					$this->splite[$i] = $session->$champ;
					
				} else {
					// TODO : gérer exception personnalisée ?
					throw new Exception('[ActionSqlString->populate] OutCtxParamInSessionNotFoundException. Le paramètre attendu était "'.$previousProcedureParamName.'"');
				}
				
			} 
			else if (Util::startswith($this->splite[$i], self::PREFIX_SES)) {
				//----------------------------------
				//
				//	REMPLACEMENT DES : %SES_paramName%
				//
				//----------------------------------
				$paramName = substr($this->splite[$i], strlen(self::PREFIX_SES));
				$logger = Zend_registry::get('logger');
				//Zend_debug::dump($this->splite);die("ok");
				//$logger->debug("paramName = ".$paramName);
				if (isset($session->$paramName)) { // y'aura t'il besoin d'un prefixe pour être sur que le param que l'on recupère est le bon ? id écran, code aléatoire ?
					$this->splite[$i] = $session->$paramName;
					
				} else {
					// TODO : gérer exception personnalisée ?
					throw new Exception('[ActionSqlString->populate] SesParamInSessionNotFoundException. Le paramètre attendu était " '.$paramName.' "');
				}
				
			} 
			else if (Util::startswith($this->splite[$i], self::PREFIX_POST)) {
				//----------------------------------
				//
				//	REMPLACEMENT DES : %POST_paramName%
				//
				//----------------------------------
				$paramName = substr($this->splite[$i], strlen(self::PREFIX_POST));
				$this->name = $paramName;
				//Zend_debug::dump(ContextsManager::getInstance()->getRequest()->getParam($paramName));die();
				$logger = Zend_registry::get('logger');
				//$logger->debug("paramname = ".$paramName);
				$post_paramName = ContextsManager::getInstance()->getRequest()->getParam($paramName,'');
				
				if (!empty($post_paramName)) { // y'aura t'il besoin d'un prefixe pour être sur que le param que l'on recupère est le bon ? id écran, code aléatoire ?
					$this->splite[$i] = $post_paramName;
					$session->$paramName = $post_paramName;
					
				} 
				else
				{
					$post_paramName = ContextsManager::getInstance()->getRequest()->getParam(base64_encode($paramName),'');
					if(empty($post_paramName)){
						$params = ContextsManager::getInstance()->getCurrentContext()->last()->getParams() ;
						$id = $params[base64_encode($paramName)] ; 
						//$logger->debug("ID post recupéré :".$id) ; 
						$post_paramName = base64_decode($id) ; 
						$this->splite[$i] =$post_paramName;
						$session->$paramName = $post_paramName ; 
					}
					else
					if (!empty($post_paramName)) { // y'aura t'il besoin d'un prefixe pour être sur que le param que l'on recupère est le bon ? id écran, code aléatoire ?
						$this->splite[$i] = base64_decode($post_paramName);
						$session->$paramName = base64_decode($post_paramName);
						
					} 
					else 
					{
						// TODO : gérer exception personnalisée ?
						throw new Exception('[ActionSqlString->populate] PostParamInSessionNotFoundException. Le paramètre attendu était " '.$paramName.' "');
					}
				}
				
			}
			else {
				
				// TODO : Gérer les autres cas (session, get, autres, etc...)
			}
			
		}
//		App_Debug::dump($this->splite, '[ActionSqlString->populate] : $this->splite vaut après remplacement : ');
	return $this;
	}
	
	/**
	 * Renvoie la chaîne sql concaténée.
	 */
	public function toString() {
		//$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par toString de class ActionSqlString");
		return implode('', $this->splite);
	}
	
}
