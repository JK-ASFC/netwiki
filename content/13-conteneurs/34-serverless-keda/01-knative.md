---
title: Knative
description: Knative (CNCF) — plate-forme serverless sur Kubernetes : Serving (Service, Revision, Route, mise à l'échelle à zéro, répartition du trafic entre révisions, déploiement progressif) et Eventing (Broker, Trigger, sources d'événements, CloudEvents), installation (opérateur ou manifestes, couche réseau Kourier, Istio ou Contour), configuration du domaine et TLS, CLI kn (service create/update, revision, traffic), et usages.
tags: [knative, serverless, kubernetes, scale to zero, cloudevents, kn]
icon: info
---

**Knative Serving** déploie un conteneur HTTP comme un **service** qui monte en charge selon le trafic, **jusqu'à zéro** quand il n'est pas utilisé, avec des **révisions** immuables et une répartition du trafic (déploiements progressifs, tests A/B). **Knative Eventing** relie des producteurs et consommateurs d'événements au format **CloudEvents**.

## Installation (manifestes, Serving + Kourier)

```bash
V=knative-v1.17.0     # version courante : https://github.com/knative/serving/releases
kubectl apply -f https://github.com/knative/serving/releases/download/$V/serving-crds.yaml
kubectl apply -f https://github.com/knative/serving/releases/download/$V/serving-core.yaml
kubectl apply -f https://github.com/knative-extensions/net-kourier/releases/download/$V/kourier.yaml
kubectl patch configmap/config-network -n knative-serving --type merge -p '{"data":{"ingress-class":"kourier.ingress.networking.knative.dev"}}'
kubectl patch configmap/config-domain -n knative-serving --type merge -p '{"data":{"apps.corp.exemple.fr":""}}'
```

Kourier obtient une IP via un service `LoadBalancer` ([[37-ingress-certificats-dns/02-metallb-externaldns|MetalLB]] sur site) ; enregistrement DNS générique `*.apps.corp.exemple.fr`. CLI **kn** : `brew install knative/client/kn`, binaire Windows/Linux.

## Utilisation

```bash
kn service create bonjour --image ghcr.io/knative/helloworld-go:latest --env TARGET=Corp --scale-min 0 --scale-max 10
kn service list ; curl http://bonjour.default.apps.corp.exemple.fr
kn service update bonjour --env TARGET=Corp-v2 --traffic bonjour-00001=90 --traffic @latest=10   # 10 % sur la nouvelle révision
kn revision list
```

Un service mis à l'échelle zéro introduit une **latence de démarrage à froid** : `--scale-min 1` pour les services sensibles.

## Réglages de mise à l'échelle

L'autoscaler vise un nombre de **requêtes simultanées** par pod : 100 par défaut, avec un taux de remplissage cible de 70 %. Il observe une fenêtre de 60 secondes et passe en mode « panique », plus réactif, quand la charge atteint le double de la cible.

| Annotation (`autoscaling.knative.dev/…`) | Rôle |
| --- | --- |
| `min-scale`, `max-scale` | Bornes du nombre de pods (`0` pour `max-scale` = illimité) |
| `initial-scale` | Nombre de pods à la création d'une révision |
| `metric` et `target` | Grandeur suivie (`concurrency` ou `rps`) et valeur visée par pod |
| `window` | Durée d'observation, par exemple `120s` |
| `scale-down-delay` | Attente avant de réduire : absorbe un trafic irrégulier |
| `scale-to-zero-pod-retention-period` | Durée minimale de vie du dernier pod |

```yaml
apiVersion: serving.knative.dev/v1
kind: Service
metadata: { name: facturation, namespace: applis }
spec:
  template:
    metadata:
      annotations:
        autoscaling.knative.dev/min-scale: "1"
        autoscaling.knative.dev/max-scale: "20"
        autoscaling.knative.dev/target: "50"
        autoscaling.knative.dev/scale-down-delay: "5m"
    spec:
      containerConcurrency: 80                # limite stricte par pod (target est une cible souple)
      containers:
        - image: registry.corp.exemple.fr/applis/facturation:3.2
          ports: [{ containerPort: 8080 }]
          readinessProbe: { httpGet: { path: /sante } }
```

Les valeurs par défaut du cluster se trouvent dans la ConfigMap `config-autoscaler` de l'espace `knative-serving`.

## Déploiement progressif et domaine

```bash
kn service update facturation --tag facturation-00004=candidat                       # URL de test dédiée à la révision
kn service update facturation --traffic candidat=10,@latest=90                       # 10 % du trafic réel
kn domain create facturation.corp.exemple.fr --ref facturation --tls facturation-tls  # nom propre et certificat
kn revision delete --prune facturation                                               # révisions qui ne servent plus
kn service export facturation -o yaml > facturation.yaml                             # à versionner dans Git
```

Un service accessible seulement depuis le cluster se crée avec `--cluster-local`.

## Eventing

```bash
kn broker create default
kn trigger create facture-creee --broker default --filter type=fr.exemple.facture.creee --sink ksvc:facturation
kn source ping create relance --schedule "0 8 * * 1-5" --data '{"action":"relance"}' --sink ksvc:facturation
```

Le **broker** reçoit les événements ; chaque **trigger** en filtre une partie, selon leurs attributs CloudEvents, et l'envoie à un service. L'émetteur ne connaît donc pas ses destinataires.

## Dépannage

| Symptôme | Piste |
| --- | --- |
| Service jamais `Ready` | `kubectl describe revision` : image introuvable, port incorrect ou sonde en échec |
| `kn` affiche une URL qui ne répond pas | DNS générique absent, ou service Kourier sans adresse externe |
| Première requête lente | Démarrage à froid : `min-scale: "1"` ou image plus légère |
| Le service ne redescend jamais à zéro | `min-scale` défini, ou requêtes régulières (supervision, robots) |

Suite : [[02-openfaas-fission|OpenFaaS et Fission]] · [[03-keda|KEDA]] · [[90-aide-memoire|aide-mémoire]].
