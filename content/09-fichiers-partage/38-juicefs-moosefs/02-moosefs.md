---
title: MooseFS
description: MooseFS — système de fichiers distribué POSIX tolérant aux pannes (GPLv2 pour l'édition Community) : architecture (serveur maître/metadata, serveurs de chunks, metaloggers, clients mfsmount via FUSE), classes de stockage (copies ou codage d'effacement) par fichier ou dossier, corbeille, instantanés, installation Debian/Ubuntu et RHEL depuis les dépôts MooseFS, configuration (mfsmaster.cfg, mfshdd.cfg, mfsexports.cfg), interface web mfsgui, commandes mfssetsclass, mfsgetsclass, mfsfileinfo, mfsdirinfo, mfssetquota, mise à jour, dépannage et comparaison avec MooseFS Pro et LizardFS.
tags: [moosefs, système de fichiers distribué, posix, réplication, fuse, tolérance aux pannes]
icon: info
verifie: 2026-12-25
version_testee: MooseFS 4.59
source: https://github.com/moosefs/moosefs
---

**MooseFS** répartit les fichiers en morceaux (*chunks* de 64 Mio) sur plusieurs **serveurs de chunks**, avec une **classe de stockage** réglable par fichier ou par dossier (par exemple 2 ou 3 copies). Un **serveur maître** tient l'arborescence et les métadonnées en mémoire ; les clients montent le volume en POSIX via FUSE. C'est une solution simple pour un stockage partagé évolutif et tolérant aux pannes sur du matériel ordinaire.

| Composant | Rôle |
| --- | --- |
| **Master** (`mfsmaster`) | Métadonnées (en RAM), placement des *chunks*, coordination ; point central |
| **Chunkservers** (`mfschunkserver`) | Stockent les morceaux sur leurs disques ; plus on en ajoute, plus la capacité et le débit augmentent |
| **Metaloggers** (`mfsmetalogger`) | Copient en continu le journal des métadonnées (secours du maître) |
| **Interface web** (`mfsgui`) | Tableau de bord sur le port 9425 |
| **Clients** (`mfsmount`) | Montent le système de fichiers (FUSE) |

> [!NOTE]
> L'édition **Community** (GPLv2) a un **seul maître** (point de défaillance unique, à relancer depuis un metalogger). La **bascule automatique du maître** (plusieurs maîtres) relève de l'édition **MooseFS Pro**. LizardFS était un fork, aujourd'hui peu actif.

## Installation

```bash
# Debian/Ubuntu : dépôt officiel ppa.moosefs.com (clé + sources selon la documentation), puis
sudo apt install moosefs-master moosefs-gui moosefs-cli   # sur le serveur maître
sudo apt install moosefs-chunkserver                   # sur chaque serveur de chunks
sudo apt install moosefs-metalogger                    # sur au moins une autre machine
sudo apt install moosefs-client                        # sur les clients
# RHEL/Rocky/Alma : dépôt .repo MooseFS puis dnf install moosefs-*
```

> [!NOTE]
> Les dépôts Ubuntu et Debian fournissent une version 3.0, bien plus ancienne que la version 4 du dépôt officiel : les noms de paquets et de commandes ci-dessous sont ceux de la **version 4**. `moosefs-gui` y remplace `moosefs-cgiserv`.

Prévoyez au moins **deux serveurs de chunks**, et de préférence trois ou plus : avec deux seulement, la perte de l'un empêche de recréer la deuxième copie. Résolvez le nom `mfsmaster` (DNS ou `/etc/hosts`) sur tous les nœuds — les chunkservers et clients s'y connectent par ce nom.

## Maître

```bash
sudo cp /etc/mfs/mfsmaster.cfg.sample /etc/mfs/mfsmaster.cfg      # selon le paquet
sudo cp /etc/mfs/mfsexports.cfg.sample /etc/mfs/mfsexports.cfg
```

```text /etc/mfs/mfsexports.cfg
# client(s)            point de montage    options
10.0.20.0/24           /                   rw,alldirs,maproot=0
10.0.20.10             /                   rw,alldirs,admin,maproot=0:0
*                      .                   rw
```

L'option `admin` est nécessaire pour gérer les quotas et les classes de stockage : ne la donnez qu'au poste d'administration. La ligne `.` autorise le montage du système de fichiers « meta », qui donne accès à la corbeille.

```bash
# Premier démarrage : partir du fichier de métadonnées vide
cd /var/lib/mfs && sudo cp metadata.mfs.empty metadata.mfs && sudo chown mfs:mfs metadata.mfs
sudo systemctl enable --now moosefs-master moosefs-gui       # interface web : http://mfsmaster:9425
```

## Serveurs de chunks

```text /etc/mfs/mfshdd.cfg
# Un disque/point de montage dédié par ligne (idéalement un système de fichiers par disque)
/mnt/chunk1
/mnt/chunk2
```

```bash
sudo mkfs.xfs /dev/sdb1                       # XFS est recommandé
sudo chown mfs:mfs /mnt/chunk1 /mnt/chunk2 && sudo chmod 770 /mnt/chunk1 /mnt/chunk2
sudo systemctl enable --now moosefs-chunkserver
```

## Clients et classes de stockage

```bash
sudo mfsmount /mnt/mfs -H mfsmaster                 # monter (FUSE)
echo 'mfsmaster: /mnt/mfs moosefs defaults,mfsdelayedinit 0 0' | sudo tee -a /etc/fstab

# Classe de stockage par fichier ou dossier
mfslistsclass -l                            # classes disponibles
mfssetsclass -r 3CP /mnt/mfs/important      # 3 copies, récursif
mfsgetsclass    /mnt/mfs/important
mfsfileinfo  /mnt/mfs/important/base.dump   # où sont les chunks
mfsdirinfo   /mnt/mfs/projets               # taille réelle, nb de fichiers/chunks

# Corbeille et instantanés
mfsgettrashretention /mnt/mfs/projets
mfssettrashretention -r 7d /mnt/mfs/projets            # garder 7 jours dans la corbeille
mfsmakesnapshot /mnt/mfs/projets /mnt/mfs/projets-instantane
mfsrmsnapshot /mnt/mfs/projets-instantane              # n'efface que des objets issus d'un instantané

# Quotas : limite dure sur la taille des données, puis lecture et suppression
mfssetquota -L 500GiB /mnt/mfs/projets
mfsgetquota -h /mnt/mfs/projets
mfsdelquota -L /mnt/mfs/projets
```

| Classe prédéfinie | Comportement |
| --- | --- |
| `2CP` | 2 copies ; classe par défaut de la racine |
| `3CP` | 3 copies |
| `EC4+1`, `EC8+1` | 2 copies, puis codage d'effacement un jour après le dernier changement (fichiers de 512 Kio et plus) |
| `EC4+2`, `EC8+2` | 3 copies, puis codage d'effacement ; édition Pro |

Un nouveau fichier hérite de la classe de son dossier. Changer la classe d'un dossier ne touche pas son contenu, sauf avec `-r`. Le codage d'effacement `EC4+1` demande bien moins de disque que deux copies.

> [!NOTE]
> `mfssetgoal`, `mfsgetgoal`, `mfssettrashtime` et `mfsgettrashtime`, que l'on trouve dans d'anciens guides, sont **dépréciés** : utilisez les classes de stockage et `mfssettrashretention`.

## Exploitation

- **Interface web** `mfsgui` (port **9425**) : état des serveurs de chunks, disques, chunks trop ou pas assez répliqués, opérations en cours. Elle n'a pas à être ouverte à tout le réseau.
- **Ajout de capacité** : installer un chunkserver de plus → MooseFS rééquilibre automatiquement.
- **Retirer un disque** : préfixer sa ligne d'un `*` dans `mfshdd.cfg` (`*/mnt/chunk2`), puis `sudo mfschunkserver reload`. Attendre que ses chunks soient recopiés ailleurs avant de le débrancher.
- **Perte d'un serveur de chunks** : les copies manquantes sont recréées à partir des autres si la classe prévoit au moins 2 copies.
- **Sauvegarde du maître** : copier régulièrement `/var/lib/mfs` (métadonnées et journaux de modifications) et garder au moins un metalogger.
- **Supervision** : `mfscli -SIN` (état général), `-SCS` (serveurs de chunks), `-SHD` (disques) ; ajouter `-j` pour une sortie JSON.

### Reprendre après la perte du maître

1. Installer `moosefs-master` sur une autre machine avec les mêmes fichiers `/etc/mfs`.
2. Copier dans `/var/lib/mfs` les métadonnées et les journaux de la dernière sauvegarde ou d'un metalogger.
3. Lancer `sudo mfsmaster -a` : le maître rejoue les journaux et reconstruit ses métadonnées. L'ancien outil `mfsmetarestore` n'existe plus.
4. Faire pointer le nom `mfsmaster` vers la nouvelle machine.

### Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| Le maître refuse de démarrer à l'installation | Pas de `metadata.mfs` | Copier `metadata.mfs.empty` comme ci-dessus |
| Le maître refuse de démarrer après une coupure | Métadonnées non enregistrées à l'arrêt | `sudo mfsmaster -a` |
| Un disque n'apparaît pas | Droits du point de montage | `chown mfs:mfs` puis `mfschunkserver reload` |
| Quota ou classe de stockage refusés | Client exporté sans `admin` | Ajouter `admin` dans `mfsexports.cfg` puis `sudo mfsmaster reload` |
| Le client ne se monte pas au démarrage | Réseau pas encore prêt | Garder `mfsdelayedinit` dans `/etc/fstab` |

Comparé à [[01-juicefs|JuiceFS]] (données sur objet) ou [[24-ceph/01-presentation-installation|Ceph]] (sans maître unique), MooseFS est **simple et efficace** sur disques locaux, au prix d'un maître unique en édition Community.

Commandes : [[90-aide-memoire|aide-mémoire]].
