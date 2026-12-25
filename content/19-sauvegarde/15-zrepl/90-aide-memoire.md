---
title: zrepl — aide-mémoire des commandes
description: Commandes zrepl avec exemples — configcheck, status, signal wakeup et reset, test filesystems, zfs-abstraction list et release-stale, règles de rétention grid, last_n, regex et not_replicated, ports.
tags: [aide-mémoire, zrepl, zfs, réplication]
icon: terminal
---

Explications : [[01-presentation-installation|zrepl]].

```bash
sudo zrepl configcheck                                      # valide la configuration
sudo zrepl configcheck --format yaml                        # configuration interprétée
sudo zrepl configcheck --skip-cert-check                    # sans vérifier les certificats
sudo zrepl status                                           # suivi interactif
sudo zrepl status --mode raw                                # état en JSON
sudo zrepl status --job prod_vers_sauvegarde
sudo zrepl signal wakeup prod_vers_sauvegarde               # réplication et rétention immédiates
sudo zrepl signal reset prod_vers_sauvegarde                # interrompt l'exécution en cours
sudo zrepl test filesystems --job prod_vers_sauvegarde --all
sudo zrepl test filesystems --job prod_vers_sauvegarde --input tank/tmp
sudo zrepl test placeholder                                 # jeux de données créés par zrepl à la réception
sudo zrepl zfs-abstraction list                             # signets et verrous posés par zrepl
sudo zrepl zfs-abstraction release-stale --dry-run          # verrous périmés (simulation)
sudo journalctl -u zrepl -f
```

## Règles de rétention

| Règle | Conserve |
| --- | --- |
| `grid: 1x1h(keep=all) \| 24x1h \| 30x1d` | Tout pendant 1 h, puis 1 par heure sur 24 h, puis 1 par jour sur 30 jours |
| `last_n` avec `count: 10` | Les 10 plus récents |
| `not_replicated` | Ce qui n'est pas encore répliqué (côté source) |
| `regex` avec `negate: true` | Tout ce qui ne correspond **pas** au motif |

Port réservé aux métriques Prometheus : 9811/tcp. Le port de réplication est libre (8888 dans les exemples).
