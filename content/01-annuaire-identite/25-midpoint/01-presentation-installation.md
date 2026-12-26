---
title: Présentation, installation et utilisation
description: midPoint — gouvernance des identités (IGA) : notions, prérequis, essai avec Docker, installation avec PostgreSQL, mot de passe initial, service systemd, première ressource, sauvegarde, mise à jour et dépannage.
tags: [midpoint, iga, iam, identité, rôles, provisioning, evolveum]
icon: info
source: https://docs.evolveum.com/midpoint/install/
---

**midPoint** (Evolveum, licence EUPL) gère le cycle de vie des identités. Il lit une source de référence, comme les ressources humaines, puis crée, modifie et supprime les comptes dans les annuaires et les applications. Il gère aussi les rôles, les demandes d'accès, les revues de droits et l'audit.

Il ne remplace pas un fournisseur de connexion : pour l'authentification unique, associez-le à [[05-keycloak/01-presentation-installation|Keycloak]] ou à un annuaire. C'est un projet d'intégration : commencez par une source et une application.

| Notion | Sens |
| --- | --- |
| **Ressource** | Système relié par un connecteur : annuaire, base, fichier CSV, application |
| **Compte (shadow)** | Image d'un compte présent sur une ressource |
| **Utilisateur (focus)** | Personne, vue par midPoint |
| **Rôle** | Ensemble de droits et de comptes à attribuer |
| **Réconciliation** | Comparaison entre l'état voulu et l'état réel |

## Prérequis

| Taille | Processeurs | Mémoire | Disque |
| --- | --- | --- | --- |
| Minimum | 1 | 4 Go | 2 Go |
| Moins de 5 000 utilisateurs | 4 | 8 Go | 10 Go |
| 5 000 à 50 000 | 8 | 16 Go | 20 Go |

La version 4.11 demande Java 25 (conseillé) ou 21, et PostgreSQL 14 à 18 (17 conseillé). La 4.10 demande Java 21 ou 17. La branche à support long est la 4.8. Comptez en plus les ressources de la base.

## Essai avec Docker

```bash
curl -O https://raw.githubusercontent.com/Evolveum/midpoint-docker/master/docker-compose.yml
docker compose up -d
docker compose logs -f midpoint_server
```

Fixez la version avec `MP_VER`, par exemple `MP_VER=4.11.2 docker compose up -d`. Le fichier fourni contient un mot de passe de base de données connu : changez-le partout où il apparaît avant tout usage réel.

L'interface est sur `http://localhost:8080/midpoint/`, avec le compte `administrator`.

> [!note] Mot de passe initial
> Depuis la 4.8.1, il n'y a plus de mot de passe par défaut. S'il n'est pas fixé, midPoint en génère un et l'écrit dans le journal, entre guillemets, sur la ligne `Administrator initial password`. Pour le choisir, ajoutez la variable `MP_SET_midpoint_administrator_initialPassword` au service `midpoint_server` avant le premier démarrage. Changez-le ensuite dans votre profil.

## Installation sur un serveur

Créez la base. Les extensions demandent un compte administrateur de PostgreSQL :

```bash
sudo -u postgres createuser --pwprompt --no-superuser --no-createdb --no-createrole midpoint
sudo -u postgres createdb --owner=midpoint --encoding=UTF8 midpoint
sudo -u postgres psql -d midpoint -c 'CREATE EXTENSION IF NOT EXISTS intarray;' -c 'CREATE EXTENSION IF NOT EXISTS pg_trgm;'
```

Décompressez la distribution dans `/opt/midpoint`, puis chargez les trois fichiers dans cet ordre. N'utilisez pas pgAdmin, qui envoie tout en une seule requête et fait échouer le script :

```bash
cd /opt/midpoint
psql -h localhost -d midpoint -U midpoint -f doc/config/sql/native/postgres.sql \
  -f doc/config/sql/native/postgres-audit.sql -f doc/config/sql/native/postgres-quartz.sql
```

Reprenez le modèle `doc/config/config.xml` dans `var/config.xml` et indiquez-y l'adresse, le compte et le mot de passe de la base, selon la [page de configuration du dépôt](https://docs.evolveum.com/midpoint/reference/repository/configuration/). Démarrez ensuite avec un compte système dédié :

```bash
sudo -u midpoint bin/midpoint.sh start
sudo tail -f var/log/midpoint.log
sudo -u midpoint bin/midpoint.sh stop
```

Pour créer le service, le script affiche une unité systemd à relire. `MP_USER` fixe le compte utilisé :

```bash
MP_USER=midpoint bin/midpoint.sh generate | sudo tee /etc/systemd/system/midpoint.service
sudo systemctl daemon-reload
sudo systemctl enable --now midpoint
```

Placez midPoint derrière un proxy inverse en HTTPS et changez le mot de passe du magasin de clés dès l'installation.

## Première ressource

1. Créez une ressource, par exemple un fichier CSV exporté des ressources humaines, et testez la connexion.
2. Décrivez le type d'objet, la corrélation (le numéro de matricule, par exemple) et les correspondances d'attributs.
3. Lancez d'abord une **simulation** et lisez les changements prévus.
4. Importez quelques comptes, puis le reste.
5. Ajoutez l'annuaire cible, avec un compte limité à une unité d'organisation de test.

Un mauvais critère de corrélation peut supprimer ou désactiver de vrais comptes : ne sautez pas la simulation.

## Sauvegarde et mise à jour

Sauvegardez la base **et** le dossier `var`, qui contient `config.xml` et le magasin de clés. Sans ce dernier, les mots de passe enregistrés ne se déchiffrent plus.

```bash
sudo -u postgres pg_dump -Fc midpoint > midpoint.dump
sudo tar czf midpoint-var.tgz -C /opt/midpoint var
```

On passe d'une version à la suivante, sans en sauter : la 4.11 s'installe depuis la 4.10, de préférence sa dernière version de maintenance. Le schéma de la base change. À partir de la 4.11, les conteneurs ne tournent plus en root, mais avec l'identifiant 1000 : adaptez les droits des volumes. Suivez les [notes de version](https://docs.evolveum.com/midpoint/release/).

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Interface absente après le démarrage | Le premier démarrage est long | Suivre `var/log/midpoint.log` |
| Mot de passe `administrator` inconnu | Généré au premier démarrage | Chercher `Administrator initial password` dans le journal |
| Erreur de schéma au démarrage | Base vide ou d'une autre version | `bin/ninja.sh info`, puis créer ou mettre à jour le schéma |
| PostgreSQL ne démarre plus après la mise à jour du fichier Compose | Volume créé par PostgreSQL 16, image en 17 | Migrer avec `pg_dump` et `pg_restore` |
| `MP_DB_AUTO_INIT=true` empêche le démarrage | Réservé à la 4.12 et suivantes | Retirer la variable |
