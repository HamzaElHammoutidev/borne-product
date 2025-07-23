<?php

function get_collabora_url($odt, $topModele)
{

  $logger = Zend_Registry::get('logger');
  $session = Zend_Registry::get('session');
  $config = new Zend_Config_Ini('config.ini', 'collaboraSection');
  $db = Zend_Db_Table_Abstract::getDefaultAdapter();
  
  $sql0 = "SELECT CollaboraValeurPreference(89, ".$session->ClientId.", 0, 0, 'path_file', 'TXT') AS ValeurTxt;";
  $res0 = $db->query($sql0)->fetch();
  $path_file = $res0['ValeurTxt'];
  
  $PathCollaboraFile = $path_file.$odt;
  $logger->debug("PathCollaboraFile ".$PathCollaboraFile);
  
  
  if (file_exists($PathCollaboraFile)){
    $logger->debug('[Collabora - get_collabora_url - blockedPopup : '.$session->blockedPopup);
    if (isset($session->blockedPopup)){
      if(strtolower($session->blockedPopup) == 'true')
      {
        //-- suppression de l'odt
        $logger->debug('[Collabora - get_collabora_url - blockedPopup SUPPRESSION ODT]');
        //unlink($PathCollaboraFile);
        $date = new DateTime();
        rename($PathCollaboraFile, $PathCollaboraFile . "-" . $date->format('YmdH:i:s'));
        //-- Reinit de la variable de session $session->blockedPopup
        $session->blockedPopup = null;
        
        return -2;
      }
    }
    else return -1;
  }
  
  $sql1 = "SELECT CollaboraValeurPreference(89, ".$session->ClientId.", 0, 0, 'collabora_srv', 'TXT') AS ValeurTxt;";
  $sql2 = "SELECT CollaboraValeurPreference(89, ".$session->ClientId.", 0, 0, 'collabora_url_src', 'TXT') AS ValeurTxt;";
  $sql3 = "SELECT CollaboraValeurPreference(89, ".$session->ClientId.", 0, 0, 'wopi_srv', 'TXT') AS ValeurTxt;";
  $sql4 = "SELECT CollaboraValeurPreference(89, ".$session->ClientId.", 0, 0, 'wopi_pwd', 'TXT') AS ValeurTxt;";
  
  
  
  $res1 = $db->query($sql1)->fetch();
  $res2 = $db->query($sql2)->fetch();
  $res3 = $db->query($sql3)->fetch();
  $res4 = $db->query($sql4)->fetch();
  
  $collabora_srv = $res1['ValeurTxt'];
  $collabora_url_src = $res2['ValeurTxt'];
  $wopi_srv = $res3['ValeurTxt'];
  $wopi_pwd = $res4['ValeurTxt'];
  
  // $collabora_srv = $config->collabora->collabora_srv;
  // $collabora_url_src = $config->collabora->collabora_url_src;
  // $wopi_srv = $config->collabora->wopi_srv;
  $collabora_window_title = $config->collabora->collabora_window_title;
  $discovery_URL = $collabora_srv.$config->collabora->path_discovery;
  
  if ($topModele == 1){
    $PathProFile = "/home/taq-portail/fichier_client/modeles/".$session->ClientId."/".$odt;
  }
  else {
    $PathProFile = "/home/taq-portail/fichier_client/".$session->ClientId."/".$odt;
  }
  
  // -----------------------------------------------------------------------------
  copy($PathProFile, $PathCollaboraFile);
  $logger->debug('[Collabora - get_collabora_url - COPY mnt] '.$PathProFile.' | TO | '.$PathCollaboraFile);

  $logger->debug("Recuperation url du serveur collabora");
  $logger->debug("récupération discovery.xml avec URL ".$discovery_URL);

  $r = file_get_contents($discovery_URL);

  if (!$r)
    $logger->debug("Erreur récupération discovery");
  else
    $logger->debug("OK récupération discovery");
    
  //$collabora_url_src = $collabora_srv."/loleaflet/0b3211b/loleaflet.html?";
  //$collabora_url_src = $collabora_srv."/loleaflet/169d52f/loleaflet.html?";
  
  $logger->debug("Récupération URL URL+Token WOPI pour ".$odt);

  $URL = $wopi_srv."/wopi/iop/open?filename=".$odt."&viewmode=VIEW_MODE_READ_WRITE";

  // Create a stream
  $opts = [
    "http" => [
      "method" => "GET",
      "header" => "Authorization: Bearer ".$wopi_pwd."\r\n" .
        "TokenHeader: ".$_SESSION['firstname']." " .$_SESSION['lastname']."\r\n"
    ]
  ];

  // DOCS: https://www.php.net/manual/en/function.stream-context-create.php
  $context = stream_context_create($opts);

  // Open the file r using the HTTP headers set above
  // DOCS: https://www.php.net/manual/en/function.file-get-contents.php
  $r = file_get_contents($URL, false, $context);

  if ($http_response_header[0] == "HTTP/1.1 200 OK") {
    $logger->debug("[Collabora - get_collabora_url - Msg retour] Success RC 200");
    $logger->debug("Coller URL ci-dessous dans votre navigateur : \n".$collabora_url_src."WOPISrc=".$r."\n".$topModele);
  }
  else {
    $logger->debug("[Collabora - get_collabora_url - Msg retour] Erreur ! Code : ".$http_response_header[0]);
    $logger->debug("[Collabora - get_collabora_url - Msg retour] ".$r);
    $date = new DateTime();
    rename($PathCollaboraFile, $PathCollaboraFile . "-403-" . $date->format('YmdH:i:s'));
  }
  
  $returnUrl = $collabora_url_src."WOPISrc=".$r;
  //$num_alea = rand(1,100000);
  //$returnUrl .= "&".urlencode(str_replace("[REF]","courrier n° ".$num_alea,"Proxima - Édition [REF]"));

  return $returnUrl;

}
?>
