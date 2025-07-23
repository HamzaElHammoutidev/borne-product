<?php

require_once 'Zend/Controller/Action.php';

class ThumbnailController extends Zend_Controller_Action {


  public function indexAction() {

    if (!$this->getRequest()->isPost()) {
      die('Forbidden');
    }

    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $session = Zend_Registry::get('session');
    $this->_helper->layout->disableLayout();
    
    $data = $this->getRequest()->getPost();
    $query = $db->select()
                ->from('tr_document', 'Id')
                ->where('fkCLient = ?', $session->ClientId)
                ->where('Id = ?', $data['documentId']);
    $document = $db->fetchRow($query);

    if(!$document) {
      die('');
    }

    $config = new Zend_Config_Ini(__DIR__.'/../config.ini', 'constanteSection');
    $root_doc_client = $config->constante->root_doc_client;
    $root_lien_image_client = $config->constante->root_lien_image_client;

    $thumbnailHelper = new Thumbnail();
    $path = $thumbnailHelper->generatePath($session->ClientId, $data['documentId'], $root_doc_client);
    $thumbnails_paths = [];
    $max = 20; // nombre maximum de tours de boucle par sécurité
    for($i = 0 ; $i < $max ; $i++) {
      if ($i === 0)
        $file_path = $path;
      else
        $file_path = str_replace('_vignette.jpg', '_vignette_'.$i.'.jpg', $path);
      if (is_file($file_path))
        $thumbnails_paths[] = $file_path;
      else
        break;
    }

    $thumbnails_urls = array_map(function($fs_path) use($root_doc_client, $root_lien_image_client) {
      return str_replace($root_doc_client, $root_lien_image_client, $fs_path);
    }, $thumbnails_paths);

    $this->view->thumbnails = $thumbnails_urls;


  }


}
