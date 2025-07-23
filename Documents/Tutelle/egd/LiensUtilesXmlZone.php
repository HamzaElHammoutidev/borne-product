<?php
class LiensUtilesXmlZone {
	
	var $xmlPath;
	
	/**
	 * Le flux xml représentant la config
	 */
	var $fluxXml;
	
	var $xmlElement;

	// TODO : pourra être factorisé dans une classe parente : GenericXmlZone ?? 
	// Pb : avec formulaire, car doit aussi extends Zend_Form ?
	public function __construct($xmlPath) {		
		$this->xmlPath = $xmlPath;
		
		// Lit un fichier, et le place dans une chaîne
		$handle = fopen($xmlPath, "r");
		$xmlstr = fread($handle, filesize($xmlPath));
		fclose($handle);
		
		$this->fluxXml = $xmlstr;
		
		$this->xmlElement = new SimpleXMLElement($xmlstr);
	}
	
	
	public function render() {
		
		$rendu = '<h2>' . $this->xmlElement->titre . '</h2>';
		
		$rendu .= '<ul>';
		foreach ($this->xmlElement->liens->children() as $lienUtile) {

			$rendu .= LiensUtilesXmlZone::doLien($lienUtile[href], $lienUtile[libelle]);
		}
		$rendu .= '</ul>';
		return $rendu;
		
	}
	
	static function doLien($lienHref, $libelleLien) {
		return '<li><a href="' . $lienHref . '">' . $libelleLien . '</a></li>';
	}

}
