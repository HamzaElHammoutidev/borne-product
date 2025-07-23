<?php
/**
 * My new Laminas Framework project
 *
 * @author
 * @version
 */

require_once '/vendor/laminas/laminas-mvc/src/Controller/Plugin/AbstractPlugin.php';
require_once '/home/bghulam/egd/vendor/laminas/laminas-mvc/src/View/ViewManager.php';
require_once '/home/bghulam/egd/application/vendor/laminas/laminas-mvc/src/Controller/Plugin/AbstractPlugin.php';
// require_once 'Laminas/Controller/Action/HelperBroker.php';
// require_once "../application/classes/listeFonction.php";

/**
 *
 * Initializes configuration depending on the type of environment
 * (test, development, production, etc.)
 *
 * This can be used to configure environment variables, databases,
 * layouts, routers, helpers and more
 *
 */
// class Initializer extends Laminas_Controller_Plugin_Abstract
class Initializer extends \vendor\laminas\laminas-mvc\src\Controller\Plugin\AbstractPlugin
{
    /**
     * @var Laminas_Config
     */
    protected static $_config;

    /**
     * @var string Current environment
     */
    protected $_env;

    /**
     * @var Laminas_Controller_Front
     */
    protected $_front;

    /**
     * @var string Path to application root
     */
    protected $_root;

    /**
     * Constructor
     *
     * Initialize environment, root path, and configuration.
     *
     * @param  string $env
     * @param  string|null $root
     * @return void
     */
    public function __construct($env, $root = null)
    {
        $this->_setEnv($env);
        if (null === $root) {
            $root = realpath(dirname(dirname(__FILE__)));
        }
        $this->_root = $root;

        $this->initPhpConfig();
    	/**
		* Date config
		*/
		date_default_timezone_set('Europe/Paris');

        $this->_front = Laminas_Controller_Front::getInstance();

        // set the test environment parameters
        if ($env == 'test') {
			// Enable all errors so we'll know when something goes wrong.
			error_reporting(E_ALL | E_STRICT);
			ini_set('display_startup_errors', 1);
			ini_set('display_errors', 1);

			/*
			 * throwExceptions($flag) est utilisée pour activer/désactiver la possibilité de
			 * lever des exceptions durant le processus de dispatching. Par défaut, les exceptions
			 * sont récupérées et placées dans l'objet réponse ;
			 *  activer throwExceptions() surchargera ce comportement et indiquera au contrôleur
			 * frontal de ne pas enregistrer le plugin de gestion des erreurs : ErrorHandler
			 */
			$this->_front->throwExceptions(true);
        }

        if ($env == 'development') {
			error_reporting(E_ALL | E_STRICT);
			ini_set('display_startup_errors', 1);
			ini_set('display_errors', 1);
			$this->_front->throwExceptions(true);
        }

		$registry = Laminas_Registry::getInstance();

		$registry->set('webappDir', $this->_root);
  		$registry->set('appDir', $this->_root . '/application');

		/**
		 * CONFIG DEBUGGAGE (cf /application/config.ini)
		 */
		$configDebug = new Laminas_Config_Ini('config.ini', 'debugSection');
		$registry->set('configDebug', $configDebug);


    $user_ip_address = $_SERVER['REMOTE_ADDR'];
		/**
		 * CONFIG DU LOGGER
		 */
		$configLogger = new Laminas_Config_Ini('config.ini', 'loggerSection');
		$logger = new Laminas_Log();
		$logFilePathAndName = $this->_root
							. DIRECTORY_SEPARATOR
							. $configLogger->logfile->path
							. DIRECTORY_SEPARATOR
							. $configLogger->logfile->name;

//		$logger->addWriter(new Laminas_Log_Writer_Stream($logFilePathAndName));

		$session=Laminas_Registry::get('session');

		if(!empty($_SERVER['HTTP_X_REQUESTED_WITH']) && strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) == 'xmlhttprequest') {
			$requestIdLog = $session->requestId."-ajax";
		}
		else {
			$session->requestId = uniqid()."-".$session->ClientId."-".$session->UserId;
			$requestIdLog = $session->requestId;
		}

		$writer = new Laminas_Log_Writer_Stream($logFilePathAndName);
		$formatter = new Laminas_Log_Formatter_Simple('%timestamp% ('.$user_ip_address.') ['.$requestIdLog.'] %priorityName% (%priority%): %message%' . PHP_EOL);
		$writer->setFormatter($formatter);
		$logger->addWriter($writer);


		$niveau = (int)$configLogger->logfile->nivLog;
		if(empty($niveau) && $niveau != 0)
		{
			$niveau = 7;
		}
		if($niveau > 7)
		{
			$niveau=7;
		}

		$filtre = new Laminas_Log_Filter_Priority($niveau);
		$logger->addFilter($filtre);

		$registry->set("logger",$logger);

                /**
                 * CONFIG DU LOGGER COURRIERS
                 */
                $configLogger = new Laminas_Config_Ini('config.ini', 'loggerCourriersSection');
                $logger = new Laminas_Log();
                $logFilePathAndName = $this->_root
                                                        . DIRECTORY_SEPARATOR
                                                        . $configLogger->logfile->path
                                                        . DIRECTORY_SEPARATOR
                                                        . $configLogger->logfile->name;

                $writer = new Laminas_Log_Writer_Stream($logFilePathAndName);
                $formatter = new Laminas_Log_Formatter_Simple(
                        '---------- %timestamp% ('.$user_ip_address.') ['.$session->requestId.'] ----------'.PHP_EOL.'%message%' . PHP_EOL);
                $writer->setFormatter($formatter);

                $logger->addWriter($writer);


                $registry->set("loggerCourriers",$logger);

		/**
		 * 29/09/2008
		 * Config de la traduction
		 * TODO : à améliorer et à passer en fichier .ini ?
		 * Sources :
		 * http://www.z-f.fr/forum/viewtopic.php?id=1039
		 * http://www.z-f.fr/forum/viewtopic.php?id=1755
		 */
		$translations = array(
		    'isEmpty' => 'Ce champ est requis',
		    'stringEmpty' => 'Ce champ ne doit pas être vide',
		    'stringLengthTooShort' => "Les données saisies sont trop courtes",
		    'stringLengthTooLong' => "Les données saisies sont trop longues",
		    'notAlnum' => 'Uniquement des chiffres et des lettres',
		    'emailAddressInvalid' => 'Adresse e-mail invalide, veuillez la vérifier',
			'notInt' => 'La valeur saisie doit être un entier',
		    'dateNotYYYY-MM-DD' => '\'%value%\' ne respecte pas le format AAAA-MM-JJ',
			'notFloat' => 'Les données saisies ne correspondent pas à un nombre décimal',
			'notSame' => 'Les deux champs ne sont pas identiques.'
		);

		// instancier un translator et le passer son adapter à notre objet Laminas_Form
		$translate = new Laminas_Translate('array', $translations, 'fr');

		$registry->set('Laminas_Translate', $translate);

    }

    /**
     * Initialize environment
     *
     * @param  string $env
     * @return void
     */
    protected function _setEnv($env)
    {
		$this->_env = $env;
		$registry = Laminas_Registry::getInstance();
		$registry->set('env', $this->_env);
    }

    /**
     * Initialize Data bases
     *
     * @return void
     */
    public function initPhpConfig()
    {

    }

    /**
     * Route startup
     *
     * @return void
     */
    public function routeStartup(Laminas_Controller_Request_Abstract $request)
    {
       	$this->initDb();
        $this->initHelpers();
        $this->initView();
        $this->initPlugins();
        $this->initRoutes();
        $this->initConstante();
        $this->initControllers();
    }

    /**
     * Initialize data bases
     *
     * @return void
     */
    public function initDb()
    {
        /**
		 * CONFIG BASE DE DONNEES (cf /application/config.ini)
		 */
    	switch ($this->_env) {
    		case 'prod':
	    		$dbConfig = new Laminas_Config_Ini('config.ini', 'prod');
	    		break;

    		case 'dev':
   			default:
	    		$dbConfig = new Laminas_Config_Ini('config.ini', 'dev');
	    		break;
    			;
    		break;
    	}


		$registry = Laminas_Registry::getInstance();
		$registry->set('dbConfig', $dbConfig);

		/**
		 * MISE EN PLACE DE LA BASE DE DONNEES
		 */
		$db = Laminas_Db::factory($dbConfig->db);
		$db->getConnection()->exec("SET NAMES 'utf8'");
		$db->getConnection()->exec("SET character_set_results = 'UTF8'");
		Laminas_Db_Table::setDefaultAdapter($db);
		// TODO : mettre la config de la base de données dans le registre
		$registry->set('db', $db);
    }

    /**
     * Initialize action helpers
     *
     * @return void
     */
    public function initHelpers()
    {
    	// register the default action helpers
    	Laminas_Controller_Action_HelperBroker::addPath('../application/default/helpers', 'Laminas_Controller_Action_Helper');
    }

    /**
     * Initialize view
     *
     * @return void
     */
    public function initView()
    {

    	// Par défaut
		// Bootstrap layouts
//		Laminas_Layout::startMvc(array(
//		    'layoutPath' => $this->_root .  '/application/default/layouts',
//		    'layout' => 'main'
//		));

 		/**
		 * Setup view
		 */
		$view = new Laminas_View();
		$viewRenderer = Laminas_Controller_Action_HelperBroker::getStaticHelper('ViewRenderer');
		$viewRenderer->setView($view);
		$viewRenderer->view->doctype('XHTML1_TRANSITIONAL');


		//Laminas_Controller_Action_HelperBroker::addHelper(new Laminas_Controller_Action_Helper_ViewRenderer());

		/* Initialisation des dispositions (layouts) */
		// Activer cette ligne pour que l'entourage soit géré par le fichier : /layouts/layout.phtml
		// Désactiver la page pour que la vue soit affichée seule.
		// Version qui utilise /application/layouts/layout.phtml par défaut. Pour le prototype
		//Laminas_Layout::startMvc(array('layoutPath' => '../application/layouts'));

		// Version qui utilise LE layout précisé
		//Laminas_Layout::startMvc(array('layoutPath' => '../application/layouts', 'layout' => 'emptyLayout'));
		// Ou autre possibilité : dans le controller, dans l'action, utiliser le layout voulu.
		Laminas_Layout::startMvc(array('layoutPath' => '../application/layouts'));



    }

    /**
     * Initialize plugins
     *
     * @return void
     */
    public function initPlugins()
    {

    }

    /**
     * Initialize routes
     *
     * @return void
     */
    public function initRoutes()
    {

    }

    /**
     * Initialize Controller paths
     *
     * @return void
     */
    public function initControllers()
    {
    	$this->_front->addControllerDirectory($this->_root . '/application/default/controllers', 'default');

		/* Point the front controller to your action controller directory */
		$this->_front->addControllerDirectory($this->_root . '/application/controllers');

        $this->_front->registerPlugin(new ContextsManager_ControllerPlugin());
    }

    /**
     * Définir les constantes PHP en fonction du fichier de configuration
     *
     */
    public function initConstante()
    {
    	$configConstante = new Laminas_Config_Ini('config.ini', 'constanteSection');
    	$donneeDesConstantes = $configConstante->constante;

    	$root_doc_client = $donneeDesConstantes->root_doc_client;
    	define('root_doc_client',$root_doc_client);

    	$path_fusion = $donneeDesConstantes->path_fusion;
    	define('path_fusion',$path_fusion);

    	$path_genpdf = $donneeDesConstantes->path_genpdf;
    	define('path_genpdf',$path_genpdf);

    	$adresseEcommerce = $donneeDesConstantes->adresseEcommerce;
    	define('adresseEcommerce', $adresseEcommerce);

    	$path_webservice = $donneeDesConstantes->path_webservice;
    	define('path_webservice',$path_webservice);

    	$path_wsdl = $donneeDesConstantes->path_wsdl;
    	define('path_wsdl',$path_wsdl);

    	$post_max_size = $donneeDesConstantes->post_max_size;
		ini_set('post_max_size', $post_max_size);

		$upload_max_filesize = $donneeDesConstantes->upload_max_filesize;
		ini_set('upload_max_filesize', $upload_max_filesize);

		$max_file_size = $donneeDesConstantes->max_file_size;
		define('max_file_size',$max_file_size);

		$adresseEgd = $donneeDesConstantes->adresseEgd;
		define('adresseEgd',$adresseEgd);

		$adresseEgd01 = $donneeDesConstantes->adresseEgd01;
		define('adresseEgd01',$adresseEgd01);

		$path_portail = $donneeDesConstantes->path_portail;
		define('path_portail',$path_portail);

		$cle_egd_pilote_link = $donneeDesConstantes->cle_egd_pilote_link;
		define('cle_egd_pilote_link',$cle_egd_pilote_link);

		$max_count_file_upload = $donneeDesConstantes->max_count_file_upload;
		define('max_count_file_upload',$max_count_file_upload);

		$chemin_image = $donneeDesConstantes->chemin_image;
		define('chemin_image',$chemin_image);

		$root_lien_image_client = $donneeDesConstantes->root_lien_image_client;
		define('root_lien_image_client',$root_lien_image_client);
		$nombre_page_fusion = $donneeDesConstantes->nombre_page_fusion;
		define('nombre_page_fusion',$nombre_page_fusion);

		$nombre_page_classement = $donneeDesConstantes->nombre_page_classement;
		define('nombre_page_classement',$nombre_page_classement);

		$repertoire_jpgraph = $donneeDesConstantes->repertoire_jpgraph;
		define('repertoire_jpgraph',$repertoire_jpgraph);

		$repertoire_client_court = $donneeDesConstantes->repertoire_client_court;
		define('repertoire_client_court',$repertoire_client_court);

		$nombre_page_preparation_courrier = $donneeDesConstantes->nombre_page_preparation_courrier;
		define('nombre_page_preparation_courrier',$nombre_page_preparation_courrier);

		$nombre_page_envoi_courrier = $donneeDesConstantes->nombre_page_envoi_courrier;
		define('nombre_page_envoi_courrier',$nombre_page_envoi_courrier);

		$nbligne_par_page = $donneeDesConstantes->nbligne_par_page ;
		define('nbligne_par_page',$nbligne_par_page);

		$nombre_page_affectations_comptables = $donneeDesConstantes->nombre_page_affectations_comptables;
		define('nombre_page_affectations_comptables',$nombre_page_affectations_comptables);

		$path_racine = $donneeDesConstantes->path_racine;
		define('path_racine',$path_racine);

		$adressePayboxEcommerce = $donneeDesConstantes->adressePayboxEcommerce;
		define('adressePayboxEcommerce',$adressePayboxEcommerce);

		$adresseClassPaybox = $donneeDesConstantes->adresseClassPaybox;
		define('adresseClassPaybox',$adresseClassPaybox);

        $adresseEquipementEcommerce = $donneeDesConstantes->adresseEquipementEcommerce;
		define('adresseEquipementEcommerce',$adresseEquipementEcommerce);

		$adresseActualites = $donneeDesConstantes->adresseActualites;
		define('adresseActualites',$adresseActualites);

		$adresseInfosLegales = $donneeDesConstantes->adresseInfosLegales;
		define('adresseInfosLegales',$adresseInfosLegales);

		$adresseQuiSommesNous = $donneeDesConstantes->adresseQuiSommesNous;
		define('adresseQuiSommesNous',$adresseQuiSommesNous);

		$adressePartenaires = $donneeDesConstantes->adressePartenaires;
		define('adressePartenaires',$adressePartenaires);

		$adresseAide = $donneeDesConstantes->adresseAide;
		define('adresseAide',$adresseAide);

		$adresseFAQ = $donneeDesConstantes->adresseFAQ;
		define('adresseFAQ',$adresseFAQ);

		$adressePlanSite = $donneeDesConstantes->adressePlanSite;
		define('adressePlanSite',$adressePlanSite);

		$adresseContact = $donneeDesConstantes->adresseContact;
		define('adresseContact',$adresseContact);

		$assistanceEmail = $donneeDesConstantes->assistanceEmail;
		define('assistanceEmail',$assistanceEmail);

		$assistanceFAQ = $donneeDesConstantes->assistanceFAQ;
		define('assistanceFAQ',$assistanceFAQ);

		$assistanceAide = $donneeDesConstantes->assistanceAide;
		define('assistanceAide',$assistanceAide);

		define('aide_lienUtile',$donneeDesConstantes->aide);
		define('espace_gestion_lienUtile',$donneeDesConstantes->espace_gestion);
		define('espace_editorial_lienUtile',$donneeDesConstantes->espace_editorial);
		define('espace_solution_lienUtile',$donneeDesConstantes->espace_solution);
		define('espace_ecommerce_lienUtile',$donneeDesConstantes->espace_ecommerce);
        define('deconnexion',$donneeDesConstantes->deconnexion);

		define('activeQAS',(int)$donneeDesConstantes->activeQAS);

		define('id_compte_technique',(int)$donneeDesConstantes->id_compte_technique);
		define('autoSaveDelay',$donneeDesConstantes->autoSaveDelay);

		define('emailTechTAQ',$donneeDesConstantes->emailTechTAQ);

		define('adresseLaminasesk',$donneeDesConstantes->adresseLaminasesk);
		define('adresseEspaceFormation',$donneeDesConstantes->adresseEspaceFormation);
    }
}
?>
