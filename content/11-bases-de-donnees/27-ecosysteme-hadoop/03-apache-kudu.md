---
title: Apache Kudu
description: Apache Kudu — stockage en colonnes modifiable pour l'analytique rapide sur données qui changent (complément de HDFS dans l'écosystème Hadoop) : architecture (masters et tablet servers, Raft), installation (paquets de distributions Hadoop, compilation, Docker), tables avec clé primaire et partitionnement (hash, range), accès via Impala, Spark ou Trino, kudu CLI (cluster ksck, table list, tserver), interfaces web (8051, 8050), sauvegarde et état du projet.
tags: [apache kudu, hadoop, colonnes, impala, analytique]
icon: info
---

**Kudu** combine stockage **en colonnes** (analyses rapides) et **mises à jour par clé primaire** (ce que les fichiers Parquet sur HDFS ne permettent pas). On l'interroge surtout via **Impala**, Spark ou [[26-moteurs-sql-federes/01-trino-presto|Trino]]. Le projet est peu actif : les formats de tables ouverts (Iceberg, Delta) répondent aujourd'hui au même besoin sur stockage objet.

```bash
docker run -d --name kudu-master -p 7051:7051 -p 8051:8051 apache/kudu:latest master
docker run -d --name kudu-tserver -p 7050:7050 -p 8050:8050 -e KUDU_MASTERS=kudu-master apache/kudu:latest tserver
kudu cluster ksck kudu-master:7051            # vérification de cohérence du cluster
kudu table list kudu-master:7051
```

```sql
-- Depuis Impala
CREATE TABLE etat_equipements (equipement STRING PRIMARY KEY, site STRING, statut STRING, maj TIMESTAMP)
PARTITION BY HASH(equipement) PARTITIONS 8 STORED AS KUDU;
UPSERT INTO etat_equipements VALUES ('sw-coeur-01', 'paris', 'up', now());
```

Interfaces : master `http://<hôte>:8051`, tablet server `:8050`.

## Exploitation

```bash
M=kudu-master1:7051,kudu-master2:7051,kudu-master3:7051
kudu cluster ksck $M                                        # à lancer avant et après chaque intervention
kudu cluster rebalance $M                                   # répartir les réplicas entre les serveurs
kudu cluster rebalance $M --ignored_tservers=UUID_SERVEUR   # sans tenir compte d'un serveur
kudu tablet leader_step_down $M ID_TABLETTE                 # céder le rôle de meneur
```

### Redémarrer un serveur sans gêner les requêtes

```bash
kudu tserver quiesce start kudu-ts2:7050     # n'héberge plus de meneur, refuse les nouvelles lectures
kudu tserver quiesce start kudu-ts2:7050 --error_if_not_fully_quiesced   # à répéter jusqu'au succès
sudo systemctl restart kudu-tserver
kudu cluster ksck $M                         # attendre un résultat correct avant le suivant
```

Une table avec un **facteur de réplication de 1** n'a pas d'autre copie : son serveur ne devient jamais totalement inactif et elle est indisponible pendant le redémarrage. Déplacez-la d'abord avec `kudu cluster rebalance`, ou prévoyez 3 réplicas.

## Sauvegarde

Depuis la version 1.10, Kudu fournit des sauvegardes **complètes et incrémentales** table par table, avec leur restauration, sous forme de travaux Spark. Comptez environ 1 Gio de mémoire d'exécuteur pour 50 colonnes. Les tables à clé primaire non unique ou à colonne auto-incrémentée ne peuvent pas être restaurées ainsi.

Copier les dossiers d'un nœud arrêté reste possible, mais cette copie ne se restaure que sur la **même machine** : son nom est enregistré dans les données.

## Points de vigilance

- **Horloge** : masters et tablet servers s'arrêtent si l'heure n'est plus synchronisée. Surveillez NTP ou chrony.
- **Journal d'écriture** (WAL) : il ne peut se trouver que sur **un seul disque** ; choisissez un SSD.
- **Partitions** : `HASH` répartit les écritures, `RANGE` par date permet de supprimer un mois entier d'un coup. Les deux se combinent.

Commandes : [[90-aide-memoire|aide-mémoire]].
