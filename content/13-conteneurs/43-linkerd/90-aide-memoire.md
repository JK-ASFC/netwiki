---
title: Linkerd — aide-mémoire des commandes
description: Commandes Linkerd avec exemples (check, install, inject, viz, upgrade, prune, uninstall).
tags: [aide-mémoire, linkerd, service mesh, kubernetes]
icon: terminal
---

Explications : [[01-linkerd|Linkerd]].

```bash
linkerd version
linkerd check --pre                                      # avant l'installation
linkerd install --crds | kubectl apply -f -
linkerd install | kubectl apply -f -
linkerd check                                            # après
kubectl get -n boutique deploy -o yaml | linkerd inject - | kubectl apply -f -
linkerd -n boutique check --proxy
linkerd viz install | kubectl apply -f -
linkerd viz dashboard
linkerd upgrade --crds | kubectl apply -f -
linkerd upgrade | kubectl apply -f -
linkerd prune | kubectl delete -f -
linkerd uninstall | kubectl delete -f -
```
