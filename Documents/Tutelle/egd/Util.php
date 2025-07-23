<?php

/**
 * Classe utilitaire de méthodes statiques;
 */
class Util {
	
	/**
	 * Implémentation de la function starswith en php
	 * http://sunfox.org/blog/2007/03/21/startswith-et-endswith-en-php/
	 */
	static function startswith($chaine, $startswith) 
	{
		return $startswith === $chaine or strpos($chaine, $startswith) === 0;
	}
	
	/**
	 * Implémentation de la function endswith en php
	 * http://sunfox.org/blog/2007/03/21/startswith-et-endswith-en-php/
	 */
	static function endswith($chaine, $endswith) {
	    return $endswith === $chaine or strpos(strrev($chaine), strrev($endswith)) === 0;
	}

	/**
	 * Permet de récupérer une string avec le bon encodage.
	 * L'encodage de la page HTML étant UTF-8, il faut que la string soit convertie en UTF'8
	 * Cependant, deux étapes sont nécessaires pour obtenir le bon résultat
	 * 1Â°/ traduction du string en ISO 8859-1 avec caractères spéciaux HTML encodés en & -> &amp;
	 * 2Â°/ traduction en UTF-8, et decode des caractères spéciaux &amp; -> &
	 * car sinon, zend réencode une deuxième fois :
	 * On passe au select les options suivantes :
	 * Française -> il affichera dans le code source :Fran&ccedil;se
	 * Si on n'encode pas puis decode, on lui passe :
	 * Fran&ccedil;se -> il affichera : Fran&amp;ccedil;se !!!
	 */
	 static function decodeString($string) {
		return html_entity_decode(htmlentities($string,ENT_QUOTES,'ISO-8859-1'),ENT_QUOTES,'UTF-8');
	}
	
	/**
	 * Permet d'obetnir la représentation d'un objet sous forme de string.
	 * Méthode inspirée de Zend_Debug::dump($var)
	 * Créée pour permettre la journalisation de l'état d'un objet dans un fichier de log.
	 * @param $object
	 * @return string : le var_dump() de l'objet sous forme de string.
	 */
	 static function var_dump2string($object) {
		ob_start();
        var_dump($object);
        $output = ob_get_clean();
        return $output;
	}
	
}
