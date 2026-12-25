---
title: JuiceFS et MooseFS — aide-mémoire des commandes
description: Commandes JuiceFS (format, mount, gateway, webdav, sync, bench, info, stats, warmup, gc, fsck, config, dump/load des métadonnées) et MooseFS (mfsmount, mfssetsclass, mfsgetsclass, mfslistsclass, mfsfileinfo, mfsdirinfo, mfssettrashretention, mfssetquota, mfsmakesnapshot, mfscli, services) avec exemples.
tags: [aide-mémoire, juicefs, moosefs, système de fichiers, stockage]
icon: terminal
---

Explications : [[01-juicefs|JuiceFS]] · [[02-moosefs|MooseFS]].

## JuiceFS

```bash
juicefs format --storage s3 --bucket https://b.s3.exemple.fr --access-key AK --secret-key SK "redis://:mdp@10.0.20.40:6379/1" monvolume
juicefs mount "redis://:mdp@10.0.20.40:6379/1" /mnt/jfs --cache-dir /var/jfsCache --cache-size 102400 --update-fstab -d
juicefs bench /mnt/jfs ; juicefs stats /mnt/jfs ; juicefs info /mnt/jfs/fichier
juicefs warmup /mnt/jfs/projet ; monfs="redis://:mdp@10.0.20.40:6379/1" juicefs sync s3://src/ jfs://monfs/dst/
juicefs gc --delete "redis://:mdp@10.0.20.40:6379/1" ; juicefs fsck "redis://:mdp@10.0.20.40:6379/1"
juicefs config "redis://:mdp@10.0.20.40:6379/1" --trash-days 7
juicefs dump "redis://:mdp@10.0.20.40:6379/1" meta-$(date +%F).json.gz        # sauvegarde des métadonnées
juicefs load "redis://:mdp@10.0.20.41:6379/1" meta-2026-12-24.json.gz                # restauration, base vide
juicefs status "redis://:mdp@10.0.20.40:6379/1" ; juicefs quota list "redis://:mdp@10.0.20.40:6379/1"
MINIO_ROOT_USER=passerelle MINIO_ROOT_PASSWORD=MotDePasseLong juicefs gateway "redis://:mdp@10.0.20.40:6379/1" 0.0.0.0:9005                  # passerelle S3
juicefs umount /mnt/jfs
```

## MooseFS

```bash
sudo systemctl enable --now moosefs-master moosefs-gui       # maître + interface web :9425
sudo systemctl enable --now moosefs-chunkserver                   # serveur de chunks
sudo mfsmount /mnt/mfs -H mfsmaster                               # client (FUSE)
mfslistsclass -l ; mfssetsclass -r 3CP /mnt/mfs/important ; mfsgetsclass /mnt/mfs/important
mfsfileinfo /mnt/mfs/base.dump ; mfsdirinfo /mnt/mfs/projets
mfssettrashretention -r 7d /mnt/mfs/projets ; mfsgettrashretention /mnt/mfs/projets
mfssetquota -L 500GiB /mnt/mfs/projets ; mfsgetquota -h /mnt/mfs/projets
mfsmakesnapshot /mnt/mfs/projets /mnt/mfs/projets-snap ; mfsrmsnapshot /mnt/mfs/projets-snap
sudo mfsmaster reload ; sudo mfschunkserver reload ; sudo mfsmaster -a     # -a : rejouer les journaux
mfscli -SIN        # état infrastructure ; -SIM maître, -SCS chunkservers, -SHD disques
```
