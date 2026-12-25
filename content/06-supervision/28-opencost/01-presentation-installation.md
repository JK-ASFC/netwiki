---
title: Présentation, installation et utilisation
description: OpenCost — répartition des coûts d'un cluster Kubernetes par espace de noms, application ou label : Prometheus, installation Helm, interface, API allocation et assets, kubectl cost, tarifs personnalisés pour serveurs internes, coûts inutilisés et dépannage.
tags: [opencost, kubernetes, finops, coûts, prometheus, helm, kubectl cost]
icon: info
source: https://opencost.io/docs/
---

**OpenCost** (licence Apache 2.0, projet de la CNCF) calcule ce que consomme chaque charge d'un cluster [[04-kubernetes/01-presentation-architecture|Kubernetes]] et le convertit en argent. Il lit l'usage dans [[02-prometheus/01-presentation-installation|Prometheus]] et le prix des machines chez AWS, Azure ou GCP, ou dans vos propres tarifs.

**Prérequis** : Kubernetes 1.20 ou plus, Helm, et un Prometheus.

## Installation

Si le cluster n'a pas de Prometheus :

```bash
helm install prometheus --repo https://prometheus-community.github.io/helm-charts prometheus \
  --namespace prometheus-system --create-namespace \
  --set prometheus-pushgateway.enabled=false \
  --set alertmanager.enabled=false \
  -f https://raw.githubusercontent.com/opencost/opencost/develop/kubernetes/prometheus/extraScrapeConfigs.yaml
```

Puis OpenCost, uniquement par Helm : les manifestes séparés ont été retirés.

```bash
helm repo add opencost https://opencost.github.io/opencost-helm-chart
helm repo update
helm install opencost opencost/opencost --namespace opencost --create-namespace
kubectl -n opencost get pods
```

> [!IMPORTANT]
> Avec un Prometheus **déjà en place**, ajoutez-lui la configuration de collecte `extraScrapeConfigs.yaml`, et indiquez son adresse à OpenCost dans les valeurs du chart (variable `PROMETHEUS_SERVER_ENDPOINT`). Si plusieurs Prometheus se partagent les données, visez une adresse globale comme Thanos Query ou Mimir, sinon les coûts seront incomplets.

## Consulter les coûts

```bash
kubectl port-forward --namespace opencost service/opencost 9003 9090
```

- Interface : `http://localhost:9090`
- API : `http://localhost:9003`

L'interface et l'API n'ont pas de mot de passe. Ne les exposez pas sans proxy avec authentification.

<!-- CAPTURE: interface OpenCost, coûts des sept derniers jours par espace de noms | _assets/opencost-allocation.png -->

```bash
# Sept derniers jours, par espace de noms
curl -G http://localhost:9003/allocation -d window=7d -d aggregate=namespace -d resolution=1m

# Dernier jour, en répartissant le coût des ressources inutilisées
curl -G http://localhost:9003/allocation -d window=1d -d shareIdle=true

# Machines et disques
curl -G http://localhost:9003/assets -d window=7d
```

### Avec kubectl

```bash
kubectl krew install cost
alias kcout='kubectl cost --service-port 9003 --service-name opencost --kubecost-namespace opencost --allocation-path /allocation/compute'
kcout namespace --window 2h --show-efficiency=true          # projection sur un mois
kcout namespace --historical --window 5d                    # dépense réelle
kcout label --historical -l app --window 5d                 # par application
```

Les charges sans le label demandé apparaissent sous « Unallocated ». Un label commun, `app` ou `equipe`, est donc le premier chantier.

## Tarifs de ses propres serveurs

Sans fournisseur cloud, OpenCost applique par défaut des prix de GCP. Remplacez-les :

```yaml valeurs.yaml
opencost:
  customPricing:
    enabled: true
    costModel:
      description: Tarifs internes 2026
      CPU: 0.02
      RAM: 0.003
      storage: 0.00005
```

```bash
helm upgrade opencost opencost/opencost --namespace opencost -f valeurs.yaml
```

Les valeurs ci-dessus sont des exemples. Une clé absente garde le prix par défaut du chart.

## Lire les résultats

| Constat | Piste |
| --- | --- |
| Faible efficacité | Demandes (`requests`) trop hautes : les rapprocher de l'usage réel |
| Beaucoup de ressources inutilisées | Trop de nœuds, ou nœuds trop gros |
| Volumes coûteux | Volumes persistants oubliés après une suppression |
| « Unallocated » élevé | Labels manquants |

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| Interface vide | Prometheus injoignable, ou données trop récentes | Lire les journaux d'OpenCost, attendre les premières mesures |
| Coûts partiels ou changeants | Un seul Prometheus interrogé parmi plusieurs | Viser l'adresse globale |
| Métriques en double | `kube-state-metrics` déjà collecté par ailleurs | Ne garder qu'une collecte |
| Montants sans rapport avec la facture | Prix par défaut | Relier le compte cloud, ou `customPricing` |

Commandes : [[90-aide-memoire|aide-mémoire]].
