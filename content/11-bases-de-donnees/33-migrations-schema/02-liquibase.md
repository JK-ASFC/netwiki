---
title: Liquibase
description: Gérer les changements de schéma avec Liquibase — changelog SQL ou YAML, update, contextes, tag et rollback, base existante, verrous et licence FSL.
tags: [liquibase, migration, schéma, sql, rollback]
icon: history
verifie: 2026-12-26
version_testee: Liquibase 5.0.5 (PostgreSQL 16)
source: https://github.com/liquibase/liquibase
---

**Liquibase** décrit les changements d'une base dans un **changelog** découpé en **changesets**. Chaque changeset est identifié par son auteur, son numéro et son fichier, et peut contenir son **retour arrière**. Le changelog s'écrit en SQL, YAML, XML ou JSON.

> [!WARNING] La licence a changé
> Liquibase 5 est publié sous **FSL-1.1-ALv2**. Le code est lisible et l'usage interne est permis, mais on ne peut pas en faire un produit commercial concurrent. Ce n'est donc pas une licence open source au sens strict. [[01-flyway|Flyway OSS]] reste sous Apache 2.0.

## Installer

Il faut Java. L'archive ne contient **pas les pilotes** des bases :

```bash
sudo apt install default-jre-headless
curl -LO https://github.com/liquibase/liquibase/releases/download/v5.0.5/liquibase-5.0.5.tar.gz
sudo mkdir /opt/liquibase
sudo tar xzf liquibase-5.0.5.tar.gz -C /opt/liquibase
sudo ln -s /opt/liquibase/liquibase /usr/local/bin/liquibase
liquibase --version
```

Déposer le pilote JDBC (un fichier `.jar`) dans `/opt/liquibase/lib` pour tous les projets, ou dans un dossier `liquibase_libs` du projet. On peut aussi donner son chemin avec `classpath`, comme ci-dessous.

## Configurer

Fichier `liquibase.properties` :

```ini
changelog-file: changelog/principal.yaml
url: jdbc:postgresql://localhost:5432/boutique
username: appli
classpath: lib/postgresql-42.7.15.jar
```

Le mot de passe reste hors du fichier :

```bash
export LIQUIBASE_COMMAND_PASSWORD='mot-de-passe'
```

## Écrire le changelog

`changelog/principal.yaml` réunit les fichiers, dans l'ordre :

```yaml
databaseChangeLog:
  - include:
      file: 001-client.sql
      relativeToChangelogFile: true
```

`changelog/001-client.sql` contient les changesets. La première ligne est obligatoire :

```sql
--liquibase formatted sql

--changeset jean:1
CREATE TABLE client (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, nom text NOT NULL);
--rollback DROP TABLE client;

--changeset jean:2 context:recette
INSERT INTO client(nom) VALUES ('Essai');
--rollback DELETE FROM client WHERE nom = 'Essai';
```

> [!WARNING] Contextes
> Un changeset avec `context` est aussi joué quand on lance `update` **sans** `--contexts`. Toujours préciser le contexte, surtout en production.

## Appliquer

```bash
liquibase validate
liquibase status --verbose
liquibase update-sql                    # montre le SQL sans l'exécuter
liquibase update --contexts=production
liquibase history
```

L'historique est dans la table `databasechangelog`, le verrou dans `databasechangeloglock`.

## Revenir en arrière

Poser une étiquette avant de livrer, puis y revenir en cas de besoin :

```bash
liquibase tag avant-livraison
liquibase update --contexts=production
liquibase rollback-count-sql --count=1  # montre le retour arrière du dernier changeset
liquibase rollback --tag=avant-livraison
```

Un changeset SQL sans ligne `--rollback` ne peut pas être défait automatiquement. Le retour arrière ne rend pas les données supprimées : garder une [[02-postgresql/05-sauvegarde-pitr|sauvegarde]].

## Partir d'une base existante

```bash
liquibase generate-changelog --changelog-file=existant.yaml
liquibase diff --reference-url=jdbc:postgresql://localhost:5432/reference --reference-username=appli --reference-password="$MDP_REFERENCE"
```

Relire le fichier produit : certains objets ne sont pas représentés. `diff` compare la base du projet à une base de référence.

## Dépannage

| Symptôme | Cause | Solution |
| --- | --- | --- |
| « Validation Failed: … changesets check sum » | Changeset modifié après application | Remettre le texte d'origine et ajouter un changeset |
| Même message après un simple reformatage | Somme différente, effet identique | `liquibase clear-checksums`, puis `update` recalcule les sommes |
| Commande bloquée sur le verrou | Exécution interrompue | `liquibase list-locks`, puis `release-locks` si personne ne travaille |
| Pilote introuvable | Aucun pilote dans l'archive | Ajouter le `.jar` dans `lib` ou `classpath` |

`clear-checksums` accepte le fichier tel qu'il est : la base ne reçoit **pas** le changement. Ne pas s'en servir pour masquer une vraie différence.

## Voir aussi

- [[01-flyway|Flyway]], plus simple quand des fichiers SQL numérotés suffisent.
