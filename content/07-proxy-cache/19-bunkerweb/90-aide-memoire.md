---
title: BunkerWeb — aide-mémoire des commandes
description: Commandes BunkerWeb : services Linux, application des réglages, journaux, débannissement avec bwcli, conteneurs Docker et chart Helm.
tags: [aide-mémoire, bunkerweb, bwcli, waf]
icon: terminal
source: https://docs.bunkerweb.io/1.6.20/
---

Explications : [[01-presentation-installation|présentation et installation]].

## Linux

```bash
sudo systemctl status bunkerweb bunkerweb-scheduler bunkerweb-ui
sudoedit /etc/bunkerweb/variables.env
sudo systemctl restart bunkerweb-scheduler         # appliquer les réglages
journalctl -u bunkerweb --no-pager
sudo tail -f /var/log/bunkerweb/error.log          # blocages
sudo tail -f /var/log/bunkerweb/access.log
sudo bwcli unban 10.0.30.12                        # débannir une adresse
```

## Docker

```bash
docker logs bunkerweb
docker exec bw-scheduler bwcli unban 10.0.30.12
docker exec bunkerweb-aio bwcli unban 10.0.30.12   # image tout-en-un
```

## Kubernetes

```bash
helm repo add bunkerweb https://repo.bunkerweb.io/charts
helm install -f valeurs.yaml bunkerweb bunkerweb/bunkerweb
```
