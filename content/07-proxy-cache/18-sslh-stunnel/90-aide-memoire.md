---
title: sslh et stunnel — aide-mémoire des commandes
description: Commandes sslh (options d'écoute et de redirection, fichier de configuration) et stunnel (lancement, instances systemd, contrôle TLS avec openssl s_client).
tags: [aide-mémoire, sslh, stunnel, tls, port 443]
icon: terminal
verifie: 2026-12-25
version_testee: sslh 1.22c, stunnel 5.72
source: https://github.com/yrutschle/sslh
---

Explications : [[01-sslh|sslh]] · [[02-stunnel|stunnel]].

## sslh

```bash
sslh -V                                              # version
sudo sslh -f -n -p 10.0.10.5:443 --ssh 127.0.0.1:22 --tls 127.0.0.1:443    # essai au premier plan
sudo sslh -F /etc/sslh.cfg                           # avec un fichier
sudo systemctl enable --now sslh
journalctl -u sslh -f
sudo ss -ltnp 'sport = :443'                         # qui écoute sur 443
```

## stunnel

```bash
stunnel4 -version
stunnel4 -help                                       # toutes les options du fichier
sudo stunnel4 /etc/stunnel/redis.conf
sudo systemctl enable --now stunnel@redis
sudo systemctl restart stunnel@redis
journalctl -u stunnel@redis -f
openssl s_client -connect srv-app.corp.exemple.fr:6380 -servername srv-app.corp.exemple.fr
```
