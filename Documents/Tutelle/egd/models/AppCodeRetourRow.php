<?php
/*
 * Created on 11 août 2008
 *
 */

class AppCodeRetourRow extends Zend_Db_Table_Row_Abstract
{
    	 
	/**
     * Valeur de code retour OK.
     */
    const _CODE_RETOUR_OK_VALUE = 1;

	/**
     * Valeur de code retour KO avec message d'erreur.
     */
    const _CODE_RETOUR_ERROR_VALUE = 2;

	/**
     * Valeur de code retour OK mais avec message de warning.
     */
    const _CODE_RETOUR_WARNING_VALUE = 3;
    
	//----------------------------------------------------------------
	//
	//				FONCTIONS LIÉES AU MODELE
	//
	//----------------------------------------------------------------
	

    public function getCodeRetourType() {
		return $this->findParentRow('AppCodeRetourType');
	}
	

	//----------------------------------------------------------------
	//
	//				FONCTIONS PERSONNALIÉES
	//
	//----------------------------------------------------------------
	
	/**
	 * Renvoie true si le code de retour correspond au code de la "famille OK"
	 * @return bool
	 */
	public function isValid() {
		return $this->isWhat(self::_CODE_RETOUR_OK_VALUE);
	}
	
	/**
	 * Renvoie true si le code de retour correspond au code de la "famille WARN"
	 * @return bool
	 */
	public function isWarning() {
		return $this->isWhat(self::_CODE_RETOUR_WARNING_VALUE);
	}
	
	/**
	 * Renvoie true si le code de retour correspond au code de la "famille KO"
	 * @return bool
	 */
	public function isError() {
		return $this->isWhat(self::_CODE_RETOUR_ERROR_VALUE);
	}
	
	/**
	 * Permet de tester de façon générique si le code retour correspond à la valeur escomptée.
	 * @return bool
	 */
	private function isWhat($valueExpected) {
		
		$logger = Zend_Registry::get("logger");
		$logger->debug('[AppCodeRetourRow->isWhat] code Retour vaut : ' . $this->code_id . '<br />');
		$logger->debug('[AppCodeRetourRow->isWhat] type du code Retour vaut : ' . $this->getCodeRetourType()->id . '<br />');
		$logger->debug('[AppCodeRetourRow->isWhat] valeur à laquelle on compare vaut : ' . $valueExpected . '<br />');
		
		$codeRetourValue = $this->getCodeRetourType()->id;
		//$codeRetourValue = 3;									// pour débugguage
		
		if ($codeRetourValue == $valueExpected) {
			return true;
		}
		return false;
		
//		$crt = new AppCodeRetour();
//		$cr = $crt->find($codeRetour)->current();
//		
//		if ($cr instanceof AppCodeRetourRow) {
//			$logger->debug('Nous avons récupéré une ligne de la table APP_CODE_RETOUR<br />');
//			$logger->debug('On récupère le type de ce code retour : <br />');
//
//			$logger->debug('Code retour = ' . $codeRetour . '<br />');
//			$logger->debug('Libellé code retour = ' . $cr->libelle . '<br />');
//			$logger->debug('Type code retour = ' . $cr->getCodeRetourType()->id . '<br />');
//			$logger->debug('Libellé type code retour = ' . $cr->getCodeRetourType()->libelle . '<br />');
//			$logger->debug('Description type code retour = ' . $cr->getCodeRetourType()->description . '<br />');


//		} else {
//			$logger->debug('<div class="mboxError">Temporaire TODO : new CodeRetourInconnuException<div><br />');
//			// new CodeRetourInvalideException
//		}
	}
	
}
