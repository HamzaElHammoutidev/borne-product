<?php
/*
 * Created on 8 juil. 08
 *
 * To change the template for this generated file go to
 * Window - Preferences - PHPeclipse - PHP - Code Templates
 */

class AppCodeRetour extends Zend_Db_Table
{
    protected $_name = 'app_code_retour';
    protected $_primary = 'code_id'; // Ce n'est pas la vraie clé primaire, mais l'id unique du code retour
	protected $_rowClass = 'AppCodeRetourRow';
	
	protected $_referenceMap = array(
		'App_code_retour_type' => array(
			'columns' => 'fk_code_retour_type_id',
			'refTableClass' => 'AppCodeRetourType',
			'refColumns' => 'id'
		)
	);
}
