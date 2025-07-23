<?php
/**
* ChargementController
*
* @author
* @version
*/

require_once 'Zend/Controller/Action.php';

class ChargementController extends Zend_Controller_Action
{
	/**
	* The default action - show the home page
	*/
	public function indexAction()
	{
		//ContextsManager::getInstance()->getCurrentContext()->push('Accueil');
		// TODO Auto-generated ChargementController::indexAction() default action
		$this->view->isPopup = base64_decode($this->_getParam(base64_encode('popupEdition'))) ;


		$session=Zend_Registry::get('session');

		// URL DE BASE
		$fc = Zend_Controller_Front::getInstance();
		$base = $fc->getBaseUrl();


		$this->view->title = "Chargement de documents";
		$this->view->styleged = 'ged';
		$this->view->messageretour = '';

		$liensUtiles = array(
		/*array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet'),
					array('url' => '#', 'libelle' => 'Lorem ipsum'),
					array('url' => '#', 'libelle' => 'Dolor sit amet')*/
		);
		$this->view->liensUtiles = $liensUtiles;
		// Variable de contexte
		$assistant = $this->_getParam('assistant');
		if($assistant == 'general')
			$session->DossierId = '';

		$fonction = $this->_getParam('fonction');
		if(!empty($fonction) && $fonction == 'charge'){
			$this->chargementAction($_FILES);
		} else {
			// variable pour le "onload=init();" de la balise BODY du fichier entete.phtml
			$this->view->uploadged = 'uploadged';
		}
		$this->_helper->layout->setLayout('chargement');
	}

	public function chargementecrituresAction()
	{
		$logger =Zend_Registry::get('logger');
		//ContextsManager::getInstance()->getCurrentContext()->push('Accueil');
		// TODO Auto-generated ChargementController::indexAction() default action
		$session=Zend_Registry::get('session');

		// URL DE BASE
		$fc = Zend_Controller_Front::getInstance();
		$base = $fc->getBaseUrl();


		$this->view->title = "Chargement d'un fichier d'écritures comptables";

		$logger->debug('param upload :'. $this->_getParam('upload',0)) ;
		if($this->_getParam('uploadcompte',0) == 1){
			$this->chargementAction() ;
		}


		$this->_helper->layout->setLayout('popup');
	}
	/**
	* chargement d'un liste de document sur le serveur
	* Assignation d'un tableau des erreurs ou du message de retour
	*
	*/
	private function chargementAction($files=null)
	{

		$_FILES = $files;
		$logger =Zend_Registry::get('logger');
		$session=Zend_Registry::get('session');
		// Message de retour
		$messageretour = '';
		// Tableau des fichiers en erreurs
		$taberrorfile = array();
		// Tableau des chargements réussis
		$tabvalidfile = array();
		// Incrémentation du tableau des erreurs
		$i = 0;
		// Identifiant du document inséré
		$identifiantdoc = 0;
		// Nom dufichier
		$nom = '';
		// Variables de session DossierId (contrôle du contexte d'un dossier client)
		(!empty($session->DossierId)? $dossierid = $session->DossierId : $dossierid = 0);
		$logger->debug('param dossierId :'. $dossierid) ;
		// Nombre de fichiers de la liste à charger
		$countfile = count($_FILES);
		// var_dump($_FILES);die;
		// Traitement du tableau $_FILE des fichiers chargés sur le serveur
		if($countfile > 0)
		{
			$logger->debug('Entree  traitement:') ;
			if ($countfile <= max_count_file_upload)
			{
				$logger->debug('Entree  traitement2:') ;
				foreach ($_FILES as $result)
				{
					//Zend_debug::dump($result);
					// Gestion des erreurs
					$logger->debug('Entree boucle de traitement') ;
					if ($result['error'])
					{
						$logger->debug('Entree  erreur:') ;
						switch ($result['error']){
						case 1: // UPLOAD_ERR_INI_SIZE
							$logger = Zend_Registry::get("logger");
							$logger->debug ( 'action : chargementAction | controller : Ged : Echec upload, Le document dépasse la taille maximum autorisée par le serveur');
							$raison = 'Le document dépasse la taille maximum autorisée par le serveur.';
							break;
						case 2: // UPLOAD_ERR_FORM_SIZE
							$logger = Zend_Registry::get("logger");
							$logger->debug ( 'action : chargementAction | controller : Ged : Echec upload, Le document dépasse la taille maximum autorisée');
							$raison = 'Le document dépasse la taille maximum autorisée. ('.(max_file_size / 1024 / 1024).' Mo)' ;
							break;
						case 3: // UPLOAD_ERR_PARTIAL
							$logger = Zend_Registry::get("logger");
							$logger->debug ( 'action : chargementAction | controller : Ged : Echec upload, L\'envoi du document a été interrompu pendant le transfert');
							$raison = 'L\'envoi du document a été interrompu pendant le transfert.';
							break;
						case 4: // UPLOAD_ERR_NO_FILE
							$logger = Zend_Registry::get("logger");
							$logger->debug ( 'action : chargementAction | controller : Ged : Echec upload, Le document que vous avez envoyé a une taille nulle');
							$raison = 'Le document que vous avez envoyé a une taille nulle.';
							break;
						}
						// Note du fichier en erreur
						$taberrorfile[$i] = array($result['name'],$raison);

					}
					else
					{
						$logger->debug('Entree  traitement détaille') ;
						// Contrôle du nombre d'insertion du document
						$nomRetour = $this->docexistAction($dossierid,$result['name']);

						// Conversion de la taille du fichier en Ko
						$koFichierInit = (int)round(($result['size']/1024));
						//Zend_debug::dump($koFichierInit);die();

						// Récupération de l'extension (extension = $ext[$nombrePoint])
						$ext = explode(".",$nomRetour);
						$nombrePoint = count($ext) - 1;
						$ext[$nombrePoint] = strtolower($ext[$nombrePoint]);

						// assignation nom et taille pour tableau retour si tout est ok
						$nom = $nomRetour;

						// Insertion en Bdd dans egd.tr_document. Récupération de l'identifiant pour le renommage du nom de fichier
						$db = Zend_Db_Table_Abstract::getDefaultAdapter();
						$idDossier = $session->DossierId == ''?'NULL':$session->DossierId;
						$PersonneId = $session->PersonneId == ''?'NULL':$session->PersonneId;
						$ObligationId = $session->ObligationId == ''?'NULL':$session->ObligationId;
						$BienId = $session->BienId == ''?'NULL':$session->BienId;
            			$ctxUserId = $session->ctxUserId == ''?'NULL':$session->ctxUserId;

						$typefichier = '\'DcDocRecus\'' ;
						//A terme , a lier avec ObligationId //
						if(isset($session->UploadDcDocType))
							$typefichier = "'".$session->UploadDcDocType."'" ;
						$natureFichier = 'NULL';
						if(isset($session->UploadDcDocNature))
							$natureFichier = "'".$session->UploadDcDocNature."'";

						$sql = "CALL PS_DcDocRecus_Init_Val_v3(
								@xml,
								".$session->UserId.",
								".$session->ClientId.",
								".$idDossier.",
								".$typefichier.",
								".$natureFichier.",
								Null ,
								".$db->quote($result['name']).",
								".$PersonneId.",
								".$ObligationId.",
                ".$BienId.",
								".$ctxUserId.");SELECT @xml;";
						//die($sql);
						$registry = Zend_Registry::getInstance();
						$dbConfig = $registry->get('dbConfig');

						$mysqli = new mysqli($dbConfig->db->params->host,
						$dbConfig->db->params->username,
						$dbConfig->db->params->password,
						$dbConfig->db->params->dbname)or die ('Error connecting to mysql: ' . mysqli_error($mysqli));

						// Passage en UTF8 des infos
						$requeteInit="SET NAMES UTF8;";
						$mysqli->multi_query($requeteInit);

						$res = $mysqli->multi_query($sql);
						if( $res )
						{
							$results = 0;
							do
							{
								// Explication : (par convention du projet TUTELLE, ie une P.S. renvoie 1 OUT qui est le xml)
								// La multi query effectuée est :
								// 1° un appel à la procédure stockée : ne renvoie rien
								// 2° un appel au select pour récupérer le OUT de la proc stock.
								//
								// donc le premier passage $mysqli->store_result() vaut FALSE
								// au deuxième passage $mysqli->store_result() vaut TRUE, et sa valeur est le contexte XML de sortie de la proc. stock.

								if ($resultatSQL = $mysqli->store_result())
								{
									$xml = $resultatSQL->fetch_row();
									if(!empty($xml))
									{

										$string = '<?xml version="1.0"?>'.$xml[0];
										//$config = new Zend_Config($configXML, 'staging');
										$xmlInfo = simplexml_load_string($string);

									}
									$flagOK = 0;
									foreach ($xmlInfo->param as $param)
									{
										$paramName = (string)$param->paramName;
										$paramValue = (string)$param->paramValue;
										//Zend_debug::dump($paramName, 'param name : ' );
										//Zend_debug::dump($paramValue, 'param value : ');die();
										if($paramName=="app_code_retour")
										{
											if($paramValue != "001" && $flagOK == 0)
											{
												throw new Exception("Erreur de création du courrier");
											}
											$flagOK = 1;
										}
										elseif($paramName=="ctx_IdAffecte")
										{
											// Récupération du numéro de courrier
											$idDocument = (int)$paramValue;
											$res = true;
										}
									}
									$resultatSQL->free();
								}
							}
							while($mysqli->next_result());

						}
						else
						{
							//throw new Exception("Erreur d'appel à la fonction");
						}
						$mysqli->close();


						/*$sql = "INSERT INTO tr_document SET
								fkClient = ".$session->ClientId.",
								Stock_doc_nom = ".$db->quote($result['name']).",
								TailleFichier = ".$ko.",
								DCreation = now(),
								xFormatFichier  = '".$ext[1]."'";
						if(0 !== $dossierid){
							$sql .= ",fkDossier = ".$dossierid;
						}
						$res = $db->prepare($sql)->execute();
						$newnamedoc = $db->lastInsertId();*/

						if(false === $res)
						{
							// histo dans fichier log
							$logger = Zend_Registry::get ( "logger" );
							$logger->debug ( 'action : chargementAction | controller : Ged : Echec de l\'insertion du document en BDD :'.$sql);
							// Note du fichier en erreur
							$raison = 'Echec sur l\'insertion en base de données.';
							$taberrorfile[$i] = array($result['name'],$raison);
						}
						else
						{
							// Copie sur serveur
							// existence du répertoire du client
							if(is_dir(root_doc_client.$session->ClientId))
							{
								$chemin_destination = root_doc_client.$session->ClientId;
							}
							else
							{
								// Création du répertoire
								$cheminclient = root_doc_client.$session->ClientId;
								$ret = mkdir($cheminclient);
								if(false === $ret)
								{
									$logger = Zend_Registry::get("logger");
									$logger->debug ( 'action : chargementAction | controller : Ged : Echec de la création du répertoire '.$cheminclient);
									// Note du fichier en erreur
									$raison = 'Echec sur la création du repertoire client.';
									$taberrorfile[$i] = array($result['name'],$raison);
								}
								else
								{
									$chemin_destination = root_doc_client.$session->ClientId;
								}
							}
							// Chargement du fichier sur serveur
							$url = $chemin_destination.DIRECTORY_SEPARATOR.$idDocument.'.'.$ext[$nombrePoint];

							//die($fichier);
							/*Zend_debug::dump($result, "result = ");
							Zend_debug::dump($url, "url = ");die();*/
							$ret = move_uploaded_file($result['tmp_name'], $url);

							if(false === $ret)
							{
								$logger = Zend_Registry::get("logger");
								$logger->debug ( 'action : chargementAction | controller : Ged : Echec sur le chargement du fichier temporaire :'.$result['tmp_name']);
								// Note du fichier en erreur
								$raison = 'Echec sur le chargement du document.';
								$taberrorfile[$i] = array($result['name'],$raison);
							}
							else
							{
								// Répertoire des vignettes
								$repvignette = $chemin_destination.DIRECTORY_SEPARATOR.'vignette';
								if(!is_dir($repvignette))
								{
									// Création du répertoire
									$ret = mkdir($repvignette);
									if(false === $ret)
									{
										$logger = Zend_Registry::get("logger");
										$logger->debug ( 'action : chargementAction | controller : Ged : Echec de la création du répertoire '.$repvignette);
										// Note du fichier en erreur
										$raison = 'Echec sur la création du repertoire des vignettes.';
										$taberrorfile[$i] = array($idDocument.".jpg",$raison);
									}
									else
									{
										$chemin_destination = root_doc_client.$session->ClientId;
									}
								}

								// Création de la vignette
								$thumbnail = new Thumbnail();
								$constante = new Constante($session->ClientId);
								$maxThumbnails = $constante->get("DcDocRecus_NbVignettesMax");
								$path_vignette = $thumbnail->generatePath($session->ClientId, $idDocument, $root_doc_client);
								$thumbnail->generate($url, $path_vignette, $maxThumbnails);

								// Insertion de l'image en BDD //TailleFichier = ".$ko.",
								clearstatcache();

								$chemin = $chemin_destination.DIRECTORY_SEPARATOR.'vignette'.DIRECTORY_SEPARATOR.$idDocument."_vignette.jpg";

								if(file_exists($chemin))
								{
									$data = filesize($chemin);
									if(false !== $data)
									{
										$taille = (int)round(($data/1024));
										$ko = ',TailleFichier = '.$taille;
									}
									else
									{
										$ko = '';
									}
								}
								else
								{
									//
									$ko = '';
								}
								/*$sql2 = "INSERT INTO tr_document SET
										fkClient = ".$session->ClientId.",
										Stock_doc_nom = '".$newnamedoc.".jpeg',
										URL_acces_doc = '".$newnamedoc."',
										DCreation = now(),
										xFormatFichier  = 'jpeg'";
								if(!empty($ko)){
									$sql2 .= $ko;
								}
								if(0 !== $dossierid){
									$sql2 .= ",fkDossier = ".$dossierid;
								}
								//Zend_debug::dump($sql);die();
								$res2 = $db->prepare($sql2)->execute();*/

								// Calcul du nombre de pages d'un PDF
								if(strtolower($ext[$nombrePoint]) == 'pdf')
								{
									$nombre_page = $this->retourneNombrePagePdf ( $url );
								}
								else
								{
									$nombre_page = 'NULL';
								}

								$sqlMAJ = "CALL PS_DcDocRecus_Upload_Val(
											@xml,
											".$session->UserId.",
											".$session->ClientId.",
											".$idDossier.",
											".$idDocument.",
											".$typefichier." ,
											'FileSystemTAQ',
											Null,
											'".$idDocument.".".$ext[$nombrePoint]."',
											'".$url."',
											'".$chemin."',
											'".$ext[$nombrePoint]."',
											".$koFichierInit.",
											".$nombre_page.")";

								$registry = Zend_Registry::getInstance();
								$dbConfig = $registry->get('dbConfig');

								$mysqli = new mysqli($dbConfig->db->params->host,
								$dbConfig->db->params->username,
								$dbConfig->db->params->password,
								$dbConfig->db->params->dbname)or die ('Error connecting to mysql: ' . mysqli_error($mysqli));

								// Passage en UTF8 des infos
								$requeteInit="SET NAMES UTF8;";
								$mysqli->multi_query($requeteInit);

								$res = $mysqli->multi_query($sqlMAJ);

								if( $res )
								{
									$results = 0;
									do
									{
										// Explication : (par convention du projet TUTELLE, ie une P.S. renvoie 1 OUT qui est le xml)
										// La multi query effectuée est :
										// 1° un appel à la procédure stockée : ne renvoie rien
										// 2° un appel au select pour récupérer le OUT de la proc stock.
										//
										// donc le premier passage $mysqli->store_result() vaut FALSE
										// au deuxième passage $mysqli->store_result() vaut TRUE, et sa valeur est le contexte XML de sortie de la proc. stock.

										if ($resultatSQL = $mysqli->store_result())
										{
											$xml = $resultatSQL->fetch_row();
											if($xml[0]="<xml><param><paramName>app_code_retour</paramName><paramValue>001</paramValue></param></xml>")
											{
												$res = true;
											}
											$resultatSQL->free();
										}
									}
									while($mysqli->next_result());

								}
								else
								{
									throw new Exception("Erreur d'appel à la fonction");
								}
								$mysqli->close();

								// Mise à jour du nom du fichier dans tr_document.URL_acces_doc
								/*$sql = "UPDATE tr_document SET URL_acces_doc = ".$db->quote($newnamedoc)."
										WHERE fkClient = ".$session->ClientId;
								if(0 !== $dossierid){
									$sql .= " AND fkDossier = ".$dossierid;
								} else {
									$sql .= " AND fkDossier IS NULL";
								}
								$sql .= " AND Stock_doc_nom = ".$db->quote($result['name']);
								$res = $db->prepare($sql)->execute();*/
								if(false === $res)
								{
									// histo dans fichier log
									$logger = Zend_Registry::get ( "logger" );
									$logger->debug ( 'action : chargementAction | controller : Ged : Echec de màj du nom du document :'.$sql);
									// Note du fichier en erreur
									$raison = 'Echec sur le référencement du document en base de données.';
									$taberrorfile[$i] = array($result['name'],$raison);
								}
								else
								{
									// Liste des chargements réussis

									//$tabko = explode(' = ',$ko);  //taille de la vignette
									//$tabvalidfile[] = array($nom,$tabko[1]);

									//Zend_debug::dump($koFichierInit);die();
									$tabvalidfile[] = array($nom,$koFichierInit);
									//Zend_debug::dump($tabvalidfile);die();
								}

								/*TRAITEMENT IMPORT COMPTE */

								if($this->_getParam('uploadcompte') != NULL){
									$sql = " CALL PS_TTAExecuter_Create(@xml
													,'".$session->ClientId."'
													,'".$session->DossierId."'
													,'importqifphp'
													,'auto'
													,'fichier=".$url."'
													, ''
													, '0'
													, '0'
												);";
									$mysqli = new mysqli($dbConfig->db->params->host,
									$dbConfig->db->params->username,
									$dbConfig->db->params->password,
									$dbConfig->db->params->dbname)or die ('Error connecting to mysql: ' . mysqli_error($mysqli));

									$requeteInit="SET NAMES UTF8;";
									$mysqli->multi_query($requeteInit);
									$res = $mysqli->multi_query($sql);

									if( $res )
									{
										$results = 0;
										do
										{

											if ($resultatSQL = $mysqli->store_result())
											{
												$xml = $resultatSQL->fetch_row();
												$xmlElement = new SimpleXmlElement($xml[0]) ;
												$xpath = $xmlElement->xpath("//param[paramName='idinsert']/paramValue") ;
												$idscript = (string) $xpath[0] ;
												$requete = file_get_contents(adresseEgd."Tt/index/scriptid/".$id) ;
												$res = true;
												$resultatSQL->free();
											}
										}
										while($mysqli->next_result());

									}
									else
									{
										throw new Exception("Erreur d'appel à la fonction");
									}

								}
							}
						}
					}
					// incrémente $i
					$i++;
				}
				$this->view->tabfile = $tabvalidfile;
				$this->view->messageretour = $taberrorfile;
				if($this->_getParam('popupEdition'))
				$this->view->isPopup = true ;
			}
			else
			{
				$messageretour = "<b>Echec</b> sur le chargement de documents : un nombre maximum de 20 documents seulement peuvent être envoyés sur le serveur.<br />";
				$this->view->messageretour = $taberrorfile = $messageretour;
			}
		}
		else
		{
			$messageretour = "<b>Echec</b> sur le chargement de documents (Taille maximum ".(max_file_size / 1024 / 1024)." Mo)<br />";
			$this->view->messageretour = $taberrorfile = $messageretour;
		}
	}

	/**
	* contrôle dans tr_document, l'existance du fichier
	*
	* @param integer $dossierid
	* @param string $docnom
	* @return boolean truze si existe sinon false
	*/
	private function docexistAction($dossierid,$docnom)
	{
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$sql = "SELECT count(Id)as nbre
				FROM tr_document
				WHERE fkClient = ".$session->ClientId;
		if(0 === $dossierid)
		{
			$sql .= " AND fkDossier IS NULL";
		}
		else
		{
			$sql .= " AND fkDossier = ".$dossierid;
		}
		$sql .= " AND Doc_nom = ".$db->quote($docnom);
		$res = $db->fetchAll($sql);
		if($res[0]['nbre'] > 0)
		{
			$explodeNom = explode(".",$docnom);
			$taille = count($explodeNom) - 1;
			$nom = "";
			for ($i=0;$i<$taille;$i++)
			{
				if($i!=0)
				{
					$nom.=".";
				}
				$nom .= $explodeNom[$i];
			}
			return $nom."_".$res[0]['nbre'].".".$explodeNom[$taille];
		}
		return $docnom;
	}

	/*
	* création d'un thumbnail d'un document pdf
	*
	* @param string url de la source
	* @return void
	*/
	private function thumbpdf($source){
		require_once('.../library/fpdf/fpdf.php');
		require_once('.../library/fpdf/fpdi.php');

		$pdf =& FPDI();

		$pagecount = $pdf->setSourceFile($source);

		$w = $pdf->w/2 - 15;
		$h = 0;
		$_x = $x = 10;
		$_y = $y = 10;

		$pdf->addPage();
		for ($n = 1; $n <= $pagecount; $n++) {
			$tplidx = $pdf->ImportPage($n);
			$size = $pdf->useTemplate($tplidx, $x, $y, $w);
			$pdf->Rect($x, $y, $size['w'], $size['h']);
			$h = max($h, $size['h']);
			if ($n % 2 == 0) {
				$y += $h+10;
				$x = $_x;
				$h = 0;
			} else {
				$x += $w+10;
			}

			if ($n % 4 == 0 && $n != $pagecount) {
				$pdf->AddPage();
				$x = $_x;
				$y = $_y;
			}
		}
		$urlthumb = 'C:\wamp\tmp\25\newpdf.jpeg';
		$pdf->Output($urlthumb, 'F');
	}

	private function retourneNombrePagePdf ( $f )
	{
		$handle = @fopen($f, "r");
		if ($handle)
		{
			while (!feof($handle))
			{
				$buffer = fgets($handle, 4096);
				if( preg_match("/Type\s*\/Page[^s]/", $buffer) )
				{
					++$i;
				}
			}
			fclose($handle);
		}
		$i = 0+$i;
		return $i;
	}

}
