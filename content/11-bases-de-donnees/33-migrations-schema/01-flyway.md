---
title: Flyway
description: Versionner un schéma avec Flyway — fichiers V et R, flyway.toml, migrate, validate, baseline d'une base existante, réparation et intégration continue.
tags: [flyway, migration, schéma, sql, ci]
icon: git-branch-plus
verifie: 2026-12-26
version_testee: Flyway OSS 13.15.0 (PostgreSQL 16)
source: https://github.com/flyway/flyway/tree/main/documentation
---

**Flyway** applique des fichiers SQL **dans l'ordre et une seule fois**, puis note chacun dans une table de la base. Toutes les bases (développement, recette, production) passent ainsi par les mêmes étapes. L'édition OSS est sous licence Apache 2.0 ; des fonctions sont réservées aux éditions payantes de Redgate, dont le retour arrière.

## Installer

L'archive Linux contient son propre Java et les pilotes courants :

```bash
curl -LO https://github.com/flyway/flyway/releases/download/flyway-13.15.0/flyway-commandline-13.15.0-linux-x64.tar.gz
sudo tar xzf flyway-commandline-13.15.0-linux-x64.tar.gz -C /opt
sudo ln -s /opt/flyway-13.15.0/flyway /usr/local/bin/flyway
flyway version
```

Avec Docker, monter le dossier du projet :

```bash
docker run --rm -e FLYWAY_MDP -v "$PWD:/flyway/project" flyway/flyway -workingDirectory=project info
```

## Nommer les migrations

| Fichier | Type | Quand il est joué |
| --- | --- | --- |
| `V1__creer_client.sql` | Versionnée | Une seule fois, dans l'ordre des versions |
| `R__vue_client.sql` | Répétable | À chaque changement du fichier, après les versionnées |

Le nom contient **deux** traits de soulignement après la version. Les répétables conviennent aux vues et aux fonctions, écrites avec `CREATE OR REPLACE`.

```sql
-- sql/V1__creer_client.sql
CREATE TABLE client (
  id  bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nom text NOT NULL
);
```

## Configurer

Fichier `flyway.toml`, à la racine du projet :

```toml
[environments.recette]
url = "jdbc:postgresql://localhost:5432/boutique"
user = "appli"
password = "${env.FLYWAY_MDP}"

[flyway]
environment = "recette"
locations = ["filesystem:sql"]
```

Le mot de passe est lu dans la variable `FLYWAY_MDP` : le fichier peut aller dans Git.

## Appliquer

```bash
flyway testConnection
flyway info
flyway migrate
flyway validate
```

| Commande | Effet |
| --- | --- |
| `testConnection` | Vérifie l'accès à la base |
| `info` | Liste les migrations et leur état |
| `migrate` | Applique celles qui manquent |
| `validate` | Compare les fichiers à ce qui a été appliqué |
| `repair` | Corrige la table d'historique |
| `baseline` | Prend une base existante comme point de départ |
| `clean` | **Vide le schéma entier**, bloqué par défaut |

L'historique est dans la table `flyway_schema_history`.

## Reprendre une base existante

Sur une base déjà remplie, `migrate` refuse d'avancer. Indiquer la version qui correspond à son état :

```bash
flyway -baselineVersion=1 -baselineDescription="Schema existant" baseline
flyway migrate
```

Les migrations jusqu'à la version 1 sont alors ignorées, et la 2 est la première jouée.

## Corriger une erreur

- **Ne jamais modifier une migration déjà appliquée** : Flyway compare les sommes de contrôle et s'arrête. Écrire une nouvelle migration.
- Si le fichier a seulement été reformaté (commentaire, espaces), `flyway repair` enregistre la nouvelle somme.
- La commande `undo` n'existe pas dans l'édition OSS. Prévoir une migration qui défait le changement, et une [[02-postgresql/05-sauvegarde-pitr|sauvegarde]] avant chaque passage en production.

## Dépannage

| Message | Cause | Solution |
| --- | --- | --- |
| « Migration checksum mismatch » | Fichier modifié après application | Remettre le fichier d'origine, ou `repair` si le changement est sans effet |
| « Found non-empty schema(s) … but no schema history table » | Base existante non déclarée | `flyway baseline` |
| `clean` refusé | `flyway.cleanDisabled` actif | Le garder ainsi en production |
| « undo is not supported by OSS Edition » | Fonction payante | Écrire une migration inverse |

## Voir aussi

- [[02-liquibase|Liquibase]], qui permet le retour arrière mais n'est plus sous licence libre.
