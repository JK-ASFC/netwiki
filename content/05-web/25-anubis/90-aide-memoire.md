---
title: Anubis — aide-mémoire
description: Commandes Anubis — installation, instance par site, redémarrage, journaux, mesures et essais avec plusieurs navigateurs simulés.
tags: [aide-mémoire, anubis, robots, reverse proxy]
icon: terminal
---

Explications : [[01-anubis|Anubis]].

```bash
# Nouveau site protégé
sudo cp /etc/anubis/default.env /etc/anubis/gitea.env
sudo cp /usr/share/doc/anubis/botPolicies.yaml /etc/anubis/gitea.botPolicies.yaml
openssl rand -hex 32
sudo systemctl enable --now anubis@gitea.service

# Exploitation
sudo systemctl restart anubis@gitea.service
journalctl -u anubis@gitea.service -f
curl http://127.0.0.1:9090/metrics

# Essais
curl -s -A 'Mozilla/5.0 Firefox/140.0' https://git.corp.exemple.fr/ | grep -i 'not a bot'
curl -s -A 'GPTBot/1.2' https://git.corp.exemple.fr/ | grep -i 'denied'
```
