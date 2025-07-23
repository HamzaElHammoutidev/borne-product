<?php

require_once 'Zend/Controller/Action.php';
class DownloadController extends Zend_Controller_Action
{
	private $path;
	private $realname;

	/**
		Ce controleur a besoin d'un tableau de param�tres pass� en session :
		$session->dlparam['path'] = chemin du fichier sur le serveur
		$session->dlparam['realname'] = nom du fichier lors du t�l�chargement
	 **/
	public function indexAction()
	{
		$this->_helper->layout->disableLayout();
		$session = Zend_Registry::get('session');
		$this->path = $session->dlparam['path'];
		$this->realname = $session->dlparam['realname'];
		$logger = Zend_Registry::get('logger');
		$logger->debug("[DOWNLOAD][INDEX], HERE");
		$handle = fopen($session->dlparam['path'], "r");
		$file = fread($handle, filesize($session->dlparam['path']));
		$this->download($file, $session->dlparam['realname']);
	}

	/**
		Ce controleur a besoin d'un ID de document pass� en session
		et va ensuite chercher les param�tres n�cessaires en base.
	 **/

	public function genererAction() {
		$this->_helper->layout->disableLayout();
		$session = Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$logger = Zend_Registry::get('logger');
		$logger->debug("[GENERER], HERE");
		$id2download = $session->ctxDcRapportId;
		$logger->debug("[GENERER], requête pour avoir le lien du rapport");
		$query = "SELECT Doc_nom as nom, Url_Zoho as adresse FROM `dcrapport` WHERE fkClient=:ClientId AND Id=:id2download;";
		$data = [
			"id2download" => $id2download,
			"ClientId" => $session->ClientId
		];
		$param = $db->query($query, $data)->fetch();
		$url = explode('&DOWNLOAD', $param['adresse'])[0];
		$logger->debug("[GENERER], Tester le lien du rapport : " . $url);
		if($url) {
			$logger->debug("[GENERER], Simuller le clic de téléchargement du rapport :" . $url);
			file_get_contents($url);
		}
		$logger->debug("[GENERER], Redirection vers la liste des rapports");
		$xmlfin = base64_encode(urlencode('TRANS:/../act_RapportTelecharge_List'));
    	$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
	}

	public function iddownloadAction()
	{
		$this->_helper->layout->disableLayout();
		$session = Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$logger = Zend_Registry::get('logger');
		$logger->debug("[DOWNLOAD][IDDOWNLOAD], HERE");
		$filePath = (isset($session->filePath)) ? (base64_decode($session->filePath)) : null;
		$fileSource = (!isset($session->fromMail) || (int)$session->fromMail === 0) ? ('tr_document') : ('msg_mail_attach');
		$url = (!isset($session->docSource) || (int)$session->docSource === 0) ? ('URL_acces_doc') : ('URL_acces_docSource');
		$xstokage = ($url === 'URL_acces_doc') ? ('xStockage') : ('xStockageSource');
		$id2download = $session->id2download;
		$docId = ($url === 'URL_acces_doc') ? ('Stock_doc_id') : ('Stock_doc_idSource');
		$logger->debug("[DownloadController] params" . print_r([
			"id2download" => $id2download,
			"docSource" => $session->docSource,
			"condition" =>  (int)$session->docSource === 0,
			"filePath" => $filePath,
			"fromMail" => $session->fromMail,
			$session->filePath
		], true));
		unset($session->docSource);
		unset($session->filePath);
		unset($session->fileName);
		unset($session->id2download);
		unset($session->fromMail);
		if ($filePath && empty($id2download)) {
			if ($fileSource === 'tr_document') {
				$query = "SELECT
					SafeFileName(intitule, IF(ISNULL(xFormatFichier) AND xType = 'DcCourrierEmis' AND Courrier_xType = '1','pdf',xFormatFichier)) AS name,
					{$url} AS path,
					{$xstokage} AS storageType,
					{$docId} as docId
					FROM tr_document
					WHERE URL_acces_doc = :filePath AND fkClient = :ClientId;";
				$data = [
					"ClientId" => $session->ClientId,
					"filePath" => $filePath
				];
			} else {
				$query = "SELECT
					pj.displayname AS name
				, pj.FilePath AS path
				FROM msg_mail_attach pj
				JOIN msg_mail m ON m.fkClient=:ClientId AND m.fkDossier=pj.fkDossier AND m.Id=pj.fkMail
				WHERE pj.fkClient=:ClientId
					AND pj.fkDossier=:DossierId
					AND pj.filePath=:filePath
				ORDER BY pj.displayname ASC;
				";
				$data = [
					"ClientId" => $session->ClientId,
					"DossierId" => $session->DossierId,
					"filePath" => $filePath
				];
			}
		} else {
			$query = "SELECT
				SafeFileName(intitule, IF(ISNULL(xFormatFichier) AND xType = 'DcCourrierEmis' AND Courrier_xType = '1','pdf',xFormatFichier)) AS name,
				{$url} AS path,
				{$xstokage} AS storageType,
				{$docId} as docId
				FROM tr_document
				WHERE Id = :id2download AND fkClient = :ClientId;";
			$data = [
				"id2download" => $id2download,
				"ClientId" => $session->ClientId
			];
		}
		$logger->debug('[DownloadController].iddownloadAction ' .  print_r([
			"query" => $query,
			"data" => $data
		], true));
		$param = $db->query($query, $data)->fetch();
		$logger->debug('[DownloadController].iddownloadAction result' . print_r($param, true));
		try {
			if (strtolower($param['storageType']) === 'objectstorage') {
				$objStorage = ObjectStorage::instance();
				$logger->debug('[DownloadController] reading file from objectStorage');
				$file = $objStorage->getFile($param['docId'], $session->ClientId);
			} else {
				$logger->debug('[DownloadController] reading file from fileSystem');
				$handle = fopen($param['path'], "r");
				$file = fread($handle, filesize($param['path']));
			}
			$fileExt = pathinfo($param['path'], PATHINFO_EXTENSION);
			$nameExt = explode('.', $param['name']);
			$realname = ($fileExt === $nameExt[1]) ? $param['name'] : $nameExt[0] . '.' . $fileExt;
			// $logger->debug('file name ext' . print_r([
			// 	'fileExt' => $fileExt,
			// 	'nameExt' => $nameExt,
			// 	'realname' => $realname
			// ], true));
			$this->download($file, $realname);
		} catch (Exception $e) {
			$logger->debug('[DownloadController].iddownloadAction error' . print_r([$e], true));
			$this->_helper->layout->setLayout('layout');
			throw $e;
		}
	}

	public function iddownloadobjstorAction()
	{
		$this->_helper->layout->disableLayout();
		$session = Zend_Registry::get('session');
		$logger = Zend_Registry::get('logger');
		$logger->debug("[iddownloadobjstorAction], HERE" . print_r(array($session->id2download, $session->ClientId), true));
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$sql = "SELECT SUBSTRING(SUBSTRING_INDEX(URL_acces_doc, '/', 2), 2) AS fkClient
								, Id, Stock_doc_id, Intitule, Doc_nom
			FROM egdarch.`tr_document_repriseGED_{$session->ClientId}`
			WHERE fkClient={$db->quote($session->ClientId)} AND Id={$db->quote($session->id2download)};";

		$logger->debug('[DOWNLOADCONTROLER] checking file in DB' . print_r($sql, true));

		$result = $db->fetchRow($sql);

		$logger->debug('[DOWNLOADCONTROLER] checking file in DB result' . print_r($result, true));

		$objStorage = ObjectStorage::instance();
		$file = $objStorage->getFile($result['Stock_doc_id'], $result['fkClient']);
		$this->download($file, $result['Doc_nom']);
		// $finfo  = new finfo(FILEINFO_MIME);
		// $mime = $finfo->buffer($file);
		// header('Content-type: ' . $mime);
		// header('Content-Disposition: attachment;filename="' . $result['Doc_nom'] . '"');
		// header('Content-Transfer-Encoding: binary');
		// header('Pragma: no-cache');
		// header('Expires: 0');
		// set_time_limit(0);
		// echo $file;
	}

	public function unarchiveobjstorAction()
	{
		$this->_helper->layout->disableLayout();
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$session = Zend_Registry::get('session');
		$logger = Zend_Registry::get('logger');

		$sql = "SELECT SUBSTRING(SUBSTRING_INDEX(URL_acces_doc, '/', 2), 2) AS fkClient
								, Id, Stock_doc_id, xType, xNature, Doc_nom, fkPersonne, fkOblig, fkBien, xFormatFichier
			FROM egdarch.`tr_document_repriseGED_{$session->ClientId}`
			WHERE fkClient={$db->quote($session->ClientId)} AND Id={$db->quote($session->id2arch)};";
		$result = $db->fetchRow($sql);
		$logger->debug('UNARCH' . print_r($result, true));
		$objStorage = ObjectStorage::instance();
		$object = $objStorage->getFile($result['Stock_doc_id'], $result['fkClient']);

		$idDocument = $this->init_document($result);
		if (!$idDocument) {
			$logger->debug('could not retrive document id');
			return;
		}
		$fileName = $idDocument . "." . $result['xFormatFichier'];
		$path = $this->moveDocumentToNAS($object, $fileName);

		$uploaded = $this->upload_document($idDocument, $result, $object->getContentLength(), $fileName, $path);
		if ($uploaded)
			$this->update_arch_with_egdid($idDocument);
	}

	private function update_arch_with_egdid($id)
	{
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$session = Zend_Registry::get('session');
		$logger = Zend_Registry::get('logger');

		$sql = "UPDATE egdarch.`tr_document_repriseGED_{$session->ClientId}`
			SET `fkDocEgdId` = {$id}
			WHERE fkClient={$db->quote($session->ClientId)} AND Id={$db->quote($session->id2arch)};";
		$logger->debug('update' . print_r($sql, true));
		$db->query($sql);
	}

	private function upload_document($idDocument, $tr_doc, $length, $fileName, $path)
	{
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$session = Zend_Registry::get('session');
		$logger = Zend_Registry::get('logger');
		$pages = $this->count_pages($path);

		$sql = "CALL PS_DcDocRecus_Upload_Val(
			@xml,
			{$session->UserId},
			{$session->ClientId},
			{$session->id2arch},
			{$idDocument},
			'{$tr_doc['xType']}',
			'FileSystemTAQ',
			Null,
			'{$fileName}',
			'{$path}',
			NULL,
			'{$tr_doc['xFormatFichier']}',
			{$length},
			{$pages})";

		$logger->debug("UPLOAD_VAL" . print_r($sql, true));

		$init = $db->query($sql);
		while ($res = $init->nextRowset()) {
		}
		$stmt = $db->query("SELECT @xml");
		$xml = $stmt->fetchAll()[0]['@xml'];
		$xml = simplexml_load_string($xml);
		// $logger->debug('xml' . print_r($xml, true));
		if ((string) $xml->param[0]->paramName == 'app_code_retour' && (string) $xml->param[0]->paramValue == '001')
			return true;
		return false;
	}

	private function init_document($tr_doc)
	{
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$session = Zend_Registry::get('session');
		$logger = Zend_Registry::get('logger');
		$sql = "CALL PS_DcDocRecus_Init_Val(
			@xml,
			{$session->UserId},
			{$session->ClientId},
			{$session->id2arch},
			'{$tr_doc['xType']}',
			'{$tr_doc['xNature']}',
			NULL,
			{$db->quote($tr_doc['Doc_nom'])},
			{$tr_doc['fkPersonne']},
			{$tr_doc['fkOblig']},
			{$tr_doc['fkBien']});";

		$init = $db->query($sql);
		while ($res = $init->nextRowset()) {
		}
		$stmt = $db->query("SELECT @xml");
		$xml = $stmt->fetchAll()[0]['@xml'];
		$xml = simplexml_load_string($xml);
		if ((string) $xml->param[0]->paramName == 'app_code_retour' && (string) $xml->param[0]->paramValue == '001')
			return (string) $xml->param[1]->paramValue;
		return false;
	}

	private function count_pages($path)
	{
		$content = file_get_contents($path);
		$num = preg_match_all("/\/Page\W/", $content);
		return $num;
	}

	private function moveDocumentToNAS($objStor, $fileName)
	{
		$session = Zend_Registry::get('session');
		$pathNAS = root_doc_client . $session->ClientId;
		if (!is_dir($pathNAS)) {
			$folderExist = mkdir($pathNAS);
			if (!$folderExist) {
				$logger->debug('action : moveDocumentToNAS | controller : Download : Echec de la création du répertoire ' . $pathNAS);
				$fail = 'Echec sur la création du repertoire client.';
			}
		}
		$pathFile = $pathNAS . DIRECTORY_SEPARATOR . $fileName;
		$file = fopen($pathFile, "w");
		$is_writen = fwrite($file, $objStor->getContent());
		if ($is_writen == false) {
			$logger->debug("[DOWNLOAD].moveDocumentToNAS could not write file: " . $pathFile);
			$fail = "Echec de la creation du fichier client";
		}
		fclose($file);
		return $pathFile;
	}

	private function download($file, $name)
	{
		$logger = Zend_Registry::get('logger');
		// $type = mime_content_type($this->path);
		// $logger->debug('Telechargement du fichier ' . $this->path . ' sous le nom ' . $this->realname . ' de type ' . $type);
		// On envoie les headers
		$finfo  = new finfo(FILEINFO_MIME);
		$mime = $finfo->buffer($file);
		$logger->debug('mimetype' . print_r([$mime, $name], true));
		header('Content-type: ' . $mime);
		header('Content-Disposition: attachment;filename="' . $name . '"');
		header('Content-Transfer-Encoding: binary');
		header('Pragma: no-cache');
		header('Expires: 0');
		header('Content-Length: ' . strlen($file));
		// On emp�che le serveur de couper la connexion
		set_time_limit(0);
		echo $file;
		// On envoie les fichiers
		// readfile($this->path);
	}
}
