---
title: Weblate — aide-mémoire des commandes
description: Commandes Weblate avec Docker (contrôle, commit, push, état des services, mise à jour) avec exemples.
tags: [aide-mémoire, weblate, traduction]
icon: terminal
---

Explications : [[01-weblate|Weblate]].

```bash
curl -I http://localhost:8080/healthz/
docker compose exec --user weblate weblate weblate check --deploy
docker compose exec --user weblate weblate weblate commit_pending --all
docker compose exec --user weblate weblate weblate updategit --all
docker compose exec --user weblate weblate weblate pushgit --all
docker compose exec --user weblate weblate supervisorctl status
docker compose pull && docker compose down && docker compose up -d
```
