<?php

require_once 'Zend/Controller/Action.php';
require_once 'Spreadsheet/Excel/Writer.php';

class xlsController extends Zend_Controller_Action 
{
	/**
	 * Action d'index
	 */
	 private function strip_html_chars($string) {
	 
		// GBA 2011-03-17 Rustine Bug Jasper (ne restitue pas la taille de la police d�finie dans le texte html. On contourne cela par un replace des tailles � l enregistrement puis � l inverse a la restitution
		$search = array("&nbsp;");
		$replace = array(" ");
		return strip_tags(str_ireplace($search, $replace, $string));
	 
	 }
	 
	public function indexAction() 
	{
			$this->_helper->layout->disableLayout();
			 $this->_helper->viewRenderer->setNoRender(true);
		    $session = Zend_Registry::get('session');
			$logger = Zend_Registry::get("logger");
    	  //  $appDir = Zend_Registry::get("appDir");
			
			
			$id = $this->_getParam('id', 0);
			$form = $this->_getParam('form', 0);
			$titre = $this->_getParam('titre', 0);
			$xmlForm = new GenericXmlForm($form, 'localhost');
			//chargement des champs textes (notamment les listes)
			//$xmlForm->alimenteChampsTexte(true) ; 
			
			$xpath = $xmlForm->xmlFormConfigSql->xpath("defaultValues/champsTexte/defautValue[@for='".$id."' and @liste='liste']") ; 
			$defautValue = $xpath[0] ;
			$idliste =(string) $defautValue->liste ;
			$sql = $defautValue->sql;			
			$res = $xmlForm->executeSqlQuery($sql) ; 

			
			if( isset( $session->ClientId) ){	
				$workbook = new Spreadsheet_Excel_Writer();
				// permet de retirer la limite du nombre de caract�res � 255 par cellule
				$workbook->setVersion(8); 
				//Definition du style de l'entete du tableau
				$styleheader = array('Color' => 'white', 'FgColor' => 'black');
				$formatheader = $workbook->addformat($styleheader);
				$formatheader->settextwrap();
				//definition du style du corps 
				$stylecorps = array("Color" => 'black') ; 
				$styleMoney = array("Color" => 'black', "NumFormat" => '### ### ##0.00€');
				$format = $workbook->addformat($stylecorps) ;
				$format->settextwrap();
				$formatMoney = $workbook->addformat($styleMoney); 
				//ligne suivante � changer, Moche...//
				$workbook->setTempDir($session->ClientId.'/xls');
				
				//Titre du fichier excel
				//$titre = $session->xlsDonnees['titre'] ; 
				//unset($session->xlsDonnees['titre']) ; 
				
				//Envoi au book Excel
				$workbook->send($titre.".xls");
				//On cr�e une feuille excel
				$worksheet = $workbook->addWorksheet();
				//taille des colonne de 0 � 20 ici (modifiable selon les besoins futurs)
				$worksheet->setColumn(0, 20, 20); 
				
				$ligne = 1 ; 
				$colonne = 0 ; 
				//boucle de remplissage 
				while($entree = mysqli_fetch_array($res,MYSQLI_ASSOC)) {
					unset($entree['ACTION_FORM']) ; unset($entree['META_NAVIGATION']) ; unset($entree['META_NAVIGATION_UPDATE']) ;unset($entree['META_NAVIGATION_DELETE']) ;unset($entree['META_NAVIGATION_DOWNLOAD']) ; unset($entree['ICON_ACTION']) ; unset($entree['CSS_STYLE']) ; unset($entree['CSS_CLASS']); unset($entree['INFO_BULLE']) ; unset($entree[$idliste]) ; 
					foreach($entree as $key=>$donnee ){
						//Gestion des colonnes multiples
						$entetes = explode("|", self::strip_html_chars($key));  
						$celluleMultiple = explode("|", self::strip_html_chars($donnee));
						$i = 0 ;
						$logger->debug("Test xls !") ;
				
						foreach($entetes as $entete){
							if(preg_match("/[0-9]/", $celluleMultiple[$i]) && preg_match("/[-.,]/", $celluleMultiple[$i]) && !preg_match("/[a-zA-Z]/", $celluleMultiple[$i])){
								$celluleMultiple[$i] = str_replace(" ", "", $celluleMultiple[$i]);
								$worksheet->write(0,$colonne, utf8_decode($entete),$formatheader) ; //A revoir car g�n�re � l'ouverture de Excel un message "risque de perte de donn�es". Ceci vient du fait que l'on �crase plusieurs fois la m�me cellule
								$worksheet->write($ligne,$colonne, utf8_decode($celluleMultiple[$i]),$formatMoney) ;
							}else{
								$worksheet->write(0,$colonne, utf8_decode($entete),$formatheader) ; //A revoir car g�n�re � l'ouverture de Excel un message "risque de perte de donn�es". Ceci vient du fait que l'on �crase plusieurs fois la m�me cellule
								$worksheet->write($ligne,$colonne, utf8_decode($celluleMultiple[$i]),$format) ;
							}
							$i++ ; 
							$colonne++ ; 
						}
					}
					
					$colonne = 0 ; 
					$ligne++ ; 
				}
				$workbook->close();
// Cette fonction n'existe pas et ne devrait pas comme expliqu� dans les commentaires de la fonction close : This method should always be the last one to be called on every workbook. 
//				$workbook->sendFile();
			}		
	}
		
}


	
?>
