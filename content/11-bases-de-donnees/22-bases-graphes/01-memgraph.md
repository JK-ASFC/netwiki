---
title: Memgraph
description: Memgraph — base de graphes en mémoire compatible Cypher et protocole Bolt (Neo4j) : licences (Community sous BSL, Enterprise), installation (Docker memgraph-mage avec algorithmes, paquets Debian/Ubuntu et RHEL, Windows et macOS via Docker), ports 7687 (Bolt) et 7444 (journaux), Memgraph Lab (interface, port 3000), mgconsole, persistance (instantanés, WAL), utilisateurs, flux Kafka, bibliothèque MAGE (PageRank, plus courts chemins), sauvegarde et cas d'usage réseau.
tags: [memgraph, graphe, cypher, bolt, neo4j, en mémoire]
icon: info
---

**Memgraph** garde le graphe **en mémoire** (avec instantanés et journal sur disque) pour des parcours très rapides, en parlant **Cypher** et le protocole **Bolt** : les pilotes et outils de [[09-neo4j/01-presentation-installation|Neo4j]] fonctionnent. Licence Community sous **BSL** ; fonctions de sécurité avancées et réplication automatique en Enterprise.

## Installation

```bash
docker run -d --name memgraph -p 7687:7687 -p 7444:7444 -v mg_data:/var/lib/memgraph memgraph/memgraph-mage   # avec la bibliothèque MAGE
docker run -d --name memgraph-lab -p 3000:3000 -e QUICK_CONNECT_MG_HOST=memgraph memgraph/lab
# Debian/Ubuntu : paquet .deb depuis memgraph.com/download, puis
sudo apt install ./memgraph_*_amd64.deb && sudo systemctl enable --now memgraph
```

Windows et macOS : Docker. Configuration : `/etc/memgraph/memgraph.conf` (`--bolt-address`, `--storage-snapshot-interval-sec`, `--storage-wal-enabled`, `--memory-limit`).

## Utilisation

```bash
mgconsole --host 127.0.0.1 --port 7687 --username admin --password "$MDP"
```

```text
CREATE USER admin IDENTIFIED BY 'MdpGraphe2026';
CREATE (:Equipement {nom: 'sw-coeur-01'})<-[:UPLINK {port: 'Gi1/0/49'}]-(:Equipement {nom: 'sw-acces-01'});
MATCH (a:Equipement)-[:UPLINK*1..3]->(c:Equipement {nom: 'sw-coeur-01'}) RETURN a.nom;
CALL pagerank.get() YIELD node, rank RETURN node.nom, rank ORDER BY rank DESC LIMIT 5;
CREATE SNAPSHOT;
```

Le premier utilisateur créé active l'authentification.

## Durabilité et sauvegarde

Le graphe vit en mémoire, mais deux mécanismes le protègent :

| Mécanisme | Rôle |
| --- | --- |
| **Instantané** | Copie complète, toutes les 300 secondes et à l'arrêt par défaut ; les trois derniers sont gardés |
| **Journal** (WAL) | Modifications depuis le dernier instantané, actif par défaut ; il exige les instantanés périodiques |

Au démarrage, Memgraph charge l'instantané le plus récent, puis rejoue le journal.

```text
CREATE SNAPSHOT;
SHOW SNAPSHOTS;
```

Copiez ensuite `/var/lib/memgraph/snapshots` vers un autre serveur : des instantanés locaux ne protègent pas d'une panne de disque. `--storage-snapshot-interval` règle la fréquence en secondes ; une valeur vide désactive les instantanés.

## Mode analytique

```text
STORAGE MODE IN_MEMORY_ANALYTICAL;      -- chargement massif ou calcul, sans transactions
STORAGE MODE IN_MEMORY_TRANSACTIONAL;   -- retour au mode normal
```

Le mode analytique charge plus vite et consomme moins, mais n'écrit **ni journal ni instantané périodique** : une coupure perd tout ce qui a été ajouté. Revenez au mode normal dès la fin du chargement : Memgraph écrit alors un instantané avant de changer de mode. Le changement est refusé si des réplicas sont enregistrés.

## Dimensionner et indexer

- La mémoire doit contenir le graphe **et** les requêtes en cours. Fixez `--memory-limit` (en Mio) sous la mémoire physique, pour que Memgraph refuse une requête au lieu d'être arrêté par le noyau.
- Créez un index sur chaque propriété de départ : `CREATE INDEX ON :Equipement(nom);`. Memgraph n'en crée pas seul.
- Vérifiez avec `EXPLAIN` qu'une requête commence par l'index, et non par `ScanAll`.
- Bornez les parcours (`*1..3`) : un parcours sans limite sur un graphe dense épuise la mémoire.

Interface : [[04-interface-graphique|Memgraph Lab]] · suite : [[02-janusgraph|JanusGraph]] · [[90-aide-memoire|aide-mémoire]].
