---
title: RustFS
description: RustFS — stockage objet compatible S3 écrit en Rust (licence Apache 2.0) : modes un disque, plusieurs disques et plusieurs nœuds, installation Linux avec systemd, Docker, variables /etc/default/rustfs, codage à effacement et capacité utile, identifiants racine et fichiers de secrets, TLS, client rc (alias, buckets, objets, utilisateurs, politiques), mise à jour progressive, remplacement d'un disque et dépannage.
tags: [rustfs, s3, stockage objet, erasure coding, minio]
icon: info
verifie: 2026-12-26
version_testee: RustFS 1.1.0, client rc 0.1.30
source: https://github.com/rustfs/docs.rustfs.com
---

**RustFS** est un serveur de stockage **objet compatible S3**, avec console web, sous licence **Apache 2.0**. Il s'adresse aux mêmes usages que [[07-minio/01-presentation-installation|MinIO]] : cible de sauvegarde, stockage d'applications, archives.

| Mode | Matériel | Tolérance |
| --- | --- | --- |
| Un nœud, un disque | 1 serveur, 1 disque | Aucune : essais et petits usages |
| Un nœud, plusieurs disques | 1 serveur, 2 disques ou plus | Perte de disques, pas du serveur |
| Plusieurs nœuds | 4 serveurs ou plus | Perte de disques et de nœuds : production |

RustFS écoute sur **9000** (API S3) et **9001** (console).

## Installation sous Linux

Le projet recommande des disques **XFS** exposés un par un, sans RAID matériel, et déconseille NFS.

```bash
sudo mkfs.xfs -i size=512 -n ftype=1 -L RUSTFS0 /dev/sdb      # efface le disque
echo 'LABEL=RUSTFS0 /data/rustfs0 xfs defaults,noatime,nodiratime 0 0' | sudo tee -a /etc/fstab
sudo mkdir -p /data/rustfs0 /var/log/rustfs && sudo mount -a

wget https://github.com/rustfs/rustfs/releases/download/1.1.0/rustfs-linux-x86_64-musl-v1.1.0.zip
unzip rustfs-linux-x86_64-musl-v1.1.0.zip && chmod +x rustfs
sudo mv rustfs /usr/local/bin/
rustfs --version
```

```bash
sudo groupadd -r rustfs-user
sudo useradd -M -r -g rustfs-user rustfs-user
sudo chown rustfs-user:rustfs-user /data/rustfs* /var/log/rustfs
```

```ini
# /etc/default/rustfs (mode 600)
RUSTFS_ACCESS_KEY=CLEADMIN01
RUSTFS_SECRET_KEY=SECRET_LONG
RUSTFS_VOLUMES="/data/rustfs0"
RUSTFS_ADDRESS=":9000"
RUSTFS_CONSOLE_ENABLE=true
RUSTFS_CONSOLE_ADDRESS=":9001"
RUSTFS_OBS_LOGGER_LEVEL=error
RUSTFS_OBS_LOG_DIRECTORY="/var/log/rustfs/"
```

> [!WARNING]
> Sans identifiants, RustFS démarre avec la paire publique `rustfsadmin` / `rustfsadmin`. La clé d'accès ne doit contenir que des majuscules et des chiffres : un `/` casse la signature S3. Produire le secret avec `openssl rand -base64 24`.

```ini
# /etc/systemd/system/rustfs.service
[Unit]
Description=RustFS Object Storage Server
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
NotifyAccess=main
User=rustfs-user
Group=rustfs-user
WorkingDirectory=/usr/local
EnvironmentFile=-/etc/default/rustfs
ExecStart=/usr/local/bin/rustfs $RUSTFS_VOLUMES
LimitNOFILE=1048576
Restart=always
RestartSec=10s
NoNewPrivileges=true
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload && sudo systemctl enable --now rustfs
curl -fsS http://localhost:9000/health/ready
```

### Avec Docker

Le conteneur tourne sous l'utilisateur **10001** : un dossier de l'hôte doit lui appartenir.

```bash
docker volume create rustfs-data
docker run -d --name rustfs --restart unless-stopped \
  -p 9000:9000 -p 9001:9001 -v rustfs-data:/data \
  -e RUSTFS_ACCESS_KEY="CLEADMIN01" -e RUSTFS_SECRET_KEY="SECRET_LONG" \
  rustfs/rustfs:latest /data
```

## Plusieurs disques ou plusieurs nœuds

La notation à **trois points** est lue par RustFS, pas par le shell :

```ini
RUSTFS_VOLUMES="/data/rustfs{0...3}"                          # 4 disques, un serveur
RUSTFS_VOLUMES="http://node{1...4}:9000/data/rustfs{0...3}"   # 4 serveurs de 4 disques
```

En grappe, tous les nœuds portent les **mêmes** identifiants racine. Chaque chemin doit être un disque physique distinct, sinon le serveur refuse de démarrer.

| Disques par ensemble | Parité automatique | Capacité utile |
| --- | --- | --- |
| 2 à 3 | 1 | 50 à 67 % |
| 4 à 5 | 2 | 50 à 60 % |
| 6 à 7 | 3 | 50 à 57 % |
| 8 à 16 | 4 | 50 à 75 % |

Laisser `RUSTFS_STORAGE_CLASS_STANDARD` vide pour garder ce calcul, ou le fixer avec `EC:4`.

## Identifiants et TLS

- Donner les secrets par fichier : `RUSTFS_ACCESS_KEY_FILE` et `RUSTFS_SECRET_KEY_FILE`. Ne pas renseigner en même temps la variable directe.
- **TLS** : `RUSTFS_TLS_PATH="/opt/tls"`, dossier contenant exactement `rustfs_cert.pem` et `rustfs_key.pem`. Le contrôler avant de redémarrer :

```bash
rustfs tls inspect --path /opt/tls
```

- Avant de changer les identifiants racine d'une grappe, fixer `RUSTFS_RPC_SECRET` avec la même valeur sur tous les nœuds, puis redémarrer les nœuds un par un.

## Administrer avec rc

`rc` est le client officiel, publié dans le dépôt `rustfs/cli`.

```bash
curl -fLO https://github.com/rustfs/cli/releases/download/v0.1.30/rustfs-cli-linux-amd64-v0.1.30.tar.gz
tar xzf rustfs-cli-linux-amd64-v0.1.30.tar.gz && sudo install -m 755 rc /usr/local/bin/rc

rc alias set s3 https://s3.corp.exemple.fr:9000 CLEADMIN01 'SECRET_LONG'
rc admin info cluster s3
rc bucket create s3/sauvegardes
rc bucket version enable s3/sauvegardes
rc object copy rapport.pdf s3/sauvegardes/rapport.pdf
rc object list s3/sauvegardes
rc mirror --dry-run /srv/export s3/sauvegardes/

# Un compte par application, jamais le compte racine
rc admin user add s3 appli 'SECRET_APPLI'
rc admin policy list s3
rc admin policy attach s3 readwrite --user appli
```

Les politiques intégrées `readonly`, `writeonly` et `readwrite` portent sur **tous** les buckets : écrire sa propre politique (`rc admin policy create`) pour limiter une application au sien.

Les outils S3 courants fonctionnent en adressage par chemin (*path-style*), à activer dans le client tant que `RUSTFS_SERVER_DOMAINS` n'est pas défini.

## Exploiter

**Sauvegarder.** La parité et le versionnement ne protègent pas d'un sinistre. Copier les buckets ailleurs avec `rc mirror` ou [[35-rsync-rclone/02-rclone|rclone]], et garder `/etc/default/rustfs` ainsi que `/opt/tls`.

**Mettre à jour**, un nœud à la fois :

```bash
sudo cp /etc/default/rustfs /etc/default/rustfs.bak
sudo cp /usr/local/bin/rustfs /usr/local/bin/rustfs.previous
sudo systemctl stop rustfs
sudo cp rustfs-nouveau /usr/local/bin/rustfs && sudo chmod +x /usr/local/bin/rustfs
sudo systemctl start rustfs
curl -fsS http://localhost:9000/health/ready     # attendre avant le nœud suivant
```

**Remplacer un disque.** Arrêter le service, démonter le disque en panne, formater le nouveau en XFS, le monter au **même chemin**, redémarrer. RustFS y reconstruit les données tout seul ; suivre avec `rc admin heal status s3`.

## Dépannage

| Symptôme | Cause et solution |
| --- | --- |
| `local erasure endpoints must use distinct physical disks` | Plusieurs chemins sur le même disque : vérifier les montages avec `findmnt` |
| `TLS directory does not exist` | Chemin de `RUSTFS_TLS_PATH` erroné |
| `Set either RUSTFS_ACCESS_KEY or RUSTFS_ACCESS_KEY_FILE, not both.` | Garder une seule des deux formes |
| `Bucket name must be between 3 and 63 characters` | Nom trop court |
| Accès refusé dans Docker au démarrage | Dossier de l'hôte à donner à 10001 : `chown -R 10001:10001` |
| `rc bucket quota set` : `invalid type: null, expected u64` | Constaté avec rc 0.1.30 et RustFS 1.1.0. Le quota se règle aussi dans la console : *Browser → Settings → Bucket Quota* |

`rustfs diagnose /var/log/rustfs` analyse les journaux et propose des causes probables.

Suite : [[90-aide-memoire|aide-mémoire]] · [[02-garage|Garage]] · [[01-seaweedfs|SeaweedFS]].
