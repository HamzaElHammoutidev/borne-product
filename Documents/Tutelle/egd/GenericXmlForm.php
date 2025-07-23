<?php
class GenericXmlForm extends Zend_Form
{
  private $logger; 				// Le logger de la classe.
  public $dbConfig; 				// La portion de config de la base de données
  public $xmlConfig; 				// Toute la config xml (objet Zend_Config_Xml)
  public $xmlFormConfig; 			// La config xml du formulaire (Zend défaut)
  public $xmlFormConfigSql; 		// La config xml métier du formulaire (spécifique)
  public $xmlFormConfigLayout; 	// La config xml métier du layout du formulaire (spécifique)
  public $xmlPath; 				// Le chemin du fichier xml.
  public $xmlName; 				// Le nom du fichier xml.
  public $xmlSectionName;
  public $fluxXml; 				// Le flux xml représentant la config
  private $_urlParams; 			//Tableau des paramètres de l'url. Set à stocker les clés nom/valeur de paramètre à passer pour par exemple pre remplir des champs grÃ¢ce à des select SQL.
  public $xmlElement;

  /**
   * Un tableau associatif contenant une liste de lien téléchargeable.
   * test du 15/10/2008
   */
  public $liensArray = array();
  
  /**
   * Représente le nom de l'action cliquée.
   * Exemple : pour le bouton submitSauver, vaudra "Sauver"
   * Est renseignée par le contrÃ´leur au moment du post du formulaire.
   * Sert lors de l'appel à la prévalidation et validation SQL.
   */
  public $actionCliquee;
  
  /**
   * Défini le préfixe d'un bouton de soumission
   * Ex : submitAnnuler, submitSauver
   */
  public $submitButtonPrefix = 'submit';
  
  /**
   * Tableau stockant les éléments crées par le constructeur natifs.
   * On les isole, les supprimer du formulaire pour pouvoir les réajouter après pendant la mise en forme.
   * Le but est de pallier le problème rencontré avec l'ajout de displayGroup
   */
  public $elementsStorage;
  
  
  /**
   * Indique que ce formulaire est en édition par popup, et qu'au lieu d'appeler le BPM pour afficher l'écran suivant,
   * le layout de la popup devra :
   * 1Â° rafraichir la page parent appelant
   * 2Â° fermer la popup
   * Utilisation de test : fichePersonneForm et sa popup modifierPersonneForm
   */
  private $_isPopupEdition = false;
  
  public function setIsPopupEdition($isPopupEdition)
  {
    $this->_isPopupEdition = $isPopupEdition;
  }
  
  public function isPopupEdition()
  {
    return $this->_isPopupEdition;
  }
  
  
  public function __construct($xmlName, $xmlSectionName)
  {
    $appDir = Zend_Registry::get("appDir");
    $this->logger = Zend_Registry::get("logger");
    $session=Zend_Registry::get('session');
    //$config = new Zend_Config_Xml('../application/config/civiliteForm.xml', 'localhost');
    $xmlPath = $appDir . '/config/' . $xmlName . '.xml';
    
    try 
    {
      $config = new Zend_Config_Xml($xmlPath, $xmlSectionName);
                        
    }
    catch (Zend_Config_Exception  $e)
    {
      // ***********Cas ou le fichier n'existe pas . ****************** //
      $message = (string)$e->getMessage();
      
      $type = strpos($message,"The file");
      if ($type !== FALSE)
      {
        // Le nom de fichier passé en paramètre n'est pas un fichier XML.
        // Est-ce un fichier spécifique ?
        $db = Zend_Db_Table::getDefaultAdapter();
        $requete = "SELECT controller,rubrique FROM specifique WHERE nom_xml='$xmlName'";
        $resultat = $db->fetchAll($requete);
        if($resultat[0]['controller'])
        {
          $controller = $resultat[0]['controller'];
          $rubrique =  $resultat[0]['rubrique'];
          $array = array("donnees"=>"Le nouveau controller est ".$controller. "/La nouvelle action est ".$rubrique);
          $this->setErrors($array);
          return ("-1");
        }
        else
        {
          // Ce n'est pas un fichier spécifique donc :
          $type = strpos($message,"failed to load");
          if($type !== FALSE)
          {
            $this->logger->crit("Le fichier *** ". $xmlName ." *** n'a pas été trouvé !!");
            throw new Exception('<br><br> <b> >>>> Le fichier n\'existe pas !</b> <br><br>');
            
          }
          elseif(strpos($message,"Document is empty"))
          {
            $this->logger->crit("Le fichier *** ". $xmlName ." *** est vide !!");
            throw new Exception('<br><br> <b> >>>> Le fichier est vide !</b> <br><br>');
          }
          else
          {
            $this->logger->crit("Le fichier *** ". $xmlName ." *** a une erreur de syntaxe !!");
            throw new Exception('<br><br> <b> >>>> Il y a probablement une erreur de syntaxe dans le fichier !</b><b><br><br> >>>> Voici un extrait : </b><br><br>'.$message);
          }
        }
        
      }
          
      
    }
    //$this->addElementPrefixPath('App', 'App/');
    //$this->addElementPrefixPath('App_Form_Element', 'App/Form/Element/');
    $this->addPrefixPath('App_Form', 'App/Form');
    //$this->addPrefixPath('classes_Form_Element', 'classes/Form/Element', 'ELEMENT'); // FIXME : risque d'avoir des problèmes de compatibilité avec un hébergemen linux sensible à la casse pour le dossier 'classes'
    //$this->addPrefixPath('App', 'App');
    
    $this->addElementPrefixPath('My_', 'classes/');
    
    //$loader = $this->getPluginLoader('ELEMENT');
    //App_Debug::dump($loader, '[Form]$loader["ELEMENT"] ne devrait pas être vide ? : ');
        
    // Vérification du type demandé : on regarde si ce n'est pas un tableau que l'on demande de créer:
    if(isset($config->user->formConfig->elements->nomComplet->type) && $config->user->formConfig->elements->nomComplet->type == "table")
    {
      //parent :: __construct($config->user->formConfig);
    }
    else
    {
      parent :: __construct($config->user->formConfig);
    }
    
    $this->xmlConfig = $config;
    
    $this->xmlPath = $xmlPath;
    $this->xmlName = $xmlName;
    $this->xmlSectionName = $xmlSectionName;

    // Lit un fichier, et le place dans une chaine
    $handle = fopen($xmlPath, "r");
    $xmlstr = fread($handle, filesize($xmlPath));
    fclose($handle);
    
    // DKH 25/09/2023: 
     $db = Zend_Db_Table::getDefaultAdapter();
     $keysArray[] = [];
     foreach ($_SESSION["EGD"] as $key => $value) {
          $keysArray[] = $key;
      }
      if (preg_match_all('/@###PRE_XML_IF(.*?)@###PRE_XML_END_IF ###@/s', $xmlstr, $matches)) {  
          foreach ($matches[0] as $content) {
              preg_match_all('/condition ="(.*?)"/s', $content, $condition_match);
              $condition = $condition_match[1];
              $nbrConditions = count($condition); // condition de IF et celles de ELSEIF s'elles existents 
              $elseExiste = false;
              $exprR = '/@###PRE_XML_IF.*?###@(.*?)';
              for($i=0; $i<$nbrConditions-1; $i++){
                  $exprR = $exprR.'@###PRE_XML_ELSE_IF.*?###@(.*?)';
              }
              if(strpos($content, '@###PRE_XML_ELSE###@') || strpos($content, '@###PRE_XML_ELSE ###@')) 
              {
                $elseExiste = true;
                $exprR = $exprR.'@###PRE_XML_ELSE.*?###@(.*?)@###PRE_XML_END_IF ###@/s';
              }
              else{
                $exprR = $exprR.'@###PRE_XML_END_IF ###@/s';
              }
              preg_match_all($exprR, $content, $content_match);
              $contenu = "";
              for($i=0; $i<$nbrConditions; $i++){
                $paramSqlValide=true;
                // Rechercher la variable de session s'elle est citée dans la condition
                preg_match_all('/%SESSION_([^%]+)%/', $condition[$i], $sql_match);
                //print_r($keysArray);die;
                foreach($sql_match[1] as $sqlParam){
                  if(in_array($sqlParam, $keysArray)) {
                    $condition[$i] = str_replace('%SESSION_'.$sqlParam.'%', $_SESSION["EGD"][$sqlParam], $condition[$i]);
                  }
                  else{
                    $this->logger->crit("Le paramettre %SESSION_".$sqlParam."% dans une des requêtes de traitement PRE_XML_IF n'existe pas !");
                    $paramSqlValide=false;
                    break;
                  }
                }
                // Rechercher la variable POST s'elle est citée dans la condition
                preg_match_all('/%POST_([^%]+)%/', $condition[$i], $sql_match);
                foreach($sql_match[1] as $sqlParam){
                  $post_name = ContextsManager::getInstance()->getRequest()->getParam($sqlParam,'');
                  if($post_name !== '') {
                    $condition[$i] = str_replace('%POST_'.$sqlParam.'%', $post_name, $condition[$i]);
                  }
                  else{
                    $this->logger->crit("Le paramettre %POST_".$sqlParam."% dans une des requêtes de traitement PRE_XML_IF n'existe pas !");
                    $paramSqlValide=false;
                    break;
                  }
                }

                if($paramSqlValide){
                  $sql = $condition[$i]; 
                  $resultat = $db->fetchAll($sql);
                  if (count($resultat)==1 && count($resultat[0])==1) {
                    if($resultat[0][key($resultat[0])]>0){ 
                        $contenu = $content_match[$i+1][0];
                        break;
                    } 
                  }
                  else{
                    throw new Exception("La requête << ".$sql." >> fournie dans une des conditions PRE_XML_IF ne respecte pas la forme de d'une valeur de retour bouléanne !");
                  }
                }
              }
              if($contenu == "" && $elseExiste) $contenu = $content_match[count($content_match)-1][0];							
              $xmlstr = str_replace($content, $contenu, $xmlstr);
          }
      }

    //FIN DKH
    
    // DKH 02/07/2024: Solution provisoire pour masquer un bouton submit s'il est retiré par un traitement xml dynamique
    if(!preg_match('/<elements>.*?<submitAnnuler>.*?<\/elements>/s', $xmlstr)) $this->removeElement('submitAnnuler');
    if(!preg_match('/<elements>.*?<submitSauver>.*?<\/elements>/s', $xmlstr)) $this->removeElement('submitSauver');
    if(!preg_match('/<elements>.*?<submitValider>.*?<\/elements>/s', $xmlstr)) $this->removeElement('submitValider');
    // FIN DKH

    $this->fluxXml = $xmlstr;
    
    $this->xmlElement = new SimpleXMLElementExtended($xmlstr);

    $passageSession = $this->xmlElement->localhost->user->passageSession;
    if($passageSession)
    {
      $nomVariableSession = (string)$passageSession->nom;
      $arrayDonnee = explode(",",$nomVariableSession);
      $nombreOccurenceDonnee = count($arrayDonnee);

      $valeurVariableSession = (string)$passageSession->valeur;
      $arrayValeur = explode(",",$valeurVariableSession);
      $nombreOccurenceValeur = count($arrayValeur);
      
      if($nombreOccurenceDonnee != $nombreOccurenceValeur)
      {
        throw new Exception('Passage de paramètres en session : le nombre de noms ('.$nombreOccurenceDonnee.') diffère du nombre de valeurs ('.$nombreOccurenceValeur.').');
      }
      
      elseif(!empty($nomVariableSession))
      {
        for($i = 0; $i < $nombreOccurenceValeur; $i++)
        {
          $actionSqlString = new ActionSqlString($arrayValeur[$i], '%', $this);
          $donnee = $actionSqlString->populate()->toString();
          $nomDonnee = $arrayDonnee[$i];
          $session->$nomDonnee = $donnee;
        }
      }
    }
    $this->xmlFormConfig = $this->xmlElement->localhost->user->formConfig;
    $this->xmlFormConfigSql = $this->xmlElement->localhost->user->formConfigSql;
    $this->xmlFormConfigLayout = $this->xmlElement->localhost->user->formConfigLayout;
                
    //------------------------------------
    //	Récupération de la config de la base de données
    //------------------------------------
    $registry = Zend_Registry::getInstance();
    $this->dbConfig = $registry->get('dbConfig');
    


    //------------------------------------
    //	Ajoute un suffix aux input submit
    //	Permet de savoir si le formulaire COURANT est posté, et non pas le précédente par ex (car count($_POST) vaudra true dans les 2 cas)
    //------------------------------------
    $submitElements = $this->getElementsSubmit();
    foreach ($submitElements as $submitElement) {
      $submitElement->setName($submitElement->getName() . '_' . $this->getId());
    }
    
    //------------------------------------
    // Traduction des messages d'erreur
    //------------------------------------
    // La traduction des messages est gérée dans le bootstrap.
    // Si un translator est placé dans le registre, Zend_Form l'utilise par défaut.
    
    foreach($this->getElements() as $champ) 
    {
      $filters = $champ->getFilters();
    }
  }
  
  /**
   * Méthode qui initialise les valeurs par défaut.
   */
  public function setDefaultValues()
  {
    $this->alimenteListesReference(); 	//	Alimentation des listes de référence
    $this->alimenteListesLiens(); 		//	Alimentation des liens (à améliorer)
    $this->alimenteChampsTexte();		//	Alimentation des champs texte
    $this->alimenteSessionJavascript(); //     Alimentation variable de session pour Javascript
    //$this->setSelectDefaultValues(); 	// A faire marcher, à tester,etc...
  }
  
    /**
     * Load the default decorators
     * 29/09/2008
     * TODO : surcharger cette méthode ou gérer les decorators ailleurs ?
     * 15/10/2008
     * On définit un ViewScript qui gère tout le formulaire
     * 
     * @return void
     */
    public function loadDefaultDecorators()
    {
      //parent::loadDefaultDecorators();
    
      $this->setDecorators(array(array('ViewScript', array(
        'viewScript' => '_genericXmlForm.phtml',
        'desOptionsSupplementaires'      => 'cssClasse Autre'
    ))));
    }

  /**
   * Méthode utilitaire pour récupérer tous les input de type submit du formulaire
   */
  public function getElementsSubmit()
    {
     $elements = $this->getElements();
     $elementsSubmit = array();
     foreach($elements as $element) {
      if ($element instanceof Zend_Form_Element_Submit) {
        $elementsSubmit[] = $element;
      }
     }
     return $elementsSubmit;
    }
  
  
    /**
     * Render form
     * Surcharge de la méthode render(...)
     * N'a pas (encore) d'interêt. A été créé pour mettre en entête le bloc des messages d'erreur.
     * 
     * @param  Zend_View_Interface $view 
     * @return string
     */
    public function render(Zend_View_Interface $view = null)
    {
    $content = parent::render($view);
    return '<div class="englobeFormulaire">' . $content . '</div>';
    }
    
  public function alimenteSessionJavascript()
  {
    $session=Zend_Registry::get('session');
        $logger = Zend_Registry::get('logger');
    // Si il n'y a pas de liste de références trouvées dans le xml, on sort :
    if (!isset($this->xmlFormConfigSql->defaultValues->sessionJavascript)) 
    {
            //$logger->debug('[ALIMENTE SESSION JAVASCRIPT]: sessionJS = none');
      return;
    }
    foreach ($this->xmlFormConfigSql->defaultValues->sessionJavascript as $champ) 
    {
      $nombreDeVariable = (int)$champ->getAttribute("nombre");
      
      if($nombreDeVariable==NULL||$nombreDeVariable=="" )
      { 
        $nombreDeVariable = 1;
      }
      for($i=0;$i<$nombreDeVariable;$i++)
      {
        $nomSession = $champ->nomSession[$i];
        $nomVariableSession = (string)$nomSession->getAttribute("nom");
        
        $requeteSQL = (string)$nomSession->sql;
        $jsBase = (string)$nomSession->jsBase;
        $res = $this->executeSqlQuery($requeteSQL);
             
                //$logger->debug('[ALIMENTE SESSION JAVASCRIPT]: requeteSQL = ' . $requeteSQL . ' jsBase = ' + $jsBase);
        
        $array_sup = array();
        
        //while($entreeReference = mysqli_fetch_array($res,MYSQLI_ASSOC))
        //20221107 migration PHP8
        while($resultat = mysqli_fetch_array($res,MYSQLI_ASSOC))
        {
          $array_inf = array();
          $array_inf['ID'] = $resultat['ID'];
          $array_inf['IDCOMPARAISON'] = $resultat['IDCOMPARAISON'];
          $array_inf['LIBELLE'] = $resultat['LIBELLE'];
          $array_sup[] = $array_inf;
          if(!empty($jsBase))
          {
            // Préparation d'un tableau en vue d'un javascript
            if(empty($session->js_preremplissage))
            {
              $session->js_preremplissage = array();
              $position = 0;
            }	
            else
            {
              $position=count($session->js_preremplissage);
            }
            
            // Recherche du champ permettant la comparaison:
            foreach($resultat AS $cle=>$valeur)
            {
              $pos = strpos($cle, 'JsBase_Compare');
              if ($pos !== false)
              {
                $idComparaison = $valeur;
              }
            }
            foreach($resultat AS $cle=>$valeur)
            {
              $pos = strpos($cle, '_input');
              if ($pos !== false)
              {
                $cle = str_replace('_input','',$cle);
                $session->js_preremplissage[$jsBase][$idComparaison][$cle] = $valeur; 
              }
              
            }
          }
        }
        
        $session->$nomVariableSession = $array_sup;
      }
      //unset($session->selectEssai);
    }
  }
  
  /**
   * Méthode appelée après la construction du formulaire 
   * Récupère toutes les requêtes SQL à un certain endroit de la config XML
   * Joue ces requêtes et affecte les résultats dans les champs correspondants du formulaire. 
   */
  public function alimenteListesReference() 
  {
    $session=Zend_Registry::get('session');
        $logger = Zend_Registry::get('logger');
        //$logger->debug('[ALIMENTE LISTES REFERENCE]: listeRef = ' . isset($this->xmlFormConfigSql->defaultValues->listesReference));
    // Si il n'y a pas de liste de références trouvées dans le xml, on sort :
    if (! isset($this->xmlFormConfigSql->defaultValues->listesReference)) {
      //$logger->debug('[ALIMENTE LISTES REFERENCE]: listeRef = none');
      return;
    }
    
    foreach ($this->xmlFormConfigSql->defaultValues->listesReference->children() as $champ)
    {
      $sql = $champ->sql;
            //$logger->debug('[ALIMENTE LISTES REFERENCE]: sql = ' . $sql);
      // on envoie la requête
      $res = $this->executeSqlQuery($sql);
      
      $valueMap = array();
      $checked = array();
      $i = 0;
      $group = "";
      $ancien_group = "";
      $tableau = array();
      
      // Est-ce une liste déroulante en vue d'un Javascript?
      $jsBase = (string)$champ->jsBase;
           // $logger->debug('[ALIMENTE LISTES REFERENCE]: jsbase = ' . $jsBase);
      while($entreeReference = mysqli_fetch_array($res,MYSQLI_ASSOC)) 
      {
        // on affiche les informations de l'enregistrement en cours
        //$valueMap[$entreeReference[(string)$champ->valueCol]] = $entreeReference[(string)$champ->labelCol];
        
        // Version avec l'encodage corrigé
        //ISO-8859-1
        //UTF-8
        //$valueMap[$entreeReference[(string)$champ->valueCol]] = Util::decodeString($entreeReference[(string)$champ->labelCol]);
                                
        if(!empty($champ->group))
        {
          $group = $entreeReference[(string)$champ->group];
          
          if(($group != $ancien_group) && !empty($ancien_group))
          {
            $valueMap[$ancien_group] = $tableau;
            $tableau = array();
          }
          $tableau[$entreeReference[(string)$champ->valueCol]] = $entreeReference[(string)$champ->labelCol];
          $ancien_group = $group;
          
        }
        else
        {
          $valueMap[$entreeReference[(string)$champ->valueCol]] = $entreeReference[(string)$champ->labelCol];
                                        //$valueMap.setattrib('class','toto');
                                        //print_r('<pre>' . $valueMap[$entreeReference[(string)$champ->valueCol]] . '</pre>');
        }
        
        if(!empty($jsBase))
        {
          // Préparation d'un tableau en vue d'un javascript
          //unset($session->js_preremplissage);
          if(empty($session->js_preremplissage))
          {
            $session->js_preremplissage = array();
            $position = 0;
          }	
          else
          {
            $position=count($session->js_preremplissage);
          }
          
          // Recherche du champ permettant la comparaison:
          foreach($entreeReference AS $cle=>$valeur)
          {
                                            $pos = strpos($cle, 'JsBase_Compare');
            if ($pos !== false)
            {
              $idComparaison = $valeur;
            }
          }
          foreach($entreeReference AS $cle=>$valeur)
          {
            $pos = strpos($cle, '_input');
            if ($pos !== false)
            {
              $cle = str_replace('_input','',$cle);
              $session->js_preremplissage[$jsBase][$idComparaison][$cle] = $valeur; 
            }
          }
        }
                
        //Si l'on a un champ "checkCol" alors on regarde sa valeur. Si elle est à un: on ajoute au tableau des valeurs à checker !
        if(isset($entreeReference[(string)$champ->checkCol]) && $entreeReference[(string)$champ->checkCol] === '1')
        {
          $checked[] = $entreeReference[(string)$champ->valueCol];
        }
      }
      if(!empty($tableau) && !empty($group))
      {
        $valueMap[$group] = $tableau;
      }
      if (isset($this->_elements[$champ->getName()])) 
      {
                                //echo $champ->getName();
        $this->_elements[$champ->getName()]->setMultiOptions($valueMap);
        $this->_elements[$champ->getName()]->setValue($checked);
                                //$this->_elements[$champ->getName()]->setAttrib('class','toto');
        
      }
      else
      {
      // TODO : gérer exception personnalisée ?
      throw new Exception('[GenericXmlForm->executeAction] TODO : new Warning : on essaye de setter des multiOptions à un input qui n\'existe pas : input en question est :  ' . $champ->getName());
      }
    }
    
  }
  
  /**
   * 15/10/2008 : idée de fonction pour simuler des liens à afficher dans un formulaire
   * Méthode appelée après la construction du formulaire 
   * Récupère toutes les requêtes SQL à un certain endroit de la config XML
   * Joue ces requêtes et affecte les résultats dans un tableau associatif de liens
   * id du tableau : l'id du groupement de liens
   * valeurs : les liens 
   */
  public function alimenteListesLiens() {
    
    $logger = Zend_Registry::get('logger');
       // $logger->debug('[ALIMENTE LISTES LIENS]: liens = ' . isset($this->xmlFormConfigSql->liens));
    if (isset($this->xmlFormConfigSql->liens))
    {
     // $logger->debug('[ALIMENTE LISTES LIENS]: liens = false');
      foreach ($this->xmlFormConfigSql->liens->children() as $lien)
      {
        
        $id = (string)$lien->getAttribute('id');
        
        $sql = $lien->sql;
        if(!empty($sql))
        {
          // on envoie la requête
          $res = $this->executeSqlQuery($sql);
          $tableau_liste = array();
          
          
          while($entreeReference = mysqli_fetch_array($res,MYSQLI_ASSOC)) 
          {
            // on affiche les informations de l'enregistrement en cours
            //$valueMap[$entreeReference[(string)$champ->valueCol]] = $entreeReference[(string)$champ->labelCol];
            
            // Version avec l'encodage corrigé
            //ISO-8859-1
            //UTF-8
            $array = array();
            foreach($entreeReference as $cle=>$valeur)
            {
            //$cle = $entreeReference[(string)$lien->valueCol];
            //$valeur = Util::decodeString($entreeReference[(string)$lien->labelCol]);
            
              $array[$cle] =$valeur;
            }
            $tableau_liste[] = $array;

          }
          $this->liensArray[$id] = $tableau_liste;
          
        }
        else
        {
        
          // Temporaire, pour simplier, on définit les liens en dur dans le xml dans un premier temps :
          $xpathFormule = 'liens/lien';
          $xpathResult = $lien->xpath($xpathFormule);
          $lienDeCeGroupement = array();
          foreach($xpathResult as $result) {
            $lienConfig = array("href" => (string)$result[0]->getAttribute('href'),
                      "title" => (string)$result[0]->getAttribute('title'),
                      "filename" => (string)$result[0]->getAttribute('filename'));
            array_push($lienDeCeGroupement, $lienConfig);
          }
          $this->liensArray[(string)$lien[0]->getAttribute('id')] = $lienDeCeGroupement;
        }
      }
    }
  }
  
  /**
   * Méthode renvoyant l'éventuelle phrase SQL d'insert
   */
  private function getInsertSQL()
  {
    return $this->xmlFormConfigSql->insert->sql;
  }
  
  /**
   * Execute l'action SQL associée au type d'action : '<prevalidation>'
   * @var $actionName Le nom du bouton submit cliqué
   * @return StoredProcOutXmlContext Le xml de sortie de la P.S. 
   */
  public function executePrevalidate($actionName)
  {
    // TODO : faire return
    return $this->executeAction($actionName, "prevalidation");
  }

  /**
   * Execute l'action SQL associée au type d'action : '<validation>'
   * @var $actionName Le nom du bouton submit cliqué
   * @return StoredProcOutXmlContext Le xml de sortie de la P.S. 
   */
  public function executeValidate($actionName)
  {
    
    // TODO : faire return
    return $this->executeAction($actionName, "validation");
  }

  public function hasSqlPreval($actionCLiquee)
  {
    return $this->hasSql($actionCLiquee, 'prevalidation');
  }

  public function hasSqlVal($actionCLiquee)
  {
    return $this->hasSql($actionCLiquee, 'validation');
  }

  /**
   * Renvoie true si il y a du sql associé au type d'action et au bouton cliqué.
   */
  private function hasSql($actionName, $actionType)
  {
    $sql = $this->getSql($actionName, $actionType);
    if (!empty($sql) && !empty($sql[0]))
    {
      return true;
    }
    return false;
  }
  
  /**
   * Permet de récupérer le SQL associé au type d'action, et au bouton cliqué.
   * Ex : name:Sauver + type:prevalidation 
   */
  private function getSql($actionName, $actionType)
  {
    $sql = $this->xmlFormConfigSql->actions->{$this->submitButtonPrefix . $actionName}->$actionType->sql;
    // echo '<pre>';
    // var_dump($this->xmlFormConfigSql->actions);die;
    $this->logger->debug('[GENERICXMLFORM]: [GenericXmlForm->getSql] renvoie :  : ' . Util::var_dump2string($sql));
    
    return $sql;
  }
  
  /**
   * Execute le code associé à l'action passée
   * @var $actionType : vaut 'validation', ou bien 'prevalidation'
   * @var $actionName : le bouton sur lequel on a cliqué. (ex : 'Sauver' pour un input 'submitSauver')
   * @return StoredProcOutXmlContext Le xml de sortie de la P.S. 
   */
  private function executeAction($actionName, $actionType) {
    $this->logger->debug('[GENERICXMLFORM]: fonction appelée : executeAction(' . $actionName .', ' . $actionType .')');
    $sql = $this->getSql($actionName, $actionType);
    
    
    // Si il y a du code sql associé à la prévalidation / validation, On l'exécute, sinon, on sort
    if ($sql != '')
    {
      // On transforme la requête SQL avec les données
      $actionSqlString = new ActionSqlString($sql, '%', $this);
      $sql = $actionSqlString->populate()->toString();
      //$sql = utf8_encode($sql);
      
      // On exécute la requête SQL
      $ctxAsXml = $this->executeSqlStoredProcedure($sql);
      $this->logger->debug('[GENERICXMLFORM]: Le contexte xml de sortie vaut :  :  : ' . Util::var_dump2string($ctxAsXml));
      
          if (!empty($ctxAsXml)) 
      {
            
              try {
                $ctxAsSimpleXml = new StoredProcOutXmlContext($ctxAsXml);
                            if ($ctxAsSimpleXml->xmlElement instanceof SimpleXMLElement)
          {
            // Si le xml de sortie de la proc stock est valide syntaxiquement
            // On le renvoie, ce qui va permettre d'extraire:
            //	. le code retour
            //	. les paramètres de contexte
            
            //----------------------------------------------
            //	SAUVEGARDE DES PARAMETRES EN SESSION
            //----------------------------------------------
            $ctxAsSimpleXml->propagerParamsInSession();
            return $ctxAsSimpleXml;
          }
          else
          {
            $this->logger->err('Le xml de sortie de la P.S. n\' est pas valide : ' . $ctxAsSimpleXml);
          }

                
              }
        catch (Zend_Exception $e)
        {
                  throw new Zend_Exception("Impossible de parser le contexte de sortie de la P.S. en SimpleXmlElement '$ctxAsXml': {$e->getMessage()}");
              }
          }
      else
      {
        // TODO : gérer exception personnalisée ?
        throw new Exception('[GenericXmlForm->executeAction] TODO : new Exception : Pb de format de retour de la P.S. : $ctxAsXml = ' . $ctxAsXml);
          }
      
    }
    else
    {
      // retour d'un code retour particulier pour indiquer qu'il n'y avait pas de SQL ?
      return;
    }
    
  }
  
  /**
   * Ouvre une connection à la base.
   * Execute la requête.
   * Retourne l'objet resource
   */
  public function executeSqlQuery($sql)
  {


  /*	try {
      $conn = new PDO("mysql:host=".$this->dbConfig->db->params->host.";dbname=".$this->dbConfig->db->params->dbname.", ".$this->dbConfig->db->params->username, $this->dbConfig->db->params->password);
      // set the PDO error mode to exception
      $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
      echo "Connected successfully";

      $sql = $actionSqlString->populate()->toString();
      //Zend_debug::dump($sql);
      $this->logger->debug('[GENERICXMLFORM]: Une requête SQL est lancée : ' . $sql . "\n");
      $sql = $conn->query($sql);
      while ($donnees = $sql->fetch()) {
        var_dump($donnees);
      }
      $sql->closeCursor();
      } catch(PDOException $e) {
      echo "Connection failed: " . $e->getMessage();
      }
*/
// echo '<pre>';
// var_dump($this->dbConfig->resources->db->params->host,
// $this->dbConfig->resources->db->params->username,
// $this->dbConfig->resources->db->params->password);die;

    //on se connecte à MySQL
    $db = mysqli_connect($this->dbConfig->db->params->host,
    $this->dbConfig->db->params->username,
    $this->dbConfig->db->params->password);
    

    // echo '<pre>';
    // var_dump($this->dbConfig->resources->db->params->dbname,$db);die;

    // on sélectionne la base
    // mysqli_select_db($this->dbConfig->resources->db->params->dbname,$db);
    mysqli_select_db($db,$this->dbConfig->db->params->dbname) or die(mysqli_error($this->dbConfig->resources->db->params->dbname,$db));


    
    // on envoie la requête
    $db->set_charset("utf8mb4");
    
    //mysql_query("SET character_set_results = 'UTF8';");
    // Plus d'appels de log en BDD !
    $actionSqlString = new ActionSqlString($sql, '%', $this);
      
    $sql = $actionSqlString->populate()->toString();
    //Zend_debug::dump($sql);
    $this->logger->debug('[GENERICXMLFORM]: Une requête SQL est lancée : ' . $sql . "\n");
    $res =  $db->query($sql);
    if(mysqli_error($db) != NULL)
    {	
      $this->logger->debug("[GENERICXMLFORM]: Erreur dans une requete sql via GenricXmlForm::executeSqlQuery :".mysqli_error($db)) ; 
      die('Fonction indisponible');	
    }
    
    // on ferme la connexion à mysql
    mysqli_close($db);
    
    
    return $res;
  }
  
  /**
   * Ouvre une connection à la base.
   * Execute la procédure stockée.
   * @return string Le contexte de sortie de la PS au format xml
   */
  private function executeSqlStoredProcedure($sql) 
  {
    $mysqli = new mysqli($this->dbConfig->db->params->host,
              $this->dbConfig->db->params->username,
              $this->dbConfig->db->params->password,
              $this->dbConfig->db->params->dbname) or die ('Error connecting to mysql: ' . mysqli_error($db));
        
    //$res = $mysqli->multi_query( "CALL app_test('test de récupération de OUT', @code, @xml); SELECT @code, @xml;" );
    $this->logger->debug('[GENERICXMLFORM]: Exécution d\'une requête SQL : ' . $sql);
    //encodage en UTF8 
    $requeteInit="SET NAMES UTF8;";
    $mysqli->query($requeteInit);
    /*$requeteInit="SET character_set_results = 'UTF8'";
    $mysqli->multi_query($requeteInit);*/
    $res = $mysqli->multi_query($sql);
    
    // On part du principe qu'une procédure stockée n'a qu'un paramètre OUT, formaté en xml : 
    //<xml><param><param-name>code_retour</param-name><param-value>Ceci est un code retour</param-value></param><param><param-name>dossier_id</param-name><param-value>123321</param-value></param></xml>
    // Format au 18/08/2008 :
    //<xml><param><paramName>app_code_retour</paramName><paramValue>002</paramValue></param><param><paramName>app_error_message</paramName><paramValue>Erreur SQL, veuillez choisir une nationalité</paramValue></param><param><paramName>ctx_dossier_id</paramName><paramValue>481</paramValue></param></xml>
    if( $res ) {
      $results = 0;
      do {
        // Explication : (par convention du projet TUTELLE, ie une P.S. renvoie 1 OUT qui est le xml)
        // La multi query effectuée est :
        // 1° un appel à la procÃédure stockée : ne renvoie rien
        // 2° un appel au select pour récupérer le OUT de la proc stock.
        //
        // donc le premier passage $mysqli->store_result() vaut FALSE
        // au deuxième passage $mysqli->store_result() vaut TRUE, et sa valeur est le contexte XML de sortie de la proc. stock.
        
        if ($result = $mysqli->store_result())
        {
          // Fonctionnement en sachant que seul du xml est retourné
          $xml = $result->fetch_row(); //$xml est un tableau, $xml[0] est le flux xml
          $result->free();
          $this->logger->debug('[GENERICXMLFORM]: un sql a été trouvé: $xml[0] : ' . $xml[0]);
        }
      } while($mysqli->next_result());
    } 
    else 
    {
      $this->logger->err("La requete SQL a echoue L'erreur est la suivante : \n ----->".$mysqli->error);
      if($this->isPopupEdition())
      {
        echo '<script type="text/javascript">window.close();alert("Une erreur est survenue: l\'enregistrement n\'a pas eu lieu.");</script>';
        die();
      }
      else
        throw new Exception('Une erreur est survenue: l\'enregistrement n\'a pas eu lieu.');
    }
    $mysqli->close();
    
    if (empty($xml))
    {
      $this->logger->err('TODO : throw new NoOutXmlContextGivenByStoredProcedureException...');
      die();
    }
    
    //return utf8_decode($xml[0]);
    // On ne peut pas convertir tout de suite ce qui provient de la base, car sinon le parseur de SimpleXml nous dit :
    // Exception : Input is not proper UTF-8
    
    return $xml[0];
  }
  
    
  /**
   * Journalisation d'un appel SQL 
   */
  private function logSqlQuery($sql)
  {
    $sql4log = $sql;
    
    //----------------------------------
    // Journalisation en BASE
    //----------------------------------
    
    // ------  ATTENTION ----------
    // La procédure PS_APP_PUT_LOG n'existe plus !!!!
    $res = mysqli_query('call '
              . $this->dbConfig->db->params->dbname
              . '.PS_APP_PUT_LOG("' . $sql4log .'");') or die('Erreur SQL  dans logSqlQuery('.$sql4log.')<br/>'.mysqli_error());
  }
  
    
  /**
   * Création : 19-08-2008 12h40
   * Première utilisation pour : l'écran 3 de la création de dossier / le champ "Délégué désigné" qui vaut le "Mandataire judiciaire" de l'écran 2
   * 
   * Méthode appelée après la construction du formulaire, après l'alimentation des listes de références 
   * Sélectionne dans la liste des options d'un select une valeur par défaut 
   */
  public function setSelectDefaultValues() {
    
    if (!$this->xmlFormConfigSql->hasChildNode('selectDefaultValue'))
    {
      return;
    }
    foreach ($this->xmlFormConfigSql->selectDefaultValue->children() as $champ) 
    {
      
      $logger->debug('[GENERICXMLFORM]: Une valeur par défaut doit être settée : pour le champ "' . $champ->getName() . '" et vaut : ' . $champ->contextValue . '<br />');
      
      // Vérifier que le champ existe
      if (isset($this->_elements[$champ->getName()]))
      {
        // pour toutes les options, mettre selected à false
        // "calculer" la valeur de l'option par défaut selon si contextValue, sqlResultVlaue, ou staticValue est setté
        // Vérifier que la valeur par défaut calculée existe dans la liste des options
        // Si oui
          // lui mettre selected à true
        // Si non
          // erreur / warning
        
      }
      else
      {
        // TODO : gérer exception personnalisée ?
        throw new Exception('[GenericXmlForm->setSelectDefaultValues] selectNotFoundException : selectName = ' . $champ->getName());
      }
      
    }
  }
  
  /**
   * 05/11/2008 :
   * Méthode permettant d'alimenter des champs texte par des select SQL
   */
  public function alimenteChampsTexte($forxls = false)
  {
    //$this->logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par setDefaultValues de GenericXmlForm");
    $session=Zend_Registry::get('session');
        $logger = Zend_Registry::get('logger');
        //$logger->debug('[ALIMENTE CHAMPS TEXTE]: forxls = ' . $forxls);
    //------------------------------------
    //	Mise en session des paramètres d'url
    //------------------------------------
    if(!$forxls)
      foreach($this->_urlParams as $key => $value)
      {
       //$logger->debug('[ALIMENTE CHAMPS TEXTE]: urlParams key  = ' . $key . ' value = ' . $value);
        switch ($key)
        {
          // On met en session tous les paramètres sauf ceux de Zend, et celui du formulaire
          case 'action':
          case 'controller':
          case 'module':
          case 'xml':
            break;
          default:
            $session->$key = $value;
          break;
        }
        
        //$this->logger->debug('Un paramètre d\'url a été trouvé : key=' . $key . ', valeur=' . $value);
      }
    
    if (!$this->xmlFormConfigSql->hasChildNode('defaultValues'))
    {
      return;
    }
    if (!$this->xmlFormConfigSql->defaultValues->hasChildNode('champsTexte'))
    {
      return;
    }
    $nombre = count($this->xmlFormConfigSql->defaultValues->champsTexte->children());
    $comptageChampsTexte = 0;
    for ($iCompte = 0; $iCompte<$nombre;$iCompte++)
    {
      $objet = $this->xmlFormConfigSql->defaultValues->champsTexte->children()->defautValue[$iCompte];
      $attrib = (string)$objet->getAttribute('liste');
      if($attrib=="liste")
      {
        $comptageChampsTexte ++;
      }
    }

    foreach ($this->xmlFormConfigSql->defaultValues->champsTexte->children() as $defautValue) 
    {
      $attribs = $defautValue->attributes();
      
      $champId = (string)$attribs['for'];
      $liste = (string)$attribs['liste'];
      $sql = $defautValue->sql;
      $nomDonnee = (string)$defautValue->liste;
      //----------------------------------
      // On transforme la requête SQL avec les données
      //----------------------------------
      //$actionSqlString = new ActionSqlString($sql, '%', $this);
      //App_Debug::dump($sql, '$sql avant populate : ');
      //$sql = $actionSqlString->populate()->toString();
      //App_Debug::dump($sql, '$sql après populate : ');
      
      
      // Effectuer le select SQL
            /*echo '<pre>';
            print_r($attribs);
            echo '</pre>';*/
            /**
             * LPO : liste sans premiere execution inutile TODO: appliquer a d'autre fonction ? 
             */
            if (!$attribs['execution'] || strtolower($attribs['execution']) != 'noexecution')
       $res = $this->executeSqlQuery($sql);
            else if ($defautValue->sqlcount)
       $res = $this->executeSqlQuery($defautValue->sqlcount);
       //Récupération du nombre de ligne (cas 'Usage': plusieurs lignes peuvent être retournées!)
      //$nombre_de_ligne = mysql_num_rows($res);
      $nombre_de_ligne = $defautValue->sqlcount;


      // var_dump($nombre_de_ligne);die;

      
      // Initialisation d'un tableau vide qui sera rempli avec les valeurs des lignes retournées par mysql !
      $array_valeur_ligne = array();
      // Flag de passage dans un if
      $valide = 0;
      $compte = 0;
      $test = array();
      $array_donnee_sauv = array();
      $array_action_sauv = array();
      $tableau = array();
      $compte = 0;
      if($liste == "liste")
      {
        $nomDonneeListe = (string)$defautValue->liste;
      }

      // var_dump($res);die;

      while($entreeReference = mysqli_fetch_array($res,MYSQLI_ASSOC)) 
      {
        //conversion des données en utf8
        $keys = array_keys($entreeReference);	
        if($liste=="listeBouton" && $champsId=="")
        {
          $test[] = $entreeReference;
        }	
        if ($champId == "") // cas d'un requete à plusieurs éléments
        {
          if($defautValue->donneeNom)
          {
            $les_noms_de_donnee = explode(",",(string)$defautValue->donneeNom);
            $les_valeurs_de_donnee = explode(",",(string)$defautValue->donneeValue);
            if(count($les_noms_de_donnee)!=count($les_valeurs_de_donnee))
            {
              $erreur = "Le nombre de champs diffèrent dans les tags < donneeNom > et < donneeValue >";
              die($erreur);
            }
            $taille = count($keys);
            for ($i = 0; $i < $taille ; $i++)
            {
              $enregistrement = 0;
              for ($j = 0; $j < count($les_noms_de_donnee) ; $j++)
              {
                if($keys[$i]== $les_valeurs_de_donnee[$j])
                {
                  $champInterne = $keys[$i];
                  
                  $pos_donnee = strpos($keys[$i],"DONNEE_");
                  if($pos_donnee===0)
                  {
                    $rest = substr($keys[$i], 7);
                    
                    $tableau[$rest][$compte]["DONNEE"] = $entreeReference[$keys[$i]];
                  }
                  
                  unset($keys[$i]);

              
                  // $donneeNom =$les_noms_de_donnee[$j];
                  // $tableau[$rest]["DONNEE"] = $entreeReference[$champInterne];
                  // $session->$donneeNom = $donneeValue;
                }
                
              }
              if($keys[$i])
              {
                $pos_titre = strpos($keys[$i],"TITRE_");
                $pos_contenu = strpos($keys[$i],"CONTENU_");
                $pos_titre2 = strpos($keys[$i],"TITRE");
                $pos_contenu2 = strpos($keys[$i],"CONTENU");
                if($pos_titre===0)
                {
                  $rest = substr($keys[$i], 6);
                  $tableau[$rest][$compte]["TITRE"] = $entreeReference[$keys[$i]];
                  $enregistrement = 1;
                }
                elseif($pos_contenu===0)
                {
                  $rest = substr($keys[$i], 8);
                  $tableau[$rest][$compte]["CONTENU"] = $entreeReference[$keys[$i]];
                  $enregistrement = 1;
                }
                if($enregistrement == 0)
                {
                  $champIdInterne = $keys[$i];

                  if (isset($this->_elements[$champIdInterne])) 
                  {
                    $valeurParDefaut = $entreeReference[$champIdInterne];
                    $this->_elements[$champIdInterne]->setValue($valeurParDefaut);
                  }
                  else 
                  {
                    // TODO : gérer exception personnalisée ?
                    
                    throw new Exception('[GenericXmlForm->executeAction] TODO : new Warning : on essaye de setter une valeur par défaut à un input qui n\'existe pas : input en question est :  ' . $champIdInterne);
                  }
                }
                
              }
            }
            $compte ++ ;
          }
          else
          {
            // Récupération des noms de champs:
            $keys = array_keys($entreeReference);	

            // echo '<pre>';
            // print_r($entreeReference);die;

            
            for ($i = 0; $i < count($keys) ; $i++)
            {
              $champIdInterne = $keys[$i];
              $pos_titre = strpos($champIdInterne,"TITRE_");
              $pos_contenu = strpos($champIdInterne,"CONTENU_");
              $pos_titre2 = strpos($keys[$i],"TITRE");
              $pos_contenu2 = strpos($keys[$i],"CONTENU");
              
              $enregistrement = 0;	
              if($pos_titre===0)
              {
                $rest = substr($champIdInterne, 6);
                $tableau[$rest][$compte]["TITRE"] = $entreeReference[$champIdInterne];
                $enregistrement = 1;
              }
              elseif($pos_contenu===0)
              {
                $rest = substr($champIdInterne, 8);
                $tableau[$rest][$compte]["CONTENU"] = $entreeReference[$champIdInterne];
                $enregistrement = 1;
              }
              elseif($pos_titre2===0)
              {
                $tableau[$elementId][$compte]["TITRE"] = $entreeReference[$keys[$i]];
                $enregistrement = 1;
              }
              elseif($pos_contenu2===0)
              {
                $tableau[$elementId][$compte]["CONTENU"] = $entreeReference[$keys[$i]];
                $enregistrement = 1;
              }
              if($enregistrement == 0)
              {
                $flagDate = 0;
                if(strpos($champIdInterne,"DATECONVERT_")!==FALSE)
                {
                  $flagDate = 1;
                }
                

              

                if (isset($this->_elements[$champIdInterne]) || $flagDate==1) 
                {
                  $valeurParDefaut = $entreeReference[$champIdInterne];
                  
                  if($flagDate==1)
                  {
                    $champIdInterne = str_replace("DATECONVERT_","",$champIdInterne);
                    // Conversion de la date au format francais:
                    if(!empty($valeurParDefaut))
                    {
                                                                                    /*
                                                                                     * Laurent Pouyet 
                                                                                     * RECUPERER LANGUE LOCALE
                                                                                     */
                      $arrayDate = explode("-",$valeurParDefaut);
                      $valeurParDefaut = $arrayDate[2]."/".$arrayDate[1]."/".$arrayDate[0];
                    }
                  }
                  $this->_elements[$champIdInterne]->setValue($valeurParDefaut);
                }
                else 
                {
                  // TODO : gérer exception personnalisée ?
                  throw new Exception('[GenericXmlForm->executeAction] TODO : new Warning : on essaye de setter une valeur par défaut à un input qui n\'existe pas : input en question est :  ' . $champIdInterne);
                }
              }
            }
            $compte += 1;	
          }
          
        }
        else
        {
          if($liste == "liste")/** Laurent Pouyet verifier l'integration des autres ordres de navigation ici **/
          {
            $array_interne = array();
            $nomDonneeListe = (string)$defautValue->liste;

            for ($i = 0; $i < count($keys) ; $i++)
            {
              if($keys[$i]==$nomDonneeListe)
              {
                $array_donnee_sauv[] = $entreeReference[$keys[$i]];
              }
              elseif($keys[$i] == 'META_NAVIGATION' || $keys[$i] == 'ACTION_FORM')
              {
                $array_action_sauv[] = $entreeReference[$keys[$i]];
              }
              elseif($keys[$i] == 'META_NAVIGATION_UPDATE'){
                $array_action_update[] =  $entreeReference[$keys[$i]] ;
              }
              elseif($keys[$i] == 'META_NAVIGATION_DELETE'){
                $array_action_delete[] =  $entreeReference[$keys[$i]] ;
              }
              else
              {
                $array_interne[$keys[$i]] = $entreeReference[$keys[$i]];
              }
            }
            // Mise en session des données qui serviront à afficher le lien :
            
            
            $array_valeur_ligne[$compte] = $array_interne;
            
            $compte += 1;
          }
          
          elseif($defautValue->donneeNom)
          {
            for ($i = 0; $i < count($keys) ; $i++)
            {
              
              if($keys[$i]== $defautValue->donneeValue)
              {
                $champInterne = $keys[$i];
                $donneeNom = (string)$defautValue->donneeNom;
                
                $donneeValue = $entreeReference[$champInterne];
                ContextsManager::getInstance()->getRequest()->setParam($donneeNom,$donneeValue);
                //$_POST[$donneeNom] = $donneeValue;
                
              }
              else
              {
                $champIdInterne = $keys[$i];
                if($nombre_de_ligne > 1)
                {
                  $array_valeur_ligne[] = $entreeReference[$champIdInterne];
                }
                else
                {
                  $valeurParDefaut = $entreeReference[$champIdInterne];
                  $valide = 1;
                }
              }
            }
          }
          else
          {
            $champIdInterne = $keys[0];
            
            if($nombre_de_ligne > 1)
            {
              $array_valeur_ligne[] = $entreeReference[$champIdInterne];
            }
            else
            {
              $valeurParDefaut = $entreeReference[$champIdInterne];
              $valide = 1;
            }
          }
          
        }
      }
      if($liste=="listeBouton")
      {
        if($champId == "" && $rest !="")
        {
          //$_POST[$rest]=utf8_encode_mix($tableau[$rest]);
          //$_POST[$rest]=$tableau[$rest];
          ContextsManager::getInstance()->getRequest()->setParam($rest,$tableau[$rest]);
          //Zend_debug::dump($_POST);
          $rest="";
        }
        
        $valide=0;
        
        //$_POST['listeBouton'] = utf8_encode_mix($test);
      } 
      if($liste == "liste")
      {
        if($comptageChampsTexte == 1 || $comptageChampsTexte == 0)
        {
          $nomDonneeListe = 'liste';
        }
      
        //$_POST[$nomDonneeListe] = $array_valeur_ligne;
        ContextsManager::getInstance()->getRequest()->setParam($nomDonneeListe,$array_valeur_ligne);
        if(!empty($array_valeur_ligne) && !empty($nomDonnee))
        {
          unset($keys[array_search($nomDonnee, $keys)]);
        }
        $nomTitre = $nomDonneeListe."Titre";
        //$_POST[$nomTitre] = $keys;
        ContextsManager::getInstance()->getRequest()->setParam($nomTitre,$keys);
        //on fournit les données au traitement de l'export xls
        //ContextsManager::getInstance()->getRequest()->setParam('xls_'.$champId,$array_valeur_ligne);
        
        $nomSession = $nomDonneeListe."_lien_liste";
        $session->nomSession = $nomDonneeListe;

        $array_action_update = $array_action_update ?? $array_action_update ?? array(); 
        $array_action_delete = $array_action_delete ?? $array_action_delete ?? array(); 

        $session->$nomSession = array("contenu"=>$nomDonnee,"tableau"=>$array_donnee_sauv,'action'=>$array_action_sauv,'actionUpdate'=>$array_action_update,'actionDelete' => $array_action_delete) ;
      }
      
      if($nombre_de_ligne > 1 && $liste != "liste" && $liste != "listeBouton")
      {
        $valeurParDefaut = $array_valeur_ligne;
        $valide = 1;
      }
      // alimenter l'élément du Zend_Form
      if($valide == 1)
      {
        if (isset($this->_elements[$champId])) 
        {
          $this->_elements[$champId]->setValue($valeurParDefaut);
        } 
        elseif($champId != "")
        {
          // TODO : gérer exception personnalisée ?
          throw new Exception('[GenericXmlForm->executeAction] TODO : new Warning : on essaye de setter une valeur par défaut à un input qui n\'existe pas : input en question est :  ' . $champId);
        }
      }
      
    }
  }

  private function getElementHack($name, $useElementStorageMethod) {
    if ($useElementStorageMethod) {
      return $this->elementsStorage[$name];
    } else {
      $logger->debug('[GENERICXMLFORM]: on le recherche ici');
      return $this->getElement($name);
    }
  }
  
  private function addElementIfNotPresent($element) {
    
    $elt = $this->getElement($element->getName());
    if (!$elt) {
      $logger->debug('[GENERICXMLFORM]: lelement suivant nest pas encore présent dans le Form : ' . $element->getName() . '<br />'); 
      $this->addElement($element);
    } else {
      $logger->debug('[GENERICXMLFORM]: lelement suivant est DEJA présent dans le Form : ' . $element->getName() . '<br />');
    }
  }
  
  /**
   * @param array $_urlParams
   */
  public function set_urlParams($urlParams) {
    $this->_urlParams = $urlParams;
  }
  
  public function hasSpecifiquePreval($actionCliquee)
  {
    $actionToDo = (string)$this->xmlFormConfigSql->actions->{$this->submitButtonPrefix . $actionCliquee}->prevalidation->specifique;
    if(!empty($actionToDo))
    {
      return $actionToDo;
    }
    return NULL;

  }
  
  public function hasNoVal($actionCliquee)
  {
    $actionToDo = (string)$this->xmlFormConfigSql->actions->{$this->submitButtonPrefix . $actionCliquee}->validation->specifique;
    if(!empty($actionToDo))
    {
      return $actionToDo;
    }
    return NULL;
  }
  
  public function hasSpecifiqueVal($actionCliquee)
  {
    $actionToDo = (string)$this->xmlFormConfigSql->actions->{$this->submitButtonPrefix . $actionCliquee}->validation->specifique;
    if(!empty($actionToDo))
    {
      return $actionToDo;
    }
    return NULL;
  }
  
}
function taille($fichier)
{
  global $size_unit;
  $taille=filesize($fichier);
  if ($taille >= 1073741824) 
  {$taille = round($taille / 1073741824 * 100) / 100 . " Go";}
  elseif ($taille >= 1048576) 
  {$taille = round($taille / 1048576 * 100) / 100 . " Mo";}
  elseif ($taille >= 1024) 
  {$taille = round($taille / 1024 * 100) / 100 . " Ko";}
  else 
  {$taille = $taille . " o";} 

  if($taille==0) {$taille="-";}
  return $taille;
}

function taille_2($size)
{
  global $size_unit;
  $taille=$size * 1024;
  if ($taille >= 1073741824) 
  {$taille = round($taille / 1073741824 * 100) / 100 . " Go";}
  elseif ($taille >= 1048576) 
  {$taille = round($taille / 1048576 * 100) / 100 . " Mo";}
  elseif ($taille >= 1024) 
  {$taille = round($taille / 1024 * 100) / 100 . " Ko";}
  else 
  {$taille = $taille . " o";} 

  if($taille==0) {$taille="-";}
  return $taille;
}