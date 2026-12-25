---
title: BackupPC — aide-mémoire des commandes
description: Commandes BackupPC 4 avec exemples — BackupPC_dump, BackupPC_serverMesg, BackupPC_ls, BackupPC_tarCreate, BackupPC_zcat, BackupPC_backupDelete, service systemd, mot de passe htpasswd et fichiers de configuration.
tags: [aide-mémoire, backuppc, sauvegarde]
icon: terminal
---

Explications : [[01-presentation-installation|BackupPC]] · [[03-interface-graphique|interface web]].

Ouvrir d'abord un shell avec le compte du service (chemins Debian/Ubuntu) :

```bash
sudo -u backuppc -s /bin/bash
cd /usr/share/backuppc/bin
```

```bash
./BackupPC_serverMesg status info                          # état du serveur
./BackupPC_serverMesg status jobs                          # travaux en cours
./BackupPC_serverMesg status hosts                         # état des machines
./BackupPC_serverMesg backup all                           # met toutes les machines en file
./BackupPC_dump -v -f srv-web-01                           # complète, à l'écran
./BackupPC_dump -v -i srv-web-01                           # incrémentale
./BackupPC_ls -h srv-web-01 -n -1 -s / /etc                # liste un dossier de la dernière sauvegarde
./BackupPC_zcat -h srv-web-01 -n -1 -s / /etc/fstab        # affiche un fichier
./BackupPC_tarCreate -h srv-web-01 -n -1 -s / /etc > /tmp/etc.tar
./BackupPC_tarCreate -h srv-web-01 -n -1 -s / -l /etc      # liste sans créer d'archive
./BackupPC_backupDelete -h srv-web-01 -n 12 -r             # supprime la sauvegarde 12
```

Administration :

```bash
sudo systemctl reload backuppc                             # relit config.pl et hosts
sudo journalctl -u backuppc -n 50
sudo htpasswd /etc/backuppc/htpasswd jdupont               # compte de l'interface web
```
