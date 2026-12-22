---
title: RethinkDB
description: RethinkDB — base documentaire JSON open source (Apache 2.0) pensée pour le temps réel (changefeeds) : état du projet (communautaire, version 2.4), installation (dépôt pour Debian, Ubuntu et RHEL, macOS, Docker), ports (8080 interface web, 28015 clients, 29015 cluster), fichier d'instance, cluster et réplication, langage ReQL, sécurité (mot de passe admin, interface à ne pas exposer), sauvegarde rethinkdb dump/restore.
tags: [rethinkdb, nosql, json, temps réel, changefeeds, reql]
icon: info
---

**RethinkDB** pousse les modifications vers les applications (**changefeeds**) au lieu de les obliger à interroger la base. Après la fermeture de la société en 2016, le projet est maintenu par la communauté (Linux Foundation) ; il reste fonctionnel mais évolue lentement — à réserver aux applications qui l'utilisent déjà.

## Installation

```bash
# Debian/Ubuntu : dépôt download.rethinkdb.com (clé et sources selon la documentation), puis
sudo apt install rethinkdb
sudo cp /etc/rethinkdb/default.conf.sample /etc/rethinkdb/instances.d/instance1.conf
sudo systemctl enable --now rethinkdb
docker run -d -p 8080:8080 -p 28015:28015 -p 29015:29015 rethinkdb:2.4
```

```ini
# /etc/rethinkdb/instances.d/instance1.conf
bind=all
server-name=rdb1
join=10.0.20.131:29015
http-port=8080
driver-port=28015
cluster-port=29015
```

Mot de passe administrateur : `r.db('rethinkdb').table('users').get('admin').update({password: 'MdpAdmin2026'})` (depuis l'onglet *Data Explorer*). > [!WARNING]
> L'interface web (8080) se connecte toujours comme **administrateur**, sans mot de passe, même si le compte `admin` en a un. Limitez-la avec `bind-http=127.0.0.1`, protégez-la par un reverse proxy authentifié, ou désactivez-la avec `no-http-admin`.

Le compte `admin` n'a pas de mot de passe à l'installation. Donnez-le dès la création de l'instance avec `--initial-password`, ou `--initial-password auto` pour un serveur qui rejoint un cluster déjà protégé. Cette option est ignorée aux démarrages suivants. Sans TLS, les mots de passe circulent en clair sur le port 28015.

```bash
rethinkdb dump -c localhost:28015 -f sauvegarde.tar.gz -p      # mot de passe demandé
rethinkdb restore sauvegarde.tar.gz -c localhost:28015 -p
```

## Changefeeds

```javascript
r.db('inventaire').table('equipements').filter({etat: 'panne'})
  .changes({includeInitial: true, squash: 1})
  .run(connexion, (erreur, flux) => flux.each((e, changement) => alerter(changement.new_val)));
```

| Option | Effet |
| --- | --- |
| `includeInitial` | Envoie d'abord l'état actuel, puis les changements |
| `squash: true` | Regroupe les modifications successives d'un même document |
| `squash: 1` | Même chose, sur une seconde environ |
| `squash: false` | Transmet chaque modification intermédiaire |

Un document **ajouté** a `old_val` à `null`, un document **supprimé** a `new_val` à `null`.

## Réplication et bascule

```javascript
r.db('inventaire').table('equipements').reconfigure({shards: 2, replicas: 3})
r.db('inventaire').table('equipements').status()
```

La bascule est automatique à partir de **trois serveurs**, tant que **plus de la moitié** des réplicas d'une partition répondent. Au-delà de cette perte, la table reste indisponible jusqu'à une réparation manuelle : `reconfigure({emergencyRepair: 'unsafe_rollback'})`, qui peut perdre des données. Changer le nombre de partitions provoque de brèves coupures : à faire hors des heures de pointe.

`rethinkdb dump` et `restore` fonctionnent à chaud, cluster en service.

Interface : [[05-interface-graphique|interfaces graphiques]] · commandes : [[90-aide-memoire|aide-mémoire]].
