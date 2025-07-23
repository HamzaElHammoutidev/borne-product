<?php

require_once 'Zend/Controller/Action.php';
require_once 'Zend/Config/Ini.php';

class EmjpmController extends Zend_Controller_Action { 
	

public function urlemjpmAction() {
	
		$configPath = realpath(dirname(__FILE__) . '/../config.ini');
		$config = new Zend_Config_Ini($configPath, 'emjpmApiSection');
   
		$redirectUri = $config->api->emjpm->redirectUri;
		$Url = $config->api->emjpm->Url;
		$clientId = $config->api->emjpm->clientId;
		$authorizationUrl =$config->api->emjpm->authorizationUrl;
				
		$session  =Zend_Registry::get('session');
		$uri      ="redirect_uri=".$redirectUri;
		$url      =	$authorizationUrl."?client_id=".$clientId."&";	
		$url_final = $url.$uri ;

		$this->_helper->redirector->goToUrl($url_final);
	

}

public function apiautoriseAction()
{
    $session = Zend_Registry::get('session');
    $db = Zend_Db_Table_Abstract::getDefaultAdapter();

    $code = $this->_getParam('code');
    $fkclient = $session->ClientId;	
    $x_type = 'e-mjpm';

    // Vérifiez si l'entrée avec fkclient existe déjà
    $stmt = $db->prepare("SELECT id FROM api_tokens WHERE fkclient = ? and xType = 'e-mjpm'");
    $stmt->execute([$fkclient]);
    $exists = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($exists) { // Si elle existe, mettez à jour
        $stmt = $db->prepare("UPDATE api_tokens SET codeacces = ?, xType = ? WHERE fkclient = ? and xType = 'e-mjpm'");
        $result = $stmt->execute([$code, $x_type, $fkclient]);

        if ($result) {
            echo "Mise à jour réussie!";
		
	    $this->update();
        
		} else {
            echo "Erreur lors de la mise à jour.";
        }
    } else { // Sinon, insérez une nouvelle entrée
        $stmt = $db->prepare("INSERT INTO api_tokens (fkclient, codeacces, xType) VALUES (?, ?, ?)");
        $result = $stmt->execute([$fkclient, $code, $x_type]);

        if ($result) {
        //    echo "Insertion réussie!";
		     $this->createToken($code,$fkclient);

		$this->update();
			 
        } else {
        //    echo "Erreur lors de l'insertion.";
        }
    }
	
	

   		$xmlfin = base64_encode(urlencode('TRANS:/act_Autorisation_eMjpm'));
		$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
}


public function dispatch($action)
{
    if ($action === 'apimesuresAction') {
        $status = $this->_getParam('status');
        $this->apimesuresAction($status);
    } else {
        parent::dispatch($action);
    }
}


public function update()
{
	
	
		$configPath = realpath(dirname(__FILE__) . '/../config.ini');
		$config = new Zend_Config_Ini($configPath, 'emjpmApiSection');
   
		$Url = $config->api->emjpm->Url;
		$status = 'en_attente';
	
	
	
		$token = '';
		$refreshToken = '';
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$fkclient=$session->ClientId;
		$fkdossier =0;
		$userid =$session->UserId;

		// $fkclient=1;
		$sql = 'SELECT * from api_tokens
				WHERE xType ="e-mjpm" and fkclient='.$fkclient;
		
        $tokens = $db->query($sql)->fetchAll();
		
		if( count($tokens) ==1 ){
		
		foreach ($tokens as $tok) {
		$token = $tok['access_token'];
		$refreshToken = $tok['refresh_token'];
		$codeClient  =$tok['codeacces'];
		}
		
	
    $url = $Url.'?status=' . $status;
	
    $headers = array(
        'Authorization: Bearer ' . $token
    );

    $response = $this->makeRequest($url, $headers);
    $mesures = json_decode($response, true);

					if (isset($mesures['error']) && $mesures['error'] == 'invalid_token') {
						// Rafraîchir le token
						$token = $this->refreshToken($refreshToken,$fkclient);
						$headers = array(
							'Authorization: Bearer ' . $token
						);
						
						$response = $this->makeRequest($url, $headers);
						$mesures = json_decode($response, true);
					}
					
					
							  foreach ($mesures['mesures'] as $mesure) {
																		
									   try {
									$stmt = $db->prepare("CALL PS_EmjpmMesures_Create_Val(:userid,:formname,:actionname,:fkClient, :fkDossier, :xStatut, :fkIdExterne,
									:code_postal, :ville, :annee_naissance, :date_nomination, :date_fin_mesure, :numero_dossier,
									:numero_rg, :antenne_id, :latitude, :longitude, :pays, :lieu_vie, :type_etablissement,
									:civilite, :cause_sortie, :date_premier_mesure, :date_protection_en_cours, :resultat_revision, :topImportee)");
									$stmt->bindValue(':userid', $userid, PDO::PARAM_INT);
									$stmt->bindValue(':formname', 'PS_EmjpmMesures_Create_Val' , PDO::PARAM_STR); 
									$stmt->bindValue(':actionname', 'PS_EmjpmMesures_Create_Val' , PDO::PARAM_STR); 
									$stmt->bindValue(':fkClient', $fkclient, PDO::PARAM_INT);
									$stmt->bindValue(':fkDossier', $fkdossier, PDO::PARAM_INT);
									$stmt->bindValue(':xStatut', 'en_attente', PDO::PARAM_STR); 
									$stmt->bindValue(':fkIdExterne', $mesure['id'], PDO::PARAM_INT);
									$stmt->bindValue(':code_postal', $mesure['code_postal'], PDO::PARAM_STR);
									$stmt->bindValue(':ville', $mesure['ville'], PDO::PARAM_STR);
									$stmt->bindValue(':annee_naissance', $mesure['annee_naissance'], PDO::PARAM_INT);
									$stmt->bindValue(':date_nomination', $mesure['date_nomination'], PDO::PARAM_STR);
									$stmt->bindValue(':date_fin_mesure', $mesure['date_fin_mesure'], PDO::PARAM_STR);
									$stmt->bindValue(':numero_dossier', $mesure['numero_dossier'], PDO::PARAM_STR);
									$stmt->bindValue(':numero_rg', $mesure['numero_rg'], PDO::PARAM_STR);
									$stmt->bindValue(':antenne_id', NULL, PDO::PARAM_NULL);
									$stmt->bindValue(':latitude', $mesure['latitude'], PDO::PARAM_STR);
									$stmt->bindValue(':longitude', $mesure['longitude'], PDO::PARAM_STR);
									$stmt->bindValue(':pays', $mesure['pays'], PDO::PARAM_STR);
									$stmt->bindValue(':lieu_vie', $mesure['lieu_vie'], PDO::PARAM_STR);
									$stmt->bindValue(':type_etablissement', $mesure['type_etablissement'], PDO::PARAM_STR);
									$stmt->bindValue(':civilite', $mesure['civilite'], PDO::PARAM_STR);
									$stmt->bindValue(':cause_sortie', $mesure['cause_sortie'], PDO::PARAM_STR);
									$stmt->bindValue(':date_premier_mesure', $mesure['date_premier_mesure'], PDO::PARAM_STR);
									$stmt->bindValue(':date_protection_en_cours', $mesure['date_protection_en_cours'], PDO::PARAM_STR);
									$stmt->bindValue(':resultat_revision', $mesure['resultat_revision'], PDO::PARAM_STR);
									$stmt->bindValue(':topImportee', true, PDO::PARAM_BOOL);

									$stmt->execute();

									echo "La procédure stockée a été exécutée avec succès pour la mesure " . $mesure['id'] . "<br>";
								} catch (Exception $e) {
									echo 'Erreur lors de l\'exécution de la procédure stockée : ' . $e->getMessage() . "<br>";
								}
								
								
										if (isset($mesure['etats'])) {
										
										// 1. Supprimer tous les états pour le client spécifique
											try {
												$db->query("DELETE FROM emjpm_etats WHERE fkIdMesExterne =".$mesure['id']);
												echo "Les états précédents ont été supprimés avec succès.<br>";
											} catch (Exception $e) {
												echo 'Erreur lors de la suppression des états : ' . $e->getMessage() . "<br>";
											}
											
											foreach ($mesure['etats'] as $etat) {
												try {
													$stmt = $db->prepare("CALL PS_EmjpmEtats_Create_Val(:userid,:formname,:actionname,:p_fkClient, :p_fkDossier, :p_fkIdMesExterne, :p_date_changement_etat,
														:p_nature_mesure, :p_champ_mesure, :p_lieu_vie, :p_code_postal, :p_ville, :p_pays, :p_type_etablissement)");
													$stmt->bindValue(':userid', $userid, PDO::PARAM_INT);
													$stmt->bindValue(':formname', 'PS_EmjpmEtats_Create_Val' , PDO::PARAM_STR); 
													$stmt->bindValue(':actionname', 'PS_EmjpmEtats_Create_Val' , PDO::PARAM_STR); 
													$stmt->bindValue(':p_fkClient', $fkclient, PDO::PARAM_INT);
													$stmt->bindValue(':p_fkDossier', $fkdossier, PDO::PARAM_INT); // Ajustez si nécessaire
													$stmt->bindValue(':p_fkIdMesExterne', $mesure['id'], PDO::PARAM_INT);
													$stmt->bindValue(':p_date_changement_etat', $etat['date_changement_etat'], PDO::PARAM_STR);
													$stmt->bindValue(':p_nature_mesure', $etat['nature_mesure'], PDO::PARAM_STR);
													$stmt->bindValue(':p_champ_mesure', $etat['champ_mesure'], PDO::PARAM_STR);
													$stmt->bindValue(':p_lieu_vie', $etat['lieu_vie'], PDO::PARAM_STR);
													$stmt->bindValue(':p_code_postal', $etat['code_postal'], PDO::PARAM_STR);
													$stmt->bindValue(':p_ville', $etat['ville'], PDO::PARAM_STR);
													$stmt->bindValue(':p_pays', $etat['pays'], PDO::PARAM_STR);
													$stmt->bindValue(':p_type_etablissement', $etat['type_etablissement'], PDO::PARAM_STR);

													$stmt->execute();

													echo "La procédure stockée PS_EmjpmEtats_Create_Val a été exécutée avec succès pour l'état.<br>";
												} catch (Exception $e) {
													echo 'Erreur lors de l\'exécution de la procédure stockée PS_EmjpmEtats_Create_Val : ' . $e->getMessage() . "<br>";
												}
											}
										}
										
										
										
									    if (isset($mesure['ressources'])){
														
														// Étape 1 : Supprimer les ressources existantes pour ce fkClient et cette mesure
														try {
															$db->query("DELETE FROM emjpm_ressources WHERE fkIdMesExterne =". $mesure['id']);
															echo "Les ressources existantes ont été supprimées avec succès.<br>";
														} catch (Exception $e) {
															echo 'Erreur lors de la suppression des ressources existantes : ' . $e->getMessage() . "<br>";
														}
														
														// Étape 2 : Insérer les nouvelles ressources
														foreach ($mesure['ressources'] as $ressource) {
	
														   $prestations_sociales = $ressource['prestations_sociales'];
															if (is_array($prestations_sociales)) {
																$prestations_sociales = implode(', ', $prestations_sociales);
															}
															
															
																													
															
															try {
																$stmt = $db->prepare("CALL PS_EmjpmRessources_Create_Val(:userid,:formname,:actionname,:fkClient, :fkDossier, :fkIdMesExterne, :annee, :niveau_ressource, :prestations_sociales)");
																$stmt->bindValue(':userid', $userid, PDO::PARAM_INT);
																$stmt->bindValue(':formname', 'PS_EmjpmRessources_Create_Val' , PDO::PARAM_STR); 
																$stmt->bindValue(':actionname', 'PS_EmjpmRessources_Create_Val' , PDO::PARAM_STR); 
																$stmt->bindValue(':fkClient', $fkclient, PDO::PARAM_INT);
																$stmt->bindValue(':fkDossier', $fkdossier, PDO::PARAM_INT);
																$stmt->bindValue(':fkIdMesExterne', $mesure['id'], PDO::PARAM_INT);
																$stmt->bindValue(':annee', $ressource['annee'], PDO::PARAM_STR);
																$stmt->bindValue(':niveau_ressource', $ressource['niveau_ressource'], PDO::PARAM_STR);
																$stmt->bindValue(':prestations_sociales', $prestations_sociales, PDO::PARAM_STR);
      
																$stmt->execute();
																echo "La ressource a été insérée avec succès.<br>";
															} catch (Exception $e) {
																echo 'Erreur lors de l\'insertion de la ressource : ' . $e->getMessage() . "<br>";
															}
														}
													}

									echo "<hr>";
								}
					
					}else{
					//	echo 'faut generer le token';							
							$token = $this->createToken($codeClient,$fkclient);
					}
}

public function rafraichirAction()
 { 

		$token = '';
		$refreshToken = '';
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$fkclient=$session->ClientId;
		$fkdossier =0;
		$userid =$session->UserId;
		
		
		$configPath = realpath(dirname(__FILE__) . '/../config.ini');
		$config = new Zend_Config_Ini($configPath, 'emjpmApiSection');
   
		$Url = $config->api->emjpm->Url;
		$status = 'en_attente';
		
		
		// $fkclient=1;
		$sql = 'SELECT * from api_tokens
				WHERE xType ="e-mjpm" and fkclient='.$fkclient;
		
        $tokens = $db->query($sql)->fetchAll();
		
		if( count($tokens) ==1 ){
		
		foreach ($tokens as $tok) {
		$token = $tok['access_token'];
		$refreshToken = $tok['refresh_token'];
		$codeClient  =$tok['codeacces'];
		}
		

	
    $url = $Url.'?status=' . $status;
		
    $headers = array(
        'Authorization: Bearer ' . $token
    );

    $response = $this->makeRequest($url, $headers);
    $mesures = json_decode($response, true);

					if (isset($mesures['error']) && $mesures['error'] == 'invalid_token') {
						// Rafraîchir le token
						$token = $this->refreshToken($refreshToken,$fkclient);
						$headers = array(
							'Authorization: Bearer ' . $token
						);
						
						$response = $this->makeRequest($url, $headers);
						$mesures = json_decode($response, true);
					}
					
					
							  foreach ($mesures['mesures'] as $mesure) {
																		
									   try {
									$stmt = $db->prepare("CALL PS_EmjpmMesures_Create_Val(:userid,:formname,:actionname,:fkClient, :fkDossier, :xStatut, :fkIdExterne,
									:code_postal, :ville, :annee_naissance, :date_nomination, :date_fin_mesure, :numero_dossier,
									:numero_rg, :antenne_id, :latitude, :longitude, :pays, :lieu_vie, :type_etablissement,
									:civilite, :cause_sortie, :date_premier_mesure, :date_protection_en_cours, :resultat_revision, :topImportee)");
									
									$stmt->bindValue(':userid', $userid, PDO::PARAM_INT);	
									$stmt->bindValue(':formname', 'PS_EmjpmMesures_Create_Val' , PDO::PARAM_STR); 
									$stmt->bindValue(':actionname', 'PS_EmjpmMesures_Create_Val' , PDO::PARAM_STR); 
									$stmt->bindValue(':fkClient', $fkclient, PDO::PARAM_INT);
									$stmt->bindValue(':fkDossier', $fkdossier, PDO::PARAM_INT);
									$stmt->bindValue(':xStatut', 'en_attente' , PDO::PARAM_STR); 
									$stmt->bindValue(':fkIdExterne', $mesure['id'], PDO::PARAM_INT);
									$stmt->bindValue(':code_postal', $mesure['code_postal'], PDO::PARAM_STR);
									$stmt->bindValue(':ville', $mesure['ville'], PDO::PARAM_STR);
									$stmt->bindValue(':annee_naissance', $mesure['annee_naissance'], PDO::PARAM_INT);
									$stmt->bindValue(':date_nomination', $mesure['date_nomination'], PDO::PARAM_STR);
									$stmt->bindValue(':date_fin_mesure', $mesure['date_fin_mesure'], PDO::PARAM_STR);
									$stmt->bindValue(':numero_dossier', $mesure['numero_dossier'], PDO::PARAM_STR);
									$stmt->bindValue(':numero_rg', $mesure['numero_rg'], PDO::PARAM_STR);
									$stmt->bindValue(':antenne_id', NULL, PDO::PARAM_NULL); // Ajustez cette valeur si nécessaire
									$stmt->bindValue(':latitude', $mesure['latitude'], PDO::PARAM_STR);
									$stmt->bindValue(':longitude', $mesure['longitude'], PDO::PARAM_STR);
									$stmt->bindValue(':pays', $mesure['pays'], PDO::PARAM_STR);
									$stmt->bindValue(':lieu_vie', $mesure['lieu_vie'], PDO::PARAM_STR);
									$stmt->bindValue(':type_etablissement', $mesure['type_etablissement'], PDO::PARAM_STR);
									$stmt->bindValue(':civilite', $mesure['civilite'], PDO::PARAM_STR);
									$stmt->bindValue(':cause_sortie', $mesure['cause_sortie'], PDO::PARAM_STR);
									$stmt->bindValue(':date_premier_mesure', $mesure['date_premier_mesure'], PDO::PARAM_STR);
									$stmt->bindValue(':date_protection_en_cours', $mesure['date_protection_en_cours'], PDO::PARAM_STR);
									$stmt->bindValue(':resultat_revision', $mesure['resultat_revision'], PDO::PARAM_STR);
									$stmt->bindValue(':topImportee', true, PDO::PARAM_BOOL);

									$stmt->execute();

									echo "La procédure stockée a été exécutée avec succès pour la mesure " . $mesure['id'] . "<br>";
								} catch (Exception $e) {
									echo 'Erreur lors de l\'exécution de la procédure stockée : ' . $e->getMessage() . "<br>";
								}
								
								
										if (isset($mesure['etats'])) {
										
										// 1. Supprimer tous les états pour le client spécifique
											try {
												$db->query("DELETE FROM emjpm_etats WHERE fkIdMesExterne =".$mesure['id']);
												echo "Les états précédents ont été supprimés avec succès.<br>";
											} catch (Exception $e) {
												echo 'Erreur lors de la suppression des états : ' . $e->getMessage() . "<br>";
											}
											
											foreach ($mesure['etats'] as $etat) {
												try {
													$stmt = $db->prepare("CALL PS_EmjpmEtats_Create_Val(:userid,:formname,:actionname,:p_fkClient, :p_fkDossier, :p_fkIdMesExterne, :p_date_changement_etat,
														:p_nature_mesure, :p_champ_mesure, :p_lieu_vie, :p_code_postal, :p_ville, :p_pays, :p_type_etablissement)");
													$stmt->bindValue(':userid', $userid, PDO::PARAM_INT);
													$stmt->bindValue(':formname', 'PS_EmjpmEtats_Create_Val' , PDO::PARAM_STR); 
													$stmt->bindValue(':actionname', 'PS_EmjpmEtats_Create_Val' , PDO::PARAM_STR); 													
													$stmt->bindValue(':p_fkClient', $fkclient, PDO::PARAM_INT);
													$stmt->bindValue(':p_fkDossier', $fkdossier, PDO::PARAM_INT); // Ajustez si nécessaire
													$stmt->bindValue(':p_fkIdMesExterne', $mesure['id'], PDO::PARAM_INT);
													$stmt->bindValue(':p_date_changement_etat', $etat['date_changement_etat'], PDO::PARAM_STR);
													$stmt->bindValue(':p_nature_mesure', $etat['nature_mesure'], PDO::PARAM_STR);
													$stmt->bindValue(':p_champ_mesure', $etat['champ_mesure'], PDO::PARAM_STR);
													$stmt->bindValue(':p_lieu_vie', $etat['lieu_vie'], PDO::PARAM_STR);
													$stmt->bindValue(':p_code_postal', $etat['code_postal'], PDO::PARAM_STR);
													$stmt->bindValue(':p_ville', $etat['ville'], PDO::PARAM_STR);
													$stmt->bindValue(':p_pays', $etat['pays'], PDO::PARAM_STR);
													$stmt->bindValue(':p_type_etablissement', $etat['type_etablissement'], PDO::PARAM_STR);

													$stmt->execute();

													echo "La procédure stockée PS_EmjpmEtats_Create_Val a été exécutée avec succès pour l'état.<br>";
												} catch (Exception $e) {
													echo 'Erreur lors de l\'exécution de la procédure stockée PS_EmjpmEtats_Create_Val : ' . $e->getMessage() . "<br>";
												}
											}
										}
										
										
										
									    if (isset($mesure['ressources'])){
														
														// Étape 1 : Supprimer les ressources existantes pour ce fkClient et cette mesure
														try {
															$db->query("DELETE FROM emjpm_ressources WHERE fkIdMesExterne =". $mesure['id']);
															echo "Les ressources existantes ont été supprimées avec succès.<br>";
														} catch (Exception $e) {
															echo 'Erreur lors de la suppression des ressources existantes : ' . $e->getMessage() . "<br>";
														}
														
														// Étape 2 : Insérer les nouvelles ressources
														foreach ($mesure['ressources'] as $ressource) {
	
														   $prestations_sociales = $ressource['prestations_sociales'];
															if (is_array($prestations_sociales)) {
																$prestations_sociales = implode(', ', $prestations_sociales);
															}
															
															
																													
															// Insérer la ressource ici
															try {
																$stmt = $db->prepare("CALL PS_EmjpmRessources_Create_Val(:userid,:formname,:actionname,:fkClient, :fkDossier, :fkIdMesExterne, :annee, :niveau_ressource, :prestations_sociales)");
																$stmt->bindValue(':userid', $userid, PDO::PARAM_INT);														
																$stmt->bindValue(':formname', 'PS_EmjpmRessources_Create_Val' , PDO::PARAM_STR); 
																$stmt->bindValue(':actionname', 'PS_EmjpmRessources_Create_Val' , PDO::PARAM_STR);        														   
															    $stmt->bindValue(':fkClient', $fkclient, PDO::PARAM_INT);
																$stmt->bindValue(':fkDossier', $fkdossier, PDO::PARAM_INT);
																$stmt->bindValue(':fkIdMesExterne', $mesure['id'], PDO::PARAM_INT);
																$stmt->bindValue(':annee', $ressource['annee'], PDO::PARAM_STR);
																$stmt->bindValue(':niveau_ressource', $ressource['niveau_ressource'], PDO::PARAM_STR);
																$stmt->bindValue(':prestations_sociales', $prestations_sociales, PDO::PARAM_STR);
      
																$stmt->execute();
																echo "La ressource a été insérée avec succès.<br>";
															} catch (Exception $e) {
																echo 'Erreur lors de l\'insertion de la ressource : ' . $e->getMessage() . "<br>";
															}
														}
													}

									echo "<hr>";
								}
					
					}else{
					//	echo 'faut generer le token';							
							$token = $this->createToken($codeClient,$fkclient);
					}
		$xmlfin = base64_encode(urlencode('TRANS:/act_ApieMPJM_Liste'));
		$this->getHelper('redirector')->gotoSimpleAndExit('index', 'index', null, array("xml" => $xmlfin));
}

public function apimesuresAction($status  ) {
	
		$configPath = realpath(dirname(__FILE__) . '/../config.ini');
		$config = new Zend_Config_Ini($configPath, 'emjpmApiSection');
   
		$Url = $config->api->emjpm->Url;
	

		$token = '';
		$refreshToken = '';
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		$fkclient=$session->ClientId;
		// $fkclient=1;
		$sql = 'SELECT * from api_tokens
				WHERE xType ="e-mjpm" and fkclient='.$fkclient;
		
        $tokens = $db->query($sql)->fetchAll();
		
		if( count($tokens) ==1 ){
		
		foreach ($tokens as $tok) {
		$token = $tok['access_token'];
		$refreshToken = $tok['refresh_token'];
		$codeClient  =$tok['codeacces'];
		}
		
    $url = $Url.'?status=' . $status;

    $headers = array(
        'Authorization: Bearer ' . $token
    );

    $response = $this->makeRequest($url, $headers);
    $mesures = json_decode($response, true);

					if (isset($mesures['error']) && $mesures['error'] == 'invalid_token') {
						// Rafraîchir le token
						$token = $this->refreshToken($refreshToken,$fkclient);
						$headers = array(
							'Authorization: Bearer ' . $token
						);
						
						$response = $this->makeRequest($url, $headers);
						$mesures = json_decode($response, true);
					}
					
							  foreach ($mesures['mesures'] as $mesure) {
									echo "<strong>ID de la mesure:</strong> " . $mesure['id'] . "<br>";
									echo "<strong>Code postal:</strong> " . $mesure['code_postal'] . "<br>";
									echo "<strong>Ville:</strong> " . $mesure['ville'] . "<br>";
									echo "<strong>Année de naissance:</strong> " . $mesure['annee_naissance'] . "<br>";
									echo "<strong>Date de nomination:</strong> " . $mesure['date_nomination'] . "<br>";
									echo "<strong>Date fin de mesure:</strong> " . $mesure['date_fin_mesure'] . "<br>";
									echo "<strong>Numéro de dossier:</strong> " . $mesure['numero_dossier'] . "<br>";
									echo "<strong>Numéro RG:</strong> " . $mesure['numero_rg'] . "<br>";
									echo "<strong>Latitude:</strong> " . $mesure['latitude'] . "<br>";
									echo "<strong>Longitude:</strong> " . $mesure['longitude'] . "<br>";
									echo "<strong>Pays:</strong> " . $mesure['pays'] . "<br>";
									echo "<strong>Lieu de vie:</strong> " . $mesure['lieu_vie'] . "<br>";
									echo "<strong>Type établissement:</strong> " . $mesure['type_etablissement'] . "<br>";
									echo "<strong>Civilité:</strong> " . $mesure['civilite'] . "<br>";
									echo "<strong>Cause sortie:</strong> " . $mesure['cause_sortie'] . "<br>";
									echo "<strong>Date première mesure:</strong> " . $mesure['date_premier_mesure'] . "<br>";
									echo "<strong>Date protection en cours:</strong> " . $mesure['date_protection_en_cours'] . "<br>";
									echo "<strong>Résultat révision:</strong> " . $mesure['resultat_revision'] . "<br>";
									
									if (isset($mesure['etats']) && is_array($mesure['etats'])) {
										echo "<br><strong>--- Détails des états ---</strong><br>";
										foreach ($mesure['etats'] as $etat) {
											echo "<strong>Date changement d'état:</strong> " . $etat['date_changement_etat'] . "<br>";
											echo "<strong>Nature mesure:</strong> " . $etat['nature_mesure'] . "<br>";
											echo "<strong>Champ mesure:</strong> " . $etat['champ_mesure'] . "<br>";
											echo "<strong>Lieu de vie:</strong> " . $etat['lieu_vie'] . "<br>";
											echo "<strong>Code postal:</strong> " . $etat['code_postal'] . "<br>";
											echo "<strong>Ville:</strong> " . $etat['ville'] . "<br>";
											echo "<strong>Pays:</strong> " . $etat['pays'] . "<br>";
											echo "<strong>Type établissement:</strong> " . $etat['type_etablissement'] . "<br>";
										}
									}

									if (isset($mesure['ressources']) && is_array($mesure['ressources'])) {
										echo "<br><strong>--- Détails des ressources ---</strong><br>";
										foreach ($mesure['ressources'] as $ressource) {
											echo "<strong>Année:</strong> " . $ressource['annee'] . "<br>";
											echo "<strong>Niveau ressource:</strong> " . $ressource['niveau_ressource'] . "<br>";
											if (isset($ressource['prestations_sociales']) && is_array($ressource['prestations_sociales'])) {
												echo "<strong>Prestations sociales:</strong> " . implode(', ', $ressource['prestations_sociales']) . "<br>";
											}
										}
									}

									echo "<hr>";
								}
					
					}else{
					//	echo 'faut generer le token';
						
					//	traitement a faire ici  
					
							
							$token = $this->createToken($codeClient,$fkclient);
						
					}

                     die('ici');
		}

	private function makeRequest($url, $headers) {
		$ch = curl_init();
		curl_setopt($ch, CURLOPT_URL, $url);
		curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
		curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
		$response = curl_exec($ch);

		if(curl_errno($ch)) {
			// En cas d'erreur lors de l'exécution de cURL, l'afficher
			echo 'Erreur cURL : ' . curl_error($ch);
		}

		curl_close($ch);
		return $response;
	}
	
	
	private function createToken($codeClient,$fkclient){
		
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		
	
		$configPath = realpath(dirname(__FILE__) . '/../config.ini');
		$config = new Zend_Config_Ini($configPath, 'emjpmApiSection');
   
		$clientSecret = $config->api->emjpm->clientSecret;
		$clientId = $config->api->emjpm->clientId;
		$redirectUri = $config->api->emjpm->redirectUri;
		$refreshUrl = $config->api->emjpm->refreshUrl;
	

		$clientId = $clientId; 
		$clientSecret = $clientSecret;
		
		$redirectUri = $redirectUri; 
		$grantType = 'authorization_code';



	    $url = $refreshUrl;
    
    $postData = http_build_query(array(
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'client_secret' => $clientSecret,
        'code' => $codeClient,
        'grant_type' => $grantType
    ));

    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
    curl_setopt($ch, CURLOPT_POST, 1);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $postData);
    curl_setopt($ch, CURLOPT_HTTPHEADER, array('Content-Type: application/x-www-form-urlencoded'));
    
    $response = curl_exec($ch);
    $data = json_decode($response, true);
    curl_close($ch);
	
  

    if (isset($data['access_token'])) {
		
		
		
		$requete = "UPDATE api_tokens SET access_token = ?, refresh_token = ?, date_maj = NOW() WHERE xType ='e-mjpm' and fkclient = ?";

		$nouveauAccessToken = $data['access_token'];
		$nouveauRefreshToken = $data['refresh_token'];
		$valeurFkclient = $fkclient;

		$stmt = $db->prepare($requete);
		$result = $stmt->execute([$nouveauAccessToken, $nouveauRefreshToken, $valeurFkclient]);

		if($result) {
		//	echo 'Mise à jour effectuée avec succès !';
		} else {
		//	echo 'Erreur lors de la mise à jour.';
		}

		
		
		
        return $data['access_token'];
    } else {
        // Gestion d'erreur
		
        die('Erreur lors du création du token');
    }
		
	}

	private function refreshToken($refreshToken,$fkclient) {
		
		$session=Zend_Registry::get('session');
		$db = Zend_Db_Table_Abstract::getDefaultAdapter();
		
		  
		 $configPath = realpath(dirname(__FILE__) . '/../config.ini');
		$config = new Zend_Config_Ini($configPath, 'emjpmApiSection');
   
		$clientSecret = $config->api->emjpm->clientSecret;
		$clientId = $config->api->emjpm->clientId;
		$redirectUri = $config->api->emjpm->redirectUri;
		$refreshUrl = $config->api->emjpm->refreshUrl;
		
		
			$clientId     =     $clientId; 
			$clientSecret =     $clientSecret;
			$redirectUri  =     $redirectUri; 
			$grantType    =     'refresh_token';



	    $refreshUrl = $refreshUrl;
    
    $postData = http_build_query(array(
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'client_secret' => $clientSecret,
        'refresh_token' => $refreshToken,
        'grant_type' => $grantType
    ));

    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $refreshUrl);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
    curl_setopt($ch, CURLOPT_POST, 1);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $postData);
    curl_setopt($ch, CURLOPT_HTTPHEADER, array('Content-Type: application/x-www-form-urlencoded'));
    
    $response = curl_exec($ch);
    $data = json_decode($response, true);
    curl_close($ch);
	
     //  print_r( $response);
	


    if (isset($data['access_token'])) {
		
		
		
		$requete = "UPDATE api_tokens SET access_token = ?, refresh_token = ?, date_maj = NOW() WHERE fkclient = ?";

		$nouveauAccessToken = $data['access_token'];
		$nouveauRefreshToken = $data['refresh_token'];
		$valeurFkclient = $fkclient;

		$stmt = $db->prepare($requete);
		$result = $stmt->execute([$nouveauAccessToken, $nouveauRefreshToken, $valeurFkclient]);

		if($result) {
		//	echo 'Mise à jour effectuée avec succès !';
		} else {
		//	echo 'Erreur lors de la mise à jour.';
		}

		
		
		
        return $data['access_token'];
    } else {
        // Gestion d'erreur
		
        die('Erreur lors du rafraîchissement du token');
    }
	
	}



}

?>
