---
title: Plakar — aide-mémoire des commandes
description: Commandes Plakar 1.1 avec exemples — create, backup, ls, cat, diff, restore, mount, check, prune, policy, maintenance, sync, ptar, store, pkg, ui, server, variables d'environnement et sélection d'instantanés.
tags: [aide-mémoire, plakar, sauvegarde, kloset]
icon: terminal
---

Explications : [[01-presentation-installation|Plakar]].

```bash
plakar at /mnt/nas/plakar create ; plakar store add nas /mnt/nas/plakar ; plakar store show
plakar at @nas info                                              # paramètres et taille du dépôt
plakar at @nas backup -tag quotidien -ignore '*.tmp' /srv/donnees
plakar at @nas backup -dry-run -ignore-file /etc/plakar.ignore /srv/donnees
plakar at @nas backup -o dont_traverse_fs=true /                 # sans traverser les points de montage
plakar at @nas ls ; plakar at @nas ls -latest ; plakar at @nas ls -tag quotidien
plakar at @nas cat 851aa19d:/etc/fstab
plakar at @nas restore -to /srv/restauration 851aa19d:/etc/nginx
plakar at @nas mount -to /mnt/plakar
plakar at @nas check ; plakar at @nas check -fast                # -fast : structure seulement
plakar at @nas prune -days 30 ; plakar at @nas prune -days 30 -apply
plakar policy add production ; plakar policy set production days=14 weeks=8 months=12 ; plakar policy show
plakar at @nas maintenance
plakar at @nas sync to @hors-site ; plakar at @nas sync -since 7d with @hors-site
plakar ptar -o /mnt/usb/projet.ptar /srv/projets/2026
plakar login ; plakar pkg add s3 ; plakar pkg show
plakar at @nas ui -addr 127.0.0.1:9090 -no-spawn
```

## Variables d'environnement

| Variable | Rôle |
| --- | --- |
| `PLAKAR_PASSPHRASE` | Phrase secrète du dépôt |
| `PLAKAR_REPOSITORY` | Dépôt par défaut |
| `PLAKAR_TAGS` | Étiquettes ajoutées aux instantanés |
| `PLAKAR_INSECURE_PLAINTEXT` | Autorise un dépôt non chiffré |
