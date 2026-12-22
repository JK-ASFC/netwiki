---
title: Rook (Ceph sur Kubernetes)
description: Rook — opérateur CNCF qui déploie et gère Ceph dans Kubernetes : architecture (opérateur, CRD CephCluster, CephBlockPool, CephFilesystem, CephObjectStore), prérequis (nœuds avec disques bruts, lvm2, noyau RBD), installation par manifestes ou Helm, cluster.yaml, StorageClass RBD et CephFS (CSI), stockage objet et ObjectBucketClaim, boîte à outils (toolbox) et commandes ceph, tableau de bord, mises à jour et sauvegarde.
tags: [rook, ceph, kubernetes, csi, opérateur, stockage persistant]
icon: info
verifie: 2026-12-22
version_testee: Rook 1.21.5
source: https://rook.io/docs/rook/v1.21/
---

**Rook** installe [[24-ceph/01-presentation-installation|Ceph]] **dans** un cluster [[04-kubernetes/01-presentation-architecture|Kubernetes]] et fournit des volumes persistants (bloc RBD, fichiers CephFS partagés en `ReadWriteMany`, objet S3) via les pilotes **CSI**. Idéal pour un cluster sur site sans baie de stockage.

## Installation

```bash
helm repo add rook-release https://charts.rook.io/release
helm repo add ceph-csi-operator https://ceph.github.io/ceph-csi-operator
helm install --create-namespace -n rook-ceph rook-ceph rook-release/rook-ceph
# Pilotes CSI : chart séparé, obligatoire depuis Rook 1.20, avec le fichier de valeurs fourni par Rook
helm install ceph-csi-drivers -n rook-ceph ceph-csi-operator/ceph-csi-drivers \
  -f https://raw.githubusercontent.com/rook/rook/v1.21.5/deploy/charts/ceph-csi-drivers/values.yaml
# Cluster Ceph : partir de l'exemple cluster.yaml du dépôt Rook (version correspondante)
kubectl apply -f cluster.yaml          # spec.storage.useAllNodes / useAllDevices ou liste de nœuds et disques
kubectl -n rook-ceph get cephcluster ; kubectl -n rook-ceph get pods
```

Prérequis de la version 1.21 :

- Kubernetes **1.32 à 1.37**, nœuds `amd64` ou `arm64`, démon `udev` actif ;
- 3 nœuds au moins pour trois copies sur des hôtes différents ;
- des disques, partitions ou volumes LVM **sans système de fichiers** (`lsblk -f` : colonne `FSTYPE` vide), ou des volumes persistants en mode `block` ;
- module noyau `rbd` (`modprobe rbd`) ; noyau **5.11** ou plus récent, sinon régler `network.connections.requireMsgr2: false` ;
- paquet `lvm2` seulement avec le chiffrement des disques, un disque de métadonnées séparé ou plusieurs OSD par disque.

```yaml
# Pool bloc et StorageClass
apiVersion: ceph.rook.io/v1
kind: CephBlockPool
metadata: { name: replipool, namespace: rook-ceph }
spec: { failureDomain: host, replicated: { size: 3 } }
---
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata: { name: ceph-bloc, annotations: { storageclass.kubernetes.io/is-default-class: "true" } }
provisioner: rook-ceph.rbd.csi.ceph.com
parameters:
  clusterID: rook-ceph
  pool: replipool
  csi.storage.k8s.io/provisioner-secret-name: rook-csi-rbd-provisioner
  csi.storage.k8s.io/provisioner-secret-namespace: rook-ceph
  csi.storage.k8s.io/node-stage-secret-name: rook-csi-rbd-node
  csi.storage.k8s.io/node-stage-secret-namespace: rook-ceph
  csi.storage.k8s.io/fstype: ext4
reclaimPolicy: Delete
allowVolumeExpansion: true
```

```bash
kubectl apply -f toolbox.yaml && kubectl -n rook-ceph exec -it deploy/rook-ceph-tools -- ceph -s
kubectl -n rook-ceph get secret rook-ceph-dashboard-password -o jsonpath='{.data.password}' | base64 -d   # tableau de bord
```

## Outil en ligne de commande

Le greffon `kubectl` de Rook évite d'ouvrir un shell dans la boîte à outils :

```bash
kubectl krew install rook-ceph
kubectl rook-ceph ceph status
kubectl rook-ceph ceph osd tree
kubectl rook-ceph ceph osd df                      # remplissage de chaque disque
```

## Maintenance d'un nœud

```bash
kubectl rook-ceph ceph osd set noout               # ne pas recopier les données pendant l'arrêt
kubectl drain stor-02 --ignore-daemonsets --delete-emptydir-data
# redémarrage ou mise à jour du nœud, puis :
kubectl uncordon stor-02
kubectl rook-ceph ceph osd unset noout
kubectl rook-ceph ceph status                      # attendre HEALTH_OK avant le nœud suivant
```

## Retirer un disque

1. Arrêter l'opérateur, qui recréerait l'OSD : `kubectl -n rook-ceph scale deployment rook-ceph-operator --replicas=0`.
2. Sortir l'OSD : `kubectl rook-ceph ceph osd out osd.23`, puis attendre la fin de la recopie.
3. Le purger : `kubectl rook-ceph rook purge-osd 23 --force`.
4. Supprimer son déploiement s'il existe encore : `kubectl delete deployment -n rook-ceph rook-ceph-osd-23`.
5. Relancer l'opérateur avec `--replicas=1`.

Pensez à retirer le disque de `cluster.yaml` : avec `useAllDevices: true`, l'opérateur reprend tout disque vide.

## Mise à jour

Passer d'une version mineure à la suivante, sans en sauter, et seulement avec un cluster en `HEALTH_OK`. Mettre à jour dans l'ordre l'opérateur (`rook-ceph`), les pilotes (`ceph-csi-drivers`), puis le cluster (`rook-ceph-cluster`). Pour une installation par manifestes :

```bash
kubectl apply -f common.yaml -f crds.yaml -f csi-operator.yaml
kubectl -n rook-ceph set image deploy/rook-ceph-operator rook-ceph-operator=rook/ceph:v1.21.5
```

## Désinstaller

> [!WARNING]
> Supprimer le `CephCluster` avec la politique de nettoyage **efface définitivement** les données et les disques. Supprimez d'abord les applications et leurs volumes, sinon des nœuds peuvent rester bloqués.

```bash
kubectl -n rook-ceph patch cephcluster rook-ceph --type merge -p '{"spec":{"cleanupPolicy":{"confirmation":"yes-really-destroy-data"}}}'
kubectl -n rook-ceph delete cephcluster rook-ceph
```

Sans cette politique, il reste à vider `/var/lib/rook` et les disques sur chaque nœud ; sinon une nouvelle installation échoue.

Suite : [[02-longhorn-openebs|Longhorn et OpenEBS]] · [[03-interface-graphique|interfaces graphiques]] · [[90-aide-memoire|aide-mémoire]].
