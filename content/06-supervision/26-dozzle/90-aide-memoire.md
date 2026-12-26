---
title: Dozzle — aide-mémoire des commandes
description: Commandes et variables Dozzle : lancement, agent, création d'utilisateurs, certificats, contrôle de santé et variables d'environnement.
tags: [aide-mémoire, dozzle, docker, journaux]
icon: terminal
source: https://dozzle.dev/guide/supported-env-vars
---

Explications : [[01-presentation-installation|présentation et installation]].

```bash
# Essai rapide, sur la machine seulement
docker run -d --name dozzle -v /var/run/docker.sock:/var/run/docker.sock -p 127.0.0.1:8080:8080 amir20/dozzle:latest

# Utilisateur, avec mot de passe demandé à l'écran
docker run -it --rm amir20/dozzle generate support --user-filter label=equipe=support --user-roles download > users.yml

# Certificat propre aux agents
docker run --rm -v "$PWD":/out amir20/dozzle:latest generate-certs --cert-out /out/dozzle_cert.pem --key-out /out/dozzle_key.pem

docker exec dozzle /dozzle healthcheck
docker logs dozzle
```

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `DOZZLE_ADDR` | `:8080` | Adresse d'écoute |
| `DOZZLE_BASE` | `/` | Sous-chemin derrière un proxy |
| `DOZZLE_AUTH_PROVIDER` | `none` | `simple` pour `users.yml` |
| `DOZZLE_AUTH_TTL` | `session` | Durée de connexion, par exemple `48h` |
| `DOZZLE_REMOTE_AGENT` | aucun | Agents distants |
| `DOZZLE_FILTER` | aucun | Conteneurs visibles, par exemple `label=color` |
| `DOZZLE_ENABLE_ACTIONS` | `false` | Démarrer et arrêter des conteneurs |
| `DOZZLE_ENABLE_SHELL` | `false` | Terminal dans un conteneur |
| `DOZZLE_NO_ANALYTICS` | `false` | Couper les statistiques d'usage |
| `DOZZLE_LEVEL` | `info` | Niveau des journaux de Dozzle |
