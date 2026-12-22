---
title: Kompose
description: Kompose — conversion de fichiers Docker Compose en manifestes Kubernetes (Deployment, Service, PersistentVolumeClaim, ConfigMap) ou chart Helm : installation (Windows, Linux, macOS), kompose convert (-f, -o, --chart, --volumes), étiquettes kompose.* pour piloter la conversion (type de service, exposition, réplicas), limites et relecture nécessaire, et démarche de migration Compose vers Kubernetes.
tags: [kompose, docker compose, kubernetes, migration, helm]
icon: info
verifie: 2026-12-22
version_testee: Kompose 1.39.0
source: https://kompose.io/user-guide/
---

**Kompose** donne un **point de départ** pour migrer une application décrite en [[01-docker/04-compose|Docker Compose]] vers Kubernetes. Le résultat doit toujours être **relu** : sondes, ressources, sécurité et stockage ne se devinent pas.

```bash
# Linux/macOS : binaire GitHub ou brew install kompose ; Windows : choco install kubernetes-kompose ou binaire
kompose convert -f compose.yaml -o k8s/                 # manifestes
kompose convert -f compose.yaml --chart -o chart/       # chart Helm
kompose convert -f compose.yaml -f compose.prod.yaml --stdout   # plusieurs fichiers, affichage sans écrire
```

```yaml
# compose.yaml — étiquettes pour orienter la conversion
services:
  web:
    image: registry.corp.exemple.fr/infra/inventaire:1.8.2
    ports: ["8080:8080"]
    labels:
      kompose.service.type: ClusterIP
      kompose.service.expose: inventaire.corp.exemple.fr       # génère un Ingress
      kompose.controller.type: deployment
    deploy: { replicas: 2 }
  base:
    image: postgres:16
    volumes: ["donnees:/var/lib/postgresql/data"]
volumes:
  donnees:
```

À ajouter à la main après conversion : `resources`, sondes `readinessProbe`/`livenessProbe`, `securityContext`, secrets (au lieu de variables en clair), classe de stockage, et pour les bases de données plutôt un **opérateur** ou un chart éprouvé qu'un simple Deployment.

## Ce que Kompose traduit, et ce qu'il ignore

| Dans Compose | Dans Kubernetes |
| --- | --- |
| `ports`, `expose` | `Service` (un service sans port n'est pas créé) |
| `volumes` nommés | `PersistentVolumeClaim` par défaut |
| `environment`, `command`, `entrypoint` | `env`, `args`, `command` du conteneur |
| `deploy.replicas`, `deploy.resources` | nombre de réplicas, limites et demandes de ressources |
| `healthcheck` | sonde `livenessProbe` |
| `tmpfs` | volume `emptyDir` en mémoire |
| `restart: always` ou `unless-stopped` | contrôleur (Deployment) |
| `restart: on-failure` ou `no` | **Pod** seul, sans contrôleur |
| `depends_on`, `links`, `network_mode`, `devices`, `logging` | **ignorés** : pas d'équivalent direct |

`depends_on` étant ignoré, l'application doit supporter une base absente au démarrage : nouvelles tentatives dans le code, ou conteneur d'initialisation.

## Options utiles

| Option de `kompose convert` | Effet |
| --- | --- |
| `--controller deployment` | Type de contrôleur : `deployment`, `daemonSet` ou `replicationController` |
| `--replicas 2` | Nombre de réplicas dans les ressources produites |
| `--volumes persistentVolumeClaim` | Autres valeurs : `emptyDir`, `hostPath`, `configMap` |
| `--pvc-request-size 10Gi` | Taille demandée pour les volumes |
| `--namespace inventaire` | Espace de noms des ressources |
| `--profile prod` | Profils Compose à prendre en compte (option répétable) |
| `--generate-network-policies` | Ajoute des NetworkPolicy à partir des réseaux Compose |
| `--no-interpolate` | Garde les noms de variables au lieu de leur valeur |
| `--with-kompose-annotation=false` | Retire les annotations `kompose.*` du résultat |
| `--error-on-warning` | Échoue au moindre avertissement : à utiliser en CI |

## Étiquettes les plus utiles

```yaml
labels:
  kompose.service.type: LoadBalancer
  kompose.service.expose: inventaire.corp.exemple.fr
  kompose.service.expose.ingress-class-name: nginx
  kompose.service.expose.tls-secret: inventaire-tls
  kompose.volume.size: 10Gi
  kompose.volume.storage-class-name: rapide
  kompose.image-pull-secret: registre-interne
  kompose.hpa.replicas.min: "2"
  kompose.hpa.replicas.max: "6"
  kompose.hpa.cpu: "70"
  kompose.service.healthcheck.readiness.http_get_path: /sante
  kompose.service.healthcheck.readiness.http_get_port: "8080"
```

Une tâche planifiée s'obtient avec `kompose.cronjob.schedule: "0 3 * * *"` sur un service en `restart: "no"`. Le guide officiel détaille chaque étiquette.

## Démarche de migration

1. Convertir vers un dossier vide : `kompose convert -f compose.yaml -o k8s/`.
2. Relire les avertissements affichés : ils signalent les clés ignorées.
3. Remplacer les mots de passe de `environment` par des `Secret`.
4. Contrôler sans rien appliquer : `kubectl apply --dry-run=server -f k8s/`.
5. Déployer dans un espace de noms de test, puis versionner les manifestes : Compose et Kubernetes évoluent ensuite séparément, Kompose ne sert qu'une fois.

Commandes : [[90-aide-memoire|aide-mémoire]].
