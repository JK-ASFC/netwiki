---
title: Angie — aide-mémoire
description: Commandes Angie — vérification et rechargement de la configuration, modules, API d'état et mesures Prometheus.
tags: [aide-mémoire, angie, nginx, serveur web]
icon: terminal
---

Explications : [[01-angie|Angie]].

```bash
# Programme
angie -v
angie -V

# Configuration
sudo angie -t
sudo angie -T
sudo angie -s reload

# État (site d'administration sur 127.0.0.1:8088)
curl http://127.0.0.1:8088/status/
curl http://127.0.0.1:8088/status/http/upstreams/
curl http://127.0.0.1:8088/p8s
```
