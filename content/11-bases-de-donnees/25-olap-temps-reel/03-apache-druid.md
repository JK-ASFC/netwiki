---
title: Apache Druid
description: Apache Druid — base analytique temps réel pour séries d'événements (Apache 2.0) : architecture (Coordinator, Overlord, Broker, Router, Historical, MiddleManager/Indexer, stockage profond, métadonnées, ZooKeeper), installation (archive avec configurations single-server, Docker Compose, Helm), console web (port 8888), ingestion (Kafka, fichiers, S3) avec spécifications ou SQL (MSQ), rollup, granularité, rétention, requêtes Druid SQL, supervision.
tags: [apache druid, olap, temps réel, séries d'événements, kafka, rollup]
icon: info
---

**Apache Druid** ingère des flux d'événements (clics, journaux réseau, métriques) et répond en sous-seconde à des requêtes de filtrage et d'agrégation dans le temps. Le **rollup** pré-agrège à l'ingestion pour réduire fortement le volume.

## Installation

```bash
# Archive (Java 17) depuis druid.apache.org
tar xzf apache-druid-*-bin.tar.gz -C /opt && cd /opt/apache-druid-*
bin/start-druid                         # démarrage tout-en-un dimensionné automatiquement (test ou petite production)
# Console : http://<hôte>:8888
```

Production : services répartis sur plusieurs machines, **stockage profond** S3/MinIO ou HDFS, base de métadonnées PostgreSQL ou MySQL, ZooKeeper ; Helm sur Kubernetes. Linux et macOS (Windows via Docker).

## Ingestion SQL (MSQ) et requêtes

```sql
-- Depuis la console (onglet Query) : ingestion par lots depuis un fichier S3
REPLACE INTO "flux" OVERWRITE ALL
SELECT TIME_PARSE("ts") AS __time, "equipement", "dst", "octets"
FROM TABLE(EXTERN('{"type":"s3","uris":["s3://journaux/netflow-2026-11-01.json"]}', '{"type":"json"}',
  '[{"name":"ts","type":"string"},{"name":"equipement","type":"string"},{"name":"dst","type":"string"},{"name":"octets","type":"long"}]'))
PARTITIONED BY DAY;

SELECT equipement, SUM(octets) AS volume FROM flux WHERE __time > CURRENT_TIMESTAMP - INTERVAL '1' HOUR GROUP BY 1 ORDER BY 2 DESC LIMIT 10;
```

Ingestion continue : *supervisor* Kafka créé depuis la console (*Load data → Apache Kafka*). Rétention : règles du Coordinator (`loadByPeriod`, `dropForever`).

## Services

| Service | Rôle |
| --- | --- |
| **Router** | Console web et point d'entrée |
| **Broker** | Reçoit les requêtes et assemble les résultats |
| **Coordinator** | Place les segments et applique la rétention |
| **Overlord** | Répartit les tâches d'ingestion |
| **Middle Manager** ou **Indexer** | Exécute l'ingestion |
| **Historical** | Garde les segments en cache et les interroge |

Les données sont découpées en **segments** par période. Le stockage profond est la copie de référence : perdre un Historical ne perd aucune donnée.

## Rétention

Les règles sont lues **dans l'ordre** ; la première qui correspond s'applique. Pour garder 90 jours :

```json
[
  { "type": "loadByPeriod", "period": "P90D", "includeFuture": true, "tieredReplicants": { "_default_tier": 2 } },
  { "type": "dropForever" }
]
```

```bash
curl -s -X POST -H 'Content-Type: application/json' -d @regles.json \
  http://druid.corp.exemple.fr:8888/druid/coordinator/v1/rules/flux
```

Sans `dropForever` à la fin, la règle par défaut `loadForever` garde tout. Les segments retirés restent dans le stockage profond, marqués « inutilisés » : une tâche **kill** les efface définitivement. Sans elle, l'espace S3 continue d'augmenter.

## Modéliser

- **`__time`** est obligatoire et sert de premier filtre : toujours limiter la période dans une requête.
- **Rollup** : agréger à la minute ou à l'heure dès l'ingestion divise souvent le volume, mais le détail est perdu.
- **Taille des segments** : beaucoup de petits segments ralentissent tout. La compaction automatique, réglée dans la console, les fusionne.
- **Mises à jour** : Druid remplace une période entière (`REPLACE INTO … OVERWRITE WHERE`), pas une ligne isolée. Pour des données souvent modifiées, choisir une autre base.
- **Jointures** : dénormaliser avant l'ingestion ; les jointures entre deux grandes tables restent coûteuses.

Interface : [[04-interface-graphique|interfaces graphiques]] · commandes : [[90-aide-memoire|aide-mémoire]].
