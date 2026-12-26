---
title: Apptainer — aide-mémoire des commandes
description: Commandes Apptainer avec exemples (pull, build, run, exec, shell, bind, overlay, instance, sign, verify, cache).
tags: [aide-mémoire, apptainer, singularity, hpc]
icon: terminal
---

Explications : [[01-apptainer|Apptainer]].

```bash
apptainer pull python.sif docker://python:3.13-alpine
apptainer build calcul.sif calcul.def
apptainer run calcul.sif 6 7
apptainer exec --bind /donnees/projet:/donnees:ro calcul.sif ls /donnees
apptainer shell --containall calcul.sif                  # dossier personnel vide
apptainer exec --nv modele.sif nvidia-smi                # GPU NVIDIA
apptainer exec --overlay couche calcul.sif sh            # garder les modifications
apptainer build --sandbox bac calcul.sif                 # image en dossier modifiable
apptainer inspect calcul.sif
apptainer instance start calcul.sif serveur
apptainer instance list
apptainer instance stop serveur
apptainer sign calcul.sif
apptainer verify calcul.sif
apptainer cache clean
```
