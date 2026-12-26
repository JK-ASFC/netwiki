---
title: Unleash — aide-mémoire des commandes
description: Commandes utiles pour Unleash (démarrage, santé, règles reçues, sauvegarde) avec exemples.
tags: [aide-mémoire, unleash, feature flags]
icon: terminal
---

Explications : [[01-unleash|Unleash]].

```bash
docker compose up -d
docker compose logs -f unleash
curl http://localhost:4242/health
curl -H "Authorization: $UNLEASH_JETON" http://localhost:4242/api/client/features
docker compose exec -T base pg_dump -U unleash unleash > unleash.sql
```
