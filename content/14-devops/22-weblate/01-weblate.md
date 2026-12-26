---
title: Weblate
description: Héberger Weblate avec Docker — comptes, proxy HTTPS, lien avec un dépôt Git, commandes d'administration, sauvegarde Borg, mise à jour et dépannage.
tags: [weblate, traduction, localisation, git, docker]
icon: languages
verifie: 2026-12-26
version_testee: Weblate 2026.12.2
source: https://github.com/WeblateOrg/weblate/tree/main/docs/admin
---

**Weblate** permet de traduire un logiciel depuis un navigateur. Il lit les fichiers de langue dans le **dépôt Git**, propose les textes aux traducteurs, vérifie les erreurs courantes et renvoie les traductions sous forme de commits. Il est sous licence GPL 3.

## Prérequis

- 3 Gio de mémoire, 2 cœurs et 1 Gio de disque au minimum ; 4 Gio pour des centaines de composants.
- Un processeur x86-64-v2 : `grep sse4_2 /proc/cpuinfo` ne doit pas être vide, y compris dans une machine virtuelle.

## Installer

Fichier `compose.yaml` :

```yaml
services:
  weblate:
    image: weblate/weblate:2026.12.2.0
    restart: always
    ports: ["127.0.0.1:8080:8080"]
    environment:
      WEBLATE_SITE_DOMAIN: traduction.corp.exemple.fr
      WEBLATE_ADMIN_EMAIL: jean@corp.exemple.fr
      WEBLATE_ADMIN_PASSWORD: ${MDP_ADMIN}
      WEBLATE_REGISTRATION_OPEN: "0"
      WEBLATE_REQUIRE_LOGIN: "1"
      WEBLATE_TIME_ZONE: Europe/Paris
      WEBLATE_ENABLE_HTTPS: "1"
      WEBLATE_IP_PROXY_HEADER: HTTP_X_FORWARDED_FOR
      WEBLATE_TRUSTED_PROXY_ADDRESSES: host.docker.internal
      POSTGRES_HOST: base
      POSTGRES_USER: weblate
      POSTGRES_PASSWORD: ${MDP_BASE}
      POSTGRES_DB: weblate
      REDIS_HOST: cache
    extra_hosts: ["host.docker.internal:host-gateway"]
    volumes: ["donnees:/app/data", "cache:/app/cache"]
    read_only: true
    tmpfs: [/run, /tmp]
    depends_on: [base, cache]
  base:
    image: postgres:17-alpine
    restart: always
    environment:
      POSTGRES_USER: weblate
      POSTGRES_PASSWORD: ${MDP_BASE}
      POSTGRES_DB: weblate
    volumes: ["base:/var/lib/postgresql/data"]
  cache:
    image: valkey/valkey:8-alpine
    restart: always
volumes:
  donnees: {}
  cache: {}
  base: {}
```

Mettre `MDP_ADMIN` et `MDP_BASE` dans un fichier `.env`, puis démarrer. Le premier lancement prend une à deux minutes :

```bash
docker compose up -d
curl -I http://localhost:8080/healthz/
```

La page répond 502 tant que l'application se prépare, puis 200. Se connecter avec le compte `admin`.

| Variable | Rôle |
| --- | --- |
| `WEBLATE_REGISTRATION_OPEN` | `0` interdit la création libre de comptes |
| `WEBLATE_REQUIRE_LOGIN` | `1` cache tout aux visiteurs non connectés |
| `WEBLATE_EMAIL_HOST` | Serveur d'envoi, nécessaire aux invitations |

## Placer Nginx devant

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_read_timeout 3600s;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto https;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Host $server_name;
}
```

## Relier un projet

Un **projet** contient des **composants** : un composant correspond à un ensemble de fichiers de langue dans un dépôt.

1. Créer le projet, puis un composant avec l'adresse du dépôt et sa branche.
2. Choisir le format et le motif des fichiers, par exemple `locales/*.po`.
3. Donner au dépôt la clé SSH publique affichée par Weblate, avec le droit d'écriture si Weblate doit pousser.
4. Ajouter chez l'hébergeur Git un webhook vers Weblate, pour qu'il récupère les nouveaux textes à chaque push.

Les traductions ne sont pas envoyées une par une : Weblate les regroupe avant de faire un commit.

## Commandes d'administration

```bash
docker compose exec --user weblate weblate weblate check --deploy
docker compose exec --user weblate weblate weblate commit_pending --all
docker compose exec --user weblate weblate weblate pushgit --all
docker compose exec --user weblate weblate supervisorctl status
```

Le premier `weblate` est le compte, le deuxième le service, le troisième le programme.

## Sauvegarder

Weblate sait faire des sauvegardes **Borg** chiffrées, base comprise : ouvrir l'onglet *Backups* de l'administration et indiquer un emplacement. Par défaut, il garde 14 jours, 8 semaines et 6 mois.

> [!WARNING] Phrase secrète
> Elle est créée à l'ajout du service de sauvegarde. Sans elle, aucune restauration n'est possible : la copier ailleurs tout de suite. Voir [[19-sauvegarde/02-borgbackup/01-presentation-installation|BorgBackup]].

## Mettre à jour

```bash
docker compose pull
docker compose down
docker compose up -d
docker compose logs -f weblate
```

La base est adaptée au démarrage. Une mise à jour directe n'est prévue que depuis une version de l'année en cours ou de la précédente. Ne pas changer la version majeure de PostgreSQL en même temps : elle demande un export et un import.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Erreur 502 au démarrage | Préparation en cours | Attendre, suivre `docker compose logs` |
| Le conteneur s'arrête aussitôt | Processeur sans SSE4.2 visible | Changer le modèle de processeur de la machine virtuelle |
| Liens en `http://` ou connexion refusée | Proxy non déclaré | `WEBLATE_ENABLE_HTTPS` et `WEBLATE_SITE_DOMAIN` |
| Toutes les visites ont la même adresse | Proxy non approuvé | `WEBLATE_TRUSTED_PROXY_ADDRESSES` |
| Nouveaux textes absents | Webhook manquant | Mettre à jour le dépôt depuis l'interface, puis corriger le webhook |
