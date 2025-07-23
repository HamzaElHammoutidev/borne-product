-- phpMyAdmin SQL Dump
-- version 2.11.6
-- http://www.phpmyadmin.net
--
-- Serveur: localhost
-- Généré le : Mar 30 Décembre 2008 à 10:10
-- Version du serveur: 5.0.51
-- Version de PHP: 5.2.6

SET SQL_MODE="NO_AUTO_VALUE_ON_ZERO";

--
-- Base de données: `test`
--

-- --------------------------------------------------------

--
-- Structure de la table `app_code_retour`
--

DROP TABLE IF EXISTS `app_code_retour`;
CREATE TABLE IF NOT EXISTS `app_code_retour` (
  `id` int(11) NOT NULL auto_increment,
  `code_id` varchar(20) collate utf8_unicode_ci NOT NULL,
  `libelle` varchar(2000) collate utf8_unicode_ci NOT NULL,
  `fk_code_retour_type_id` int(11) NOT NULL,
  PRIMARY KEY  (`id`),
  UNIQUE KEY `code_id` (`code_id`),
  KEY `fk_code_retour_type_id` (`fk_code_retour_type_id`)
) ENGINE=InnoDB  DEFAULT CHARSET=utf8 COLLATE=utf8_unicode_ci AUTO_INCREMENT=8 ;

--
-- Contenu de la table `app_code_retour`
--

INSERT INTO `app_code_retour` (`id`, `code_id`, `libelle`, `fk_code_retour_type_id`) VALUES
(1, '001', 'Tout va bien, on peut continuer', 1),
(2, '002', 'Erreur SQL lors de la prévalidation : veuillez choisir une nationalité', 2),
(4, '003', 'Erreur SQL lors de la validation : veuillez choisir une nationalité', 2),
(5, '004', 'Erreur SQL : l''id de dossier passé ne correspond à aucun dossier', 2),
(6, '005', 'Erreur SQL : l''id de dossier passé correspond à plusieurs dossiers', 2),
(7, '006', 'Erreur SQL : l''id de dossier est obligatoire', 2);

-- --------------------------------------------------------

--
-- Structure de la table `app_code_retour_type`
--

DROP TABLE IF EXISTS `app_code_retour_type`;
CREATE TABLE IF NOT EXISTS `app_code_retour_type` (
  `id` int(11) NOT NULL auto_increment,
  `libelle` varchar(2000) collate utf8_unicode_ci NOT NULL,
  `description` varchar(2000) collate utf8_unicode_ci default NULL,
  PRIMARY KEY  (`id`)
) ENGINE=InnoDB  DEFAULT CHARSET=utf8 COLLATE=utf8_unicode_ci AUTO_INCREMENT=3 ;

--
-- Contenu de la table `app_code_retour_type`
--

INSERT INTO `app_code_retour_type` (`id`, `libelle`, `description`) VALUES
(1, 'Famille OK', 'Ce type de code retour indique que l''application va passer à l''écran n+1 sans message d''erreur'),
(2, 'Famille NOK', 'Ce type de code retour indique que l''application ne va pas passer à l''écran n+1, et afficher un message d''erreur sur l''écran courant');

-- --------------------------------------------------------

--
-- Structure de la table `nav_ecran`
--

DROP TABLE IF EXISTS `nav_ecran`;
CREATE TABLE IF NOT EXISTS `nav_ecran` (
  `ecran` int(11) NOT NULL auto_increment,
  `ecran_reference` varchar(4) collate utf8_unicode_ci NOT NULL,
  `ecran_courant` varchar(30) collate utf8_unicode_ci NOT NULL,
  `ecran_suivant` varchar(30) collate utf8_unicode_ci NOT NULL,
  `titre_menu` varchar(255) collate utf8_unicode_ci NOT NULL,
  `rubrique` varchar(255) collate utf8_unicode_ci NOT NULL,
  `fin` tinyint(1) NOT NULL,
  `isSynthese` tinyint(1) NOT NULL,
  PRIMARY KEY  (`ecran`)
) ENGINE=InnoDB  DEFAULT CHARSET=utf8 COLLATE=utf8_unicode_ci AUTO_INCREMENT=28 ;

--
-- Contenu de la table `nav_ecran`
--

INSERT INTO `nav_ecran` (`ecran`, `ecran_reference`, `ecran_courant`, `ecran_suivant`, `titre_menu`, `rubrique`, `fin`, `isSynthese`) VALUES
(1, 'BQ01', 'banqueForm', '', 'Comptes Bancaires', 'Banque', 0, 1),
(2, 'CV01', 'civiliteForm', 'civiliteSuiteForm', 'Etat Civil', 'Protege', 0, 0),
(3, 'CV02', 'fichePersonneForm', '', '', 'Protege', 0, 0),
(4, 'CV03', 'modifierPersonneForm', '', '', 'Protege', 0, 0),
(5, 'CV06', 'situationForm', '', '', 'Protege', 0, 1),
(6, 'IM01', 'immobilierForm', '', '', 'Immobilier', 0, 0),
(7, 'IP01', 'impotsForm', '', 'Impots', '', 0, 0),
(8, 'JU01', 'mandataireJudiciaireForm', '', '', 'Justice', 0, 0),
(9, 'JU02', 'mesureProtectionForm', 'immoblierForm', 'Mesure de protection', 'Justice', 0, 0),
(10, 'JU03', 'justiceForm', '', '', 'Justice', 0, 0),
(11, 'LO01', 'logementForm', '', '', 'Logement', 0, 1),
(12, 'PA01', 'patrimoineForm', '', '', 'Patrimoine', 0, 1),
(13, 'RE01', 'revenusForm', '', '', 'Revenus', 0, 1),
(14, 'SA01', 'santeForm', '', '', 'Sante', 0, 1),
(15, 'TS01', 'test1Form', 'test2Form', '', '', 0, 0),
(16, 'CV04', 'civiliteSuiteForm', 'civiliteFinForm', 'Etat Civil', 'Protege', 0, 0),
(17, '', 'NouvellePersonne', 'PersonneEnregistree', '', 'Protege', 0, 0),
(18, 'CV05', 'domiciliationForm', '', '', 'Protege', 3, 0),
(19, '', 'civiliteFinForm', '', '', 'Protege', 1, 0),
(21, 'XX11', 'frm_protege_synthese  ', '', '', 'Protege', 0, 0),
(22, 'CO02', 'listeForm', '', '', 'Correspondants', 0, 0),
(23, '', 'frm_NouveauDossierEtape3_PAR', 'act_etape4', '', '', 0, 0),
(24, '', 'frm_NouveauDossierEtape1', 'frm_NouveauDossierEtape2', '', '', 0, 0),
(25, '', 'frm_NouveauDossierEtape2', 'act_etape3', '', '', 0, 0),
(26, '', 'frm_NouveauDossierEtape3_PRO', 'act_etape4', '', '', 0, 0),
(27, '', 'frm_PeProche_Create', 'frm_PeProche_List', '', '', 0, 0);

-- --------------------------------------------------------

--
-- Structure de la table `specifique`
--

DROP TABLE IF EXISTS `specifique`;
CREATE TABLE IF NOT EXISTS `specifique` (
  `id` int(11) NOT NULL auto_increment,
  `nom_xml` varchar(255) collate utf8_unicode_ci NOT NULL,
  `controller` varchar(255) collate utf8_unicode_ci NOT NULL,
  `rubrique` varchar(255) collate utf8_unicode_ci NOT NULL,
  `libelle` varchar(255) collate utf8_unicode_ci NOT NULL,
  PRIMARY KEY  (`id`)
) ENGINE=InnoDB  DEFAULT CHARSET=utf8 COLLATE=utf8_unicode_ci AUTO_INCREMENT=5 ;

--
-- Contenu de la table `specifique`
--

INSERT INTO `specifique` (`id`, `nom_xml`, `controller`, `rubrique`, `libelle`) VALUES
(1, 'frm_PeProtegee_Synthese', 'protege', 'Protege', ''),
(2, 'frm_etape4', 'dossier', 'index', ''),
(3, 'frm_PeProche_CompleteRead', '', 'donneeListe', ''),
(4, 'frm_PeProche_Create', '', 'personne_id', 'Ajouter un proche');


--
-- Ajout de données dans la table ihm_action_form 
--

INSERT INTO `ihm_action_form` (`xAction`, `xProfil`, `Par_Defaut`, `xForm`) VALUES
('act_etape3', 'PAR', b'1', 'frm_NouveauDossierEtape3_PAR'),
('act_etape3', 'PRO', b'1', 'frm_NouveauDossierEtape3_PRO'),
('act_etape4', 'PRO', b'1', 'frm_etape4');

--
-- Changement de format de champ dans la table tr_document
--
ALTER TABLE `tr_document` ADD `Url_Zoho` VARCHAR( 500 ) NULL DEFAULT NULL AFTER `URL_acces_doc` ;

ALTER TABLE `tr_document` ADD `Stock_doc_nom` VARCHAR( 255 ) NOT NULL AFTER `Stock_doc_id` ;

ALTER TABLE `tr_document` CHANGE `Courrier_textelibre1` `Courrier_textelibre1` TEXT CHARACTER SET utf8 COLLATE utf8_unicode_ci NULL DEFAULT NULL ,
CHANGE `Courrier_textelibre2` `Courrier_textelibre2` TEXT CHARACTER SET utf8 COLLATE utf8_unicode_ci NULL DEFAULT NULL ;

ALTER TABLE `histo_courrier` ADD `date_histo` DATETIME NOT NULL ;

ALTER TABLE `tr_document` ADD `emetteur` TEXT CHARACTER SET utf8 COLLATE utf8_unicode_ci NOT NULL;

ALTER TABLE `tr_document` ADD `destinataire` TEXT CHARACTER SET utf8 COLLATE utf8_unicode_ci NOT NULL;


-- 
-- AJOUT 29/06/2009
--
INSERT INTO `ihm_action_form` (`xAction` ,`xProfil` ,`Par_Defaut` ,`xForm`)
VALUES ('act_piecejointe_KLEE', 'PRO', b'1', 'klee_piecejointe');

INSERT INTO `specifique` (`id` ,`nom_xml` ,`controller` ,`rubrique` ,`libelle`)
VALUES (NULL , 'klee_piecejointe', 'preparationcourrier', 'piecesjointes', '');



