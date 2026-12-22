---
title: Buildah et Skopeo
description: Buildah et Skopeo (projet containers, Red Hat, Apache 2.0) — construire des images OCI sans démon ni root (buildah build à partir d'un Dockerfile/Containerfile, construction pas à pas from/run/copy/commit, rootless, CI dans des conteneurs non privilégiés) et manipuler des images entre registres sans les télécharger localement (skopeo inspect, copy, sync pour miroirs hors ligne, delete, list-tags, login, signature) ; installation Linux (paquets), macOS et Windows via Podman machine, et intégration avec Podman.
tags: [buildah, skopeo, podman, oci, images, registre, rootless]
icon: info
---

Ces outils complètent [[02-podman/01-presentation-installation|Podman]] : **Buildah** construit des images, **Skopeo** les inspecte et les copie entre registres. Aucun démon, fonctionnement **rootless** : parfaits pour la CI et les machines sans Docker.

## Installation

```bash
sudo apt install buildah skopeo          # Debian/Ubuntu
sudo dnf install buildah skopeo          # RHEL/Fedora (souvent préinstallés)
brew install skopeo                      # macOS (Buildah via « podman build » dans la VM Podman)
```

Windows et macOS : `podman build` (qui utilise Buildah) dans la machine virtuelle Podman.

## Buildah

```bash
buildah build -t registry.corp.exemple.fr/infra/inventaire:1.8.2 -f Containerfile .     # depuis un Dockerfile
buildah push registry.corp.exemple.fr/infra/inventaire:1.8.2
# Construction pas à pas, sans Dockerfile
c=$(buildah from registry.access.redhat.com/ubi9/ubi-minimal)
buildah run $c -- microdnf install -y python3 && buildah copy $c ./app /app
buildah config --cmd '["python3","/app/main.py"]' --user 1001 --label equipe=infra $c
buildah commit $c registry.corp.exemple.fr/infra/outil:1.0 && buildah rm $c
```

Dans une CI conteneurisée (GitLab, Jenkins, Tekton) : image `quay.io/buildah/stable` avec `--storage-driver=vfs` et `--isolation=chroot` si le conteneur n'est pas privilégié.

## Skopeo

```bash
skopeo inspect docker://docker.io/library/nginx:1.27 | jq '.Digest, .Created'
skopeo list-tags docker://registry.corp.exemple.fr/infra/inventaire
skopeo copy docker://docker.io/library/nginx:1.27 docker://registry.corp.exemple.fr/miroir/nginx:1.27      # registre à registre
skopeo copy docker://quay.io/prometheus/prometheus:v3.2.1 oci-archive:/media/usb/prometheus.tar           # pour un réseau isolé
skopeo sync --src yaml --dest docker images-a-synchroniser.yaml registry.corp.exemple.fr/miroir           # miroir de liste d'images
skopeo delete docker://registry.corp.exemple.fr/infra/inventaire:ancien
```

### Secrets, cache et architectures multiples

```bash
# Secret disponible pendant un RUN, jamais enregistré dans l'image
buildah build --secret id=pypi,src=$HOME/.pypirc -t inventaire .
#   dans le Containerfile : RUN --mount=type=secret,id=pypi,target=/root/.pypirc ./publier.sh

# Cache des couches, local puis partagé entre machines de CI
buildah build --layers --cache-from registry.corp.exemple.fr/cache/inventaire --cache-to registry.corp.exemple.fr/cache/inventaire -t inventaire .

# Image pour amd64 et arm64, réunie dans un index
buildah build --jobs 2 --platform linux/amd64,linux/arm64 --manifest inventaire:1.8.2 .
buildah manifest inspect inventaire:1.8.2
buildah manifest push --all inventaire:1.8.2 docker://registry.corp.exemple.fr/infra/inventaire:1.8.2
```

`--layers` est désactivé par défaut dans Buildah, contrairement à Docker : sans lui, chaque construction repart de zéro. `--timestamp 0` fixe la date de création, utile pour des images reproductibles, et `--squash` fusionne toutes les couches.

### Construire depuis une image vide

`buildah mount` donne accès au système de fichiers du conteneur : on y installe des paquets **depuis l'hôte**, sans gestionnaire de paquets dans l'image finale. Sans root, la commande doit être lancée dans `buildah unshare`.

```bash
buildah unshare sh -c '
  c=$(buildah from scratch); m=$(buildah mount $c)
  cp ./outil "$m/outil"
  buildah config --entrypoint "[\"/outil\"]" $c
  buildah umount $c; buildah commit $c outil:1.0; buildah rm $c'
```

## Miroir d'images avec Skopeo

```yaml images-a-synchroniser.yaml
docker.io:
  images:
    library/nginx: ["1.27", "1.28"]          # étiquettes précises ; [] = toutes
  images-by-tag-regex:
    library/postgres: ^16\.[0-9]+-alpine$
quay.io:
  images-by-semver:
    prometheus/prometheus: ">= 3.0.0"
```

```bash
skopeo sync --dry-run --src yaml --dest docker images-a-synchroniser.yaml registry.corp.exemple.fr/miroir
skopeo sync --all --scoped --keep-going --src yaml --dest docker images-a-synchroniser.yaml registry.corp.exemple.fr/miroir
```

| Option | Rôle |
| --- | --- |
| `--all` | Copier toutes les architectures, pas seulement celle de la machine |
| `--scoped` | Garder le chemin d'origine : évite que deux images de même nom s'écrasent |
| `--keep-going` | Continuer après une erreur sur une image |
| `--preserve-digests` | Échouer si l'empreinte devait changer (images signées ou épinglées) |
| `--dry-run` | Afficher ce qui serait copié |

Sans `--all`, `skopeo copy` ne prend que l'image correspondant au système courant : c'est la cause habituelle d'un miroir inutilisable sur des nœuds ARM.

Suite : [[02-analyse-images|Dive, Hadolint et Dockle]] · [[03-kompose|Kompose]] · [[90-aide-memoire|aide-mémoire]].
