<?php

/**
 * QasverificationController
 * 
 * @author
 * @version 
 */

require_once 'Zend/Controller/Action.php';
require('../application/classes/QAS/constants.inc');

class QasverificationController extends Zend_Controller_Action {
	/**
	 * The default action - show the home page
	 */
	public function indexAction() 
	{
		$session = Zend_Registry::get('session');
		//Zend_debug::dump($session->nomFormulaire);die;
		$array_QAS = $session->arrayQAS;
		
		$valider = ContextsManager::getInstance()->getLiveRequest()->getParam("valider_retourQAS");
		$annuler = ContextsManager::getInstance()->getLiveRequest()->getParam("annuler_retourQAS");
		
		if(!empty($valider))
		{
			// Y-a-t'il des champs à mettre à jour ?
			$choixListeRadio = ContextsManager::getInstance()->getLiveRequest()->getParam(MONIKER);
			$adresseValidate = ContextsManager::getInstance()->getLiveRequest()->getParam('adresseValidate');
			
			if(!empty($choixListeRadio))
			{
				$i = 0;
				foreach( $array_QAS['asMonikers'] as $sMoniker )
				{
					if($sMoniker == $choixListeRadio)
					{
						$adresseEtVille = $array_QAS['asPreviews'][ $i ];
						
						$codePostal = $array_QAS['asPostcodes'][$i];
					}
					$i++;
				}
				if(!empty($adresseEtVille) && !empty($codePostal))
				{
					$nouveauQAS = array();
					//list($adresse,$ville) = explode(", ",$adresseEtVille);
					$explodeAdresse= explode(", ",$adresseEtVille);
					$count = count($explodeAdresse);
					$explodeAdresse[$count-1]=$codePostal." ".$explodeAdresse[$count-1];
				}
			}
			elseif($adresseValidate)
			{
				$explodeAdresse = explode("|",$adresseValidate);
				$count = count($explodeAdresse);
				if($explodeAdresse[$count-1]=="")
				{
					unset($explodeAdresse[$count-1]);
				}
			}	
			$nouveauQAS = $this->gereRetourQAS($explodeAdresse,$array_QAS);
			
			$lastIndex = ContextsManager::getInstance()->getCurrentContext()->lastIndex() - 1;
			ContextsManager::getInstance()->getCurrentContext()->get($lastIndex)->setParam(USER_INPUT,$nouveauQAS);	
		}
		elseif (!empty($annuler))
		{
			$restoreQAS = $array_QAS["asUserInput"];
			$lastIndex = ContextsManager::getInstance()->getCurrentContext()->lastIndex() - 1;
			ContextsManager::getInstance()->getCurrentContext()->get($lastIndex)->setParam(USER_INPUT,$restoreQAS);
			
		}
		
		if(!empty($valider) || !empty($annuler))
		{
			$lastIndex = ContextsManager::getInstance()->getCurrentContext()->lastIndex() - 1;
			$popupEdition = ContextsManager::getInstance()->getRequest()->getParam(base64_encode('popupEdition'));
			if(!empty($popupEdition))
			{
				ContextsManager::getInstance()->getCurrentContext()->get($lastIndex)->setParam(base64_encode('popupEdition'),base64_encode('true'));
				//$lastIndex = $lastIndex + 1;
			}
			//var_dump($lastIndex);die;
			$allParams = ContextsManager::getInstance()->getCurrentContext()->get($lastIndex)->getParams();
			$submitQAS = 'submit_QAS_verify_';
			foreach($allParams AS $cle=>$value)
			{
				if(strpos($cle, $submitQAS)!== false)
				{
					ContextsManager::getInstance()->getCurrentContext()->get($lastIndex)->setParam($cle,null);
				}
			}
			
			
			$nomFormulaireOuvrant = $session->nomFormulaire;
			if(!empty($nomFormulaireOuvrant))
			{
				ContextsManager::getInstance()->getCurrentContext()->get($lastIndex)->setParam('nomFormulaireOuvrant',$nomFormulaireOuvrant);
			}
			
			$this->getHelper('redirector')->gotoContextAndExit($lastIndex);

		}

		$this->view->sDataId = $array_QAS['sDataId'];
		$this->view->sCountryName = $array_QAS['sCountryName'];
		$this->view->asUserInput = $array_QAS['asUserInput'];
		$this->view->asOriginalInput = $array_QAS['asOriginalInput'];
		$this->view->asMonikers = $array_QAS['asMonikers'];
		$this->view->sErrorInfo = $array_QAS['sErrorInfo'];
		$this->view->asPreviews = $array_QAS['asPreviews'];
		$this->view->asLines = $array_QAS['asLines'];
		$this->view->bGoFinalPage = $array_QAS['bGoFinalPage'];
		$this->view->result = $array_QAS['result'];	
		$this->view->asAddress = $array_QAS['asAddress'];
		$this->view->sVerifyLevel = $array_QAS['sVerifyLevel'];
		$this->view->asPostcodes = $array_QAS['asPostcodes'];
		//Zend_debug::dump($array_QAS);die;
		$this->_helper->layout->setLayout('confirmationqas');
	}

	private function gereRetourQAS($explodeAdresse,$array_QAS)
	{
		$logger = Zend_Registry::get("logger");
		$taille_initiale = count($array_QAS["asUserInput"])-1;
		$nouveauQAS = array();
		for($i=0;$i<$taille_initiale;$i++)
		{
			$nouveauQAS[$i] = "";
		}
		
		$taille_nouvelle = count($explodeAdresse);
		
		$CpEtVille = $explodeAdresse[$taille_nouvelle-1];
		
		for($i=$taille_nouvelle-2;$i>=0;$i--)
		{
			$ajout = 0;
			for($j=$taille_initiale-3;$j>=0;$j--)
			{
				if(!empty($array_QAS["asUserInput"][$j]) && $nouveauQAS[$j]=="")
				{
					$nouveauQAS[$j] = $explodeAdresse[$i];
					$ajout = 1;
					break;
				}
			}
			if($ajout == 0)
			{
				echo $explodeAdresse[$i];
				
				for($j=0;$j<$taille_initiale-2;$j++)
				{
					if($nouveauQAS[$j]=="")
					{
						$nouveauQAS[$j] = $explodeAdresse[$i];
						break;
					}
				}
			}
		}
		//Zend_debug::dump($nouveauQAS);die;
		$adresse = $explodeAdresse[0];
		$explodeCpEtVille = explode(" ",$CpEtVille);
		$codePostal = $explodeCpEtVille[0];
		unset($explodeCpEtVille[0]);
		$ville = implode(' ', $explodeCpEtVille);
		$logger->debug("la Ville est : ".$ville);
		$logger->debug("Le CP est : ".$codePostal);
		$nouveauQAS[$taille_initiale-2] = $codePostal;
		$nouveauQAS[$taille_initiale-1] = $ville;

		for($j=0;$j<$taille_initiale-2;$j++)
		{
			if(!empty($array_QAS["asUserInput"][$j]) && $nouveauQAS[$j]=="")
			{
				$nouveauQAS[$j] = $array_QAS["asUserInput"][$j];
			}
		}
		
		// Comparaison des deux premiers champs, sujets à problèmes (porte 2 , apt 1, ...)
		if($taille_initiale == 6)
		{
			
			$champ1 = strtolower($nouveauQAS[0]);
			$champ2 = strtolower($nouveauQAS[1]);
			$champ1 = str_replace("apt"  ,  "appartement"  , $champ1);
			$champ2 = str_replace("apt"  ,  "appartement"  , $champ2);
			$champ1 = str_replace("bat"  ,  "batiment"  , $champ1);
			$champ2 = str_replace("bat"  ,  "batiment"  , $champ2);
			$explode1 = explode($champ1,$champ2);
			$explode2 = explode($champ2,$champ1);
			
			if(!is_null($explode1[1]) || !is_null($explode2[1]))
			{
				
				$nouveauQAS[0] = $nouveauQAS[1];
				$nouveauQAS[1] = "";
			}
			
		}
		
		return $nouveauQAS;
	}
}