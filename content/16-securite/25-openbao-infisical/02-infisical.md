---
title: Infisical
description: Infisical (MIT pour le cœur, éditions commerciales) — plate-forme de gestion des secrets orientée équipes de développement et CI/CD : projets, environnements (dev, recette, prod), dossiers, versions et retour arrière, références de secrets, rotation, secrets dynamiques (éditions payantes), contrôle d'accès, journaux d'audit, auto-hébergement (Docker Compose, Helm, PostgreSQL et Redis), CLI infisical (login, run, export), SDK, intégrations (GitHub Actions, GitLab CI, Kubernetes Operator, Ansible, Terraform) et comparaison avec OpenBao/Vault.
tags: [infisical, secrets, ci/cd, développeurs, kubernetes, gitops]
icon: info
---

**Infisical** vise les **équipes applicatives** : une interface claire pour ranger les secrets par **projet** et **environnement**, une CLI qui injecte les variables au lancement (`infisical run -- npm start`), et des intégrations prêtes pour la CI et Kubernetes. [[01-openbao|OpenBao]]/Vault reste plus adapté aux besoins d'infrastructure avancés (PKI, chiffrement en tant que service, secrets dynamiques de bases).

## Auto-hébergement

```bash
curl -o docker-compose.prod.yml https://raw.githubusercontent.com/Infisical/infisical/main/docker-compose.prod.yml
curl -o .env https://raw.githubusercontent.com/Infisical/infisical/main/.env.example
# Renseigner ENCRYPTION_KEY, AUTH_SECRET (openssl rand), SITE_URL, connexion PostgreSQL et Redis, SMTP
docker compose -f docker-compose.prod.yml up -d       # interface http://<hôte>:80
# Kubernetes : chart Helm infisical-standalone
```

## CLI et intégrations

```bash
# CLI : brew install infisical/get-cli/infisical ; winget install infisical ; paquets .deb/.rpm
infisical login --domain https://secrets.corp.exemple.fr
infisical init                                   # associe le dossier au projet (fichier .infisical.yaml)
infisical run --env=prod -- ./demarrer.sh        # secrets injectés en variables d'environnement
infisical export --env=dev --format=dotenv > .env.local
infisical secrets set API_CLE=valeur --env=dev
```

- **CI** : identité machine (*Machine Identity*, authentification universelle) ; actions GitHub et GitLab.
- **Kubernetes** : **Infisical Operator** (synchronise vers des Secret) ou External Secrets Operator.
- Contrôle d'accès par projet et environnement ; journal d'audit (rétention selon l'édition).

### Avant le premier démarrage

Le fichier `.env` d'exemple contient des valeurs **publiques** : les remplacer toutes avant de lancer les conteneurs.

| Variable | Valeur |
| --- | --- |
| `ENCRYPTION_KEY` | `openssl rand -base64 32` à partir de la version 0.167.18, `openssl rand -hex 16` pour une image plus ancienne ; chiffre tous les secrets |
| `AUTH_SECRET` | `openssl rand -base64 32` ; signe les sessions |
| `POSTGRES_PASSWORD` | Mot de passe en hexadécimal (`openssl rand -hex 24`) : un `/` casserait `DB_CONNECTION_URI` |
| `DB_CONNECTION_URI`, `REDIS_URL` | Connexions PostgreSQL et Redis |
| `SITE_URL` | Adresse publique, en HTTPS derrière un proxy inverse |

`chmod 600 .env` protège le fichier.

> [!WARNING]
> Sans `ENCRYPTION_KEY`, une sauvegarde de la base est **indéchiffrable**. Conservez cette clé hors du serveur, séparément des sauvegardes.

## Machines et CI

Pour un serveur ou un pipeline, utiliser une **identité machine** plutôt qu'un compte personnel :

```bash
export INFISICAL_DOMAIN=https://secrets.corp.exemple.fr
export INFISICAL_UNIVERSAL_AUTH_CLIENT_ID="$ID_CLIENT"
export INFISICAL_UNIVERSAL_AUTH_CLIENT_SECRET="$SECRET_CLIENT"      # variables masquées de la CI
export INFISICAL_TOKEN=$(infisical login --method=universal-auth --silent --plain)
infisical run --projectId="$PROJET" --env=prod --path=/backend -- ./deployer.sh
```

`--method` accepte aussi `kubernetes`, `aws-iam`, `azure`, `gcp-iam` et `oidc-auth` : la machine prouve son identité sans secret à stocker.

## Options utiles de la CLI

| Commande | Effet |
| --- | --- |
| `infisical run --watch -- <commande>` | Relance l'application quand un secret change |
| `infisical run --prefer-local-env -- <commande>` | Garde la valeur locale si la variable existe déjà |
| `infisical run --recursive -- <commande>` | Inclut les sous-dossiers |
| `infisical secrets get API_CLE --env=prod --plain` | Valeur seule, pour un script |
| `infisical secrets set --file=./valeurs.env --env=dev` | Import depuis un fichier `.env` ou YAML |
| `infisical secrets delete ANCIEN --env=dev --type=shared` | Supprime le secret **partagé** ; sans `--type`, seul le secret personnel est visé |
| `infisical export --env=prod --format=json --output-file=secrets.json` | Formats : `dotenv`, `dotenv-export`, `json`, `csv`, `yaml` |

Sans `--env`, la CLI utilise l'environnement `dev`. Les versions récentes rangent ces commandes sous `infisical secrets-manager` (`infisical secrets-manager run`) ; les formes courtes restent acceptées.

### Chercher des secrets dans un dépôt

```bash
infisical scan --verbose                                   # tout l'historique Git
infisical scan --no-git --source=./config                  # simple dossier
infisical scan git-changes --staged --verbose              # avant un commit
infisical scan install --pre-commit-hook                   # contrôle automatique à chaque commit
infisical scan --report-format=sarif --report-path=fuites.sarif --redact
```

Le code de sortie vaut 1 si une fuite est trouvée, ce qui bloque un pipeline. Un secret déjà poussé doit être **révoqué**, pas seulement effacé.

## Kubernetes

L'opérateur utilise désormais trois ressources `secrets.infisical.com/v1beta1` : `InfisicalConnection` (adresse de l'instance), `InfisicalAuth` (méthode de connexion) et `InfisicalStaticSecret` (secrets à copier, intervalle de rafraîchissement, `Secret` ou `ConfigMap` de destination). L'ancienne ressource `InfisicalSecret` (`v1alpha1`) est **dépréciée** : ne plus l'utiliser pour une nouvelle installation.

## Sauvegarde et mise à jour

```bash
docker compose -f docker-compose.prod.yml exec -T db pg_dump -U infisical infisical > infisical-$(date +%F).sql
nano docker-compose.prod.yml                               # fixer la nouvelle étiquette de l'image
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
docker compose -f docker-compose.prod.yml logs -f          # suivre les migrations de la base
```

Fixer une version précise plutôt que `latest`, et tester la restauration sur une machine à part avec la clé `ENCRYPTION_KEY` conservée.

Interface : [[03-interface-graphique|interfaces graphiques]] · commandes : [[90-aide-memoire|aide-mémoire]] · [[04-reference-commandes|Référence complète des commandes]].
