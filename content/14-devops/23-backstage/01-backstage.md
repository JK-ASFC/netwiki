---
title: Backstage
description: Créer un portail développeurs avec Backstage — prérequis, création de l'application, PostgreSQL, catalogue, image Docker, mises à jour et dépannage.
tags: [backstage, portail développeurs, catalogue, cncf]
icon: layout-dashboard
source: https://github.com/backstage/backstage/tree/master/docs
---

**Backstage** est un cadre pour bâtir un **portail interne** : catalogue des services et de leurs responsables, modèles pour créer un projet, documentation à côté du code. Créé par Spotify, il fait partie de la CNCF.

> [!WARNING] Ce n'est pas un logiciel prêt à l'emploi
> On génère une application Node.js que l'on **maintient soi-même** : mises à jour fréquentes, greffons à choisir, connexion à configurer. Il faut du temps de développeur. Pour une petite équipe, une page de documentation suffit souvent.

> [!NOTE] Fiche écrite d'après la documentation
> Les commandes viennent de la documentation de la version 1.58. Elles n'ont pas été rejouées pour cette fiche.

## Prérequis

- Linux, macOS ou WSL, 6 Gio de mémoire et 20 Gio de disque.
- Node.js **24 ou 26**, Yarn, Docker, Git, `make` et `build-essential`.
- Ports 3000 (interface) et 7007 (serveur).

## Créer l'application

```bash
npx @backstage/create-app@latest
cd mon-portail
yarn start
```

L'assistant demande le nom, ici `mon-portail`. Lancer `yarn start` sans être root. La page s'ouvre sur `http://localhost:3000`.

| Fichier | Rôle |
| --- | --- |
| `app-config.yaml` | Configuration principale |
| `catalog-info.yaml` | Description de l'application dans le catalogue |
| `packages/app` | Interface |
| `packages/backend` | Serveur |

## Utiliser PostgreSQL

La base de développement est **vidée à chaque démarrage**. Pour garder les données, dans `app-config.yaml` :

```yaml
backend:
  database:
    client: pg
    connection:
      host: ${POSTGRES_HOST}
      port: ${POSTGRES_PORT}
      user: ${POSTGRES_USER}
      password: ${POSTGRES_PASSWORD}
```

Les valeurs sont lues dans les variables d'environnement.

## Remplir le catalogue

Chaque dépôt décrit son service dans un fichier `catalog-info.yaml` :

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: boutique-web
  description: Site de vente
  tags: [java]
spec:
  type: website
  lifecycle: production
  owner: equipe-boutique
```

Déclarer ensuite son adresse :

```yaml
catalog:
  locations:
    - type: url
      target: https://github.com/exemple/boutique/blob/main/catalog-info.yaml
```

Le type `file` sert aux essais locaux, pas à la production. Deux fichiers portant le même nom : un seul est gardé.

## Régler la connexion

L'accès *invité* sert au développement. Avant d'ouvrir le portail, configurer un vrai fournisseur (GitHub, GitLab, OIDC…), par exemple [[01-annuaire-identite/05-keycloak/01-presentation-installation|Keycloak]].

## Construire l'image

Avec la même version de Node.js que l'image de base :

```bash
yarn install --immutable
yarn tsc
yarn build:backend
docker image build . -f packages/backend/Dockerfile --tag backstage
docker run -it -p 7007:7007 backstage
```

En production, le serveur livre aussi l'interface, sur le port 7007.

## Mettre à jour

```bash
yarn backstage-cli versions:bump
```

Lire les notes de version, puis reporter les changements du modèle d'application. Mieux vaut le faire souvent et par petits pas.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Échec d'installation de modules natifs | Outils de compilation absents | Installer `make` et `build-essential` |
| Erreur de module natif dans le conteneur | Version de Node.js différente de l'image | Construire avec la même version |
| Données perdues au redémarrage | Base de développement | Passer à PostgreSQL |
| Service absent du catalogue | Erreur dans `catalog-info.yaml` | Lire les journaux du serveur, qui signalent le fichier |
| « Permission denied » à l'extraction pendant la construction | BuildKit désactivé | `DOCKER_BUILDKIT=1` |
