---
title: ReaR — aide-mémoire des commandes
description: Commandes Relax-and-Recover avec exemples — rear mkbackup, mkrescue, mkbackuponly, checklayout, dump, format USB, recover, restoreonly, mountonly, simulation et débogage, variables essentielles de local.conf.
tags: [aide-mémoire, rear, relax-and-recover, reprise après sinistre]
icon: terminal
---

Explications : [[01-presentation-installation|Relax-and-Recover]].

## Sur le serveur en service

```bash
sudo rear dump                               # configuration et système détectés
sudo rear -v mkbackup                        # image de secours + sauvegarde
sudo rear -v mkrescue                        # image de secours seule
sudo rear -v mkbackuponly                    # sauvegarde seule
sudo rear checklayout                        # la disposition des disques a-t-elle changé ?
sudo rear -s mkbackup                        # simulation : scripts qui seraient exécutés
sudo rear -D mkrescue                        # débogage détaillé
sudo rear -C web mkrescue                    # configuration supplémentaire /etc/rear/web.conf
sudo rear format -- --efi /dev/sdX           # prépare une clé USB (efface tout)
sudo rear -v help                            # toutes les commandes
```

## Dans le système de secours

```bash
rear -v recover                              # recrée les disques et restaure
rear -v restoreonly                          # restaure les données seulement
rear -v mountonly                            # monte le système pour le réparer
```

## Variables de `/etc/rear/local.conf`

| Variable | Rôle | Exemple |
| --- | --- | --- |
| `OUTPUT` | Support de secours | `ISO`, `USB`, `PXE`, `RAWDISK` |
| `OUTPUT_URL` | Destination de l'image | `nfs://nas.corp.exemple.fr/volume1/rear-iso` |
| `BACKUP` | Méthode de sauvegarde | `NETFS`, `RSYNC`, `BORG`, `BAREOS`, `BACULA` |
| `BACKUP_URL` | Destination des données | `cifs://nas.corp.exemple.fr/rear` |
| `BACKUP_PROG_EXCLUDE` | Chemins exclus | `+=( '/var/cache/*' )` |
| `ONLY_INCLUDE_VG` | Groupes LVM à recréer | `( "vg00" )` |
| `NETFS_KEEP_OLD_BACKUP_COPY` | Garde la copie précédente | `yes` |
| `SECURE_BOOT_BOOTLOADER` | Chargeur UEFI signé | `/boot/efi/EFI/redhat/shimx64.efi` |
| `SSH_ROOT_PASSWORD` | Accès SSH au système de secours | empreinte `openssl passwd -1` |
