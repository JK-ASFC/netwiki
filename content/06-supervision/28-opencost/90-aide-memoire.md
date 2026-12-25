---
title: OpenCost — aide-mémoire des commandes
description: Commandes OpenCost : Helm, accès à l'interface et à l'API, requêtes allocation, assets et cloudCost, extension kubectl cost.
tags: [aide-mémoire, opencost, kubernetes, coûts, helm]
icon: terminal
source: https://opencost.io/docs/integrations/api-examples
---

Explications : [[01-presentation-installation|présentation et installation]].

```bash
# Helm
helm upgrade opencost opencost/opencost --namespace opencost -f valeurs.yaml
helm uninstall opencost --namespace opencost

# Accès local
kubectl port-forward --namespace opencost service/opencost 9003 9090
kubectl -n opencost logs deployment/opencost

# API
curl -G http://localhost:9003/allocation -d window=7d -d aggregate=namespace -d resolution=1m
curl -G http://localhost:9003/allocation -d window=60m -d step=10m -d resolution=1m -d aggregate=namespace
curl -G http://localhost:9003/allocation -d window=1d -d shareIdle=true
curl -G http://localhost:9003/assets -d window=7d
curl -G http://localhost:9003/cloudCost -d window=7d -d aggregate=provider

# kubectl cost
kubectl krew install cost
alias kcout='kubectl cost --service-port 9003 --service-name opencost --kubecost-namespace opencost --allocation-path /allocation/compute'
kcout namespace --window 2h --show-efficiency=true
kcout label --historical -l app --window 5d
```
