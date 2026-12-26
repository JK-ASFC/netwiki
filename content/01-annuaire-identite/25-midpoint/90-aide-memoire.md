---
title: midPoint — aide-mémoire des commandes
description: Commandes midPoint : démarrage, service, journaux, conteneurs, outil ninja pour contrôler, exporter, importer et préparer la base.
tags: [aide-mémoire, midpoint, ninja, iga]
icon: terminal
---

Explications : [[01-presentation-installation|midPoint]].

## Service

```bash
cd /opt/midpoint
bin/midpoint.sh start
bin/midpoint.sh stop
bin/midpoint.sh generate                          # affiche une unité systemd
grep 'Administrator initial password' var/log/midpoint.log
```

`MIDPOINT_HOME` désigne le dossier de données, `var` par défaut.

## ninja

```bash
bin/ninja.sh --help
bin/ninja.sh -B info                                        # état du dépôt, sans question
bin/ninja.sh run-sql --create --mode REPOSITORY             # schéma principal, base vide
bin/ninja.sh run-sql --create --mode AUDIT
bin/ninja.sh export --type role -o roles.xml                # ajouter -O pour écraser
bin/ninja.sh import -i roles.xml -O                         # remplace les objets existants
```

## Docker

```bash
docker compose logs -f midpoint_server
docker compose down                                         # garde les données
docker compose down -v                                      # supprime aussi la base
```
