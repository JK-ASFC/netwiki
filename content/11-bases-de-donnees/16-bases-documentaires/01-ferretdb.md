---
title: FerretDB
description: FerretDB — alternative libre (Apache 2.0) à MongoDB qui parle le protocole MongoDB et stocke les données dans PostgreSQL avec l'extension DocumentDB : versions 1.x et 2.x, architecture, installation (Docker Compose avec l'image PostgreSQL DocumentDB, paquets .deb et .rpm, binaire), connexion avec mongosh et les pilotes MongoDB, authentification, compatibilité (commandes prises en charge, différences), sauvegarde via PostgreSQL ou mongodump, et cas d'usage (sortir de la licence SSPL).
tags: [ferretdb, mongodb, postgresql, documentdb, nosql, open source]
icon: info
---

**FerretDB** se fait passer pour un serveur [[03-mongodb/01-presentation-installation|MongoDB]] (port **27017**) mais enregistre les documents dans **PostgreSQL**. Il répond au besoin de garder des applications et outils MongoDB tout en restant sur une base 100 % libre, alors que MongoDB est sous licence SSPL depuis 2018. La version **2.x** s'appuie sur l'extension **DocumentDB** (Microsoft, MIT) pour de bien meilleures performances et compatibilité.

## Installation (Docker Compose)

```yaml
services:
  postgres:
    image: ghcr.io/ferretdb/postgres-documentdb:17
    environment:
      POSTGRES_USER: ferret
      POSTGRES_PASSWORD: MdpFerret2026
      POSTGRES_DB: postgres
    volumes: ["pgdata:/var/lib/postgresql/data"]
  ferretdb:
    image: ghcr.io/ferretdb/ferretdb:2
    ports: ["27017:27017"]
    environment:
      FERRETDB_POSTGRESQL_URL: postgres://ferret:MdpFerret2026@postgres:5432/postgres
volumes:
  pgdata:
```

```bash
docker compose up -d
mongosh "mongodb://ferret:MdpFerret2026@localhost:27017/"
```

Hors conteneur : paquets `.deb`/`.rpm` et binaires (Linux, macOS, Windows) depuis les versions GitHub, avec un PostgreSQL disposant de l'extension DocumentDB. Les identifiants MongoDB sont ceux de PostgreSQL.

## Compatibilité et exploitation

- La plupart des opérations CRUD, index et du pipeline d'agrégation sont prises en charge ; vérifier la liste des commandes non gérées (certaines commandes d'administration, transactions multi-documents selon la version) avant de migrer.
- Sauvegarde : celle de [[02-postgresql/05-sauvegarde-pitr|PostgreSQL]] (`pg_dump`, PITR) ou `mongodump`/`mongorestore` côté protocole.
- Supervision : métriques Prometheus exposées par FerretDB (`--debug-addr`, `127.0.0.1:8088` par défaut, chemin `/debug/metrics`), plus celles de PostgreSQL.

## Réglages

Chaque option de la ligne de commande a sa variable d'environnement, préfixée par `FERRETDB_` (`--listen-addr` devient `FERRETDB_LISTEN_ADDR`).

| Option | Rôle |
| --- | --- |
| `--postgresql-url` | Base PostgreSQL à utiliser |
| `--postgresql-url-file` | Même chose, lue dans un fichier : évite d'exposer le mot de passe |
| `--listen-addr` | Adresse d'écoute (`127.0.0.1:27017` par défaut) |
| `--listen-tls`, `--listen-tls-cert-file`, `--listen-tls-key-file` | Écoute chiffrée et son certificat |
| `--listen-tls-ca-file` | Autorité de certification |
| `--listen-data-api-addr` | API HTTP de données, désactivée par défaut |
| `--no-auth` | Désactive l'authentification : essais locaux seulement |
| `--log-level`, `--log-format` | Niveau et format des journaux |
| `--otel-traces-url` | Envoi des traces vers OpenTelemetry |
| `--telemetry` | Statistiques anonymes d'utilisation, à accepter ou refuser |

```yaml
# Extrait de compose.yaml : TLS et mot de passe hors du fichier
  ferretdb:
    image: ghcr.io/ferretdb/ferretdb:2
    ports: ["27018:27018"]
    environment:
      FERRETDB_POSTGRESQL_URL_FILE: /run/secrets/pg_url
      FERRETDB_LISTEN_TLS: ":27018"
      FERRETDB_LISTEN_TLS_CERT_FILE: /certs/ferretdb.crt
      FERRETDB_LISTEN_TLS_KEY_FILE: /certs/ferretdb.key
      FERRETDB_TELEMETRY: disable
    volumes: ["./certs:/certs:ro", "./pg_url:/run/secrets/pg_url:ro"]
```

## Migrer depuis MongoDB

1. Relever les fonctions utilisées par l'application : opérateurs d'agrégation, transactions, `changeStreams`, GridFS.
2. Monter FerretDB à côté, puis copier une base : `mongodump --uri="mongodb://ancien:27017/inventaire" --archive | mongorestore --uri="mongodb://ferret:MdpFerret2026@nouveau:27017/" --archive`.
3. Lancer les tests de l'application contre FerretDB et relever les commandes refusées.
4. Comparer le nombre de documents et les index des deux côtés.
5. Basculer la chaîne de connexion, en gardant l'ancien serveur en lecture seule quelques jours.

`ferretdb ping` vérifie qu'une instance répond : pratique comme contrôle de santé. FerretDB ne garde aucune donnée : plusieurs instances peuvent partager le même PostgreSQL derrière un répartiteur de charge. La haute disponibilité se règle donc dans [[02-postgresql/05-sauvegarde-pitr|PostgreSQL]].

Suite : [[02-couchbase|Couchbase]] · [[03-ravendb|RavenDB]] · [[04-rethinkdb|RethinkDB]] · [[90-aide-memoire|aide-mémoire]].
