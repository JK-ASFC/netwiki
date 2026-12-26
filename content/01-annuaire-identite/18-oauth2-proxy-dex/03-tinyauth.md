---
title: Tinyauth
description: Tinyauth — page de connexion légère devant les applications web : Docker avec Traefik, Nginx ou Caddy, comptes locaux, TOTP, LDAP, OAuth, règles par application, serveur OpenID Connect, sécurité et dépannage.
tags: [tinyauth, forward auth, traefik, nginx, caddy, totp, oidc, homelab]
icon: log-in
verifie: 2026-12-25
version_testee: Tinyauth 5.2.0
source: https://tinyauth.app/docs/getting-started
---

**Tinyauth** (AGPLv3) ajoute une page de connexion devant des applications qui n'en ont pas. Le proxy inverse lui demande si chaque requête est autorisée. Tout se règle par variables d'environnement.

Ses auteurs le destinent aux homelabs et au partage avec des proches, pas à la production. Pour une entreprise, voyez [[06-authelia/01-presentation-configuration|Authelia]] ou [[13-authentik/01-presentation-installation|Authentik]].

## Créer un compte

```bash
docker run -i -t --rm ghcr.io/tinyauthapp/tinyauth:v5 user create --interactive
```

La commande affiche `utilisateur:empreinte`. Pour un fichier Compose, choisissez le format Docker : chaque `$` de l'empreinte est alors doublé. Séparez plusieurs comptes par des virgules.

## Installation avec Traefik

Tinyauth et les applications doivent être sur des sous-domaines du même domaine : le cookie posé par `auth.corp.exemple.fr` vaut pour `.corp.exemple.fr`.

```yaml compose.yaml
services:
  tinyauth:
    image: ghcr.io/tinyauthapp/tinyauth:v5
    restart: unless-stopped
    environment:
      TINYAUTH_APPURL: https://auth.corp.exemple.fr
      TINYAUTH_AUTH_USERSFILE: /run/secrets/comptes
      TINYAUTH_AUTH_SECURECOOKIE: "true"
      TINYAUTH_AUTH_TRUSTEDPROXIES: 172.18.0.0/16
      TINYAUTH_AUTH_ACLS_POLICY: deny
      TINYAUTH_APPS_WHOAMI_USERS_ALLOW: jean
    secrets:
      - comptes
    volumes:
      - ./data:/data
    labels:
      traefik.enable: "true"
      traefik.http.routers.tinyauth.rule: Host(`auth.corp.exemple.fr`)
      traefik.http.middlewares.tinyauth.forwardauth.address: http://tinyauth:3000/api/auth/traefik

  whoami:
    image: traefik/whoami:latest
    labels:
      traefik.enable: "true"
      traefik.http.routers.whoami.rule: Host(`whoami.corp.exemple.fr`)
      traefik.http.routers.whoami.middlewares: tinyauth

secrets:
  comptes:
    file: ./comptes
```

Dans le fichier `comptes`, l'empreinte s'écrit telle quelle, avec des `$` simples. Remplacez `172.18.0.0/16` par le réseau de votre proxy. Ajoutez vos étiquettes TLS habituelles, voir [[07-proxy-cache/04-traefik/01-presentation-installation|Traefik]].

## Autres proxys

| Proxy | Adresse à interroger |
| --- | --- |
| Traefik | `http://tinyauth:3000/api/auth/traefik` |
| Caddy | `forward_auth tinyauth:3000` avec `uri /api/auth/caddy` |
| Nginx, Nginx Proxy Manager | `http://tinyauth:3000/api/auth/nginx` |

Avec Nginx, le [guide officiel](https://tinyauth.app/docs/guides/nginx-proxy-manager) donne le bloc `auth_request` complet. Reprenez-le tel quel, car il évolue pour des raisons de sécurité.

## Règles par application

L'identifiant de l'application est comparé au sous-domaine demandé : `TINYAUTH_APPS_WHOAMI_…` vise `whoami.corp.exemple.fr`. Pour un autre nom, précisez `TINYAUTH_APPS_NOM_CONFIG_DOMAIN`.

| Variable | Effet |
| --- | --- |
| `…_USERS_ALLOW`, `…_USERS_BLOCK` | Comptes autorisés ou refusés |
| `…_LDAP_GROUPS`, `…_OAUTH_GROUPS` | Groupes exigés |
| `…_IP_ALLOW`, `…_IP_BLOCK` | Adresses ou réseaux |
| `…_IP_BYPASS` | Adresses dispensées de connexion |
| `…_PATH_ALLOW` | Chemins sans connexion (expression régulière) |

> [!warning] La politique par défaut autorise tout compte connecté
> Avec `allow`, une application sans règle accepte tous les comptes. Mettez `TINYAUTH_AUTH_ACLS_POLICY=deny` pour exiger une autorisation explicite. Le proxy doit aussi fixer lui-même `X-Forwarded-Host`, et Tinyauth ne doit être joignable que par lui : sinon, un en-tête falsifié contourne les règles.

## LDAP, OAuth et OpenID Connect

Avec [[22-lldap-glauth/01-lldap|LLDAP]], utilisez un compte en lecture seule :

```bash .env
TINYAUTH_LDAP_ADDRESS=ldap://lldap:3890
TINYAUTH_LDAP_BINDDN=uid=svc-lecture,ou=people,dc=corp,dc=exemple,dc=fr
TINYAUTH_LDAP_BINDPASSWORDFILE=/run/secrets/ldap
TINYAUTH_LDAP_BASEDN=dc=corp,dc=exemple,dc=fr
TINYAUTH_LDAP_SEARCHFILTER=(uid=%s)
```

Tinyauth accepte aussi une connexion par un fournisseur OAuth, par exemple [[23-pocket-id/01-presentation-installation|Pocket ID]]. Limitez alors les adresses avec `TINYAUTH_OAUTH_WHITELIST` : sinon, tout compte du fournisseur est accepté.

Il peut enfin servir de fournisseur OpenID Connect. Créez un client avec `tinyauth oidc create grafana`, puis indiquez l'adresse de retour dans `TINYAUTH_OIDC_CLIENTS_GRAFANA_TRUSTEDREDIRECTURIS`. HTTPS est alors obligatoire, et `/data` doit être conservé.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Mot de passe toujours refusé avec Compose | `$` non doublés dans `TINYAUTH_AUTH_USERS` | Doubler les `$`, ou utiliser un fichier de comptes |
| Connexion en boucle | Domaines sans parent commun, ou nom de DNS dynamique utilisé directement | Placer Tinyauth et les applications sur des sous-domaines |
| Page « non autorisé » (403) | Une règle ou la politique `deny` refuse le compte | Vérifier `…_USERS_ALLOW` et les journaux |
| Les règles par adresse sont ignorées | Proxy non déclaré | Renseigner `TINYAUTH_AUTH_TRUSTEDPROXIES` |
| Compte bloqué | 3 échecs par défaut | Attendre 5 minutes (`TINYAUTH_AUTH_LOGINTIMEOUT`) |

Tinyauth envoie une statistique anonyme de version toutes les 12 heures. `TINYAUTH_ANALYTICS_ENABLED=false` la désactive.
