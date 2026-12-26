---
title: Unleash
description: Héberger Unleash avec Docker et PostgreSQL — créer un interrupteur, l'activer pour une part des utilisateurs, l'utiliser dans le code, gérer les jetons et sauvegarder.
tags: [unleash, feature flags, déploiement progressif, docker]
icon: toggle-right
verifie: 2026-12-26
version_testee: Unleash 8.4.0
source: https://github.com/Unleash/unleash
---

**Unleash** gère des **interrupteurs de fonctions** (*feature flags*). On livre le code éteint, puis on l'active pour 5 %, 25 %, 100 % des utilisateurs depuis une page web. En cas de problème, on l'éteint **sans redéployer**. Le serveur est sous licence AGPL 3 ; certaines fonctions sont réservées à l'édition Enterprise.

## Installer

Il faut PostgreSQL. Fichier `compose.yaml` :

```yaml
services:
  unleash:
    image: unleashorg/unleash-server:8.4.0
    restart: unless-stopped
    ports: ["127.0.0.1:4242:4242"]
    environment:
      DATABASE_URL: postgres://unleash:${MDP_BASE}@base/unleash
      DATABASE_SSL: "false"
      UNLEASH_URL: https://unleash.corp.exemple.fr
      UNLEASH_DEFAULT_ADMIN_USERNAME: admin
      UNLEASH_DEFAULT_ADMIN_PASSWORD: ${MDP_ADMIN}
    depends_on:
      base:
        condition: service_healthy
  base:
    image: postgres:17-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: unleash
      POSTGRES_PASSWORD: ${MDP_BASE}
      POSTGRES_DB: unleash
    volumes: ["base:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD", "pg_isready", "--username=unleash"]
      interval: 5s
      retries: 10
volumes:
  base: {}
```

Placer `MDP_BASE` et `MDP_ADMIN` dans un fichier `.env`, puis :

```bash
docker compose up -d
curl http://localhost:4242/health
```

> [!WARNING] Compte par défaut
> Sans les deux variables `UNLEASH_DEFAULT_ADMIN_…`, le compte est `admin` avec le mot de passe public `unleash4all`. Elles ne servent qu'au **premier** démarrage. Mettre un proxy HTTPS devant.

## Créer un interrupteur

1. Dans le projet, créer l'interrupteur `nouveau-panier`, de type *release*.
2. Choisir l'environnement `development` ou `production`.
3. Ajouter une stratégie de déploiement progressif à 25 %.
4. Activer l'environnement.

La répartition est **stable** : un même utilisateur garde toujours le même résultat, tant que le code transmet son identifiant.

## Jetons

| Type | Usage |
| --- | --- |
| *Backend* | Serveurs : reçoit toutes les règles, à garder secret |
| *Frontend* | Navigateur et mobile : ne reçoit que le résultat |

Un jeton vaut pour un seul environnement. Vérifier ce que reçoit un serveur :

```bash
curl -H "Authorization: $UNLEASH_JETON" http://localhost:4242/api/client/features
```

## Utiliser dans le code

Exemple avec Node.js, après `npm install unleash-client` :

```javascript
import { startUnleash } from 'unleash-client';

const unleash = await startUnleash({
  url: 'https://unleash.corp.exemple.fr/api/',
  appName: 'boutique',
  customHeaders: { Authorization: process.env.UNLEASH_JETON },
});

if (unleash.isEnabled('nouveau-panier', { userId: 'client-42' })) {
  console.log('nouveau panier');
} else {
  console.log('ancien panier');
}
```

La bibliothèque télécharge les règles et décide **sur place** : pas d'appel réseau à chaque question. Prévoir toujours l'ancien chemin, et retirer du code les interrupteurs devenus inutiles.

## Sauvegarder et mettre à jour

Tout est dans PostgreSQL :

```bash
docker compose exec -T base pg_dump -U unleash unleash > unleash.sql
```

Pour mettre à jour, sauvegarder, changer la version de l'image, puis `docker compose up -d`. La base est adaptée au démarrage.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| « This endpoint requires an API token » (401) | Jeton absent ou faux | Vérifier l'en-tête `Authorization` |
| Fonction toujours éteinte | Mauvais environnement, ou environnement non activé | Comparer le jeton et l'environnement |
| Résultat différent à chaque visite | `userId` non transmis | Donner un identifiant stable |
| Erreur de connexion à la base au démarrage | Chiffrement exigé par défaut | `DATABASE_SSL: "false"` sur un réseau Docker privé |
