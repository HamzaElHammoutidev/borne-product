<?PHP
class Zend_View_Helper_Menu extends Zend_View_Helper_Abstract
{
  public $view;
  /**
   * Public
   */
  public function setView(Zend_View_Interface $view)
  {
    $this->view = $view;
  }
  public function menu()
  {
    return $this;
  }
  public function render($type)
  {
    $logger = Zend_Registry::get("logger");
    $logger->debug('[MenuHelper].render = ' . print_r($type, true));
    $this->_baseUrl = str_replace("/index/index", "", $this->view->baseUrl());
    switch ($type) {
      case 'menu1':
        return $this->renderMainMenu();
      case 'menu2':
        return $this->renderDossierMenu();
      default:
        return;
    }
  }
  public function getFavorites()
  {
    $session = Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $logger = Zend_Registry::get("logger");
    $logger->debug('[MenuHelper].getFavorites');
    $query = "SELECT *
        FROM egd.nav_favitem
        WHERE
          fkClient IN (0, {$session->ClientId})
          AND fkUser IN (0, {$session->UserId})
          ORDER BY NG ASC";
    $logger->debug('[MenuHelper].getFavorites query' . print_r($query, true));
    $res = $db->fetchAll($query);
    return $res;
  }

  /**
   * private
   */
  private function getMessagerie()
  {
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $session = Zend_Registry::get('session');
    $logger = Zend_Registry::get("logger");
    $html = '';
    $link = [
      'action' => 'index',
      'controller' => 'index',
      'xml' => base64_encode(urlencode('TRANS:MonBureau?SESSION_ProcessName=&SESSION_DossierId=0&SESSION_PersonneProtegeeId=0/act_BpMsgRecu_List'))
    ];
    if ($session->ctxAgdmsg == 1) {
      $query = "SELECT COUNT(fkMsg) AS NbMsg
      FROM bp_msguser
      WHERE fkClient={$session->ClientId}
        AND fkUser={$session->UserId}
        AND xType='MsgRecu'
        AND topLu=0
        AND topSuppr=0;";
      $logger->debug('[MenuHelper].getMessagerie query = ' . print_r($query, true));
      $res = $db->fetchAll($query);
      $nbmsg = $res[0]['NbMsg'];
      if ($nbmsg > 1) {
        $txt = ' msgs';
      } else {
        $txt = ' msg';
      }
      $html = "<li>
        <a href='{$this->view->url($link)}' target='_blank' style='text-transform:lowercase;'>
          {$nbmsg} {$txt}
        </a>
      </li>";
    }
    return $html;
  }
  private function loadMenuBorders()
  {
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $session = Zend_Registry::get('session');
    $logger = Zend_Registry::get("logger");
    $query = "SELECT
      NG,
      ND
      FROM nav_mitem
      WHERE fkClient IN (0, {$session->ClientId})
        AND fkUser IN (0, {$session->UserId})
        AND xNavProfil='{$session->Profil}'
        AND Name='DossierMP' AND (ISNULL(Options) OR FIND_IN_SET(Options,'{$session->Options}') > 0)
      ORDER BY fkClient DESC, fkUser DESC LIMIT 1";

    // var_dump($this->EspaceNG);die;

    if (!$this->EspaceND || !$this->EspaceNG) {
      // $logger->debug('[MenuHelper].__Construct query = ' . print_r($query, true));
      $res = $db->fetchAll($query);
      $this->EspaceND = (isset($res[0]['ND']) ? $res[0]['ND'] : 0);
      $this->EspaceNG = (isset($res[0]['NG']) ? $res[0]['NG'] : 0);
    }
  }
  private function renderMainMenu()
  {
    $session = Zend_Registry::get('session');
    $logger = Zend_Registry::get("logger");
    $logger->debug('[MenuHelper].renderMainMenu');
    $separatorImg = $this->_baseUrl . '/img/separateur_entete_li1.gif';
    $html = '';
    if (!$session->menu1) {
      $this->loadMenuBorders();
      $session->menu1 = $this->getMenu('Menu1');
    }

    $menuTree = $this->createTreeWithTab($session->menu1, null);
    $menuHtml = $this->renderMenuBackBone($menuTree, $separatorImg, 'menu1');

    $messagerieHtml = $this->getMessagerie();

    $favorites = $this->getFavorites();
    $favoriteTree = $this->createTreeWithTab($favorites, null);
    if (!$session->DossierId)
      $favoriteTree = $this->cutBranch($favoriteTree, function ($node) {
        return $node['Name'] === 'FavDossier';
      });
    $favoritesHtml = $this->renderMenuBackBone($favoriteTree, $separatorImg, 'menu1');

    $html = "<div id='menuentete2'>
        <ul id='nav'>
          {$menuHtml}
          <li class='menuSeparator'><img src='{$separatorImg}' alt='separator'></li>
          {$messagerieHtml}
        </ul>
        <div id='navFav'>
          <ul>
            {$favoritesHtml}
          </ul>
        </div>
      </div>
      ";

    return $html;
  }
  private function renderDossierMenu()
  {
    $session = Zend_Registry::get('session');
    $logger = Zend_Registry::get("logger");
    $logger->debug('[MenuHelper].renderDossierMenu');
    $html = '';
    if (!$session->menu2) {
      $this->loadMenuBorders();
      $session->menu2 = $this->getMenu('Menu2');
    }

    $separatorImg = $this->_baseUrl . '/img/separateur_entete_li2.gif';
    $menuTree = $this->createTreeWithTab($session->menu2, null);
    $menuHtml = $this->renderMenuBackBone($menuTree, $separatorImg, 'menu2');
    $html = "<div id='menuVert'>
        <ul id='nav'>
          {$menuHtml}
        </ul>
      </div>";
    return $html;
  }
  private function getMenu($position)
  {
    $session = Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $logger = Zend_Registry::get("logger");
    $logger->debug('[MenuHelper].getMenu');
    $query = "SELECT
      NG,
      ND
      FROM nav_mitem
      WHERE fkClient IN (0, {$session->ClientId})
        AND fkUser IN (0, {$session->UserId})
        AND xNavProfil='{$session->Profil}'
        AND Position='{$position}' AND NG > {$this->EspaceNG} AND ND < {$this->EspaceND}
        AND (ISNULL(Options) OR FIND_IN_SET(Options,'{$session->Options}') > 0);";
    $logger->debug('[MenuHelper].getMenu query' . print_r($query, true));
    $res = $db->fetchAll($query);
    $ND = (isset($res[0]['ND']) ? $res[0]['ND'] : 0);
    $NG = (isset($res[0]['NG']) ? $res[0]['NG'] : 0);
    return $this->getNavItems($NG, $ND);
  }
  private function getNavItems($NG, $ND)
  {
    $session = Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();
    $logger = Zend_Registry::get("logger");
    $logger->debug('[MenuHelper].getNavItems');
    $query = "SELECT
      NG,
      ND,
      xType,
      xNavProfil,
      Libelle,
      InfoBulle,
      ClasseCSS,
      CmdParam,
      CmdAttributsComp
      FROM nav_mitem
      WHERE fkClient IN (0, {$session->ClientId})
        AND fkUser IN (0, {$session->UserId})
        AND xNavProfil='{$session->Profil}'
        AND NG > {$NG}
        AND ND < {$ND}
        AND (ISNULL(Options) OR FIND_IN_SET(Options,'{$session->Options}') > 0)
      ORDER BY NG";
    $logger->debug('[MenuHelper].getNavItems query' . print_r($query, true));
    return $db->fetchAll($query);
  }
  private function cutBranch($tree, $filter)
  {
    $newTree = [];
    foreach ($tree as $branch) {
      if (!$filter($branch['node'])) {
        $edge = [];
        $edge['node'] = $branch['node'];
        if (isset($branch['leaf']))
          $edge['leaf'] = $this->cutBranch($branch['leaf'], $filter);
        $newTree[] = $edge;
      }
    }
    return $newTree;
  }
  private function getUrl($cmdParam)
  {
    $correspondanceArray = array(
      '$espace_ecommerce$' => espace_ecommerce_lienUtile,
      '$deconnexion$' => deconnexion
    );
    return (isset($correspondanceArray[$cmdParam])) ? isset($correspondanceArray[$cmdParam]) : $cmdParam;
  }
  private function renderNode($node)
  {

    $link = '#';
    if ($node['xType'] == 'MenuItemNav')
      $link = $this->view->url([
        'xml' => base64_encode(@urlencode($node['CmdParam'])),
        'controller' => 'index',
        'action' => 'index',
      ]);
    else if ($node['xType'] == 'MenuItemUrl')
      $link = $this->getUrl($node['CmdParam']);
    switch ($node['Libelle']) {
      case 'Protégé':
        return "<a href='#' ><span>{$node['Libelle']}</span></a>";
      default:
        return "<a
        href='{$link}'
        {$node['CmdAttributsComp']}
        title='{$node['Infobulle']}'
        class='{$node['ClasseCSS']}'>
          <span>{$node['Libelle']}</span>
        </a>";
    }
  }
  private function renderBranch($branch, $separator, $menuType, $dim)
  {
    return '<ul class="menuBlock">'
      . $this->renderMenuBackBone($branch['leaf'], $separator, $menuType, $dim + 1)
      . '</ul>';
  }
  private function renderMenuBackBone($tree, $separator, $menuType, $dim = 0)
  {
    $html = '';
    $pos = 0;
    array_walk($tree, function ($branch)
    use ($separator, $menuType, &$html, $dim, &$pos, $tree) {
      $arrow = isset($branch['leaf'])  && $dim ? 'arrow' . $menuType : '';
      $html .= "<li class='{$arrow}'>";
      $html .= $this->renderNode($branch['node']);
      if (isset($branch['leaf']))
        $html .= $this->renderBranch($branch, $separator, $menuType, $dim);
      $html .= "</li>";
      if ($dim === 0 && $pos != (sizeof($tree) - 1))
        $html .= '<li class="menuSeparator"><img src="' . $separator . '" alt="separator" /></li>';
      $pos++;
    });
    return $html;
  }
  private function findParent($node, $source)
  {
    $currentParent = null;
    foreach ($source as $value) {
      if ($node['NG'] > $value['NG'] && $node['ND'] < $value['ND']) {
        if (!$currentParent || ($value['NG'] > $currentParent['NG'] && $value['ND'] < $currentParent['ND']))
          $currentParent = $value;
      }
    }
    return $currentParent;
  }
  private function isInParent($node, $parent, $source)
  {
    $nodeParent = $this->findParent($node, $source); 
    return $nodeParent['NG'] === $parent['NG'] && $nodeParent['ND'] === $parent['ND'];
   
  }
  private function createTreeWithTab($tab, $parentNode)
  {
    // $tree = ['node' => {}, 'leaf'=>]
    return @array_reduce($tab, function ($tree, $node) use ($tab, $parentNode) {
      $isInParent = $this->isInParent($node, $parentNode, $tab);
      if ($isInParent) {
        $edge = [];
        $edge['node'] = $node;
        if ($node['ND'] - $node['NG'] > 1)
          $edge['leaf'] = $this->createTreeWithTab($tab, $node);
        $tree[] = $edge;
      }
      return $tree;
    }, []);
  }
}