---
title: Stockage objet — aide-mémoire des commandes
description: Commandes SeaweedFS (weed server, master, volume, filer, s3, mount, weed shell : volume.list, volume.balance, volume.fix.replication, fs.ls), Garage (status, node connect, layout assign/show/apply, bucket, key, stats, repair) et Swift (swift-ring-builder, swift-init, swift-recon, swift stat/list/upload/download/delete, swift-dispersion-report) et RustFS (rustfs, client rc : alias, bucket, object, admin) avec exemples ; client S3 générique.
tags: [aide-mémoire, seaweedfs, garage, swift, rustfs, s3]
icon: terminal
---

Explications : [[01-seaweedfs|SeaweedFS]] · [[02-garage|Garage]] · [[03-openstack-swift-openio|Swift et OpenIO]] · [[04-rustfs|RustFS]].

```bash
weed version ; weed master -mdir=/srv/m -peers=s1:9333,s2:9333,s3:9333 ; weed volume -dir=/srv/v -mserver=s1:9333 -dataCenter=paris -rack=r1
echo "volume.list" | weed shell -master=s1:9333 ; echo "lock; volume.balance -force; unlock" | weed shell ; echo "lock; volume.fix.replication; unlock" | weed shell
garage status ; garage layout show ; garage bucket list ; garage bucket info sauvegardes ; garage key list ; garage stats ; garage repair --yes tables
swift-ring-builder object.builder ; swift-init all status ; swift-recon --all ; swift-dispersion-report
swift stat ; swift list ; swift upload conteneur fichier ; swift download conteneur fichier ; swift delete conteneur fichier
aws --endpoint-url https://s3.corp.exemple.fr s3 ls ; rclone lsd garage: ; s3cmd --host=s3.corp.exemple.fr ls
```

## RustFS

```bash
rustfs --version ; rustfs server /data/rustfs0 ; rustfs info --all ; rustfs tls inspect --path /opt/tls ; rustfs diagnose /var/log/rustfs
sudo systemctl status rustfs ; curl -fsS http://localhost:9000/health/ready
rc alias set s3 https://s3.corp.exemple.fr:9000 CLEADMIN01 'SECRET_LONG' ; rc alias list
rc admin info cluster s3 ; rc admin heal status s3
rc bucket create s3/sauvegardes ; rc bucket version enable s3/sauvegardes ; rc bucket list s3/
rc object copy f.txt s3/sauvegardes/f.txt ; rc object list s3/sauvegardes ; rc object show s3/sauvegardes/f.txt
rc mirror --dry-run /srv/export s3/sauvegardes/
rc admin user add s3 appli 'SECRET_APPLI' ; rc admin user list s3 ; rc admin policy attach s3 readwrite --user appli
```
