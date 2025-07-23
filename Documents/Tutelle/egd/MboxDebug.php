<?php

/**
 * Classe représentant un objet de débuggage avec
 * un titre, et une ou des lignes de messages.
 * Pouvant être affiché vers le html, ou vers le logger. (méthode render())
 */
class MboxDebug {

	const TYPE_INFO = 1;
	const TYPE_DEBUG = 2;
	const TYPE_ERROR = 3;
	 
	var $lines = array();
	
	var $type;
	
	/**
	 * Le titre de la message box.
	 */
	var $title;
	
	public function __construct($type, $title = null) {
		$this->type = $type;
		
		if (isset($title) && !empty($title)) {
			$this->title = $title;
		}
		
		return $this; // pour chaîner
	}
	
	/**
	 * vers le html
	 * et/ou vers le logger
	 */
	public function render() {
		
		$registry = Zend_Registry::getInstance();
		$configDebug = $registry->get('configDebug');
		
		$logger = Zend_Registry::get("logger");
    	
		//---------------------------
		//	RENDU VERS HTML
		//---------------------------
		if ($configDebug->mboxDebug->activerVersHtml == 1) {
			echo '<div class="mbox ';
			if ($this->type == self::TYPE_INFO) {
				echo 'mboxInfo';
			} else if ($this->type == self::TYPE_DEBUG) {
				echo 'mboxInfo';
			} else if ($this->type == self::TYPE_ERROR) {
				echo 'mboxError';
			}
			echo '">';
			
			//---------------------
			// 	TITRE
			//---------------------
			if (isset($this->title) && !empty($this->title)) {
				echo '<h3>' . $this->title . '</h3><br />'; 
			}
	
			foreach ($this->lines as $line) {
				echo $line . '<br />';
			}
			echo '</div>';
		}

		//---------------------------
		//	RENDU VERS LOGGER
		//---------------------------
		if ($configDebug->mboxDebug->activerVersLogger == 1) {
			$type = "-------Mbox de type ";
			if ($this->type == self::TYPE_INFO) {
				$type .= 'mboxInfo';
			} else if ($this->type == self::TYPE_DEBUG) {
				$type .= 'mboxDebug';
			} else if ($this->type == self::TYPE_ERROR) {
				$type .= 'mboxError';
			}
			$logger->debug($type . "---------");
			
			//---------------------
			// 	TITRE
			//---------------------
			if (isset($this->title) && !empty($this->title)) {
				$logger->debug("titre : " . $this->title); 
			}
	
			foreach ($this->lines as $line) {
				$logger->debug($line);
			}
			$logger->debug("-------Fin de Mbox-------");
		}	
	}
	
	public function addLine($line) {
		//Zend_Debug::dump($line);
		$this->lines[] = $line;
		return $this;
	}
	
	public function setTitle($title) {
		if (isset($title) && !empty($title)) {
			$this->title = $title;
		}
		return $this;
	}
	
}
						
//echo '<div class="mbox mboxInfo">';
//echo 'Code retour prévalidation = ' . $codeRetourPreval . '<br />';
//echo 'Libellé code retour = ' . $cr->libelle . '<br />';
//echo 'Type code retour = ' . $cr->getCodeRetourType()->id . '<br />';
//echo 'Libellé type code retour = ' . $cr->getCodeRetourType()->libelle . '<br />';
//echo 'Description type code retour = ' . $cr->getCodeRetourType()->description . '<br />';
//echo '</div>';
