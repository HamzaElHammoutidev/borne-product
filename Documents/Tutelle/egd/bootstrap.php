<?php
/**
 * Tutelle Zend Framework project
 * 
 * @author  KLEEGROUP
 * @version
 */

/* Add the Zend Framework library to the include path so that we can access the ZF classes */ 
session_cache_limiter ('private, must-revalidate');
$ds = DIRECTORY_SEPARATOR; // raccourci
$webappDir = realpath(dirname(dirname(__FILE__)));
$appDir = $webappDir . $ds . 'application';


$zend_dir =  "../vendor/shardj/zf1-future/library";
/*
if($_SERVER['SERVER_NAME']!="localhost")
{
	$zend_dir = dirname($zend_dir);
}
*/
set_include_path( $appDir
                  . PATH_SEPARATOR . $webappDir . $ds .'library'
                  . PATH_SEPARATOR . '..' . $ds
                  . PATH_SEPARATOR . $appDir . $ds . 'models' . $ds
                  . PATH_SEPARATOR . $appDir . $ds . 'classes' 
                  . PATH_SEPARATOR . $appDir . $ds . 'classes' . $ds . 'Decorators' 
				  . PATH_SEPARATOR . $zend_dir
                  . PATH_SEPARATOR . get_include_path() ); 

                  
require_once 'Initializer.php';
require_once "Zend/Loader.php"; 
require_once $webappDir."/vendor/autoload.php";
require_once 'Zend/Loader/Autoloader.php';

/************* Mise en place d'une variable de session contenant le chemin de ce fichier ***/



/**
* Zend loader : Set up autoload so we don't have to explicitely require each Zend Framework class
*/
//Zend_Loader::registerAutoload();
$loader = Zend_Loader_Autoloader::getInstance();
$loader->registerNamespace('App_');
$loader->setFallbackAutoloader(true);

$config = new Zend_Config_Ini($appDir . '/config.ini');
define('JPATH_BASE', $config->joomlaSection->joomla->path);

/*
 * chargement des classes joomla necessaires 
 */

// require_once JPATH_BASE.'/libraries/loader.php';

$joomla_classes = array(
	array('JObject', JPATH_BASE.'/libraries/joomla/base/object.php'),
	array('JRegistry', JPATH_BASE.'/libraries/joomla/registry/registry.php'),
	array('JParameter', JPATH_BASE.'/libraries/joomla/html/parameter.php'),
	array('JUser', JPATH_BASE.'/libraries/joomla/user/user.php'),
	array('JFilterInput', JPATH_BASE.'/libraries/joomla/filter/filterinput.php'),
	array('JSessionStorage', JPATH_BASE.'/libraries/joomla/session/storage.php'),
	array('JSessionStorageNone', JPATH_BASE.'/libraries/joomla/session/storage/none.php'),
	array('JSession', JPATH_BASE.'/libraries/joomla/session/session.php'),
	array('JFactory', JPATH_BASE.'/libraries/joomla/factory.php'),
	array('JUtility', JPATH_BASE.'/libraries/joomla/utilities/utility.php'),
);

foreach( $joomla_classes as $class )
{
	// JLoader::register($class[0], $class[1]);
	// @JLoader::load($class[0]);
}

Zend_Session::start();
ContextsManager::getInstance()->setDefaultNamespaceName('EGD');
$session = new Zend_Session_Namespace('EGD');
Zend_Registry::set('session', $session);
$session->locationFichierConfig=dirname(__FILE__);

if(empty($_SESSION["EGD"]["ClientId"]) && strncmp($_SERVER['REQUEST_URI'], "/portail", 8) !== 0) {
	header("Location: /portail");
	die();
}
elseif(isset($_SESSION["fta_profil"]) && strcmp($_SESSION["fta_profil"],"SA")==0)
{
	$configSection = new Zend_Config_Ini('config.ini', 'constanteSection');
	$egd01_url = $configSection->constante->adresseEgd01;
	header("Location: $egd01_url");
	die();
}

$lang = "fr_FR";
$locale = new Zend_Locale($lang);
Zend_Registry::set('Zend_Locale',$locale);

//------------------------------ PAGINATOR --------------------------------------
Zend_Paginator::setDefaultScrollingStyle('Sliding');
//pagination va calculer les pages et qui va afficher les numéros
Zend_View_Helper_PaginationControl::setDefaultViewPartial('common/pagination.phtml');
 
// Prepare the front controller. 
$frontController = Zend_Controller_Front::getInstance(); 
$frontController->setDefaultModule('default');
// Change to 'production' parameter under production environemtn
$frontController->registerPlugin(new Initializer('dev'));
//$frontController->registerPlugin(new Initializer('ovh_recette'));

// $frontController->setControllerDirectory(array(
//     'default' => $webappDir .'/application/controllers'
// ));

// Dispatch the request using the front controller. 
$frontController->dispatch(); 

