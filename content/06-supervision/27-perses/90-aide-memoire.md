---
title: Perses — aide-mémoire des commandes
description: Commandes percli et perses : connexion, projets, lecture et application de ressources, contrôle, migration depuis Grafana, dashboard as code et options du serveur.
tags: [aide-mémoire, perses, percli, tableaux de bord]
icon: terminal
verifie: 2026-12-25
version_testee: Perses 0.55.2
source: https://perses.dev/perses/docs/cli/
---

Explications : [[01-presentation-installation|présentation et installation]].

```bash
# Connexion
percli login https://perses.corp.exemple.fr -u jean
percli login https://perses.corp.exemple.fr --token "$JETON"
percli whoami
percli refresh

# Ressources
percli project production
percli get project
percli get dashboard -a                       # tous les projets
percli get dashboard -p production -o yaml
percli lint -f ressources.yaml
percli lint -d ./tableaux --online            # contrôle complet par le serveur
percli apply -f ressources.yaml
percli apply -d ./tableaux --create-project

# Grafana et tableaux décrits en code
percli migrate -f tableau-grafana.json --online -o json
percli dac setup --language cue
percli dac build -d tableaux && percli apply -d built

# Serveur
perses --config=/etc/perses/config.yaml --web.listen-address=:8080 --log.level=info
curl http://localhost:8080/metrics
```
