---
title: GoReleaser — aide-mémoire des commandes
description: Commandes GoReleaser avec exemples (init, check, build, release, healthcheck).
tags: [aide-mémoire, goreleaser, publication]
icon: terminal
---

Explications : [[01-goreleaser|GoReleaser]].

```bash
goreleaser init                                          # créer la configuration
goreleaser check                                         # la contrôler
goreleaser healthcheck                                   # outils nécessaires présents ?
goreleaser build --single-target --snapshot --clean      # système courant seulement
goreleaser release --snapshot --clean                    # tout construire, sans publier
goreleaser release --clean                               # publier l'étiquette courante
goreleaser release --clean --draft                       # publier en brouillon
```
