---
title: Présentation, installation et utilisation
description: Relax-and-Recover (ReaR) — reprise après sinistre (bare metal) de serveurs Linux : image de secours amorçable ISO, USB ou PXE, recréation des partitions, LVM et RAID, sauvegarde interne NETFS (tar vers NFS, CIFS, USB) ou restauration par Borg, Bareos, Bacula ; installation Debian, Ubuntu, RHEL, Fedora ; local.conf, UEFI et Secure Boot, rear mkbackup, rear recover, planification et dépannage.
tags: [rear, relax-and-recover, reprise après sinistre, bare metal, sauvegarde, linux, iso, pxe]
icon: life-buoy
verifie: 2026-12-25
version_testee: ReaR 2.7
source: https://relax-and-recover.org/documentation/
---

**Relax-and-Recover** (ReaR, GPL v3) répond à une question que les outils de sauvegarde de fichiers laissent ouverte : comment remonter un serveur Linux dont le disque est vide ? Il fabrique une **image amorçable** à partir du système en service. Démarrée sur une machine neuve, elle **recrée les partitions, LVM, RAID et systèmes de fichiers**, puis restaure les données et réinstalle le chargeur d'amorçage.

ReaR n'est pas un logiciel de sauvegarde complet. Sa documentation recommande de l'associer à un outil spécialisé : [[02-borgbackup/01-presentation-installation|BorgBackup]], [[08-bareos/01-presentation-installation|Bareos]] ou [[03-bacula/01-presentation-architecture|Bacula]]. Sa méthode interne (`NETFS`, une archive `tar`) suffit pour des cas simples.

```mermaid
flowchart LR
  A[Serveur en service] -->|rear mkbackup| B[Image de secours ISO, USB, PXE]
  A -->|archive tar ou outil externe| C[Partage NFS, CIFS, dépôt Borg]
  B -->|démarrage| D[Machine neuve]
  D -->|rear recover : disques| E[Partitions, LVM, RAID]
  C -->|restauration| E
  E --> F[Serveur rétabli]
```

## Installation

| Système | Commande |
| --- | --- |
| Debian / Ubuntu | `sudo apt install rear` (ajouter `nfs-common` ou `cifs-utils` selon la destination) |
| RHEL / Rocky / Alma / Fedora | `sudo dnf install rear` |
| Windows, macOS, BSD | Non pris en charge : ReaR ne restaure que des systèmes Linux |
| Conteneur | Sans objet : l'outil décrit et recrée les disques de la machine hôte |

Les architectures x86 et PPC64LE sont prises en charge. ARM et IBM Z dépendent de la distribution.

## Configuration

Les réglages se placent dans `/etc/rear/local.conf` (propre à la machine) ou `/etc/rear/site.conf` (commun au parc, à créer). Toutes les variables et leurs valeurs par défaut sont décrites dans `/usr/share/rear/conf/default.conf`, à ne pas modifier.

### Image ISO et archive sur un partage NFS

```bash /etc/rear/local.conf
OUTPUT=ISO
BACKUP=NETFS
BACKUP_URL=nfs://nas.corp.exemple.fr/volume1/rear
NETFS_KEEP_OLD_BACKUP_COPY=yes
BACKUP_PROG_EXCLUDE+=( '/var/cache/*' '/srv/temporaire/*' )
```

Sans `OUTPUT_URL`, l'image est déposée au même endroit que la sauvegarde, dans un dossier au nom de la machine. `NETFS_KEEP_OLD_BACKUP_COPY` conserve la copie précédente ; vide, elle est remplacée.

### Destination CIFS

```bash /etc/rear/local.conf
OUTPUT=ISO
BACKUP=NETFS
BACKUP_URL=cifs://nas.corp.exemple.fr/rear
BACKUP_OPTIONS="cred=/etc/rear/cifs"
```

```ini /etc/rear/cifs
username=svc-rear
password=MotDePasseLong
domain=CORP
```

Protégez ce fichier : `sudo chmod 600 /etc/rear/cifs`.

### Clé USB autonome

```bash
sudo rear format -- --efi /dev/sdX          # efface la clé ; --bios pour un amorçage BIOS
```

```bash /etc/rear/local.conf
OUTPUT=USB
BACKUP=NETFS
BACKUP_URL=usb:///dev/disk/by-label/REAR-000
```

> [!WARNING]
> `rear format` détruit le contenu du périphérique indiqué. Vérifiez son nom avec `lsblk` juste avant.

### Restauration confiée à Borg

```bash /etc/rear/local.conf
OUTPUT=ISO
OUTPUT_URL=nfs://nas.corp.exemple.fr/volume1/rear-iso
BACKUP=BORG
BORGBACKUP_HOST="srv-sauv-01.corp.exemple.fr"
BORGBACKUP_USERNAME="borg"
BORGBACKUP_REPO="/srv/borg/${HOSTNAME}"
BORGBACKUP_ENC_TYPE="keyfile"
export BORG_KEYS_DIR=/root/borg-cles
export BORG_PASSPHRASE="PhraseSecreteDuDepot"
COPY_AS_IS_BORG=( $BORG_KEYS_DIR )
```

Avec `BORG`, `rear mkbackup` crée aussi l'archive Borg. Avec la plupart des autres méthodes externes (`BAREOS`, `BACULA`, `TSM`…), ReaR ne fait **que restaurer** : planifiez la sauvegarde dans l'outil concerné et n'utilisez que `rear mkrescue`.

### UEFI et Secure Boot

Sur RHEL et dérivés, indiquez le chargeur signé :

```bash /etc/rear/local.conf
SECURE_BOOT_BOOTLOADER=/boot/efi/EFI/redhat/shimx64.efi
```

## Créer l'image

```bash
sudo rear dump                # configuration et matériel détectés
sudo rear -v mkbackup         # image de secours + sauvegarde (méthodes internes et Borg)
sudo rear -v mkrescue         # image de secours seule
sudo rear -v mkbackuponly     # sauvegarde seule
```

L'ISO reste aussi disponible localement dans `/var/lib/rear/output/`, et les journaux dans `/var/log/rear/`.

Planification :

```bash /etc/cron.d/rear
30 1 * * * root /usr/sbin/rear mkbackup
```

`rear checklayout` compare la disposition actuelle des disques à celle de la dernière image : utile pour ne régénérer l'image qu'après un changement.

## Restaurer un serveur

1. Démarrer la machine de remplacement sur l'image et choisir l'entrée **Recover** du menu.
2. Se connecter en `root` sur la console.
3. Lancer `rear -v recover`. Si les disques diffèrent, ReaR propose une correspondance à valider.
4. Vérifier le système restauré, puis `reboot`.

> [!WARNING]
> `rear recover` efface les disques de la machine cible. Débranchez ou excluez tout disque à conserver.

Pour intervenir à distance, `SSH_ROOT_PASSWORD` définit un mot de passe `root` valable uniquement dans le système de secours. Fournissez une empreinte plutôt qu'un mot de passe en clair :

```bash
echo 'MotDePasseDeSecours' | openssl passwd -1 -stdin
```

## Sécurité

- L'image et le partage contiennent la configuration du serveur : limitez leur accès aux administrateurs.
- Le chiffrement intégré de la méthode `NETFS` (`BACKUP_PROG_CRYPT_ENABLED`) utilise par défaut Triple DES. Préférez un dépôt Borg chiffré ou un stockage chiffré.
- La clé `BACKUP_PROG_CRYPT_KEY` n'est pas copiée dans l'image : il faut la ressaisir avant `rear recover`.
- `GRUB_RESCUE` ajoute le système de secours au menu de démarrage du serveur. Il modifie le chargeur en production et reste désactivé par défaut.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| « BACKUP_URL » réclamée avec `NETFS` | Destination absente | Définir `BACKUP_URL` dans `local.conf` |
| `rear recover` s'arrête et demande une restauration manuelle | Méthode par défaut `REQUESTRESTORE` | Définir `BACKUP` puis régénérer l'image |
| L'image ne démarre pas en UEFI | Chargeur signé non indiqué | Définir `SECURE_BOOT_BOOTLOADER` |
| Un disque de données est recréé | Disposition trop large | `ONLY_INCLUDE_VG=( "vg00" )` ou `EXCLUDE_BACKUP`, puis nouvelle image |
| Fichiers supprimés qui réapparaissent | Sauvegarde incrémentale par date (`tar --newer`) | Sauvegarde complète, ou outil spécialisé |
| Échec sans explication | Mode silencieux | Relancer avec `rear -D mkrescue` et lire `/var/log/rear/` |

> [!TIP]
> Une image jamais démarrée n'est pas une garantie. Restaurez au moins une fois par an sur une machine virtuelle vide, avec des disques de taille comparable.

Commandes : [[90-aide-memoire|aide-mémoire]].
