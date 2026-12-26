---
title: Beszel — aide-mémoire des commandes
description: Commandes Beszel : lancement et santé du hub, gestion des super-utilisateurs, agent, empreinte, mises à jour, services systemd et conteneurs.
tags: [aide-mémoire, beszel, supervision, agent]
icon: terminal
verifie: 2026-12-25
version_testee: Beszel 0.21.2
source: https://beszel.dev/guide/getting-started
---

Explications : [[01-presentation-installation|présentation et installation]].

## Hub

```bash
beszel serve --http 0.0.0.0:8090                      # lancer à la main
beszel health --url http://127.0.0.1:8090             # « ok » si le hub répond
beszel superuser create admin@exemple.fr MotDePasse
beszel superuser update admin@exemple.fr NouveauMotDePasse
beszel superuser delete admin@exemple.fr
beszel update
journalctl -u beszel-hub -f
```

Les commandes `superuser` agissent sur le dossier `beszel_data` courant. Ailleurs, ajoutez `--dir /chemin/beszel_data`.

## Agent

```bash
beszel-agent health                                   # l'agent est-il connecté ?
beszel-agent fingerprint                              # empreinte de la machine
beszel-agent update
sudo systemctl restart beszel-agent
journalctl -u beszel-agent -f
docker logs beszel-agent
```
