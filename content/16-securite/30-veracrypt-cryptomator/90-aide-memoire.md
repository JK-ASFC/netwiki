---
title: VeraCrypt et Cryptomator — aide-mémoire des commandes
description: Commandes VeraCrypt sous Linux et macOS (create, mount, list, unmount, change, create-keyfile, backup-headers, restore-headers, volume-properties, test), sous Windows (/v /l /q /u) et cryptomator-cli (create, unlock, list-mounters) avec exemples.
tags: [aide-mémoire, veracrypt, cryptomator, chiffrement]
icon: terminal
---

Explications : [[01-veracrypt|VeraCrypt]] · [[02-cryptomator|Cryptomator]].

```bash
# VeraCrypt
veracrypt --text --create                                                       # assistant en mode texte
veracrypt --text --create c.hc --size=2G --volume-type=normal --encryption=AES --hash=argon2id --filesystem=ext4 --pim=0 -k "" --random-source=/dev/urandom
veracrypt --text --pim=0 -k "" --protect-hidden=no c.hc /mnt/coffre             # monter
veracrypt --text -m ro --pim=0 -k "" --protect-hidden=no c.hc /mnt/coffre       # en lecture seule
veracrypt --text -m headerbak c.hc /mnt/coffre                                  # avec l'en-tête de secours
veracrypt --text --list ; veracrypt --text -v --list                            # volumes montés, détaillés
veracrypt --text --volume-properties c.hc
veracrypt --text --unmount c.hc ; veracrypt --text --unmount                    # un volume, tous
veracrypt --text --change c.hc                                                  # mot de passe, PIM, fichiers clés
veracrypt --text --create-keyfile cle.key
veracrypt --text --backup-headers c.hc ; veracrypt --text --restore-headers c.hc
veracrypt --text --test ; veracrypt --text --version

# Cryptomator
cryptomator-cli list-mounters
cryptomator-cli create --password:file=mdp.txt /srv/coffre
cryptomator-cli unlock --password:file=mdp.txt --mounter=org.cryptomator.frontend.fuse.mount.LinuxFuseMountProvider --mountPoint=/mnt/coffre /srv/coffre
fusermount -u /mnt/coffre                                                       # après un arrêt brutal
```

```batch
rem VeraCrypt sous Windows
veracrypt /q /v D:\coffre.hc /l X
veracrypt /q /u X
veracrypt /q /u
```
