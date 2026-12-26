---
title: PhotoPrism — aide-mémoire des commandes
description: Commandes PhotoPrism dans Docker Compose : démarrage et journaux, index, import, cp, thumbs, faces, users, passwd, show config, migrations, backup, restore, mise à jour, avec exemples.
tags: [aide-mémoire, photoprism, photos]
icon: terminal
---

Explications : [[01-presentation-installation|présentation et installation]]. Se placer dans le dossier de `compose.yaml`.

```bash
# Service
docker compose up -d ; docker compose stop ; docker compose logs -f --tail=100
docker compose up -d --pull always                                  # mettre à jour
docker compose exec photoprism photoprism help
docker compose exec photoprism photoprism show config

# Photothèque
docker compose exec photoprism photoprism index                     # nouveautés
docker compose exec photoprism photoprism index -f                  # tout relire
docker compose exec photoprism photoprism index --cleanup           # et retirer les entrées orphelines
docker compose exec photoprism photoprism import                    # déplacer depuis import
docker compose exec photoprism photoprism cp                        # copier depuis import
docker compose exec photoprism photoprism thumbs -f                 # refaire les vignettes
docker compose exec photoprism photoprism faces index               # visages

# Comptes
docker compose exec photoprism photoprism users ls
docker compose exec photoprism photoprism users add -n "Jean" -p MOTDEPASSE jean
docker compose exec photoprism photoprism users mod --webdav jean
docker compose exec photoprism photoprism passwd jean

# Index
docker compose exec photoprism photoprism backup -i -f
docker compose exec -T photoprism photoprism backup -i - > photoprism-db.sql
docker compose exec photoprism photoprism restore -i -f
docker compose exec photoprism photoprism migrations ls
```
