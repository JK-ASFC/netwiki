---
title: Interface web
description: Interface web de BackupPC — connexion, état du serveur, page d'une machine, lancement et arrêt d'une sauvegarde, exploration, historique, restauration directe, archive Zip ou Tar, édition de la configuration, ajout de machines et droits des utilisateurs, avec les commandes équivalentes.
tags: [backuppc, interface web, restauration, sauvegarde]
icon: layout-dashboard
verifie: 2026-12-25
version_testee: BackupPC 4.4.0
source: https://backuppc.github.io/backuppc/BackupPC.html
---

L'interface est servie par Apache à l'adresse `http://srv-sauv-01.corp.exemple.fr/backuppc/`. Le compte `backuppc` est administrateur ; elle est traduite en français avec `$Conf{Language} = 'fr';`.

<!-- CAPTURE: État du serveur BackupPC après connexion | _assets/backuppc-etat-serveur.png -->

## Qui voit quoi

- Les **administrateurs** (`$Conf{CgiAdminUsers}` ou `$Conf{CgiAdminUserGroup}`) voient toutes les machines et modifient la configuration.
- Un **utilisateur** ne voit que les machines où il figure dans les colonnes `user` ou `moreUsers` de `/etc/backuppc/hosts`. Son nom doit être celui de sa connexion Apache.

Un utilisateur se crée avec `sudo htpasswd /etc/backuppc/htpasswd jdupont`.

## Tâches courantes

| Tâche | Dans l'interface | En ligne de commande |
| --- | --- | --- |
| Voir l'activité | Page d'état du serveur | `BackupPC_serverMesg status jobs` |
| Lancer une complète | Page de la machine, bouton de sauvegarde complète | `BackupPC_dump -v -f srv-web-01` |
| Lancer une incrémentale | Page de la machine, bouton de sauvegarde incrémentale | `BackupPC_dump -v -i srv-web-01` |
| Parcourir une sauvegarde | Page de la machine, numéro de la sauvegarde | `BackupPC_ls -h srv-web-01 -n -1 -s / /etc` |
| Ajouter une machine | Édition de la liste des machines | `/etc/backuppc/hosts`, puis rechargement |
| Modifier la configuration | Édition de la configuration, générale ou par machine | `config.pl` ou `<machine>.pl` |

Les programmes se trouvent dans `/usr/share/backuppc/bin` et s'exécutent avec `sudo -u backuppc`.

## Restaurer des fichiers

1. Ouvrir la machine, puis la sauvegarde voulue. Une incrémentale s'affiche comme une sauvegarde complète.
2. Naviguer dans l'arborescence. Un clic sur un fichier le télécharge ; l'historique montre ses versions successives.
3. Cocher les éléments, puis choisir **restauration directe** vers la machine, **archive Zip** ou **archive Tar**.

<!-- CAPTURE: Sélection de fichiers et options de restauration | _assets/backuppc-restauration.png -->

> [!TIP]
> Restaurez d'abord dans un dossier de travail et comparez : la restauration directe remplace les fichiers présents.

Voir aussi : [[01-presentation-installation|installation et configuration]] · [[90-aide-memoire|aide-mémoire]].
