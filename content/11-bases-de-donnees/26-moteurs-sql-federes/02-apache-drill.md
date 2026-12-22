---
title: Apache Drill
description: Apache Drill — moteur SQL sans schéma préalable pour interroger fichiers (JSON, Parquet, CSV), bases NoSQL et sources multiples : état du projet, installation (archive en mode embarqué ou distribué avec ZooKeeper, Docker), drill-embedded et sqlline, plugins de stockage (dfs, s3, mongo, hbase, rdbms), interface web (port 8047), requêtes sur fichiers, et alternatives modernes (DuckDB, Trino).
tags: [apache drill, sql, sans schéma, json, parquet]
icon: info
---

**Apache Drill** interroge en SQL des fichiers et sources **sans définir de schéma** à l'avance (il le découvre à la lecture). Le projet est moins actif aujourd'hui : pour un usage sur un poste, [[11-duckdb/01-presentation-utilisation|DuckDB]] est plus simple ; pour un cluster, [[01-trino-presto|Trino]] est plus répandu.

```bash
tar xzf apache-drill-*.tar.gz -C /opt && /opt/apache-drill-*/bin/drill-embedded     # mode embarqué (Java 8–17)
docker run -it --name drill -p 8047:8047 apache/drill
# Distribué : conf/drill-override.conf (zk.connect), puis bin/drillbit.sh start sur chaque nœud
```

```sql
SELECT site, count(*) FROM dfs.`/srv/exports/inventaire.json` GROUP BY site;
SELECT * FROM dfs.`/srv/journaux/2026/11/*.parquet` LIMIT 10;
```

Plugins de stockage (`dfs`, `s3`, `mongo`, `hbase`, `rdbms`) configurés depuis l'interface web `http://<hôte>:8047` (onglet *Storage*).

## Espaces de travail

Un **espace de travail** (*workspace*) donne un nom court à un dossier et dit si Drill peut y écrire. Il se déclare dans la configuration du greffon `dfs` :

```json
"workspaces": {
  "exports": { "location": "/srv/exports", "writable": false },
  "resultats": { "location": "/srv/resultats", "writable": true }
}
```

```sql
SELECT * FROM dfs.exports.`inventaire.json` LIMIT 5;
```

Le même greffon lit HDFS ou S3 : la connexion se règle alors dans `core-site.xml`, comme pour Hadoop.

## Convertir des fichiers

`CREATE TABLE AS` écrit en **Parquet** par défaut, bien plus rapide à relire que du JSON ou du CSV :

```sql
CREATE TABLE dfs.resultats.`flux-novembre` AS
SELECT ts, equipement, CAST(octets AS BIGINT) AS octets FROM dfs.exports.`flux-2026-11.json`;

ALTER SESSION SET `store.format` = 'json';      -- autre format de sortie pour cette session
```

L'espace de travail de destination doit avoir `writable` à `true`.

## Mémoire

Les limites se règlent dans `conf/drill-env.sh`, puis demandent un redémarrage :

```bash
export DRILL_HEAP=${DRILL_HEAP:-"4G"}
export DRILL_MAX_DIRECT_MEMORY=${DRILL_MAX_DIRECT_MEMORY:-"8G"}
```

Les tris et agrégations utilisent la mémoire **directe**. Si une requête échoue par manque de mémoire, augmentez `DRILL_MAX_DIRECT_MEMORY`, puis l'option `planner.memory.max_query_memory_per_node` (2 Gio par requête et par nœud par défaut), ou réduisez le nombre de requêtes simultanées.

Interface : [[03-interface-graphique|interfaces graphiques]].
