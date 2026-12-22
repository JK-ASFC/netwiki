---
title: SeaweedFS
description: SeaweedFS — stockage distribué de fichiers et d'objets (Apache 2.0) optimisé pour des milliards de petits fichiers : architecture (master, volume servers, filer, passerelle S3), installation (binaire weed unique sur Linux, macOS, Windows, Docker, Helm), démarrage tout-en-un ou séparé, réplication (codes 000 à 200), API S3 et identités, montage FUSE, WebDAV, réplication inter-sites, codage d'effacement, interface web et commandes weed shell.
tags: [seaweedfs, stockage objet, s3, petits fichiers, distribué]
icon: info
---

**SeaweedFS** stocke efficacement d'énormes quantités de **petits fichiers** (images, pièces jointes, journaux) : les métadonnées des volumes sont en mémoire, chaque lecture ne coûte qu'un accès disque. Il propose une **API S3**, un *filer* (arborescence de fichiers), FUSE et WebDAV — une alternative à [[07-minio/01-presentation-installation|MinIO]].

| Composant | Port | Rôle |
| --- | --- | --- |
| master | 9333 | Topologie, attribution des volumes |
| volume | 8080 | Stockage des données |
| filer | 8888 | Arborescence, métadonnées (LevelDB, PostgreSQL, Redis…) |
| s3 | 8333 | Passerelle S3 |

## Installation

```bash
# Binaire unique « weed » (versions GitHub) ou Docker
weed server -dir=/srv/seaweed -master.port=9333 -volume.port=8080 -filer -s3 -s3.config=/etc/seaweedfs/s3.json   # tout-en-un
docker run -d -p 9333:9333 -p 8080:8080 -p 8888:8888 -p 8333:8333 -v /srv/seaweed:/data chrislusf/seaweedfs server -dir=/data -filer -s3
```

En production : 3 masters (`-peers`), plusieurs volume servers avec `-dataCenter` et `-rack`, réplication par défaut `-defaultReplication=010` (une copie sur un autre rack).

```json
{
  "identities": [
    { "name": "sauvegardes", "credentials": [{ "accessKey": "SAUVACCES", "secretKey": "SecretSauv2026" }], "actions": ["Read", "Write", "List", "Tagging"] }
  ]
}
```

```bash
aws --endpoint-url http://seaweed1:8333 s3 mb s3://sauvegardes
weed mount -filer=seaweed1:8888 -dir=/mnt/seaweed          # FUSE
echo "volume.list" | weed shell -master=seaweed1:9333
```

## Réplication

Le code à trois chiffres indique le nombre de copies **supplémentaires** : dans un autre centre de données, dans une autre baie, puis sur un autre serveur de la même baie.

| Code | Copies au total | Placement |
| --- | --- | --- |
| `000` | 1 | Aucune copie |
| `001` | 2 | Autre serveur, même baie |
| `010` | 2 | Autre baie, même centre |
| `100` | 2 | Autre centre de données |
| `200` | 3 | Deux autres centres de données |

Pour des données rarement lues, le **codage d'effacement** 10+4 coûte moins de place : jusqu'à 4 fragments sur 14 peuvent manquer. Il faut au moins 4 serveurs de volumes pour survivre à la perte de l'un d'eux.

## Démarrage séparé

```bash
weed master -mdir=/srv/seaweed/master -peers=seaweed1:9333,seaweed2:9333,seaweed3:9333 -defaultReplication=010
weed volume -dir=/srv/seaweed/vol -max=0 -minFreeSpace=10GiB -master=seaweed1:9333,seaweed2:9333,seaweed3:9333 -dataCenter=dc1 -rack=baie1
weed scaffold -config=filer -output=/etc/seaweedfs/         # modèle filer.toml : choix de la base de métadonnées
weed filer -master=seaweed1:9333,seaweed2:9333,seaweed3:9333
weed s3 -filer=seaweed1:8888 -config=/etc/seaweedfs/s3.json
weed webdav -filer=seaweed1:8888                            # port 7333
```

`-max=0` calcule le nombre de volumes d'après l'espace libre. Pour un simple essai, `weed mini -dir=/srv/seaweed` lance tous les composants dans un seul processus.

## Administration avec `weed shell`

```text
> lock                                                      (verrou exclusif, à prendre avant toute modification)
> cluster.check
> volume.list
> volume.fix.replication                                    (simulation ; ajouter -apply pour agir)
> volume.balance -apply
> volume.vacuum -garbageThreshold=0.3                       (récupérer l'espace des fichiers supprimés)
> ec.encode -collection=archives -fullPercent=95 -quietFor=1h
> ec.rebuild -apply                                         (recréer les fragments manquants)
> volumeServer.evacuate -node seaweed4:8080 -apply          (vider un serveur avant de l'arrêter)
> unlock
```

La plupart des commandes de réparation **simulent** tant que `-apply` n'est pas indiqué.

### Compartiments et comptes S3

```text
> s3.bucket.create -name sauvegardes -owner sauvegardes
> s3.bucket.quota -name=sauvegardes -op=set -sizeMB=512000
> s3.bucket.versioning -name sauvegardes -enable
> s3.configure -user=sauvegardes -actions=Read,Write,List,Tagging -buckets=sauvegardes -access_key=SAUVACCES -secret_key=SecretSauv2026 -apply
> s3.clean.uploads -timeAgo 24h                             (envois en plusieurs parties abandonnés)
```

`s3.bucket.create` accepte `-withLock` pour rendre les objets **non modifiables** (WORM) : ce choix ne peut pas être annulé.

## Sauvegarde et second site

```bash
echo "fs.meta.save -o /srv/sauvegarde/filer.meta /" | weed shell -master=seaweed1:9333     # métadonnées du filer
weed filer.sync -a=seaweed1:8888 -b=secours1:8888 -isActivePassive                         # site principal vers site de secours
```

Les métadonnées du filer sont aussi importantes que les données : sans elles, les volumes contiennent des blocs sans nom ni dossier. `fs.meta.load` les recharge.

## Sécurité

Par défaut, les ports `master`, `volume` et `filer` n'ont **aucune authentification**. Limitez-les au réseau de stockage, générez `security.toml` avec `weed scaffold -config=security` pour activer les jetons JWT et le TLS mutuel, et ne publiez que la passerelle S3 derrière un reverse proxy HTTPS.

Suite : [[02-garage|Garage]] · [[03-openstack-swift-openio|Swift et OpenIO]] · [[90-aide-memoire|aide-mémoire]].
