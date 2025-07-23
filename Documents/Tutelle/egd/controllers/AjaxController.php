<?php

require_once 'Zend/Controller/Action.php';

class AjaxController extends Zend_Controller_Action {
    /*
     * fonction d'index
     *
     */

    public function indexAction() {
        //On retire le layout afin de renvoyer la réponse attendu sous le format voulu
        $this->_helper->layout->disableLayout();
        //Variables de registre
        $session = Zend_Registry::get('session');
        $logger = Zend_Registry::get('logger');
        //Paramètre POST de la requête Ajax pour les tableaux
        $tri = $this->_getParam('tri', 0);
        $pagination = $this->_getParam('pagination', 0);  // valeur entière (numéro de la page)
        $form = $this->_getParam('form', 0);    // nom du formulaire (exemple frm_Ob_Générique)
        $idform = $this->_getParam('idform', 0);  // id du tableau (exemple : liste_tableau)
        $tri = $this->_getParam('tri', 0);   // nom du champ de tri 
        $espaceColonne = $this->_getParam('espaceColonne', 0); // nombre d'espace entre les colonnes du tableau
        $droite = $this->_getParam('droite', 0);  // alignements à droite (exemple (1,2,3,6))
        $popup = $this->_getParam('popup', 0);   // popup
        $iconeSelection = $this->_getParam('iconeSelection', 0);
        $ordre = $this->_getParam('ordre', 0);
        $nolien = $this->_getParam('nolien', 0);
        $nblignes = $this->_getParam('selectnblignes', nbligne_par_page);

        $logger->debug('[AJAXCONTROLLER INDEX]: entry,  form = ' . $form);
        $logger->debug('[AJAXCONTROLLER INDEX]: idform = ' . $idform);
        //requete Ajax PAGINATIONS|TRIS des tableaux
        if (isset($session->ClientId) && isset($session->DossierId) && $pagination != NULL && $form != NULL && $tri != NULL) {
            //Chargement du formulaire correspondant au tableau paginé
            $xmlForm = new GenericXmlForm($form, 'localhost');
            //Chargement du defautvalue correspondant au tableau idform via une requête xpath
            $xpath = $xmlForm->xmlFormConfigSql->xpath("defaultValues/champsTexte/defautValue[@for='" . $idform . "' and @liste='liste']");
            $defautValue = $xpath[0];
            $logger->debug('[AJAXCONTROLLER INDEX]: defautValue = ' . "defaultValues/champsTexte/defautValue[@for='" . $idform . "' and @liste='liste']");
            $defautValueCheckTables = $defautValue->checktable;
            /* $defautValueLiensAjaxLien = $defautValue->liens->ajax->lien ;
              $liensAjax = array() ;
              if($defautValueLiensAjaxLien)
              foreach($defautValueLiensAjaxLien as $lien){
              $liensAjax[(string)$lien->getAttribute('type')] = (string) $lien->getAttribute('destination') ;
              } */
            $idliste = (string) $defautValue->liste;
            $logger->debug('[AJAXCONTROLLER INDEX]: idliste = ' . $idliste);
            $orderby = null;
            $neworderby = null;
            //chargement de la requéte sql correspondante
            $sql = str_replace(";", "", $defautValue->sql);
            //on scinde au niveau du dernier orderby trouvé
            $posFrom = strripos($sql, "from");
            $posOrderby = strripos($sql, "order by") ;
            if ($posOrderby > $posFrom) {
                $sql = explode("ORDER BY", $sql);
                if (($count = count($sql)) > 1) {
                    $orderby = end($sql); //on garde le order by d'origine dans une variable
                    unset($sql[$count - 1]);
                }
                $sql = implode("ORDER BY", $sql);
            }
            //si l'utilisateur a spécifié un nouveau tri ...
            if ($tri != 'null') {
                $neworderby = $tri;
                //on vérifie d'abord dans la potentielle balise de tri si un "champsql" est spécifie pour l'ordre voulu
                if ($orderby = $defautValue->xpath("//tri/champ[@libelle='" . $neworderby . "']/champsql[@ordre='" . $ordre . "']"))
                    $neworderby = (string) $orderby[0];
                else
                    $neworderby = '`' . $neworderby . '` ' . ($ordre === 'decroissant' ? 'DESC' : 'ASC');
            }
            //on éxécute la requéte sql en conséquence, en ajoutant le 'LIMIT' de pagination qui va bien

            $query = $sql . " " . ($neworderby != null ? 'ORDER BY ' . $neworderby . '' : ($orderby != null ? 'ORDER BY ' . $orderby : '' )) . " LIMIT " . (((((int) $pagination) - 1)) * $nblignes) . "," . $nblignes . " ;";
            $logger->debug('[AJAXCONTROLLER INDEX]: query = ' . $query);
            $res = $xmlForm->executeSqlQuery($query);
            //Assignation des variables de vue
            $this->view->defautValue = $defautValue;
            $this->view->popup = $popup;
            $this->view->iconeSelection = $iconeSelection;
            $this->view->droite = explode(',', $droite);
            $this->view->espaceColonne = $espaceColonne;
            $this->view->idliste = $idliste;
            $this->view->pagination = $pagination;
            $this->view->idform = $idform;
            $this->view->form = $form;
            $this->view->donnees = $res;
            $this->view->nolien = $nolien;
            $this->view->checktables = $defautValueCheckTables;
            $sessionNamePage = "numPage_" . $form . "_" . $idform;
            $valeur = array('page' => $pagination, 'tri' => $tri, 'ordre' => $ordre);
            $logger->debug('[AJAXCONTROLLER INDEX]: sessionNamePage = ' . $sessionNamePage . ' valeur = { page = ' . $pagination . ' tri = ' . $tri . ' ordre = ' . $ordre . ' }');
            ContextsManager::getInstance()->getCurrentContext()->setParam($sessionNamePage, $valeur);
        }
    }

    public function tableAction() {
        //On retire le layout afin de renvoyer la réponse attendu sous le format voulu
        $this->_helper->layout->disableLayout();
        //Variables de registre
        $session = Zend_Registry::get('session');
        $logger = Zend_Registry::get('logger');
        $form = $this->_getParam('form', 0);    // nom du formulaire (exemple frm_Ob_Générique)
        $idform = $this->_getParam('idform', 0);  // id du tableau (exemple : liste_tableau || ListeAutoComplete)
        $request = $this->_getParam('request', 0);

        $logger->debug('[AJAXCONTROLLER Tableaux]: entry,  form = ' . $form);
        $logger->debug('[AJAXCONTROLLER Tableaux]: idform = ' . $idform);
        if (isset($session->ClientId) && isset($session->DossierId) && $form != NULL) {
            //Chargement du formulaire correspondant au tableau paginé
            $xmlForm = new GenericXmlForm($form, 'localhost');
            //Chargement du defautvalue correspondant au tableau idform via une requête xpath
            $xpath = $xmlForm->xmlFormConfigSql->xpath("defaultValues/champsTexte/defautValue[@for='" . $idform . "' and @liste='liste']");
            $defautValue = $xpath[0];
            $logger->debug('[AJAXCONTROLLER Tableaux]: defautValue = ' . "defaultValues/champsTexte/defautValue[@for='" . $idform . "' and @liste='liste']");
            $idliste = (string) $defautValue->liste;
            $logger->debug('[AJAXCONTROLLER Tableaux]: idliste = ' . $idliste);
            //chargement de la requéte sql correspondante
            $sql = str_replace(";", "", $defautValue->sql);
            $logger->debug('[AJAXCONTROLLER Tableaux]: query = ' . $sql);
//echo '{"result":[{"name":"'.$idform.'"},{"name":"'.$form.'"}],"succeed":true}';
            $res = $xmlForm->executeSqlQuery($sql);

            
            $this->view->donnees = $res;
            $this->view->request = $request;
            $sessionNamePage = "numPage_" . $form . "_" . $idform;
            $logger->debug('[AJAXCONTROLLER Tableaux]: sessionNamePage = ' . $sessionNamePage);
            ContextsManager::getInstance()->getCurrentContext()->setParam($sessionNamePage, $listeValue);
        }
    }

    public function listeAction() {
        //On retire le layout afin de renvoyer la réponse attendu sous le format voulu
        $this->_helper->layout->disableLayout();
        //Variables de registre
        $session = Zend_Registry::get('session');
        $logger = Zend_Registry::get('logger');
        //Paramètre POST de la requête Ajax pour les tableaux
        $form = $this->_getParam('form', 0);    // nom du formulaire (exemple frm_Ob_Générique)
        $idform = $this->_getParam('idform', 0);  // id du tableau (exemple : liste_tableau || ListeAutoComplete)
        $listeValue = $this->_getParam('value', 0);
        $index = $this->_getParam('index', 0);
        $linked = 0;
        $linked = $this->_getParam('linked', 0);
        $keySearched = $this->_getParam('keySearched',0);
        
        $logger->debug('[AJAXCONTROLLER LISTE]: entry');
        $logger->debug('[AJAXCONTROLLER LISTE]: form = ' . $form . ' idform = ' . $idform .  ' clientId = ' . $session->ClientId . ' dossierId = ' . $session->DossierId);
        if (isset($session->ClientId) && isset($session->DossierId) && $form != NULL ) {
            //Chargement du formulaire correspondant au tableau paginé
            $xmlForm = new GenericXmlForm($form, 'localhost');
            //Chargement du defautvalue correspondant au tableau idform via une requête xpath
            $xpath = $xmlForm->xmlFormConfigSql->xpath("defaultValues/champsTexte/defautValue[@for='" . $idform . "' and @liste='liste']");
            //$ref = $xmlForm->getElement($idform);//->getAttribute('reference_col');
            //$ref = (string)$ref->getAttribute('reference_col');
            $defautValue = $xpath[0];
            $logger->debug('[AJAXCONTROLLER LISTE]: defautValue = ' . $defautValue);
            $defaultLoad = (string)$defautValue->defautLoad;
            $logger->debug('[AJAXCONTROLLER LISTE]: listeValue = ' . $listeValue . ' linked = ' . $linked);
            if ($linked) {
                    //$value = $this->_getParam('value', 0);
                    if (isset($listeValue) && $listeValue!=null) {
                        $defautValue->sql = preg_replace('/\'@reflist\'/i', $listeValue, $defautValue->sql);
                        $logger->debug('[AJAXCONTROLLER LISTE][DEBUG LPO]: '. $defautValue->sql);
                    }
                    else
                        return;
               }

            //chargement de la requéte sql correspondante
            $executeSql = true;
            if (strtolower($defaultLoad) == 'empty'){
                $executeSql = false;
                if ($listeValue) {
                    $executeSql = true;
                    $defautValue->sql = preg_replace('/@valueCol/i', $listeValue, $defautValue->defautQuery);
                }
                if ($keySearched){
                     //echo 'KEYSEARCHED = ' .$keySearched;
                    $executeSql = true;
                    $globalSearch = (string) $defautValue->searchAll;
                    if (($keySearched == '*' && strtolower($globalSearch) == 'true') || $keySearched != '*')
                        $defautValue->sql = preg_replace('/@keySearch/i', '%'.$keySearched.'%', $defautValue->sql);
                    else
                        $executeSql = false;
                }
                $this->view->searchMinChar = $defautValue->searchMinChar;
            }
            $sql = $defautValue->sql;
            //on éxécute la requéte sql en conséquence, en ajoutant le 'LIMIT' de pagination qui va bien
            $logger->debug('[AJAXCONTROLLER LISTE]: query = ' . $sql);
            if ($executeSql)
                $res = $xmlForm->executeSqlQuery($sql);
            $logger->debug('[AJAXCONTROLLER LISTE]: retour = ' , $res);
            //Assignation des variables de vue
            $this->view->defautValue = $defautValue;
            $this->view->idform = $idform;
            $this->view->form = $form;
            $this->view->donnees = $res;
            $this->view->index = $index;
            $this->view->linked = $linked;
            $this->view->listeValue = $listeValue;
            $sessionNamePage = "numPage_" . $form . "_" . $idform;
            $logger->debug('[AJAXCONTROLLER LISTE]: sessionNamePage = ' . $sessionNamePage);
            ContextsManager::getInstance()->getCurrentContext()->setParam($sessionNamePage, $listeValue);
        }
    }

    
    
}

?>
