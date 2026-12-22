---
title: Garage
description: Garage (Deuxfleurs, AGPL) — stockage objet compatible S3 léger, conçu pour la géo-distribution sur du matériel modeste et des liaisons Internet ordinaires : principes (zones, réplication 3 copies, pas de nœud central), installation (binaire statique, Docker, NixOS), garage.toml (rpc_secret, metadata_dir, data_dir, s3_api), mise en place de la disposition (layout assign, apply), clés et buckets, sites web statiques, administration et supervision.
tags: [garage, s3, stockage objet, géo-distribué, auto-hébergement]
icon: info
---

**Garage** réplique les objets sur des nœuds placés dans **plusieurs lieux** (maison, bureau, petit hébergeur) avec du matériel modeste : pas de besoin de réseau rapide ni de serveurs puissants. Idéal pour les associations, PME et l'auto-hébergement résilient, avec une API S3 suffisante pour les sauvegardes ([[01-restic/01-presentation-installation|restic]], [[09-kopia/01-presentation-installation|Kopia]]), Nextcloud ou des sites statiques.

## Installation

```bash
VERSION=v2.6.0      # version courante : https://garagehq.deuxfleurs.fr/download/ (la branche 1.x n'est plus maintenue)
curl -L -o /usr/local/bin/garage "https://garagehq.deuxfleurs.fr/_releases/${VERSION}/x86_64-unknown-linux-musl/garage" && chmod +x /usr/local/bin/garage
```

```toml
# /etc/garage.toml
metadata_dir = "/var/lib/garage/meta"
data_dir = "/var/lib/garage/data"
db_engine = "lmdb"
metadata_auto_snapshot_interval = "6h"     # copies automatiques des métadonnées (les deux dernières sont gardées)
replication_factor = 3
rpc_bind_addr = "[::]:3901"
rpc_public_addr = "garage-paris.corp.exemple.fr:3901"
rpc_secret = "<openssl rand -hex 32, identique sur tous les nœuds>"
[s3_api]
s3_region = "garage"
api_bind_addr = "[::]:3900"
root_domain = ".s3.corp.exemple.fr"
[s3_web]
bind_addr = "[::]:3902"
root_domain = ".web.corp.exemple.fr"
index = "index.html"
[admin]
api_bind_addr = "127.0.0.1:3903"
admin_token = "<openssl rand -base64 32>"
metrics_token = "<openssl rand -base64 32>"
```

Docker : `dxflrs/garage`. Service systemd fourni dans la documentation.

```bash
garage status                                            # identifiants des nœuds
garage node connect <id>@garage-lyon.corp.exemple.fr:3901
garage layout assign -z paris -c 1T <id-noeud-paris>
garage layout assign -z lyon -c 1T <id-noeud-lyon>
garage layout assign -z bureau -c 500G <id-noeud-bureau>
garage layout show && garage layout apply --version 1
garage bucket create sauvegardes
garage key create cle-restic && garage bucket allow --read --write sauvegardes --key cle-restic
garage key info cle-restic --show-secret
```

## Comprendre la disposition

- `replication_factor = 3` : trois copies, placées si possible dans **trois zones différentes**. Il faut au moins autant de nœuds que de copies, et la même valeur partout. La changer plus tard n'est pas prévu : la choisir au départ.
- La **capacité** (`-c`) sert à répartir les données entre les nœuds ; prévoir des zones de taille comparable.
- `garage layout assign` **prépare** les changements ; `apply` les applique. Tout préparer, relire avec `show`, puis appliquer **une seule fois**, toujours depuis le même nœud.

| Commande | Rôle |
| --- | --- |
| `garage layout assign -g -z bureau <id>` | Nœud passerelle : reçoit les requêtes sans stocker |
| `garage layout config -r 2` | Nombre minimal de zones par donnée (`max` : le plus possible) |
| `garage layout remove <id>` | Retirer un nœud ; ses données sont recopiées ailleurs |
| `garage layout revert --yes` | Abandonner les changements préparés |
| `garage layout history` | Suivre le passage d'une version à la suivante |

`consistency_mode` vaut `consistent` par défaut. `degraded` accepte de lire une seule copie quand des nœuds manquent (données peut-être anciennes) ; `dangerous` est réservé au dernier recours.

## Buckets, clés et quotas

```bash
garage bucket set-quotas sauvegardes --max-size 500GiB --max-objects 2000000
garage bucket deny --write sauvegardes --key cle-restic            # passer une clé en lecture seule
garage key create cle-prestataire --expires-in 30d                 # clé temporaire
garage key export-env cle-restic                                   # variables AWS_* prêtes à l'emploi
garage bucket cleanup-incomplete-uploads --older-than 7d sauvegardes
```

**Une clé par application**, limitée à son bucket. `--owner` donne en plus le droit de supprimer le bucket : à éviter pour une application.

```bash
aws --endpoint-url https://s3.corp.exemple.fr --region garage s3 cp sauvegarde.tar.zst s3://sauvegardes/
```

La région doit être celle de `s3_region` (`garage` ici), sinon la signature est refusée.

## Héberger un site statique

```bash
garage bucket create docs && garage bucket website --allow docs --error-document 404.html
```

Le site répond sur le port 3902 pour le nom `docs.web.corp.exemple.fr`. Placer un proxy inverse devant pour le HTTPS ([[04-caddy/01-presentation-installation|Caddy]], par exemple). Garage n'affiche pas la liste des fichiers d'un dossier.

## Interface web et supervision

Depuis la **2.6**, une interface d'administration est intégrée, sur le port d'administration (3903) : état, disposition, buckets et clés. Connexion avec `admin_token`, ou un jeton dédié :

```bash
garage admin-token create portail --expires-in 90d
garage admin-token create sonde --scope GetClusterStatus,GetClusterHealth
garage health                              # code de sortie 1 si le cluster est indisponible
```

Ne pas exposer le port 3903 sur Internet : passer par un tunnel SSH ou un proxy authentifié. Les métriques Prometheus sont sur `/metrics` ; sans `metrics_token`, elles sont lisibles par tous.

## Pannes et entretien

| Situation | Action |
| --- | --- |
| Nœud arrêté quelques heures | Le rallumer : il se resynchronise seul |
| Disque de **données** remplacé | `garage repair -a --yes blocks` |
| Nœud perdu, métadonnées comprises | `garage layout assign <nouveau> --replace <ancien> -z lyon -c 1T`, puis `garage layout apply` |
| Vérifier l'intégrité des fichiers | `garage repair -a --yes scrub start` |
| Blocs en erreur | `garage block list-errors`, puis `garage block retry-now --all` |

La réparation est terminée quand la file de resynchronisation de `garage stats -a` revient à 0.

> [!WARNING]
> LMDB peut être corrompu par une coupure de courant : garder `metadata_auto_snapshot_interval` actif. La réplication ne protège pas d'une suppression : conserver une copie des données importantes hors de Garage.

## Mettre à jour

1. Lire le guide de la version visée.
2. `garage repair -a --yes tables`, puis vérifier avec `garage worker list` que les tâches sont terminées.
3. `garage meta snapshot --all`, puis copier le dossier des métadonnées de chaque nœud.
4. Version mineure : remplacer le binaire et redémarrer, un nœud à la fois, en contrôlant `garage status`.

Le passage de **1.x à 2.x** est une migration majeure : l'API d'administration change (`/v2/`) et `replication_mode` est remplacé par `replication_factor` et `consistency_mode`. L'essayer d'abord sur un cluster de test.

Suite : [[03-openstack-swift-openio|Swift et OpenIO]] · [[90-aide-memoire|aide-mémoire]].
