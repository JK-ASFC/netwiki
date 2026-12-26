---
title: Karpenter et Kured — aide-mémoire des commandes
description: Commandes utiles pour Karpenter (nodepools, nodeclaims, journaux) et Kured (installation, verrou, test) avec exemples.
tags: [aide-mémoire, karpenter, kured, kubernetes]
icon: terminal
---

Explications : [[01-karpenter|Karpenter]] · [[02-kured|Kured]].

## Karpenter

```bash
kubectl get nodepools,ec2nodeclasses,nodeclaims
kubectl describe nodepool general
kubectl apply --dry-run=server -f karpenter-general.yaml
kubectl logs -f -n kube-system -l app.kubernetes.io/name=karpenter -c controller
```

## Kured

```bash
kubectl -n kube-system get ds kured
kubectl -n kube-system logs ds/kured
sudo touch /var/run/reboot-required                     # demander un redémarrage (essai)
kubectl -n kube-system annotate ds kured weave.works/kured-node-lock='{"nodeID":"manuel"}'   # suspendre
kubectl -n kube-system annotate ds kured weave.works/kured-node-lock-                        # reprendre
```
