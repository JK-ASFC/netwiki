---
title: Présentation, installation et exploitation
description: GlusterFS — système de fichiers distribué en espace utilisateur (Red Hat, GPL) : état du projet (fin de Red Hat Gluster Storage, maintenance communautaire), briques, pools de confiance, types de volumes (distribué, répliqué, arbitre, dispersé), installation sur Debian/Ubuntu et RHEL, création d'un volume répliqué à 3 ou 2 + arbitre, montage client FUSE et options, quotas, auto-réparation (heal), split-brain, géo-réplication, instantanés, mise à jour et dépannage.
tags: [glusterfs, stockage distribué, réplication, fuse, briques]
icon: info
verifie: 2026-12-25
version_testee: GlusterFS 11
source: https://docs.gluster.org/en/latest/
---

**GlusterFS** assemble des répertoires (« **briques** ») de plusieurs serveurs en un **volume** unique monté par les clients. Simple à comprendre (des fichiers ordinaires sur XFS), il a longtemps servi pour le partage entre serveurs web, la virtualisation ou les NAS évolutifs. Red Hat a arrêté son produit commercial (fin de support fin 2024) ; le projet communautaire est maintenu à un rythme réduit — pour un nouveau déploiement, comparez avec [[24-ceph/01-presentation-installation|CephFS]].

| Type de volume | Principe |
| --- | --- |
| Distribué | Fichiers répartis, aucune redondance |
| **Répliqué 3** | Chaque fichier sur 3 briques |
| **Répliqué 2 + arbitre** | 2 copies + 1 brique de métadonnées (évite le split-brain à moindre coût) |
| Dispersé | Codage d'effacement (n briques dont k de redondance) |

## Installation

```bash
sudo apt install glusterfs-server              # Debian/Ubuntu (PPA gluster pour les versions récentes)
sudo dnf install centos-release-gluster11 && sudo dnf install glusterfs-server   # Rocky/Alma/CentOS Stream
sudo systemctl enable --now glusterd
# Sur les trois serveurs : brique sur un disque dédié formaté en XFS
sudo mkfs.xfs -i size=512 /dev/sdb && sudo mkdir -p /srv/gluster && echo '/dev/sdb /srv/gluster xfs defaults 0 0' | sudo tee -a /etc/fstab && sudo mount -a
sudo mkdir -p /srv/gluster/web
```

```bash
# Depuis gl1
sudo gluster peer probe gl2 && sudo gluster peer probe gl3
ssh gl2 sudo gluster peer probe gl1            # pour que gl1 soit connu par son nom et non par son adresse
sudo gluster peer status
# 2 copies des données + 1 arbitre : la dernière brique (gl3) est l'arbitre
sudo gluster volume create web replica 2 arbiter 1 gl1:/srv/gluster/web gl2:/srv/gluster/web gl3:/srv/gluster/web
sudo gluster volume set web auth.allow 10.0.20.*
sudo gluster volume start web && sudo gluster volume info web
```

L'ancienne écriture `replica 3 arbiter 1` est encore acceptée et donne le même résultat. Pour trois copies complètes, écrivez `replica 3` sans `arbiter`. L'arbitre ne stocke que les noms et les attributs : comptez environ 4 Kio par fichier.

> [!WARNING]
> Un volume `replica 2` sans arbitre finit tôt ou tard en *split-brain*. N'écrivez **jamais** directement dans le dossier d'une brique : passez toujours par un montage du volume.

Ports : 24007 (glusterd), 49152 et suivants (une par brique) — à ouvrir entre serveurs et clients.

## Clients

```bash
sudo apt install glusterfs-client
sudo mount -t glusterfs -o backup-volfile-servers=gl2:gl3 gl1:/web /var/www/partage
echo 'gl1:/web /var/www/partage glusterfs defaults,_netdev,backup-volfile-servers=gl2:gl3 0 0' | sudo tee -a /etc/fstab
```

Windows : pas de client natif (exporter via [[01-samba/01-presentation|Samba]] avec le module `vfs_glusterfs`).

## Exploitation

```bash
sudo gluster volume status web detail
sudo gluster volume heal web info ; sudo gluster volume heal web info split-brain
sudo gluster volume quota web enable && sudo gluster volume quota web limit-usage /clients 500GB
sudo gluster volume replace-brick web gl3:/srv/gluster/web gl4:/srv/gluster/web commit force   # remplacer un serveur
sudo gluster snapshot create avant-maj web       # chaque brique doit être sur son propre volume LVM fin (thin)
sudo gluster snapshot list web                   # un horodatage est ajouté au nom, sauf avec no-timestamp
```

Restaurer un instantané se fait volume arrêté : `gluster volume stop web`, puis `gluster snapshot restore <NOM>`, puis `gluster volume start web`.

### Agrandir et réduire

```bash
# Ajouter un groupe complet : ici 3 briques, comme à la création
sudo gluster volume add-brick web gl4:/srv/gluster/web gl5:/srv/gluster/web gl6:/srv/gluster/web
sudo gluster volume rebalance web start && sudo gluster volume rebalance web status

# Retirer ce groupe : start déplace les données, commit retire les briques
sudo gluster volume remove-brick web gl4:/srv/gluster/web gl5:/srv/gluster/web gl6:/srv/gluster/web start
sudo gluster volume remove-brick web gl4:/srv/gluster/web gl5:/srv/gluster/web gl6:/srv/gluster/web status
sudo gluster volume remove-brick web gl4:/srv/gluster/web gl5:/srv/gluster/web gl6:/srv/gluster/web commit
```

> [!WARNING]
> Ne lancez `commit` qu'une fois l'état `completed` affiché partout, sinon des fichiers disparaissent du volume.

### Résoudre un split-brain

```bash
sudo gluster volume heal web info split-brain
sudo gluster volume heal web split-brain latest-mtime /dossier/fichier            # garder la version la plus récente
sudo gluster volume heal web split-brain bigger-file /dossier/fichier             # garder la plus grosse
sudo gluster volume heal web split-brain source-brick gl1:/srv/gluster/web /dossier/fichier   # garder celle de gl1
```

Le chemin est donné depuis la racine du volume. Copiez d'abord les deux versions en lieu sûr.

### Géo-réplication

Elle recopie en continu un volume vers un autre site, de façon asynchrone. Le volume distant doit exister et être vide, les horloges doivent être synchronisées, et la commande `create` exige une connexion SSH par clé vers un nœud distant.

```bash
sudo gluster-georep-sshkey generate
sudo gluster volume geo-replication web dr1::web-dr create push-pem
sudo gluster volume geo-replication web dr1::web-dr start
sudo gluster volume geo-replication web dr1::web-dr status detail
```

La documentation recommande un compte distant non privilégié, préparé avec `gluster-mountbroker`, plutôt que `root`.

### Options de volume (`gluster volume set`)

| Option | Rôle |
| --- | --- |
| `auth.allow` / `auth.reject` | Adresses IP clientes autorisées/refusées |
| `cluster.self-heal-daemon` | Démon d'auto-réparation (on/off) |
| `cluster.quorum-type` / `cluster.server-quorum-type` | Quorum client/serveur (protection contre le split-brain) |
| `features.quota` / `features.quota-deem-statfs` | Quotas et prise en compte dans `df` |
| `performance.cache-size` | Cache de lecture par brique |
| `performance.io-thread-count` | Threads d'E/S |
| `nfs.disable` | Désactiver l'export NFS intégré (déprécié au profit de NFS-Ganesha) |
| `network.ping-timeout` | Délai avant d'écarter une brique injoignable |
| `storage.fips-mode-rchecksum` | Sommes de contrôle conformes FIPS |
| `diagnostics.brick-log-level` | Verbosité des journaux de brique |

`gluster volume get web all` affiche toutes les options effectives d'un volume.

## Mise à jour

La mise à jour en ligne n'est possible qu'avec des volumes répliqués (y compris distribués-répliqués). Un volume distribué simple ou dispersé demande un arrêt. Traitez **un serveur à la fois**, les serveurs avant les clients :

1. Arrêter les services : `sudo systemctl stop glusterd`, puis `sudo killall glusterfs glusterfsd glusterd`.
2. Mettre à jour les paquets, puis `sudo systemctl start glusterd`.
3. Contrôler avec `gluster volume status`, lancer `gluster volume heal web`.
4. Attendre que `gluster volume heal web info` n'affiche plus d'entrée avant de passer au serveur suivant.

Une fois tous les serveurs à jour, relever la version de fonctionnement du cluster :

```bash
sudo gluster volume get all cluster.op-version
sudo gluster volume get all cluster.max-op-version
sudo gluster volume set all cluster.op-version 110000      # valeur renvoyée par max-op-version
```

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| Un pair reste `Disconnected` | Port 24007 bloqué, service arrêté ou nom non résolu | Vérifier le pare-feu, `systemctl status glusterd`, DNS ou `/etc/hosts` |
| Une brique est à `N` dans `volume status` | Disque non monté ou processus arrêté | Remonter le disque, puis `gluster volume start web force` |
| Le volume passe en lecture seule | Quorum perdu : trop de briques absentes | Remettre en ligne les briques manquantes |
| `heal info` ne se vide pas | Démon de réparation arrêté, ou split-brain | `gluster volume status web shd`, puis `heal web info split-brain` |
| Le client ne se monte pas au démarrage | Réseau pas encore prêt | Garder `_netdev` et `backup-volfile-servers` dans `/etc/fstab` |

Journaux : `/var/log/glusterfs/` (service, briques dans `bricks/`, réparation dans `glustershd.log`, montage client dans un fichier au nom du point de montage).

Commandes : [[90-aide-memoire|aide-mémoire]].
