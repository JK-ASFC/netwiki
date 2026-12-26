---
title: LLDAP
description: LLDAP — annuaire LDAP léger avec interface web : installation Docker ou paquets, base SQLite, MySQL ou PostgreSQL, groupes intégrés, compte de lecture pour les applications, LDAPS, création des comptes par fichiers JSON, API GraphQL, sauvegarde et dépannage.
tags: [lldap, ldap, annuaire, sso, ldaps, graphql]
icon: users
verifie: 2026-12-25
version_testee: LLDAP 0.6.4
source: https://github.com/lldap/lldap
---

**LLDAP** (GPLv3) est un petit serveur d'authentification écrit en Rust. Il présente une interface LDAP volontairement simplifiée aux applications et une interface web pour gérer les comptes et les groupes. Il convient comme source d'utilisateurs pour [[06-authelia/01-presentation-configuration|Authelia]], [[05-keycloak/01-presentation-installation|Keycloak]], Nextcloud ou Grafana.

Ce n'est pas un annuaire LDAP complet : le schéma ne se modifie pas par LDAP, la plupart des écritures LDAP sont refusées et les empreintes de mots de passe ne sont pas lisibles. Pour ces besoins, prenez [[02-openldap/01-presentation-installation|OpenLDAP]] ou [[03-freeipa/01-presentation-installation|FreeIPA]].

> [!note] Rythme du projet
> Le dépôt officiel prévient que le développement est ralenti : une seule personne le maintient et les relectures peuvent prendre des mois, y compris pour des correctifs de sécurité non critiques. N'exposez pas LLDAP directement sur Internet.

| Port | Usage |
| --- | --- |
| 3890 | LDAP |
| 6360 | LDAPS, si activé |
| 17170 | Interface web et API |

## Installation avec Docker

Générez deux secrets différents avec `openssl rand -hex 32`, puis placez-les dans `.env` :

```bash .env
LLDAP_JWT_SECRET=premier-secret
LLDAP_KEY_SEED=second-secret
LLDAP_LDAP_USER_PASS=mot-de-passe-administrateur
```

```yaml compose.yaml
services:
  lldap:
    image: lldap/lldap:stable
    restart: unless-stopped
    env_file: .env
    environment:
      TZ: Europe/Paris
      UID: "1000"
      GID: "1000"
      LLDAP_LDAP_BASE_DN: dc=corp,dc=exemple,dc=fr
      LLDAP_HTTP_URL: https://annuaire.corp.exemple.fr
    ports:
      - "127.0.0.1:17170:17170"
    volumes:
      - lldap_data:/data

volumes:
  lldap_data:
```

```bash
docker compose up -d
docker compose exec lldap /app/lldap healthcheck --config-file /data/lldap_config.toml
```

Le port 3890 n'a pas besoin d'être publié quand les applications sont sur le même réseau Docker. Placez l'interface web derrière un proxy inverse en HTTPS.

Le mot de passe de `LLDAP_LDAP_USER_PASS` ne sert qu'à la **création** du compte `admin`. Le changer ensuite dans `.env` n'a aucun effet. Il doit compter au moins 8 caractères.

## Installation par paquets

Des paquets non officiels pour Debian, Ubuntu, Fedora, CentOS et openSUSE sont construits sur l'openSUSE Build Service. Le [guide d'installation](https://github.com/lldap/lldap/blob/main/docs/install.md) donne les liens par distribution. La configuration est alors dans `/etc/lldap/lldap_config.toml`, le service s'appelle `lldap` et le compte initial est `admin` avec le mot de passe `password`, à changer tout de suite.

Extrait de configuration :

```toml /etc/lldap/lldap_config.toml
ldap_host = "127.0.0.1"
http_host = "127.0.0.1"
http_url = "https://annuaire.corp.exemple.fr"
ldap_base_dn = "dc=corp,dc=exemple,dc=fr"
jwt_secret = "premier-secret"
key_seed = "second-secret"
database_url = "postgres://lldap:MotDePasse@srv-db.corp.exemple.fr/lldap"

[ldaps_options]
enabled = true
port = 6360
cert_file = "/etc/lldap/cert.pem"
key_file = "/etc/lldap/key.pem"
```

Chaque réglage a sa variable d'environnement : `LLDAP_` suivi du nom en majuscules, avec deux traits bas pour les sections, par exemple `LLDAP_LDAPS_OPTIONS__ENABLED`.

## Groupes et droits

| Groupe intégré | Droit |
| --- | --- |
| `lldap_admin` | Administration complète |
| `lldap_password_manager` | Lecture et changement des mots de passe, sauf ceux des administrateurs |
| `lldap_strict_readonly` | Lecture seule de l'annuaire |

Créez un compte par application et placez-le dans `lldap_strict_readonly`. Ne donnez pas le compte `admin` aux applications.

## Brancher une application

| Réglage | Valeur |
| --- | --- |
| Serveur | `ldap://lldap:3890` |
| Compte de liaison | `uid=svc-lecture,ou=people,dc=corp,dc=exemple,dc=fr` |
| Base des utilisateurs | `ou=people,dc=corp,dc=exemple,dc=fr` |
| Base des groupes | `ou=groups,dc=corp,dc=exemple,dc=fr` |
| Identifiant | `uid` |
| Limiter à un groupe | `(memberOf=cn=supervision,ou=groups,dc=corp,dc=exemple,dc=fr)` |

Le dépôt fournit des [exemples par application](https://github.com/lldap/lldap/tree/main/example_configs). Vérifiez la liaison :

```bash
ldapsearch -x -H ldap://127.0.0.1:3890 -D uid=svc-lecture,ou=people,dc=corp,dc=exemple,dc=fr -W \
  -b dc=corp,dc=exemple,dc=fr '(uid=jean)' uid mail memberOf
```

La liaison anonyme n'est pas acceptée.

## Créer les comptes par fichiers

Le script officiel `scripts/bootstrap.sh` crée ou met à jour les groupes et les comptes décrits en JSON. Il demande `curl`, `jq` et `jo`, ainsi que l'outil `lldap_set_password`.

```json groupes/groupes.json
{ "name": "supervision" }
{ "name": "lldap_strict_readonly" }
```

```json comptes/jean.json
{ "id": "jean", "email": "jean@corp.exemple.fr", "displayName": "Jean Martin",
  "firstName": "Jean", "lastName": "Martin",
  "password_file": "/run/secrets/jean", "groups": ["supervision"] }
```

```bash
export LLDAP_URL=http://127.0.0.1:17170 LLDAP_ADMIN_USERNAME=admin
export LLDAP_ADMIN_PASSWORD_FILE=/run/secrets/lldap-admin
export USER_CONFIGS_DIR=$PWD/comptes GROUP_CONFIGS_DIR=$PWD/groupes
export LLDAP_SET_PASSWORD_PATH=/usr/local/bin/lldap_set_password
./bootstrap.sh
```

Tout groupe cité dans un compte doit aussi figurer dans les fichiers de groupes. Un champ facultatif absent du fichier est **vidé** dans LLDAP. Avec `DO_CLEANUP=true`, le script supprime les comptes et groupes absents des fichiers : essayez d'abord sans.

## Sauvegarde et mise à jour

Sauvegardez ensemble la base et la configuration. `key_seed` (ou le fichier `private_key`) est indispensable : les mots de passe ne peuvent plus être vérifiés avec une autre clé.

```bash
docker compose stop lldap
docker run --rm -v lldap_data:/data:ro -v "$PWD":/sauvegarde alpine tar czf /sauvegarde/lldap.tgz -C /data .
docker compose start lldap
```

Compose préfixe le nom du volume par celui du projet : vérifiez-le avec `docker volume ls`. Pour mettre à jour, sauvegardez, puis lancez `docker compose pull` et `docker compose up -d`.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Le mot de passe `admin` choisi est refusé | Il a été changé dans la configuration après le premier démarrage | Mettre `LLDAP_FORCE_LDAP_USER_PASS_RESET=true`, redémarrer, puis retirer la variable |
| Les comptes disparaissent au redémarrage | `/data` n'est pas conservé | Monter un volume sur `/data` |
| Une application signale un attribut inconnu | L'attribut n'existe pas dans LLDAP | Le créer dans l'interface, ou l'ajouter à `ignored_user_attributes` |
| Un explorateur LDAP affiche mal l'annuaire | Ces outils ne sont en général pas pris en charge | Utiliser l'interface web |
| Un NAS Synology ne fonctionne pas | Il réclame les empreintes de mots de passe | Incompatible, d'après la documentation |

Pour des journaux détaillés, définissez `LLDAP_VERBOSE=true`.
