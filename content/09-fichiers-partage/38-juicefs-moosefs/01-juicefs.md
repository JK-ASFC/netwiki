---
title: JuiceFS
description: JuiceFS — système de fichiers distribué POSIX open source (Go, Apache 2.0) qui stocke les données sur un stockage objet (S3, MinIO, GCS, Azure, OSS) et les métadonnées dans une base (Redis, PostgreSQL, MySQL, TiKV, SQLite) : principe, installation Linux/macOS/Windows, format d'un volume, montage, passerelle S3 et WebDAV, montage Kubernetes (CSI) et Hadoop, commandes (format, mount, sync, gateway, bench, warmup, gc, fsck, info, stats, config, quota), cache local, chiffrement, sauvegarde et restauration des métadonnées, mise à jour sans démontage et dépannage.
tags: [juicefs, système de fichiers, stockage objet, s3, posix, redis, kubernetes]
icon: info
verifie: 2026-12-25
version_testee: JuiceFS 1.4
source: https://juicefs.com/docs/community/introduction/
---

**JuiceFS** présente un **système de fichiers POSIX** classique (monté comme un disque) dont les **données** sont découpées en objets sur un **stockage objet** ([[07-minio/01-presentation-installation|MinIO]], S3, GCS, Azure Blob…) et les **métadonnées** (arborescence, droits, verrous) dans une base rapide (**Redis**, PostgreSQL, MySQL, TiKV). On obtient un volume partagé, élastique et peu coûteux pour des sauvegardes, des données d'IA/analytique, des médias ou le partage entre serveurs et conteneurs.

```mermaid
flowchart LR
  C["Clients (mount POSIX,<br/>passerelle S3/WebDAV, CSI)"] --> J[JuiceFS]
  J -- "métadonnées" --> M[(Redis / PostgreSQL /<br/>MySQL / TiKV)]
  J -- "données (objets)" --> O[(Stockage objet<br/>S3 / MinIO / GCS)]
```

## Installation

```bash
# Linux / macOS : script officiel (binaire unique « juicefs »)
curl -sSL https://d.juicefs.com/install | sh -
juicefs version
# Ubuntu : dépôt PPA, à la place du script
sudo add-apt-repository ppa:juicefs/ppa && sudo apt update && sudo apt install juicefs
```

Windows : binaire `juicefs.exe` (avec WinFsp). Conteneurs : image `juicedata/mount`. Kubernetes : **pilote CSI** `juicefs-csi-driver` (Helm). Il existe une édition **Cloud/Enterprise** (métadonnées gérées) ; cette page couvre l'édition **communautaire**.

## Créer et monter un volume

```bash
# Les secrets passent par l'environnement : ils n'apparaissent ni dans la liste des processus ni dans l'URL
export META_PASSWORD='motdepasse' ACCESS_KEY='SAUVACCES' SECRET_KEY='SecretSauv2026'

# 1. Formater : associe une base de métadonnées et un bucket objet à un nom de volume
juicefs format \
  --storage s3 \
  --bucket https://donnees.s3.corp.exemple.fr \
  "redis://10.0.20.40:6379/1" \
  monvolume

# 2. Monter : au premier plan par défaut, en arrière-plan avec -d
sudo -E juicefs mount "redis://10.0.20.40:6379/1" /mnt/jfs \
  --cache-dir /var/jfsCache --cache-size 102400 -d
df -h /mnt/jfs
sudo juicefs umount /mnt/jfs                 # démonter
```

> [!WARNING]
> `--writeback` accélère les écritures en les validant dès qu'elles sont dans le cache local, avant l'envoi vers le stockage objet. Si le disque de cache est perdu avant l'envoi, les données le sont aussi. À réserver aux données que l'on sait régénérer.

| Élément | Rôle |
| --- | --- |
| Base de métadonnées | `redis://`, `postgres://`, `mysql://`, `tikv://`, `sqlite3://` (mono-machine) — **à sauvegarder absolument** |
| Stockage objet | `--storage` (`s3`, `minio`, `gs` pour Google Cloud, `wasb` pour Azure, `oss`, `ceph`, `file`…) + `--bucket` et clés |
| Cache local | `--cache-dir`, `--cache-size` (en Mio, 100 Gio par défaut) : accélère les lectures |
| Montage au démarrage | option `--update-fstab` de `juicefs mount` : écrit la ligne dans `/etc/fstab` et crée le lien `/sbin/mount.juicefs` |

Ligne équivalente écrite à la main :

```text /etc/fstab
redis://:motdepasse@10.0.20.40:6379/1  /mnt/jfs  juicefs  _netdev,max-uploads=50,cache-size=204800  0 0
```

> [!WARNING]
> Avec Redis, réglez `maxmemory-policy noeviction` : toute autre politique peut effacer des métadonnées quand la mémoire est pleine.

## Accès S3, WebDAV et plates-formes

```bash
# Passerelle compatible S3 : utilisateur de 3 caractères au moins, mot de passe de 8 au moins
export MINIO_ROOT_USER=passerelle MINIO_ROOT_PASSWORD='MotDePasseLong'
juicefs gateway "redis://10.0.20.40:6379/1" 0.0.0.0:9005

# Accès WebDAV, en HTTPS et avec authentification
export WEBDAV_USER=jk WEBDAV_PASSWORD='MotDePasseLong'
juicefs webdav --cert-file /etc/ssl/jfs.crt --key-file /etc/ssl/jfs.key "redis://10.0.20.40:6379/1" 0.0.0.0:9007
```

Sans ces variables, la passerelle S3 refuse de démarrer.

- **Kubernetes** : le pilote **CSI** fournit des `PersistentVolume` ReadWriteMany partagés entre pods.
- **Hadoop/Spark** : SDK Java (schéma `jfs://`) pour un usage HDFS.

## Commandes utiles

```bash
juicefs bench /mnt/jfs                       # test de performance
juicefs info /mnt/jfs/dossier                # détails d'un fichier/dossier (objets sous-jacents)
juicefs stats /mnt/jfs                        # statistiques en temps réel
juicefs warmup /mnt/jfs/projet                # précharger dans le cache
juicefs clone /mnt/jfs/projet /mnt/jfs/projet-test   # copie instantanée, sans dupliquer les données

META="redis://10.0.20.40:6379/1"
juicefs status "$META"                        # réglages, UUID du volume, clients connectés
juicefs gc "$META"                            # chercher les objets orphelins (ne supprime rien)
juicefs gc "$META" --compact --delete         # compacter puis supprimer les orphelins
juicefs fsck "$META"                          # vérifier la cohérence données/métadonnées
juicefs config "$META" --trash-days 7         # corbeille : 7 jours (1 par défaut)
juicefs destroy "$META" <UUID>                # détruire un volume (irréversible)
```

Pour copier entre un stockage et un volume JuiceFS, `sync` lit l'adresse des métadonnées dans une variable d'environnement dont on choisit le nom, puis on emploie ce nom dans `jfs://` :

```bash
monfs="redis://10.0.20.40:6379/1" juicefs sync s3://ancien.s3.eu-west-3.amazonaws.com/ jfs://monfs/ --threads 50
```

### Quotas

```bash
juicefs quota set "$META" --path /projets --capacity 500 --inodes 1000000   # capacité en Gio
juicefs quota list "$META"
juicefs quota check "$META" --path /projets
juicefs quota delete "$META" --path /projets
```

## Sauvegarde et restauration des métadonnées

> [!WARNING]
> La base de **métadonnées est le point critique** : sa perte rend les données objet illisibles. Activez la persistance AOF et RDB de Redis avec une réplique, ou utilisez PostgreSQL/MySQL répliqué, et exportez régulièrement les métadonnées.

```bash
juicefs dump "$META" meta-$(date +%F).json.gz          # export lisible
juicefs dump "$META" meta-$(date +%F).bin --binary     # plus rapide et plus compact (JuiceFS 1.3 et plus)

# Restaurer : la base cible doit être vide
juicefs load "redis://10.0.20.41:6379/1" meta-2026-12-24.json.gz
juicefs config "redis://10.0.20.41:6379/1" --secret-key 'SecretSauv2026'   # l'export ne contient pas la clé secrète
juicefs fsck "redis://10.0.20.41:6379/1"
```

- Chaque client monté exporte aussi les métadonnées **toutes les heures** dans le dossier `meta/` du bucket. L'intervalle se règle avec `--backup-meta`. Cet export est sauté au-delà d'un million de fichiers et sur un montage en lecture seule.
- Un export fait pendant que des clients écrivent n'est pas une photo exacte d'un instant. Pour une migration, arrêtez d'abord les écritures.
- Le chiffrement au repos s'active au `format` avec `--encrypt-rsa-key`. La phrase de passe se donne dans `JFS_RSA_PASSPHRASE`. Sans la clé privée, rien n'est récupérable : conservez-la hors du volume.

## Mise à jour et supervision

Depuis la version 1.2, il suffit de remplacer le binaire `juicefs` puis de relancer **la même commande de montage** : le nouveau client prend le relais sans démontage. Avant la 1.2, démontez puis remontez.

Chaque client publie ses mesures Prometheus sur `127.0.0.1:9567/metrics`. L'adresse se change avec `--metrics`.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| `database is not formatted` | Mauvaise base ou mauvais numéro de base Redis | Vérifier l'URL avec `juicefs status` |
| Envois lents ou en erreur sur une liaison faible | Trop d'envois en parallèle | Monter avec `--max-uploads=1 --buffer-size=64 --put-timeout=120` |
| Les autres utilisateurs n'ont pas accès au montage | Montage FUSE fait par un compte ordinaire | Monter en root, ou autoriser `user_allow_other` dans `/etc/fuse.conf` puis ajouter `-o allow_other` |
| L'espace ne baisse pas après une suppression | Fichiers encore dans la corbeille | Attendre `--trash-days`, ou le réduire |
| `Resource busy` au démontage | Un processus utilise encore le montage | L'arrêter, puis `juicefs umount` ; `--force` en dernier recours |

Comparé à [[25-glusterfs/01-presentation-installation|GlusterFS]] ou [[24-ceph/01-presentation-installation|CephFS]], JuiceFS délègue le stockage brut à l'objet (simplicité, coût, élasticité) mais dépend d'une base de métadonnées externe. Suite : [[02-moosefs|MooseFS]].

Commandes : [[90-aide-memoire|aide-mémoire]].
