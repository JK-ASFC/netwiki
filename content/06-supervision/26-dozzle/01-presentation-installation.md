---
title: Présentation, installation et utilisation
description: Dozzle — journaux de conteneurs en direct dans le navigateur : installation Docker Compose, comptes et rôles avec users.yml, plusieurs machines avec les agents, certificats, filtres, actions et terminal, proxy inverse Nginx ou Traefik, Swarm et dépannage.
tags: [dozzle, docker, podman, swarm, journaux, logs, conteneurs]
icon: info
source: https://dozzle.dev/guide/getting-started
---

**Dozzle** (licence MIT) affiche en direct les journaux des conteneurs, avec recherche et consommation du processeur et de la mémoire.

> [!IMPORTANT]
> Dozzle ne conserve pas les journaux : il montre ceux que Docker possède encore. Pour les archiver et les interroger dans la durée, voir [[04-graylog/01-presentation-installation|Graylog]] ou Loki.

## Installation avec un compte

Sans réglage, Dozzle n'a **aucun mot de passe**. Créez d'abord le fichier des utilisateurs ; le mot de passe est demandé à l'écran :

```bash
mkdir -p dozzle/data && cd dozzle
docker run -it --rm amir20/dozzle generate admin --email admin@exemple.fr --name "Admin" > data/users.yml
```

```yaml compose.yaml
services:
  dozzle:
    image: amir20/dozzle:latest
    container_name: dozzle
    restart: unless-stopped
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
      - ./data:/data
    ports:
      - "8080:8080"
    environment:
      DOZZLE_AUTH_PROVIDER: simple
      DOZZLE_NO_ANALYTICS: "true"
```

```bash
docker compose up -d
```

En production, remplacez `latest` par une version précise. Dozzle demande Docker 19.03 ou plus récent.

> [!WARNING]
> Le socket Docker équivaut à un accès administrateur sur la machine. Ne publiez jamais Dozzle sur Internet sans authentification ni HTTPS.

## Utilisateurs, rôles et filtres

```yaml data/users.yml
users:
  admin:
    name: Admin
    email: admin@exemple.fr
    password: $2a$11$…            # produit par la commande generate
  support:
    name: Support
    password: $2a$11$…
    filter: "label=equipe=support"
    roles: download
```

| Rôle | Permet |
| --- | --- |
| `none` | Lire les journaux seulement |
| `download` | Les télécharger |
| `actions` | Démarrer, arrêter, redémarrer ; demande `DOZZLE_ENABLE_ACTIONS=true` |
| `shell` | Ouvrir un terminal ; demande `DOZZLE_ENABLE_SHELL=true` |
| `notifications` | Gérer les règles d'alerte |
| `all` | Tout ; **c'est la valeur par défaut si `roles` est vide** |

`all,^shell` accorde tout sauf le terminal. Un `filter` vide donne accès à tous les conteneurs.

Dozzle accepte aussi OpenID Connect, GitHub, ou l'authentification faite par un proxy (en-tête `Remote-User`). Dans ce dernier cas, seul le proxy doit pouvoir joindre Dozzle : n'importe qui d'autre pourrait forger cet en-tête.

## Plusieurs machines

Installez un **agent** sur chaque machine distante :

```yaml compose.yaml
services:
  dozzle-agent:
    image: amir20/dozzle:latest
    command: agent
    restart: unless-stopped
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
      - dozzle_agent_data:/data
    ports:
      - "7007:7007"
volumes:
  dozzle_agent_data:
```

Sur la machine principale, indiquez leur adresse :

```yaml
    environment:
      DOZZLE_REMOTE_AGENT: 10.0.10.21:7007,10.0.10.22:7007
```

Le certificat fourni est **le même dans toutes les installations** : il chiffre, mais n'empêche pas un tiers de se connecter à l'agent. Limitez le port 7007 au réseau d'administration, et créez votre propre certificat :

```bash
docker run --rm -v "$PWD":/out amir20/dozzle:latest generate-certs \
  --cert-out /out/dozzle_cert.pem --key-out /out/dozzle_key.pem
```

Montez ces deux fichiers sur la machine principale et sur chaque agent, à `/dozzle_cert.pem` et `/dozzle_key.pem`, puis redémarrez-les ensemble.

Avec **Docker Swarm**, un service global et `DOZZLE_MODE=swarm` remplacent les agents. Pour Kubernetes, la valeur est `k8s`, avec des droits de lecture sur les journaux des pods.

## Derrière un proxy inverse

Les journaux arrivent par un flux continu : le proxy ne doit ni le mettre en tampon, ni le compresser.

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
}
location /api {
    proxy_pass http://127.0.0.1:8080;
    proxy_buffering off;
    proxy_cache off;
}
```

Avec Traefik, excluez `text/event-stream` dans `excludedContentTypes` du module `compress`. Pour un sous-chemin, réglez `DOZZLE_BASE=/dozzle`.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| Journaux absents ou très lents | Le proxy met le flux en tampon | `proxy_buffering off` |
| Certains journaux vides, avec Traefik seulement | Compression du flux | Exclure `text/event-stream` |
| `client version 1.x is too new` | Docker trop ancien | Mettre Docker à jour |
| Avertissement d'identifiant de machine en double | Machine virtuelle clonée | Supprimer `/var/lib/docker/engine-id`, puis redémarrer Docker |
| Conteneurs arrêtés invisibles | Masqués par défaut | Les afficher dans les réglages |
| Pas de mémoire affichée sur ARM | cgroup mémoire désactivé dans le noyau | L'activer dans `/boot/cmdline.txt`, puis redémarrer |

Commandes : [[90-aide-memoire|aide-mémoire]].
