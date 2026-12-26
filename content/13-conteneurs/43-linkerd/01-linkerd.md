---
title: Linkerd
description: Installer Linkerd sur Kubernetes, intégrer des applications au maillage, vérifier le mTLS, gérer les certificats, mettre à jour, désinstaller et dépanner.
tags: [linkerd, service mesh, kubernetes, mtls, gateway api]
icon: waypoints
source: https://linkerd.io/docs/
---

**Linkerd** est un **maillage de services** : il place un petit proxy à côté de chaque pod. Les échanges entre pods sont alors **chiffrés et authentifiés** (mTLS) sans modifier l'application, et l'on mesure les erreurs et la latence de chaque service.

> [!NOTE] Ce qui a été contrôlé
> La commande `linkerd` (edge-26.12.5), `check --pre` et la création des ressources ont été essayées sur un cluster K3s. Le trafic chiffré entre pods n'a pas été rejoué ici.

## Versions

Le projet publie des versions **edge**, nommées par date : `edge-26.12.5` est la cinquième de décembre 2026. Les versions **stables** sont fournies par des éditeurs de la communauté, avec leurs propres conditions. Vérifier ce point avant une mise en production.

## Installer la commande

```bash
curl --proto '=https' --tlsv1.2 -sSfL https://run.linkerd.io/install-edge -o install-linkerd.sh
less install-linkerd.sh
sh install-linkerd.sh
export PATH=$HOME/.linkerd2/bin:$PATH
linkerd version
```

La variable `LINKERD2_VERSION` fixe une version précise.

## Installer dans le cluster

Linkerd a besoin des définitions de la **Gateway API**. Le contrôle préalable dit si elles manquent et affiche la commande exacte pour cette version :

```bash
linkerd check --pre
```

Puis, une fois tout au vert :

```bash
linkerd install --crds | kubectl apply -f -
linkerd install | kubectl apply -f -
linkerd check
```

`linkerd install` ne modifie rien seul : il produit des manifestes, à relire si besoin. En production, préférer les cartes Helm `linkerd-crds` et `linkerd-control-plane`, avec ses propres certificats.

## Intégrer une application

L'annotation `linkerd.io/inject: enabled` demande l'ajout du proxy. La commande `inject` la pose dans un manifeste :

```bash
kubectl get -n boutique deploy -o yaml | linkerd inject - | kubectl apply -f -
```

On peut aussi annoter l'espace de noms entier. Les pods déjà lancés doivent alors être recréés :

```bash
kubectl annotate namespace boutique linkerd.io/inject=enabled
kubectl -n boutique rollout restart deploy
```

Vérifier que chaque pod a un conteneur `linkerd-proxy` :

```bash
kubectl -n boutique get po -o jsonpath='{.items[0].spec.containers[*].name}'
linkerd -n boutique check --proxy
```

## Mesures et tableau de bord

```bash
linkerd viz install | kubectl apply -f -
linkerd check
linkerd viz dashboard
```

## Certificats

| Certificat | Durée | Renouvellement |
| --- | --- | --- |
| Proxy de chaque pod | 24 heures | Automatique |
| Émetteur et racine créés par `linkerd install` | 365 jours | **À faire soi-même** |

> [!WARNING] Échéance à un an
> Si l'émetteur ou la racine expire, les pods ne peuvent plus communiquer entre eux. Noter la date dès l'installation, ou automatiser avec [[13-conteneurs/37-ingress-certificats-dns/03-cert-manager|cert-manager]].

## Mettre à jour

Mettre d'abord à jour la commande, puis le cluster :

```bash
linkerd upgrade --crds | kubectl apply -f -
linkerd upgrade | kubectl apply -f -
linkerd prune | kubectl delete -f -
linkerd check
kubectl -n boutique rollout restart deploy
```

`prune` retire ce qui ne sert plus. Le redémarrage final donne aux pods le nouveau proxy.

## Désinstaller

Retirer d'abord les proxys des applications (enlever l'annotation, puis relancer les pods), ensuite les extensions :

```bash
linkerd viz uninstall | kubectl delete -f -
linkerd uninstall | kubectl delete -f -
```

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| « Gateway API CRDs are installed » en échec | Définitions absentes | Lancer la commande affichée par `linkerd check --pre` |
| « Linkerd CRDs must be installed first » | Ordre d'installation | Commencer par `linkerd install --crds` |
| Pod sans `linkerd-proxy` | Créé avant l'annotation | `kubectl rollout restart` |
| Échange non chiffré | Un des deux pods hors du maillage, ou port exclu | Intégrer les deux ; revoir `--skip-inbound-ports` |
| MySQL ou SMTP bloqué | Protocole où le serveur parle en premier | Déclarer le port comme opaque, voir la documentation |

## Voir aussi

- [[13-conteneurs/36-reseau-cni/01-presentation-comparatif|Réseau des clusters]], la couche en dessous.
