---
title: Vorta — interface graphique pour BorgBackup
description: Vorta — client de bureau pour BorgBackup sous Linux et macOS : installation Flatpak, apt, dnf, pacman, Homebrew et PyPI, profils, dépôts, dossiers et exclusions, planification, réseaux autorisés, rétention, commandes avant et après sauvegarde, montage et extraction d'archives, lancement par vorta --create.
tags: [vorta, borgbackup, interface graphique, poste de travail, sauvegarde, linux, macos]
icon: layout-dashboard
verifie: 2026-12-25
version_testee: Vorta 0.12.3
source: https://vorta.borgbase.com/usage/
---

**Vorta** (GPL v3) est une interface de bureau pour [[01-presentation-installation|BorgBackup]] sous **Linux et macOS**. Elle gère dépôts, planification, rétention et restauration depuis la barre de notification. Les dépôts restent des dépôts Borg ordinaires. Sur un serveur sans bureau, préférez [[02-borgmatic-exploitation|borgmatic]].

## Installation

| Système | Commande |
| --- | --- |
| Toute distribution Linux | `flatpak install flathub com.borgbase.Vorta` |
| Debian / Ubuntu | `sudo apt install vorta` |
| RHEL et dérivés 9 | Dépôt EPEL, puis `sudo dnf install vorta` |
| Arch Linux | `sudo pacman -S vorta` |
| macOS | `brew install --cask vorta` |
| PyPI | `pip3 install vorta` (Python 3.11 ou plus récent) |
| Windows | Non pris en charge, comme BorgBackup |

> [!NOTE]
> La version Flatpak est isolée : elle n'accède pas à `/root`, `/etc` ni `/var`. Pour ces dossiers, installez le paquet de la distribution.

## Première sauvegarde

Chaque **profil** réunit un dépôt, des dossiers et un calendrier.

1. **Repository** : créer un dépôt ou en ajouter un existant, par exemple `ssh://borg@srv-sauv-01.corp.exemple.fr/./poste-jk`, choisir la clé SSH et le chiffrement.
2. **Sources** : ajouter les dossiers, puis **Manage Excluded Items…** pour les exclusions.
3. **Schedule** : choisir l'intervalle ou l'heure, activer **Prune after each backup** et **Validate repository data**. *Next Backup* affiche la prochaine exécution.
4. Lancer la première sauvegarde et contrôler le résultat dans **Archives**.

<!-- CAPTURE: Fenêtre principale de Vorta, onglet Repository | _assets/vorta-depot.png -->

> [!WARNING]
> Les sauvegardes planifiées ne partent que si Vorta est **en cours d'exécution**. Activez son lancement à l'ouverture de session dans les réglages.

La phrase secrète et la clé du dépôt doivent aussi être conservées hors du poste : voir l'export de clé dans la [[01-presentation-installation|fiche BorgBackup]].

## Réglages utiles

| Réglage | Usage |
| --- | --- |
| **Networks** | N'autoriser que certains réseaux Wi-Fi, éviter les connexions limitées |
| **Run missed backups on startup or wakeup** | Rattraper une sauvegarde manquée sur un portable |
| **Shell Commands** | Commandes avant et après la sauvegarde |
| **Prune Options and Archive Naming** | Rétention et modèle de nom, par défaut `{hostname}-{profile_slug}-…` |
| **Compact** | Libérer l'espace après suppression d'archives |

## Restaurer

Dans **Archives**, sélectionner une archive, puis la **monter** pour parcourir quelques fichiers, ou choisir **Extract…** pour copier des dossiers vers un emplacement. **Diff** compare deux archives.

| Action | Commande Borg équivalente |
| --- | --- |
| Lister | `borg list ssh://borg@srv-sauv-01.corp.exemple.fr/./poste-jk` |
| Vérifier | `borg check ssh://borg@srv-sauv-01.corp.exemple.fr/./poste-jk` |
| Compacter | `borg compact ssh://borg@srv-sauv-01.corp.exemple.fr/./poste-jk` |

## Ligne de commande

```bash
vorta --daemonize                 # démarre en arrière-plan, sans fenêtre
vorta --create 'Poste JK'         # lance le profil dans le Vorta déjà ouvert
vorta --version
```

Les réglages se trouvent dans `~/.local/share/Vorta/settings.db`, ou `~/.var/app/com.borgbase.Vorta/data/Vorta/` pour Flatpak.

Voir aussi : [[90-aide-memoire|aide-mémoire BorgBackup]].
