---
title: FrankenPHP — aide-mémoire
description: Commandes FrankenPHP — essai dans un dossier, validation et rechargement du Caddyfile, redémarrage des workers, mesures, journaux.
tags: [aide-mémoire, frankenphp, php, caddy]
icon: terminal
---

Explications : [[01-frankenphp|FrankenPHP]].

```bash
# Essayer
frankenphp php-server --root public/ --listen :8080
frankenphp php-server --worker public/worker.php --listen :8080
frankenphp php-cli script.php
frankenphp version

# Configuration
frankenphp validate --config /etc/frankenphp/Caddyfile
frankenphp run --config Caddyfile
sudo systemctl reload frankenphp

# Exploitation (depuis la machine seulement)
curl -X POST http://localhost:2019/frankenphp/workers/restart
curl http://localhost:2019/metrics
journalctl -u frankenphp -f
```
