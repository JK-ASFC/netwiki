---
title: Apptainer
description: Utiliser Apptainer (ex-Singularity) sans droits root — installer, télécharger ou construire une image SIF, monter des dossiers, instances, GPU, signatures et dépannage.
tags: [apptainer, singularity, hpc, conteneurs, sif]
icon: flask-conical
verifie: 2026-12-26
version_testee: Apptainer 1.6.1 (Ubuntu 24.04)
source: https://github.com/apptainer/apptainer-userdocs
---

**Apptainer**, l'ancien **Singularity**, est le conteneur des centres de calcul. Il n'a **pas de démon**, se lance avec les droits de l'utilisateur, et une image est **un seul fichier** `.sif` que l'on copie comme n'importe quel autre. Il lit aussi les images Docker.

| | Docker | Apptainer |
| --- | --- | --- |
| Service permanent | Oui | Non |
| Utilisateur dans le conteneur | root par défaut | Le même que dehors |
| Dossier personnel | Isolé | **Visible** par défaut |
| Image | Couches | Un fichier `.sif` en lecture seule |
| Usage | Services | Calcul, traitement par lots |

## Installer

### Debian et Ubuntu

```bash
curl -LO https://github.com/apptainer/apptainer/releases/download/v1.6.1/apptainer_1.6.1_amd64.deb
sudo apt install ./apptainer_1.6.1_amd64.deb
apptainer --version
```

Pour Debian 13 et suivantes, prendre le paquet dont le nom contient `trixie+`. Ubuntu dispose aussi du dépôt `ppa:apptainer/ppa`.

### Red Hat et dérivés

```bash
sudo dnf install -y epel-release
sudo dnf install -y apptainer
```

## Utiliser une image Docker

```bash
apptainer pull python.sif docker://python:3.13-alpine
apptainer exec python.sif python3 --version
apptainer shell python.sif
```

`run` lance la commande prévue par l'image, `exec` celle que l'on donne, `shell` ouvre une invite.

## Construire son image

Fichier `calcul.def` :

```text
Bootstrap: docker
From: python:3.13-alpine

%files
    calcul.py /opt/calcul.py

%post
    mkdir -p /opt/donnees

%environment
    export LC_ALL=C.UTF-8

%runscript
    exec python3 /opt/calcul.py "$@"

%startscript
    exec python3 -m http.server 8000 --directory /opt

%labels
    Auteur jean
    Version 1.0

%help
    Lance le calcul : apptainer run calcul.sif 6 7
```

```bash
apptainer build calcul.sif calcul.def
apptainer run calcul.sif 6 7
apptainer inspect calcul.sif
apptainer run-help calcul.sif
```

`%post` s'exécute à la construction, `%runscript` au lancement et `%startscript` en arrière-plan. Aucun droit root n'est nécessaire.

## Monter des dossiers

Par défaut, le conteneur voit le dossier personnel, le dossier courant et `/tmp`. Ajouter un autre dossier, ici en lecture seule :

```bash
apptainer exec --bind /donnees/projet:/donnees:ro calcul.sif ls /donnees
```

> [!WARNING] Une isolation faible par défaut
> Un programme douteux peut lire et effacer les fichiers personnels. Ajouter `--containall` pour lui donner un dossier personnel vide.

## Écrire dans l'image

L'image est en lecture seule. Trois solutions, selon le besoin :

```bash
apptainer exec --writable-tmpfs calcul.sif sh -c 'echo essai > /opt/note'    # perdu à la fin
mkdir couche
apptainer exec --overlay couche calcul.sif sh -c 'echo garde > /opt/note'    # gardé dans « couche »
apptainer build --sandbox bac calcul.sif                                     # image en dossier modifiable
apptainer exec --writable bac sh -c 'echo essai > /opt/note'
```

Garder le fichier `.def` comme référence : une image modifiée à la main ne se reconstruit pas.

## Lancer un service

```bash
apptainer instance start calcul.sif serveur
apptainer instance list
apptainer exec instance://serveur ps
apptainer instance stop serveur
```

Le conteneur partage le réseau de la machine : un port ouvert dedans l'est aussi dehors.

## Utiliser un GPU

L'option `--nv` donne accès à la carte NVIDIA et aux pilotes de la machine :

```bash
apptainer exec --nv modele.sif nvidia-smi
```

## Signer une image

```bash
apptainer key newpair
apptainer sign calcul.sif
apptainer verify calcul.sif
```

`verify` échoue si l'image n'est pas signée ou a été modifiée.

## Nettoyer

```bash
apptainer cache list
apptainer cache clean
```

Le cache est dans `~/.apptainer/cache`. Sur un cluster au dossier personnel limité, le déplacer avec `APPTAINER_CACHEDIR`.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| « Read-only file system » | Image en lecture seule | `--writable-tmpfs`, `--overlay` ou un dossier monté |
| « fuse: failed to open /dev/fuse: Permission denied » | FUSE interdit à l'utilisateur | Demander l'accès, ou `--unsquash` qui extrait l'image à chaque lancement |
| « signature not found » | Image non signée | Normal si l'on n'utilise pas les signatures |
| Fichier absent dans le conteneur | Dossier non monté | Ajouter `--bind` |
| Modules Python inattendus | Dossier personnel visible, donc ceux de l'utilisateur aussi | `--containall` |

## Voir aussi

- [[13-conteneurs/02-podman/01-presentation-installation|Podman]], sans démon lui aussi mais proche de Docker.
