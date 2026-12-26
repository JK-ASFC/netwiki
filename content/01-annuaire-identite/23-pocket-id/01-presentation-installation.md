---
title: Présentation, installation et utilisation
description: Pocket ID — fournisseur OpenID Connect par passkey : Docker ou binaire, HTTPS, premier administrateur, clients OIDC et groupes, synchronisation LDAP, sauvegarde par export, mise à jour, sécurité et dépannage.
tags: [pocket id, oidc, passkey, webauthn, sso, ldap]
icon: info
verifie: 2026-12-25
version_testee: Pocket ID 3.4.0
source: https://pocket-id.org/docs/setup/installation
---

**Pocket ID** (BSD) est un fournisseur OpenID Connect sans mot de passe : chacun se connecte avec une passkey, c'est-à-dire une empreinte, un visage, un code ou une clé de sécurité. Il convient à un homelab ou à une petite équipe. Pour SAML, plusieurs royaumes ou des parcours avancés, voyez [[05-keycloak/01-presentation-installation|Keycloak]].

| Élément | Valeur |
| --- | --- |
| Port | 1411 |
| Données | `/app/data` (SQLite, fichiers envoyés) ; PostgreSQL possible |
| Cache | `/app/cache`, sans besoin de sauvegarde |

## Avant de commencer

Choisissez l'adresse définitive, par exemple `https://id.corp.exemple.fr`. Les passkeys sont liées à ce nom : si `APP_URL` change plus tard, **toutes** cessent de fonctionner. Un sous-chemin comme `/id` est refusé. HTTPS est obligatoire, sauf sur `localhost`.

## Installation avec Docker

```bash
openssl rand -base64 32          # valeur de ENCRYPTION_KEY
```

```bash .env
APP_URL=https://id.corp.exemple.fr
ENCRYPTION_KEY=coller-la-cle-ici
TRUST_PROXY=172.18.0.0/16
```

```yaml compose.yaml
services:
  pocket-id:
    image: pocketid/pocket-id:v3
    restart: unless-stopped
    env_file: .env
    ports:
      - 127.0.0.1:1411:1411
    volumes:
      - pocket-id-data:/app/data
      - pocket-id-cache:/app/cache
    healthcheck:
      test: ["CMD", "/app/pocket-id", "healthcheck"]
      interval: 1m30s
      timeout: 5s
      retries: 2
      start_period: 10s

volumes:
  pocket-id-data:
  pocket-id-cache:
```

```bash
docker compose up -d
docker compose logs -f pocket-id
```

Copiez `ENCRYPTION_KEY` dans un coffre : sans elle, une sauvegarde est inutilisable. `TRUST_PROXY` désigne l'adresse ou le réseau du proxy ; évitez `true`, qui fait confiance à tout le monde.

Sans Docker, téléchargez le binaire depuis les [versions publiées](https://github.com/pocket-id/pocket-id/releases) et lancez-le depuis le dossier qui contient `.env`. Les dossiers `data` et `cache` sont créés dans le dossier **courant**.

## Proxy inverse

```nginx /etc/nginx/conf.d/pocket-id.conf
server {
    listen 443 ssl;
    server_name id.corp.exemple.fr;

    ssl_certificate     /etc/letsencrypt/live/id.corp.exemple.fr/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/id.corp.exemple.fr/privkey.pem;
    client_max_body_size 10m;

    # API d'administration réservée au réseau interne
    location /api/admin/ {
        allow 10.0.0.0/8;
        deny all;
        proxy_pass http://127.0.0.1:1411;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    location / {
        proxy_pass http://127.0.0.1:1411;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

## Premier administrateur

Ouvrez l'adresse **aussitôt** après le démarrage : tant que le compte n'existe pas, le premier visiteur peut le créer. Ajoutez ensuite votre passkey, puis une **deuxième** sur un autre appareil ou une clé de sécurité.

## Connecter une application

1. Dans **Administration → Clients**, cliquez sur **Add client**.
2. Gardez le type **Confidential** si l'application demande un secret ; prenez **Public** pour une application mobile ou dans le navigateur.
3. Collez l'adresse de retour indiquée par l'application.
4. Copiez le secret, affiché une seule fois, l'identifiant et l'adresse de découverte.
5. Dans l'onglet **Access**, choisissez les groupes autorisés. Un nouveau client ne laisse entrer **personne**.

L'adresse de découverte est `https://id.corp.exemple.fr/.well-known/openid-configuration`. Une application qui ne parle pas OIDC peut passer par [[18-oauth2-proxy-dex/01-oauth2-proxy|OAuth2 Proxy]] ou [[18-oauth2-proxy-dex/03-tinyauth|Tinyauth]].

## Utilisateurs LDAP

Activez **LDAP** dans **Administration → Configuration → Features**, puis remplissez l'onglet **LDAP**. Pocket ID lit les comptes toutes les heures, sans jamais demander les mots de passe de l'annuaire : chacun se connecte avec une passkey. Pour [[22-lldap-glauth/01-lldap|LLDAP]], utilisez `uuid` comme identifiant, `uid` comme nom d'utilisateur et `uid` comme nom de groupe.

Un filtre erroné qui ne renvoie personne désactive tous les comptes synchronisés et supprime leurs groupes : testez-le d'abord avec `ldapsearch`.

## Sauvegarde et restauration

```bash
docker compose run --rm -T pocket-id /app/pocket-id export --path - > pocket-id-export.zip
```

L'export fonctionne pendant le service. Le fichier n'est **pas chiffré** et ne contient pas `ENCRYPTION_KEY`. La restauration remplace toutes les données :

```bash
docker compose stop pocket-id
docker compose run --rm -T pocket-id /app/pocket-id import --yes --path - < pocket-id-export.zip
docker compose up -d pocket-id
```

Le même procédé permet de changer de serveur ou de passer de SQLite à PostgreSQL, avec la même clé.

## Mise à jour

Faites un export, puis `docker compose pull` et `docker compose up -d`. L'étiquette `v3` ne change jamais de version majeure. Le passage de v2 à v3 ne permet aucun retour, sauf en restaurant la sauvegarde : suivez le [guide officiel](https://pocket-id.org/docs/setup/upgrade-to-v3).

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| `ENCRYPTION_KEY must be at least 16 bytes long` | Clé absente ou trop courte | Corriger `.env` |
| `APP_URL must not contain a path` | Sous-chemin dans l'adresse | Donner un sous-domaine à Pocket ID |
| Dossier SQLite non accessible en écriture | Dossier de l'hôte monté | `sudo chown -R 65532:65532 ./data` |
| Le seul administrateur a perdu sa passkey | | `docker compose exec pocket-id /app/pocket-id one-time-access-token jean`, lien valable une heure |
| *The redirect_uri … is not registered for this client* | Adresse de retour différente | Copier celle qu'envoie l'application |
| *You're not allowed to access this service* | Groupe non autorisé | Onglet **Access** du client |
| `Pocket ID must be stopped first` | Commande lancée pendant le service | Arrêter Pocket ID ; après un plantage, attendre 90 secondes |

Pocket ID envoie chaque jour une statistique anonyme ; `ANALYTICS_DISABLED=true` la désactive.
