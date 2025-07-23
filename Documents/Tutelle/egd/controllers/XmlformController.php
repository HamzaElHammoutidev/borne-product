<?php
REQUIRE( "../application/classes/QAS/constants.inc" );
class XmlformController extends Zend_Controller_Action {


	public function indexAction() {
		$session=Zend_Registry::get('session');
		$this->view->title = "XmlForm/index";
		$this->view->intro = "test";
	}

	public function displayAction() {
		
		$session=Zend_Registry::get('session');
		//Zend_debug::dump($_SESSION);die();
		//Zend_Debug::dump($_POST, '$_POST : ');
//		Zend_Debug::dump($_GET, '$_GET : ');
//		Zend_Debug::dump($_SERVER, '$_SERVER : ');
		
		$logger = Zend_Registry::get("logger");
    	$appDir = Zend_Registry::get("appDir");
    	
    	//$logger->debug("** URI=".$_SERVER["REQUEST_URI"] . " ** Quoi : Passe par displayAction de XmlformController");
		
		$this->view->title = "Tutelle au quotidien";
		$this->view->intro = "Ce controleur est capable d'analyser un fichier xml représentant un formulaire.";
		
		$warningMessages = array();
		
		// ------------------------------------
		/**
		 * TODO : On déduit le chemin du xml par l'url. A améliorer
		 */
		$xmlName = ContextsManager::getInstance()->getRequest()->getParam('xml', 0);
		
		$registry = Zend_Registry::getInstance();
		//Zend_debug::dump($xmlName);die();
		/*if($registry->get('xml'))
		{
			$xmlName = $registry->get('xml');
		}*/
		
		//$xmlName = $this->getRequestParameter('xml');
		//$logger->debug('Le nom du xml déduit de l\'url est : ' . Util::var_dump2string($this));
		$logger->debug('[XMLFORMCONTROLLER]: Le nom du xml déduit de l\'url est : ' . base64_decode($xmlName));
		
			
		
		// ------------------------------------
		// On vérifie la présence du chemin xml
		// ------------------------------------
		if ($xmlName === 0) {
			// Le paramêtre n'était pas présent et a été mis à défaut à 0
			// TODO forward + exception
			$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index');
		}
		
		// ------------------------------------
		// TODO : vérifier l'existance du fichier
		// ------------------------------------
		$xmlName=base64_decode($xmlName);
		$position = strpos($xmlName, '/');
		if($position != FALSE)
		{
			$donnees = explode("/", $xmlName);
			// Le premier élément est le nom du fichier
			$xmlName = $donnees[0];
		}
		
		$xmlForm	= new GenericXmlForm($xmlName, 'localhost');
		
		if($xmlForm->isErrors())
		{
			$errorMessages = $xmlForm->getErrorMessages();
			
			foreach ($errorMessages as $numero=>$infoErreur )
			{
				$resultat = explode("Le nouveau chemin est ",$infoErreur);
				
				if($resultat[1])
				{
					$xmlParam = $resultat[1];
					$xmlForm->clearErrorMessages();
					$this->_setParam("redirect", "oui");
					$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array('xml'=>$xmlParam));
				}
				
				$resultat = explode("Le nouveau controller est ",$infoErreur);
				
				if($resultat[1])
				{
					$resultatExplode = explode("/La nouvelle action est ",$resultat[1]);
					$controller = $resultatExplode[0];
					$action = $resultatExplode[1];
					
					if(empty($action))
					{
						$action = 'index';
					}
					$action_explode = explode("/",$action);
					
					$nombre = count($action_explode);
					if($nombre>1)
					{
						$action = $action_explode[0];
						$array = array();
						for($i=1; $i<$nombre;$i=$i+2)
						{
							$array[base64_encode($action_explode[$i])]=base64_encode($action_explode[($i+1)]);
						}
						$this->getHelper('redirector')->gotoSimpleAndExit($action, $controller,null,$array);
						
					}
					else
					{
						$this->getHelper('redirector')->gotoSimpleAndExit($action, $controller);
					}
					//$this->_helper->layout->setLayout('specifique');
					
				}
			}
		}
		
		/**
		 * Conservation du nom d'�cran -> permettra de revenir � l'�cran de synth�se de la section 
		 * o� on �tait en cas d'erreur de la construction du xmlForm
		 */
		 
		//$session->ecran_precedent=$xmlName;
		$this->logger = Zend_Registry::get("logger");
    	//$this->logger->debug("Le fichier $xmlName est appelé.");
		/*********************************************************************************************/
		
		$listeParams_old = ContextsManager::getInstance()->getRequest()->getParams();
		foreach($listeParams_old AS $cle=>$reste)
		{
			if(!empty($cle) && $cle != USER_INPUT)
			{
				$listeParams[$cle]=$reste;
			}
		}
		$xmlForm->set_urlParams($listeParams);
		//Zend_debug::dump(ContextsManager::getInstance()->getRequest()->getParams());die;
		$xmlForm->setDefaultValues();
		
		// ------------------------------------
		// Le formulaire est-il posté ?
		// ------------------------------------
		$formData = ContextsManager::getInstance()->getLiveRequest()->getParams();
		foreach($formData as $donnee=>$valeur)
		{
			$resultat = str_replace("\'","'",$valeur);
			$final = str_replace('\"','"',$resultat);
			ContextsManager::getInstance()->getRequest()->setParam($donnee,$final);
			//zend_debug::dump($test);
		}
		//Zend_debug::dump($formData);die;
		$formData = ContextsManager::getInstance()->getRequest()->getParams();
		//GBA 20110120 Decommenter la ligne ci-dessous pour afficher dans le log toutes les donnees POST et GET
		//$logger->debug('Les données en $_POST et $_GET sont : ' . Util::var_dump2string($formData));
		
		$actionCliquee = $this->getActionCliquee($xmlForm->submitButtonPrefix);
		// $pos vaut vrai si l'action cliquée est contient l'id du formulaire courant
		if(is_string($xmlForm->getId()) && is_string($actionCliquee) ){
		$pos = strrpos($actionCliquee, '_' . $xmlForm->getId()) ;
		// On retire le suffixe
		$actionCliquee = substr($actionCliquee, 0, $pos);
		
		// On met en session l'action cliquée pour futur appel à SELECT BPM_NoeudSuivant
		$session->actionCliquee = $actionCliquee;
		}
		// Est-ce une popup ?
		$popupEdition = ContextsManager::getInstance()->getRequest()->getParam('popupEdition');
		$popupEdition64 = ContextsManager::getInstance()->getRequest()->getParam(base64_encode('popupEdition'));
		
		// l'action après validation est : fermeture de popup + rafraichissement du parent
		if (!empty($popupEdition) ||!empty($popupEdition64)) 
		{
			$this->_helper->layout->setLayout('popup');
			$xmlForm->setIsPopupEdition(true);
		}
	
		// Doit-on afficher une page de vérification d'adresse
		$submitQAS = 'submit_QAS_verify_';
		$verifyQAS = false;
		foreach($formData AS $cle=>$value)
		{
			if(strpos($cle, $submitQAS)!== false)
			{
				$verifyQAS = true;
				$reference = str_replace($submitQAS,"",$cle);
				break;
			}
		}
		//Zend_debug::dump($_POST);die;
		if($verifyQAS && empty($actionCliquee))
		{
			$elements = $xmlForm->xmlConfig->user->formConfig->elements;
			$addressToVerify = array();
			foreach($elements AS $elementId => $donnees)
			{
				if(!is_null($donnees->options->QAS))
				{
					$referenceChamp = (string)$donnees->options->QAS;
					if($referenceChamp == $reference)
					{
						$addressToVerify[] = ContextsManager::getInstance()->getLiveRequest()->getParam($elementId);
					}
				}
			}
			ContextsManager::getInstance()->getLiveRequest()->setParam(USER_INPUT,$addressToVerify);
			$array_QAS = $this->QAS_specifique_verification();
			if(is_array($array_QAS))		
			{
				$allParams = ContextsManager::getInstance()->getLiveRequest()->getParams();
				ContextsManager::getInstance()->getCurrentContext()->last()->setParams($allParams);
				$session->arrayQAS = $array_QAS;
				$array['xml']= base64_encode(urlencode('DOWN:/act_QAS_verification'));
				$popupEdition = ContextsManager::getInstance()->getRequest()->getParam(base64_encode('popupEdition'));
				if(!empty($popupEdition))
				{
					$array[base64_encode('popupEdition')]= base64_encode('true');
				}
				$this->getHelper('redirector')->gotoSimpleAndExit('index','index',null, $array);
			}
		}
		
		if($actionCliquee=="Annuler")
		{
			if($xmlForm->isPopupEdition())
			{
				echo '<script type="text/javascript">';
				echo 'window.close();';
				echo '</script>';
			}
			else
			{
				$actionToReturn = $xmlForm->xmlConfig->user->formConfigSql->actions->submitAnnuler->retourGeneral;
				echo "<br><br>Chargement ...";
				$fc = Zend_Controller_Front::getInstance();
				$baseUrl =  $fc->getBaseUrl();
				if (!empty($actionToReturn))
				{
					if($actionToReturn=="ON") //  RETOUR A L'ECRAN GENERAL
					{
						
						$pos = strpos($session->RETOUR_GENERAL, "specifique_");

						// Note our use of ===.  Simply == would not work as expected
						// because the position of 'a' was the 0th (first) character.
						if ($pos === false) 
						{
							$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array('xml'=>base64_encode($session->RETOUR_GENERAL)));
							//$page = $baseUrl."/index/index/xml/".base64_encode($session->RETOUR_GENERAL);
						}
						else
						{
							$session = str_replace("specifique_","",$session->RETOUR_GENERAL);
							$array_explode = explode("/",$session);
							$nombre = count($array_explode);
							// Cas où on a quelque chose du genre accueil/index/toto/2/tata/maison
							if($nombre>2)
							{
								$array_plus = array();
								for($i=2; $i<$nombre;$i=$i+2)
								{
									$array_plus[base64_encode($array_explode[$i])]=base64_encode($array_explode[($i+1)]);
								}
								$controller = $array_explode[0];
								$action = $array_explode[1];
								$this->getHelper('redirector')->gotoSimpleAndExit($action, $controller,null,$array_plus);
							
							}
							// Cas où on a quelque chose du genre accueil/index
							elseif($nombre == 2)
							{
								$controller = $array_explode[0];
								$action = $array_explode[1];
								$this->getHelper('redirector')->gotoSimpleAndExit($action, $controller);
							}
							// Cas où on a quelque chose du genre accueil
							elseif($nombre == 1)
							{
								$controller = $array_explode[0];
								$action = 'index';
								$this->getHelper('redirector')->gotoSimpleAndExit($action, $controller);
							}
							
							
							//$page = $baseUrl."/".$session;
						}
						/*echo '<script type="text/javascript">';
						echo 'window.location.replace("'.$page.'");';
						echo '</script>'; die();*/
					}
					elseif($actionToReturn=="OFF")
					{
						if(!empty($session->ECRAN_RETOUR))
						{
							$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array('xml'=>base64_encode($session->ECRAN_RETOUR)));
							
						}
						/*else
						{
							$ariane = $this->view->ariane;
							$placeAdressePrecedente = count($ariane) - 2;
							$page = $ariane[$placeAdressePrecedente]['url'];							
						}*/
						
						/*echo '<script type="text/javascript">';
						echo 'window.location.replace("'.$page.'");';
						echo '</script>'; die();*/
					}
				}
				else 
				{
					
					//Appel au BPM : récupération de l'action annuler
					$this->_dispatchNext($xmlForm);
					/*$db = Zend_Db_Table_Abstract::getDefaultAdapter();
					$requete = "SELECT BPM_NoeudSuivant( 62, 1, 115, NULL , 'act_NouveauDossierEtape1', 'Annuler' ) AS retour";
					$requete = "SELECT sur_annuler FROM nav_ecran WHERE process_courant='".$session->ProcessName
								."' AND ecran_courant='".$xmlName."'";
					$logger->debug('Annulation de l\'action : requete jouee '.$requete);
					$resultat = $db->fetchAll($requete);
					
					if(!empty($resultat))
					{
						$annulerAction = $resultat[0]['sur_annuler'];
						$array = array();
						$array['xml']=base64_encode($annulerAction);
						$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, $array);
					}
					else
					{
						$context = ContextsManager::getInstance()->getCurrentContext();
						//Zend_debug::dump($context);die;
						$lastIndex = $context->lastIndex()-1;
						
						$this->getHelper('redirector')->gotoContextAndExit($lastIndex);
					}
							
					/*if(strpos($xmlForm->xmlName, 'EcGenerique_Update')!==false)
					{
						$page =$session->sauvSessionBanque;
						if(!empty($page))
						{
							$page =  $this->view->baseUrl().'/'.$page;
						}
						//unset($session->sauvSessionBanque);
					}
					else*//*if(!empty($session->ECRAN_RETOUR))
					{
						//$page = $baseUrl."/index/index/xml/".base64_encode($session->ECRAN_RETOUR);
						$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index',null,array('xml'=>base64_encode($session->ECRAN_RETOUR)));	
					}
					
					else
					{
						/*$ariane = $this->view->ariane;
						$placeAdressePrecedente = count($ariane) - 2;
						$page = $ariane[$placeAdressePrecedente]['url'];*/
						/*$context = ContextsManager::getInstance()->getCurrentContext();
						$lastIndex = $context->lastIndex()-1;
						$this->getHelper('redirector')->gotoContextAndExit($lastIndex);							
					}*/
				}
				/*echo '<script type="text/javascript">';
				echo 'window.location.replace("'.$page.'");';
				echo '</script>'; die();*/
			}
		}
		else
		{
		
			$prevalIsOk = false; // Si pas de prévalidation, ou qu'elle a renvoyé OK, vaut true, vaut false sinon.
			$QAS_valid = true;
			// Vérification du passage du formulaire QAS
			$QAS = ContextsManager::getInstance()->getLiveRequest()->getParam(USER_INPUT);
			
			if(is_array($QAS) && $actionCliquee=="Valider")
			{
				$array_QAS = $this->QAS_specifique_verification();
				$sDataId = $array_QAS['sDataId'];
				$sCountryName = $array_QAS['sCountryName'];
				$asUserInput = $array_QAS['asUserInput'];
				$asOriginalInput = $array_QAS['asOriginalInput'];
				$asMonikers = $array_QAS['asMonikers'];
				$sErrorInfo = $array_QAS['sErrorInfo'];
				$asPreviews = $array_QAS['asPreviews'];
				$asLines = $array_QAS['asLines'];
				$bGoFinalPage = $array_QAS['bGoFinalPage'];
				$result = $array_QAS['result'];	
				$asAddress = $array_QAS['asAddress'];
				/*
				$this->view->sDataId          = $sDataId ;
				$this->view->sCountryName     = $sCountryName;
				$this->view->asUserInput      = $asUserInput ;
				$this->view->asOriginalInput  = $asOriginalInput;
				$this->view->asMonikers = $asMonikers;
				$this->view->sErrorInfo = $sErrorInfo;
				$this->view->asPreviews = $asPreviews;
				$this->view->asLines = $asLines;
				 */
				if ( !$bGoFinalPage ) 
				{
					$QAS_valid = false;
					
			
					$QAS = ContextsManager::getInstance()->getLiveRequest()->getParam(USER_INPUT);
					
					ContextsManager::getInstance()->getLiveRequest()->setParam(USER_INPUT,$QAS);
					
					$xmlForm->addErrorMessage("Adresse postale : ".$sErrorInfo);
					$xmlForm->markAsError();
				}
				else
				{
					Zend_debug::dump($sDataId,"sDateId ");
					Zend_debug::dump($sCountryName,"sCountryName ");
					Zend_debug::dump($asUserInput,"asUserInput ") ;
					Zend_debug::dump($asOriginalInput,"asOriginalInput ");
					Zend_debug::dump($asMonikers,"asMonikers ");
					Zend_debug::dump($asAddress,"asAddress ");
					Zend_debug::dump($asPreviews,"asPreviews ");
					Zend_debug::dump($asLines,"asLines ");die;
				}
				
			}	
			
			if (($this->getRequest()->isPost()||$session->post_var) && (isset($pos) && $pos !== false && $actionCliquee != "Annuler") && $QAS_valid) 	// Pour l'instant par convention
			{
				unset($session->post_var);
				//Zend_Debug::dump($this->getRequest()->isPost());die();
				
					
				// Erreur sur select corrigée avec un setRegisterInArrayValidator sinon erreur   'value' was not find in haystack
				foreach ($xmlForm->getElements() as $elementPreValid)
				{
					if($elementPreValid->getType()=="Zend_Form_Element_Select")
					{
						$elementPreValid->setRegisterInArrayValidator(false);
					}
				}
				
				// Traitement des validateurs
				foreach($xmlForm->xmlConfig->user->formConfig->elements as $cle=>$element)
				{
					if(!empty($element->options->validators))
					{
                                            foreach ($element->options->validators as $validators)
						{
                                                    if(strtoupper($validators->validator) == "FLOAT")
							{
								//$name=$xmlForm->current()->getName();
								$post_cle = ContextsManager::getInstance()->getRequest()->getParam($cle);
								if(isset($post_cle))
								{
									$value = preg_replace( "/,/"  ,"."  , $formData[$cle] , 1 );
									$changeFloatElement = $xmlForm->getElement($cle);	
									$changeFloatElement->setValue($value);
									$formData[$cle]=$value;
								}
							}
							/*if(strtoupper($validators->validator) == "DATE")
							{
								if(isset($_POST[$cle]))
								{
									$arrayDate = explode("/",$formData[$cle]);
									$formData[$cle]=$arrayDate[2]."-".$arrayDate[1]."-".$arrayDate[0];
								}
								
							}*/
						}
					}
				}
				
				if ($xmlForm->isValid($formData)) 
				{
					$logger->debug('Le formulaire est valide!');
					/*if(isset($formData['upload']))
					{
						//$upload = new Zend_File_Transfer();
						try
						{
							$files = new Zend_File_Transfer(); 
							$files->addFiles($formData['upload'][0]); 
							$files->addValidator('MaxSize', 2000); 
							//$files->addValidator('MimeType', 'gif'); // mime type 
							if (!$files->isValid()) { 
							    throw new Exception("File does not fit our needs!!"); 
							} 
							else
							{
								echo" oui";
							}
					
							try { 
							    $files->receive('C:\\'); 
							} catch (Zend_File_Transfer_Exception $ex) { 
							    // Files not uploaded or other problems 
							} 
						}catch (Zend_File_Transfer_Exception $ex) { 
							    // Files not uploaded or other problems 
							} 
						
											$upload->receive();
						// Retourne toutes les informations connues sur le fichier
						$files = $upload->getFileInfo();
						Zend_debug::dump($files);
						foreach ($files as $file => $info) {
						    // Fichier uploadé ?
							Zend_debug::dump($upload->isUploaded($file));
						    if (!$upload->isUploaded($file)) {
						        print "Pourquoi n'avez-vous pas uploadé ce fichier ?";
						        continue;
						    }

						    // Les validateurs sont-ils OK ?
						    if (!$upload->isValid($file)) {
						        print "Désolémais $file ne correspond à ce que nous attendons";
						        continue;
						    }
						}

						//$upload->receive();
					}//
					//die();
					*/
					
					// Traitement des validateurs
                                        /*
                                         * Laurent Pouyet 01/06/2011 date Traitement
                                         */
                                        $this->DateValidatorTraitement($xmlForm, $formData,'mysql');
					//Zend_debug::dump($formData);
					$logger->debug('[XMLFORMCONTROLLER]: Traitement de la prévalidation');
					
					if ($xmlForm->hasSqlPreval($actionCliquee)) 
					{
						// ------------------------------------
						// 		PREVALIDATION SQL 
						// ------------------------------------
						$logger->debug('[XMLFORMCONTROLLER]: [XmlformController->displayAction] on est censé executer du sql de prévalidation...');
						
						$outXmlCtx = $xmlForm->executePrevalidate($actionCliquee);
						$codeRetourPreval = $outXmlCtx->getCodeRetourAsString();
						//$codeRetourPreval = 3; // pour débugguage
						
						$crt = new AppCodeRetour();
						$cr = $crt->find($codeRetourPreval)->current();



						if ($cr instanceof AppCodeRetourRow) {

							$infoMbox = new MboxDebug(MboxDebug::TYPE_INFO, 'Analyse du code retour de prévalidation');
							$infoMbox->addLine( 'Code retour prévalidation = ' . (string)$codeRetourPreval)
									->addLine( 'Libellé code retour = ' . Util::decodeString($cr->libelle))
									->addLine( 'Type code retour = ' . $cr->getCodeRetourType()->id)
									->addLine( 'Libellé type code retour = ' . Util::decodeString($cr->getCodeRetourType()->libelle))
									->addLine( 'Description type code retour = ' .  Util::decodeString($cr->getCodeRetourType()->description))
									->render();
							
							if ($cr->isValid()) {
								// OK ne rien faire
								$prevalIsOk = true;
								
							} else if ($cr->isWarning()) {
								$prevalIsOk = true;

								// TODO mettre le message dans un array de warning messages
								$outXmlCtx->saveWarningMessage();
								
							} else if ($cr->isError()) {
								$logger->debug('Echec validation : Le message d\'erreur vaut : ' . Util::var_dump2string($outXmlCtx->getErrorMessage()));
                /*30/11/2023
                * APOSES repasser date format francais
                */
                $this->DateValidatorTraitement($xmlForm, $formData, 'default');
								// TODO mettre le message en session
								$outXmlCtx->saveErrorMessage();

							} else {
								// TODO : gérer exception personnalisée ?
								throw new Exception('[XmlformController->displayAction] TypeCodeRetourInconnuException');
							}
							
						} else {
							// TODO : gérer exception personnalisée ?
							throw new Exception('[XmlformController->displayAction] CodeRetourInconnuException');
						}
						
					} 
					else
					{

						$action = (string)$xmlForm->hasSpecifiquePreval($actionCliquee);
						// A CHANGER !!!
						$this->logger->debug("[XMLFORMCONTROLLER]: A passé dans préval");
						$action = $xmlForm->hasSpecifiquePreval($actionCliquee);
						if(!empty($action))
						{
							
							if($action == "commande")
							{
								$objMonetaire = $session->ObjMonetaire;

								//$pro_id = 1;

								$db = Zend_Db_Table_Abstract::getDefaultAdapter();
								$config = $db->getConfig();
								$bddEcommerce = $config["dbnameecommerce"];
								$requete = "SELECT pro_id FROM `".$bddEcommerce."`.produit WHERE pro_libelle_court='simulation';";
								
								$result = $db->fetchAll($requete);
								$pro_id = $result[0]['pro_id'];
								$objMonetaire->setIdProduit($pro_id);
								$prevalIsOk = $objMonetaire->commanderProduit();
								//$prevalIsOk = true;
								if(!$prevalIsOk)
								{
									throw new Exception('[XmlformController->displayAction] Impossible de commander le produit');
								}
							}
						}
						else
						{
							// Pas de prévalidation, on peut passer à la validation
							$prevalIsOk = true;
						}

					}
					
					$logger->debug('[XMLFORMCONTROLLER]: Traitement de la validation');
					
					
					// ------------------------------------
					// 			VALIDATION SQL
					// ------------------------------------
					if ($prevalIsOk) {
					
						if ($xmlForm->hasSqlVal($actionCliquee)) 
						{
							$logger->debug('[XMLFORMCONTROLLER]: on est censé executer du sql de validation...');
							$outXmlCtx = $xmlForm->executeValidate($actionCliquee);
							$codeRetourVal = $outXmlCtx->getCodeRetourAsString();
							//$codeRetourVal = 3; // pour débugguage
							
							$crt = new AppCodeRetour();
							$cr = $crt->find($codeRetourVal)->current();
							
							$actionToDo = $xmlForm->hasSpecifiqueVal($actionCliquee);
							if(!empty($actionToDo))
							{
								if($actionToDo == 'facture')
								{
									$objMonetaire = $session->ObjMonetaire;
									$valIsOk = $objMonetaire->facturerProduit();
									//$valIsOk = true;
									if(!$valIsOk)
									{
										throw new Exception('[XmlformController->displayAction] Impossible de facturer le produit');
									}
								}
							}
							
							if ($cr instanceof AppCodeRetourRow) {
								
								$infoMbox = new MboxDebug(MboxDebug::TYPE_INFO, 'Analyse du code retour de validation');
								$infoMbox->addLine( 'Code retour validation = ' . (string)$codeRetourVal)
										->addLine( 'Libellé code retour = ' . $cr->libelle)
										->addLine( 'Type code retour = ' . $cr->getCodeRetourType()->id)
										->addLine( 'Libellé type code retour = ' . $cr->getCodeRetourType()->libelle)
										->addLine( 'Description type code retour = ' . $cr->getCodeRetourType()->description)
										->render();
								
		//						Zend_Debug::dump($crt, "crt : ");
		//						Zend_Debug::dump($cr, "cr : ");
		
								// -------------------------------------------------
								//
								//	DISPATCHING : TEST CODE RETOUR 
								//
								//	OK ? on passe à l'écran suivant
								//	NOK ? on reste sur l'écran et on affiche le message d'erreur
								//	WARN ? on passe à l'écran suivant et on affiche le message de warning
								//
								// -------------------------------------------------
								
								if ($cr->isValid()) 
								{
									//$xmlForm->addDecorator()
									if ($xmlForm->isPopupEdition()) 
									{
										$logger->debug('[XMLFORMCONTROLLER]: Il s agit d une popup on va donc fermer');									
										// Le layout sera mis au courant que c'est une édition par popup, et qu'il faut fermer la popup et rafraichir le parent
										$this->view->closePopupAndRefreshParent = true;
										$actionCliquee = $this->getActionCliquee($xmlForm->submitButtonPrefix);
										$valeurAction = ContextsManager::getInstance()->getRequest()->getParam($xmlForm->submitButtonPrefix.$actionCliquee);
										$this->view->modeSuppression = false;
                                        if ($session->specific) { /** popup pour page specific **/
                                            $this->view->specific = true;
                                            $session->specific = 3; /** passage a 3 pour unset **/
                                           }    
                                        if(strtolower($valeurAction) == 'supprimer')
                                        {
                                        	$logger->debug('SUPPRESSION');
                                        	$this->view->modeSuppression = true;
                                    	}	
									} else 
									{
									
										$logger->debug('[XMLFORMCONTROLLER]: type code retour = 1, tout est ok, il faut passer à l\'écran n+1');
										$this->_dispatchNext($xmlForm);
									}
									
								} else if ($cr->isWarning()) {
									//Zend_Debug::dump($outXmlCtx->getWarningMessage(), 'Le message de warning vaut : ');
									
									// mise en session pour récupération dans écran n+1
									$outXmlCtx->saveWarningMessage();
									
									$this->_dispatchNext($xmlForm);
		
								} else if ($cr->isError()) {
                                                                    /*01/06/2011
                                                                     * Laurent Pouyet repasser date format francais
                                                                     */
                                                                        $this->DateValidatorTraitement($xmlForm, $formData, 'default');
									// TODO mettre le message en session
									$logger->debug('[XMLFORMCONTROLLER]: type code retour = 2, tout est KO, il faut rester sur l\'écran et afficher le message d\'erreur');
									//Zend_Debug::dump($outXmlCtx->getErrorMessage(), 'Le message d\'erreur vaut : ');
		
									$outXmlCtx->saveErrorMessage();
									 
								} else {
									// TODO : gérer exception personnalisée ?
									throw new Exception('[XmlformController->displayAction] TypeCodeRetourInconnuException');
								}
								
							} else {
								// TODO : gérer exception personnalisée ?
								throw new Exception('[XmlformController->displayAction] CodeRetourInconnuException');
							} // if ($cr instanceof AppCodeRetourRow)
							
						} 
						else 
						{
							/*
							$noVal = $xmlForm->hasNoVal($actionCliquee);
							if($noVal != "suivant")
							{
								throw new Exception('[XmlformController->displayAction] ValidationSqlNotFoundException');
							}
							else
							{
								$this->_dispatchNext($xmlForm);
							}*/
						} // if ($xmlForm->hasSqlVal($actionCliquee))
						
					} 
					else
					{
						// La prévalidation a échoué, on ne fait rien
					}

				}
				else 
				{ 
					$logger->debug('[XMLFORMCONTROLLER]: Le formulaire n\'est pas valide!');//Zend_debug::dump($formData);die();
					//OK ne rien faire
					//$xmlForm->populate($formData); // Semble inutile ?
					//Zend_Debug::dump($xmlForm->getMessages(), 'Les messages : ');
					
					// Pas la peine de passer les messages à la vue, car elle aura le form, donc getMessages() sera disponible.
				} // if ($xmlForm->isValid($formData))
			}
			else 
			{
				// Le formulaire n'a pas été posté
				
				// TODO : valeurs par défaut ?
			}
			
			$this->view->form = $xmlForm;

			//$this->debugViewRenderer($this->_helper->viewRenderer);
		}
        if ($session->specific >= 3) /** Laurent Pouyet 25/07/11 indique a la popup qu'elle est sur une page specifique **/
            unset($session->specific);
        else
            $session->specific += 1; /** passage de specific a 2 => rappel que l'on était sur une page specific (specific [1] => popup générique [2] => action popup [3] ) )**/
	}
	
	
	function preDispatch() {
		//$logger = Zend_Registry::get("logger");
		//$logger->debug('preDispatch() est appelé<br />');
	}
	
	function postDispatch() {
		//$logger = Zend_Registry::get("logger");
		//$logger->debug('postDispatch() est appelé<br />');
	}
	
	/**
	 * Méthode s'occupant de dispatcher vers l'écran suivant.
	 * (Annulé à terme) Cet écran peut être : 
	 * 	statique : ie déjà défini dans le xmlForm courant
	 * 	dynamique : ie Il faut appeler l'ordonnanceur
	 * 16/09/2008 : l'identifiant de l'écran est récupéré par appel à un bouchon de BPM
	 */
	private function _dispatchNext($xmlForm) {
            /*Laurent Pouyet 07/06/2011*/
        $res = BPM_noeudSuivant();
        if ($res['next'])
            $this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, $res['index']);
        else
            $this->getHelper('redirector')->gotoContextAndExit($res['index']);
    }
	
	/**
	 * Parcourt les données postées pour retrouver le submit sur lequel on a cliqué
	 * Boucle sur $_POST et prend le paramêtre commençant par "submit" : ex : "submitSauver" -> renverra "Sauver"
	 * 
	 * On part du principe que les submit ont un nom commençant par 'submit'
	 */
	private function getActionCliquee($submitButtonPrefix) 
	{
		$lepost= ContextsManager::getInstance()->getLiveRequest()->getParams();
		//Zend_debug::dump($lepost);die();
		foreach ($lepost as $paramName => $paramValue) 
		{
			$pos = strpos($paramName, $submitButtonPrefix);
			
			//$logger->debug( $paramName . ' + ' . $submitButtonPrefix . ' => ' . $pos . '<br />');

			//if ($this->startswith($paramName, 'submit')) {
			if ($pos > -1) {
				//$logger->debug('on a trouvé un paramêtre submit posté : l\'action est :');
				//$logger->debug('ceci est laction : ' . substr($paramName, strlen($submitButtonPrefix))); 
				return substr($paramName, strlen($submitButtonPrefix)); 
			}
		}
		
	}
	
	/**
	 * execute le SQL associé à l'action cliquée.
	 */
	private function executeSubmit($submitClique) {
		
		
	} 
	
	public function debugViewRenderer($viewHelper) {
		Zend_Debug::dump('Information de débuggage sur l\'objet $controller->_helper->viewRenderer : ');		
		Zend_Debug::dump($viewHelper->getViewScript(), 'getViewScript() : ');
		//Zend_Debug::dump($viewHelper->getFrontController());
		//Zend_Debug::dump($viewHelper->getInflector());
		Zend_Debug::dump($viewHelper->getModule() ,'getModule : ');
		Zend_Debug::dump($viewHelper->getModuleDirectory() ,'getModuleDirectory : ');
		Zend_Debug::dump($viewHelper->getNeverController() ,'getNeverController : ');
		Zend_Debug::dump($viewHelper->getNeverRender() ,'getNeverRender : ');
		Zend_Debug::dump($viewHelper->getNoController() ,'getNoController : ');
		Zend_Debug::dump($viewHelper->getNoRender() ,'getNoRender : ');
		Zend_Debug::dump($viewHelper->getResponseSegment() ,'getResponseSegment : ');
		Zend_Debug::dump($viewHelper->getScriptAction() ,'getScriptAction : ');
		Zend_Debug::dump($viewHelper->getViewBasePathSpec() ,'getViewBasePathSpec : ');
		Zend_Debug::dump($viewHelper->getViewScript() ,'getViewScript : ');
		Zend_Debug::dump($viewHelper->getViewScriptPathNoControllerSpec() ,'getViewScriptPathNoControllerSpec : ');
		Zend_Debug::dump($viewHelper->getViewScriptPathSpec() ,'getViewScriptPathSpec : ');
		Zend_Debug::dump($viewHelper->getViewSuffix() ,'getViewSuffix : ');
	}
	
	private function QAS_specifique_verification()
	{
		// Vérification de l'adresse postée :
		REQUIRE_ONCE( "../application/classes/QAS/qaddress.inc" );
		$control_command = ContextsManager::getInstance()->getLiveRequest()->getParam(CONTROL_COMMAND);
		$logger = Zend_Registry::get('logger');
		switch( $control_command )
		{
			case CONTROL_VERIFY  : require( "../application/classes/QAS/verify.inc" ); break;

			default :
				$logger->crit('QAS : appel à une méthode autre que celle prévue : "'.$control_command.'" au lieu de "'.CONTROL_VERIFY.'"');
				return false;
		}
		
		if (strtolower($result->sVerifyLevel) == "none")
			$sErrorInfo = "Adresse non trouvée";
		elseif(strtolower($result->sVerifyLevel) == "interactionrequired")
			$sErrorInfo = "Vérifiez l'exactitude de votre adresse.";
		
		
		if(strpos($sErrorInfo,"Data set cannot be used")!==false)
			$sErrorInfo = "Ce pays ne peut être utilisé. Veuillez en choisir un autre.";
		
		if(empty($sErrorInfo) && !$bGoFinalPage)
			$sErrorInfo = "Adresse non trouvée";
		
		$array['sDataId'] = $sDataId ;
		$array['sCountryName'] = $sCountryName;
		$array['asUserInput'] = $asUserInput ;
		$array['asOriginalInput']= $asOriginalInput;
		$array['asMonikers'] = $asMonikers;
		$array['sErrorInfo'] = $sErrorInfo;
		$array['asPreviews'] = $asPreviews;
		$array['asLines'] = $asLines;
		$array['bGoFinalPage'] = $bGoFinalPage;
		//$array['result'] = $result;	
		$array['asPostcodes'] = $asPostcodes;
		$array['asAddress'] = $asAddress;
		$array['sVerifyLevel'] = $result->sVerifyLevel;	

		return $array;
	}
        
        private function DateValidatorTraitement(&$xmlForm, &$formData, $format) {
        foreach ($xmlForm->xmlConfig->user->formConfig->elements as $cle => $element) {
            if (!empty($element->options->validators)) {
                foreach ($element->options->validators as $validators) {
                    if (strtoupper($validators->validator) == "DATE") {
                        //if(isset($_POST[$cle]))
                        //{
                        //Zend_debug::dump($element);
                        if (!empty($formData[$cle])) {
                            $jour = 2; $mois = 1; $annee = 0;
                            // Y-a-t-il des slashes ou des tirets ?
                            $local = Zend_Registry::get('Zend_Locale');
                            $lang = $local->getOrder();
                            foreach ($lang as $key => $value)
                                if ($value == 1) {
                                    $lang = $key;
                                    break;
                                }
                             if ($lang == 'fr' || $lang=='fr_FR') {
                                 $jour = 0; $mois = 1; $annee = 2;
                             }
                            $str = str_replace("/", "", $formData[$cle], $count);
                            if ($count == 2) {
                                $arrayDate = explode("/", $formData[$cle]);
                            } else {
                                $str = str_replace("-", "", $formData[$cle], $count);
                                if ($count == 2) {
                                    $arrayDate = explode("-", $formData[$cle]);
                                }
                            }
                            $changeDateElement = $xmlForm->getElement($cle);
                            /* Laurent Pouyet transforme les date au format yyyy/mm/dd pour mysql  transforme au format dd/mm/yyyy quand lang bootstrap = fr*/
                             if ($format == 'mysql' && ($lang == 'fr' || $lang=='fr_FR'))
                                 $xmlForm->getElement($cle)->setValue($arrayDate[$annee] . "-" . $arrayDate[$mois] . "-" . $arrayDate[$jour]);
                             elseif ($format == 'default' && ($lang == 'fr' || $lang=='fr_FR'))
                                 $xmlForm->getElement($cle)->setValue($arrayDate[$jour] . "-" . $arrayDate[$mois] . "-" . $arrayDate[$annee]);
                            /*if ($format == 'US')
                                $xmlForm->getElement($cle)->setValue($arrayDate[2] . "-" . $arrayDate[1] . "-" . $arrayDate[0]);
                            else if ($format == 'FR')
                                $xmlForm->getElement($cle)->setValue($arrayDate[0] . "-" . $arrayDate[1] . "-" . $arrayDate[2]);*/
                        }
                        //}
                    }
                }
            }
        }
    }
	
}			
