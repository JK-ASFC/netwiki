---
title: Apache Hive
description: Apache Hive — entrepôt de données SQL sur Hadoop (HDFS ou stockage objet) : rôle actuel (Hive Metastore comme catalogue partagé par Spark, Trino, Impala), versions 3 et 4, composants (HiveServer2, Metastore, moteur Tez), installation (archives, Docker apache/hive, distributions), configuration hive-site.xml (base du Metastore PostgreSQL ou MySQL), schematool, beeline, tables gérées et externes, partitions, formats ORC et Parquet, tables ACID et Iceberg, sécurité (Kerberos, Ranger).
tags: [apache hive, hadoop, metastore, entrepôt de données, beeline, sql]
icon: info
---

**Hive** a popularisé le SQL sur Hadoop. Aujourd'hui, son composant le plus utilisé est le **Hive Metastore** : le **catalogue** (bases, tables, partitions, emplacements des fichiers) partagé par Spark, [[26-moteurs-sql-federes/01-trino-presto|Trino]] et Impala, même sans exécuter de requêtes Hive.

| Composant | Rôle | Port |
| --- | --- | --- |
| **Metastore** | Catalogue des tables (base PostgreSQL/MySQL derrière) | 9083 (Thrift) |
| **HiveServer2** | Point d'entrée SQL (JDBC/ODBC) | 10000, interface 10002 |
| Moteur | Tez (MapReduce historique) | — |

## Metastore seul (cas le plus fréquent)

```bash
docker run -d --name metastore -p 9083:9083 -e SERVICE_NAME=metastore -e DB_DRIVER=postgres \
  -e SERVICE_OPTS="-Djavax.jdo.option.ConnectionURL=jdbc:postgresql://srv-db-01:5432/metastore -Djavax.jdo.option.ConnectionUserName=hive -Djavax.jdo.option.ConnectionPassword=MdpHive2026" \
  apache/hive:4.0.1
```

Installation manuelle : archive Hive + Hadoop (bibliothèques client), `hive-site.xml` (`javax.jdo.option.*`, `hive.metastore.warehouse.dir` vers HDFS ou `s3a://`), initialisation du schéma :

```bash
$HIVE_HOME/bin/schematool -dbType postgres -initSchema
$HIVE_HOME/bin/hive --service metastore &
$HIVE_HOME/bin/hiveserver2 &
beeline -u jdbc:hive2://srv-hive:10000/default -n jk
```

```sql
CREATE EXTERNAL TABLE journaux (ts TIMESTAMP, equipement STRING, message STRING)
PARTITIONED BY (jour STRING) STORED AS PARQUET LOCATION 's3a://lac/journaux/';
MSCK REPAIR TABLE journaux;        -- découvrir les partitions présentes dans le stockage
SELECT equipement, count(*) FROM journaux WHERE jour = '2026-11-01' GROUP BY equipement;
```

Sécurité en production : Kerberos ([[04-kerberos/01-presentation-installation|Kerberos]]), autorisations Apache Ranger, TLS sur HiveServer2.

## Tables transactionnelles (ACID)

Les commandes `UPDATE`, `DELETE` et `MERGE` demandent une table gérée avec `transactional=true` et le gestionnaire de transactions suivant :

```xml
<!-- hive-site.xml -->
<property><name>hive.support.concurrency</name><value>true</value></property>
<property><name>hive.txn.manager</name><value>org.apache.hadoop.hive.ql.lockmgr.DbTxnManager</value></property>
<property><name>hive.exec.dynamic.partition.mode</name><value>nonstrict</value></property>
```

```sql
CREATE TABLE equipements (id INT, nom STRING, site STRING) STORED AS ORC TBLPROPERTIES ('transactional'='true');
ALTER TABLE equipements COMPACT 'major' AND WAIT;     -- fusionner les petits fichiers de modifications
SHOW COMPACTIONS;
```

Chaque modification ajoute de petits fichiers ; la **compaction** les fusionne. Hive la déclenche seul en temps normal : la commande manuelle sert après un gros chargement, ou si elle est désactivée sur la table. Avec `DbTxnManager`, des verrous sont posés sur **toutes** les tables, même non transactionnelles.

## Tables Iceberg

Hive 4 prend en charge **Iceberg** sans bibliothèque à ajouter. C'est le meilleur choix quand Spark ou Trino écrivent dans les mêmes tables.

```sql
CREATE TABLE flux (ts TIMESTAMP, equipement STRING, octets BIGINT) STORED BY ICEBERG TBLPROPERTIES ('format-version'='2');
ALTER TABLE journaux CONVERT TO ICEBERG;              -- table externe existante
```

## Statistiques

```sql
ANALYZE TABLE equipements COMPUTE STATISTICS;
ANALYZE TABLE equipements COMPUTE STATISTICS FOR COLUMNS;
DESCRIBE FORMATTED equipements site;                  -- statistiques de la colonne « site »
```

Sans statistiques à jour, l'optimiseur choisit mal l'ordre des jointures : première chose à vérifier quand une requête est devenue lente.

## Exploitation

- **Sauvegarde** : la base PostgreSQL ou MySQL du Metastore contient tout le catalogue. La perdre rend les fichiers illisibles comme tables, même s'ils sont intacts.
- **Mise à jour** : sauvegarder cette base, puis mettre à niveau son schéma avec `schematool`. Hive vérifie que la version du schéma correspond à celle du programme.
- **Table externe** : `DROP TABLE` retire la définition et laisse les fichiers. Sur une table **gérée**, les données sont supprimées aussi.

Suite : [[02-apache-hbase|HBase]] · [[03-apache-kudu|Kudu]] · [[90-aide-memoire|aide-mémoire]].
