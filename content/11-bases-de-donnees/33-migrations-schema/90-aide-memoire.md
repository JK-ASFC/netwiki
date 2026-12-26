---
title: Flyway et Liquibase — aide-mémoire des commandes
description: Commandes Flyway (info, migrate, validate, baseline, repair) et Liquibase (status, update, update-sql, tag, rollback, diff, release-locks) avec exemples.
tags: [aide-mémoire, flyway, liquibase, migration]
icon: terminal
---

Explications : [[01-flyway|Flyway]] · [[02-liquibase|Liquibase]].

## Flyway

```bash
flyway testConnection
flyway info
flyway migrate
flyway validate
flyway -environment=recette info                # choisir l'environnement
flyway -baselineVersion=1 baseline              # reprendre une base existante
flyway repair                                   # après un reformatage
```

## Liquibase

```bash
liquibase validate
liquibase status --verbose
liquibase update-sql                            # SQL prévu, sans l'exécuter
liquibase update --contexts=production
liquibase history
liquibase tag avant-livraison
liquibase rollback --tag=avant-livraison
liquibase rollback-count-sql --count=1
liquibase generate-changelog --changelog-file=existant.yaml
liquibase list-locks
liquibase release-locks
liquibase clear-checksums
```
