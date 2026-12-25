---
title: Pangolin — aide-mémoire des commandes
description: Commandes Pangolin : installation du serveur, conteneurs Docker, sauvegarde et mise à jour, connexion d'un site avec pangolin up site et pangolin service, accès client et SSH.
tags: [aide-mémoire, pangolin, newt, tunnel, docker]
icon: terminal
source: https://docs.pangolin.net/
---

Explications : [[01-presentation-installation|présentation et installation]].

## Serveur

```bash
cd /opt/pangolin
sudo docker compose ps
sudo docker compose logs -f pangolin
sudo docker compose logs -f traefik
sudo docker compose down
sudo docker compose pull && sudo docker compose up -d
```

## Site

```bash
sudo pangolin up site --id ID_DU_SITE --secret SECRET_DU_SITE --endpoint https://pangolin.exemple.fr
sudo pangolin service install site --id ID_DU_SITE --secret SECRET_DU_SITE --endpoint https://pangolin.exemple.fr
sudo pangolin service status site
sudo pangolin service logs site
sudo pangolin service uninstall site
```

## Poste client

```bash
pangolin login pangolin.exemple.fr
pangolin status
pangolin logs client
pangolin down client
pangolin update
pangolin version
```
