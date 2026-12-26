---
title: Tinc — aide-mémoire
description: Commandes Tinc 1.0 — création des clés, service systemd par réseau, rechargement, signaux de diagnostic et exécution au premier plan.
tags: [aide-mémoire, tinc, vpn, mesh]
icon: terminal
---

Explications : [[01-tinc|Tinc]].

```bash
# Réseau « prive » : /etc/tinc/prive/{tinc.conf,tinc-up,hosts/}
sudo tincd -n prive -K4096            # crée la paire de clés
sudo systemctl enable --now tinc@prive
sudo systemctl reload tinc@prive      # après un changement dans hosts/

# Diagnostic
sudo tincd -n prive -D -d3            # au premier plan
sudo tincd -n prive -kUSR1            # connexions dans le journal
sudo tincd -n prive -kUSR2            # nœuds, liens et réseaux dans le journal
sudo tincd -n prive -kALRM            # reconnecter maintenant
sudo journalctl -u tinc@prive
```
