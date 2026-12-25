---
title: Présentation, installation et sites
description: Pangolin — proxy inverse auto-hébergé avec tunnels WireGuard, Traefik et contrôle d'accès : prérequis DNS et ports, installateur, configuration initiale, connexion d'un site avec la CLI Pangolin (service, systemd, Docker), publication d'une ressource, sauvegarde, mise à jour et dépannage.
tags: [pangolin, newt, gerbil, traefik, wireguard, tunnel, proxy inverse, docker]
icon: info
source: https://docs.pangolin.net/
---

**Pangolin** publie des applications réparties sur plusieurs réseaux derrière un seul serveur public, avec une page de connexion devant chacune. C'est une alternative auto-hébergée à [[16-cloudflared-zrok/01-cloudflared|Cloudflare Tunnel]]. L'édition Community est sous licence AGPLv3 ; l'éditeur propose aussi une édition Enterprise.

| Composant | Rôle |
| --- | --- |
| **Pangolin** | Interface web, API, comptes et règles d'accès |
| **Gerbil** | Tunnels WireGuard côté serveur |
| **Traefik** | Proxy inverse et certificats Let's Encrypt ; indispensable |
| **Badger** | Module Traefik qui vérifie la connexion des visiteurs |
| **CLI Pangolin** | Connecteur à installer sur chaque site distant ; il remplace progressivement **Newt** |

## Prérequis

- Un serveur Linux avec une adresse publique ; Ubuntu 20.04 ou Debian 11 au minimum sont conseillés.
- Un domaine : un enregistrement pour le tableau de bord (`pangolin.exemple.fr`) et, de préférence, un enregistrement générique `*.exemple.fr` vers le serveur.
- Une adresse e-mail pour Let's Encrypt.

| Port | Usage |
| --- | --- |
| 80/TCP | Validation des certificats et redirection |
| 443/TCP | Applications et tableau de bord |
| 51820/UDP | Tunnels des sites |
| 21820/UDP | Tunnels des clients |

## Installation du serveur

```bash
curl -fsSL https://static.pangolin.net/get-installer.sh | bash      # télécharge le fichier « installer »
sudo ./installer
```

L'installateur demande le dossier d'installation (`/opt/pangolin` par défaut), l'édition, le domaine de base, le domaine du tableau de bord, l'adresse e-mail et s'il faut installer Gerbil (nécessaire aux tunnels). Il écrit la configuration et lance les conteneurs Docker.

Ouvrez ensuite `https://pangolin.exemple.fr/auth/initial-setup`. La page demande un **jeton de configuration**, affiché dans le journal :

```bash
cd /opt/pangolin
sudo docker compose logs pangolin
```

Créez le compte administrateur, puis la première organisation. Le premier certificat peut prendre quelques minutes.

> [!WARNING]
> Protégez le compte administrateur par un mot de passe long et la double authentification : il donne accès à tous les services publiés.

## Connecter un site

Un **site** est un réseau distant. Créez-le dans le tableau de bord : il affiche un identifiant, un secret et l'adresse du serveur. Le connecteur n'ouvre que des connexions sortantes.

Linux et macOS :

```bash
curl -fsSL https://static.pangolin.net/get-cli.sh | bash

# Essai au premier plan
sudo pangolin up site --id ID_DU_SITE --secret SECRET_DU_SITE --endpoint https://pangolin.exemple.fr

# Service permanent (systemd sous Linux, launchd sous macOS)
sudo pangolin service install site --id ID_DU_SITE --secret SECRET_DU_SITE --endpoint https://pangolin.exemple.fr
sudo pangolin service status site
sudo pangolin service logs site
```

Windows : installez le fichier `.msi` de la [page des versions](https://github.com/fosrl/cli/releases), puis lancez `pangolin service install site` avec les mêmes options, dans un terminal administrateur.

Docker :

```yaml compose.yaml
services:
  pangolin-site:
    image: fosrl/pangolin-cli
    container_name: pangolin-site
    restart: unless-stopped
    environment:
      PANGOLIN_ENDPOINT: https://pangolin.exemple.fr
      SITE_ID: ID_DU_SITE
      SITE_SECRET: SECRET_DU_SITE
```

Les installations existantes de Newt continuent de fonctionner ; la documentation conseille la CLI pour les nouveaux sites.

## Publier une application

1. Dans le tableau de bord, créez une **ressource** publique et choisissez son sous-domaine, par exemple `intranet.exemple.fr`.
2. Ajoutez une **cible** : le site, puis l'adresse vue depuis ce site (`10.0.10.20`) et le port.
3. Choisissez qui y accède : utilisateurs, rôles, code envoyé par e-mail, code PIN ou mot de passe.
4. Ouvrez l'adresse dans une fenêtre privée pour vérifier que la connexion est bien demandée.

<!-- CAPTURE: tableau de bord Pangolin, liste des ressources avec leur site et leur protection | _assets/pangolin-ressources.png -->

## Fichiers et réglages

| Élément | Rôle |
| --- | --- |
| `/opt/pangolin/docker-compose.yml` | Conteneurs et versions |
| `config/config.yml` | Domaines, secret du serveur, e-mail, options |
| `config/db/db.sqlite` | Base de données par défaut |
| `config/key` | Clé WireGuard de Gerbil |
| `config/letsencrypt/` | Certificats |
| `config/traefik/` | Configuration de Traefik |

Pour envoyer des invitations, renseignez la section `email` de `config/config.yml`. L'option `disable_signup_without_invite: true`, sous `flags`, interdit les inscriptions libres.

## Sauvegarde et mise à jour

Sauvegardez **tout le dossier**, conteneurs arrêtés :

```bash
cd /opt/pangolin
sudo docker compose down
sudo cp -a "$PWD" "$PWD-backup-$(date +%Y%m%d-%H%M%S)"
```

Modifiez ensuite les versions de `fosrl/pangolin`, `fosrl/gerbil` et `traefik` dans `docker-compose.yml`, et celle du module `badger` dans `config/traefik/traefik_config.yml`, d'après la page des versions. Puis :

```bash
sudo docker compose pull
sudo docker compose up -d
sudo docker compose logs -f
```

> [!IMPORTANT]
> Avancez d'une version majeure à la fois. Une fois la base migrée, le retour en arrière passe par la sauvegarde.

Les sites se mettent à jour en relançant `get-cli.sh`, ou par `docker compose pull pangolin-site` suivi de `docker compose up -d pangolin-site`.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| Avertissement de certificat juste après l'installation | Certificat en cours d'émission | Attendre quelques minutes, puis lire le journal de Traefik |
| Certificat jamais émis | Port 80 fermé ou DNS incorrect | Ouvrir le port, vérifier l'enregistrement |
| Site affiché hors ligne | 51820/UDP bloqué, ou identifiants erronés | Ouvrir le port côté serveur, `pangolin service logs site` |
| Ressource injoignable mais site en ligne | Adresse de la cible non joignable depuis le site | Tester avec `curl` depuis la machine du site |
| Jeton de configuration perdu | Il n'est affiché que dans le journal | `sudo docker compose logs pangolin` |

Commandes : [[90-aide-memoire|aide-mémoire]].
