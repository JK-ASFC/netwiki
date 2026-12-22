---
title: MicroK8s
description: MicroK8s (Canonical) — Kubernetes conforme et complet empaqueté en snap : installation Ubuntu et autres Linux (snap), Windows et macOS (installeur avec VM Multipass), groupe microk8s, modules (addons : dns, hostpath-storage, ingress, metallb, cert-manager, observability, registry, rbac, gpu), cluster haute disponibilité (add-node, join, dqlite), kubectl intégré, mises à jour par canaux snap, réglages (args des services), sauvegarde et cas d'usage (laboratoire, edge, CI).
tags: [microk8s, kubernetes, canonical, snap, edge, haute disponibilité]
icon: info
---

**MicroK8s** installe un Kubernetes conforme en une commande, avec un système de **modules** pour ajouter DNS, stockage, ingress, MetalLB ou supervision. À partir de trois nœuds, il passe automatiquement en **haute disponibilité** (base **dqlite** répliquée). Comparable à [[05-k3s/01-presentation-installation|K3s]], il est plus « complet » par défaut et intégré à l'écosystème Ubuntu.

## Installation

| Système | Commande |
| --- | --- |
| Ubuntu et Linux avec snapd | `sudo snap install microk8s --classic --channel=1.35/stable` |
| Windows | Installeur MicroK8s (crée une VM via Multipass) |
| macOS | `brew install ubuntu/microk8s/microk8s && microk8s install` |

```bash
sudo usermod -aG microk8s $USER && newgrp microk8s
microk8s status --wait-ready
microk8s kubectl get nodes
alias kubectl='microk8s kubectl'                # ou : microk8s config > ~/.kube/config
microk8s enable dns hostpath-storage ingress metallb:10.0.20.200-10.0.20.220 cert-manager rbac
microk8s enable observability                   # Prometheus, Grafana, Loki
```

## Cluster haute disponibilité

```bash
microk8s add-node                               # sur le premier nœud : affiche la commande de jonction
microk8s join 10.0.20.31:25000/<jeton>/<hash>   # sur chaque nouveau nœud
microk8s status | grep high-availability
```

Mises à jour : canaux snap (voir plus bas). Réglages des composants : fichiers de `/var/snap/microk8s/current/args/` (`kube-apiserver`, `kubelet`…), puis `microk8s stop && microk8s start`.

## Ports à ouvrir

| Port TCP | Usage |
| --- | --- |
| 16443 | API Kubernetes (`kubectl`, nœuds) |
| 25000 | Agent de cluster : jonction des nœuds |
| 19001 | Base dqlite, entre nœuds de contrôle |
| 10250 | kubelet |
| 32000 | Registre intégré, si le module `registry` est actif |

Ces services écoutent sur l'interface principale : les limiter au réseau du cluster par un pare-feu.

## Changer de version

Avancer d'**une seule version mineure à la fois**, un nœud à la fois, en commençant par les nœuds de contrôle :

```bash
microk8s kubectl drain noeud2 --ignore-daemonsets          # déplacer les applications
sudo snap refresh microk8s --channel=1.36/stable           # sur noeud2
microk8s kubectl uncordon noeud2
sudo snap revert microk8s                                  # retour arrière si le nœud ne repart pas
```

> [!NOTE]
> Depuis la **1.35**, le module `ingress` installe **Traefik** au lieu de NGINX. Les ressources avec `ingressClassName: nginx` continuent de fonctionner, mais vérifiez vos annotations propres à NGINX avant de migrer.

## Retirer un nœud

```bash
microk8s kubectl drain noeud3 --ignore-daemonsets
microk8s leave                                             # sur noeud3
microk8s remove-node noeud3                                # depuis un nœud restant
microk8s remove-node noeud3 --force                        # si noeud3 est définitivement perdu
```

Ne pas redescendre un cluster en haute disponibilité à un seul nœud.

## Registre d'images

```bash
microk8s enable registry
docker build -t localhost:32000/portail:1.0 . && docker push localhost:32000/portail:1.0
```

Ce registre n'est ni chiffré ni authentifié : laboratoire uniquement. Pour un registre interne existant, créer un fichier **sur chaque nœud** :

```toml
# /var/snap/microk8s/current/args/certs.d/registre.corp.exemple.fr/hosts.toml
server = "https://registre.corp.exemple.fr"

[host."https://registre.corp.exemple.fr"]
capabilities = ["pull", "resolve"]
ca = "/var/snap/microk8s/current/args/certs.d/registre.corp.exemple.fr/ca.crt"
```

Puis `microk8s stop && microk8s start`.

## Sauvegarde et restauration

```bash
microk8s dbctl backup -o /sauv/microk8s-$(date +%F)        # état du cluster (base dqlite)
microk8s dbctl restore /sauv/microk8s-2026-12-22.tar.gz
```

Cette sauvegarde contient les objets Kubernetes, **pas les données des volumes** : les sauvegarder à part. Avec `hostpath-storage`, un volume n'existe que sur un seul nœud.

Si plus de la moitié des nœuds de contrôle sont perdus, le cluster se fige (*quorum* perdu). La remise en route passe par la procédure officielle « Recover from lost quorum » : arrêter dqlite partout, copier son dossier, puis ne garder que les nœuds survivants.

## Dépannage

| Symptôme | Piste |
| --- | --- |
| Problème non identifié | `microk8s inspect` : contrôle les services et crée une archive de diagnostic |
| Pods sans accès au réseau | Transfert bloqué, souvent par Docker : `sudo iptables -P FORWARD ACCEPT`, ou `sudo ufw default allow routed` avec UFW |
| `permission denied` | Utilisateur absent du groupe `microk8s` : se déconnecter puis se reconnecter |
| `high-availability: no` avec trois nœuds | Vérifier dans `microk8s status` la liste des nœuds *datastore* et le port 19001 |

Suite : [[02-k0s|k0s]] · [[90-aide-memoire|aide-mémoire]].
