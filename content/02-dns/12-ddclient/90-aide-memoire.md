---
title: ddclient — aide-mémoire
description: Commandes ddclient — essai au premier plan, adresses détectées, services connus, service systemd et contrôle du nom.
tags: [aide-mémoire, ddclient, ddns, ip dynamique]
icon: terminal
---

Explications : [[01-ddclient|ddclient]].

```bash
# Essayer
sudo ddclient --daemon=0 --foreground --verbose
sudo ddclient --daemon=0 --foreground --debug --verbose
ddclient --query
ddclient --list-protocols
ddclient --version

# Service
sudo systemctl enable --now ddclient
sudo systemctl restart ddclient
journalctl -u ddclient -f

# Contrôler le nom
dig +short maison.corp.exemple.fr
```
