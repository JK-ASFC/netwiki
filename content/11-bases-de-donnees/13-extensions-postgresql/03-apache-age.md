---
title: Apache AGE
description: Apache AGE — extension PostgreSQL (Apache 2.0) ajoutant les graphes et le langage openCypher dans la même base que les données relationnelles : versions de PostgreSQL prises en charge, installation (compilation, paquets communautaires, Docker apache/age), chargement (CREATE EXTENSION, LOAD, search_path), create_graph, requêtes cypher() dans SQL, type agtype, exemple de topologie réseau, AGE Viewer et limites.
tags: [apache age, postgresql, graphe, cypher, opencypher, extension]
icon: info
---

**Apache AGE** (*A Graph Extension*) permet d'écrire des requêtes **openCypher** (le langage de [[09-neo4j/01-presentation-installation|Neo4j]]) dans [[02-postgresql/01-presentation|PostgreSQL]] et de les mélanger au SQL : utile pour modéliser une **topologie réseau** ou des dépendances applicatives à côté de l'inventaire relationnel.

## Installation

```bash
# Compilation pour la version de PostgreSQL installée (branche correspondante, ex. PG17)
sudo apt install postgresql-server-dev-17 build-essential flex bison
git clone --branch PG17 https://github.com/apache/age.git && cd age
make PG_CONFIG=/usr/lib/postgresql/17/bin/pg_config && sudo make install PG_CONFIG=/usr/lib/postgresql/17/bin/pg_config
# Test rapide : docker run -d -e POSTGRES_PASSWORD=test -p 5455:5432 apache/age
```

Windows et macOS : via Docker (pas de paquet officiel).

## Utilisation

```sql
CREATE EXTENSION age;
LOAD 'age';
SET search_path = ag_catalog, "$user", public;
SELECT create_graph('reseau');

SELECT * FROM cypher('reseau', $$
  CREATE (c:Coeur {nom: 'sw-coeur-01'}), (a1:Acces {nom: 'sw-acces-01'}), (a2:Acces {nom: 'sw-acces-02'}),
         (a1)-[:UPLINK {port: 'Gi1/0/49'}]->(c), (a2)-[:UPLINK {port: 'Gi1/0/49'}]->(c)
$$) AS (r agtype);

-- Quels commutateurs d'accès perdent leur uplink si le cœur tombe ?
SELECT * FROM cypher('reseau', $$
  MATCH (a:Acces)-[:UPLINK]->(:Coeur {nom: 'sw-coeur-01'}) RETURN a.nom
$$) AS (nom agtype);
```

`LOAD 'age'` et le `search_path` sont à refaire à chaque session (ou à mettre dans `session_preload_libraries` et la configuration du rôle). Visualisation : **AGE Viewer** (application web du projet).

## Importer depuis des fichiers CSV

```sql
SELECT create_vlabel('reseau', 'Equipement');
SELECT create_elabel('reseau', 'UPLINK');
SELECT load_labels_from_file('reseau', 'Equipement', '/srv/import/equipements.csv');
SELECT load_edges_from_file('reseau', 'UPLINK', '/srv/import/liaisons.csv');
```

```text
equipements.csv : id,nom,site
liaisons.csv    : start_id,start_vertex_type,end_id,end_vertex_type,port
```

Les fichiers sont lus par le **serveur** PostgreSQL. Les identifiants des liaisons doivent être ceux du fichier des sommets. Si celui-ci n'a pas de colonne `id`, passer `false` en quatrième argument de `load_labels_from_file`.

## Mélanger graphe et tables

```sql
-- Contrats de maintenance (table classique) des équipements reliés au cœur
SELECT c.fournisseur, c.echeance, g.nom
FROM contrats c
JOIN cypher('reseau', $$
  MATCH (a:Acces)-[:UPLINK]->(:Coeur) RETURN a.nom
$$) AS g(nom agtype) ON c.equipement = trim(both '"' FROM g.nom::text);
```

C'est l'intérêt principal d'AGE : une seule base, une seule sauvegarde, les droits et la réplication de PostgreSQL. Le résultat d'une requête Cypher est de type `agtype` ; il faut le convertir pour le comparer à une colonne ordinaire.

## Droits et entretien

```sql
GRANT USAGE ON SCHEMA ag_catalog TO appli;
GRANT USAGE ON SCHEMA reseau TO appli;
GRANT SELECT ON ALL TABLES IN SCHEMA reseau TO appli;
SELECT * FROM ag_catalog.ag_graph;            -- graphes existants
SELECT drop_graph('reseau', true);            -- supprime le graphe et tout son contenu
```

- Un compte qui n'est pas superutilisateur ne peut charger l'extension que si `age.so` est lié dans le dossier `plugins` de PostgreSQL.
- Chaque graphe est un **schéma** PostgreSQL et chaque étiquette une **table** : `VACUUM`, `ANALYZE` et `pg_dump` s'appliquent normalement.
- Avant une mise à jour majeure de PostgreSQL, vérifier qu'une version d'AGE existe pour elle : l'extension suit avec retard.
- Un parcours de longueur variable (`-[:UPLINK*1..5]->`) devient vite coûteux : toujours fixer une borne.

Suite : [[04-pgvector|pgvector]] · [[90-aide-memoire|aide-mémoire]].
