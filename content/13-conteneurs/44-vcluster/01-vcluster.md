---
title: vCluster
description: Créer des clusters Kubernetes virtuels avec vCluster — installation, connexion, limites de l'isolation, instantanés, restauration, mise à niveau et dépannage.
tags: [vcluster, kubernetes, multi-locataire, développement]
icon: boxes
source: https://github.com/loft-sh/vcluster-docs
---

**vCluster** crée un cluster Kubernetes complet **à l'intérieur d'un espace de noms** d'un cluster existant. Chaque équipe a son serveur d'API, ses définitions (CRD) et ses droits d'administration, sans nouvelles machines. Utile pour les essais, l'intégration continue et les formations. Le moteur est sous licence Apache 2.0 ; la plateforme web de l'éditeur a sa propre offre.

> [!NOTE] Fiche écrite d'après la documentation
> Les commandes et options ont été contrôlées avec l'aide de vCluster 0.38.1. La création d'un cluster n'a pas été rejouée ici.

## Prérequis

- Un cluster avec `kubectl` configuré, 2 vCPU et 2 Gio de mémoire libres.
- [[13-conteneurs/29-helm-kustomize/01-helm|Helm]], utilisé pour le déploiement.

> [!WARNING] Choisir la version
> L'éditeur annonce la 0.38 en disponibilité limitée, pour les nouveaux déploiements seulement. Il recommande de garder les clusters existants en 0.37, la version à support long.

## Installer la commande

```bash
curl -L -o vcluster https://github.com/loft-sh/vcluster/releases/download/v0.38.1/vcluster-linux-amd64
sudo install -m 0755 vcluster /usr/local/bin/vcluster
vcluster version
vcluster telemetry disable      # facultatif : couper les statistiques d'usage
```

Sous macOS : `brew install loft-sh/tap/vcluster`.

## Créer et utiliser

```bash
vcluster create dev-jean --namespace equipe-jean
kubectl get namespaces          # on est dans le cluster virtuel
vcluster disconnect             # retour au cluster hôte
vcluster list
```

Pour lancer une seule commande dans le cluster virtuel, sans changer de contexte :

```bash
vcluster connect dev-jean -n equipe-jean -- kubectl get pods -A
```

Vus du cluster hôte, les pods sont dans l'espace `equipe-jean` avec un nom allongé, comme `nginx-…-x-default-x-dev-jean`.

## Configurer

Les réglages vont dans un fichier, appliqué à la création ou plus tard :

```yaml
# vcluster.yaml
sync:
  toHost:
    networkPolicies:
      enabled: true
```

```bash
vcluster create dev-jean --namespace equipe-jean --upgrade -f vcluster.yaml
```

## Ce que l'isolation couvre

| Élément | Isolé ? |
| --- | --- |
| API, CRD, droits, espaces de noms | Oui |
| Nœuds et noyau | **Non** : les pods tournent sur les nœuds de l'hôte |
| Réseau | Seulement si le CNI de l'hôte applique les NetworkPolicy et que leur synchronisation est activée |

Un cluster virtuel sur nœuds partagés ne suffit donc pas pour du code auquel on ne fait pas confiance.

## Mettre en pause

```bash
vcluster pause dev-jean -n equipe-jean
vcluster resume dev-jean -n equipe-jean
```

## Sauvegarder et restaurer

L'instantané contient les ressources Kubernetes et la configuration. Il **ne contient pas les volumes** : les sauvegarder avec [[13-conteneurs/38-velero-kanister/01-presentation-installation|Velero]].

```bash
vcluster snapshot create dev-jean "s3://sauvegardes/dev-jean.tar.gz"
vcluster snapshot get dev-jean "s3://sauvegardes/dev-jean.tar.gz"
vcluster restore dev-jean "s3://sauvegardes/dev-jean.tar.gz"
```

La création se fait en arrière-plan : attendre l'état `Completed`. La restauration **arrête les applications** pendant l'opération. Vérifier avant avec `snapshot get` que l'adresse et les identifiants sont bons, car l'arrêt a lieu avant le téléchargement.

## Mettre à niveau

Avancer d'**une version mineure à la fois**, après un instantané :

```bash
sudo vcluster upgrade
vcluster create dev-jean --namespace equipe-jean --upgrade -f vcluster.yaml
```

La première commande met à jour l'outil, la seconde le cluster virtuel.

## Supprimer

```bash
vcluster delete dev-jean -n equipe-jean --keep-pvc
```

`--keep-pvc` garde le volume de données. `--delete-namespace` supprime aussi l'espace de noms et tout ce qu'il contient.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Création bloquée | Pas de classe de stockage par défaut, ou ressources insuffisantes | `kubectl -n equipe-jean get pods,pvc`, puis `describe` |
| `kubectl` répond pour le mauvais cluster | Contexte resté sur le cluster virtuel | `vcluster disconnect` ou `kubectl config current-context` |
| NetworkPolicy sans effet | Synchronisation désactivée ou CNI qui ne les applique pas | Activer `networkPolicies` et tester un blocage |
| Restauration échouée | Adresse ou identifiants invalides | Corriger, puis relancer `restore` : le cluster est resté arrêté |
