<?php

require_once 'Zend/Controller/Action.php';
require_once '../application/classes/listeFonction.php';
require_once '../application/views/scripts/collabora/get_collabora_url.php';


class my_node extends SimpleXMLElement
{
    public function prependChild($name, $value)
    {
        $dom = dom_import_simplexml($this);
    
        $new = $dom->insertBefore(
            $dom->ownerDocument->createElement($name, $value),
            $dom->firstChild
        );
    
        return simplexml_import_dom($new, get_class($this));
    }
}

class EditeurtexteController extends Zend_Controller_Action
{
  public function preDispatch()
  {
    //error_reporting(E_ALL);
    //ini_set('display_errors', 1);
    $session=Zend_Registry::get('session');
    $this->logger = Zend_Registry::get('logger');
    parent::preDispatch();

    $this->collaboraConfig = new Zend_Config_Ini('config.ini', 'collaboraSection');
    
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $sql = "SELECT CollaboraValeurPreference(89, ".$session->ClientId.", 0, 0, 'path_file', 'TXT') AS ValeurTxt;";
    $res = $db->query($sql)->fetch();
    $this->collaboraConfigPathfile = $res['ValeurTxt'];
    
    if ($session->UserId == 1780 || $session->UserId == 5307)
      $this->logger->crit('[SESDEBUG - Collabora - preDispatch] '.$this->collaboraConfigPathfile);
  }
  
  private $collaboraConfig;
  private $collaboraConfigPathfile;
  private $collaboraWindowTitle;
  
  public function createcourrierAction($DocumentId=0, $Publipostage=0)
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
        $this->logger->debug('[SES - createCourrier - 0 - START CONTROLLEUR]');
    if ($session->UserId == 1780 || $session->UserId == 5307)
      $this->logger->crit('[SESDEBUG - createCourrier - 0 - START CONTROLLEUR]');
    
    // ----------------- CREATION ET FUSION DU DOCUMENT ---------------------------------
    
    if ($DocumentId == 0)
      $DocumentId = intval($session->DocumentId);
    
    // 1. Récupération des informations liées à la variante
    $sql = "SELECT v.NomFichier AS modele, d.xStatut, d.Courrier_fkVariante, v.fkClient AS VariantefkClient
          , IF(FIND_IN_SET('SIGN_VAL',cc.Options) > 0, 2, us.courrier_signauto) AS SignVal -- 1 oui 2 non
          , dcsign.URL_acces_doc AS PathSign
          , fn_Transform_Texte_Collabora(v.DataSignataire) AS DataSignataire
          -- , fn_Transform_Texte_Collabora(v.DataSignataireSup) AS DataSignataireSup
          , v.AfficheEnTete
          , v.AffichePiedDePage
          , ValeurPreference_v3(89, d.fkClient, 0, 0, 'CourAutPositionSign', 'STD') AS CourAutPositionSign
        FROM tr_document d
        JOIN cor_ct_variante v ON v.Id=d.Courrier_fkVariante
        JOIN ecommerce.compte_client cc ON cc.ccl_id=d.fkClient
        LEFT JOIN dccourrieremis_source emetpp ON emetpp.fkClient=d.fkClient AND emetpp.fkDocument=d.Id AND emetpp.a_xType='Emet_pp'
        LEFT JOIN peusers us ON us.fkClient=d.fkClient AND us.uti_id=emetpp.Objet_Id
        LEFT JOIN tr_document dcsign ON dcsign.fkClient=d.fkClient AND dcsign.Id=us.fkSignature
        WHERE d.fkClient = :fkClient AND d.fkDossier = :fkDossier AND d.Id = :Id";
        $data = [
            'fkClient' => intval($session->ClientId),
            'fkDossier' => intval($session->DossierId),
            'Id' => $DocumentId
        ];
    
        $this->logger->debug('[SES - 1 - SQL] '.print_r([
        'query' => $sql,
        'data' => $data
      ], true));
    if ($session->UserId == 1780 || $session->UserId == 5307)
      $this->logger->crit('[SESDEBUG - 1 - SQL] '.print_r([
        'query' => $sql,
        'data' => $data
      ], true));
    
    $res = $db->query($sql, $data)->fetch();
    
    $modele = $res['modele'];
    $statut = $res['xStatut'];
    $fkVariante = $res['Courrier_fkVariante'];
    $VariantefkClient = $res['VariantefkClient'];
    //$Stock_doc_idSource = $res['Stock_doc_idSource'];
    $SignVal = $res['SignVal'];
    $PathSign = $res['PathSign'];
    $DataSignataire = $res['DataSignataire'];
    //$DataSignataireSup = $res['DataSignataireSup'];
    $AfficheEnTete = $res['AfficheEnTete'];
    $AffichePiedDePage = $res['AffichePiedDePage'];
    $CourAutPositionSign = $res['CourAutPositionSign'];
    
    // 2. Si le statut est Ok pour Fusion alors, on fusionne :
    
    $this->logger->debug('[SES - 2.0] /home/taq-portail/fichier_client/modeles/'.$VariantefkClient.'/'.$VariantefkClient.'_cor_ct_variante_'.$fkVariante.'.odt');
    if ($session->UserId == 1780 || $session->UserId == 5307)
      $this->logger->crit('[SESDEBUG - 2.0] /home/taq-portail/fichier_client/modeles/'.$VariantefkClient.'/'.$VariantefkClient.'_cor_ct_variante_'.$fkVariante.'.odt');
    $PathTmpFolder = '/home/exploitation/collabora/tmpfolder/'.$DocumentId;
    $PathTmpFile = '/home/exploitation/collabora/tmpfolder/'.$DocumentId.'.odt';
    
    // 2.1 UNZIP .odt
    $unzip = new ZipArchive;
    $res = $unzip->open('/home/taq-portail/fichier_client/modeles/'.$VariantefkClient.'/'.$VariantefkClient.'_cor_ct_variante_'.$fkVariante.'.odt');
    if ($res === TRUE) {
      $unzip->extractTo($PathTmpFolder.'/');
      $unzip->close();
    } else {
      $this->logger->crit('[SES - createcourrier - erreur unzip] res='.$res.' | '.$PathTmpFolder);
    }
    
    // 2.2.1 Fusion CONTENT
    $xmlContent = simplexml_load_file($PathTmpFolder.'/content.xml');
    $xmlContentTextTmp = $xmlContent->asXML();
    
    //Ajout de Signature1 dans le Content du modèle SI pas option SIGN_VAL
    
    if ($SignVal == 1) {
      $position = strpos($xmlContentTextTmp, '<style:style style:name="TAQ_T1"');
      if ($position !== true) {
        $position = strpos($xmlContentTextTmp, '<office:automatic-styles>') + strlen('<office:automatic-styles>');
        $texte_a_inserer = $this->styleTAQ();
        $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position, 0);
      }
      
      $position = strpos($xmlContentTextTmp, '<office:automatic-styles>') + strlen('<office:automatic-styles>');
      $positionSign1 = strpos($xmlContentTextTmp, 'draw:name="Sign1"');
      
      if ($CourAutPositionSign == 1 && $positionSign1 == true){
        $texte_a_inserer = '<style:style style:name="TAQSign1fr1" style:family="graphic" style:parent-style-name="Frame">
                              <style:graphic-properties fo:margin-left="0cm" fo:margin-right="0cm" fo:margin-top="0cm" fo:margin-bottom="0cm" style:run-through="foreground" style:wrap="dynamic" style:number-wrapped-paragraphs="no-limit" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" fo:padding="0cm" fo:border="none" style:shadow="none" draw:shadow-opacity="100%"/>
                            </style:style>
                            <style:style style:name="TAQSign1P1" style:family="paragraph" style:parent-style-name="Caption">
                              <style:paragraph-properties fo:margin-top="0cm" fo:margin-bottom="0cm" style:contextual-spacing="false" fo:line-height="115%" fo:text-align="center" style:justify-single-word="false"/>
                              <style:text-properties fo:font-style="normal" style:font-style-asian="normal" style:font-style-complex="normal"/>
                            </style:style>
                            <style:style style:name="TAQSign1P2" style:family="paragraph" style:parent-style-name="Caption">
                              <style:paragraph-properties fo:margin-top="0.111cm" fo:margin-bottom="0.111cm" style:contextual-spacing="false" fo:text-align="center" style:justify-single-word="false"/>
                              <style:text-properties fo:font-style="normal" style:font-style-asian="normal" style:font-style-complex="normal"/>
                            </style:style>';
        $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position, 0);
        
        $position1 = strpos($xmlContentTextTmp, 'draw:name="Sign1"');
        $this->logger->debug('[SES - DEBUG Signatures] pos1='.$position1);
        $position2 = strripos(substr($xmlContentTextTmp, 0, $position1), '<draw:frame');
        $this->logger->debug('[SES - DEBUG Signatures] pos2='.$position2);
        $position3 = strpos(substr($xmlContentTextTmp, $position1), '</draw:frame>') + strlen('</draw:frame>') + $position1;
        $this->logger->debug('[SES - DEBUG Signatures] pos3='.$position3);
        
        $position4 = strpos(substr($xmlContentTextTmp, $position1), 'svg:x="') + strlen('svg:x="') + $position1;
        $this->logger->debug('[SES - DEBUG Signatures] pos4='.$position4);
        $position5 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:y="') + $position1;
        $this->logger->debug('[SES - DEBUG Signatures] pos5='.$position5);
        
        $position6 = strpos(substr($xmlContentTextTmp, $position1), 'svg:y="') + strlen('svg:y="') + $position1;
        $this->logger->debug('[SES - DEBUG Signatures] pos6='.$position6);
        $position7 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:width="') + $position1;
        $this->logger->debug('[SES - DEBUG Signatures] pos7='.$position7);
        
        $posXsign1 = substr($xmlContentTextTmp, $position4, $position5 - $position4);
        $this->logger->debug('[SES - DEBUG Signatures] posXsign1='.$posXsign1);
        
        $posYsign1 = substr($xmlContentTextTmp, $position6, $position7 - $position6);
        $this->logger->debug('[SES - DEBUG Signatures] posYsign1='.$posYsign1);
        
        $texte_a_insererBEGIN = '<draw:frame draw:style-name="TAQSign1fr1" draw:name="CadreSign1" text:anchor-type="char" svg:x="'.$posXsign1.'cm" svg:y="'.$posYsign1.'cm" svg:width="8.50cm" draw:z-index="2">
                                  <draw:text-box fo:min-height="3.874cm">
                                    <text:p text:style-name="TAQSign1P1">'.$DataSignataire;
        $texte_a_insererEND = '</text:p>
                                </draw:text-box>
                              </draw:frame>';
                              
        $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_insererEND, $position3, 0);
        $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position6)."0.90".substr($xmlContentTextTmp, $position7);
        $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position4)."0".substr($xmlContentTextTmp, $position5);
        $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_insererBEGIN, $position2, 0);
      } else {
        if (!is_null($PathSign)) {
          $texte_a_inserer = '<style:style style:name="TAQPSign0" style:family="paragraph" style:parent-style-name="Standard">
                      <loext:graphic-properties draw:fill="none"/>
                      <style:paragraph-properties fo:margin-left="0cm" fo:margin-right="0cm" fo:text-align="center" style:justify-single-word="false" fo:hyphenation-ladder-count="no-limit" fo:text-indent="0cm" style:auto-text-indent="false" style:page-number="auto" fo:background-color="transparent"/>
                      <style:text-properties fo:hyphenate="true" fo:hyphenation-remain-char-count="2" fo:hyphenation-push-char-count="2" loext:hyphenation-no-caps="false"/>
                    </style:style>
                    <style:style style:name="TAQ_fr1Sign1" style:family="graphic" style:parent-style-name="Graphics">
                      <style:graphic-properties style:run-through="foreground" style:wrap="none" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" draw:fill="bitmap" draw:fill-color="#ffffff" draw:fill-image-name="Signature1" draw:fill-image-width="75%" draw:fill-image-height="75%" style:repeat="no-repeat" draw:fill-image-ref-point="bottom" fo:padding="0cm" fo:border="none" style:writing-mode="lr-tb" style:flow-with-text="true" draw:wrap-influence-on-position="once-concurrent" loext:allow-overlap="true">
                        <style:background-image xlink:href="Pictures/10000000000001F4000000C94BCEA4343FB6EA30.jpg" xlink:type="simple" xlink:actuate="onLoad" style:position="bottom center" style:repeat="no-repeat"/>
                      </style:graphic-properties>
                    </style:style>';
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position, 0);
          
          $position = strpos($xmlContentTextTmp, '</office:text>');
          $texte_a_inserer = '<text:line-break/><text:line-break/>
                    <text:p text:style-name="Standard">
                      <draw:frame draw:style-name="TAQ_fr1Sign1" draw:name="Forme1_Sign1" text:anchor-type="paragraph" svg:x="10.612cm" svg:y="0.026cm" svg:width="8.103cm" svg:height="3cm" draw:z-index="98">
                        <draw:text-box>
                          <text:p text:style-name="TAQPSign0">'.$DataSignataire.'</text:p>
                        </draw:text-box>
                      </draw:frame>
                    </text:p>';
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position, 0);
          
          $this->logger->debug('[SES - 2.2.2 - Content XML après Ajout Signature1] '.$xmlContentTextTmp);
          if ($session->UserId == 1780 || $session->UserId == 5307)
            $this->logger->crit('[SESDEBUG - 2.2.2 - Content XML après Ajout Signature1] ');
        } else {
          $position = strpos($xmlContentTextTmp, '<office:automatic-styles>') + strlen('<office:automatic-styles>');
          $texte_a_inserer = '<style:style style:name="TAQPSign0" style:family="paragraph" style:parent-style-name="Standard">
                      <loext:graphic-properties draw:fill="none"/>
                      <style:paragraph-properties fo:margin-left="0cm" fo:margin-right="0cm" fo:text-align="center" style:justify-single-word="false" fo:hyphenation-ladder-count="no-limit" fo:text-indent="0cm" style:auto-text-indent="false" style:page-number="auto" fo:background-color="transparent"/>
                      <style:text-properties fo:hyphenate="true" fo:hyphenation-remain-char-count="2" fo:hyphenation-push-char-count="2" loext:hyphenation-no-caps="false"/>
                    </style:style>
                    <style:style style:name="TAQ_fr1Sign1" style:family="graphic" style:parent-style-name="Graphics">
                      <style:graphic-properties style:run-through="foreground" style:wrap="none" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" draw:fill-color="#ffffff" style:repeat="no-repeat" fo:padding="0cm" fo:border="none" style:writing-mode="lr-tb" style:flow-with-text="true" draw:wrap-influence-on-position="once-concurrent" loext:allow-overlap="true">
                      </style:graphic-properties>
                    </style:style>';
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position, 0);
          
          $position = strpos($xmlContentTextTmp, '</office:text>');
          $texte_a_inserer = '<text:line-break/><text:line-break/>
                    <text:p text:style-name="Standard">
                      <draw:frame draw:style-name="TAQ_fr1Sign1" draw:name="Forme1_Sign1" text:anchor-type="paragraph" svg:x="10.612cm" svg:y="0.026cm" svg:width="8.103cm" svg:height="3cm" draw:z-index="98">
                        <draw:text-box>
                          <text:p text:style-name="TAQPSign0">'.$DataSignataire.'</text:p>
                        </draw:text-box>
                      </draw:frame>
                    </text:p>';
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position, 0);
          
          $this->logger->debug('[SES - 2.2.2 - Content XML après Ajout Signature1] '.$xmlContentTextTmp);
          if ($session->UserId == 1780 || $session->UserId == 5307)
            $this->logger->crit('[SESDEBUG - 2.2.2 - Content XML après Ajout Signature1] ');
        }
      }
    }
    
    $position1 = strpos($xmlContentTextTmp, '{taq}');
    while ($position1 !== false) {
      $position2 = strpos($xmlContentTextTmp, '{/taq}', $position1) + strlen('{/taq}');
      $champfusion = substr($xmlContentTextTmp, $position1, $position2 - $position1);
      $data = [
        'in_fkClient' => intval($session->ClientId),
        'in_fkDossier' => intval($session->DossierId),
        'in_DocId' => $DocumentId,
        'in_xml' => "'".str_replace("'", "''", $champfusion)."'"
      ];
      $sql = 'CALL PS_DcCourrierEmis_FusionChampCollabora(@xml, 89, '.implode(',', array_values($data)).')';
      try {
        $db->query($sql);
        $res = $db->fetchRow('SELECT @xml');
        $texte_a_inserer = $res['@xml'];
      } catch (Exception $e) {
        $texte_a_inserer = '#  : CHAMP INEXISTANT#';
      }
      $this->logger->debug('[SES - 2.2.1 - champ de fusion] '.$champfusion.' | '.$texte_a_inserer);			
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[SESDEBUG - 2.2.1 - champ de fusion] '.$champfusion.' | '.$texte_a_inserer);
      
      $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position1).substr($xmlContentTextTmp, $position2);
      $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position1, 0);
      $position1 = strpos($xmlContentTextTmp, '{taq}');
    }
    
    $this->logger->debug('[SES - 2.2.1 - XML après] '.$xmlContentTextTmp);
    //if ($session->UserId == 1780 || $session->UserId == 3432)
    if ($session->UserId == 1780 || $session->UserId == 5307)
      $this->logger->crit('[SESDEBUG - 2.2.1 - XML après] '.$xmlContentTextTmp);
    
    $data = [
            'in_fkClient' => intval($session->ClientId),
            'in_fkDossier' => intval($session->DossierId),
            'in_DocId' => $DocumentId
        ];
    $sql = 'CALL PS_DcCourrierEmis_FusionCollabora(@xml, 89, '.implode(',', array_values($data)).')';
    $this->logger->debug('[SES - 2.2.1 - SQL] '.$sql);
    if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[SESDEBUG - 2.2.1 - SQL] '.$sql);
    $db->query($sql);
    $xmlContent2 = simplexml_load_string($xmlContentTextTmp);
    $newFileContent = $PathTmpFolder.'/content.xml';
    $xmlContent2->asXML($newFileContent);		
    
    // 2.2.2 Fusion STYLES
    $this->logger->debug('[SES - 2.2.2 - DEBUT Fusion STYLES]');
    if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[SESDEBUG - 2.2.2 - DEBUT Fusion STYLES]');
    $xmlStyles = simplexml_load_file($PathTmpFolder.'/styles.xml');
    $xmlStylesTextTmp = $xmlStyles->asXML();
    
    // Suppression Header
    if ($AfficheEnTete == 0) {
      $this->logger->debug('[SES - 2.2.2 - DEBUT Suppression Header1]');
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[SESDEBUG - 2.2.2 - DEBUT Suppression Header1]');
      $position1 = strpos($xmlStylesTextTmp, '<style:header>');
      while ($position1 !== false) {
        $position2 = strpos($xmlStylesTextTmp, '</style:header>', $position1) + strlen('</style:header>');
        $texte_a_inserer = '<style:header><text:tab/></style:header>';
        $xmlStylesTextTmp = substr($xmlStylesTextTmp, 0, $position1).substr($xmlStylesTextTmp, $position2);
        $xmlStylesTextTmp = substr_replace($xmlStylesTextTmp, $texte_a_inserer, $position1, 0);
        $position1 = strpos($xmlStylesTextTmp, '<style:header>', $position1 + 10);
      }
      // $this->logger->debug('[SES - 2.2.2 - DEBUT Suppression Header2]');
      // $position1 = strpos($xmlStylesTextTmp, '<style:header-style>');
      // while ($position1 !== false) {
        // $position2 = strpos($xmlStylesTextTmp, '</style:header-style>', $position1) + strlen('</style:header-style>');
        // $texte_a_inserer = '<style:header-style></style:header-style>';
        // $xmlStylesTextTmp = substr($xmlStylesTextTmp, 0, $position1).substr($xmlStylesTextTmp, $position2);
        // $xmlStylesTextTmp = substr_replace($xmlStylesTextTmp, $texte_a_inserer, $position1, 0);
        // $position1 = strpos($xmlStylesTextTmp, '<style:header-style>', $position1 + 10);
      // }
      $this->logger->debug('[SES - 2.2.2 - DEBUT Suppression Header3]');
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[SESDEBUG - 2.2.2 - DEBUT Suppression Header3]');
      $position1 = strpos($xmlStylesTextTmp, '<style:header-first>');
      while ($position1 !== false) {
        $position2 = strpos($xmlStylesTextTmp, '</style:header-first>', $position1) + strlen('</style:header-first>');
        $texte_a_inserer = '<style:header-first><text:tab/></style:header-first>';
        $xmlStylesTextTmp = substr($xmlStylesTextTmp, 0, $position1).substr($xmlStylesTextTmp, $position2);
        $xmlStylesTextTmp = substr_replace($xmlStylesTextTmp, $texte_a_inserer, $position1, 0);
        $position1 = strpos($xmlStylesTextTmp, '<style:header-first>', $position1 + 10);
      }
    }
    $this->logger->debug('[SES - 2.2.2 - FIN Suppression Header]');
    if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[SESDEBUG - 2.2.2 - FIN Suppression Header]');
    // Suppression Footer
    if ($AffichePiedDePage == 0) {
      $this->logger->debug('[SES - 2.2.2 - DEBUT Suppression Footer1]');
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[SESDEBUG - 2.2.2 - DEBUT Suppression Footer1]');
      $position1 = strpos($xmlStylesTextTmp, '<style:footer>');
      while ($position1 !== false) {
        $position2 = strpos($xmlStylesTextTmp, '</style:footer>', $position1) + strlen('</style:footer>');
        $texte_a_inserer = '<style:footer><text:tab/></style:footer>';
        $xmlStylesTextTmp = substr($xmlStylesTextTmp, 0, $position1).substr($xmlStylesTextTmp, $position2);
        $xmlStylesTextTmp = substr_replace($xmlStylesTextTmp, $texte_a_inserer, $position1, 0);
        $position1 = strpos($xmlStylesTextTmp, '<style:footer>', $position1 + 10);
      }
      // $this->logger->debug('[SES - 2.2.2 - DEBUT Suppression Footer2]');
      // $position1 = strpos($xmlStylesTextTmp, '<style:footer-style>');
      // while ($position1 !== false) {
        // $position2 = strpos($xmlStylesTextTmp, '</style:footer-style>', $position1) + strlen('</style:footer-style>');
        // $texte_a_inserer = '<style:footer-style></style:footer-style>';
        // $xmlStylesTextTmp = substr($xmlStylesTextTmp, 0, $position1).substr($xmlStylesTextTmp, $position2);
        // $xmlStylesTextTmp = substr_replace($xmlStylesTextTmp, $texte_a_inserer, $position1, 0);
        // $position1 = strpos($xmlStylesTextTmp, '<style:footer-style>', $position1 + 10);
      // }
      $this->logger->debug('[SES - 2.2.2 - DEBUT Suppression Footer3]');
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[SESDEBUG - 2.2.2 - DEBUT Suppression Footer3]');
      $position1 = strpos($xmlStylesTextTmp, '<style:footer-first>');
      while ($position1 !== false) {
        $position2 = strpos($xmlStylesTextTmp, '</style:footer-first>', $position1) + strlen('</style:footer-first>');
        $texte_a_inserer = '<style:footer-first><text:tab/></style:footer-first>';
        $xmlStylesTextTmp = substr($xmlStylesTextTmp, 0, $position1).substr($xmlStylesTextTmp, $position2);
        $xmlStylesTextTmp = substr_replace($xmlStylesTextTmp, $texte_a_inserer, $position1, 0);
        $position1 = strpos($xmlStylesTextTmp, '<style:footer-first>', $position1 + 10);
      }
    }
    $this->logger->debug('[SES - 2.2.2 - FIN Suppression Footer]');
    if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[SESDEBUG - 2.2.2 - FIN Suppression Footer]');
    
    //Ajout de Signature1 dans le Styles du modèle SI pas option SIGN_VAL
    if ($SignVal == 1 && !is_null($PathSign) && $CourAutPositionSign == 0) {
      $position = strpos($xmlStylesTextTmp, '<office:styles>') + strlen('<office:styles>');
      $texte_a_inserer = '<draw:fill-image draw:name="Signature1" xlink:href="Pictures/10000000000001F4000000C94BCEA4343FB6EA30.jpg" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/>';
      $xmlStylesTextTmp = substr_replace($xmlStylesTextTmp, $texte_a_inserer, $position, 0);
      $this->logger->debug('[SES - 2.2.2 - Styles XML après Ajout Signature1] '.$xmlStylesTextTmp);
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[SESDEBUG - 2.2.2 - Styles XML après Ajout Signature1] ');
    }
    
    $position1 = strpos($xmlStylesTextTmp, '{taq}');
    while ($position1 !== false) {
      $position2 = strpos($xmlStylesTextTmp, '{/taq}', $position1) + strlen('{/taq}');
      $champfusion = substr($xmlStylesTextTmp, $position1, $position2 - $position1);
      $data = [
        'in_fkClient' => intval($session->ClientId),
        'in_fkDossier' => intval($session->DossierId),
        'in_DocId' => $DocumentId,
        'in_xml' => "'".str_replace("'", "''", $champfusion)."'"
      ];
      $sql = 'CALL PS_DcCourrierEmis_FusionChampCollabora(@xml, 89, '.implode(',', array_values($data)).')';
      try {
        $db->query($sql);
        $res = $db->fetchRow('SELECT @xml');
        $texte_a_inserer = $res['@xml'];
      } catch (Exception $e) {
        $texte_a_inserer = '#  : CHAMP INEXISTANT#';
      }
      $this->logger->debug('[SES - 2.2.2 - champ de fusion] '.$champfusion.' | '.$texte_a_inserer);
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[SESDEBUG - 2.2.2 - champ de fusion] '.$champfusion.' | '.$texte_a_inserer);
      
      $xmlStylesTextTmp = substr($xmlStylesTextTmp, 0, $position1).substr($xmlStylesTextTmp, $position2);
      $xmlStylesTextTmp = substr_replace($xmlStylesTextTmp, $texte_a_inserer, $position1, 0);
      $position1 = strpos($xmlStylesTextTmp, '{taq}');
    }
    
    $this->logger->debug('[SES - 2.2.2 - XML après] '.$xmlStylesTextTmp);
    if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[SESDEBUG - 2.2.2 - XML après] ');
        $xmlStyles2 = simplexml_load_string($xmlStylesTextTmp);
    $newFileStyles = $PathTmpFolder.'/styles.xml';
    $xmlStyles2->asXML($newFileStyles);
    
    //Ajout de Signature1 dans le Manifest du modèle SI pas option SIGN_VAL
    if ($SignVal == 1 && !is_null($PathSign)) {
      if ($CourAutPositionSign == 1 && $positionSign1 == true) {
        $this->logger->debug('[SES - 3 - COPY] '.$PathSign.' | TO | '.$PathTmpFolder.'/Pictures/100002010000015F000000B75C0B26ACB844CECD.png');
        if (!is_dir($PathTmpFolder.'/Pictures'))
          mkdir($PathTmpFolder.'/Pictures', 0775);
        if (!copy($PathSign, $PathTmpFolder.'/Pictures/100002010000015F000000B75C0B26ACB844CECD.png'))
          $this->logger->debug('[SES - 2.2.3 - COPY] La copie'.$PathSign.' du fichier a échoué...\n');
      } else {
        $xmlManifest = simplexml_load_file($PathTmpFolder.'/META-INF/manifest.xml');
        $xmlManifestTextTmp = $xmlManifest->asXML();
        $position = strpos($xmlManifestTextTmp, '</manifest:manifest>');
        $texte_a_inserer = '<manifest:file-entry manifest:full-path="Pictures/10000000000001F4000000C94BCEA4343FB6EA30.jpg" manifest:media-type="image/jpeg"/>';
        $xmlManifestTextTmp = substr_replace($xmlManifestTextTmp, $texte_a_inserer, $position, 0);
        $this->logger->debug('[SES - 2.2.2 - Manifest XML après Ajout Signature1] '.$xmlManifestTextTmp);
        if ($session->UserId == 1780 || $session->UserId == 5307)
          $this->logger->crit('[SESDEBUG - 2.2.2 - Manifest XML après Ajout Signature1] ');
        $xmlManifest2 = simplexml_load_string($xmlManifestTextTmp);
        $newFileManifest = $PathTmpFolder.'/META-INF/manifest.xml';
        $xmlManifest2->asXML($newFileManifest);			
        
        $this->logger->debug('[SES - 3 - COPY] '.$PathSign.' | TO | '.$PathTmpFolder.'/Pictures/10000000000001F4000000C94BCEA4343FB6EA30.jpg');
        if ($session->UserId == 1780 || $session->UserId == 5307)
          $this->logger->crit('[SESDEBUG - 3 - COPY] '.$PathSign.' | TO | '.$PathTmpFolder.'/Pictures/10000000000001F4000000C94BCEA4343FB6EA30.jpg');
        if (!is_dir($PathTmpFolder.'/Pictures'))
          mkdir($PathTmpFolder.'/Pictures', 0775);
        copy($PathSign, $PathTmpFolder.'/Pictures/10000000000001F4000000C94BCEA4343FB6EA30.jpg');
      }
    }
    
    // 2.3 ZIP .odt
    // Get real path for our folder
    $rootPath = realpath($PathTmpFolder);
    
    // Initialize archive object
    $zip = new ZipArchive();
    $zip->open($PathTmpFile, ZipArchive::CREATE | ZipArchive::OVERWRITE);
    
    // Create recursive directory iterator
    /** @var SplFileInfo[] $files */
    $files = new RecursiveIteratorIterator(
      new RecursiveDirectoryIterator($rootPath),
      RecursiveIteratorIterator::LEAVES_ONLY
    );
    
    foreach ($files as $name => $file)
    {
      // Skip directories (they would be added automatically)
      if (!$file->isDir())
      {
        // Get real and relative path for current file
        $filePath = $file->getRealPath();
        $relativePath = substr($filePath, strlen($rootPath) + 1);
        
        // Add current file to archive
        $zip->addFile($filePath, $relativePath);
      }
    }
    
    // Zip archive will be created only after closing object
    $zip->close();
    
    $this->deleteDir($PathTmpFolder);
    
    // ------------------ FIN FUSION ------------------
    $sql = 'SELECT d.Stock_doc_idSource, d.URL_acces_doc FROM tr_document d WHERE d.fkClient = :fkClient AND d.fkDossier = :fkDossier AND d.Id = :Id';
        $data = [
            'fkClient' => intval($session->ClientId),
            'fkDossier' => intval($session->DossierId),
            'Id' => $DocumentId
        ];
    $res = $db->query($sql, $data)->fetch();
    $Stock_doc_idSource = $res['Stock_doc_idSource'];
    $URL_acces_doc = $res['URL_acces_doc'];
    
    $PathProFile = '/home/taq-portail/fichier_client/'.$session->ClientId.'/'.$Stock_doc_idSource;
    copy($PathTmpFile, $PathProFile);

    $this->logger->debug('[SES - 3 - COPY] '.$PathTmpFile.' | TO | '.$PathProFile);
    if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[SESDEBUG - 3 - COPY] '.$PathTmpFile.' | TO | '.$PathProFile);
    
    
    //$config = new Zend_Config_Ini('config.ini', 'collaboraSection');
    $config = $this->collaboraConfig;
    $PathCollaboraFile = $this->collaboraConfigPathfile.$Stock_doc_idSource;
    //copy($PathTmpFile, $PathCollaboraFile);
    if (!copy($PathTmpFile, $PathCollaboraFile)) {
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[20240221 SESDEBUG - Collabora - createcourrierAction - COPY mnt KOOOOO ERREUR]');
    }
    else{
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[20240221 SESDEBUG - Collabora - createcourrierAction - COPY mnt OKKKKKKKKKKKKK]');
    }
    //$this->logger->crit('[Collabora - createcourrierAction - COPY mnt] '.$PathProFile.' | TO | '.$PathCollaboraFile);
    if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[SESDEBUG - Collabora - createcourrierAction - COPY mnt] '.$PathProFile.' | TO | '.$PathCollaboraFile);

    unlink($PathTmpFile);
    
    // UPDATE
    $path_vignette = "/home/taq-portail/fichier_client/".$session->ClientId."/vignette/".$DocumentId."_vignette.jpg";
    // Pour mise à jour xFormatFichier + DMAJ (provisoire dans l'attente de mise en place du côté de Collabora)
    $data = [ 'Vignette' => $path_vignette,'xStatut' => 'pdfGenere','xFormatFichier' => 'pdf','DMAJ' => date('Y-m-d H:i:s')];
    $where = [
      'fkClient = '.$session->ClientId.' AND Id = '.$DocumentId
    ];
    $db->update('egd.tr_document', $data, $where);
    
    // Appel du service Generateur de pdf
    //$this->logger->crit('[Collabora - createcourrierAction - getWopiPdfCreator] '.$PathProFile);
    if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[SESDEBUG - Collabora - createcourrierAction - COPY mnt] '.$PathProFile.' | TO | '.$PathCollaboraFile);
      
    if ($session->UserId == 1780 || $session->UserId == 5307)
      $this->logger->crit("[SESDEBUG - Collabora - AVANT getWopiPdfCreator - HTTP] POST ".$url);
    $this->getWopiPdfCreator($Stock_doc_idSource,'Genere');
    if ($session->UserId == 1780 || $session->UserId == 5307)
      $this->logger->crit("[SESDEBUG - Collabora - APRES getWopiPdfCreator - HTTP] POST ".$url);
    
    // Création de la vignette
    $thumbnail = new Thumbnail();
    $constante = new Constante($session->ClientId);
    $maxThumbnails = $constante->get("DcDocRecus_NbVignettesMax");
    $path_vignette = "/home/taq-portail/fichier_client/".$session->ClientId."/vignette/".$session->DocumentId."_vignette.jpg";
    $thumbnail->generate($URL_acces_doc, $path_vignette, $maxThumbnails);
    
    // redirection
    if ($Publipostage == 0) {
      $xmlfin = base64_encode(urlencode('TRANS:DossierMP/act_DcCourrierEmis_List/act_DcCourrierEmis_CompleteRead'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array('xml' => $xmlfin));
    }
    
  }
  
  public function getvignettecreatorAction()
  {
    $session = Zend_Registry::get('session');

    $clientId = $session->ClientId;
    $documentId = $this->_getParam('documentId');
    
    $this->logger->debug("[Collabora - getVignetteCreator] clientId=".$clientId." | documentId=".$documentId);

    // Création de la vignette
    $thumbnail = new Thumbnail();
    $constante = new Constante($clientId);
    $maxThumbnails = $constante->get("DcDocRecus_NbVignettesMax");
    $path_vignette = "/home/taq-portail/fichier_client/".$clientId."/vignette/".$documentId."_vignette.jpg";
    $thumbnail->generate($URL_acces_doc, $path_vignette, $maxThumbnails);
  }
  
  private function getWopiPdfCreator($docFilename, $sucessStatus)
  {
    $session = Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $sql = "SELECT CollaboraValeurPreference(89, ".$session->ClientId.", 0, 0, 'wopi_pdfGenerator', 'TXT') AS ValeurTxt;";
    $res = $db->query($sql)->fetch();
    $UrlPdfService = $res['ValeurTxt'];
    
    $config = $this->collaboraConfig;
    //$UrlPdfService = $config->collabora->wopi_pdfGenerator;
    $wopiToken = $config->collabora->wopi_token;
    
    $url = $UrlPdfService."?dbpupdate=1&doc=".$docFilename;
    
    if ($sucessStatus != null && $sucessStatus != '') $url .= '&successStatus='.$sucessStatus;
    
    //$this->logger->crit("[Collabora - getWopiPdfCreator - HTTP] POST ".$url);
    if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit("[SESDEBUG - Collabora - getWopiPdfCreator - HTTP] POST ".$url);
      
    //if(isset($wopiToken)) $headers[] .= ['Authorization: Bearer '.$wopiToken.'\r\n'];
    $headers = ['Connection: close'];
    /*
    if($json) {
      $headers[] = 'Content-Type: application/json; charset=utf-8';
      $data = json_encode($data);
    } else {
      $headers[] = 'Content-Type: multipart/form-data';
      $data = http_build_query($data);
    }
      */
      $options = [
      CURLOPT_RETURNTRANSFER => 1,                 // return web page's output
      CURLOPT_HTTPHEADER => $headers,                 // all the auth stuff etc
      CURLOPT_HEADER => false,                         // don't return headers
      // CURLINFO_HEADER_OUT => true,
      CURLOPT_FOLLOWLOCATION => true,                 // follow redirects
      CURLOPT_USERAGENT => "curl",   // who am i?
      CURLOPT_AUTOREFERER => true,                    // set referer on redirect
      CURLOPT_CONNECTTIMEOUT => 20,                   // timeout on connect
      CURLOPT_TIMEOUT => 20,                          // timeout on response
      CURLOPT_MAXREDIRS => 3,                         // stop after 2 redirects
      CURLOPT_SSL_VERIFYPEER => false,                // Disabled SSL Cert checks
      CURLOPT_POST => 1,                              // POST method
      //CURLOPT_POSTFIELDS => $data,    // everything we are posting
      ];
    
    $ch = curl_init($url);
      curl_setopt_array($ch, $options);

    if (isset($wopiToken)) {
      curl_setopt($ch, CURLOPT_HTTPHEADER, array('key: ' . $wopiToken));
      //$this->logger->debug("[Collabora - getWopiPdfCreator - HTTP] key: ".$wopiToken);
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit("[SESDEBUG - Collabora - getWopiPdfCreator - HTTP] key: ".$wopiToken);
    }
    
        $result = curl_exec($ch);
  
        curl_close($ch);
    
        //$result = json_decode($result, true);

    //$this->logger->debug("[Collabora - getWopiPdfCreator - RESULT FOR FILE] ".$docFilename." = ".$result);
    if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit("[SESDEBUG - Collabora - getWopiPdfCreator - RESULT FOR FILE] ".$docFilename." = ".$result);
    return(true);
  }

  public function deblocageodtAction()
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();

    $id2update =  intval($session->id2update);
    $Type      =  $session->Type ;
    $idclient  =  $session->ClientId;
    $ModeleId  =  $session->ModeleId;
    $DossierId  =  $session->DossierId;
    $ODTName  =  $session->ODTName;
    $directoryPath = '/mnt/collabora/';
    
    if ($Type=='cor_ct_variante')
      $filename = $idclient."_".$Type."_".$id2update.".odt";
    elseif ($Type=='DcCourrierEmis')
      $filename = $ODTName;
    elseif ($Type=='cor_ct_modele_master')
      $filename = $ODTName;
    $originalFilePath = $directoryPath . $filename;

    // verifier si le fichier existe
    if (file_exists($originalFilePath))
    {
      // Obtenir la date et l'heure actuelles
      $currentDateTime = date('YmdHis');
      // construire le nouveau nom du fichier
      $newFilename = pathinfo($filename, PATHINFO_FILENAME) . ".odt-old" . $currentDateTime;
      $newFilePath = $directoryPath . $newFilename;
      // Renommer le fichier
      if (rename($originalFilePath, $newFilePath)) {
        $this->logger->debug('[FAN - deblocageodtAction] Fichier renommé avec succès de "'.$filename.'" à "'.$newFilename.'".');
      } else {
        $this->logger->debug('[FAN - deblocageodtAction] Erreur lors du renommage du fichier "$filename".');
      }
    } else {
      // echo "Le fichier '$originalFilePath' n'existe pas.";
    }
    if ($Type=='cor_ct_variante')
    {
      $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_DcMoCourrierEmis_List/act_DcMoCourrierEmis_CompleteRead?SESSION_ModeleId='.$ModeleId));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
      
    }
    elseif ($Type=='DcCourrierEmis')
    {
      $xmlfin = base64_encode(urlencode('TRANS:DossierMP/act_DcCourrierEmis_List'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
    }
    elseif ($Type=='cor_ct_modele_master')
    {
      $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_DcMoCourrierEmis_List/act_DcMoCourrierEmis_MasterCompleteRead'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
    }
  }

  public function collaboraAction()
  {
    $session=Zend_Registry::get('session');
    $PathProMaster = '/home/taq-portail/fichier_client/modeles/'.$session->ClientId.'/'.$session->ClientId.'_cor_ct_modele_master.odt';

    $this->logger->debug('[SES - collaboraAction - 0 - START CONTROLLEUR]');
    
    if ($session->ctxActDcMoCourrierEmisActionCollabora == 3 && $session->ctxActDcMoCourrierEmisActionCollaboraSelection != '') {
      $this->logger->debug('[SES - START - collaboraAction] ACTION 3 - ACTIVATION MODELES');
      $db = Zend_Db_Table_Abstract::getDefaultAdapter();
      // UPDATE de la table cor_ct_modele
      $data = [ 'topActif' => 1];
      $where = [
        'fkClient = '.$session->ClientId.' AND Id IN ('.$session->ctxActDcMoCourrierEmisActionCollaboraSelection.')'
      ];
      $db->update('egd.cor_ct_modele', $data, $where);
      $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_DcMoCourrierEmis_List'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array('xml' => $xmlfin));
    } elseif ($session->ctxActDcMoCourrierEmisActionCollabora == 4 && $session->ctxActDcMoCourrierEmisActionCollaboraSelection != '') {
      $this->logger->debug('[SES - START - collaboraAction] ACTION 4 - DESACTIVATION MODELES');
      $db = Zend_Db_Table_Abstract::getDefaultAdapter();
      // UPDATE de la table cor_ct_modele
      $data = [ 'topActif' => 0];
      $where = [
        'fkClient = '.$session->ClientId.' AND Id IN ('.$session->ctxActDcMoCourrierEmisActionCollaboraSelection.')'
      ];
      $db->update('egd.cor_ct_modele', $data, $where);
      $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_DcMoCourrierEmis_List'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array('xml' => $xmlfin));
    } elseif ($session->ctxActDcMoCourrierEmisActionCollabora == 5 && $session->ctxActDcMoCourrierEmisActionCollaboraSelection != '') {
      $this->logger->debug('[SES - START - collaboraAction] ACTION 5 - ARCHIVAGE MODELES');
      $this->logger->debug('[LISTE MODELES] : '.$session->ctxActDcMoCourrierEmisActionCollaboraSelection);
      $db = Zend_Db_Table_Abstract::getDefaultAdapter();
      // UPDATE de la table cor_ct_modele
      $data = [ 'topArchive' => 1,'topActif' => 0];
      $where = [
        'fkClient = '.$session->ClientId.' AND Id IN ('.$session->ctxActDcMoCourrierEmisActionCollaboraSelection.')'
      ];
      $db->update('egd.cor_ct_modele', $data, $where);
      $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_DcMoCourrierEmis_List'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array('xml' => $xmlfin));
    } elseif ($session->ctxActDcMoCourrierEmisActionCollabora == 6 && $session->ctxActDcMoCourrierEmisActionCollaboraSelection != '') {
      $this->logger->debug('[SES - START - collaboraAction] ACTION 6 - DESARCHIVAGE MODELES');
      $db = Zend_Db_Table_Abstract::getDefaultAdapter();
      // UPDATE de la table cor_ct_modele
      $data = [ 'topArchive' => 0];
      $where = [
        'fkClient = '.$session->ClientId.' AND Id IN ('.$session->ctxActDcMoCourrierEmisActionCollaboraSelection.')'
      ];
      $db->update('egd.cor_ct_modele', $data, $where);
      $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_DcMoCourrierEmis_List'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array('xml' => $xmlfin));
    }

    if (!file_exists($PathProMaster)) {
      $this->logger->debug('[SES - START - collaboraAction] MASTER INEXISTANT');
      $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_DcMoCourrierEmis_List'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array('xml' => $xmlfin));
    } else {
      if ($session->ctxActDcMoCourrierEmisActionCollabora == 1 && $session->ctxActDcMoCourrierEmisActionCollaboraSelection != '') {
        $this->logger->debug('[SES - START - collaboraAction] ACTION 1 - MAJ');
        $this->fusionMaster();
      } elseif ($session->ctxActDcMoCourrierEmisActionCollabora == 2 && $session->ctxActDcMoCourrierEmisActionCollaboraSelection != '') {
        $this->logger->debug('[SES - START - collaboraAction] ACTION 2 - MIGRATION MODELES');
        if ($session->UserId == 1780 || $session->UserId == 5307)
          $this->logger->crit('[APOSES - START - collaboraAction] ACTION 2 - MIGRATION MODELES');
        $this->migrationModele();
      } elseif ($session->ctxActDcMoCourrierEmisActionCollabora == 0 && $session->ctxActDcMoCourrierEmisActionCollaboraSelection != '') {
        $this->logger->debug('[SES - START - collaboraAction] ACTION APASE - AJOUT ZONE DESTINATAIRE');
        $this->apaseZoneDest();
      } else {
        $this->logger->debug('[SES - START - collaboraAction] PAS ACTION ');
        $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_DcMoCourrierEmis_List'));
        $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array('xml' => $xmlfin));
      }
    }
  }
  
  public function signvaldispatchAction()
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $this->logger->debug('[SES - signValDispatch - 0 - START CONTROLLEUR]');
    
    $sql = "SELECT ValeurPreference_v3(89, ".$session->ClientId.", 0, 0, 'CourAutPositionSign', 'STD') AS CourAutPositionSign;";
    $res = $db->query($sql)->fetch();
    
    if ($res['CourAutPositionSign'] == 1)
      $this->signvalnewAction();
    else
      $this->signvalAction();
  }
  public function signvalnewAction()
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
    $this->logger->debug('[SES - signValNew - 0 - START CONTROLLEUR]');
    
    // 1. Récupération des informations liées au document
    $sql = "SELECT d.Stock_doc_idSource, d.URL_acces_doc
          , CASE
            WHEN FIND_IN_SET('SIGN_VAL', cc.Options) AND d.xStatut IN ('SignatureResp', 'SignatureSup') THEN 1
            ELSE 2
            END AS SignVal1 -- 1 oui 2 non
          , CASE
            WHEN FIND_IN_SET('SIGN_VAL', cc.Options) AND d.xStatut = 'SignatureSup' THEN 1
            ELSE 2
            END AS SignVal2 -- 1 oui 2 non
          , dcsign.URL_acces_doc AS PathSign
          , dcsign2.URL_acces_doc  AS PathSignSup
          , fn_Transform_Texte_Collabora(v.DataSignataire) AS DataSignataire
          , fn_Transform_Texte_Collabora(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(v.DataSignataireSup, '{taq}EMETTEUR_PP_TITRE{/taq}',pp.EMETTEUR_PP_TITRE), '{taq}EMETTEUR_PP_FONCTION{/taq}', pp.EMETTEUR_PP_FONCTION),'{taq}EMETTEUR_PP_PRENOM{/taq}',pp.EMETTEUR_PP_PRENOM),'{taq}EMETTEUR_PP_NOM{/taq}',pp.EMETTEUR_PP_NOM),'{taq}EMETTEUR_PP_NOMUSAGE{/taq}',pp.EMETTEUR_PP_NOMUSAGE),'{taq}EMETTEUR_PP_DENOMINATION{/taq}',pp.EMETTEUR_PP_DENOMINATION)) AS DataSignataireSup
          , d.xStatut
        FROM tr_document d
        JOIN cor_ct_variante v ON v.Id=d.Courrier_fkVariante
        JOIN ecommerce.compte_client cc ON cc.ccl_id=d.fkClient
        LEFT JOIN dccourrieremis_source emetpp ON emetpp.fkClient=d.fkClient AND emetpp.fkDocument=d.Id AND emetpp.a_xType='Emet_pp'
        LEFT JOIN peusers us ON us.fkClient=d.fkClient AND us.uti_id=emetpp.Objet_Id
        LEFT JOIN tr_document dcsign ON dcsign.fkClient=d.fkClient AND dcsign.Id=us.fkSignature
        LEFT JOIN peusers us2 ON us2.fkClient=d.fkClient AND us2.jos_users_id=d.Rapport_param04
        LEFT JOIN tr_document dcsign2 ON dcsign2.fkClient=d.fkClient AND dcsign2.Id=us2.fkSignature
        LEFT JOIN publi_emetteur_pp pp ON pp.fkClient=d.fkClient AND pp.EMETTEUR_PP_ID=us2.uti_id
        WHERE d.fkClient = :fkClient AND d.fkDossier = :fkDossier AND d.Id = :Id";
        $data = [
            'fkClient' => intval($session->ClientId),
            'fkDossier' => intval($session->DossierId),
            'Id' => intval($session->DocumentId)
        ];
    
        $this->logger->debug('[SES - 1 - SQL] '.print_r([
        'query' => $sql,
        'data' => $data
      ], true));
    
    $res = $db->query($sql, $data)->fetch();
    $Stock_doc_idSource = $res['Stock_doc_idSource'];
    $URL_acces_doc = $res['URL_acces_doc'];
    $SignVal1 = $res['SignVal1'];
    $SignVal2 = $res['SignVal2'];
    $PathSign = $res['PathSign'];
    $PathSignSup = $res['PathSignSup'];
    $DataSignataire = $res['DataSignataire'];
    $DataSignataireSup = $res['DataSignataireSup'];
    $xStatut = $res['xStatut'];
    
    // 1.1 Si le fichier n'est pas en cours de modification, 
    $PathCollaboraFile = $this->collaboraConfigPathfile.$Stock_doc_idSource;
    if ($session->UserId == 1780 || $session->UserId == 5307)
      $this->logger->crit('[APOSES - Collabora - signvalnew] PathCollaboraFile :'.$PathCollaboraFile);

    if (!file_exists($PathCollaboraFile)){
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[APOSES - Collabora - signvalnew - Oui Signature]');
      // 2. Si le path des signatures n'est pas null, alors on peut signer
      if (($SignVal2 == 1 && !is_null($PathSignSup)) || ($SignVal1 == 1 && $SignVal2 == 2 && !is_null($PathSign))) {
        $PathTmpFolder = '/home/exploitation/collabora/tmpfolder/'.$session->DocumentId;
        $PathProFile = '/home/taq-portail/fichier_client/'.$session->ClientId.'/'.$Stock_doc_idSource;
        $PathTmpFile = '/home/exploitation/collabora/tmpfolder/'.$session->DocumentId.'.odt';
        if ($session->UserId == 1780 || $session->UserId == 5307)
          $this->logger->crit('[APOSES - Collabora - signvalnew - 2.0] '.$PathProFile);
        
        // 2.1 UNZIP .odt
        $unzip = new ZipArchive;
        $res = $unzip->open($PathProFile);
        if ($res === TRUE) {
          $unzip->extractTo($PathTmpFolder.'/');
          $unzip->close();
        } else {
          $this->logger->crit('[APOSES - Collabora - signvalnew - erreur unzip] res='.$res.' | '.$PathTmpFolder);
        }
        
        // 2.2.1 Fusion CONTENT
        $contentPath = $PathTmpFolder.'/content.xml';
        $xmlContent = simplexml_load_file($PathTmpFolder.'/content.xml');
        if ($xmlContent === false) {
          if (file_exists($contentPath))
            $this->logger->debug('[APOSES - Collabora - signvalnew - contentPath ok] '.$contentPath);
          else
            $this->logger->debug('[APOSES - Collabora - signvalnew - contentPath KO] '.$contentPath);
          if (file_exists($PathProFile))
            $this->logger->debug('[APOSES - Collabora - signvalnew - PathProFile ok] '.$PathProFile);
          else
            $this->logger->debug('[APOSES - Collabora - signvalnew - PathProFile KO] '.$PathProFile);
        }
        $xmlContentTextTmp = $xmlContent->asXML();
        
        $position = strpos($xmlContentTextTmp, '<style:style style:name="TAQ_T1"');
        if ($position !== true) {
          $position = strpos($xmlContentTextTmp, '<office:automatic-styles>') + strlen('<office:automatic-styles>');
          $texte_a_inserer = $this->styleTAQ();
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position, 0);
        }
        $positionSign1 = strpos($xmlContentTextTmp, 'draw:name="Sign1"');
        $positionSign2 = strpos($xmlContentTextTmp, 'draw:name="Sign2"');
          
        $position = strpos($xmlContentTextTmp, '<office:automatic-styles>') + strlen('<office:automatic-styles>');
        if ($SignVal2 == 1 && $positionSign2 == true) {
          $texte_a_inserer = '<style:style style:name="TAQSign2fr1" style:family="graphic" style:parent-style-name="Frame">
                                <style:graphic-properties fo:margin-left="0cm" fo:margin-right="0cm" fo:margin-top="0cm" fo:margin-bottom="0cm" style:run-through="foreground" style:wrap="dynamic" style:number-wrapped-paragraphs="no-limit" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" fo:padding="0cm" fo:border="none" style:shadow="none" draw:shadow-opacity="100%"/>
                              </style:style>
                              <style:style style:name="TAQSign2P1" style:family="paragraph" style:parent-style-name="Caption">
                                <style:paragraph-properties fo:margin-top="0cm" fo:margin-bottom="0cm" style:contextual-spacing="false" fo:line-height="115%" fo:text-align="center" style:justify-single-word="false"/>
                                <style:text-properties fo:font-style="normal" style:font-style-asian="normal" style:font-style-complex="normal"/>
                              </style:style>
                              <style:style style:name="TAQSign2P2" style:family="paragraph" style:parent-style-name="Caption">
                                <style:paragraph-properties fo:margin-top="0.111cm" fo:margin-bottom="0.111cm" style:contextual-spacing="false" fo:text-align="center" style:justify-single-word="false"/>
                                <style:text-properties fo:font-style="normal" style:font-style-asian="normal" style:font-style-complex="normal"/>
                              </style:style>';
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position, 0);
          
          $position1 = strpos($xmlContentTextTmp, 'draw:name="Sign2"');
          $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] pos1='.$position1);
          $position2 = strripos(substr($xmlContentTextTmp, 0, $position1), '<draw:frame');
          $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] pos2='.$position2);
          $position3 = strpos(substr($xmlContentTextTmp, $position1), '</draw:frame>') + strlen('</draw:frame>') + $position1;
          $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] pos3='.$position3);
          
          $position4 = strpos(substr($xmlContentTextTmp, $position1), 'svg:x="') + strlen('svg:x="') + $position1;
          $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] pos4='.$position4);
          $position5 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:y="') + $position1;
          $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] pos5='.$position5);
          
          $position6 = strpos(substr($xmlContentTextTmp, $position1), 'svg:y="') + strlen('svg:y="') + $position1;
          $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] pos6='.$position6);
          $position7 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:width="') + $position1;
          $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] pos7='.$position7);
          
          $posXsign2 = substr($xmlContentTextTmp, $position4, $position5 - $position4);
          $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] posXsign2='.$posXsign2);
          
          $posYsign2 = substr($xmlContentTextTmp, $position6, $position7 - $position6);
          $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] posYsign2='.$posYsign2);
          
          $texte_a_insererBEGIN = '<draw:frame draw:style-name="TAQSign2fr1" draw:name="CadreSign2" text:anchor-type="char" svg:x="'.$posXsign2.'cm" svg:y="'.$posYsign2.'cm" svg:width="8.50cm" draw:z-index="2">
                                    <draw:text-box fo:min-height="3.874cm">
                                      <text:p text:style-name="TAQSign2P1">'.$DataSignataireSup;
          $texte_a_insererEND = '</text:p>
                                  </draw:text-box>
                                </draw:frame>';
                                
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_insererEND, $position3, 0);
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position6)."0.90".substr($xmlContentTextTmp, $position7);
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position4)."0".substr($xmlContentTextTmp, $position5);
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_insererBEGIN, $position2, 0);
        } else {
          if ($positionSign1 == true) {
            $texte_a_inserer = '<style:style style:name="TAQSign1fr1" style:family="graphic" style:parent-style-name="Frame">
                                  <style:graphic-properties fo:margin-left="0cm" fo:margin-right="0cm" fo:margin-top="0cm" fo:margin-bottom="0cm" style:run-through="foreground" style:wrap="dynamic" style:number-wrapped-paragraphs="no-limit" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" fo:padding="0cm" fo:border="none" style:shadow="none" draw:shadow-opacity="100%"/>
                                </style:style>
                                <style:style style:name="TAQSign1P1" style:family="paragraph" style:parent-style-name="Caption">
                                  <style:paragraph-properties fo:margin-top="0cm" fo:margin-bottom="0cm" style:contextual-spacing="false" fo:line-height="115%" fo:text-align="center" style:justify-single-word="false"/>
                                  <style:text-properties fo:font-style="normal" style:font-style-asian="normal" style:font-style-complex="normal"/>
                                </style:style>
                                <style:style style:name="TAQSign1P2" style:family="paragraph" style:parent-style-name="Caption">
                                  <style:paragraph-properties fo:margin-top="0.111cm" fo:margin-bottom="0.111cm" style:contextual-spacing="false" fo:text-align="center" style:justify-single-word="false"/>
                                  <style:text-properties fo:font-style="normal" style:font-style-asian="normal" style:font-style-complex="normal"/>
                                </style:style>';
            $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position, 0);
            
            $position1 = strpos($xmlContentTextTmp, 'draw:name="Sign1"');
            $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] pos1='.$position1);
            $position2 = strripos(substr($xmlContentTextTmp, 0, $position1), '<draw:frame');
            $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] pos2='.$position2);
            $position3 = strpos(substr($xmlContentTextTmp, $position1), '</draw:frame>') + strlen('</draw:frame>') + $position1;
            $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] pos3='.$position3);
            
            $position4 = strpos(substr($xmlContentTextTmp, $position1), 'svg:x="') + strlen('svg:x="') + $position1;
            $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] pos4='.$position4);
            $position5 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:y="') + $position1;
            $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] pos5='.$position5);
            
            $position6 = strpos(substr($xmlContentTextTmp, $position1), 'svg:y="') + strlen('svg:y="') + $position1;
            $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] pos6='.$position6);
            $position7 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:width="') + $position1;
            $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] pos7='.$position7);
            
            $posXsign1 = substr($xmlContentTextTmp, $position4, $position5 - $position4);
            $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] posXsign1='.$posXsign1);
            
            $posYsign1 = substr($xmlContentTextTmp, $position6, $position7 - $position6);
            $this->logger->debug('[APOSES - Collabora - signvalnew - Signatures] posYsign1='.$posYsign1);
            
            $texte_a_insererBEGIN = '<draw:frame draw:style-name="TAQSign1fr1" draw:name="CadreSign1" text:anchor-type="char" svg:x="'.$posXsign1.'cm" svg:y="'.$posYsign1.'cm" svg:width="8.50cm" draw:z-index="2">
                                      <draw:text-box fo:min-height="3.874cm">
                                        <text:p text:style-name="TAQSign1P1">'.$DataSignataire;
            $texte_a_insererEND = '</text:p>
                                    </draw:text-box>
                                  </draw:frame>';
                                  
            $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_insererEND, $position3, 0);
            $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position6)."0.90".substr($xmlContentTextTmp, $position7);
            $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position4)."0".substr($xmlContentTextTmp, $position5);
            $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_insererBEGIN, $position2, 0);
          }
        }
        
        // suppression du double header si présent
        $position05 = strpos($xmlContentTextTmp, '<text:p text:style-name="TAQ_P0"/>');
        if ($position05 !== false) {
          $position5 = strpos($xmlContentTextTmp, '<text:p text:style-name="P0"/>');
          $position55 = $position5 + strlen('<text:p text:style-name="P0"/>');
          if ($position5 !== false) {
            $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position5).substr($xmlContentTextTmp, $position55);
          }
        }
        
        $this->logger->debug('[SES - 2.2.2 - Content XML après Ajout Signatures] '.$xmlContentTextTmp);
        
        $position1 = strpos($xmlContentTextTmp, '{taq}');
        while ($position1 !== false) {
          $position2 = strpos($xmlContentTextTmp, '{/taq}', $position1) + strlen('{/taq}');
          $champfusion = substr($xmlContentTextTmp, $position1, $position2 - $position1);
          $data = [
          'in_fkClient' => intval($session->ClientId),
          'in_fkDossier' => intval($session->DossierId),
          'in_DocId' => intval($session->DocumentId),
          'in_xml' => "'".str_replace("'", "''", $champfusion)."'"
          ];
          $sql = 'CALL PS_DcCourrierEmis_FusionChampCollabora(@xml, 89, '.implode(',', array_values($data)).')';
          try {
            $db->query($sql);
            $res = $db->fetchRow('SELECT @xml');
            $texte_a_inserer = $res['@xml'];
          } catch (Exception $e) {
            $texte_a_inserer = '#  : CHAMP INEXISTANT#';
          }
          //$texte_a_inserer = $res['@xml'];
          $this->logger->debug('[SES - 2.2.1 - champ de fusion] '.$champfusion.' | '.$texte_a_inserer);
          
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position1).substr($xmlContentTextTmp, $position2);
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position1, 0);
          $position1 = strpos($xmlContentTextTmp, '{taq}');
        }
        
        $this->logger->debug('[SES - 2.2.1 - XML après] '.$xmlContentTextTmp);
        $xmlContent2 = simplexml_load_string($xmlContentTextTmp);
        $newFileContent = $PathTmpFolder.'/content.xml';
        $xmlContent2->asXML($newFileContent);
        
        
        // 2.2.3 PICTURES
        if ($SignVal2 == 1 && $positionSign2 == true) {
          $this->logger->debug('[SES - 2.2.3 - COPY] '.$PathSignSup.' | TO | '.$PathTmpFolder.'/Pictures/100002010000015F000000B717C62D4FA09D36B2.png');
          if (!is_dir($PathTmpFolder.'/Pictures'))
            mkdir($PathTmpFolder.'/Pictures', 0775);
          if (!copy($PathSignSup, $PathTmpFolder.'/Pictures/100002010000015F000000B717C62D4FA09D36B2.png'))
            $this->logger->debug('[SES - 2.2.3 - COPY] La copie'.$PathSignSup.' du fichier a échoué...\n');
        } else {
          if ($positionSign1 == true) {
            $this->logger->debug('[SES - 3 - COPY] '.$PathSign.' | TO | '.$PathTmpFolder.'/Pictures/100002010000015F000000B75C0B26ACB844CECD.png');
            if (!is_dir($PathTmpFolder.'/Pictures'))
              mkdir($PathTmpFolder.'/Pictures', 0775);
            if (!copy($PathSign, $PathTmpFolder.'/Pictures/100002010000015F000000B75C0B26ACB844CECD.png'))
              $this->logger->debug('[SES - 2.2.3 - COPY] La copie'.$PathSign.' du fichier a échoué...\n');
          }
        }
        
        // 2.3 ZIP .odt
        // Get real path for our folder
        $rootPath = realpath($PathTmpFolder);
        
        // Initialize archive object
        $zip = new ZipArchive();
        $zip->open($PathTmpFile, ZipArchive::CREATE | ZipArchive::OVERWRITE);
        
        // Create recursive directory iterator
        // @var SplFileInfo[] $files 
        $files = new RecursiveIteratorIterator(
          new RecursiveDirectoryIterator($rootPath),
          RecursiveIteratorIterator::LEAVES_ONLY
        );
        
        foreach ($files as $name => $file)
        {
          // Skip directories (they would be added automatically)
          if (!$file->isDir())
          {
          // Get real and relative path for current file
          $filePath = $file->getRealPath();
          $relativePath = substr($filePath, strlen($rootPath) + 1);
          
          // Add current file to archive
          $zip->addFile($filePath, $relativePath);
          }
        }
        
        // Zip archive will be created only after closing object
        $zip->close();
        
        $this->deleteDir($PathTmpFolder);
        
        copy($PathTmpFile, $PathProFile);
        $this->logger->debug('[SES - 3 - COPY] '.$PathTmpFile.' | TO | '.$PathProFile);
        
        
        // copie de l'odt sur Collabora
        //$config = new Zend_Config_Ini('config.ini', 'collaboraSection');
        $config = $this->collaboraConfig;
        $PathCollaboraFile = $config->collabora->path_file.$Stock_doc_idSource;
        copy($PathTmpFile, $PathCollaboraFile);
        //$this->logger->crit('[Collabora - signvalAction - COPY mnt] '.$PathProFile.' | TO | '.$PathCollaboraFile);

        unlink($PathTmpFile);
        
        // UPDATE
        $data = [ 'xStatut' => 'pdf'.$xStatut,'DMAJ' => date('Y-m-d H:i:s')];
        $where = [
          'fkClient = '.$session->ClientId.' AND Id = '.$session->DocumentId
        ];
        $db->update('egd.tr_document', $data, $where);
        
        // Appel du service Generateur de pdf
        //$this->logger->crit('[Collabora - signvalAction - getWopiPdfCreator] '.$PathProFile);
        $this->getWopiPdfCreator($Stock_doc_idSource,$xStatut);
        
        // Création de la vignette
        $thumbnail = new Thumbnail();
        $constante = new Constante($session->ClientId);
        $maxThumbnails = $constante->get("DcDocRecus_NbVignettesMax");
        $path_vignette = "/home/taq-portail/fichier_client/".$session->ClientId."/vignette/".$session->DocumentId."_vignette.jpg";
        $thumbnail->generate($URL_acces_doc, $path_vignette, $maxThumbnails);
        
      } else {
        if ($SignVal2 == 1) {
          $data = [ 'xStatut' => 'SignatureResp' ];
          $this->logger->debug('[SES - ERREUR signature] $SignVal2='.$SignVal2.' | $PathSignSup='.$PathSignSup);
        }
        else {
          $data = [ 'xStatut' => 'OkPourEnvoi' ];
          $this->logger->debug('[SES - ERREUR signature] $SignVal1='.$SignVal1.' | $PathSign='.$PathSign);
        }
        // UPDATE
        $where = [
          'fkClient = '.$session->ClientId.' AND Id = '.$session->DocumentId
        ];
        $db->update('egd.tr_document', $data, $where);
      }
    }
    else {
      if ($SignVal2 == 1) {
        $new_Statut = 'SignatureResp';
        //$data = [ 'xStatut' => 'SignatureResp' ];
        $odt_ouvert = 1;
      }
      else {
        $new_Statut = 'OkPourEnvoi';
        //$data = [ 'xStatut' => 'OkPourEnvoi' ];
        $odt_ouvert = 2;
      }
      $this->logger->debug('[APO] 1.3 Non Signature car odt ouvert');
      $sql = 'CALL PS_DcCourrierEmis_UpdateStatut_Val_V2(@xml, 89, '.$session->ClientId.','.$session->DossierId.','.$session->DocumentId.',"'.$new_Statut.'")';
      $db->query($sql);
      $res = $db->fetchRow("SELECT @xml");
      $data = simplexml_load_string($res['@xml']);
      if ($data->param->paramValue == "001")
        $Erreur = 0;
      else
        $Erreur = 1;
    }
    
    if ($odt_ouvert == 1)
      $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_AssTr_DcCourrierEmis_SignatureSup/act_AssTr_DcCourrierEmis_SignatureSupVal?POST_id2update='.$session->DocumentId.'#et#SESSION_DossierId='.$session->DossierId.'#et#SESSION_DocumentId='.$session->DocumentId.'#et#POST_Code_Erreur='.$Erreur));
    elseif ($odt_ouvert == 2)
      $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_AssTr_DcCourrierEmis_Signature/act_AssTr_DcCourrierEmis_SignatureVal?POST_id2update='.$session->DocumentId.'#et#SESSION_DossierId='.$session->DossierId.'#et#SESSION_DocumentId='.$session->DocumentId.'#et#POST_Code_Erreur='.$Erreur));
    elseif ($SignVal2 == 1)
    {
      $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_AssTr_DcCourrierEmis_SignatureSup'));
      $session->DossierId = 0;
    }
    else
    {
      $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_AssTr_DcCourrierEmis_Signature'));
      $session->DossierId = 0;
    }
    $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array('xml' => $xmlfin));
 }
  
  public function signvalAction()
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
    $this->logger->debug('[SES - signVal - 0 - START CONTROLLEUR]');
    
    // ----------------- FUSION DU DOCUMENT ---------------------------------
    
    // 1. Récupération des informations liées au document
    $sql = "SELECT d.Stock_doc_idSource
          , CASE
            WHEN FIND_IN_SET('SIGN_VAL', cc.Options) AND d.xStatut IN ('SignatureResp', 'SignatureSup') THEN 1
            ELSE 2
            END AS SignVal1 -- 1 oui 2 non
          , CASE
            WHEN FIND_IN_SET('SIGN_VAL', cc.Options) AND d.xStatut = 'SignatureSup' THEN 1
            ELSE 2
            END AS SignVal2 -- 1 oui 2 non
          , dcsign.URL_acces_doc AS PathSign
          , dcsign2.URL_acces_doc  AS PathSignSup
          , fn_Transform_Texte_Collabora(v.DataSignataire) AS DataSignataire
          -- , fn_Transform_Texte_Collabora(v.DataSignataireSup) AS DataSignataireSup
          , fn_Transform_Texte_Collabora(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(v.DataSignataireSup, '{taq}EMETTEUR_PP_TITRE{/taq}',pp.EMETTEUR_PP_TITRE), '{taq}EMETTEUR_PP_FONCTION{/taq}', pp.EMETTEUR_PP_FONCTION),'{taq}EMETTEUR_PP_PRENOM{/taq}',pp.EMETTEUR_PP_PRENOM),'{taq}EMETTEUR_PP_NOM{/taq}',pp.EMETTEUR_PP_NOM),'{taq}EMETTEUR_PP_NOMUSAGE{/taq}',pp.EMETTEUR_PP_NOMUSAGE),'{taq}EMETTEUR_PP_DENOMINATION{/taq}',pp.EMETTEUR_PP_DENOMINATION)) AS DataSignataireSup
          , d.xStatut
        FROM tr_document d
        JOIN cor_ct_variante v ON v.Id=d.Courrier_fkVariante
        JOIN ecommerce.compte_client cc ON cc.ccl_id=d.fkClient
        LEFT JOIN dccourrieremis_source emetpp ON emetpp.fkClient=d.fkClient AND emetpp.fkDocument=d.Id AND emetpp.a_xType='Emet_pp'
        LEFT JOIN peusers us ON us.fkClient=d.fkClient AND us.uti_id=emetpp.Objet_Id
        LEFT JOIN tr_document dcsign ON dcsign.fkClient=d.fkClient AND dcsign.Id=us.fkSignature
        LEFT JOIN peusers us2 ON us2.fkClient=d.fkClient AND us2.jos_users_id=d.Rapport_param04
        LEFT JOIN tr_document dcsign2 ON dcsign2.fkClient=d.fkClient AND dcsign2.Id=us2.fkSignature
        LEFT JOIN publi_emetteur_pp pp ON pp.fkClient=d.fkClient AND pp.EMETTEUR_PP_ID=us2.uti_id
        WHERE d.fkClient = :fkClient AND d.fkDossier = :fkDossier AND d.Id = :Id";
        $data = [
            'fkClient' => intval($session->ClientId),
            'fkDossier' => intval($session->DossierId),
            'Id' => intval($session->DocumentId)
        ];
    
        $this->logger->debug('[SES - 1 - SQL] '.print_r([
        'query' => $sql,
        'data' => $data
      ], true));
    
    $res = $db->query($sql, $data)->fetch();
    $Stock_doc_idSource = $res['Stock_doc_idSource'];
    $SignVal1 = $res['SignVal1'];
    $SignVal2 = $res['SignVal2'];
    $PathSign = $res['PathSign'];
    $PathSignSup = $res['PathSignSup'];
    $DataSignataire = $res['DataSignataire'];
    $DataSignataireSup = $res['DataSignataireSup'];
    $xStatut = $res['xStatut'];
    
    // 1.1 Si le fichier n'est pas en cours de modification, 
    $config = new Zend_Config_Ini('config.ini', 'collaboraSection');
    
    $PathCollaboraFile = $this->collaboraConfigPathfile.$Stock_doc_idSource;
    $this->logger->debug('[APO] 1.1 PathCollaboraFile :'.$PathCollaboraFile);

    if (!file_exists($PathCollaboraFile)){
      $this->logger->debug('[APO] 1.2 Oui Signature ');
      // 2. Si le path des signatures n'est pas null, alors on peut signer
      if (($SignVal2 == 1 && !is_null($PathSignSup)) || ($SignVal1 == 1 && $SignVal2 == 2 && !is_null($PathSign))) {
      $PathTmpFolder = '/home/exploitation/collabora/tmpfolder/'.$session->DocumentId;
      $PathProFile = '/home/taq-portail/fichier_client/'.$session->ClientId.'/'.$Stock_doc_idSource;
      $PathTmpFile = '/home/exploitation/collabora/tmpfolder/'.$session->DocumentId.'.odt';
      $this->logger->debug('[SES - 2.0] '.$PathProFile);
      
      // 2.1 UNZIP .odt
      $unzip = new ZipArchive;
      $res = $unzip->open($PathProFile);
      if ($res === TRUE) {
        $unzip->extractTo($PathTmpFolder.'/');
        $unzip->close();
      } else {
        $this->logger->crit('[SES - signval - erreur unzip] res='.$res.' | '.$PathTmpFolder);
      }
      
      // 2.2.1 Fusion CONTENT
      $contentPath = $PathTmpFolder.'/content.xml';
      /*if (!file_exists($contentPath)) {
        $this->logger->debug('[SES - signval - contentPath KO] '.$contentPath);
        $this->logger->debug('[SES - signval - PathProFile = ] '.$PathProFile);
        if (!file_exists($PathProFile))
          $this->logger->debug('[SES - signval - PathProFile KO] '.$PathProFile);
      }*/
      $xmlContent = simplexml_load_file($PathTmpFolder.'/content.xml');
      if ($xmlContent === false) {
        if (file_exists($contentPath))
          $this->logger->debug('[SES - signval - contentPath ok] '.$contentPath);
        else
          $this->logger->debug('[SES - signval - contentPath KO] '.$contentPath);
        if (file_exists($PathProFile))
          $this->logger->debug('[SES - signval - PathProFile ok] '.$PathProFile);
        else
          $this->logger->debug('[SES - signval - PathProFile KO] '.$PathProFile);
      }
      $xmlContentTextTmp = $xmlContent->asXML();
      
      $position = strpos($xmlContentTextTmp, '<style:style style:name="TAQ_T1"');
      if ($position !== true) {
        $position = strpos($xmlContentTextTmp, '<office:automatic-styles>') + strlen('<office:automatic-styles>');
        $texte_a_inserer = $this->styleTAQ();
        $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position, 0);
      }
      
      $position = strpos($xmlContentTextTmp, '<office:automatic-styles>') + strlen('<office:automatic-styles>');
      if ($SignVal2 == 1) {
        $texte_a_inserer = '<style:style style:name="TAQ_fr1Sign2" style:family="graphic" style:parent-style-name="Graphics">
                    <style:graphic-properties style:run-through="foreground" style:wrap="none" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" draw:fill="bitmap" draw:fill-color="#ffffff" draw:fill-image-name="Signature2" draw:fill-image-width="75%" draw:fill-image-height="75%" style:repeat="no-repeat" draw:fill-image-ref-point="bottom" fo:padding="0cm" fo:border="none" style:writing-mode="lr-tb" style:flow-with-text="true" draw:wrap-influence-on-position="once-concurrent" loext:allow-overlap="true">
                      <style:background-image xlink:href="Pictures/10000000000001F4000000C95887F66459D5394A.jpg" xlink:type="simple" xlink:actuate="onLoad" style:position="bottom center" style:repeat="no-repeat"/>
                    </style:graphic-properties>
                  </style:style>';
        $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position, 0);
        
        $position = strpos($xmlContentTextTmp, '<draw:frame draw:style-name="TAQ_fr1Sign1" draw:name="Forme1_Sign1"');
        $texte_a_inserer = '<draw:frame draw:style-name="TAQ_fr1Sign2" draw:name="Forme1_Sign2" text:anchor-type="paragraph" svg:x="1.99cm" svg:y="0.026cm" svg:width="8.103cm" svg:height="3cm" draw:z-index="99">
                      <draw:text-box>
                        <text:p text:style-name="TAQPSign0">'.$DataSignataireSup.'</text:p>
                      </draw:text-box>
                  </draw:frame>';
        $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position, 0);
      } else {
        $texte_a_inserer = '<style:style style:name="TAQPSign0" style:family="paragraph" style:parent-style-name="Standard">
                    <loext:graphic-properties draw:fill="none"/>
                    <style:paragraph-properties fo:margin-left="0cm" fo:margin-right="0cm" fo:text-align="center" style:justify-single-word="false" fo:hyphenation-ladder-count="no-limit" fo:text-indent="0cm" style:auto-text-indent="false" style:page-number="auto" fo:background-color="transparent"/>
                    <style:text-properties fo:hyphenate="true" fo:hyphenation-remain-char-count="2" fo:hyphenation-push-char-count="2" loext:hyphenation-no-caps="false"/>
                  </style:style>
                  <style:style style:name="TAQ_fr1Sign1" style:family="graphic" style:parent-style-name="Graphics">
                    <style:graphic-properties style:run-through="foreground" style:wrap="none" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" draw:fill="bitmap" draw:fill-color="#ffffff" draw:fill-image-name="Signature1" draw:fill-image-width="75%" draw:fill-image-height="75%" style:repeat="no-repeat" draw:fill-image-ref-point="bottom" fo:padding="0cm" fo:border="none" style:writing-mode="lr-tb" style:flow-with-text="true" draw:wrap-influence-on-position="once-concurrent" loext:allow-overlap="true">
                      <style:background-image xlink:href="Pictures/10000000000001F4000000C94BCEA4343FB6EA30.jpg" xlink:type="simple" xlink:actuate="onLoad" style:position="bottom center" style:repeat="no-repeat"/>
                    </style:graphic-properties>
                  </style:style>';
        $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position, 0);
        
        $position = strpos($xmlContentTextTmp, '</office:text>');
        $texte_a_inserer = '<text:line-break/><text:line-break/>
                  <text:p text:style-name="Standard">
                    <draw:frame draw:style-name="TAQ_fr1Sign1" draw:name="Forme1_Sign1" text:anchor-type="paragraph" svg:x="10.612cm" svg:y="0.026cm" svg:width="8.103cm" svg:height="3cm" draw:z-index="98">
                      <draw:text-box>
                        <text:p text:style-name="TAQPSign0">'.$DataSignataire.'</text:p>
                      </draw:text-box>
                    </draw:frame>
                  </text:p>';
        $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position, 0);
      }
      
      // suppression du double header si présent
      $position05 = strpos($xmlContentTextTmp, '<text:p text:style-name="TAQ_P0"/>');
      if ($position05 !== false) {
        $position5 = strpos($xmlContentTextTmp, '<text:p text:style-name="P0"/>');
        $position55 = $position5 + strlen('<text:p text:style-name="P0"/>');
        if ($position5 !== false) {
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position5).substr($xmlContentTextTmp, $position55);
        }
      }
      
      $this->logger->debug('[SES - 2.2.2 - Content XML après Ajout Signatures] '.$xmlContentTextTmp);
      
      $position1 = strpos($xmlContentTextTmp, '{taq}');
      while ($position1 !== false) {
        $position2 = strpos($xmlContentTextTmp, '{/taq}', $position1) + strlen('{/taq}');
        $champfusion = substr($xmlContentTextTmp, $position1, $position2 - $position1);
        $data = [
        'in_fkClient' => intval($session->ClientId),
        'in_fkDossier' => intval($session->DossierId),
        'in_DocId' => intval($session->DocumentId),
        'in_xml' => "'".str_replace("'", "''", $champfusion)."'"
        ];
        $sql = 'CALL PS_DcCourrierEmis_FusionChampCollabora(@xml, 89, '.implode(',', array_values($data)).')';
        try {
        $db->query($sql);
        $res = $db->fetchRow('SELECT @xml');
        $texte_a_inserer = $res['@xml'];
        } catch (Exception $e) {
        $texte_a_inserer = '#  : CHAMP INEXISTANT#';
        }
        //$texte_a_inserer = $res['@xml'];
        $this->logger->debug('[SES - 2.2.1 - champ de fusion] '.$champfusion.' | '.$texte_a_inserer);
        
        $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position1).substr($xmlContentTextTmp, $position2);
        $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position1, 0);
        $position1 = strpos($xmlContentTextTmp, '{taq}');
      }
      
      $this->logger->debug('[SES - 2.2.1 - XML après] '.$xmlContentTextTmp);
      $xmlContent2 = simplexml_load_string($xmlContentTextTmp);
      $newFileContent = $PathTmpFolder.'/content.xml';
      $xmlContent2->asXML($newFileContent);
      
      
      // 2.2.2 Fusion STYLES
      $xmlStyles = simplexml_load_file($PathTmpFolder.'/styles.xml');
      $xmlStylesTextTmp = $xmlStyles->asXML();
      $position = strpos($xmlStylesTextTmp, '<office:styles>') + strlen('<office:styles>');
      if ($SignVal2 == 1) {
        $texte_a_inserer = '<draw:fill-image draw:name="Signature2" xlink:href="Pictures/10000000000001F4000000C95887F66459D5394A.jpg" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/>';
      } else {
        $texte_a_inserer = '<draw:fill-image draw:name="Signature1" xlink:href="Pictures/10000000000001F4000000C94BCEA4343FB6EA30.jpg" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/>';
      }
      $xmlStylesTextTmp = substr_replace($xmlStylesTextTmp, $texte_a_inserer, $position, 0);
      $this->logger->debug('[SES - 2.2.2 - Styles XML après Ajout Signatures] '.$xmlStylesTextTmp);
      $xmlStyles2 = simplexml_load_string($xmlStylesTextTmp);
      $newFileStyles = $PathTmpFolder.'/styles.xml';
      $xmlStyles2->asXML($newFileStyles);
      
      
      // 2.2.3 MANIFEST
      $xmlManifest = simplexml_load_file($PathTmpFolder.'/META-INF/manifest.xml');
      $xmlManifestTextTmp = $xmlManifest->asXML();
      $position = strpos($xmlManifestTextTmp, '</manifest:manifest>');
      if ($SignVal2 == 1) {
        $texte_a_inserer = '<manifest:file-entry manifest:full-path="Pictures/10000000000001F4000000C95887F66459D5394A.jpg" manifest:media-type="image/jpeg"/>';
        $this->logger->debug('[SES - 2.2.3 - COPY] '.$PathSignSup.' | TO | '.$PathTmpFolder.'/Pictures/10000000000001F4000000C95887F66459D5394A.jpg');
        if (!is_dir($PathTmpFolder.'/Pictures'))
        mkdir($PathTmpFolder.'/Pictures', 0775);
        if (!copy($PathSignSup, $PathTmpFolder.'/Pictures/10000000000001F4000000C95887F66459D5394A.jpg'))
        $this->logger->debug('[SES - 2.2.3 - COPY] La copie'.$PathSignSup.' du fichier a échoué...\n');
      } else {
        $texte_a_inserer = '<manifest:file-entry manifest:full-path="Pictures/10000000000001F4000000C94BCEA4343FB6EA30.jpg" manifest:media-type="image/jpeg"/>';
        $this->logger->debug('[SES - 3 - COPY] '.$PathSign.' | TO | '.$PathTmpFolder.'/Pictures/10000000000001F4000000C94BCEA4343FB6EA30.jpg');
        if (!is_dir($PathTmpFolder.'/Pictures'))
        mkdir($PathTmpFolder.'/Pictures', 0775);
        if (!copy($PathSign, $PathTmpFolder.'/Pictures/10000000000001F4000000C94BCEA4343FB6EA30.jpg'))
        $this->logger->debug('[SES - 2.2.3 - COPY] La copie'.$PathSign.' du fichier a échoué...\n');
      }
      $xmlManifestTextTmp = substr_replace($xmlManifestTextTmp, $texte_a_inserer, $position, 0);
      $this->logger->debug('[SES - 2.2.2 - Manifest XML après Ajout Signature1] '.$xmlManifestTextTmp);
      $xmlManifest2 = simplexml_load_string($xmlManifestTextTmp);
      $newFileManifest = $PathTmpFolder.'/META-INF/manifest.xml';
      $xmlManifest2->asXML($newFileManifest);
      
      
      // 2.3 ZIP .odt
      // Get real path for our folder
      $rootPath = realpath($PathTmpFolder);
      
      // Initialize archive object
      $zip = new ZipArchive();
      $zip->open($PathTmpFile, ZipArchive::CREATE | ZipArchive::OVERWRITE);
      
      // Create recursive directory iterator
      // @var SplFileInfo[] $files 
      $files = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($rootPath),
        RecursiveIteratorIterator::LEAVES_ONLY
      );
      
      foreach ($files as $name => $file)
      {
        // Skip directories (they would be added automatically)
        if (!$file->isDir())
        {
        // Get real and relative path for current file
        $filePath = $file->getRealPath();
        $relativePath = substr($filePath, strlen($rootPath) + 1);
        
        // Add current file to archive
        $zip->addFile($filePath, $relativePath);
        }
      }
      
      // Zip archive will be created only after closing object
      $zip->close();
      
      $this->deleteDir($PathTmpFolder);
      
      copy($PathTmpFile, $PathProFile);
      $this->logger->debug('[SES - 3 - COPY] '.$PathTmpFile.' | TO | '.$PathProFile);
      
      
      // copie de l'odt sur Collabora
      //$config = new Zend_Config_Ini('config.ini', 'collaboraSection');
      $config = $this->collaboraConfig;
      $PathCollaboraFile = $this->collaboraConfigPathfile.$Stock_doc_idSource;
      copy($PathTmpFile, $PathCollaboraFile);
      //$this->logger->crit('[Collabora - signvalAction - COPY mnt] '.$PathProFile.' | TO | '.$PathCollaboraFile);

      unlink($PathTmpFile);
      
      // UPDATE
      $data = [ 'xStatut' => 'pdf'.$xStatut,'DMAJ' => date('Y-m-d H:i:s')];
      $where = [
        'fkClient = '.$session->ClientId.' AND Id = '.$session->DocumentId
      ];
      $db->update('egd.tr_document', $data, $where);
      
      // Appel du service Generateur de pdf
      //$this->logger->crit('[Collabora - signvalAction - getWopiPdfCreator] '.$PathProFile);
      $this->getWopiPdfCreator($Stock_doc_idSource,$xStatut);

      } else {
      if ($SignVal2 == 1) {
        $data = [ 'xStatut' => 'SignatureResp' ];
        $this->logger->debug('[SES - ERREUR signature] $SignVal2='.$SignVal2.' | $PathSignSup='.$PathSignSup);
      }
      else {
        $data = [ 'xStatut' => 'OkPourEnvoi' ];
        $this->logger->debug('[SES - ERREUR signature] $SignVal1='.$SignVal1.' | $PathSign='.$PathSign);
        //$this->view->messageretour = '[SES - ERREUR signature] $SignVal2='.$SignVal2.' | $PathSignSup='.$PathSignSup;
        //$arrayMessageKey = StoredProcOutXmlContext::SESSION_KEY_NAME__ERROR_MESSAGE;
        //$this->logger->debug('[SES - ERREUR signature Message] '.print_r($arrayMessageKey));
        //$session->$arrayMessageKey = ['warning_message','ERREUR signature'];
        //$form = $this->_getParam('form', 0);    // nom du formulaire (exemple frm_Ob_Générique)
        //$xmlForm = $this->view->form;
        //$xmlForm=Zend_Registry::get('xmlConfig');
        //$this->logger->debug('[SES] '.$xmlForm->xmlName);
        //$form = 'frm_AssTr_DcCourrierEmis_Signature';
        //$xmlForm = new GenericXmlForm($form, 'localhost');
        //$xmlForm = $this->view->form;
        //$xmlForm->addErrorMessages(array('message1', 'message2'));
      }
      // UPDATE
      $where = [
        'fkClient = '.$session->ClientId.' AND Id = '.$session->DocumentId
      ];
      $db->update('egd.tr_document', $data, $where);
      }
    }
    else {
    if ($SignVal2 == 1) {
      $new_Statut = 'SignatureResp';
      //$data = [ 'xStatut' => 'SignatureResp' ];
      $odt_ouvert = 1;
    }
    else {
      $new_Statut = 'OkPourEnvoi';
      //$data = [ 'xStatut' => 'OkPourEnvoi' ];
      $odt_ouvert = 2;
    }
    $this->logger->debug('[APO] 1.3 Non Signature car odt ouvert');
    // UPDATE
    //$where = [
    //  'fkClient = '.$session->ClientId.' AND Id = '.$session->DocumentId
    //];
    $sql = 'CALL PS_DcCourrierEmis_UpdateStatut_Val_V2(@xml, 89, '.$session->ClientId.','.$session->DossierId.','.$session->DocumentId.',"'.$new_Statut.'")';
    $db->query($sql);
    $res = $db->fetchRow("SELECT @xml");
    $data = simplexml_load_string($res['@xml']);
    if ($data->param->paramValue == "001")
      $Erreur = 0;
    else
      $Erreur = 1;
    //$db->update('egd.tr_document', $data, $where);
    }
    if ($odt_ouvert == 1)
    $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_AssTr_DcCourrierEmis_SignatureSup/act_AssTr_DcCourrierEmis_SignatureSupVal?POST_id2update='.$session->DocumentId.'#et#SESSION_DossierId='.$session->DossierId.'#et#SESSION_DocumentId='.$session->DocumentId.'#et#POST_Code_Erreur='.$Erreur));
    elseif ($odt_ouvert == 2)
    $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_AssTr_DcCourrierEmis_Signature/act_AssTr_DcCourrierEmis_SignatureVal?POST_id2update='.$session->DocumentId.'#et#SESSION_DossierId='.$session->DossierId.'#et#SESSION_DocumentId='.$session->DocumentId.'#et#POST_Code_Erreur='.$Erreur));
    elseif ($SignVal2 == 1)
    {
    $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_AssTr_DcCourrierEmis_SignatureSup'));
    $session->DossierId = 0;
    }
    else
    {
    $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_AssTr_DcCourrierEmis_Signature'));
    $session->DossierId = 0;
    }
    $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array('xml' => $xmlfin));
}
  
  public function fusionMaster()
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
    $this->logger->debug('[SES - fusionMaster - 0 - START CONTROLLEUR]');
    
    $sql = 'SELECT v.Id
        FROM cor_ct_modele m
        JOIN cor_ct_variante v ON v.fkClient=m.fkClient AND v.xModele=m.Name AND v.xStatut="Permanent" AND v.topSuppr=0
        WHERE m.Id IN ('.$session->ctxActDcMoCourrierEmisActionCollaboraSelection.') AND m.topCollabora=1';
    
        $this->logger->debug('[SES - 1 - SQL] '.$sql);
    
        $variantes = $db->query($sql)->fetchAll();
    
    foreach ($variantes as $variante) {
      $this->logger->debug('[SES - 1 - SQL] fkVariante = '.$variante['Id']);
      $fkVariante = $variante['Id'];
      
      // attention au dossier DEZIPER si courrier et modif modele via master en meme temps !!!!
      
      $PathProMaster = '/home/taq-portail/fichier_client/modeles/'.$session->ClientId.'/'.$session->ClientId.'_cor_ct_modele_master.odt';
      $PathProModele = '/home/taq-portail/fichier_client/modeles/'.$session->ClientId.'/'.$session->ClientId.'_cor_ct_variante_'.$fkVariante.'.odt';
      
      $PathTmpFolderMaster = '/home/exploitation/collabora/tmpfolder/'.$session->ClientId.'_cor_ct_modele_master_'.$fkVariante;
      $PathTmpFolderModele = '/home/exploitation/collabora/tmpfolder/'.$session->ClientId.'_cor_ct_variante_'.$fkVariante;
      $PathTmpFile = '/home/exploitation/collabora/tmpfolder/'.$session->ClientId.'_cor_ct_variante_'.$fkVariante.'.odt';
      
      // 1. UNZIP .odt
      $unzipMaster = new ZipArchive;
      $unzipModele = new ZipArchive;
      $resMaster = $unzipMaster->open($PathProMaster);
      $resModele = $unzipModele->open($PathProModele);
      if ($resMaster === TRUE) {
        $unzipMaster->extractTo($PathTmpFolderMaster.'/');
        $unzipMaster->close();
      } else {
        $this->logger->crit('[SES - fusion - erreur unzip master] res='.$resMaster.' | '.$PathTmpFolderMaster);
      }
      if ($resModele === TRUE) {
        $unzipModele->extractTo($PathTmpFolderModele.'/');
        $unzipModele->close();
      } else {
        $this->logger->crit('[SES - fusion - erreur unzip modele] res='.$resModele.' | '.$PathTmpFolderModele);
      }
      
      //2.0 Copie
      $contentPathMaster = $PathTmpFolderMaster.'/content.xml';
      $stylesPathMaster = $PathTmpFolderMaster.'/styles.xml';
      $manifestPathMaster = $PathTmpFolderMaster.'/META-INF/manifest.xml';
      
      $contentPathModele = $PathTmpFolderModele.'/content.xml';
      $stylesPathModele = $PathTmpFolderModele.'/styles.xml';
      $manifestPathModele = $PathTmpFolderModele.'/META-INF/manifest.xml';
      
      //$contentXmlMaster = simplexml_load_file($contentPathMaster);
      //$stylesXmlMaster = simplexml_load_file($stylesPathMaster);
      $manifestXmlMaster = simplexml_load_file($manifestPathMaster);
      
      //$contentXmlModele = simplexml_load_file($contentPathModele,'my_node');
      $contentXmlModele = simplexml_load_file($contentPathModele);
      //$stylesXmlModele = simplexml_load_file($stylesPathModele);
      $manifestXmlModele = simplexml_load_file($manifestPathModele);
      
      //2.1 Copie contentXml
      $contentXmlModeleText = $contentXmlModele->asXML();
      
      
      //2.1.1 SPECIALE APASE Suppression du Header si existant dans le content du modèle MP0
      $position0 = strpos($contentXmlModeleText, 'style:master-page-name="MP0"');
      if ($position0 !== false) {
        $position1 = strrpos($contentXmlModeleText, '<style:style', - strlen($contentXmlModeleText) + $position0);
        $position2 = strpos($contentXmlModeleText, '</style:style>', $position0) + strlen('</style:style>');
        $contentXmlModeleText = substr($contentXmlModeleText, 0, $position1).substr($contentXmlModeleText, $position2);
        $this->logger->debug('[SES - 2.1 - XML après Suppression du Header] '.$contentXmlModeleText);
      }
      
      //2.1.1 Suppression du Header si existant dans le content du modèle
      $position0 = strpos($contentXmlModeleText, 'style:master-page-name="First_20_Page"');
      if ($position0 !== false) {
        $position1 = strrpos($contentXmlModeleText, '<style:style', - strlen($contentXmlModeleText) + $position0);
        $position2 = strpos($contentXmlModeleText, '</style:style>', $position0) + strlen('</style:style>');
        $contentXmlModeleText = substr($contentXmlModeleText, 0, $position1).substr($contentXmlModeleText, $position2);
        $this->logger->debug('[SES - 2.1 - XML après Suppression du Header] '.$contentXmlModeleText);
      }
      $position1 = strpos($contentXmlModeleText, '<text:p text:style-name="P0"/>');
      $position2 = $position1 + strlen('<text:p text:style-name="P0"/>');
      if ($position1 !== false) {
        $contentXmlModeleText = substr($contentXmlModeleText, 0, $position1).substr($contentXmlModeleText, $position2);
        $this->logger->debug('[SES - 2.1 - XML après Suppression du Header] '.$contentXmlModeleText);
      }
      
      //2.1.2 Ajout du Header dans le content du modèle
      $position = strpos($contentXmlModeleText, '<office:automatic-styles>') + strlen('<office:automatic-styles>');
      $texte_a_inserer = '<style:style style:name="P0" style:family="paragraph" style:parent-style-name="Standard" style:master-page-name="First_20_Page">
                  <style:paragraph-properties style:page-number="auto"/>
                  <style:text-properties style:font-name="Verdana"/>
                </style:style>';
      $contentXmlModeleText = substr_replace($contentXmlModeleText, $texte_a_inserer, $position, 0);
      $this->logger->debug('[SES - 2.1 - XML après Ajout du Header] '.$contentXmlModeleText);
      
      //$position = strpos($contentXmlModeleText, '<office:text>') + strlen('<office:text>'); //<office:text> // <office:text text:use-soft-page-breaks="true">
      $regExp = '/<office:text[^>]*>/';
      preg_match($regExp, $contentXmlModeleText, $res, PREG_OFFSET_CAPTURE);
      $position = $res[0][1] + strlen($res[0][0]);
      $texte_a_inserer = '<text:p text:style-name="P0"/>';
      $contentXmlModeleText = substr_replace($contentXmlModeleText, $texte_a_inserer, $position, 0);
      $this->logger->debug('[SES - 2.1 - XML après Ajout du Header] '.$contentXmlModeleText);
      
      //2.1.3 Sauvegarde du content
      $xml = simplexml_load_string($contentXmlModeleText);
      $xml->asXML($contentPathMaster);
      
      //2.2 Copie manifestXml (images)
      //2.2.1 Ajout des images du content modele dans le manifest master
      $manifestXmlMasterText = $manifestXmlMaster->asXML();
      $manifestXmlModeleText = $manifestXmlModele->asXML();
      $contentXmlModeleTextTmp = $contentXmlModeleText;
      $position0 = strpos($contentXmlModeleTextTmp, '<draw:image xlink:href="Pictures/');
      while ($position0 !== false) {
        $position0 = $position0 + strlen('<draw:image xlink:href="Pictures/');
        $position1 = strpos($contentXmlModeleTextTmp, '"', $position0);
        $img = substr($contentXmlModeleTextTmp, $position0, $position1 - $position0);
        $this->logger->debug('[SES - 2.2 - XML après Ajout de image dans Manifest] '.$img);
        $position2 = strpos($manifestXmlModeleText, $img);
        $position3 = strrpos($manifestXmlModeleText, '<manifest:file-entry', - strlen($manifestXmlModeleText) + $position2);
        $position4 = strpos($manifestXmlModeleText, '/>', $position2) + strlen('/>');
        $texte_a_inserer = substr($manifestXmlModeleText, $position3, $position4 - $position3);
        $this->logger->debug('[SES - 2.2 - XML après Ajout de image dans Manifest] '.$texte_a_inserer);
        $position5 = strpos($manifestXmlMasterText, '</manifest:manifest>');
        $manifestXmlMasterText = substr_replace($manifestXmlMasterText, $texte_a_inserer, $position5, 0);
        $this->logger->debug('[SES - 2.2 - XML après Ajout de image dans Manifest] '.$manifestXmlMasterText);
        copy($PathTmpFolderModele.'/Pictures/'.$img, $PathTmpFolderMaster.'/Pictures/'.$img);
        
        $contentXmlModeleTextTmp = substr($contentXmlModeleTextTmp, 0, $position0 - strlen('<draw:image xlink:href="Pictures/')).substr($contentXmlModeleTextTmp, $position1);
        $position0 = strpos($contentXmlModeleTextTmp, '<draw:image xlink:href="Pictures/');
      }
      
      // //2.2.2 Sauvegarde du manifest
      $xml = simplexml_load_string($manifestXmlMasterText);
      $xml->asXML($manifestPathMaster);
      
      // //2.1. Copie contentXml METHODE CHIANTE
      // $NScontentXmlModele = $contentXmlModele->getNamespaces(true);
      // $automaticstyles = $contentXmlModele->children($NScontentXmlModele['office'])->{'automatic-styles'};
      
      // // Remove a child with a specific attribute, in SimpleXML for PHP
      // unset($automaticstyles->xpath('//style:style[@style:master-page-name="First_20_Page"]')[0]->{0});
      // $this->logger->debug('[SES - 2.1 - XML après Suppression du Header] '.$automaticstyles->asXML());
      
      // // ### Ajout du Header dans le context.xml modèle ###
      // // <style:style style:name="P0" style:family="paragraph" style:parent-style-name="Standard" style:master-page-name="First_20_Page">
        // // <style:paragraph-properties style:page-number="auto"/>
        // // <style:text-properties style:font-name="Verdana"/>
      // // </style:style>
      
      // $this->logger->debug('[SES - 2.1 - BODY MODELE] '.$automaticstyles->asXML());
      // $this->logger->debug('[SES - 2.1 - XML avant] '.$contentXmlModele->asXML());
      // $style = $automaticstyles->prependChild('style:style', '');
      // $style->addAttribute('style:style:name', 'P0');
      // $style->addAttribute('style:style:family', 'paragraph');
      // $style->addAttribute('style:style:parent-style-name', 'Standard');
      // $style->addAttribute('style:style:master-page-name', 'First_20_Page');
      // $paragraphproperties = $style->prependChild('style:paragraph-properties', '');
      // $paragraphproperties->addAttribute('style:style:page-number', 'auto');
      // $textproperties = $style->prependChild('style:text-properties', '');
      // $textproperties->addAttribute('style:style:font-name', 'Verdana');
      
      // $this->logger->debug('[SES - 2.1 - XML après Ajout du Header] '.$contentXmlModele->asXML());
      
      // $contentXmlModele->asXML($contentPathMaster);
      
      // 3.0 ZIP .odt
      // Get real path for our folder
      $rootPath = realpath($PathTmpFolderMaster);
      
      // Initialize archive object
      $zip = new ZipArchive();
      $zip->open($PathTmpFile, ZipArchive::CREATE | ZipArchive::OVERWRITE);
      
      // Create recursive directory iterator
      /** @var SplFileInfo[] $files */
      $files = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($rootPath),
        RecursiveIteratorIterator::LEAVES_ONLY
      );
      
      foreach ($files as $name => $file)
      {
        // Skip directories (they would be added automatically)
        if (!$file->isDir())
        {
          // Get real and relative path for current file
          $filePath = $file->getRealPath();
          $relativePath = substr($filePath, strlen($rootPath) + 1);
          
          // Add current file to archive
          $zip->addFile($filePath, $relativePath);
        }
      }
      
      // Zip archive will be created only after closing object
      $zip->close();
      
      $this->deleteDir($PathTmpFolderMaster);
      $this->deleteDir($PathTmpFolderModele);
      
      copy($PathTmpFile, $PathProModele);
      unlink($PathTmpFile);
      $this->logger->debug('[SES - 4.0 - COPY] '.$PathTmpFile.' | TO | '.$PathProModele);
      
    }
    
    // Pour Fusion Master / Modèle, on marque à topUpToDate = 1
    $data = [ 'topUpToDate' => 1];
    $where = [
      'fkClient = '.$session->ClientId.' AND Id IN ('.$session->ctxActDcMoCourrierEmisActionCollaboraSelection.')'
    ];
    $db->update('egd.cor_ct_modele', $data, $where);
    
    $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_DcMoCourrierEmis_List'));
    $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
  }
  
  public function createmocopyAction()
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
        $this->logger->debug('[SES - createmocopy - 0 - START CONTROLLEUR]');
        
    // 1. Récupération des informations liées aux variantes
    $sql = 'SELECT v.Id, v.CopyId, v2.fkClient AS VarianteSourcefkClient, v.fkClient AS VarianteCiblefkClient
        FROM cor_ct_modele m
        JOIN cor_ct_variante v ON v.fkClient=m.fkClient AND v.xModele=m.Name AND v.xStatut="Permanent" AND v.topSuppr=0
        LEFT JOIN cor_ct_variante v2 ON v2.Id=v.CopyId
        WHERE m.Id = '.$session->ModeleId.' AND m.topCollabora=1';
    
        $this->logger->debug('[SES - 1 - SQL] query => '.$sql);
    
        $variantes = $db->query($sql)->fetchAll();
    
    foreach ($variantes as $variante) {
      $fkVarianteSource = $variante['CopyId'];
      $fkVarianteCible = $variante['Id'];
      $VarianteSourcefkClient = $variante['VarianteSourcefkClient'];
      $VarianteCiblefkClient = $variante['VarianteCiblefkClient'];
      $PathTmpFolderVarianteSource = '/home/taq-portail/fichier_client/modeles/'.$VarianteSourcefkClient.'/'.$VarianteSourcefkClient.'_cor_ct_variante_'.$fkVarianteSource.'.odt';
      $PathTmpFolderVarianteCible = '/home/taq-portail/fichier_client/modeles/'.$VarianteCiblefkClient.'/'.$VarianteCiblefkClient.'_cor_ct_variante_'.$fkVarianteCible.'.odt';
      $this->logger->debug('[SES - 1 - SQL] VarianteSource = '.$PathTmpFolderVarianteSource.' | VarianteCible = '.$PathTmpFolderVarianteCible);
      copy($PathTmpFolderVarianteSource, $PathTmpFolderVarianteCible);
    }
    
    $xmlfin = base64_encode(urlencode('TRANS:/act_DcMoCourrierEmis_List/act_DcMoCourrierEmis_CompleteRead'));
    $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
  }
  
  public function createvarcopyAction()
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
        $this->logger->debug('[SES - createvarcopy - 0 - START CONTROLLEUR]');
        
    // 1. Récupération des informations liées à la variante
    $sql = 'SELECT v.Id, v.CopyId, v2.fkClient AS VarianteSourcefkClient, v.fkClient AS VarianteCiblefkClient
        FROM cor_ct_variante v
        JOIN cor_ct_modele m ON m.fkClient=v.fkClient AND m.Name=v.xModele AND m.topCollabora=1
        LEFT JOIN cor_ct_variante v2 ON v2.Id=v.CopyId
        WHERE v.Id = '.$session->id2update.' AND v.xStatut="Permanent"';
    
        $this->logger->debug('[SES - 1 - SQL] query => '.$sql);
    
        $variantes = $db->query($sql)->fetchAll();
    
    foreach ($variantes as $variante) {
      $fkVarianteSource = $variante['CopyId'];
      $fkVarianteCible = $variante['Id'];
      $VarianteSourcefkClient = $variante['VarianteSourcefkClient'];
      $VarianteCiblefkClient = $variante['VarianteCiblefkClient'];
      $PathTmpFolderVarianteSource = '/home/taq-portail/fichier_client/modeles/'.$VarianteSourcefkClient.'/'.$VarianteSourcefkClient.'_cor_ct_variante_'.$fkVarianteSource.'.odt';
      $PathTmpFolderVarianteCible = '/home/taq-portail/fichier_client/modeles/'.$VarianteCiblefkClient.'/'.$VarianteCiblefkClient.'_cor_ct_variante_'.$fkVarianteCible.'.odt';
      $this->logger->debug('[SES - 1 - SQL] VarianteSource = '.$PathTmpFolderVarianteSource.' | VarianteCible = '.$PathTmpFolderVarianteCible);
      copy($PathTmpFolderVarianteSource, $PathTmpFolderVarianteCible);
    }
    
    $xmlfin = base64_encode(urlencode('TRANS:/act_DcMoCourrierEmis_List/act_DcMoCourrierEmis_CompleteRead'));
    $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
  }
  
  public function retoursignatureAction()
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $this->logger->debug('[SES - retoursignature- 0 - START CONTROLLEUR]');
        
    // 1. Récupération des informations liées au courrier
    $sql = 'SELECT d.Stock_doc_idSource AS Stock_doc_idSource
           , d.URL_acces_doc AS URL_acces_doc
           , ValeurPreference_v3(89, d.fkClient, 0, 0, \'CourAutPositionSign\', \'STD\') AS CourAutPositionSign
        FROM tr_document d
        WHERE d.fkClient = :fkClient AND d.Id = :Id';
        $data = [
            'fkClient' => intval($session->ClientId),
            'Id' => intval($session->DocumentId)
        ];
    
        $this->logger->debug('[SES - 1 - SQL] '.print_r([
        'query' => $sql,
        'data' => $data
      ], true));
      
    $res = $db->query($sql, $data)->fetch();
    $Stock_doc_idSource = $res['Stock_doc_idSource'];
    $URL_acces_doc = $res['URL_acces_doc'];
    $CourAutPositionSign = $res['CourAutPositionSign'];

    // 3. UNZIP .odt
    $PathProFile = '/home/taq-portail/fichier_client/'.$session->ClientId.'/'.$Stock_doc_idSource;
    $PathTmpFolder = '/home/exploitation/collabora/tmpfolder/'.$session->DocumentId;
    $PathTmpFile = '/home/exploitation/collabora/tmpfolder/'.$Stock_doc_idSource;

    $unzip = new ZipArchive;
    $res = $unzip->open($PathProFile);
    if ($res === TRUE) {
      $unzip->extractTo($PathTmpFolder.'/');
      $unzip->close();
    } else {
      $this->logger->crit('[SES - retoursignature - erreur unzip] res='.$res.' | '.$PathTmpFolder);
    }

    // 4. Remplacer la zone destinataire dans CONTENT
    $xmlContent = simplexml_load_file($PathTmpFolder.'/content.xml');
    $xmlContentTextTmp = $xmlContent->asXML();
    
    // 5. Suppression de la signature
    if ($CourAutPositionSign == 1){
      $position1 = strpos($xmlContentTextTmp, '<draw:frame draw:style-name="TAQSign1fr1"');
      $this->logger->debug('[SES - retoursignature] pos1='.$position1);
      if ($position1 !== false) {
        $position2 = strpos(substr($xmlContentTextTmp, $position1), '</draw:text-box>') + $position1;
        $this->logger->debug('[SES - retoursignature] pos2='.$position2);
        $position3 = strpos(substr($xmlContentTextTmp, $position2), '</draw:frame>') + strlen('</draw:frame>') + $position2;
        $this->logger->debug('[SES - retoursignature] pos3='.$position3);
        
        $position4 = strpos(substr($xmlContentTextTmp, $position1), 'svg:x="') + strlen('svg:x="') + $position1;
        $this->logger->debug('[SES - retoursignature] pos4='.$position4);
        $position5 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:y="') + $position1;
        $this->logger->debug('[SES - retoursignature] pos5='.$position5);
        
        $position6 = strpos(substr($xmlContentTextTmp, $position1), 'svg:y="') + strlen('svg:y="') + $position1;
        $this->logger->debug('[SES - retoursignature] pos6='.$position6);
        $position7 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:width="') + $position1;
        $this->logger->debug('[SES - retoursignature] pos7='.$position7);
        
        $position8 = strpos(substr($xmlContentTextTmp, $position1+1), '<draw:frame draw:style-name="') + strlen('<draw:frame draw:style-name="') + $position1+1;
        $this->logger->debug('[SES - retoursignature] pos8='.$position8);
        $position9 = strpos(substr($xmlContentTextTmp, $position1), '" draw:name="Sign1"') + $position1;
        $this->logger->debug('[SES - retoursignature] pos9='.$position9);
        
        $posXsign1 = substr($xmlContentTextTmp, $position4, $position5 - $position4);
        $this->logger->debug('[SES - retoursignature] posXsign1='.$posXsign1);
        
        $posYsign1 = substr($xmlContentTextTmp, $position6, $position7 - $position6);
        $this->logger->debug('[SES - retoursignature] posYsign1='.$posYsign1);
        
        $drawNamesign1 = substr($xmlContentTextTmp, $position8, $position9 - $position8);
        $this->logger->debug('[SES - retoursignature] drawNamesign1='.$drawNamesign1);
        
        $txt_pour_replace1 = '<draw:frame draw:style-name="'.$drawNamesign1.'" draw:name="Sign1" text:anchor-type="char" svg:x="'.$posXsign1.'cm" svg:y="'.$posYsign1.'cm" svg:width="8.5cm" svg:height="4.27cm" draw:z-index="2">
                                <draw:image xlink:href="Pictures/100002010000015F000000B75C0B26ACB844CECD.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/>
                              </draw:frame>';
        
        $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position1).$txt_pour_replace1.substr($xmlContentTextTmp, $position3);
        if (!copy("/home/taq-portail/fichier_client/modeles/0/0_Signature1.png", $PathTmpFolder.'/Pictures/100002010000015F000000B75C0B26ACB844CECD.png'))
          $this->logger->debug('[SES - 5. Suppression de la signature] La copie 0_Signature1.png a échouée...\n');
      }
      $position1 = strpos($xmlContentTextTmp, '<draw:frame draw:style-name="TAQSign2fr1"');
      $this->logger->debug('[SES - retoursignature] pos1='.$position1);
      if ($position1 !== false) {
        $position2 = strpos(substr($xmlContentTextTmp, $position1), '</draw:text-box>') + $position1;
        $this->logger->debug('[SES - retoursignature] pos2='.$position2);
        $position3 = strpos(substr($xmlContentTextTmp, $position2), '</draw:frame>') + strlen('</draw:frame>') + $position2;
        $this->logger->debug('[SES - retoursignature] pos3='.$position3);
        
        $position4 = strpos(substr($xmlContentTextTmp, $position1), 'svg:x="') + strlen('svg:x="') + $position1;
        $this->logger->debug('[SES - retoursignature] pos4='.$position4);
        $position5 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:y="') + $position1;
        $this->logger->debug('[SES - retoursignature] pos5='.$position5);
        
        $position6 = strpos(substr($xmlContentTextTmp, $position1), 'svg:y="') + strlen('svg:y="') + $position1;
        $this->logger->debug('[SES - retoursignature] pos6='.$position6);
        $position7 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:width="') + $position1;
        $this->logger->debug('[SES - retoursignature] pos7='.$position7);
        
        $position8 = strpos(substr($xmlContentTextTmp, $position1+1), '<draw:frame draw:style-name="') + strlen('<draw:frame draw:style-name="') + $position1+1;
        $this->logger->debug('[SES - retoursignature] pos8='.$position8);
        $position9 = strpos(substr($xmlContentTextTmp, $position1), '" draw:name="Sign2"') + $position1;
        $this->logger->debug('[SES - retoursignature] pos9='.$position9);
        
        $posXsign2 = substr($xmlContentTextTmp, $position4, $position5 - $position4);
        $this->logger->debug('[SES - retoursignature] posXsign2='.$posXsign2);
        
        $posYsign2 = substr($xmlContentTextTmp, $position6, $position7 - $position6);
        $this->logger->debug('[SES - retoursignature] posXsign2='.$posYsign2);
        
        $drawNamesign2 = substr($xmlContentTextTmp, $position8, $position9 - $position8);
        $this->logger->debug('[SES - retoursignature] drawNamesign1='.$drawNamesign2);
        
        $txt_pour_replace2 = '<draw:frame draw:style-name="'.$drawNamesign2.'" draw:name="Sign2" text:anchor-type="char" svg:x="'.$posXsign2.'cm" svg:y="'.$posYsign2.'cm" svg:width="8.5cm" svg:height="4.27cm" draw:z-index="3">
                                <draw:image xlink:href="Pictures/100002010000015F000000B717C62D4FA09D36B2.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/>
                              </draw:frame>';
        
        $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position1).$txt_pour_replace2.substr($xmlContentTextTmp, $position3);
        if (!copy("/home/taq-portail/fichier_client/modeles/0/0_Signature2.png", $PathTmpFolder.'/Pictures/100002010000015F000000B717C62D4FA09D36B2.png'))
          $this->logger->debug('[SES - 5. Suppression de la signature] La copie de 0_Signature2.png a échouée...\n');
      }
    } else {
      $txt_a_supprimer1 = '<style:style style:name="TAQ_fr1Sign2" style:family="graphic" style:parent-style-name="Graphics">
                  <style:graphic-properties style:run-through="foreground" style:wrap="none" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" draw:fill="bitmap" draw:fill-color="#ffffff" draw:fill-image-name="Signature2" draw:fill-image-width="75%" draw:fill-image-height="75%" style:repeat="no-repeat" draw:fill-image-ref-point="bottom" fo:padding="0cm" fo:border="none" style:writing-mode="lr-tb" style:flow-with-text="true" draw:wrap-influence-on-position="once-concurrent" loext:allow-overlap="true">
                    <style:background-image xlink:href="Pictures/10000000000001F4000000C95887F66459D5394A.jpg" xlink:type="simple" xlink:actuate="onLoad" style:position="bottom center" style:repeat="no-repeat"/>
                  </style:graphic-properties>
                </style:style>';
      
      $txt_a_supprimer3 = '<style:style style:name="TAQPSign0" style:family="paragraph" style:parent-style-name="Standard">
                  <loext:graphic-properties draw:fill="none"/>
                  <style:paragraph-properties fo:margin-left="0cm" fo:margin-right="0cm" fo:text-align="center" style:justify-single-word="false" fo:hyphenation-ladder-count="no-limit" fo:text-indent="0cm" style:auto-text-indent="false" style:page-number="auto" fo:background-color="transparent"/>
                  <style:text-properties fo:hyphenate="true" fo:hyphenation-remain-char-count="2" fo:hyphenation-push-char-count="2" loext:hyphenation-no-caps="false"/>
                </style:style>
                <style:style style:name="TAQ_fr1Sign1" style:family="graphic" style:parent-style-name="Graphics">
                  <style:graphic-properties style:run-through="foreground" style:wrap="none" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" draw:fill="bitmap" draw:fill-color="#ffffff" draw:fill-image-name="Signature1" draw:fill-image-width="75%" draw:fill-image-height="75%" style:repeat="no-repeat" draw:fill-image-ref-point="bottom" fo:padding="0cm" fo:border="none" style:writing-mode="lr-tb" style:flow-with-text="true" draw:wrap-influence-on-position="once-concurrent" loext:allow-overlap="true">
                    <style:background-image xlink:href="Pictures/10000000000001F4000000C94BCEA4343FB6EA30.jpg" xlink:type="simple" xlink:actuate="onLoad" style:position="bottom center" style:repeat="no-repeat"/>
                  </style:graphic-properties>
                </style:style>';
      
      $position1 = strpos($xmlContentTextTmp, $txt_a_supprimer1);
      $position11 = $position1 + strlen($txt_a_supprimer1);
      if ($position1 !== false)
        $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position1).substr($xmlContentTextTmp, $position11);
        
      $position3 = strpos($xmlContentTextTmp, $txt_a_supprimer3);
      $position33 = $position3 + strlen($txt_a_supprimer3);
      if ($position3 !== false)
        $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position3).substr($xmlContentTextTmp, $position33);
      
      $position02 = strpos($xmlContentTextTmp, 'Forme1_Sign2');
      if ($position02 !== false) {
        $position2 = strrpos($xmlContentTextTmp, '<draw:frame', - strlen($xmlContentTextTmp) + $position02);
        $position22 = strpos($xmlContentTextTmp, '</draw:frame>', $position02) + strlen('</draw:frame>');
        $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position2).substr($xmlContentTextTmp, $position22);
      }
      
      $position04 = strpos($xmlContentTextTmp, 'Forme1_Sign1');
      if ($position04 !== false) {
        $position4 = strrpos($xmlContentTextTmp, '<draw:frame', - strlen($xmlContentTextTmp) + $position04);
        $position44 = strpos($xmlContentTextTmp, '</draw:frame>', $position04) + strlen('</draw:frame>');
        $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position4).substr($xmlContentTextTmp, $position44);
      }
      
      $this->logger->debug('[SES - 5 - XML après modif après supp signature] 1='.$position1.'|11='.$position11.'|2='.$position2.'|22='.$position22
      .'|3='.$position3.'|33='.$position33.'|4='.$position4.'|44='.$position44);
    }
    $this->logger->debug('[SES - 5 - XML après modif après supp signature] '.$xmlContentTextTmp);
    
    $xmlContent2 = simplexml_load_string($xmlContentTextTmp);
    $newFileContent = $PathTmpFolder.'/content.xml';
    $xmlContent2->asXML($newFileContent);

    // 6. ZIP .odt
    // Get real path for our folder
    $rootPath = realpath($PathTmpFolder);

    // Initialize archive object
    $zip = new ZipArchive();
    $zip->open($PathTmpFile, ZipArchive::CREATE | ZipArchive::OVERWRITE);

    // Create recursive directory iterator
    // @var SplFileInfo[] $files
    $files = new RecursiveIteratorIterator(
      new RecursiveDirectoryIterator($rootPath),
      RecursiveIteratorIterator::LEAVES_ONLY
    );

    foreach ($files as $name => $file)
    {
      // Skip directories (they would be added automatically)
      if (!$file->isDir())
      {
        // Get real and relative path for current file
        $filePath = $file->getRealPath();
        $relativePath = substr($filePath, strlen($rootPath) + 1);
        
        // Add current file to archive
        $zip->addFile($filePath, $relativePath);
      }
    }

    // Zip archive will be created only after closing object
    $zip->close();

    $this->deleteDir($PathTmpFolder);

    //7. copie sur fichier_client + création du pdf
    copy($PathTmpFile, $PathProFile);		
    $this->logger->debug('[SES - 7 - COPY] '.$PathTmpFile.' | TO | '.$PathProFile);
  
    // copie de l'odt sur Collabora
    //$config = new Zend_Config_Ini('config.ini', 'collaboraSection');
    $config = $this->collaboraConfig;
    $PathCollaboraFile = $this->collaboraConfigPathfile.$Stock_doc_idSource;
    copy($PathTmpFile, $PathCollaboraFile);
    //$this->logger->crit('[Collabora - retoursignature - COPY mnt] '.$PathProFile.' | TO | '.$PathCollaboraFile);

    unlink($PathTmpFile);
    
    //$this->logger->crit('[Collabora - retoursignature - getWopiPdfCreator] '.$PathProFileNew);
    // Appel du service Generateur de pdf
    $this->getWopiPdfCreator($Stock_doc_idSource,'Genere');
    
    // Création de la vignette
    $thumbnail = new Thumbnail();
    $constante = new Constante($session->ClientId);
    $maxThumbnails = $constante->get("DcDocRecus_NbVignettesMax");
    $path_vignette = "/home/taq-portail/fichier_client/".$session->ClientId."/vignette/".$session->DocumentId."_vignette.jpg";
    $thumbnail->generate($URL_acces_doc, $path_vignette, $maxThumbnails);
    
    if($session->ActionPrecedente="act_DcCourrierEmis_List"){
      $xmlfin = base64_encode(urlencode('TRANS:/'.$session->ActionPrecedente));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
    }
    else {
      $session->DossierId = 0;
      $xmlfin = base64_encode(urlencode('TRANS:../'.$session->ActionPrecedente));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
    }
  }
  
  public function createcocopyAction()
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
        $this->logger->debug('[SES - createcocopy - 0 - START CONTROLLEUR]');
        
    // 1. Récupération des informations liées au courrier -- RBE 04/07/2023 -- Ajout de la date de la date de création du nouveau courrier et du lieu d'envoi
    $sql = 'SELECT d.Stock_doc_idSource AS Stock_doc_idSource_new
           , d2.Stock_doc_idSource AS Stock_doc_idSource_old
           , d.URL_acces_doc AS URL_acces_doc_new
           , d.DCreation AS DateCourrier
           , cc.courrier_libre11 AS Lieu_envoi
           , fn_Transform_Cour_RetourLigne_Collabora(fn_Transform_Cour_Destinataire_Collabora(89, d2.fkClient, d2.Id)) AS Destinataire_Collabora_old
           , fn_Transform_Cour_RetourLigne_Collabora(fn_Transform_Cour_Destinataire_Collabora(89, d.fkClient, d.Id)) AS Destinataire_Collabora_new
           , IF(FIND_IN_SET("SIGN_VAL",cc.Options) > 0, 1, 2) AS SignVal -- 1 oui 2 non
           , ValeurPreference_v3(89, d.fkClient, 0, 0, \'CourAutPositionSign\', \'STD\') AS CourAutPositionSign
        FROM tr_document d
        JOIN tr_document d2 ON d2.fkClient=d.fkClient AND d2.Id=d.OldId
        JOIN ecommerce.compte_client cc ON cc.ccl_id=d.fkClient
        WHERE d.fkClient = :fkClient AND d.fkDossier = :fkDossier AND d.Id = :Id';
        $data = [
            'fkClient' => intval($session->ClientId),
            'fkDossier' => intval($session->DossierId),
            'Id' => intval($session->DocumentId)
        ];
    
    /*if($session->ClientId == 54){
      $this->logger->crit('[RBE - 1 - SQL] '.print_r([
        'query' => $sql,
        'data' => $data
      ], true));
    }*/
    
    /*$this->logger->debug('[SES - 1 - SQL] '.print_r([
    'query' => $sql,
    'data' => $data
      ], true));*/
      
    // RBE 04/07/2023 -- Ajout d'un format de date que l'on update lors de la copie d'un courrier
    $res = $db->query($sql, $data)->fetch();
    $Stock_doc_idSource_new = $res['Stock_doc_idSource_new'];
    $Stock_doc_idSource_old = $res['Stock_doc_idSource_old'];
    $URL_acces_doc_new = $res['URL_acces_doc_new'];
    $Destinataire_Collabora_old = $res['Destinataire_Collabora_old'];
    $Destinataire_Collabora_new = $res['Destinataire_Collabora_new'];
    $SignVal = $res['SignVal'];
    $formatter = new IntlDateFormatter('fr_FR', IntlDateFormatter::LONG, IntlDateFormatter::NONE);
    $Lieu_envoi = $res['Lieu_envoi'];
    $Date_new = $formatter->format(strtotime($res['DateCourrier']));
    $CourAutPositionSign = $res['CourAutPositionSign'];
    
    /*if($session->ClientId == 54){
      $this->logger->crit('[RBE - 1 - SQL] '.print_r([
        'Destinataire_Collabora_old' => $Destinataire_Collabora_old,
        'Destinataire_Collabora_new' => $Destinataire_Collabora_new, 
        'Date_new' => $Date_new
      ], true));
    }*/
    
    // 2. Copie de l'ODT de l'ancien courrier
    $PathProFileNew = '/home/taq-portail/fichier_client/'.$session->ClientId.'/'.$Stock_doc_idSource_new;
    $PathProFileOld = '/home/taq-portail/fichier_client/'.$session->ClientId.'/'.$Stock_doc_idSource_old;
    copy($PathProFileOld, $PathProFileNew);
    
    // 3. UNZIP .odt
    $PathTmpFolder = '/home/exploitation/collabora/tmpfolder/'.$session->DocumentId;
    $PathTmpFile = '/home/exploitation/collabora/tmpfolder/'.$Stock_doc_idSource_new;

    $unzip = new ZipArchive;
    $res = $unzip->open($PathProFileNew);
    if ($res === TRUE) {
      $unzip->extractTo($PathTmpFolder.'/');
      $unzip->close();
    } else {
      $this->logger->debug('[SES - 2.1] erreur unzip '.$PathTmpFolder);
    }

    // 4. Remplacer la zone destinataire dans CONTENT
    $xmlContent = simplexml_load_file($PathTmpFolder.'/content.xml');
    $xmlContentTextTmp = $xmlContent->asXML();

    // RBE 04/07/2023 -- Modification de la date du courrier copier dans le fichier
    // $this->logger->debug('RBE TEST '.$Destinataire_Collabora_new);die;
    $position0 = strpos($xmlContentTextTmp, 'Forme1_Destinataire');
    $positionDate = strpos($xmlContentTextTmp, 'Forme1_LieuDate');
    if ($position0 !== false && $positionDate !== false) {
      $position1 = strpos($xmlContentTextTmp, '<draw:text-box>', $position0) + strlen('<draw:text-box>');
      $position2 = strpos($xmlContentTextTmp, '</draw:text-box>', $position0);
      $positionDate1 = strpos($xmlContentTextTmp, '<draw:text-box>', $positionDate) + strlen('<draw:text-box>');
      $positionDate2 = strpos($xmlContentTextTmp, '</draw:text-box>', $positionDate);
      $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $positionDate1).substr($xmlContentTextTmp, $positionDate2);
      $xmlContentTextTmp = substr_replace($xmlContentTextTmp, '<text:p text:style-name="TAQ_P1">'.$Lieu_envoi.', le '.$Date_new.'</text:p>', $positionDate1, 0);
      $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position1).substr($xmlContentTextTmp, $position2);
      $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $Destinataire_Collabora_new, $position1, 0);
      $this->logger->debug('[SES - 4.0 - XML après modif après Destinataire] Destinataire_Collabora_old='.$Destinataire_Collabora_old);
      $this->logger->debug('[SES - 4.0 - XML après modif après Destinataire] position='.$position1);
      $this->logger->debug('[SES - 4.0 - XML après modif après Destinataire] '.$xmlContentTextTmp);
    }
    
    // 5. Suppression de la signature
    if ($SignVal == 1) {
      if ($CourAutPositionSign == 1){
        $position1 = strpos($xmlContentTextTmp, '<draw:frame draw:style-name="TAQSign1fr1"');
        $this->logger->debug('[SES - createcocopy] pos1='.$position1);
        if ($position1 !== false) {
          $position2 = strpos(substr($xmlContentTextTmp, $position1), '</draw:text-box>') + $position1;
          $this->logger->debug('[SES - createcocopy] pos2='.$position2);
          $position3 = strpos(substr($xmlContentTextTmp, $position2), '</draw:frame>') + strlen('</draw:frame>') + $position2;
          $this->logger->debug('[SES - createcocopy] pos3='.$position3);
          
          $position4 = strpos(substr($xmlContentTextTmp, $position1), 'svg:x="') + strlen('svg:x="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos4='.$position4);
          $position5 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:y="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos5='.$position5);
          
          $position6 = strpos(substr($xmlContentTextTmp, $position1), 'svg:y="') + strlen('svg:y="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos6='.$position6);
          $position7 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:width="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos7='.$position7);
          
          $position8 = strpos(substr($xmlContentTextTmp, $position1+1), '<draw:frame draw:style-name="') + strlen('<draw:frame draw:style-name="') + $position1+1;
          $this->logger->debug('[SES - createcocopy] pos8='.$position8);
          $position9 = strpos(substr($xmlContentTextTmp, $position1), '" draw:name="Sign1"') + $position1;
          $this->logger->debug('[SES - createcocopy] pos9='.$position9);
          
          $posXsign1 = substr($xmlContentTextTmp, $position4, $position5 - $position4);
          $this->logger->debug('[SES - createcocopy] posXsign1='.$posXsign1);
          
          $posYsign1 = substr($xmlContentTextTmp, $position6, $position7 - $position6);
          $this->logger->debug('[SES - createcocopy] posYsign1='.$posYsign1);
          
          $drawNamesign1 = substr($xmlContentTextTmp, $position8, $position9 - $position8);
          $this->logger->debug('[SES - createcocopy] drawNamesign1='.$drawNamesign1);
          
          $txt_pour_replace1 = '<draw:frame draw:style-name="'.$drawNamesign1.'" draw:name="Sign1" text:anchor-type="char" svg:x="'.$posXsign1.'cm" svg:y="'.$posYsign1.'cm" svg:width="8.5cm" svg:height="4.27cm" draw:z-index="2">
                                  <draw:image xlink:href="Pictures/100002010000015F000000B75C0B26ACB844CECD.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/>
                                </draw:frame>';
          
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position1).$txt_pour_replace1.substr($xmlContentTextTmp, $position3);
          if (!copy("/home/taq-portail/fichier_client/modeles/0/0_Signature1.png", $PathTmpFolder.'/Pictures/100002010000015F000000B75C0B26ACB844CECD.png'))
            $this->logger->debug('[SES - 5. Suppression de la signature] La copie 0_Signature1.png a échouée...\n');
        }
        $position1 = strpos($xmlContentTextTmp, '<draw:frame draw:style-name="TAQSign2fr1"');
        $this->logger->debug('[SES - createcocopy] pos1='.$position1);
        if ($position1 !== false) {
          $position2 = strpos(substr($xmlContentTextTmp, $position1), '</draw:text-box>') + $position1;
          $this->logger->debug('[SES - createcocopy] pos2='.$position2);
          $position3 = strpos(substr($xmlContentTextTmp, $position2), '</draw:frame>') + strlen('</draw:frame>') + $position2;
          $this->logger->debug('[SES - createcocopy] pos3='.$position3);
          
          $position4 = strpos(substr($xmlContentTextTmp, $position1), 'svg:x="') + strlen('svg:x="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos4='.$position4);
          $position5 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:y="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos5='.$position5);
          
          $position6 = strpos(substr($xmlContentTextTmp, $position1), 'svg:y="') + strlen('svg:y="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos6='.$position6);
          $position7 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:width="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos7='.$position7);
          
          $position8 = strpos(substr($xmlContentTextTmp, $position1+1), '<draw:frame draw:style-name="') + strlen('<draw:frame draw:style-name="') + $position1+1;
          $this->logger->debug('[SES - createcocopy] pos8='.$position8);
          $position9 = strpos(substr($xmlContentTextTmp, $position1), '" draw:name="Sign2"') + $position1;
          $this->logger->debug('[SES - createcocopy] pos9='.$position9);
          
          $posXsign2 = substr($xmlContentTextTmp, $position4, $position5 - $position4);
          $this->logger->debug('[SES - createcocopy] posXsign2='.$posXsign2);
          
          $posYsign2 = substr($xmlContentTextTmp, $position6, $position7 - $position6);
          $this->logger->debug('[SES - createcocopy] posXsign2='.$posYsign2);
          
          $drawNamesign2 = substr($xmlContentTextTmp, $position8, $position9 - $position8);
          $this->logger->debug('[SES - createcocopy] drawNamesign1='.$drawNamesign2);
          
          $txt_pour_replace2 = '<draw:frame draw:style-name="'.$drawNamesign2.'" draw:name="Sign2" text:anchor-type="char" svg:x="'.$posXsign2.'cm" svg:y="'.$posYsign2.'cm" svg:width="8.5cm" svg:height="4.27cm" draw:z-index="3">
                                  <draw:image xlink:href="Pictures/100002010000015F000000B717C62D4FA09D36B2.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/>
                                </draw:frame>';
          
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position1).$txt_pour_replace2.substr($xmlContentTextTmp, $position3);
          if (!copy("/home/taq-portail/fichier_client/modeles/0/0_Signature2.png", $PathTmpFolder.'/Pictures/100002010000015F000000B717C62D4FA09D36B2.png'))
            $this->logger->debug('[SES - 5. Suppression de la signature] La copie de 0_Signature2.png a échouée...\n');
        }
      } else {
        $txt_a_supprimer1 = '<style:style style:name="TAQ_fr1Sign2" style:family="graphic" style:parent-style-name="Graphics">
                    <style:graphic-properties style:run-through="foreground" style:wrap="none" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" draw:fill="bitmap" draw:fill-color="#ffffff" draw:fill-image-name="Signature2" draw:fill-image-width="75%" draw:fill-image-height="75%" style:repeat="no-repeat" draw:fill-image-ref-point="bottom" fo:padding="0cm" fo:border="none" style:writing-mode="lr-tb" style:flow-with-text="true" draw:wrap-influence-on-position="once-concurrent" loext:allow-overlap="true">
                      <style:background-image xlink:href="Pictures/10000000000001F4000000C95887F66459D5394A.jpg" xlink:type="simple" xlink:actuate="onLoad" style:position="bottom center" style:repeat="no-repeat"/>
                    </style:graphic-properties>
                  </style:style>';
        
        $txt_a_supprimer3 = '<style:style style:name="TAQPSign0" style:family="paragraph" style:parent-style-name="Standard">
                    <loext:graphic-properties draw:fill="none"/>
                    <style:paragraph-properties fo:margin-left="0cm" fo:margin-right="0cm" fo:text-align="center" style:justify-single-word="false" fo:hyphenation-ladder-count="no-limit" fo:text-indent="0cm" style:auto-text-indent="false" style:page-number="auto" fo:background-color="transparent"/>
                    <style:text-properties fo:hyphenate="true" fo:hyphenation-remain-char-count="2" fo:hyphenation-push-char-count="2" loext:hyphenation-no-caps="false"/>
                  </style:style>
                  <style:style style:name="TAQ_fr1Sign1" style:family="graphic" style:parent-style-name="Graphics">
                    <style:graphic-properties style:run-through="foreground" style:wrap="none" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" draw:fill="bitmap" draw:fill-color="#ffffff" draw:fill-image-name="Signature1" draw:fill-image-width="75%" draw:fill-image-height="75%" style:repeat="no-repeat" draw:fill-image-ref-point="bottom" fo:padding="0cm" fo:border="none" style:writing-mode="lr-tb" style:flow-with-text="true" draw:wrap-influence-on-position="once-concurrent" loext:allow-overlap="true">
                      <style:background-image xlink:href="Pictures/10000000000001F4000000C94BCEA4343FB6EA30.jpg" xlink:type="simple" xlink:actuate="onLoad" style:position="bottom center" style:repeat="no-repeat"/>
                    </style:graphic-properties>
                  </style:style>';
        
        $position1 = strpos($xmlContentTextTmp, $txt_a_supprimer1);
        $position11 = $position1 + strlen($txt_a_supprimer1);
        if ($position1 !== false)
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position1).substr($xmlContentTextTmp, $position11);
          
        $position3 = strpos($xmlContentTextTmp, $txt_a_supprimer3);
        $position33 = $position3 + strlen($txt_a_supprimer3);
        if ($position3 !== false)
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position3).substr($xmlContentTextTmp, $position33);
        
        $position02 = strpos($xmlContentTextTmp, 'Forme1_Sign2');
        if ($position02 !== false) {
          $position2 = strrpos($xmlContentTextTmp, '<draw:frame', - strlen($xmlContentTextTmp) + $position02);
          $position22 = strpos($xmlContentTextTmp, '</draw:frame>', $position02) + strlen('</draw:frame>');
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position2).substr($xmlContentTextTmp, $position22);
        }
        
        $position04 = strpos($xmlContentTextTmp, 'Forme1_Sign1');
        if ($position04 !== false) {
          $position4 = strrpos($xmlContentTextTmp, '<draw:frame', - strlen($xmlContentTextTmp) + $position04);
          $position44 = strpos($xmlContentTextTmp, '</draw:frame>', $position04) + strlen('</draw:frame>');
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position4).substr($xmlContentTextTmp, $position44);
        }
        $this->logger->debug('[SES - 5 - XML après modif après supp signature] 1='.$position1.'|11='.$position11.'|2='.$position2.'|22='.$position22
        .'|3='.$position3.'|33='.$position33.'|4='.$position4.'|44='.$position44);
      }
    }
    $this->logger->debug('[SES - 5 - XML après modif après supp signature] '.$xmlContentTextTmp);
    
    $xmlContent2 = simplexml_load_string($xmlContentTextTmp);
    $newFileContent = $PathTmpFolder.'/content.xml';
    $xmlContent2->asXML($newFileContent);

    // 6. ZIP .odt
    // Get real path for our folder
    $rootPath = realpath($PathTmpFolder);

    // Initialize archive object
    $zip = new ZipArchive();
    $zip->open($PathTmpFile, ZipArchive::CREATE | ZipArchive::OVERWRITE);

    // Create recursive directory iterator
    // @var SplFileInfo[] $files
    $files = new RecursiveIteratorIterator(
      new RecursiveDirectoryIterator($rootPath),
      RecursiveIteratorIterator::LEAVES_ONLY
    );

    foreach ($files as $name => $file)
    {
      // Skip directories (they would be added automatically)
      if (!$file->isDir())
      {
        // Get real and relative path for current file
        $filePath = $file->getRealPath();
        $relativePath = substr($filePath, strlen($rootPath) + 1);
        
        // Add current file to archive
        $zip->addFile($filePath, $relativePath);
      }
    }

    // Zip archive will be created only after closing object
    $zip->close();

    $this->deleteDir($PathTmpFolder);

    //7. copie sur fichier_client + création du pdf
    copy($PathTmpFile, $PathProFileNew);		
    $this->logger->debug('[SES - 7 - COPY] '.$PathTmpFile.' | TO | '.$PathProFileNew);		
  
    // copie de l'odt sur Collabora
    //$config = new Zend_Config_Ini('config.ini', 'collaboraSection');
    $config = $this->collaboraConfig;
    $PathCollaboraFile = $this->collaboraConfigPathfile.$Stock_doc_idSource_new;
    copy($PathTmpFile, $PathCollaboraFile);
    $this->logger->debug('[Collabora - createcocopyAction - COPY mnt] '.$PathProFileNew.' | TO | '.$PathCollaboraFile);

    unlink($PathTmpFile);
    
    // UPDATE
    $data = [ 'xStatut' => 'pdfGenere','DMAJ' => date('Y-m-d H:i:s')];
    $where = [
      'fkClient = '.$session->ClientId.' AND Id = '.$session->DocumentId
    ];
    $db->update('egd.tr_document', $data, $where);
    
    // Appel du service Generateur de pdf
    $this->logger->debug('[Collabora - createcocopyAction - getWopiPdfCreator] '.$PathProFileNew);
    $this->getWopiPdfCreator($Stock_doc_idSource_new,'Genere');
    
    // Création de la vignette
    $thumbnail = new Thumbnail();
    $constante = new Constante($session->ClientId);
    $maxThumbnails = $constante->get("DcDocRecus_NbVignettesMax");
    $path_vignette = "/home/taq-portail/fichier_client/".$session->ClientId."/vignette/".$session->DocumentId."_vignette.jpg";
    $thumbnail->generate($URL_acces_doc_new, $path_vignette, $maxThumbnails);
    
    $xmlfin = base64_encode(urlencode('TRANS:DossierMP/act_DcCourrierEmis_List/act_DcCourrierEmis_CompleteRead'));
    $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
  }
  
  public function createcocopyRBEAction()
	{
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		
    $this->logger->debug("RBE TEST 54 -- ");
        $this->logger->debug('[SES - createcocopy - 0 - START CONTROLLEUR]');
        
    // 1. Récupération des informations liées au courrier -- RBE 04/07/2023 -- Ajout de la date de la date de création du nouveau courrier et du lieu d'envoi
    $sql = 'SELECT d.Stock_doc_idSource AS Stock_doc_idSource_new
           , d2.Stock_doc_idSource AS Stock_doc_idSource_old
           , d.URL_acces_doc AS URL_acces_doc_new
           , d.DCreation AS DateCourrier
           , cc.courrier_libre11 AS Lieu_envoi
           , fn_Transform_Cour_RetourLigne_Collabora(fn_Transform_Cour_Destinataire_Collabora(89, d2.fkClient, d2.Id)) AS Destinataire_Collabora_old
           , fn_Transform_Cour_RetourLigne_Collabora(fn_Transform_Cour_Destinataire_Collabora(89, d.fkClient, d.Id)) AS Destinataire_Collabora_new
           , IF(FIND_IN_SET("SIGN_VAL",cc.Options) > 0, 1, 2) AS SignVal -- 1 oui 2 non
           , ValeurPreference_v3(89, d.fkClient, 0, 0, \'CourAutPositionSign\', \'STD\') AS CourAutPositionSign
        FROM tr_document d
        JOIN tr_document d2 ON d2.fkClient=d.fkClient AND d2.Id=d.OldId
        JOIN ecommerce.compte_client cc ON cc.ccl_id=d.fkClient
        WHERE d.fkClient = :fkClient AND d.fkDossier = :fkDossier AND d.Id = :Id';
        $data = [
            'fkClient' => intval($session->ClientId),
            'fkDossier' => intval($session->DossierId),
            'Id' => intval($session->DocumentId)
        ];
    
    /*if($session->ClientId == 54){
      $this->logger->crit('[RBE - 1 - SQL] '.print_r([
        'query' => $sql,
        'data' => $data
      ], true));
    }*/
    
    /*$this->logger->debug('[SES - 1 - SQL] '.print_r([
    'query' => $sql,
    'data' => $data
      ], true));*/
      
    // RBE 04/07/2023 -- Ajout d'un format de date que l'on update lors de la copie d'un courrier
    $res = $db->query($sql, $data)->fetch();
    $Stock_doc_idSource_new = $res['Stock_doc_idSource_new'];
    $Stock_doc_idSource_old = $res['Stock_doc_idSource_old'];
    $URL_acces_doc_new = $res['URL_acces_doc_new'];
    $Destinataire_Collabora_old = $res['Destinataire_Collabora_old'];
    $Destinataire_Collabora_new = $res['Destinataire_Collabora_new'];
    $SignVal = $res['SignVal'];
    $formatter = new IntlDateFormatter('fr_FR', IntlDateFormatter::LONG, IntlDateFormatter::NONE);
    $Lieu_envoi = $res['Lieu_envoi'];
    $Date_new = $formatter->format(strtotime($res['DateCourrier']));
    $CourAutPositionSign = $res['CourAutPositionSign'];
    
    /*if($session->ClientId == 54){
      $this->logger->crit('[RBE - 1 - SQL] '.print_r([
        'Destinataire_Collabora_old' => $Destinataire_Collabora_old,
        'Destinataire_Collabora_new' => $Destinataire_Collabora_new, 
        'Date_new' => $Date_new
      ], true));
    }*/
    
    // 2. Copie de l'ODT de l'ancien courrier
    $PathProFileNew = '/home/taq-portail/fichier_client/'.$session->ClientId.'/'.$Stock_doc_idSource_new;
    $PathProFileOld = '/home/taq-portail/fichier_client/'.$session->ClientId.'/'.$Stock_doc_idSource_old;
    copy($PathProFileOld, $PathProFileNew);
    
    // 3. UNZIP .odt
    $PathTmpFolder = '/home/exploitation/collabora/tmpfolder/'.$session->DocumentId;
    $PathTmpFile = '/home/exploitation/collabora/tmpfolder/'.$Stock_doc_idSource_new;

    $unzip = new ZipArchive;
    $res = $unzip->open($PathProFileNew);
    if ($res === TRUE) {
      $unzip->extractTo($PathTmpFolder.'/');
      $unzip->close();
    } else {
      $this->logger->debug('[SES - 2.1] erreur unzip '.$PathTmpFolder);
    }

    // 4. Remplacer la zone destinataire dans CONTENT
    $xmlContent = simplexml_load_file($PathTmpFolder.'/content.xml');
    $xmlContentTextTmp = $xmlContent->asXML();

    // RBE 04/07/2023 -- Modification de la date du courrier copier dans le fichier
    // $this->logger->debug('RBE TEST '.$Destinataire_Collabora_new);die;
    $position0 = strpos($xmlContentTextTmp, 'Forme1_Destinataire');
    $positionDate = strpos($xmlContentTextTmp, 'Forme1_LieuDate');
    if ($position0 !== false && $positionDate !== false) {
      $position1 = strpos($xmlContentTextTmp, '<draw:text-box>', $position0) + strlen('<draw:text-box>');
      $position2 = strpos($xmlContentTextTmp, '</draw:text-box>', $position0);
      $positionDate1 = strpos($xmlContentTextTmp, '<draw:text-box>', $positionDate) + strlen('<draw:text-box>');
      $positionDate2 = strpos($xmlContentTextTmp, '</draw:text-box>', $positionDate);
      $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $positionDate1).substr($xmlContentTextTmp, $positionDate2);
      $xmlContentTextTmp = substr_replace($xmlContentTextTmp, '<text:p text:style-name="TAQ_P1">'.$Lieu_envoi.', le '.$Date_new.'</text:p>', $positionDate1, 0);
      $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position1).substr($xmlContentTextTmp, $position2);
      $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $Destinataire_Collabora_new, $position1, 0);
      $this->logger->debug('[SES - 4.0 - XML après modif après Destinataire] Destinataire_Collabora_old='.$Destinataire_Collabora_old);
      $this->logger->debug('[SES - 4.0 - XML après modif après Destinataire] position='.$position1);
      $this->logger->debug('[SES - 4.0 - XML après modif après Destinataire] '.$xmlContentTextTmp);
    }
    
    // 5. Suppression de la signature
    if ($SignVal == 1) {
      if ($CourAutPositionSign == 1){
        $position1 = strpos($xmlContentTextTmp, '<draw:frame draw:style-name="TAQSign1fr1"');
        $this->logger->debug('[SES - createcocopy] pos1='.$position1);
        if ($position1 !== false) {
          $position2 = strpos(substr($xmlContentTextTmp, $position1), '</draw:text-box>') + $position1;
          $this->logger->debug('[SES - createcocopy] pos2='.$position2);
          $position3 = strpos(substr($xmlContentTextTmp, $position2), '</draw:frame>') + strlen('</draw:frame>') + $position2;
          $this->logger->debug('[SES - createcocopy] pos3='.$position3);
          
          $position4 = strpos(substr($xmlContentTextTmp, $position1), 'svg:x="') + strlen('svg:x="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos4='.$position4);
          $position5 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:y="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos5='.$position5);
          
          $position6 = strpos(substr($xmlContentTextTmp, $position1), 'svg:y="') + strlen('svg:y="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos6='.$position6);
          $position7 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:width="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos7='.$position7);
          
          $position8 = strpos(substr($xmlContentTextTmp, $position1+1), '<draw:frame draw:style-name="') + strlen('<draw:frame draw:style-name="') + $position1+1;
          $this->logger->debug('[SES - createcocopy] pos8='.$position8);
          $position9 = strpos(substr($xmlContentTextTmp, $position1), '" draw:name="Sign1"') + $position1;
          $this->logger->debug('[SES - createcocopy] pos9='.$position9);
          
          $posXsign1 = substr($xmlContentTextTmp, $position4, $position5 - $position4);
          $this->logger->debug('[SES - createcocopy] posXsign1='.$posXsign1);
          
          $posYsign1 = substr($xmlContentTextTmp, $position6, $position7 - $position6);
          $this->logger->debug('[SES - createcocopy] posYsign1='.$posYsign1);
          
          $drawNamesign1 = substr($xmlContentTextTmp, $position8, $position9 - $position8);
          $this->logger->debug('[SES - createcocopy] drawNamesign1='.$drawNamesign1);
          
          $txt_pour_replace1 = '<draw:frame draw:style-name="'.$drawNamesign1.'" draw:name="Sign1" text:anchor-type="char" svg:x="'.$posXsign1.'cm" svg:y="'.$posYsign1.'cm" svg:width="8.5cm" svg:height="4.27cm" draw:z-index="2">
                                  <draw:image xlink:href="Pictures/100002010000015F000000B75C0B26ACB844CECD.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/>
                                </draw:frame>';
          
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position1).$txt_pour_replace1.substr($xmlContentTextTmp, $position3);
          if (!copy("/home/taq-portail/fichier_client/modeles/0/0_Signature1.png", $PathTmpFolder.'/Pictures/100002010000015F000000B75C0B26ACB844CECD.png'))
            $this->logger->debug('[SES - 5. Suppression de la signature] La copie 0_Signature1.png a échouée...\n');
        }
        $position1 = strpos($xmlContentTextTmp, '<draw:frame draw:style-name="TAQSign2fr1"');
        $this->logger->debug('[SES - createcocopy] pos1='.$position1);
        if ($position1 !== false) {
          $position2 = strpos(substr($xmlContentTextTmp, $position1), '</draw:text-box>') + $position1;
          $this->logger->debug('[SES - createcocopy] pos2='.$position2);
          $position3 = strpos(substr($xmlContentTextTmp, $position2), '</draw:frame>') + strlen('</draw:frame>') + $position2;
          $this->logger->debug('[SES - createcocopy] pos3='.$position3);
          
          $position4 = strpos(substr($xmlContentTextTmp, $position1), 'svg:x="') + strlen('svg:x="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos4='.$position4);
          $position5 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:y="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos5='.$position5);
          
          $position6 = strpos(substr($xmlContentTextTmp, $position1), 'svg:y="') + strlen('svg:y="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos6='.$position6);
          $position7 = strpos(substr($xmlContentTextTmp, $position1), 'cm" svg:width="') + $position1;
          $this->logger->debug('[SES - createcocopy] pos7='.$position7);
          
          $position8 = strpos(substr($xmlContentTextTmp, $position1+1), '<draw:frame draw:style-name="') + strlen('<draw:frame draw:style-name="') + $position1+1;
          $this->logger->debug('[SES - createcocopy] pos8='.$position8);
          $position9 = strpos(substr($xmlContentTextTmp, $position1), '" draw:name="Sign2"') + $position1;
          $this->logger->debug('[SES - createcocopy] pos9='.$position9);
          
          $posXsign2 = substr($xmlContentTextTmp, $position4, $position5 - $position4);
          $this->logger->debug('[SES - createcocopy] posXsign2='.$posXsign2);
          
          $posYsign2 = substr($xmlContentTextTmp, $position6, $position7 - $position6);
          $this->logger->debug('[SES - createcocopy] posXsign2='.$posYsign2);
          
          $drawNamesign2 = substr($xmlContentTextTmp, $position8, $position9 - $position8);
          $this->logger->debug('[SES - createcocopy] drawNamesign1='.$drawNamesign2);
          
          $txt_pour_replace2 = '<draw:frame draw:style-name="'.$drawNamesign2.'" draw:name="Sign2" text:anchor-type="char" svg:x="'.$posXsign2.'cm" svg:y="'.$posYsign2.'cm" svg:width="8.5cm" svg:height="4.27cm" draw:z-index="3">
                                  <draw:image xlink:href="Pictures/100002010000015F000000B717C62D4FA09D36B2.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/>
                                </draw:frame>';
          
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position1).$txt_pour_replace2.substr($xmlContentTextTmp, $position3);
          if (!copy("/home/taq-portail/fichier_client/modeles/0/0_Signature2.png", $PathTmpFolder.'/Pictures/100002010000015F000000B717C62D4FA09D36B2.png'))
            $this->logger->debug('[SES - 5. Suppression de la signature] La copie de 0_Signature2.png a échouée...\n');
        }
      } else {
        $txt_a_supprimer1 = '<style:style style:name="TAQ_fr1Sign2" style:family="graphic" style:parent-style-name="Graphics">
                    <style:graphic-properties style:run-through="foreground" style:wrap="none" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" draw:fill="bitmap" draw:fill-color="#ffffff" draw:fill-image-name="Signature2" draw:fill-image-width="75%" draw:fill-image-height="75%" style:repeat="no-repeat" draw:fill-image-ref-point="bottom" fo:padding="0cm" fo:border="none" style:writing-mode="lr-tb" style:flow-with-text="true" draw:wrap-influence-on-position="once-concurrent" loext:allow-overlap="true">
                      <style:background-image xlink:href="Pictures/10000000000001F4000000C95887F66459D5394A.jpg" xlink:type="simple" xlink:actuate="onLoad" style:position="bottom center" style:repeat="no-repeat"/>
                    </style:graphic-properties>
                  </style:style>';
        
        $txt_a_supprimer3 = '<style:style style:name="TAQPSign0" style:family="paragraph" style:parent-style-name="Standard">
                    <loext:graphic-properties draw:fill="none"/>
                    <style:paragraph-properties fo:margin-left="0cm" fo:margin-right="0cm" fo:text-align="center" style:justify-single-word="false" fo:hyphenation-ladder-count="no-limit" fo:text-indent="0cm" style:auto-text-indent="false" style:page-number="auto" fo:background-color="transparent"/>
                    <style:text-properties fo:hyphenate="true" fo:hyphenation-remain-char-count="2" fo:hyphenation-push-char-count="2" loext:hyphenation-no-caps="false"/>
                  </style:style>
                  <style:style style:name="TAQ_fr1Sign1" style:family="graphic" style:parent-style-name="Graphics">
                    <style:graphic-properties style:run-through="foreground" style:wrap="none" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" draw:fill="bitmap" draw:fill-color="#ffffff" draw:fill-image-name="Signature1" draw:fill-image-width="75%" draw:fill-image-height="75%" style:repeat="no-repeat" draw:fill-image-ref-point="bottom" fo:padding="0cm" fo:border="none" style:writing-mode="lr-tb" style:flow-with-text="true" draw:wrap-influence-on-position="once-concurrent" loext:allow-overlap="true">
                      <style:background-image xlink:href="Pictures/10000000000001F4000000C94BCEA4343FB6EA30.jpg" xlink:type="simple" xlink:actuate="onLoad" style:position="bottom center" style:repeat="no-repeat"/>
                    </style:graphic-properties>
                  </style:style>';
        
        $position1 = strpos($xmlContentTextTmp, $txt_a_supprimer1);
        $position11 = $position1 + strlen($txt_a_supprimer1);
        if ($position1 !== false)
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position1).substr($xmlContentTextTmp, $position11);
          
        $position3 = strpos($xmlContentTextTmp, $txt_a_supprimer3);
        $position33 = $position3 + strlen($txt_a_supprimer3);
        if ($position3 !== false)
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position3).substr($xmlContentTextTmp, $position33);
        
        $position02 = strpos($xmlContentTextTmp, 'Forme1_Sign2');
        if ($position02 !== false) {
          $position2 = strrpos($xmlContentTextTmp, '<draw:frame', - strlen($xmlContentTextTmp) + $position02);
          $position22 = strpos($xmlContentTextTmp, '</draw:frame>', $position02) + strlen('</draw:frame>');
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position2).substr($xmlContentTextTmp, $position22);
        }
        
        $position04 = strpos($xmlContentTextTmp, 'Forme1_Sign1');
        if ($position04 !== false) {
          $position4 = strrpos($xmlContentTextTmp, '<draw:frame', - strlen($xmlContentTextTmp) + $position04);
          $position44 = strpos($xmlContentTextTmp, '</draw:frame>', $position04) + strlen('</draw:frame>');
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $position4).substr($xmlContentTextTmp, $position44);
        }
        $this->logger->debug('[SES - 5 - XML après modif après supp signature] 1='.$position1.'|11='.$position11.'|2='.$position2.'|22='.$position22
        .'|3='.$position3.'|33='.$position33.'|4='.$position4.'|44='.$position44);
      }
    }
    $this->logger->debug('[SES - 5 - XML après modif après supp signature] '.$xmlContentTextTmp);
    
    $xmlContent2 = simplexml_load_string($xmlContentTextTmp);
    $newFileContent = $PathTmpFolder.'/content.xml';
    $xmlContent2->asXML($newFileContent);

    // 6. ZIP .odt
    // Get real path for our folder
    $rootPath = realpath($PathTmpFolder);

    // Initialize archive object
    $zip = new ZipArchive();
    $zip->open($PathTmpFile, ZipArchive::CREATE | ZipArchive::OVERWRITE);

    // Create recursive directory iterator
    // @var SplFileInfo[] $files
    $files = new RecursiveIteratorIterator(
      new RecursiveDirectoryIterator($rootPath),
      RecursiveIteratorIterator::LEAVES_ONLY
    );

    foreach ($files as $name => $file)
    {
      // Skip directories (they would be added automatically)
      if (!$file->isDir())
      {
        // Get real and relative path for current file
        $filePath = $file->getRealPath();
        $relativePath = substr($filePath, strlen($rootPath) + 1);
        
        // Add current file to archive
        $zip->addFile($filePath, $relativePath);
      }
    }

    // Zip archive will be created only after closing object
    $zip->close();

    $this->deleteDir($PathTmpFolder);

    //7. copie sur fichier_client + création du pdf
    copy($PathTmpFile, $PathProFileNew);		
    $this->logger->debug('[SES - 7 - COPY] '.$PathTmpFile.' | TO | '.$PathProFileNew);		
  
    // copie de l'odt sur Collabora
    //$config = new Zend_Config_Ini('config.ini', 'collaboraSection');
    $config = $this->collaboraConfig;
    $PathCollaboraFile = $this->collaboraConfigPathfile.$Stock_doc_idSource_new;
    copy($PathTmpFile, $PathCollaboraFile);
    $this->logger->debug('[Collabora - createcocopyAction - COPY mnt] '.$PathProFileNew.' | TO | '.$PathCollaboraFile);

    unlink($PathTmpFile);
    
    // UPDATE
    $data = [ 'xStatut' => 'pdfGenere','DMAJ' => date('Y-m-d H:i:s')];
    $where = [
      'fkClient = '.$session->ClientId.' AND Id = '.$session->DocumentId
    ];
    $db->update('egd.tr_document', $data, $where);
    
    // Appel du service Generateur de pdf
    $this->logger->debug('[Collabora - createcocopyAction - getWopiPdfCreator] '.$PathProFileNew);
    $this->getWopiPdfCreator($Stock_doc_idSource_new,'Genere');
    
    // Création de la vignette
    $thumbnail = new Thumbnail();
    $constante = new Constante($session->ClientId);
    $maxThumbnails = $constante->get("DcDocRecus_NbVignettesMax");
    $path_vignette = "/home/taq-portail/fichier_client/".$session->ClientId."/vignette/".$session->DocumentId."_vignette.jpg";
    $thumbnail->generate($URL_acces_doc_new, $path_vignette, $maxThumbnails);
    
    $xmlfin = base64_encode(urlencode('TRANS:DossierMP/act_DcCourrierEmis_List/act_DcCourrierEmis_CompleteRead'));
    $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
  }
  
  public function migrationModele($ListeVariantesId='0', $Init=0)
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
    $this->logger->debug('[SES - migrationModele - 0 - START CONTROLLEUR]');
    if ($session->UserId == 1780 || $session->UserId == 5307)
      $this->logger->crit('[APOSES - migrationModele - 0 - START CONTROLLEUR]');
    
    if ($ListeVariantesId == '0')
      $ListeVariantesId = $session->ctxActDcMoCourrierEmisActionCollaboraSelection;		
    
    if ($Init == 1)
      $sqlconstr = '';
    else
      $sqlconstr = ' AND m.topCollabora=0';
    
    $sql = 'SELECT v.Id
          , v.fkClient AS VariantefkClient
          , fn_Transform_Destinataire_Collabora(89, v.fkClient, v.Id) AS Destinataire_Collabora
          , fn_Transform_LieuDate_Collabora(89, v.fkClient, v.Id) AS LieuDate_Collabora
          , fn_Transform_Ref_Collabora(89, v.fkClient, v.Id) AS Ref_Collabora
          , fn_Transform_Objet_Collabora(89, v.fkClient, v.Id) AS Objet_Collabora
          , fn_Transform_Corps_Collabora(89, v.fkClient, v.Id) AS Corps_Collabora
          -- , fn_Transform_Sign1_Collabora(89, v.fkClient, v.Id) AS Sign1_Collabora
          , fn_Transform_Annexe_Collabora(89, v.fkClient, v.Id) AS Annexe_Collabora
        FROM cor_ct_modele m
        JOIN cor_ct_variante v ON v.fkClient=m.fkClient AND v.xModele=m.Name AND v.xStatut="Permanent" AND v.topSuppr=0
        WHERE m.Id IN ('.$ListeVariantesId.')'.$sqlconstr;
    
        $this->logger->debug('[SES - 1 - SQL] '.$sql);
        if ($session->UserId == 1780 || $session->UserId == 5307)
          $this->logger->crit('[APOSES - 1 - SQL] '.$sql);
    
        $variantes = $db->query($sql)->fetchAll();
    
    foreach ($variantes as $variante) {
      $fkVariante = $variante['Id'];
      $VariantefkClient = $variante['VariantefkClient'];
      $this->logger->debug('[SES - 1 - SQL] fkVariante = '.$fkVariante);
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[APOSES - 1 - SQL] fkVariante = '.$fkVariante);
      
      $PathProMaster = '/home/taq-portail/fichier_client/modeles/'.$VariantefkClient.'/'.$VariantefkClient.'_cor_ct_modele_master.odt';
      $PathProFile = '/home/taq-portail/fichier_client/modeles/'.$VariantefkClient.'/'.$VariantefkClient.'_cor_ct_variante_'.$fkVariante.'.odt';
      $PathTmpFolderMaster = '/home/exploitation/collabora/tmpfolder/'.$VariantefkClient.'_cor_ct_variante_'.$fkVariante;
      $PathTmpFile = '/home/exploitation/collabora/tmpfolder/'.$VariantefkClient.'_cor_ct_variante_'.$fkVariante.'.odt';
      
      // 1. UNZIP .odt
      $unzipMaster = new ZipArchive;
      $resMaster = $unzipMaster->open($PathProMaster);
      if ($resMaster === TRUE) {
        $unzipMaster->extractTo($PathTmpFolderMaster.'/');
        $unzipMaster->close();
      } else {
        $this->logger->crit('[APOSES - migration - erreur unzip] res='.$resMaster.' | '.$PathTmpFolderMaster);
      }
      
      //2.0 Modif
      //2.1 Récupérer content Template
      $contentPathMaster = $PathTmpFolderMaster.'/content.xml';
      $contentTemplate = "/home/taq-portail/fichier_client/modeles/0/0_migration_content.xml";
      copy($contentTemplate, $contentPathMaster);
      
      //2.2 Ouverture contentXml
      $contentXmlMaster = simplexml_load_file($contentPathMaster);
      $contentXmlMasterText = $contentXmlMaster->asXML();
      
      //2.3 Insérer Zones Jasper
      $contentXmlMasterText = str_replace("<Destinataire_Collabora/>", $variante['Destinataire_Collabora'], $contentXmlMasterText);
      $contentXmlMasterText = str_replace("<LieuDate_Collabora/>", $variante['LieuDate_Collabora'], $contentXmlMasterText);
      $contentXmlMasterText = str_replace("<Ref_Collabora/>", $variante['Ref_Collabora'], $contentXmlMasterText);
      $contentXmlMasterText = str_replace("<Objet_Collabora/>", $variante['Objet_Collabora'], $contentXmlMasterText);
      $contentXmlMasterText = str_replace("<Corps_Collabora/>", $variante['Corps_Collabora'], $contentXmlMasterText);
      //$contentXmlMasterText = str_replace("<Sign1_Collabora/>", $variante['Sign1_Collabora'], $contentXmlMasterText);
      $contentXmlMasterText = str_replace("<Annexe_Collabora/>", $variante['Annexe_Collabora'], $contentXmlMasterText);
      
      $this->logger->debug('[SES - 2.0 - XML après Migration] '.$contentXmlMasterText);
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[APOSES - 2.0 - XML après Migration] '.$contentXmlMasterText);
      
      //2.4 Sauvegarde du content
      $xml = simplexml_load_string($contentXmlMasterText);
      $xml->asXML($contentPathMaster);
      
      // 3.0 ZIP .odt
      // Get real path for our folder
      $rootPath = realpath($PathTmpFolderMaster);
      
      // Initialize archive object
      $zip = new ZipArchive();
      $zip->open($PathTmpFile, ZipArchive::CREATE | ZipArchive::OVERWRITE);
      
      // Create recursive directory iterator
      /** @var SplFileInfo[] $files */
      $files = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($rootPath),
        RecursiveIteratorIterator::LEAVES_ONLY
      );
      
      foreach ($files as $name => $file)
      {
        // Skip directories (they would be added automatically)
        if (!$file->isDir())
        {
          // Get real and relative path for current file
          $filePath = $file->getRealPath();
          $relativePath = substr($filePath, strlen($rootPath) + 1);
          
          // Add current file to archive
          $zip->addFile($filePath, $relativePath);
        }
      }
      
      // Zip archive will be created only after closing object
      $zip->close();
      
      $this->deleteDir($PathTmpFolderMaster);
      
      copy($PathTmpFile, $PathProFile);
      unlink($PathTmpFile);
      $this->logger->debug('[SES - 4.0 - COPY] '.$PathTmpFile.' | TO | '.$PathProFile);
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[APOSES - 4.0 - COPY] '.$PathTmpFile.' | TO | '.$PathProFile);
    }
    
    // Pour Migration Jasper -> ODT, on marque à topCollabora = 1 et topUpToDate = 1
    $data = [
      "topCollabora" => 1,
      "topUpToDate" => 1
    ];
    $where = [
      'Id IN ('.$ListeVariantesId.')'
    ];
    $db->update('egd.cor_ct_modele', $data, $where);
    
    // redirection
    if ($Init == 0) {
      $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_DcMoCourrierEmis_List'));
      $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
    }
  }
  
  public function recupdestinataireAction()
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
    $this->logger->debug('[SES - recupdestinataire - 0 - START CONTROLLEUR]');
        
    $fkClient = $session->ClientId;
    $sql = 'SELECT d.Id, Stock_doc_idSource, REPLACE(Stock_doc_idSource, ".odt", "") AS Stock_doc_Folder
        FROM tr_document d
        WHERE d.fkClient = '.$fkClient.' AND d.fkDossier = '.$session->DossierId.' AND d.Id IN ('.$session->MultiId.') AND d.Courrier_xType = 1';
    
        $this->logger->debug('[SES - 1 - SQL] '.$sql);
    
        $documents = $db->query($sql)->fetchAll();
    
    foreach ($documents as $document) {
      $DocumentId = $document['Id'];
      $Stock_doc_idSource = $document['Stock_doc_idSource'];
      $Stock_doc_Folder = $document['Stock_doc_Folder'];
      $this->logger->debug('[SES - 1 - SQL] DocumentId = '.$DocumentId);
      
      $PathProFile = '/home/taq-portail/fichier_client/'.$fkClient.'/'.$Stock_doc_idSource;
      $PathTmpFolder = '/home/exploitation/collabora/tmpfolder/'.$Stock_doc_Folder;
      
      //1. UNZIP .odt
      $unzip = new ZipArchive;
      $res = $unzip->open($PathProFile);
      if ($res === TRUE) {
        $unzip->extractTo($PathTmpFolder.'/');
        $unzip->close();
      } else {
        $this->logger->crit('[SES - recupdestinataire - erreur unzip] res='.$res.' | '.$PathTmpFolder);
      }
      
      //2. Ouverture contentXml
      $contentPath = $PathTmpFolder.'/content.xml';
      /*if (!file_exists($contentPath)) {
        $this->logger->debug('[SES - recupdestinataire - contentPath KO] '.$contentPath);
        $this->logger->debug('[SES - recupdestinataire - PathProFile = ] '.$PathProFile);
        if (!file_exists($PathProFile))
          $this->logger->debug('[SES - recupdestinataire - PathProFile KO] '.$PathProFile);
      }*/
      $contentXml = simplexml_load_file($contentPath);
      if ($contentXml === false) {
        if (file_exists($contentPath))
          $this->logger->debug('[SES - recupdestinataire - contentPath ok] '.$contentPath);
        else
          $this->logger->debug('[SES - recupdestinataire - contentPath KO] '.$contentPath);
        if (file_exists($PathProFile))
          $this->logger->debug('[SES - recupdestinataire - PathProFile ok] '.$PathProFile);
        else
          $this->logger->debug('[SES - recupdestinataire - PathProFile KO] '.$PathProFile);
      }
      $contentXmlText = $contentXml->asXML();
      
      //3 Rechercher zone Destinataire
      $position0 = strpos($contentXmlText, 'Forme1_Destinataire');
      if ($position0 !== false) {
        $position1 = strpos($contentXmlText, '<draw:text-box>', $position0) + strlen('<draw:text-box>');
        $position2 = strpos($contentXmlText, '</draw:text-box>', $position0);
        $destinataireText = substr($contentXmlText, $position1, $position2 - $position1);
        $str_find = array('</text:p>', '<text:line-break/>');
        $str_replace  = array('</text:p>\n', '\n');
        $destinataireText = strip_tags(str_replace($str_find,$str_replace,$destinataireText));
        $destinataireText = str_replace(' \n','\n',$destinataireText);
        $destinataireText = rtrim(str_replace('\n',chr(10),$destinataireText));
        //$destinataireText = preg_replace('/\\\\n$/','',$destinataireText);
        $this->logger->debug('[SES - 3.0 - Destinataire] '.$destinataireText);
        
        $data = [
        'cour_Destinataire' => $destinataireText
        ];
        $where = [
          'fkClient = '.$fkClient.' AND Id = '.$DocumentId
        ];
        $db->update('egd.tr_document', $data, $where);
      }
      
      $this->deleteDir($PathTmpFolder);
    }
    
    $xmlfin = base64_encode(urlencode('TRANS:DossierMP/act_DcCourrierEmis_List'));
    $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
  }
  
  public function updateparamsmodeleAction($ModeleId='0')
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();

    $this->logger->debug('[SES - updateparamsmodele - 0 - START CONTROLLEUR]');

    
    $ClientId = intval($session->ClientId);
    if ($ModeleId == 0)
      $ModeleId = intval($session->ModeleId);
    
    // 1. Récupération des informations liées à la variante
    $sql = "SELECT v.Id AS VarianteId, v.fkClient AS VariantefkClient, m.DoubleSignature AS DoubleSignature
        FROM cor_ct_modele m
        LEFT JOIN cor_ct_variante v ON v.fkClient=m.fkClient AND v.xModele = m.Name
        WHERE m.fkClient = ".$ClientId." AND m.Id = ".$ModeleId;
    // $data = [
        // 'fkClient' => $ClientId,
        // 'ModeleId' => $ModeleId
    // ];
    
    //$this->logger->debug('[SES - updateparamsmodele - 1 - SQL] '.print_r(['query' => $sql,'data' => $data], true));
    if ($session->UserId == 1780 || $session->UserId == 5307)
      $this->logger->crit('[SESDEBUG - updateparamsmodele - 1 - SQL] '.print_r(['query' => $sql,'data' => $data], true));
    
    $variantes = $db->query($sql)->fetchAll();
    
    $config = new Zend_Config_Ini('config.ini', 'collaboraSection');
    $DoubleSignature = $variantes[0]['DoubleSignature'];
    $PathSign1 = '/home/taq-portail/fichier_client/modeles/0/0_collabora_sign1.png';
    $PathSign2 = '/home/taq-portail/fichier_client/modeles/0/0_collabora_sign2.png';
    
    foreach ($variantes as $variante) {
      $fkVariante = $variante['VarianteId'];
      $VariantefkClient = $variante['VariantefkClient'];
      $this->logger->debug('[SES - updateparamsmodele] fkVariante = '.$fkVariante);
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[APOSES - updateparamsmodele] fkVariante = '.$fkVariante);
      
      // 1.1 Si le fichier n'est pas en cours de modification,      
      $PathCollaboraFile = $config->collabora->path_file.$VariantefkClient.'_cor_ct_variante_'.$fkVariante.'.odt';

      if (!file_exists($PathCollaboraFile)){
        $PathTmpFolder = '/home/exploitation/collabora/tmpfolder/'.$VariantefkClient.'_cor_ct_variante_'.$fkVariante;
        $PathProFile = '/home/taq-portail/fichier_client/modeles/'.$VariantefkClient.'/'.$VariantefkClient.'_cor_ct_variante_'.$fkVariante.'.odt';
        $PathTmpFile = '/home/exploitation/collabora/tmpfolder/'.$VariantefkClient.'_cor_ct_variante_'.$fkVariante.'.odt';
        $this->logger->debug('[SES - updateparamsmodele - 2.0] '.$PathProFile);
        
        // 2.1 UNZIP .odt
        $unzip = new ZipArchive;
        $res = $unzip->open($PathProFile);
        if ($res === TRUE) {
          $unzip->extractTo($PathTmpFolder.'/');
          $unzip->close();
        } else {
          $this->logger->debug('[SES - updateparamsmodele - erreur unzip] res='.$res.' | '.$PathTmpFolder);
        }
        
        $xmlContent = simplexml_load_file($PathTmpFolder.'/content.xml');
        $xmlContentTextTmp = $xmlContent->asXML();
        
        $xmlManifest = simplexml_load_file($PathTmpFolder.'/META-INF/manifest.xml');
        $xmlManifestTextTmp = $xmlManifest->asXML();
        
        $position1 = strpos($xmlContentTextTmp, '<office:automatic-styles>') + strlen('<office:automatic-styles>');
        $positionstyleTAQ = strpos($xmlContentTextTmp, '<style:style style:name="TAQ_T1"');
        if ($positionstyleTAQ !== true) {
          $texte_a_inserer = $this->styleTAQ();
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer, $position1, 0);
        }
        
        if (!is_dir($PathTmpFolder.'/Pictures'))
          mkdir($PathTmpFolder.'/Pictures', 0775);
        
        $positionSign1 = strpos($xmlContentTextTmp, 'draw:name="Sign1"');
        $positionSign2 = strpos($xmlContentTextTmp, 'draw:name="Sign2"');
        $texte_a_inserer3 = '';
        
        if ($positionSign1 == false && $positionSign2 == false && $DoubleSignature == 0) {
          // ajout signature 1
          $texte_a_inserer1 = '<style:style style:name="TAQSign1fr0" style:family="graphic" style:parent-style-name="Graphics">
                                <style:graphic-properties fo:margin-left="0cm" fo:margin-right="0cm" fo:margin-top="0cm" fo:margin-bottom="0cm" style:run-through="foreground" style:wrap="dynamic" style:number-wrapped-paragraphs="no-limit" style:wrap-contour="false" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" fo:padding="0cm" fo:border="none" style:shadow="none" draw:shadow-opacity="100%" style:mirror="none" fo:clip="rect(0cm, 0cm, 0cm, 0cm)" draw:luminance="0%" draw:contrast="0%" draw:red="0%" draw:green="0%" draw:blue="0%" draw:gamma="100%" draw:color-inversion="false" draw:image-opacity="100%" draw:color-mode="standard"/>
                              </style:style>';
          $texte_a_inserer2 = '<text:p text:style-name="TAQ_T1">
                                <draw:frame draw:style-name="TAQSign1fr0" draw:name="Sign1" text:anchor-type="char" svg:x="8.876cm" svg:y="1cm" svg:width="8.5cm" svg:height="4.27cm" draw:z-index="2">
                                  <draw:image xlink:href="Pictures/100002010000015F000000B75C0B26ACB844CECD.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/>
                                </draw:frame>
                              </text:p>';
          $texte_a_inserer3 = '<manifest:file-entry manifest:full-path="Pictures/100002010000015F000000B75C0B26ACB844CECD.png" manifest:media-type="image/png"/>';
          
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer1, $position1, 0);
          $position2 = strpos($xmlContentTextTmp, '</office:text>');
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer2, $position2, 0);
          
          $this->logger->debug('[SES - 2.2.3 - COPY] '.$PathSign1.' | TO | '.$PathTmpFolder.'/Pictures/100002010000015F000000B75C0B26ACB844CECD.png');
          
          if (!copy($PathSign1, $PathTmpFolder.'/Pictures/100002010000015F000000B75C0B26ACB844CECD.png'))
            $this->logger->debug('[SES - 2.2.3 - COPY] La copie'.$PathSign1.' du fichier a échoué...\n');
        }
        elseif ($positionSign1 == false && $positionSign2 == false && $DoubleSignature == 1) {
          // ajout signature 1 & 2
          $texte_a_inserer1 = '<style:style style:name="TAQSign1fr0" style:family="graphic" style:parent-style-name="Graphics">
                                <style:graphic-properties fo:margin-left="0cm" fo:margin-right="0cm" fo:margin-top="0cm" fo:margin-bottom="0cm" style:run-through="foreground" style:wrap="dynamic" style:number-wrapped-paragraphs="no-limit" style:wrap-contour="false" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" fo:padding="0cm" fo:border="none" style:shadow="none" draw:shadow-opacity="100%" style:mirror="none" fo:clip="rect(0cm, 0cm, 0cm, 0cm)" draw:luminance="0%" draw:contrast="0%" draw:red="0%" draw:green="0%" draw:blue="0%" draw:gamma="100%" draw:color-inversion="false" draw:image-opacity="100%" draw:color-mode="standard"/>
                              </style:style>
                              <style:style style:name="TAQSign2fr0" style:family="graphic" style:parent-style-name="Graphics">
                                <style:graphic-properties style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" style:mirror="none" fo:clip="rect(0cm, 0cm, 0cm, 0cm)" draw:luminance="0%" draw:contrast="0%" draw:red="0%" draw:green="0%" draw:blue="0%" draw:gamma="100%" draw:color-inversion="false" draw:image-opacity="100%" draw:color-mode="standard"/>
                              </style:style>';
          $texte_a_inserer2 = '<text:p text:style-name="TAQ_T1">
                                <draw:frame draw:style-name="TAQSign1fr0" draw:name="Sign1" text:anchor-type="char" svg:x="8.876cm" svg:y="1cm" svg:width="8.5cm" svg:height="4.27cm" draw:z-index="2">
                                  <draw:image xlink:href="Pictures/100002010000015F000000B75C0B26ACB844CECD.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/>
                                </draw:frame>
                                <draw:frame draw:style-name="TAQSign2fr0" draw:name="Sign2" text:anchor-type="char" svg:x="-0.432cm" svg:y="1cm" svg:width="8.5cm" svg:height="4.27cm" draw:z-index="3">
                                  <draw:image xlink:href="Pictures/100002010000015F000000B717C62D4FA09D36B2.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/>
                                </draw:frame>
                              </text:p>';
          $texte_a_inserer3 = '<manifest:file-entry manifest:full-path="Pictures/100002010000015F000000B75C0B26ACB844CECD.png" manifest:media-type="image/png"/>
                               <manifest:file-entry manifest:full-path="Pictures/100002010000015F000000B717C62D4FA09D36B2.png" manifest:media-type="image/png"/>';
          
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer1, $position1, 0);
          $position2 = strpos($xmlContentTextTmp, '</office:text>');
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer2, $position2, 0);
          
          $this->logger->debug('[SES - 2.2.3 - COPY] '.$PathSign1.' | TO | '.$PathTmpFolder.'/Pictures/100002010000015F000000B75C0B26ACB844CECD.png');
          $this->logger->debug('[SES - 2.2.3 - COPY] '.$PathSign2.' | TO | '.$PathTmpFolder.'/Pictures/100002010000015F000000B717C62D4FA09D36B2.png');
          
          if (!copy($PathSign1, $PathTmpFolder.'/Pictures/100002010000015F000000B75C0B26ACB844CECD.png'))
            $this->logger->debug('[SES - 2.2.3 - COPY] La copie'.$PathSign1.' du fichier a échoué...\n');
          if (!copy($PathSign2, $PathTmpFolder.'/Pictures/100002010000015F000000B717C62D4FA09D36B2.png'))
            $this->logger->debug('[SES - 2.2.3 - COPY] La copie'.$PathSign2.' du fichier a échoué...\n');
        }
        elseif ($positionSign1 == true && $positionSign2 == false && $DoubleSignature == 1) {
          // ajout signature 2
          $texte_a_inserer1 = '<style:style style:name="TAQSign2fr0" style:family="graphic" style:parent-style-name="Graphics">
                                <style:graphic-properties style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" style:mirror="none" fo:clip="rect(0cm, 0cm, 0cm, 0cm)" draw:luminance="0%" draw:contrast="0%" draw:red="0%" draw:green="0%" draw:blue="0%" draw:gamma="100%" draw:color-inversion="false" draw:image-opacity="100%" draw:color-mode="standard"/>
                              </style:style>';
          //si on veut inserer dans une nouvelle div
          // $texte_a_inserer2 = '<text:p text:style-name="TAQ_T1">
                                // <draw:frame draw:style-name="TAQSign2fr0" draw:name="Sign2" text:anchor-type="char" svg:x="-0.432cm" svg:y="1cm" svg:width="8.5cm" svg:height="4.27cm" draw:z-index="3">
                                  // <draw:image xlink:href="Pictures/100002010000015F000000B717C62D4FA09D36B2.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/>
                                // </draw:frame>
                              // </text:p>';
          $texte_a_inserer2 = '<draw:frame draw:style-name="TAQSign2fr0" draw:name="Sign2" text:anchor-type="char" svg:x="-0.432cm" svg:y="1cm" svg:width="8.5cm" svg:height="4.27cm" draw:z-index="3">
                                  <draw:image xlink:href="Pictures/100002010000015F000000B717C62D4FA09D36B2.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/>
                                </draw:frame>';
          $texte_a_inserer3 = '<manifest:file-entry manifest:full-path="Pictures/100002010000015F000000B717C62D4FA09D36B2.png" manifest:media-type="image/png"/>';
          
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer1, $position1, 0);
          
          $positionSign1_1 = strpos($xmlContentTextTmp, 'draw:name="Sign1"');
          $positionSign1_2 = strpos(substr($xmlContentTextTmp, $positionSign1_1), '</draw:frame') + strlen('</draw:frame>') + $positionSign1_1;
          //si on veut inserer dans une nouvelle div
          //$position2 = strpos($xmlContentTextTmp, '</office:text>');
          //$xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer2, $position2, 0);
          $xmlContentTextTmp = substr_replace($xmlContentTextTmp, $texte_a_inserer2, $positionSign1_2, 0);
          
          $this->logger->debug('[SES - 2.2.3 - COPY] '.$PathSign2.' | TO | '.$PathTmpFolder.'/Pictures/100002010000015F000000B717C62D4FA09D36B2.png');
          
          if (!copy($PathSign2, $PathTmpFolder.'/Pictures/100002010000015F000000B717C62D4FA09D36B2.png'))
            $this->logger->debug('[SES - 2.2.3 - COPY] La copie'.$PathSign2.' du fichier a échoué...\n');
        }
        elseif ($positionSign1 == true && $positionSign2 == true && $DoubleSignature == 0) {
          // suppression signature 2
          $this->logger->debug('[SES - 2.2.1 - XML après DEBUG 1] '.$xmlContentTextTmp);
          
          // positionSign2_1=28447 | positionSign2_2=28823 | positionSign2_3=28339
          
          $positionSign2_1 = strpos($xmlContentTextTmp, 'draw:name="Sign2"');
          $this->logger->debug('[SES - DEBUG Signatures] pos1='.$positionSign2_1);
          $positionSign2_2 = strpos(substr($xmlContentTextTmp, $positionSign2_1), '</draw:frame') + strlen('</draw:frame>') + $positionSign2_1;
          $this->logger->debug('[SES - DEBUG Signatures] pos2='.$positionSign2_2);
          $positionSign2_3 = strripos(substr($xmlContentTextTmp, 0, $positionSign2_1), '<draw:frame draw:style-name="');
          $this->logger->debug('[SES - DEBUG Signatures] pos3='.$positionSign2_3);
      
          $xmlContentTextTmp = substr($xmlContentTextTmp, 0, $positionSign2_3).substr($xmlContentTextTmp, $positionSign2_2);
          
          $this->logger->debug('[SES - updateparamsmodele - suppression signature 2] positionSign2_1='.$positionSign2_1.' | positionSign2_2='.$positionSign2_2.' | positionSign2_3='.$positionSign2_3);
        }
        else {
          $this->logger->crit('[SES - updateparamsmodele - ERREUR - CAS ANORMAL] '.$PathProFile);
          $this->logger->crit('[SES - updateparamsmodele - ERREUR - CAS ANORMAL] positionSign1='.$positionSign1.' | positionSign2='.$positionSign2.' | DoubleSignature='.$DoubleSignature);
        }
        
        $this->logger->debug('[SES - 2.2.1 - XML après] '.$xmlContentTextTmp);
        $xmlContent2 = simplexml_load_string($xmlContentTextTmp);
        $newFileContent = $PathTmpFolder.'/content.xml';
        $xmlContent2->asXML($newFileContent);
        
        $positionManifest = strpos($xmlManifestTextTmp, '</manifest:manifest>');
        $xmlManifestTextTmp = substr_replace($xmlManifestTextTmp, $texte_a_inserer3, $positionManifest, 0);
        $this->logger->debug('[SES - 2.2.2 - Manifest XML après Ajout des Signatures] '.$xmlManifestTextTmp);
        $xmlManifest2 = simplexml_load_string($xmlManifestTextTmp);
        $newFileManifest = $PathTmpFolder.'/META-INF/manifest.xml';
        $xmlManifest2->asXML($newFileManifest);
        
        // 2.3 ZIP .odt
        // Get real path for our folder
        $rootPath = realpath($PathTmpFolder);
        
        // Initialize archive object
        $zip = new ZipArchive();
        $zip->open($PathTmpFile, ZipArchive::CREATE | ZipArchive::OVERWRITE);
        
        // Create recursive directory iterator
        // @var SplFileInfo[] $files 
        $files = new RecursiveIteratorIterator(
          new RecursiveDirectoryIterator($rootPath),
          RecursiveIteratorIterator::LEAVES_ONLY
        );
        
        foreach ($files as $name => $file)
        {
          // Skip directories (they would be added automatically)
          if (!$file->isDir())
          {
          // Get real and relative path for current file
          $filePath = $file->getRealPath();
          $relativePath = substr($filePath, strlen($rootPath) + 1);
          
          // Add current file to archive
          $zip->addFile($filePath, $relativePath);
          }
        }
        
        // Zip archive will be created only after closing object
        $zip->close();
        
        $this->deleteDir($PathTmpFolder);
        
        copy($PathTmpFile, $PathProFile);
        $this->logger->debug('[SES  - updateparamsmodele - 3 - COPY] '.$PathTmpFile.' | TO | '.$PathProFile);
        
        unlink($PathTmpFile);
        
      }
      else
        $this->logger->debug('[SES  - updateparamsmodele - fichier en cours de modification] '.$PathCollaboraFile);
    }

    $xmlfin = base64_encode(urlencode('TRANS:Accueil/act_DcMoCourrierEmis_List'));
    $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
  }

    public function updatevarianteAction()
    {
        $session=Zend_Registry::get('session');
        $db = Zend_Db_Table_Abstract::getDefaultAdapter();

        $this->logger->debug('[SES - updatevariante - 0 - START CONTROLLEUR]');

        // Initialisation : Mise en place du modèle référence + ODTs public
        $PathDir = "/home/taq-portail/fichier_client/modeles/".$session->ClientId;
        $PathProFile = $PathDir."/".$session->ODTName;
        if (!file_exists($PathProFile) && $session->ODTName == $session->ClientId.'_cor_ct_modele_master.odt') {
            if (!file_exists($PathDir)) {
                $this->logger->debug("[SES - 0.1 - Création du dossier modèle client]");
                mkdir($PathDir, 0775);
            }
            $this->logger->debug("[SES - 0.2 - Création de l'ODT Master]");
            // 24/11/2023 APOSES Récupération du type de modèle de réference sélectionné
            $sql = "SELECT publ.NomFichier AS Name
                      FROM cor_ct_modele priv
                      LEFT JOIN cor_ct_variante publ
                        ON publ.fkClient = 0
                        AND publ.Id = priv.CopyId
                      WHERE priv.fkClient = :fkClient
                      AND priv.xNature = 'Master'
                      ";
            $data = [
                'fkClient' => intval($session->ClientId)
            ];
            $res = $db->query($sql, $data)->fetch();
            $name = $res['Name'];
            $PathProFileTemplate = "/home/taq-portail/fichier_client/modeles/0/".$name.".odt";
            //$PathProFileTemplate = "/home/taq-portail/fichier_client/modeles/0/0_cor_ct_modele_master.odt";
            copy($PathProFileTemplate, $PathProFile);

            $sql = 'CALL PS_DcMoCourrierEmis_CopyPublic_Val(@xml, @out_liste_resultat, 89, '.$session->ClientId.')';
            $db->query($sql);
            //$res = $db->fetchRow('SELECT @out_liste_resultat');
            //$this->migrationModele($res['@out_liste_resultat'], 1);
        }


        //-- Get Info Variante
        $this->logger->debug('[XXX - 1 - SQL START] ');
        if($session->ODTName == $session->ClientId.'_cor_ct_modele_master.odt') {
            $sql = "SELECT IFNULL(m.Intitule,'') AS mIntitule,'' as vIntitule, DATE_FORMAT(IFNULL(m.DMAJ,now()),'%d-%m-%y %hh%m') as dmaj FROM cor_ct_modele m WHERE m.fkClient = :fkClient AND m.Id = :Id";
        }
        else {
            $sql = "SELECT IFNULL(CONCAT('Modèle ',m.Intitule),'') AS mIntitule, IFNULL(CONCAT(' (',v.Intitule,')'),'') as vIntitule, DATE_FORMAT(IFNULL(v.DMAJ,now()),'%d-%m-%y %hh%m') as dmaj FROM cor_ct_modele m LEFT JOIN cor_ct_variante v ON m.fkClient=v.fkClient AND m.Name=v.xModele WHERE v.fkClient = :fkClient AND v.Id = :Id";
            //$sql = "SELECT Intitule, Dmaj FROM cor_ct_variante v WHERE WHERE v.fkClient = :fkClient AND v.Id = :Id";
        }

        $data = [
            'fkClient' => intval($session->ClientId),
            'Id' => intval($session->id2update)
        ];

        $res = $db->query($sql,$data)->fetch();

        $mIntitule = $res['mIntitule'];
        $vIntitule = $res['vIntitule'];
        $dmaj = $res['Dmaj'];

        $this->collaboraWindowTitle = $mIntitule.$vIntitule.'" - '.$dmaj;

        //$this->logger->crit('[Collabora - updatevarianteAction - ODTName] '.$session->ODTName);
        $UrlWOPI = get_collabora_url($session->ODTName, 1);
        //$this->logger->crit('[Collabora - updatevarianteAction - UrlWOPI] '.$UrlWOPI);

        //-- Redirection en fonction de UrlWOPI
        $this->checkOpenedFileAndRedirect($UrlWOPI,1);
    }

    public function reinitialisermodelerefAction()
    {
        $session=Zend_Registry::get('session');
        $db = Zend_Db_Table_Abstract::getDefaultAdapter();

        $this->logger->debug('[SSA - reinitialisermodelerefAction - 0 - START CONTROLLEUR]');

        // Initialisation : Mise en place du modèle référence
        $PathDir = "/home/taq-portail/fichier_client/modeles/".$session->ClientId;
        $PathProFile = $PathDir."/".$session->ClientId.'_cor_ct_modele_master.odt';
        
        // Initialisation : ODTs public
        if (!file_exists($PathProFile)) {
            if (!file_exists($PathDir)) {
                $this->logger->debug("[SES - 0.1 - Création du dossier modèle client]");
                mkdir($PathDir, 0775);
            }
            $this->logger->debug("[SES - 0.2 - Initialisation : ODTs public]");

            $sql = 'CALL PS_DcMoCourrierEmis_CopyPublic_Val(@xml, @out_liste_resultat, 89, '.$session->ClientId.')';
            $db->query($sql);
            $res = $db->fetchRow('SELECT @out_liste_resultat');
            $this->initialisationModelePublic($res['@out_liste_resultat']);
        }

        // On peut le réinitialiser sans tester sur l'existance du fichier
        $this->logger->debug("[SES - 0.3 - Création de l'ODT Master]");
        // 24/11/2023 APOSES Récupération du type de modèle de réference sélectionné
        $sql = "SELECT publ.NomFichier AS Name
                  FROM cor_ct_modele priv
                  LEFT JOIN cor_ct_variante publ
                    ON publ.fkClient = 0
                    AND publ.Id = priv.CopyId
                  WHERE priv.fkClient = :fkClient
                  AND priv.xNature = 'Master'
                  ";
        $data = [
            'fkClient' => intval($session->ClientId)
        ];
        $res = $db->query($sql, $data)->fetch();
        $name = $res['Name'];
        $PathProFileTemplate = "/home/taq-portail/fichier_client/modeles/0/".$name.".odt";
        copy($PathProFileTemplate, $PathProFile);

        //$this->logger->crit('[Collabora - reinitialisermodelerefAction - Modèle de référence] ');

        // Redirection vers la page de modification du modèle de référence
        $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_DcMoCourrierEmis_List/act_DcMoCourrierEmis_MasterCompleteRead'));
        $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
    }
  
  public function initialisationModelePublic($ListeVariantesId='0')
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
    $this->logger->debug('[SES - initialisationModelePublic - 0 - START CONTROLLEUR]');
    if ($session->UserId == 1780 || $session->UserId == 5307)
      $this->logger->crit('[APOSES - initialisationModelePublic - 0 - START CONTROLLEUR]');
    
    $sql = 'SELECT v.Id AS IdVariantePri
          , v.fkClient AS VariantefkClient
          , v2.Id AS IdVariantePub
        FROM cor_ct_modele m
        JOIN cor_ct_variante v ON v.fkClient=m.fkClient AND v.xModele=m.Name AND v.xStatut="Permanent" AND v.topSuppr=0        
        JOIN cor_ct_variante v2 ON v2.fkClient=0 AND v2.xStatut="Permanent" AND v2.Id=v.OldId
        WHERE m.Id IN ('.$ListeVariantesId.') AND m.topCollabora=0';
    
        $this->logger->debug('[SES - 1 - SQL] '.$sql);
        if ($session->UserId == 1780 || $session->UserId == 5307)
          $this->logger->crit('[APOSES - 1 - SQL] '.$sql);
    
        $variantes = $db->query($sql)->fetchAll();
    
    foreach ($variantes as $variante) {
      $fkVariante = $variante['IdVariantePri'];
      $VariantefkClient = $variante['VariantefkClient'];
      $NomFichierVariantePub = $variante['IdVariantePub'];
      
      $this->logger->debug('[SES - 1 - SQL] fkVariante = '.$fkVariante);
      if ($session->UserId == 1780 || $session->UserId == 5307)
        $this->logger->crit('[APOSES - 1 - SQL] fkVariante = '.$fkVariante);
      
      $PathProFileVariantePubCli = '/home/taq-portail/fichier_client/modeles/'.$VariantefkClient.'/'.$VariantefkClient.'_cor_ct_variante_'.$fkVariante.'.odt';
      $PathProFileVariantePub0 = '/home/taq-portail/fichier_client/modeles/0/0_cor_ct_variante_'.$NomFichierVariantePub.'.odt';
      
      //2.0 Copy
      $this->logger->debug('[SES - 2.0 - COPY] '.$PathProFileVariantePub0.' | TO | '.$PathProFileVariantePubCli);
      copy($PathProFileVariantePub0, $PathProFileVariantePubCli);
    }
    
    $data = [
      "topCollabora" => 1,
      "topUpToDate" => 0
    ];
    $where = [
      'Id IN ('.$ListeVariantesId.')'
    ];
    $db->update('egd.cor_ct_modele', $data, $where);
    
  }
  
  public function updatecourrierAction()
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $this->logger->debug('[SES - updatecourrier - 0 - START CONTROLLEUR]');
    
    $this->logger->debug('[SES - 1 - SQL] '.$session->ODTName);
    
    $docId = explode('_',$session->ODTName)[1];
    
    //-- Get Info document
    $sql = "SELECT IFNULL(d.ChronoClientType,'') AS ChronoClientType,IFNULL(d.Intitule,'') AS Intitule, DATE_FORMAT(IFNULL(d.DMAJ,now()),'%d-%m-%y %hh%m') as Dmaj FROM tr_document d WHERE d.fkClient = :fkClient AND d.fkDossier = :fkDossier AND d.Id = :Id";
        $data = [
            'fkClient' => intval($session->ClientId),
            'fkDossier' => intval($session->DossierId),
            'Id' => intval($docId)
        ];
    
        $res = $db->query($sql, $data)->fetch();
    
    $chrono = $res['ChronoClientType'];
    $intitule = $res['Intitule'];
    $dmaj = $res['Dmaj'];
    
    $this->collaboraWindowTitle = 'Courrier N°'.$chrono.' - '.$intitule.' - '.$dmaj;
    
    //$this->logger->crit('[Collabora - updatecourrierAction - ODTName] '.$session->ODTName);
    $UrlWOPI = get_collabora_url($session->ODTName, 0);
    //$this->logger->crit('[Collabora - updatecourrierAction - UrlWOPI] '.$UrlWOPI);
    
    //-- Redirection en fonction de UrlWOPI
    
    $this->checkOpenedFileAndRedirect($UrlWOPI,0);
  }
  
  public function createpublipostageAction()
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
        $this->logger->debug('[SES - createPublipostage - 0 - START CONTROLLEUR]');
        
    // 1. Récupération des informations liées à la variante
    $sql = 'SELECT v.Id, v.CopyId, v2.fkClient AS VarianteSourcefkClient, v.fkClient AS VarianteCiblefkClient
        FROM cor_ct_variante v
        JOIN cor_ct_modele m ON m.fkClient=v.fkClient AND m.Name=v.xModele AND m.topCollabora=1
        LEFT JOIN cor_ct_variante v2 ON v2.Id=v.CopyId
        WHERE v.Id = '.$session->id2update.' AND v.xStatut="Temporaire"';
    
        $this->logger->debug('[SES - 1 - SQL] query => '.$sql);
    
        $variantes = $db->query($sql)->fetchAll();
    
    foreach ($variantes as $variante) {
      $fkVarianteSource = $variante['CopyId'];
      $fkVarianteCible = $variante['Id'];
      $VarianteSourcefkClient = $variante['VarianteSourcefkClient'];
      $VarianteCiblefkClient = $variante['VarianteCiblefkClient'];
      $PathTmpFolderVarianteSource = '/home/taq-portail/fichier_client/modeles/'.$VarianteSourcefkClient.'/'.$VarianteSourcefkClient.'_cor_ct_variante_'.$fkVarianteSource.'.odt';
      $PathTmpFolderVarianteCible = '/home/taq-portail/fichier_client/modeles/'.$VarianteCiblefkClient.'/'.$VarianteCiblefkClient.'_cor_ct_variante_'.$fkVarianteCible.'.odt';
      $this->logger->debug('[SES - 1 - SQL] VarianteSource = '.$PathTmpFolderVarianteSource.' | VarianteCible = '.$PathTmpFolderVarianteCible);
      copy($PathTmpFolderVarianteSource, $PathTmpFolderVarianteCible);
    }
    
    $xmlfin = base64_encode(urlencode('DOWN:/../act_DcCourrierEmis_PubliCompleteRead'));
    $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
    
  }
  
  public function fusionpublipostageAction()
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
        $this->logger->debug('[SES - fusionPublipostage - 0 - START CONTROLLEUR]');
    
    $this->logger->debug('[SES - liste docs publipostage] '.$session->ctx_IdAffecte);
    $arrayDocsId = explode(',', $session->ctx_IdAffecte); 
    foreach($arrayDocsId as $docId) {
      $this->logger->debug('[SES - doc] '.$docId);
      $this->createcourrierAction($docId, 1);
    }
    
    // Récupération des informations liées à la variante temporaire
    $sql = "SELECT d.Courrier_fkVariante, v.fkClient AS VariantefkClient
        FROM tr_document d
        JOIN cor_ct_variante v ON v.Id=d.Courrier_fkVariante
        WHERE d.fkClient = :fkClient AND d.fkDossier = :fkDossier AND d.Id = :Id";
    $data = [
        'fkClient' => intval($session->ClientId),
        'fkDossier' => intval($session->DossierId),
        'Id' => $docId
    ];		
    $res = $db->query($sql, $data)->fetch();
    $fkVariante = $res['Courrier_fkVariante'];
    $VariantefkClient = $res['VariantefkClient'];
    unlink('/home/taq-portail/fichier_client/modeles/'.$VariantefkClient.'/'.$VariantefkClient.'_cor_ct_variante_'.$fkVariante.'.odt');

    $xmlfin = base64_encode(urlencode('DOWN:/../act_DcCourrierEmis_PubliDLCollabora'));
    $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
    
  }
  
    public function cleanodtAction($xml='')
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
        $this->logger->debug('[SES - cleanodt - 0 - START CONTROLLEUR]');
    
    $sql = 'SELECT v.Id
        FROM cor_ct_modele m
        JOIN cor_ct_variante v ON v.fkClient=m.fkClient AND v.xModele=m.Name AND v.xStatut="Permanent" AND v.topSuppr=0
        WHERE m.Id IN ('.$session->ctxActDcMoCourrierEmisActionCollaboraSelection.') AND m.topCollabora=1';
    
        $this->logger->debug('[SES - 1 - SQL] '.$sql);
    
        /*$variantes = $db->query($sql)->fetchAll();
    
    foreach ($variantes as $variante) {
      $this->logger->debug('[SES - 1 - SQL] fkVariante = '.$variante['Id']);
      $fkVariante = $variante['Id'];
      
      $PathProModele = '/home/taq-portail/fichier_client/modeles/'.$session->ClientId.'/'.$session->ClientId.'_cor_ct_variante_'.$fkVariante.'.odt';
      $PathTmpFolderModele = '/home/exploitation/collabora/tmpfolder/'.$session->ClientId.'_cor_ct_variante_'.$fkVariante;
      $PathTmpFile = '/home/exploitation/collabora/tmpfolder/'.$session->ClientId.'_cor_ct_variante_'.$fkVariante.'.odt';
      
      // 1. UNZIP .odt
      $unzipModele = new ZipArchive;
      $resModele = $unzipModele->open($PathProModele);
      if ($resModele === TRUE) {
        $unzipModele->extractTo($PathTmpFolderModele.'/');
        $unzipModele->close();
      } else {
        $this->logger->debug('[SES - 1.2] erreur unzip '.$PathTmpFolderModele);
      }
      
      //2.0 Clean
      $contentPathModele = $PathTmpFolderModele.'/content.xml';
      $contentXmlModele = simplexml_load_file($contentPathModele);
      $contentXmlModeleText = $contentXmlModele->asXML();
      
      //2.1.3 Sauvegarde du content
      $xml = simplexml_load_string($contentXmlModeleText);
      $xml->asXML($contentPathModele);
      
      // 3.0 ZIP .odt
      // Get real path for our folder
      $rootPath = realpath($PathTmpFolderModele);
      
      // Initialize archive object
      $zip = new ZipArchive();
      $zip->open($PathTmpFile, ZipArchive::CREATE | ZipArchive::OVERWRITE);
      
      // Create recursive directory iterator
      // @var SplFileInfo[] $files
      $files = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($rootPath),
        RecursiveIteratorIterator::LEAVES_ONLY
      );
      
      foreach ($files as $name => $file)
      {
        // Skip directories (they would be added automatically)
        if (!$file->isDir())
        {
          // Get real and relative path for current file
          $filePath = $file->getRealPath();
          $relativePath = substr($filePath, strlen($rootPath) + 1);
          
          // Add current file to archive
          $zip->addFile($filePath, $relativePath);
        }
      }
      
      // Zip archive will be created only after closing object
      $zip->close();
      
      $this->deleteDir($PathTmpFolderModele);
      
      copy($PathTmpFile, $PathProModele);
      unlink($PathTmpFile);
      $this->logger->debug('[SES - 4.0 - COPY] '.$PathTmpFile.' | TO | '.$PathProModele);
      
    }*/
    
    
    
    $xml = "012{zt<>aq}{tmaq}345{/txaq}6789{p/taq}";
    $xmlGauche = '';
    $xmlDroite = $xml;
    $regExp1 = "/\{[^\}]*\/[^\}]*t[^\}]*a[^\}]*q[^\}]*\}/"; // {/taq}
    $regExp2 = "/\{[^\}\/]*t[^\}\/]*a[^\}\/]*q[^\}\/]*\}/"; // {taq}
    $regExp2Pat = '~(\{[^\}\/]*t[^\}\/]*a[^\}\/]*q[^\}\/]*\})(?!.*(\{[^\}\/]*t[^\}\/]*a[^\}\/]*q[^\}\/]*\}))~'; // Use negative look after (?!...) POUR trouver la dernière occurence de {taq}
    
    $xmlDroite = preg_replace($regExp1, '{/taq}', $xmlDroite, 1);
    $xmlDroite = preg_replace($regExp2, '{taq}', $xmlDroite, 1);
    $positionDebPrec = strpos($xmlDroite, '{taq}');;
    $positionFinPrec = 0;
    $positionFin = strpos($xmlDroite, '{/taq}');
    while ($positionFin !== false) {
      $xmlGauche = $xmlGauche.substr($xmlDroite, 0, $positionFin + 6);
      $xmlDroite = substr($xmlDroite, $positionFin + 6);
      $xmlGauche = preg_replace($regExp2Pat, '{taq}', $xmlGauche, 1);
      $xmlDroite = preg_replace($regExp1, '{/taq}', $xmlDroite, 1);
      $positionDeb = strripos($xmlGauche, '{taq}');

      $this->logger->debug('[SES - cleanODT] '.$positionDebPrec.'|'.$positionFinPrec.'|'.$positionDeb.'|'.$positionFin);
      
      if($positionDeb < $positionFinPrec) // "{taq}00{/taq}11{/taq}" => "{taq}11{/taq}"
        $xmlGauche = substr($xmlGauche, 0, $positionDeb+5).substr($xmlGauche, $positionFinPrec+6);

      if($positionDebPrec > $positionFinPrec) // "{/taq}{taq}00{taq}11{/taq}" => "{/taq}{taq}11{/taq}"
        $xmlGauche = substr($xmlGauche, 0, $positionDebPrec+5).substr($xmlGauche, $positionDeb+5);
        
      $positionFinPrec = strlen($xmlGauche) - 6;
      $positionDebPrec = $positionDeb;
      $positionFin = strpos($xmlDroite, '{/taq}');
    }
    $xmlGauche = $xmlGauche.$xmlDroite;
      
    preg_match_all('/\{taq\}[^\}]*\{\/taq\}/',$xmlGauche,$res);
    foreach ($res as $key => $value) {
      if (is_array($value)) {
        foreach ($value as $ikey => $ivalue) {
          //echo $ikey . ' => ' . $ivalue . '<br />';
          $pos = strpos($ivalue, '<');
          if ($pos !== false)
          $xmlGauche = str_replace($ivalue,strip_tags($ivalue),$xmlGauche);
        }
      }
    }
    
    $this->logger->debug('[SES - cleanODT - FIN clean {taq}...{/taq}] '.$xmlGauche);
    
    // active la gestion d'erreur personnalisée
    libxml_use_internal_errors(true);

    $xmlstr = "<movie><titles>PHP: Behind the Parser</title></movie></movies>";
    
    // Chargement du document
    $doc = new DOMDocument;	
    $doc->preserveWhiteSpace = false;
    $doc->formatOutput = true;
    $doc->load('/home/sessaki/egd/content2.xml');
    // $doc = simplexml_load_string($xmlstr);
    // $xml = explode("\n", $xmlstr);
    // $this->logger->debug(print_r($xml));

    //if ($doc === false) {
    
      $this->logger->debug("[SES ok 1]");
      $errors = libxml_get_errors();

      foreach ($errors as $error) {
        //$this->logger->debug($this->display_xml_error($error, $xml));
        $this->logger->debug("Error $error->code on line $error->line, column $error->column, level $error->level\n  $error->message");
      }
      
      $this->logger->debug("[SES ok 2]");
      libxml_clear_errors();
      libxml_use_internal_errors(false);
    
    
    $this->logger->debug("[SES ok 3] ".$doc->saveXML());
        
    // ---------------------------------------------------------------------------------------------------------------------------------------
    
    $this->logger->debug('[SES---------------------------------------------------------------------------------------------------------------------------------------');
    
    $xmlparser = xml_parser_create();

    // Open the file and read data
    //$filename = "/home/sessaki/egd/sesfile.xml";
    $filename = "/home/sessaki/egd/content.xml";
    $fp = fopen($filename, 'r');
    $xmldata = fread($fp, filesize($filename));
    // parse the data chunk
    if (!xml_parse($xmlparser,$xmldata,feof($fp))) {
      $this->logger->debug("ERROR: "
      . xml_error_string(xml_get_error_code($xmlparser))
      . " \nLine: "
      . xml_get_current_line_number($xmlparser)
      . " \nColumn: "
      . xml_get_current_column_number($xmlparser)
      . " \nByte Index: "
      . xml_get_current_byte_index($xmlparser)
      . " \n");
    }
    xml_parser_free($xmlparser);
    
    $this->logger->debug('[SES---------------------------------------------------------------------------------------------------------------------------------------');
    
    // ---------------------------------------------------------------------------------------------------------------------------------------
    
    $this->logger->debug('[SES - cleanODT - FIN clean {taq}...{/taq}] '.$xmlGauche);
    
    
    //return $xmlGauche;
    $xmlfin = base64_encode(urlencode('TRANS:/act_DcMoCourrierEmis_List/act_DcMoCourrierEmis_CompleteRead'));
    $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
    
    
  }

  public function apaseZoneDest()
  {
    $session=Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    
    $this->logger->debug('[SES - apaseZoneDest - 0 - START CONTROLLEUR]');
    
    // TODO TEMP
    //$session->ctxActDcMoCourrierEmisActionCollaboraSelection = '18421';
    
    $sql = 'SELECT v.Id
        FROM cor_ct_modele m
        JOIN cor_ct_variante v ON v.fkClient=m.fkClient AND v.xModele=m.Name AND v.xStatut="Permanent" AND v.topSuppr=0
        WHERE m.Id IN ('.$session->ctxActDcMoCourrierEmisActionCollaboraSelection.') AND m.topCollabora=1';
    
        $this->logger->debug('[SES - 1 - SQL] '.$sql);
    
        $variantes = $db->query($sql)->fetchAll();
    
    foreach ($variantes as $variante) {
      $this->logger->debug('[SES - 1 - SQL] fkVariante = '.$variante['Id']);
      $fkVariante = $variante['Id'];
      
      $PathProModele = '/home/taq-portail/fichier_client/modeles/'.$session->ClientId.'/'.$session->ClientId.'_cor_ct_variante_'.$fkVariante.'.odt';			
      $PathTmpFolderModele = '/home/exploitation/collabora/tmpfolder/'.$session->ClientId.'_cor_ct_variante_'.$fkVariante;
      $PathTmpFile = '/home/exploitation/collabora/tmpfolder/'.$session->ClientId.'_cor_ct_variante_'.$fkVariante.'.odt';
      
      // 1. UNZIP .odt
      $unzipModele = new ZipArchive;
      $resModele = $unzipModele->open($PathProModele);
      if ($resModele === TRUE) {
        $unzipModele->extractTo($PathTmpFolderModele.'/');
        $unzipModele->close();
      } else {
        $this->logger->crit('[SES - apaseZone - erreur unzip] res='.$resModele.' | '.$PathTmpFolderModele);
      }
      
      //2.0 Ajout Zone Destinataire
      $contentPathModele = $PathTmpFolderModele.'/content.xml';
      $contentXmlModele = simplexml_load_file($contentPathModele);
      $contentXmlModeleText = $contentXmlModele->asXML();
      
      $DestCheck = '';
      $DestAdresseCheck = '';
      $positionAdrProtege = strpos($contentXmlModeleText, '{taq}PROTEGE_ADRESSEDOMICILEMULTILIGNES{/taq}');
      if ($positionAdrProtege !== false){
        $DestCheck = '{taq}PROTEGE_CIVILITECOURT{/taq} {taq}PROTEGE_DENOMINATIONNP{/taq}';
        $DestAdresseCheck = '{taq}PROTEGE_ADRESSEDOMICILEMULTILIGNES{/taq}';
      }
      $positionDestPM = strpos($contentXmlModeleText, '{taq}DESTINATAIRE_PM_DENOMINATION{/taq}');
      if ($positionDestPM !== false){
        $DestCheck = '{taq}DESTINATAIRE_PM_DENOMINATION{/taq}';
        $DestAdresseCheck = '{taq}DESTINATAIRE_AD_ADRESSE{/taq}';
      }
      $positionDestPP = strpos($contentXmlModeleText, '{taq}DESTINATAIRE_PP_DENOMINATION{/taq}');
      if ($positionDestPP !== false) {
        $DestCheck = '{taq}DESTINATAIRE_PP_DENOMINATION{/taq}';
        $DestAdresseCheck = '{taq}DESTINATAIRE_AD_ADRESSE{/taq}';
      }

      if ($DestCheck != '') {
        
        $position0 = strpos($contentXmlModeleText, $DestCheck);
        if ($position0 !== false) {
          $position1 = strrpos($contentXmlModeleText, '<text:p', - strlen($contentXmlModeleText) + $position0);
          $position2 = strpos($contentXmlModeleText, '</text:p>', $position0) + strlen('</text:p>');
          $contentXmlModeleText = substr($contentXmlModeleText, 0, $position1).substr($contentXmlModeleText, $position2);
          $this->logger->debug('[SES - 2.1 - XML après Suppression Destinataire Nom] '.$contentXmlModeleText);
        }
        $position0 = strpos($contentXmlModeleText, '{taq}DESTINATAIRE_AD_ADRESSE{/taq}');
        if ($position0 !== false) {
          $position1 = strrpos($contentXmlModeleText, '<text:p', - strlen($contentXmlModeleText) + $position0);
          $position2 = strpos($contentXmlModeleText, '</text:p>', $position0) + strlen('</text:p>');
          $contentXmlModeleText = substr($contentXmlModeleText, 0, $position1).substr($contentXmlModeleText, $position2);
          $this->logger->debug('[SES - 2.2 - XML après Suppression Destinataire Adresse] '.$contentXmlModeleText);
        }
        
        $position = strpos($contentXmlModeleText, '<office:automatic-styles>') + strlen('<office:automatic-styles>');
        $texte_a_inserer = '<style:style style:name="TAQ_T1" style:parent-style-name="Standard" style:family="text">
                    <style:text-properties fo:color="000000" fo:font-size="10pt" style:font-size-asian="10pt" style:font-size-complex="10pt"/>
                  </style:style>
                  <style:style style:name="TAQ_P1" style:family="paragraph" style:parent-style-name="Standard">
                    <style:text-properties fo:font-style="normal" style:font-style-asian="normal" style:font-style-complex="normal"/>
                  </style:style>
                  <style:style style:name="TAQ_gr1" style:family="graphic" style:parent-style-name="Graphics">
                    <style:graphic-properties draw:stroke="none" svg:stroke-color="#ff0000" draw:fill="none" draw:fill-color="#ffffff" fo:min-height="3cm" style:run-through="foreground" style:wrap="run-through" style:number-wrapped-paragraphs="no-limit" style:vertical-pos="from-top" style:vertical-rel="page" style:horizontal-pos="from-left" style:horizontal-rel="page" draw:wrap-influence-on-position="once-concurrent" loext:allow-overlap="true" style:flow-with-text="false"/>
                    <style:paragraph-properties style:writing-mode="lr-tb"/>
                  </style:style>
                  <style:style style:name="TAQ_P3" style:family="paragraph" style:parent-style-name="Standard">
                    <loext:graphic-properties draw:fill="none" draw:fill-color="#ffffff"/>
                    <style:paragraph-properties style:writing-mode="lr-tb"/>
                  </style:style>';
        $contentXmlModeleText = substr_replace($contentXmlModeleText, $texte_a_inserer, $position, 0);
        
        $position = strpos($contentXmlModeleText, '</text:sequence-decls>') + strlen('</text:sequence-decls>');
        $texte_a_inserer = '
                  <text:p text:style-name="TAQ_P1"/>
                  <text:p text:style-name="TAQ_P1"/>
                  <text:p text:style-name="TAQ_P1"/>
                  <text:p text:style-name="TAQ_P1"/>
                  <text:p text:style-name="TAQ_P1"/>
                  <text:p text:style-name="TAQ_P1"/>
                  <text:p text:style-name="TAQ_P1"/>
                  <text:p text:style-name="TAQ_P1">
                    <draw:frame text:anchor-type="paragraph" draw:z-index="1" draw:name="Forme1_Destinataire" draw:style-name="TAQ_gr1" draw:text-style-name="TAQ_P3" svg:width="8.961cm" svg:height="3.001cm" svg:x="10.04cm" svg:y="4.66cm">
                      <draw:text-box>
                        <text:p>
                          <text:span text:style-name="TAQ_T1">'.$DestCheck.'</text:span>
                        </text:p>
                        <text:p>
                          <text:span text:style-name="TAQ_T1">'.$DestAdresseCheck.'</text:span>
                        </text:p>
                      </draw:text-box>
                    </draw:frame>
                  </text:p>';
        $contentXmlModeleText = substr_replace($contentXmlModeleText, $texte_a_inserer, $position, 0);
        
        $this->logger->debug('[SES - 2.3 - XML après Ajout Destinataire Nom et Adresse] '.$contentXmlModeleText);
      }
      
      //2.4.1 Suppression du Header si existant dans le content du modèle
      $position0 = strpos($contentXmlModeleText, 'style:master-page-name="First_20_Page"');
      if ($position0 !== false) {
        $position1 = strrpos($contentXmlModeleText, '<style:style', - strlen($contentXmlModeleText) + $position0);
        $position2 = strpos($contentXmlModeleText, '</style:style>', $position0) + strlen('</style:style>');
        $contentXmlModeleText = substr($contentXmlModeleText, 0, $position1).substr($contentXmlModeleText, $position2);
        $this->logger->debug('[SES - 2.4 - XML après Suppression du Header] '.$contentXmlModeleText);
      }
      $position1 = strpos($contentXmlModeleText, '<text:p text:style-name="P0"/>');
      $position2 = $position1 + strlen('<text:p text:style-name="P0"/>');
      if ($position1 !== false) {
        $contentXmlModeleText = substr($contentXmlModeleText, 0, $position1).substr($contentXmlModeleText, $position2);
        $this->logger->debug('[SES - 2.4 - XML après Suppression du Header] '.$contentXmlModeleText);
      }
      
      //2.4.2 Ajout du Header dans le content du modèle
      $position = strpos($contentXmlModeleText, '<office:automatic-styles>') + strlen('<office:automatic-styles>');
      $texte_a_inserer = '<style:style style:name="P0" style:family="paragraph" style:parent-style-name="Standard" style:master-page-name="First_20_Page">
                  <style:paragraph-properties style:page-number="auto"/>
                  <style:text-properties style:font-name="Verdana"/>
                </style:style>';
      $contentXmlModeleText = substr_replace($contentXmlModeleText, $texte_a_inserer, $position, 0);
      $this->logger->debug('[SES - 2.4 - XML après Ajout du Header] '.$contentXmlModeleText);
      
      $regExp = '/<office:text[^>]*>/';
      preg_match($regExp, $contentXmlModeleText, $res, PREG_OFFSET_CAPTURE);
      $position = $res[0][1] + strlen($res[0][0]);
      $texte_a_inserer = '<text:p text:style-name="P0"/>';
      $contentXmlModeleText = substr_replace($contentXmlModeleText, $texte_a_inserer, $position, 0);
      $this->logger->debug('[SES - 2.4 - XML après Ajout du Header] '.$contentXmlModeleText);
      
      
      //2.5 Sauvegarde du content
      $xml = simplexml_load_string($contentXmlModeleText);
      $xml->asXML($contentPathModele);
      
      // 3.0 ZIP .odt
      // Get real path for our folder
      $rootPath = realpath($PathTmpFolderModele);
      
      // Initialize archive object
      $zip = new ZipArchive();
      $zip->open($PathTmpFile, ZipArchive::CREATE | ZipArchive::OVERWRITE);
      
      // Create recursive directory iterator
      /** @var SplFileInfo[] $files */
      $files = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($rootPath),
        RecursiveIteratorIterator::LEAVES_ONLY
      );
      
      foreach ($files as $name => $file)
      {
        // Skip directories (they would be added automatically)
        if (!$file->isDir())
        {
          // Get real and relative path for current file
          $filePath = $file->getRealPath();
          $relativePath = substr($filePath, strlen($rootPath) + 1);
          
          // Add current file to archive
          $zip->addFile($filePath, $relativePath);
        }
      }
      
      // Zip archive will be created only after closing object
      $zip->close();
      
      $this->deleteDir($PathTmpFolderModele);
      
      // 4.0 COPY
      copy($PathTmpFile, $PathProModele);
      unlink($PathTmpFile);
      $this->logger->debug('[SES - 4.0 - COPY] '.$PathTmpFile.' | TO | '.$PathProModele);
      
    }
    
    $xmlfin = base64_encode(urlencode('TRANS:/MonBureau/act_DcMoCourrierEmis_List'));
    $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
  }

  private function display_xml_error($error, $xml)
  {
    $return  = "\n" . $xml[$error->line - 1] . "\n";
    $return .= str_repeat('-', $error->column) . "^\n";

    switch ($error->level) {
      case LIBXML_ERR_WARNING:
        $return .= "Warning $error->code: ";
        break;
       case LIBXML_ERR_ERROR:
        $return .= "Error $error->code: ";
        break;
      case LIBXML_ERR_FATAL:
        $return .= "Fatal Error $error->code: ";
        break;
    }

    $return .= trim($error->message) .
           "\n  Line: $error->line" .
           "\n  Column: $error->column";

    if ($error->file) {
      $return .= "\n  File: $error->file";
    }

    return "$return\n\n--------------------------------------------\n\n";
  }
  
  private function replaceLastMatch($str, $search, $replace)
  {
    $pattern = sprintf('~%s(?!.*%1$s)~', $search);
    return preg_replace($pattern, $replace, $str, 1);
  }
  
  private function parseXML($xml)
  {
    $parsedXML = simplexml_load_string($xml);
    $res = [];
    foreach($parsedXML->children() as $child) {
    $res[(string)$child->paramName] = (string)$child->paramValue;
    }
    return $res;
    }
  
  private function deleteDir($dirPath)
  {
    if (! is_dir($dirPath)) {
      throw new InvalidArgumentException('$dirPath must be a directory');
    }
    if (substr($dirPath, strlen($dirPath) - 1, 1) != '/') {
      $dirPath .= '/';
    }
    $files = glob($dirPath . '*', GLOB_MARK);
    foreach ($files as $file) {
      if (is_dir($file)) {
        self::deleteDir($file);
      } else {
        unlink($file);
      }
    }
    rmdir($dirPath);
  }
  
  public function checkOpenedFileAndRedirect($path,$topModele)
  {
    $redirectAction = 'TRANS:/MonBureau/act_DcMoCourrierEmis_List/act_DcMoCourrierEmis_CompleteRead';
    $redirecturlblockedPopup = "NONE:act_DcMoCorEmisVariante_UpdateTexteCollabora";
    
    
    if($topModele==0) {
      $redirectAction = 'TRANS:DossierMP/act_DcCourrierEmis_List';
      $redirecturlblockedPopup = "NONE:act_DcMoCorEmisCourrier_UpdateTexteCollabora";
    }

    switch ($path) {
      case -2 :
        //--Redirection vers liste des modèles
        $this->logger->debug('[XXX - $redirectAction] '.$redirectAction);
        $xmlfin = base64_encode(urlencode($redirectAction));
        $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array('xml' => $xmlfin));
        break;
       case -1 :
        $this->_helper->layout->setLayout('popup_v2');
        $this->_helper->viewRenderer('message');
        break;
      default :
        $cfg_collab_window_title = $this->collaboraConfig->collabora->collabora_window_title;
        $path .= "&title=".urlencode(str_replace("[REF]",$this->collaboraWindowTitle,$cfg_collab_window_title));
        
        $this->_helper->layout->setLayout('popup_v2');
        $this->_helper->viewRenderer('webview');
        $this->view->webviewUrl = $path;
        $this->view->redirectUrl = base64_encode(urlencode($redirecturlblockedPopup."?SESSION_blockedPopup=true"));
        
        break;
    }
  }
  
  public function styleTAQ()
  {
    $styleTAQ = 	'<!-- TAQ1 : Normal -->
              <style:style style:name="TAQ_T1" style:parent-style-name="Standard" style:family="text">
                <style:text-properties fo:color="000000" fo:font-size="10pt" style:font-size-asian="10pt" style:font-size-complex="10pt"/>
              </style:style>
            <!-- TAQ2 : Gras -->
              <style:style style:name="TAQ_T2" style:parent-style-name="Standard" style:family="text">
                <style:text-properties fo:font-weight="bold" style:font-weight-asian="bold" style:font-weight-complex="bold" fo:color="000000" fo:font-size="10pt" style:font-size-asian="10pt" style:font-size-complex="10pt"/>
              </style:style>
            <!-- TAQ3 : Italique -->
              <style:style style:name="TAQ_T3" style:parent-style-name="Standard" style:family="text">
                <style:text-properties fo:font-style="italic" style:font-style-asian="italic" style:font-style-complex="italic" fo:color="000000" fo:font-size="10pt" style:font-size-asian="10pt" style:font-size-complex="10pt"/>
              </style:style>
            <!-- TAQ4 : Souligné -->
              <style:style style:name="TAQ_T4" style:parent-style-name="Standard" style:family="text">
                <style:text-properties fo:color="000000" fo:font-size="10pt" style:font-size-asian="10pt" style:font-size-complex="10pt" style:text-underline-type="single" style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-mode="continuous"/>
              </style:style>
            <!-- TAQ5 : Grosse police -->
              <style:style style:name="TAQ_T5" style:parent-style-name="Standard" style:family="text">
                <style:text-properties fo:color="000000" fo:font-size="12pt" style:font-size-asian="12pt" style:font-size-complex="12pt"/>
              </style:style>
            <!-- TAQ6 : Moyenne police -->
              <style:style style:name="TAQ_T6" style:parent-style-name="Standard" style:family="text">
                <style:text-properties fo:color="000000" fo:font-size="10pt" style:font-size-asian="10pt" style:font-size-complex="10pt"/>
              </style:style>
            <!-- TAQ7 : Petite police -->
              <style:style style:name="TAQ_T7" style:parent-style-name="Standard" style:family="text">
                <style:text-properties fo:color="000000" fo:font-size="9pt" style:font-size-asian="9pt" style:font-size-complex="9pt"/>
              </style:style>
            <!-- TAQ8 : Puce -->
              <style:style style:name="TAQ_T8" style:parent-style-name="Standard" style:family="text">
                <style:text-properties fo:color="000000" fo:font-size="10pt" style:font-size-asian="10pt" style:font-size-complex="10pt"/>
              </style:style>
            <!-- TAQ9 : Numérotation -->
              <style:style style:name="TAQ_T9" style:parent-style-name="Standard" style:family="text">
                <style:text-properties fo:color="000000" fo:font-size="10pt" style:font-size-asian="10pt" style:font-size-complex="10pt"/>
              </style:style>
            <!-- TAQ0 : Header/PiedDePage -->
              <style:style style:name="TAQ_P0" style:family="paragraph" style:parent-style-name="Standard" style:master-page-name="First_20_Page">
              </style:style>
            <!-- Style paragraphe classique -->
              <style:style style:name="TAQ_P1" style:family="paragraph" style:parent-style-name="Standard">
                <style:text-properties fo:font-style="normal" officeooo:rsid="0022667f" officeooo:paragraph-rsid="0022667f" style:font-style-asian="normal" style:font-style-complex="normal"/>
              </style:style>
            <!-- Style paragraphe puce et numérotation -->
              <style:style style:name="TAQ_P2" style:family="paragraph" style:parent-style-name="Standard">
                <style:text-properties fo:font-style="normal" style:text-underline-style="none" fo:font-weight="normal" officeooo:rsid="00238ff4" officeooo:paragraph-rsid="00238ff4" style:font-style-asian="normal" style:font-weight-asian="normal" style:font-style-complex="normal" style:font-weight-complex="normal"/>
              </style:style>
              <style:style style:name="TAQ_P3" style:family="paragraph" style:parent-style-name="Standard">
                <loext:graphic-properties draw:fill="none" draw:fill-color="#ffffff"/>
                <style:paragraph-properties style:writing-mode="lr-tb"/>
              </style:style>
              <style:style style:name="TAQ_gr1" style:family="graphic" style:parent-style-name="Graphics">
                <style:graphic-properties draw:stroke="none" svg:stroke-color="#ff0000" draw:fill="none" draw:fill-color="#ffffff" fo:min-height="3cm" style:run-through="foreground" style:wrap="run-through" style:number-wrapped-paragraphs="no-limit" style:vertical-pos="from-top" style:vertical-rel="page" style:horizontal-pos="from-left" style:horizontal-rel="page" draw:wrap-influence-on-position="once-concurrent" loext:allow-overlap="true" style:flow-with-text="false"/>
                <style:paragraph-properties style:writing-mode="lr-tb"/>
              </style:style>
            <!-- Style paragraphe classique -->
              <text:list-style style:name="TAQ_L1">
                <text:list-level-style-bullet text:level="1" text:style-name="Bullet_20_Symbols" loext:num-list-format="%1%." text:bullet-char="•">
                <style:list-level-properties text:list-level-position-and-space-mode="label-alignment">
                  <style:list-level-label-alignment text:label-followed-by="listtab" text:list-tab-stop-position="1.27cm" fo:text-indent="-0.635cm" fo:margin-left="1.27cm"/>
                </style:list-level-properties>
                </text:list-level-style-bullet>
              </text:list-style>
            <!-- Style paragraphe classique -->
              <text:list-style style:name="TAQ_L2">
                <text:list-level-style-number text:level="1" text:style-name="Numbering_20_Symbols" loext:num-list-format="%1%." style:num-suffix="." style:num-format="1">
                <style:list-level-properties text:list-level-position-and-space-mode="label-alignment">
                  <style:list-level-label-alignment text:label-followed-by="listtab" text:list-tab-stop-position="1.27cm" fo:text-indent="-0.635cm" fo:margin-left="1.27cm"/>
                </style:list-level-properties>
                </text:list-level-style-number>
              </text:list-style>';
    
    return $styleTAQ;
  }
  
}
