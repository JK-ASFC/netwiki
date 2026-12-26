---
title: RoadRunner — aide-mémoire
description: Commandes RoadRunner — démarrage, état des workers, rechargement du code, contrôles de santé et mesures.
tags: [aide-mémoire, roadrunner, php, worker]
icon: terminal
---

Explications : [[01-roadrunner|RoadRunner]].

```bash
# Démarrer et arrêter
rr serve
rr serve -c /var/www/appli/.rr.yaml
rr serve -p             # crée le fichier .pid
rr stop                 # utilise le fichier .pid
rr --version

# Exploitation
rr workers
rr reset
sudo systemctl restart rr
journalctl -u rr -f

# Contrôles
curl -i 'http://127.0.0.1:2114/health?plugin=http'
curl -i 'http://127.0.0.1:2114/ready?plugin=http'
curl http://127.0.0.1:2112/metrics
```
