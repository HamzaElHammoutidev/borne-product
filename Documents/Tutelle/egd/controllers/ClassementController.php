<?php

/**
 * ClassementController
 *
 * @author
 * @version
 */

require_once 'Zend/Controller/Action.php';
require_once "../application/classes/listeFonction.php";

class ClassementController extends Zend_Controller_Action {

	public function ajaxAction() {
		$logger = Zend_Registry::get("logger");
		$session=Zend_Registry::get('session');

		unset($session->PersonneId);
		unset($session->ObligationId);
		$this->_helper->layout->disableLayout();
		$requestData = (bool)ContextsManager::getInstance()->getRequest()->getParam("data");

		if ($requestData) {
			$contrats = $this->fetchContratListe();
			$this->view->data = array_map(function(&$row) use (&$contrats) {
				foreach ($contrats as $key => &$contrat) {
					if($contrat['value'] === $row['contrat']) {
							$row['univers'] = $contrat['xUnivers_input'];
							$row['correspondant'] = $contrat['e_fkPersonne_input'];
							$row['biens'] = $contrat['e_fkBien_input'];
							break;
					}
				}
				return $row;
			}, $this->fetchData());
			$this->view->proteges = $this->fetchProtegeListe();
			$this->view->contrats = $contrats;
			$this->view->natures = $this->fetchNatureDoc();
			$this->view->univers = $this->fetchUniversListe();
			$this->view->correspondants = $this->fetchCorrespondants();
			$this->view->biens = $this->fetchBiens();
		}
	}

	public function updateAction() {
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$logger = Zend_Registry::get("logger");
		$session=Zend_Registry::get('session');

		$data = ContextsManager::getInstance()->getRequest()->getParam("data");
		$data = json_decode($data, true);
		$viewRes = [];
		// $biens = ContextsManager::getInstance()->getRequest()->getParam("biens");
		// $contrat = ContextsManager::getInstance()->getRequest()->getParam("contrat");
		// $correspondant = ContextsManager::getInstance()->getRequest()->getParam("correspondant");
		// $dateChangement = ContextsManager::getInstance()->getRequest()->getParam("dateChangement");
		// $dateReelle = ContextsManager::getInstance()->getRequest()->getParam("dateReelle");
		// $id = ContextsManager::getInstance()->getRequest()->getParam("Id");
		// $intitule = ContextsManager::getInstance()->getRequest()->getParam("intitule");
		// $nature = ContextsManager::getInstance()->getRequest()->getParam("nature");
		// $nom = ContextsManager::getInstance()->getRequest()->getParam("nom");
		// $protege = ContextsManager::getInstance()->getRequest()->getParam("protege");
		// $univers = ContextsManager::getInstance()->getRequest()->getParam("univers");

		foreach ($data as $item) {
			// $logger->debug('item '. print_r($item,true));
			// $logger->debug('protege empty ='. print_r(empty($item['protege']),true));
			$protege = !isset($item['protege']) ? 'NULL' : "'{$item['protege']}'";
			$Id = empty($item['Id']) ? 'NULL' : "'{$item['Id']}'";
			$nature = empty($item['nature']) ? 'NULL' : "'{$item['nature']}'";
			$univers = empty($item['univers']) ? 'NULL' : "'{$item['univers']}'";
			$dateReelle = empty($item['dateReelle']) ? 'NULL': "'{$item['dateReelle']}'";
			$intitule = empty($item['intitule']) ? 'NULL' : $db->quote($item['intitule']);
			$correspondant = empty($item['correspondant']) ? 'NULL' : "'{$item['correspondant']}'";
			$contrat = empty($item['contrat']) ? 'NULL' : "'{$item['contrat']}'";
			$biens = empty($item['biens']) ? 'NULL' : "'{$item['biens']}'";

			$procedure = "CALL PS_DcDocRecus_Classer_Val_v2(
				@xml
				, {$session->UserId}
				, {$session->ClientId}
				, {$protege}
				, {$Id}
				, 'DcDocRecus'
				, {$nature}
				, {$univers}
				, {$dateReelle}
				, {$intitule}
				, {$correspondant}
				, {$contrat}
				, {$biens}
				, 0
				)
				";

				$logger->debug("[ClassementController].update procedure= " . print_r($procedure, true));

				$query = $db->query($procedure);
				$query->nextRowset();
				$returnCode = $db->fetchAll("SELECT @xml");
				$logger->debug('[ClassementController].Update, returnCode = ' . print_r($returnCode, true));
				if($returnCode[0]['@xml']!="<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>")
				{
					$this->view->message = "Le classement n'a pas pu aboutir.";
					$logger->crit('Erreur d\'execution de la requete suivante : '.$procedure);
				}
				else {
					$row = $this->fetchData("Id = {$item['Id']}");
					$contrat = $this->fetchContratListe(" ob.Id = '{$item['contrat']}'");
					$row = $row[0];
					if (!empty($contrat)) {
						$row['univers'] = $contrat[0]['xUnivers_input'];
						$row['correspondant'] = $contrat[0]['e_fkPersonne_input'];
						$row['biens'] = $contrat[0]['e_fkBien_input'];
					}
					$viewRes[] = $row;
				}
		}
		$this->_helper->layout->disableLayout();
		$this->view->row = $viewRes;
	}

	private function fetchData($where="") {
		$logger = Zend_Registry::get("logger");
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$clientId = ($session->ClientId);
		$dossierId = ($session->DossierId) ? ($session->DossierId) : 'NULL';

		$sql = "SELECT Id
			-- , DATE_FORMAT(DCreation, '%d/%m/%Y') AS `dateChangement`
			, DCreation AS `dateChangement`
			, Doc_nom AS `nom`
			, fkDossier AS `protege`
			, xUnivers AS `univers`
			, xNature AS `nature`
			, DateReelle AS `dateReelle`
			, Intitule AS `intitule`
			, fkOblig AS `contrat`
			, fkPersonne AS `correspondant`
			, fkBien AS `biens`
			, URL_acces_doc
			, Vignette
			, xStatut
				FROM dcdocrecus
				WHERE fkClient=".$clientId." 
				-- AND EstFilleDe(xType,'DcDocRecus')
				AND xType IN ( SELECT fille_name
							FROM mm_entite_estfillede
							WHERE Mere_Name = 'DcDocRecus' 
							AND EstFilleDe = 1
						  )	

				AND TopSuppr=FALSE
				AND (	CASE
					WHEN (".$dossierId."=0 OR ISNULL(".$dossierId."))  THEN true
					ELSE fkdossier = ".$dossierId."
				END)
				AND xStatut IN ('NonClasse','Classe')
		";
		if (!empty($where))
			$sql .= " AND {$where}";

		$logger->debug('CAlling With:'. $sql);
		$res = array_map(function($el) {
			$fichier = base64_encode("envoi_fichier");
			$url = base64_encode($el["URL_acces_doc"]);
			$nom = base64_encode($el["nom"]);
			$el["url"] = "/index/index/xml/{$fichier}?adresse={$url}&realName={$nom}";
			return $el;
		},$db->fetchAll($sql));

		return $res;
	}

	private function fetchProtegeListe() {
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$sql = "(SELECT 0 AS value, '--- GLOBAL ---' AS label)
			UNION (
				SELECT
				fkDossier AS value
				, Denomination_NP AS label
				FROM peprotegee_completeread
				WHERE fkClient=".$session->ClientId."
			)
			ORDER BY label;";
		return $db->fetchAll($sql);
	}

	private function fetchContratListe($where="") {
		$session=Zend_Registry::get('session');
		$logger = Zend_Registry::get("logger");
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();

		// $sql = "SELECT
				// ob.Id AS `value`
				// , ob.fkDossier AS fkPers
				// , CONCAT(IF(ob.xType='ObGenerique'
						// , IFNULL(ob.Nature_LibelleCourt,'')
						// , CONCAT(IFNULL(ob.Type_LibelleCourt,''), ' - ', IFNULL(ob.Nature_LibelleCourt,''))
					// )
					// , ' - ', IFNULL(ob.Intitule,'')
					// , ' - ', IFNULL(ob.Reference,'')
				// ) AS `label`
				 // , UPPER(IF((ISNULL(ob.DateFin) OR ob.DateFin > NOW()),'Contrats actifs','Contrats clos')) AS IsActif
				 // , NmUniv.LibelleLong   AS Univers
				 // , ob.Id AS JsBase_Compare
				 // , ob.fkTiersRelation AS e_fkPersonne_input
				 // , ob.fkBien AS e_fkBien_input
				 // , CONCAT( IFNULL(ob.xType,'')
						// , ',', IFNULL(ob.xNature,'')
						// , ',', IFNULL(GROUP_CONCAT(rc.Obj2_xNatureComp SEPARATOR ','),'*')
					// ) AS LesNatures
				 // , UnPub.Obj2_NameComp   AS xUnivers_input
			 // FROM obgenerique ob
				// LEFT JOIN tr_reglecompatibilite UnPub
					// ON    UnPub.fkClient=0 AND UnPub.xType='Rc2ObUniv' AND UnPub.xNature='ObligUniv'
						// AND (UnPub.Obj1_xTypeComp=ob.xType OR UnPub.Obj1_xTypeComp='*')
						// AND (UnPub.Obj1_xNatureComp=ob.xNature OR UnPub.Obj1_xNatureComp='*')
				// LEFT JOIN nmdcunivers NmUniv
					// ON NmUniv.fkClient=0 AND NmUniv.Name=UnPub.Obj2_NameComp
				// LEFT JOIN tr_reglecompatibilite rc
					// ON    rc.fkClient=0 AND rc.xType='Rc2ObDcNat' AND rc.xNature='ObligDoc'
						// AND (rc.Obj1_xTypeComp=ob.xType OR rc.Obj1_xTypeComp='*')
						// AND (rc.Obj1_xNatureComp=ob.xNature OR rc.Obj1_xNatureComp='*')
			// WHERE ob.fkClient=".$session->ClientId ;
			$sql = "
					SELECT
							ob.Id AS `value`
							, ob.fkDossier AS fkPers
							, CONCAT(IF(ob.xType='ObGenerique'
									, IFNULL(ob.Nature_LibelleCourt,'')
									, CONCAT(IFNULL(ob.Type_LibelleCourt,''), ' - ', IFNULL(ob.Nature_LibelleCourt,''))
								)
								, ' - ', IFNULL(ob.Intitule,'')
								, ' - ', IFNULL(ob.Reference,'')
							) AS `label`
							 , UPPER(IF((ISNULL(ob.DateFin) OR ob.DateFin > NOW()),'Contrats actifs','Contrats clos')) AS IsActif
							 , NmUniv.LibelleLong   AS Univers
							 , ob.Id AS JsBase_Compare
							 , ob.fkTiersRelation AS e_fkPersonne_input
							 , ob.fkBien AS e_fkBien_input
							 , tmp.grp_Obj2_xNatureComp AS LesNatures
							 , tmp.Univers_Obj2_NameComp AS xUnivers_input
								 FROM obgenerique ob
					   LEFT JOIN (
									SELECT 	ob.xType
										  , ob.xNature
									, CONCAT( IFNULL(ob.xType,'')
									  , ',', IFNULL(ob.xNature,'')
									  , ',', IFNULL(fn_trreglecompatibilite_get_GroupNature(0,'Rc2ObDcNat','ObligDoc',ob.xType,ob.xNature),'*')) AS grp_Obj2_xNatureComp
									, fn_trreglecompatibilite_get_Name(0,'Rc2ObUniv','ObligUniv',ob.xType,ob.xNature)  AS Univers_Obj2_NameComp  
									FROM(
									  SELECT DISTINCT xType, xNature
									  FROM ob_obligation
									  WHERE fkClient=".$session->ClientId;
									  
			$sql .=	"				) ob
								) tmp ON ob.xtype = tmp.xType AND IFNULL(ob.xNature,'')=IFNULL(tmp.xNature,'')
					  LEFT JOIN nmdcunivers NmUniv
									ON NmUniv.fkClient=0 AND NmUniv.Name=tmp.Univers_Obj2_NameComp			
					  WHERE ob.fkClient=".$session->ClientId ;
		if (!empty($where)) {
			$sql .= " AND {$where}";
			// foreach($where as $key => $value) {
			// 	$sql .= " AND $key = $value";
			// }
		}
		if(!empty($session->DossierId))
			$sql .=" AND fkDossier=".$session->DossierId;
		// 
		// $sql .= " GROUP BY ob.Id ORDER BY IsActif, Univers, Libelle;";
		$sql .= " ORDER BY IsActif, Univers, Libelle;";

		$logger->debug("[fetchContratListe]" . print_r($sql, true));

		return $db->fetchAll($sql);
	}

	private function fetchNatureDoc() {
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$sql = "SELECT
				IFNULL(IFNULL(IF(e.Name='ObGenerique'
						, IFNULL(ObNat.LibelleLong,'')
						, CONCAT(IFNULL(e.LibelleLong,''), ' - ', IFNULL(ObNat.LibelleCourt,''))
					)
					, DcNat.Groupe)
				, '') AS Groupe
				, DcNat.Name AS `value`
				, DcNat.LibelleLong AS `label`
			FROM nmdocnature DcNat
			LEFT JOIN tr_reglecompatibilite ObDc
				ON    ObDc.fkClient=0 AND ObDc.xType='Rc2ObDcNat' AND ObDc.xNature='ObligDoc'
					AND (ObDc.Obj2_xTypeComp  ='DcDocRecus' OR ObDc.Obj2_xTypeComp  ='*')  -- NB : Critère valable uniquement si le doc traité est de type DcDocRecus
					AND (ObDc.Obj2_xNatureComp=DcNat.Name   OR ObDc.Obj2_xNatureComp='*')
			LEFT JOIN mm_entite e
				ON    e.Type='OB'
					AND IF(ObDc.Obj1_xTypeComp ='*'
						, True
						, e.Name = ObDc.Obj1_xTypeComp)
			LEFT JOIN tr_nomenclatures ObNat
				ON    ObNat.fkClient=0 AND ObNat.xType='NmObNature'
					AND IF(ObDc.Obj1_xNatureComp='*'
						, ObNat.Filtre=ObDc.Obj1_xTypeComp
						, ObNat.Name  =ObDc.Obj1_xNatureComp)
			ORDER BY Groupe, DcNat.Ordre, DcNat.LibelleLong;";

		return $db->fetchAll($sql);
	}

	private function fetchUniversListe() {
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$sql = "SELECT Name as value, LibelleLong as label FROM nmdcunivers WHERE fkClient=0 ORDER BY Groupe, Ordre;";
		return $db->fetchAll($sql);
	}

	private function fetchCorrespondants() {
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$session=Zend_Registry::get('session');
		$sql = "SELECT
				IF(p.xType = 'PeFournisseur', n.LibelleLong, m.Libelle) AS Categorie
				, p.ID AS value
				, p.Denomination AS label
				, rs.fkDossier AS fkPers
			FROM (pe_relationsociale rs
				LEFT JOIN pegenerique p
					ON  (p.ID = rs.fkPE1
						 AND (p.fkClient = rs.fkClient OR p.fkClient = 0)
						 AND (p.fkDossier = rs.fkDossier OR p.fkDossier = 0)
						)
				LEFT JOIN nmcatfournastel n	ON (p.xCategorie = n.Name)
				LEFT JOIN mm_entite m	ON ( p.xType = m.Name )
			)
			WHERE (rs.fkClient = ".$session->ClientId." OR rs.fkClient = 0)";
		if(!empty($session->PersonneProtegeeId))
		{
			$sql .=" AND rs.fkPE2=".$session->PersonneProtegeeId;
		}
		if(!empty($session->DossierId))
		{
			$sql .=" AND  rs.fkDossier =".$session->DossierId;
		}
		$sql .= " ORDER BY Categorie,p.Denomination;";
		// $logger->debug("classement Controller:  requete correspondant = ".$sql);
		$resultatCorrespondant = $db->fetchAll($sql);
		return $db->fetchAll($sql);
	}

	private function fetchBiens() {
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$session=Zend_Registry::get('session');
		$sql = "SELECT
				b.Id AS value
				, CONCAT(IFNULL(n.LibelleLong,''),' - ',IFNULL(b.Intitule,'')) AS label
				, fkDossier AS fkPers
			FROM bi_bien b
				LEFT JOIN nmbiennature n ON (b.xNature=n.Name)
			WHERE b.fkClient=".$session->ClientId;
		if(!empty($session->DossierId))
			$sql .=" AND fkDossier=".$session->DossierId;
		$sql .= " ORDER BY n.LibelleLong,b.Intitule;";

		return $db->fetchAll($sql);
	}

	/**
	 * The default action - show the home page
	 */
	public function indexAction()
	{
		$this->view->actionEnCours = 'act_DcDocRecus_Classement_Global';
		$this->view->title = "Classement de documents";
		$this->view->styleged = 'ged';
		$this->view->messageretour = '';
		$this->_helper->layout->setLayout('classement');
	}

	private function integrationInformationPost($post)
	{
		$session = Zend_Registry::get('session');
		$post_check = $post['check'];
		// Mise en session des données en POST
		for($i = 0; $i < (int)nombre_page_classement ; $i ++)
		{
			$idCourrier = 'idCourrier'.$i;
			$id = ContextsManager::getInstance()->getRequest()->getParam($idCourrier);
			$post_check = $post['check'];
			$post_protege = $post['protege'];
			$post_nature = $post['nature'];
			$post_intitule = $post['intitule'];
			$post_dateReelle = $post['dateReelle'];
			$post_Contrat = $post['Contrat'];
			$post_Correspondant = $post['Correspondant'];
			$post_Bien = $post['Bien'];
			if(!empty($id))
			{
				$infosTotales = array();
				$infosTotales['check']= $post_check[$i]==''?'':'on';
				$infosTotales['protege']=$post_protege[$i]==''?'':$post_protege[$i];
				$infosTotales['nature']=$post_nature[$i]==''?'':$post_nature[$i];
				$infosTotales['intitule']=$post_Bien[$i]==''?'':$post_intitule[$i];
				$infosTotales['dateReelle']=$post_dateReelle[$i]==''?'':$post_dateReelle[$i];
				$infosTotales['contrat']=$$post_Contrat[$i]==''?'':$post_Contrat[$i];
				$infosTotales['correspondant']=$post_Correspondant[$i]==''?'':$post_Correspondant[$i];
				$infosTotales['bien']=$post_Bien[$i]==''?'':$post_Bien[$i];
				$session->ClassementSauveId[$id] = $infosTotales;
			}
		}
	}
}
?>
