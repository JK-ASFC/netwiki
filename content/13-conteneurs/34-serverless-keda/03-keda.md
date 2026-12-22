---
title: KEDA
description: KEDA (CNCF) — mise à l'échelle des charges Kubernetes pilotée par les événements, jusqu'à zéro : architecture (opérateur et serveur de métriques externes qui alimente le HPA), installation Helm, ScaledObject et ScaledJob, plus de 60 scalers (Kafka, RabbitMQ, Redis, PostgreSQL, Prometheus, cron, Azure, AWS SQS), authentification (TriggerAuthentication), comportement de montée et descente, et exemples d'usage.
tags: [keda, autoscaling, kubernetes, événements, kafka, rabbitmq, prometheus]
icon: info
---

Le HPA natif de Kubernetes ne réagit qu'au CPU et à la mémoire. **KEDA** adapte le nombre de pods à des **sources d'événements** : longueur d'une file [[03-rabbitmq/01-presentation-installation|RabbitMQ]], retard d'un groupe [[04-kafka/01-presentation-installation|Kafka]], résultat d'une requête [[02-prometheus/01-presentation-installation|Prometheus]], plage horaire… et peut descendre à **zéro** pod.

```bash
helm repo add kedacore https://kedacore.github.io/charts && helm repo update
helm install keda kedacore/keda -n keda --create-namespace
```

```yaml
apiVersion: keda.sh/v1alpha1
kind: TriggerAuthentication
metadata: { name: rabbitmq-auth, namespace: traitements }
spec:
  secretTargetRef: [{ parameter: host, name: rabbitmq-url, key: amqp }]
---
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata: { name: traitement-factures, namespace: traitements }
spec:
  scaleTargetRef: { name: traitement-factures }      # Deployment
  minReplicaCount: 0
  maxReplicaCount: 20
  cooldownPeriod: 300
  triggers:
    - type: rabbitmq
      metadata: { queueName: factures, mode: QueueLength, value: "50" }
      authenticationRef: { name: rabbitmq-auth }
    - type: cron
      metadata: { timezone: Europe/Paris, start: "0 8 * * 1-5", end: "0 19 * * 1-5", desiredReplicas: "2" }
```

```bash
kubectl get scaledobject -n traitements ; kubectl get hpa -n traitements ; kubectl describe scaledobject traitement-factures -n traitements
```

**ScaledJob** crée des Jobs (un par lot de messages) plutôt que de faire varier un Deployment.

## Fonctionnement

Pour chaque `ScaledObject`, KEDA crée un **HPA** et lui fournit la métrique : c'est le HPA qui fait varier le nombre de pods à partir de 1. Le passage de 0 à 1, et le retour à 0, sont gérés par l'opérateur, qui interroge la source toutes les **30 secondes** (`pollingInterval`). Ne placez donc pas votre propre HPA sur le même Deployment. Le retour à zéro n'a lieu qu'après `cooldownPeriod` (**300 secondes** par défaut) sans activité.

| Champ de `ScaledObject` | Rôle |
| --- | --- |
| `minReplicaCount` / `maxReplicaCount` | Bornes (0 et 100 par défaut) |
| `idleReplicaCount` | Nombre de pods au repos, inférieur au minimum |
| `initialCooldownPeriod` | Délai avant la première descente à zéro après la création |
| `fallback` | Nombre de pods à garder si la source ne répond plus |
| `advanced.horizontalPodAutoscalerConfig.behavior` | Vitesse de montée et de descente (champ standard du HPA) |
| `advanced.scalingModifiers.formula` | Combiner plusieurs déclencheurs dans une formule |

```yaml
spec:
  fallback: { failureThreshold: 3, replicas: 4 }       # RabbitMQ injoignable 3 fois : garder 4 pods
  advanced:
    horizontalPodAutoscalerConfig:
      behavior:
        scaleDown: { stabilizationWindowSeconds: 600 }
```

Avec plusieurs déclencheurs, c'est celui qui demande **le plus de pods** qui l'emporte, sauf formule. Le paramètre `activation…` d'un déclencheur (`activationValue`, `activationThreshold`) fixe le seuil pour passer de 0 à 1.

## Déclencheur Prometheus

```yaml
triggers:
  - type: prometheus
    metadata:
      serverAddress: http://prometheus.supervision.svc:9090
      query: sum(rate(http_requests_total{service="inventaire"}[2m]))
      threshold: "100"                 # requêtes par seconde et par pod
      activationThreshold: "5"
      ignoreNullValues: "false"        # une requête sans résultat devient une erreur, donc « fallback »
```

## ScaledJob : un Job par message

```yaml
apiVersion: keda.sh/v1alpha1
kind: ScaledJob
metadata: { name: conversion-pdf, namespace: traitements }
spec:
  jobTargetRef:
    template:
      spec:
        restartPolicy: Never
        containers: [{ name: conversion, image: registry.corp.exemple.fr/applis/conversion:2.1 }]
  maxReplicaCount: 30
  successfulJobsHistoryLimit: 5
  failedJobsHistoryLimit: 10
  scalingStrategy: { strategy: accurate }     # default, accurate, eager ou custom
  triggers:
    - type: rabbitmq
      metadata: { queueName: pdf, mode: QueueLength, value: "1" }
      authenticationRef: { name: rabbitmq-auth }
```

À préférer pour les traitements **longs** : un Deployment réduit pendant un traitement interrompt le pod en cours, alors qu'un Job va au bout.

## Mettre en pause

```bash
kubectl annotate scaledobject traitement-factures -n traitements autoscaling.keda.sh/paused=true
kubectl annotate scaledobject traitement-factures -n traitements autoscaling.keda.sh/paused-replicas=0     # fixer le nombre de pods
kubectl annotate scaledobject traitement-factures -n traitements autoscaling.keda.sh/paused-                # reprendre
kubectl logs -n keda deploy/keda-operator --tail=100                                                        # erreurs de connexion aux sources
```

Pour partager une authentification entre espaces de noms, utiliser `ClusterTriggerAuthentication`. Les identifiants peuvent aussi venir d'un coffre (`hashiCorpVault`, `azureKeyVault`, `awsSecretManager`, `gcpSecretManager`) ou de l'identité du pod (`podIdentity`).

Commandes : [[90-aide-memoire|aide-mémoire]].
