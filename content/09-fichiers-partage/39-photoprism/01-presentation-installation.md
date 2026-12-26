---
title: PhotoPrism — présentation et installation
description: PhotoPrism — photothèque auto-hébergée (AGPLv3) : installation Docker Compose avec MariaDB, dossiers originals, storage et import, indexation ou importation, reconnaissance des visages et lieux, comptes utilisateurs et mots de passe, WebDAV, reverse proxy nginx, sauvegarde et restauration de l'index, mise à jour et dépannage.
tags: [photoprism, photos, photothèque, mariadb, webdav, auto-hébergement]
icon: info
source: https://github.com/photoprism/photoprism-docs
---

**PhotoPrism** range et rend consultable une collection de photos et de vidéos : recherche, albums, reconnaissance des **visages**, carte des lieux, formats RAW. Les fichiers d'origine restent dans leurs dossiers, sous leurs noms.

> [!NOTE]
> Fiche établie d'après la documentation officielle et les exemples du dépôt du projet ; l'installation n'a pas été rejouée ici.

## Prérequis

| Élément | Recommandation du projet |
| --- | --- |
| Processeur et mémoire | 2 cœurs, 3 Go de mémoire, système 64 bits |
| Swap | 4 Go au moins, et pas de limite mémoire stricte sur le conteneur |
| Base de données | **MariaDB** 10.5.12 ou plus récent ; SQLite pour un essai |
| Disque | SSD local pour la base et le dossier *storage*, jamais de clé USB ni de partage réseau pour la base |

MySQL 8 n'est plus pris en charge.

## Installation avec Docker Compose

```bash
sudo mkdir -p /opt/photoprism && cd /opt/photoprism
wget https://dl.photoprism.app/docker/compose.yaml
```

Le fichier fourni est long. L'essentiel tient en ceci :

```yaml
services:
  photoprism:
    image: photoprism/photoprism:latest
    restart: unless-stopped
    stop_grace_period: 15s
    depends_on:
      - mariadb
    security_opt:
      - seccomp:unconfined
      - apparmor:unconfined
    ports:
      - "127.0.0.1:2342:2342"
    environment:
      PHOTOPRISM_ADMIN_USER: "admin"
      PHOTOPRISM_ADMIN_PASSWORD: "MOTDEPASSE_INITIAL"
      PHOTOPRISM_SITE_URL: "https://photos.corp.exemple.fr/"
      PHOTOPRISM_DISABLE_TLS: "true"
      PHOTOPRISM_DEFAULT_LOCALE: "fr"
      PHOTOPRISM_DATABASE_DRIVER: "mysql"
      PHOTOPRISM_DATABASE_SERVER: "mariadb:3306"
      PHOTOPRISM_DATABASE_NAME: "photoprism"
      PHOTOPRISM_DATABASE_USER: "photoprism"
      PHOTOPRISM_DATABASE_PASSWORD: "MOTDEPASSE_BASE"
      PHOTOPRISM_UID: 1000
      PHOTOPRISM_GID: 1000
    working_dir: "/photoprism"
    volumes:
      - "/srv/photos:/photoprism/originals"
      - "/opt/photoprism/storage:/photoprism/storage"

  mariadb:
    image: mariadb:12.3
    restart: unless-stopped
    stop_grace_period: 15s
    command: --innodb-buffer-pool-size=512M --transaction-isolation=READ-COMMITTED --character-set-server=utf8mb4 --collation-server=utf8mb4_unicode_ci
    volumes:
      - "/opt/photoprism/database:/var/lib/mysql"
    environment:
      MARIADB_AUTO_UPGRADE: "1"
      MARIADB_INITDB_SKIP_TZINFO: "1"
      MARIADB_DATABASE: "photoprism"
      MARIADB_USER: "photoprism"
      MARIADB_PASSWORD: "MOTDEPASSE_BASE"
      MARIADB_ROOT_PASSWORD: "MOTDEPASSE_ROOT"
```

```bash
docker compose up -d
docker compose logs -f --tail=100
```

Le compte est créé au **premier** démarrage. Changer ensuite `PHOTOPRISM_ADMIN_PASSWORD` ou `MARIADB_PASSWORD` dans le fichier n'a plus d'effet. Un `$` dans une valeur s'écrit `$$`.

| Dossier du conteneur | Contenu |
| --- | --- |
| `/photoprism/originals` | Photos et vidéos d'origine |
| `/photoprism/storage` | Configuration, cache, vignettes, sauvegardes de l'index. À placer **hors** de *originals* |
| `/photoprism/import` | Facultatif : dépôt à trier. À placer hors de *originals* aussi |

## Indexer ou importer

- **Indexer** lit les fichiers là où ils sont, sans les renommer ni les déplacer. C'est le bon choix pour une collection déjà rangée.
- **Importer** transfère les fichiers dans *originals*, triés par année et par mois, en écartant les doublons.

```bash
docker compose exec photoprism photoprism index              # nouveautés et modifications
docker compose exec photoprism photoprism index -f           # tout relire
docker compose exec photoprism photoprism cp                 # copier depuis import
docker compose exec photoprism photoprism import             # déplacer depuis import
```

`PHOTOPRISM_INDEX_SCHEDULE: "@every 3h"` lance l'indexation régulièrement. Un fichier `.ppignore` dans un dossier exclut des noms de l'indexation.

Pour une collection à ne jamais modifier, `PHOTOPRISM_READONLY: "true"` coupe l'envoi, la suppression et WebDAV ; ajouter aussi `:ro` au volume.

## Comptes et accès

```bash
docker compose exec photoprism photoprism users ls
docker compose exec photoprism photoprism users add -n "Jean" -p MOTDEPASSE jean
docker compose exec photoprism photoprism passwd admin
```

- L'authentification unique passe par `PHOTOPRISM_OIDC_URI` (OpenID Connect).
- **WebDAV** : `https://admin@photos.corp.exemple.fr/originals/`, barre finale comprise. L'indexation démarre après l'envoi. C'est par là que passent les applications de synchronisation des téléphones.
- `PHOTOPRISM_AUTH_MODE: "public"` supprime toute authentification : jamais sur une instance joignable.

Les cartes et les noms de lieux interrogent des services extérieurs. `PHOTOPRISM_DISABLE_PLACES: "true"` les coupe ; `PHOTOPRISM_DISABLE_FACES: "true"` coupe la reconnaissance des visages.

## Derrière nginx

```nginx
client_max_body_size 512M;
proxy_buffering off;
proxy_read_timeout 600s;
proxy_send_timeout 600s;

location / {
    proxy_pass http://127.0.0.1:2342;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection $connection_upgrade;
}
```

`$connection_upgrade` vient d'une directive `map` à déclarer dans le bloc `http` : `map $http_upgrade $connection_upgrade { default upgrade; '' close; }`. Si le proxy n'est pas dans le réseau interne de Docker, ajouter son adresse à `PHOTOPRISM_TRUSTED_PROXY`.

## Sauvegarder et restaurer

Trois éléments à copier : *originals*, *storage* et l'**index**. PhotoPrism exporte l'index chaque jour et garde par défaut les 7 dernières copies.

```bash
docker compose exec photoprism photoprism backup -i -f                          # dans storage/backup
docker compose exec -T photoprism photoprism backup -i - > photoprism-db.sql    # hors du conteneur
```

Pour restaurer : remettre *originals* et *storage*, démarrer, puis recharger l'index.

```bash
docker compose exec photoprism photoprism restore -i -f                         # dernière copie trouvée
```

La restauration remet aussi les comptes et mots de passe d'alors. Une copie MariaDB ne se recharge que dans MariaDB, une copie SQLite que dans SQLite.

## Mettre à jour

```bash
docker compose exec photoprism photoprism backup -i -f
docker compose up -d --pull always
```

Une nouvelle version peut transformer l'index au démarrage : sans copie préalable, pas de retour arrière. Après une mise à jour importante, relancer une indexation complète.

## Dépannage

| Symptôme | Cause et solution |
| --- | --- |
| Conteneur `killed` ou redémarrages pendant l'indexation | Mémoire insuffisante : ajouter du swap, retirer la limite mémoire |
| `no route to host` vers la base | MariaDB redémarre en boucle : lire `docker compose logs mariadb` (mémoire, droits) |
| `permission denied`, `read-only file system` | Droits des dossiers, ou SELinux : ajouter `:z` au volume |
| Mot de passe administrateur inconnu | `photoprism passwd admin` dans le conteneur |
| Vignettes ou connexion cassées derrière le proxy | `PHOTOPRISM_SITE_URL` différent de l'adresse publique, ou proxy absent de `PHOTOPRISM_TRUSTED_PROXY` |
| Vignettes manquantes | `photoprism thumbs -f` |
| Résultats de recherche incomplets après mise à jour | `photoprism index -f` |

Suite : [[90-aide-memoire|aide-mémoire]].
