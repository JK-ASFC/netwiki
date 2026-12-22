---
title: Kustomize
description: Kustomize — personnalisation déclarative de manifestes Kubernetes sans modèles, intégrée à kubectl (kubectl apply -k) : base et overlays par environnement, kustomization.yaml (resources, namespace, namePrefix, labels, images, replicas, patches stratégiques et JSON 6902, configMapGenerator et secretGenerator, components), rendu (kustomize build, kubectl kustomize), intégration de charts Helm (helmCharts), et utilisation avec Argo CD et Flux.
tags: [kustomize, kubernetes, overlays, patches, gitops, kubectl]
icon: info
verifie: 2026-12-22
version_testee: Kustomize 5.8.3
source: https://kubectl.docs.kubernetes.io/references/kustomize/
---

**Kustomize** part de manifestes YAML ordinaires (la **base**) et leur applique des **surcouches** (*overlays*) par environnement : changement d'image, de nombre de réplicas, d'étiquettes ou correctifs ciblés. Aucun langage de modèle : ce que l'on lit est ce qui est déployé. Il est intégré à `kubectl` (`-k`) et à [[30-gitops-argocd-flux/01-argo-cd|Argo CD]] et Flux.

```text
inventaire/
├── base/
│   ├── kustomization.yaml
│   ├── deployment.yaml
│   └── service.yaml
└── overlays/
    ├── recette/kustomization.yaml
    └── prod/
        ├── kustomization.yaml
        └── ressources.yaml
```

```yaml
# base/kustomization.yaml
resources: [deployment.yaml, service.yaml]
labels:
  - pairs: { app.kubernetes.io/name: inventaire }
    includeSelectors: true
```

```yaml
# overlays/prod/kustomization.yaml
namespace: inventaire-prod
resources: [../../base]
images:
  - name: registry.corp.exemple.fr/infra/inventaire
    newTag: "1.8.2"
replicas:
  - name: inventaire
    count: 3
patches:
  - path: ressources.yaml                      # patch stratégique (même nom de ressource)
  - target: { kind: Deployment, name: inventaire }
    patch: |-
      - op: add
        path: /spec/template/spec/containers/0/env/-
        value: { name: NIVEAU_JOURNAL, value: "warning" }
configMapGenerator:
  - name: inventaire-config
    literals: [SITE=paris]
```

```bash
kubectl kustomize overlays/prod | less        # ou : kustomize build overlays/prod
kubectl diff -k overlays/prod
kubectl apply -k overlays/prod
```

Les ConfigMap générées portent un suffixe de hachage : toute modification de contenu redéclenche le déploiement des pods qui les utilisent. Intégrer un chart Helm : bloc `helmCharts` + `kustomize build --enable-helm`.

## Champs de `kustomization.yaml`

| Champ | Rôle |
| --- | --- |
| `resources` | Fichiers, dossiers ou dépôts Git à inclure |
| `components` | Briques optionnelles, réutilisables dans plusieurs surcouches |
| `namespace`, `namePrefix`, `nameSuffix` | Espace de noms et noms des ressources |
| `labels`, `commonAnnotations` | Étiquettes et annotations communes |
| `images`, `replicas` | Image et nombre de réplicas, sans écrire de correctif |
| `patches` | Correctifs stratégiques ou JSON 6902 |
| `replacements` | Copier une valeur d'une ressource vers une autre |
| `configMapGenerator`, `secretGenerator` | Générer ConfigMap et Secret depuis des fichiers ou des valeurs |
| `generatorOptions` | Options des générateurs, dont `disableNameSuffixHash` |

Champs **dépréciés**, encore très présents dans les exemples en ligne : `bases` (→ `resources`), `commonLabels` (→ `labels`), `patchesStrategicMerge` et `patchesJson6902` (→ `patches`), `imageTags` (→ `images`), `vars` (→ `replacements`). `kustomize edit fix` convertit le fichier.

## Composants : options à la carte

```yaml
# components/supervision/kustomization.yaml
apiVersion: kustomize.config.k8s.io/v1alpha1
kind: Component
resources: [servicemonitor.yaml]
patches:
  - path: port-metriques.yaml
```

```yaml
# overlays/prod/kustomization.yaml
components: [../../components/supervision]
```

## Chart Helm dans une surcouche

```yaml
helmCharts:
  - name: redis
    repo: https://charts.corp.exemple.fr
    version: 20.6.1
    releaseName: cache
    valuesFile: redis-valeurs.yaml
```

`kubectl apply -k` n'accepte pas `--enable-helm` : utiliser `kustomize build --enable-helm overlays/prod | kubectl apply -f -`.

## Modifier depuis une CI

```bash
cd overlays/prod
kustomize edit set image registry.corp.exemple.fr/infra/inventaire:1.9.0
kustomize edit set replicas inventaire=4
kustomize edit add configmap inventaire-config --from-literal=REGION=ouest
kustomize edit fix
```

La CI enregistre ainsi la nouvelle version **dans Git**, et l'outil GitOps se charge du déploiement.

## Pièges courants

- **Suffixe de hachage** : chaque changement crée une nouvelle ConfigMap, et les anciennes restent dans le cluster. Argo CD et Flux les suppriment si l'élagage est activé.
- **Sélecteurs** : ajouter une étiquette avec `includeSelectors: true` sur un Deployment déjà déployé échoue, car son sélecteur est immuable.
- **Secrets** : `secretGenerator` encode, il ne chiffre pas. Ne pas versionner les valeurs en clair ; voir [[24-sops/01-presentation-utilisation|SOPS]].

Commandes : [[90-aide-memoire|aide-mémoire]].
