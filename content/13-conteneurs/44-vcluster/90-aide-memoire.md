---
title: vCluster — aide-mémoire des commandes
description: Commandes vCluster avec exemples (create, connect, disconnect, pause, resume, snapshot, restore, delete).
tags: [aide-mémoire, vcluster, kubernetes]
icon: terminal
---

Explications : [[01-vcluster|vCluster]].

```bash
vcluster create dev-jean --namespace equipe-jean
vcluster create dev-jean --namespace equipe-jean --upgrade -f vcluster.yaml
vcluster list
vcluster connect dev-jean -n equipe-jean -- kubectl get pods -A
vcluster disconnect
vcluster pause dev-jean -n equipe-jean
vcluster resume dev-jean -n equipe-jean
vcluster snapshot create dev-jean "s3://sauvegardes/dev-jean.tar.gz"
vcluster snapshot get dev-jean "s3://sauvegardes/dev-jean.tar.gz"
vcluster restore dev-jean "s3://sauvegardes/dev-jean.tar.gz"
vcluster delete dev-jean -n equipe-jean --keep-pvc
```
