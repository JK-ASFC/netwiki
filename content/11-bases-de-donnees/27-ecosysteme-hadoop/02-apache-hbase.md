---
title: Apache HBase
description: Apache HBase — base NoSQL orientée colonnes sur HDFS, modèle de Bigtable : architecture (HMaster, RegionServers, régions, ZooKeeper, HDFS), installation (mode autonome pour test, cluster sur Hadoop, Docker), hbase-site.xml, shell HBase (create, put, get, scan, disable, drop, status), clés de ligne et familles de colonnes, compaction et découpage de régions, interfaces web (16010, 16030), instantanés, réplication, sauvegarde et alternatives.
tags: [apache hbase, hadoop, nosql, hdfs, bigtable, zookeeper]
icon: info
---

**HBase** offre des lectures et écritures aléatoires rapides sur des tables de milliards de lignes stockées dans **HDFS**. On le trouve dans les plates-formes Hadoop historiques (télécoms, IoT, compteurs), souvent derrière des applications plutôt qu'interrogé à la main. Pour un nouveau projet hors Hadoop, [[15-cassandra-scylladb/01-cassandra|Cassandra]] est souvent plus simple à exploiter.

## Installation (test autonome)

```bash
tar xzf hbase-2.*-bin.tar.gz -C /opt && cd /opt/hbase-2.*
export JAVA_HOME=/usr/lib/jvm/java-11-openjdk-amd64
bin/start-hbase.sh            # mode autonome : ZooKeeper et stockage local intégrés
bin/hbase shell
```

En cluster : `conf/hbase-site.xml` avec `hbase.rootdir=hdfs://nn:8020/hbase`, `hbase.cluster.distributed=true`, `hbase.zookeeper.quorum=zk1,zk2,zk3` ; fichier `conf/regionservers`. Interfaces : HMaster `http://<master>:16010`, RegionServer `:16030`.

```text
hbase> create 'mesures', {NAME => 'm', VERSIONS => 3, TTL => 7776000, COMPRESSION => 'SNAPPY'}
hbase> put 'mesures', 'sw-coeur-01#20261102T1000', 'm:cpu', '42'
hbase> get 'mesures', 'sw-coeur-01#20261102T1000'
hbase> scan 'mesures', {ROWPREFIXFILTER => 'sw-coeur-01#202611', LIMIT => 10}
hbase> status 'detailed'
hbase> snapshot 'mesures', 'mesures-2026-11-02'
```

La **clé de ligne** détermine la répartition : préfixer par l'équipement (ou un sel) évite qu'une seule région reçoive toutes les écritures récentes.

## Instantanés et sauvegarde

Un instantané ne copie pas les données : il retient les fichiers existants. Il est donc rapide, et utile avant toute opération risquée.

```text
hbase> snapshot 'mesures', 'avant-migration'
hbase> list_snapshots
hbase> clone_snapshot 'avant-migration', 'mesures_essai'     (nouvelle table, sans copie)
hbase> disable 'mesures'
hbase> restore_snapshot 'avant-migration'                     (revient à l'état de l'instantané)
hbase> enable 'mesures'
hbase> delete_snapshot 'avant-migration'
```

Un instantané reste dans le **même** HDFS : ce n'est pas une sauvegarde. Pour le copier vers un autre cluster :

```bash
hbase org.apache.hadoop.hbase.snapshot.ExportSnapshot -snapshot avant-migration -copy-to hdfs://nn-secours:8020/hbase -mappers 16
```

L'export lance un travail MapReduce. Tant qu'un instantané existe, l'espace des fichiers qu'il retient n'est pas libéré : supprimez les anciens.

## Bien choisir la clé de ligne

| Clé | Résultat |
| --- | --- |
| Date en premier (`20261102T1000#sw-01`) | Toutes les écritures récentes arrivent sur **une seule** région |
| Équipement en premier (`sw-01#20261102T1000`) | Écritures réparties, lecture rapide d'un équipement |
| Sel devant (`07#sw-01#20261102T1000`) | Répartition maximale, mais une lecture par plage doit interroger chaque sel |

Gardez peu de familles de colonnes, avec des noms courts : ils sont répétés dans chaque cellule.

## Réparer

Avec HBase 2, l'outil de réparation est **HBCK2**, distribué à part dans `hbase-operator-tools`. N'utilisez **jamais** l'ancien `hbck` de HBase 1 en réparation sur un cluster 2.x : il peut aggraver les dégâts. Commencez par lire les journaux du HMaster et la page `:16010`, qui liste les régions en transition.

Suite : [[03-apache-kudu|Kudu]] · [[90-aide-memoire|aide-mémoire]].
