---
title: ScyllaDB
description: ScyllaDB — base compatible Cassandra (CQL, nodetool) réécrite en C++ avec une architecture par cœur (shard-per-core) pour des latences faibles et prévisibles : changement de licence en 2025 (version unique source-available), installation (script get.scylladb.com, dépôts, Docker, AMI), scylla_setup et réglages système, scylla.yaml, cqlsh, nodetool, Scylla Manager (réparations, sauvegardes), Scylla Monitoring Stack, et migration depuis Cassandra.
tags: [scylladb, cassandra, cql, nosql, faible latence]
icon: info
---

**ScyllaDB** parle le même protocole et le même CQL qu'[[01-cassandra|Apache Cassandra]] : les pilotes, `cqlsh` et la plupart des outils fonctionnent tels quels, avec beaucoup moins de nœuds pour la même charge.

> [!WARNING]
> Depuis 2025, ScyllaDB n'est plus publié en édition open source distincte : une version unique est diffusée sous licence *source-available*, gratuite jusqu'à **10 To** de disque et **50 vCPU** pour toute l'organisation, payante au-delà. Les anciennes versions open source (jusqu'à 6.2) restent sous AGPL mais ne reçoivent plus de correctifs. Vérifiez les conditions avant de déployer.

## Installation

```bash
curl -sSf get.scylladb.com/server | sudo bash          # ajoute le dépôt et installe (Debian, Ubuntu, RHEL, Rocky)
sudo scylla_setup                                        # réglages noyau, disques (XFS), réseau, IO — interactif
sudo systemctl enable --now scylla-server
nodetool status ; cqlsh 10.0.20.111
```

Docker : `scylladb/scylla` (avec `--smp` et `--memory` pour limiter les ressources). Linux uniquement en production.

`/etc/scylla/scylla.yaml` reprend les clés de Cassandra (`cluster_name`, `seeds`, `listen_address`, `rpc_address`, `endpoint_snitch`). **Scylla Manager** planifie réparations et sauvegardes vers S3 (`sctool repair`, `sctool backup`) ; la **Scylla Monitoring Stack** (Prometheus + Grafana) fournit les tableaux de bord.

## Conditions de l'usage gratuit

- Les limites (10 To, 50 vCPU) s'additionnent sur **tous** les clusters de l'organisation. Elles comptent l'espace disque total des serveurs, pas seulement les données.
- La version 1.1 du contrat réserve cet usage aux organisations sans relation commerciale avec ScyllaDB depuis douze mois. Il ne peut pas compléter un abonnement payant.
- Revendre ScyllaDB sous forme de service géré est interdit.

Un cluster de 3 nœuds de 16 vCPU en utilise 48 : la limite arrive vite. Pour rester sur une base entièrement libre, choisissez [[01-cassandra|Cassandra]].

## Différences avec Cassandra

| Point | ScyllaDB |
| --- | --- |
| Moteur | C++, sans machine virtuelle Java ni ramasse-miettes à régler |
| Processeur | Une partition de données par cœur (*shard*) : éviter les autres services sur la machine |
| Mémoire | Occupe toute la mémoire disponible, sauf avec `--memory` |
| Disques | XFS obligatoire, NVMe recommandé ; `scylla_setup` mesure leurs performances |
| Pilotes | Ceux de Cassandra fonctionnent ; les versions de ScyllaDB s'adressent directement au bon cœur |

## Exploitation courante

```bash
nodetool status                                        # UN = nœud actif et normal
nodetool snapshot -t avant-maj inventaire              # instantané local d'un keyspace
nodetool listsnapshots
nodetool clearsnapshot -t avant-maj inventaire         # sans nom ni keyspace : efface TOUS les instantanés
nodetool drain && sudo systemctl stop scylla-server    # arrêt propre avant maintenance
```

Un instantané est un ensemble de liens sur le même disque : copiez-le ailleurs, ou confiez la sauvegarde à Scylla Manager. `nodetool cleanup` libère l'espace des données qu'un nœud ne possède plus, par exemple après une baisse du facteur de réplication. Planifiez une réparation régulière, plus fréquente que `gc_grace_seconds` (10 jours par défaut) : sinon des données supprimées peuvent réapparaître. Les versions récentes écartent ce risque avec `tombstone_gc` en mode `repair` : les marques de suppression ne sont effacées qu'après une réparation, qui reste donc nécessaire.

Commandes : [[90-aide-memoire|aide-mémoire]].
