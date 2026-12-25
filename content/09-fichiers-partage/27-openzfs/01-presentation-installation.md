---
title: Présentation, installation et exploitation
description: OpenZFS — système de fichiers et gestionnaire de volumes avec intégrité de bout en bout (CDDL) : concepts (pool, vdev mirror/raidz1-3/dRAID, special, log SLOG, cache L2ARC, datasets, zvols), installation (Ubuntu, Debian contrib et DKMS, RHEL via le dépôt OpenZFS, FreeBSD natif, portages macOS et Windows), création de pool, propriétés (compression lz4/zstd, recordsize, atime, quotas, réservations), instantanés et clones, réplication zfs send/receive (Sanoid/Syncoid), scrub, remplacement de disque, agrandissement d'un raidz, ARC et mémoire, chiffrement natif, mise à jour et dépannage.
tags: [openzfs, zfs, raidz, instantanés, intégrité, zpool, réplication]
icon: info
verifie: 2026-12-25
version_testee: OpenZFS 2.4
source: https://openzfs.github.io/openzfs-docs/
---

**ZFS** combine gestionnaire de volumes et système de fichiers : sommes de contrôle sur **toutes** les données (détection et correction de la corruption silencieuse), instantanés instantanés, compression, réplication. Il équipe [[21-truenas-scale/01-presentation-installation|TrueNAS]], [[11-proxmox-ve/01-presentation-installation|Proxmox VE]] et FreeBSD.

| Élément | Rôle |
| --- | --- |
| **Pool** (`zpool`) | Ensemble de vdevs ; la perte d'un vdev entier fait perdre le pool |
| **vdev** | `mirror`, `raidz1/2/3` (1 à 3 disques de parité), `draid` (grands pools) |
| `special` | vdev SSD pour métadonnées et petits blocs (à mettre en miroir !) |
| `log` (SLOG) | Accélère les écritures synchrones (NFS, bases) |
| `cache` (L2ARC) | Cache de lecture secondaire sur SSD |
| **Dataset** | Système de fichiers avec ses propriétés ; **zvol** : volume bloc |

## Installation

```bash
sudo apt install zfsutils-linux                              # Ubuntu (module fourni par le noyau)
sudo apt install linux-headers-amd64 zfs-dkms zfsutils-linux # Debian (section contrib)
# RHEL, Rocky, Alma 8 à 10 : dépôt OpenZFS, module recompilé à chaque noyau (DKMS)
sudo dnf install https://zfsonlinux.org/epel/zfs-release-3-0$(rpm --eval "%{dist}").noarch.rpm
sudo dnf install epel-release && sudo dnf install kernel-devel && sudo dnf install zfs
sudo modprobe zfs
zfs version
```

Sur RHEL et dérivés avec le noyau d'origine, le module précompilé (*kABI-tracking kmod*) évite la recompilation. Choisissez-le **avant** d'installer `zfs` :

```bash
sudo dnf config-manager --disable zfs && sudo dnf config-manager --enable zfs-kmod
sudo dnf install zfs
```

FreeBSD : intégré. macOS et Windows : portages séparés du projet principal, à réserver aux essais. Les versions livrées par les distributions sont souvent plus anciennes que la dernière version publiée ; sur Debian, les *backports* fournissent une version plus récente.

## Pool et datasets

```bash
ls -l /dev/disk/by-id/                       # toujours utiliser les identifiants stables
sudo zpool create -o ashift=12 tank raidz2 /dev/disk/by-id/ata-DISQUE{1..6}
sudo zpool add tank special mirror /dev/disk/by-id/nvme-A /dev/disk/by-id/nvme-B
sudo zfs set compression=lz4 atime=off xattr=sa tank
sudo zfs set special_small_blocks=32K tank     # placer aussi les blocs de 32 Kio et moins sur le vdev special
sudo zfs create -o recordsize=1M tank/sauvegardes
sudo zfs create -o recordsize=16K -o logbias=throughput tank/bases
sudo zfs create -o encryption=aes-256-gcm -o keyformat=passphrase tank/confidentiel
sudo zfs set quota=2T tank/sauvegardes ; sudo zfs set sharenfs="rw=@10.0.20.0/24" tank/sauvegardes
sudo zpool set autotrim=on tank              # pool de SSD
zpool status ; zpool list ; zfs list -o name,used,avail,compressratio
```

> [!WARNING]
> Le vdev `special` fait partie du pool : le perdre, c'est perdre toutes les données. Un vdev `special` ajouté à un pool qui contient des raidz ne se retire plus. Les vdevs `log` et `cache` peuvent, eux, être retirés avec `zpool remove`.

### Propriétés de dataset utiles

| Propriété | Rôle |
| --- | --- |
| `compression` | `lz4` (défaut conseillé), `zstd`, `zstd-N`, `off` |
| `recordsize` | Taille de bloc logique : `1M` (gros fichiers), `16K`/`8K` (bases) |
| `atime` / `relatime` | Horodatage d'accès (`off` pour la performance) |
| `xattr=sa` | Attributs étendus en ligne (ACL POSIX efficaces) |
| `sync` | `standard`, `always`, `disabled` (jamais sur des données importantes) |
| `logbias` | `latency` (défaut) ou `throughput` |
| `primarycache` / `secondarycache` | Contenu mis en ARC / L2ARC (`all`, `metadata`, `none`) |
| `quota` / `refquota` | Limite d'espace (avec / sans les instantanés et enfants) |
| `reservation` / `refreservation` | Espace garanti |
| `dedup` | Déduplication (très coûteuse en RAM : à éviter, préférer la compression) |
| `copies` | 1–3 copies des blocs (redondance intra-pool) |
| `sharenfs` / `sharesmb` | Export NFS / partage SMB intégré |
| `snapdir` | `visible`/`hidden` : accès aux instantanés via `.zfs/snapshot` |
| `encryption` / `keyformat` / `keylocation` | Chiffrement natif |

`zfs get all tank/bases` liste toutes les propriétés et leur origine (locale, héritée, par défaut).

## Instantanés, réplication et entretien

```bash
sudo zfs snapshot -r tank@$(date +%F)
zfs list -t snapshot ; sudo zfs rollback tank/bases@2026-11-02 ; sudo zfs clone tank/bases@2026-11-01 tank/bases-test
sudo zfs send -R tank/bases@2026-11-02 | ssh nas2 sudo zfs receive -F sauv/bases                     # complet
sudo zfs send -R -i @2026-11-01 tank/bases@2026-11-02 | ssh nas2 sudo zfs receive -F sauv/bases      # incrémental
sudo zpool scrub tank                        # vérification complète (mensuelle)
```

- `zfs rollback` ne revient qu'au **dernier** instantané. Pour remonter plus loin, `-r` détruit d'abord les instantanés plus récents : préférez un clone, ou copiez les fichiers depuis `.zfs/snapshot/`.
- `zfs receive -F` ramène la destination au dernier instantané commun et, avec un flux `-R`, y détruit les instantanés et datasets qui n'existent plus à la source. Vérifiez le nom de la cible.
- `-i` envoie la seule différence entre deux instantanés, `-I` envoie aussi tous les instantanés intermédiaires.
- Sur Debian et Ubuntu, le paquet `zfsutils-linux` lance déjà un TRIM le premier dimanche du mois et un *scrub* le deuxième.

Reprendre un envoi interrompu :

```bash
zfs send -R tank/bases@2026-11-02 | ssh nas2 sudo zfs receive -s sauv/bases      # -s : garder ce qui est déjà reçu
ssh nas2 zfs get -H -o value receive_resume_token sauv/bases                     # lire le jeton
zfs send -t "$JETON" | ssh nas2 sudo zfs receive -s sauv/bases                   # reprendre
```

## Remplacer un disque, agrandir un pool

```bash
zpool status -x                                                       # n'affiche que les pools en difficulté
sudo zpool offline tank /dev/disk/by-id/ata-DISQUE3                   # avant de retirer le disque
sudo zpool replace tank /dev/disk/by-id/ata-DISQUE3 /dev/disk/by-id/ata-NOUVEAU
zpool status -v tank                                                  # suivre la reconstruction (resilver)
sudo zpool clear tank                                                 # remettre à zéro les compteurs d'erreurs

sudo zpool attach tank raidz2-0 /dev/disk/by-id/ata-DISQUE7           # ajouter un disque à un raidz (OpenZFS 2.3 et plus)
```

L'agrandissement d'un raidz se fait en ligne et garde le même niveau de parité. Les anciens blocs conservent leur ancien rapport données/parité ; `zfs rewrite`, présent dans OpenZFS 2.4, les réécrit au nouveau rapport. Un `zpool attach` sur un disque seul le transforme en miroir.

> [!WARNING]
> Ne confondez pas `zpool attach` et `zpool add`. `zpool add tank ata-NOUVEAU` ajoute un vdev **sans redondance** : sa perte détruit le pool, et il est souvent impossible de le retirer ensuite. Essayez toujours avec `zpool add -n`, qui simule.

Automatisation : **Sanoid** (politique d'instantanés) et **Syncoid** (réplication incrémentale), paquet `sanoid`. Mémoire : l'**ARC** utilise la RAM libre ; sans réglage, sa taille maximale est la plus grande des deux valeurs « mémoire totale moins 1 Gio » et « 5/8 de la mémoire ». Pour la limiter, par exemple à 8 Gio :

```bash
echo "options zfs zfs_arc_max=8589934592" | sudo tee /etc/modprobe.d/zfs.conf      # au prochain chargement du module
echo 8589934592 | sudo tee /sys/module/zfs/parameters/zfs_arc_max                  # tout de suite
arcstat 5                                                                          # « zarcstat » dans OpenZFS 2.4
```

## Chiffrement natif

```bash
sudo zfs load-key tank/confidentiel && sudo zfs mount tank/confidentiel    # après un redémarrage
sudo zfs change-key tank/confidentiel                                      # changer la phrase de passe
sudo zfs unmount tank/confidentiel && sudo zfs unload-key tank/confidentiel
```

Un envoi brut (`zfs send -w`) transmet les blocs chiffrés tels quels : le serveur de sauvegarde n'a pas besoin de la clé.

## Mise à jour

Après une mise à jour d'OpenZFS, `zpool status` signale que de nouvelles fonctions sont disponibles. `zpool upgrade tank` les active, mais **sans retour possible** : une version plus ancienne pourrait ne plus importer le pool. Attendez d'être sûr de ne pas revenir en arrière, et vérifiez que le chargeur de démarrage sait lire un pool système.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| `zpool` signale que les modules ne sont pas chargés | Module non compilé pour le noyau en cours | Installer les en-têtes du noyau, puis `sudo modprobe zfs` |
| Pool absent après un redémarrage | Pool non importé | `sudo zpool import` pour le voir, puis `sudo zpool import -d /dev/disk/by-id tank` |
| « pool was previously in use from another system » | Pool non exporté sur l'ancienne machine | S'assurer qu'elle est éteinte, puis `sudo zpool import -f tank` |
| État `DEGRADED` | Disque en panne ou débranché | Remplacer le disque comme ci-dessus |
| Erreurs de somme de contrôle sur plusieurs disques | Câble, contrôleur, alimentation ou mémoire | Corriger le matériel, `zpool clear`, puis `zpool scrub` |
| L'espace ne revient pas après une suppression | Blocs retenus par des instantanés | `zfs list -o space tank/bases`, puis supprimer les instantanés devenus inutiles |
| `dataset is busy` | Dataset ou instantané utilisé, ou retenu | `zfs holds` sur l'instantané, arrêter les processus qui l'utilisent |

> [!WARNING]
> Pas de RAID matériel sous ZFS (HBA en mode IT), pas de disques SMR, et une mémoire ECC est fortement recommandée. Un instantané n'est pas une sauvegarde : répliquez vers une autre machine.

Commandes : [[90-aide-memoire|aide-mémoire]].
