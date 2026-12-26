---
title: Pomerium — aide-mémoire des commandes
description: Commandes Pomerium : démarrage, contrôle de santé, service systemd, secrets, tunnels TCP et UDP avec pomerium-cli, modèles de politiques.
tags: [aide-mémoire, pomerium, pomerium-cli, zero trust]
icon: terminal
---

Explications : [[01-presentation-installation|Pomerium]].

## Serveur

```bash
pomerium --version
pomerium --config config.yaml
pomerium health                                  # code 0 si tout va bien
pomerium health -v
pomerium health -e storage.backend               # ignorer un contrôle
sudo systemctl enable --now pomerium
sudo journalctl -u pomerium -f
head -c32 /dev/urandom | base64                  # shared_secret, cookie_secret
```

Les sondes HTTP `/startupz`, `/readyz` et `/healthz` répondent sur `127.0.0.1:28080`.

## Poste client

```bash
pomerium-cli tcp redis.corp.exemple.fr:6379 --listen :6379
pomerium-cli udp dns.corp.exemple.fr:53
```

## Modèles de politiques

```yaml
# Toute personne connectée
- allow: { or: [ { authenticated_user: true } ] }
# Un domaine, en lecture seulement
- allow:
    and:
      - domain: { is: corp.exemple.fr }
      - http_method: { is: GET }
# Uniquement depuis le réseau interne
- allow:
    and:
      - authenticated_user: true
      - source_ip: 10.0.0.0/8
```
