---
title: rqlite
description: Répliquer une base SQLite avec rqlite — cluster de trois nœuds, authentification, API HTTP, lectures cohérentes, sauvegarde, restauration et perte de quorum.
tags: [rqlite, sqlite, raft, cluster, haute disponibilité]
icon: copy
verifie: 2026-12-26
version_testee: rqlite 10.11.0
source: https://rqlite.io/docs/
---

**rqlite** réplique une base [[06-sqlite/01-presentation-utilisation|SQLite]] sur plusieurs machines avec l'algorithme **Raft**. Un seul programme, une API HTTP, et la base reste disponible tant qu'une **majorité** de nœuds répond. Il vise la disponibilité, pas la vitesse d'écriture : chaque nœud garde toutes les données et toutes les écritures passent par le nœud meneur.

| Nœuds | Majorité | Pannes supportées |
| --- | --- | --- |
| 1 | 1 | 0 |
| 3 | 2 | 1 |
| 5 | 3 | 2 |

## Installer

```bash
curl -LO https://github.com/rqlite/rqlite/releases/download/v10.11.0/rqlite-v10.11.0-linux-amd64.tar.gz
tar xzf rqlite-v10.11.0-linux-amd64.tar.gz
sudo install rqlite-v10.11.0-linux-amd64/rqlited rqlite-v10.11.0-linux-amd64/rqlite /usr/local/bin/
```

`rqlited` est le serveur, `rqlite` le client. Une image Docker `rqlite/rqlite` existe aussi. Ports par défaut : **4001** pour l'API et **4002** entre les nœuds.

## Créer les comptes

Sans fichier d'authentification, n'importe qui peut lire et écrire. Créer `/etc/rqlite/auth.json`, identique sur chaque nœud :

```json
[
  {"username": "admin", "password": "remplacer-admin", "perms": ["all"]},
  {"username": "appli", "password": "remplacer-appli", "perms": ["execute", "query"]},
  {"username": "sauvegarde", "password": "remplacer-sauvegarde", "perms": ["backup"]},
  {"username": "noeud", "password": "remplacer-noeud", "perms": ["join"]}
]
```

Les mots de passe y sont **en clair** : limiter le fichier au compte du service, avec les droits `0600`.

## Démarrer un cluster

Sur le premier nœud :

```bash
rqlited -node-id 1 -http-addr 10.0.20.11:4001 -raft-addr 10.0.20.11:4002 \
  -auth /etc/rqlite/auth.json /var/lib/rqlite
```

Sur les deux autres, avec leur propre numéro et leur propre adresse :

```bash
rqlited -node-id 2 -http-addr 10.0.20.12:4001 -raft-addr 10.0.20.12:4002 \
  -auth /etc/rqlite/auth.json -join 10.0.20.11:4002 -join-as noeud /var/lib/rqlite
```

`-join` vise le port **Raft** (4002), pas celui de l'API. Le dossier de données se place à la fin.

> [!WARNING] Chiffrer les échanges
> Sans HTTPS, identifiants et données circulent en clair. `-http-cert` et `-http-key` protègent l'API, `-node-cert` et `-node-key` les échanges entre nœuds. À défaut, garder le cluster dans un réseau privé.

## Utiliser

```bash
curl -u appli:remplacer-appli -XPOST '10.0.20.11:4001/db/execute?pretty' \
  -H 'Content-Type: application/json' \
  -d '["CREATE TABLE client (id INTEGER PRIMARY KEY, nom TEXT)", ["INSERT INTO client(nom) VALUES(?)", "Jean"]]'
curl -u appli:remplacer-appli -G 10.0.20.12:4001/db/query --data-urlencode 'q=SELECT * FROM client'
```

On peut interroger n'importe quel nœud : il transmet la demande au meneur. Le client interactif accepte le SQL et des commandes à point :

```bash
rqlite -H 10.0.20.11 -p 4001 -u admin:remplacer-admin
```

| Commande | Rôle |
| --- | --- |
| `.nodes` | État des nœuds et meneur |
| `.tables`, `.schema` | Tables et leur définition |
| `.backup FICHIER` | Sauvegarde au format SQLite |
| `.dump FICHIER` | Sauvegarde en texte SQL |
| `.remove ID` | Retirer un nœud du cluster |

## Cohérence des lectures

| Niveau | Comportement |
| --- | --- |
| `weak` (défaut) | Lu chez le meneur ; convient presque toujours |
| `linearizable` | Le meneur vérifie d'abord qu'il l'est encore ; plus lent |
| `none` | Lu sur le nœud contacté, même isolé ; données peut-être anciennes |

Le niveau se choisit dans l'adresse, par exemple `/db/query?level=none`.

## Sauvegarder et restaurer

La réplication ne protège pas d'un `DELETE` malheureux, aussitôt copié partout :

```bash
curl -u sauvegarde:remplacer-sauvegarde 10.0.20.11:4001/db/backup -o rqlite.sqlite3
sqlite3 rqlite.sqlite3 'PRAGMA integrity_check;'
```

Restaurer de préférence sur un cluster **neuf et vide** :

```bash
curl -u admin:remplacer-admin -XPOST 10.0.20.11:4001/db/load \
  -H 'Content-type: application/octet-stream' --data-binary @rqlite.sqlite3
```

Pour une grosse base, `/boot` est plus rapide mais ne marche que sur un nœud **seul** ; ajouter les autres ensuite.

## Panne d'un nœud

Un nœud arrêté se relance simplement : il rattrape son retard. Pour l'exclure définitivement, utiliser `.remove` avec son numéro.

Si la **majorité** est perdue pour de bon, le cluster ne répond plus. Arrêter les nœuds restants, puis créer dans le dossier `raft/` de chacun un même fichier `peers.json` listant les nœuds à garder, et les redémarrer :

```json
[
  {"id": "1", "address": "10.0.20.11:4002", "non_voter": false}
]
```

Des écritures récentes peuvent manquer après cette opération.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| « leader not found » | Majorité de nœuds perdue | Relancer un nœud ; en attendant, lire avec `level=none` |
| Erreur HTTP 401 | Compte absent ou droit manquant | Vérifier `perms` dans le fichier d'authentification |
| Un nœud ne rejoint pas | Port de l'API donné à `-join`, ou compte sans droit `join` | Donner le port Raft et `-join-as` |
| État du cluster | Contrôle rapide | `curl -u admin:remplacer-admin 10.0.20.11:4001/readyz` |

## Voir aussi

- [[01-cockroachdb|CockroachDB]], pour répartir aussi les données.
- [[02-postgresql/01-presentation|PostgreSQL]], quand une base unique et sa réplique suffisent.
