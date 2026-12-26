---
title: Karpenter
description: Ajouter et retirer des nœuds Kubernetes selon la charge avec Karpenter sur AWS — NodePool, EC2NodeClass, regroupement, interruptions, limites et dépannage.
tags: [karpenter, kubernetes, aws, eks, autoscaling]
icon: server-cog
source: https://github.com/aws/karpenter-provider-aws/tree/main/website/content/en/v1.16
---

**Karpenter** crée des machines quand des pods n'ont pas de place, et les retire quand elles ne servent plus. À la différence de Cluster Autoscaler, il ne dépend pas de groupes de nœuds fixes : il choisit la machine la moins chère qui convient aux pods en attente.

Le cœur du projet appartient à Kubernetes, et chaque hébergeur a son module : AWS, Azure, Alibaba Cloud, Cluster API et d'autres. Cette fiche décrit le module **AWS**.

> [!NOTE] Fiche écrite d'après la documentation
> Les manifestes ont été validés contre les définitions officielles de la version 1.16.0. Aucune machine n'a été créée chez AWS.

## Prérequis

- Un cluster EKS. Karpenter 1.16 demande Kubernetes **1.32 ou plus** d'après son tableau de compatibilité.
- Un rôle IAM pour les nœuds et un autre pour le contrôleur, créés avec le guide officiel.
- Des sous-réseaux et des groupes de sécurité portant l'étiquette `karpenter.sh/discovery`.
- Un petit groupe de nœuds classique pour héberger Karpenter lui-même : il ne doit pas tourner sur les machines qu'il gère.

## Installer

```bash
export KARPENTER_VERSION=1.16.0
export CLUSTER_NAME=prod
helm registry logout public.ecr.aws
helm upgrade --install karpenter oci://public.ecr.aws/karpenter/karpenter \
  --version "$KARPENTER_VERSION" --namespace kube-system \
  --set "settings.clusterName=$CLUSTER_NAME" \
  --set "settings.interruptionQueue=$CLUSTER_NAME" \
  --set controller.resources.requests.cpu=1 \
  --set controller.resources.requests.memory=1Gi \
  --wait
```

Si le contrôleur utilise un rôle IRSA, ajouter l'annotation `eks.amazonaws.com/role-arn` au compte de service, comme dans le guide.

## Décrire les nœuds

Le `NodePool` dit quelles machines sont permises, l'`EC2NodeClass` comment les lancer :

```yaml
apiVersion: karpenter.sh/v1
kind: NodePool
metadata:
  name: general
spec:
  template:
    spec:
      requirements:
        - key: kubernetes.io/arch
          operator: In
          values: ["amd64"]
        - key: karpenter.sh/capacity-type
          operator: In
          values: ["spot", "on-demand"]
        - key: karpenter.k8s.aws/instance-category
          operator: In
          values: ["c", "m", "r"]
        - key: karpenter.k8s.aws/instance-generation
          operator: Gt
          values: ["2"]
      nodeClassRef:
        group: karpenter.k8s.aws
        kind: EC2NodeClass
        name: general
      expireAfter: 720h
  limits:
    cpu: 100
  disruption:
    consolidationPolicy: WhenEmptyOrUnderutilized
    consolidateAfter: 5m
    budgets:
      - nodes: "10%"
---
apiVersion: karpenter.k8s.aws/v1
kind: EC2NodeClass
metadata:
  name: general
spec:
  role: KarpenterNodeRole-prod
  amiSelectorTerms:
    - alias: al2023@v20240807      # remplacer par la version validée
  subnetSelectorTerms:
    - tags:
        karpenter.sh/discovery: prod
  securityGroupSelectorTerms:
    - tags:
        karpenter.sh/discovery: prod
```

> [!WARNING] Deux garde-fous
> `limits` plafonne le total de processeurs : sans lui, une erreur de déploiement peut coûter cher. Éviter aussi `al2023@latest` en production : une nouvelle image remplacerait les nœuds sans essai préalable.

Contrôler avant d'appliquer :

```bash
kubectl apply --dry-run=server -f karpenter-general.yaml
kubectl apply -f karpenter-general.yaml
kubectl get nodepools,ec2nodeclasses,nodeclaims
```

## Regrouper et remplacer les nœuds

| Réglage | Effet |
| --- | --- |
| `WhenEmpty` | Ne retire que les nœuds vides |
| `Balanced` | Retire si l'économie dépasse la gêne causée aux pods |
| `WhenEmptyOrUnderutilized` | Retire ou remplace dès que c'est moins cher |
| `consolidateAfter` | Délai sans mouvement de pods avant de regarder un nœud |
| `expireAfter` | Âge maximal d'un nœud |
| `budgets` | Part des nœuds touchés en même temps |

Karpenter respecte les **PodDisruptionBudget** : en poser sur les applications importantes. L'annotation `karpenter.sh/do-not-disrupt: "true"` protège un pod, mais peut bloquer sans fin le retrait d'un nœud. Dans ce cas, définir aussi `terminationGracePeriod`.

## Bien dimensionner les pods

Karpenter calcule d'après les **demandes** (`requests`) des pods. Sans elles, il entasse les pods sur des machines trop petites. Renseigner processeur et mémoire partout.

## Remplacer Cluster Autoscaler

Une fois Karpenter en service et vérifié :

```bash
kubectl scale deploy/cluster-autoscaler -n kube-system --replicas=0
```

Réduire ensuite l'ancien groupe de nœuds par étapes, en gardant de quoi héberger Karpenter.

## Dépannage

```bash
kubectl logs -f -n kube-system -l app.kubernetes.io/name=karpenter -c controller
```

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| « no instance type met the scheduling requirements » | Contraintes trop étroites | Élargir catégories, zones ou architectures |
| Aucun nœud créé | `limits` atteinte ou rôle IAM incomplet | Lire les journaux du contrôleur et `kubectl describe nodepool` |
| Nœud jamais retiré | PodDisruptionBudget ou `do-not-disrupt` | `kubectl describe node` montre l'événement `Unconsolidatable` |
| Nœuds impossibles à supprimer après désinstallation | Verrou `karpenter.sh/termination` resté en place | Retirer cette ligne avec `kubectl edit node` |

## Voir aussi

- [[02-kured|Kured]], pour redémarrer des nœuds fixes.
- [[13-conteneurs/34-serverless-keda/01-knative|Knative et KEDA]], pour faire varier le nombre de pods.
