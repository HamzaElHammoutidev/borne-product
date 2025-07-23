<?php

use YOOtheme\Http\Exception;

require_once 'Zend/Controller/Action.php';

class FavoriteController extends Zend_Controller_Action
{

  public function indexAction()
  {
    $this->_helper->layout->disableLayout();
  }

  public function updateAction()
  {
    $session = Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $context = ContextsManager::getInstance()->getCurrentContext();
    $logger = Zend_Registry::get('logger');
    // $currentParams = $context->last()->getParams();
    $currentAction = $context->getId();
    $favoriteQuery = "SELECT CmdParam, Libelle, fkClient, fkUser, Id
        FROM `egd`.nav_favitem
        WHERE  CmdParam = '{$currentAction}'
          AND fkClient = '{$session->ClientId}' AND fkUser='{$session->UserId}'";
    $logger->debug('[FavoriteController].updateAction query :' . print_r($favoriteQuery, true));
    $favorite = $db->fetchAll($favoriteQuery);
    if ($this->getRequest()->isPost()) {
      if ($this->getRequest()->getPost('update_navigate') || $this->getRequest()->getPost('update_refresh'))
        $this->handle_update($favorite[0]);
      else if ($this->getRequest()->getPost('delete'))
        $this->handle_remove($favorite[0]);
    }
    $this->_helper->layout->disableLayout();
    $this->_helper->viewRenderer('index');
    $this->view->template = "update";
    $this->view->favorite = $favorite[0];
  }

  public function createAction()
  {

    $session = Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    // $context = ContextsManager::getInstance()->getCurrentContext();

    // print_r($session->ActionName);
    if ($this->getRequest()->isPost())
      $this->handle_create();

    $this->_helper->layout->disableLayout();
    $this->_helper->viewRenderer('index');
    $this->view->template = "create";

    // récupératon du libellé par défaut

    $getDefaulLabelQuery = "SELECT DefaultLabel FROM `egd`.ihm_action_config WHERE Action = '{$session->ActionName}' AND TopFavorite=1";
    //$favorite = $db->fetchAll($getDefaulLabelQuery);
    $favorite = $db->fetchAll($getDefaulLabelQuery)[0];
    // print_r([$this->getRequest(), $_GET, $_POST]);
    //print_r($res);

    $this->view->Libelle = $session->ActionName;
    $this->view->favorite = $favorite;
  }

  private function callPSFavItem($instruction, $Id = 'NULL', $libelle = null, $action = null)
  {
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $session = Zend_Registry::get('session');
    $logger = Zend_Registry::get('logger');
    $dossierId = $session->DossierId ? ($session->DossierId) : ('NULL');
    $libelle = $libelle ? $db->quote($libelle)  : 'NULL';
    $action  = $action ? $db->quote($action) : 'NULL';
    $call = "CALL PS_FavItem (
        @xml,
        {$session->ClientId},
        {$session->UserId},
        {$dossierId},
        '{$instruction}',
        {$Id},
        {$libelle},
        NULL,
        NULL,
        {$action});";
    $logger->debug('Calling : ' . print_r($call, true));
    $db->query($call);
    $resultQuery = "SELECT @xml;";
    $res = $db->fetchRow($resultQuery);
    $xmlString = '<?xml version="1.0"?>' . $res['@xml'];
    $xmlInfo = simplexml_load_string($xmlString);
    foreach ($xmlInfo->param as $param) {
      $paramName = (string) $param->paramName;
      $paramValue = (string) $param->paramValue;
      if ($paramName == "app_code_retour") {
        if ($paramValue !== "001") {
          $logger->debug('Error on PSFavItem' . print_r($param, true));
          throw (new Exception('PS_FavItem failure'));
        }
      }
    }
  }

  private function refresh_favorite()
  {
    $logger = Zend_Registry::get('logger');
    $session = Zend_Registry::get('session');
    try {
      $this->callPSFavItem('Refresh');
      $session->menuFav = $this->view->menu()->getFavorites();
    } catch (Exception $e) {
      $logger->debug('[FavoriteController].refresh_favorite fail :' . print_r($e, true));
    }
  }

  private function handle_remove($favorite)
  {
    $logger = Zend_Registry::get('logger');
    $shouldClose = true;
    try {
      $this->callPSFavItem('Delete', $favorite['Id']);
      $this->refresh_favorite();
    } catch (Exception $e) {
      $shouldClose = false;
      $this->view->error = 'Une erreur est survenu, veuillez contacter un administrateur';
      $logger->debug('[FavoriteController].handle_remove fail :' . print_r($e, true));
    }
    $this->view->close = $shouldClose;
    $this->view->refresh = true;
    // $this->view->refreshUrl = $this->view->url([
    //   'action' => 'index',
    //   'controller' => 'index',
    //   'xml' => base64_encode(urlencode('TRANS:ACCUEIL/act_pageAccueil')),
    // ]);
  }

  private function handle_update($favorite)
  {
    $logger = Zend_Registry::get('logger');
    $shouldClose = true;
    try {
      $libelle = $this->getRequest()->getPost('Libelle');
      $this->callPSFavItem('Update', $favorite['Id'], $libelle, $favorite['CmdParam']);
      $this->refresh_favorite();
    } catch (Exception $e) {
      $shouldClose = false;
      $this->view->error = 'Une erreur est survenu, veuillez contacter un administrateur';
      $logger->debug('[FavoriteController].handle_update fail :' . print_r($e, true));
    }
    $this->view->close = $shouldClose;
    if ($this->getRequest()->getPost('update_refresh'))
      $this->view->refresh = true;
    if ($this->getRequest()->getPost('update_navigate'))
      $this->view->navigate = true;
    $this->view->navigate_url = $this->view->url([
      'action' => 'index',
      'controller' => 'index',
      'xml' => base64_encode(urlencode(('TRANS:MonBureau?SESSION_ProcessName=&SESSION_DossierId=0&SESSION_PersonneProtegeeId=0//act_FavorisEcran_List?SESSION_FiltreName=')))
      // 'xml' => base64_encode(urlencode('TRANS:ACCUEIL/act_pageAccueil')),
    ]);
  }

  private function handle_create()
  {
    $logger = Zend_Registry::get('logger');
    $context = ContextsManager::getInstance()->getCurrentContext();
    $shouldClose = true;
    try {
      $libelle = $this->getRequest()->getPost('Libelle');
      $currentAction = $context->getId();
      $this->callPSFavItem('Create', 'NULL', $libelle, $currentAction);
      $this->refresh_favorite();
    } catch (Exception $e) {
      $shouldClose = false;
      $this->view->error = 'Une erreur est survenu, veuillez contacter un administrateur';
      $logger->debug('[FavoriteController].handle_create fail :' . print_r($e, true));
    }
    $this->view->close = $shouldClose;
    if ($this->getRequest()->getPost('create_refresh'))
      $this->view->refresh = true;
    if ($this->getRequest()->getPost('create_navigate'))
      $this->view->navigate = true;
    $this->view->navigate_url = $this->view->url([
      'action' => 'index',
      'controller' => 'index',
      'xml' => base64_encode(urlencode('TRANS:MonBureau?SESSION_ProcessName=&SESSION_DossierId=0&SESSION_PersonneProtegeeId=0//act_FavorisEcran_List?SESSION_FiltreName=')),
      // 'xml' => base64_encode(urlencode('TRANS:ACCUEIL/act_pageAccueil')),
    ]);
  }
}
