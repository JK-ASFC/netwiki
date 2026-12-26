---
title: ShellHub — aide-mémoire
description: Commandes ShellHub — démarrage et arrêt avec make, comptes et espaces avec bin/cli, connexion à un appareil, journaux, sauvegarde PostgreSQL.
tags: [aide-mémoire, shellhub, ssh, iot, bastion]
icon: terminal
---

Explications : [[01-shellhub|ShellHub]].

```bash
# Serveur (dans le dossier du dépôt, réglages dans .env.override)
make start
make stop
./bin/docker-compose ps
./bin/docker-compose logs server

# Comptes et espaces
./bin/cli user create jean 'MotDePasseSolide' jean@corp.exemple.fr
./bin/cli user password jean 'NouveauMotDePasse'
./bin/cli namespace create atelier jean
./bin/cli namespace member add marie atelier operator

# Connexion à un appareil accepté
ssh -p 2222 jean@atelier.capteur-01@shellhub.corp.exemple.fr

# Sauvegarde
./bin/docker-compose exec -T postgres pg_dump -U admin main > shellhub.sql
```
