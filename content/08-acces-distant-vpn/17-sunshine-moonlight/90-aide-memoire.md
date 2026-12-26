---
title: Sunshine et Moonlight — aide-mémoire
description: Commandes de Sunshine (service, mot de passe) et de Moonlight (pair, list, stream, quit), adresses et ports par défaut.
tags: [aide-mémoire, sunshine, moonlight, streaming, bureau distant]
icon: terminal
---

Explications : [[01-sunshine-moonlight|Sunshine et Moonlight]].

```bash
# Sunshine (hôte Linux) — interface : https://localhost:47990
systemctl --user --now enable app-dev.lizardbyte.app.Sunshine
sunshine --creds utilisateur mot-de-passe
sudo usermod -aG input $USER

# Moonlight (client)
moonlight pair pc-salon --pin 1234
moonlight list pc-salon
moonlight stream pc-salon "Desktop" --1080 --fps 60
moonlight quit pc-salon
```

Ports par défaut : 47984, 47989, 47990 et 48010 en TCP ; 47998 à 48000 en UDP.
