---
title: Pocket ID — aide-mémoire des commandes
description: Commandes Pocket ID : santé, lien de connexion unique, export et import, rotation des clés, découverte OIDC.
tags: [aide-mémoire, pocket id, oidc, passkey]
icon: terminal
---

Explications : [[01-presentation-installation|Pocket ID]].

Avec Docker, préfixez par `docker compose exec pocket-id /app/`. L'image n'a pas de shell. Avec le binaire, placez-vous dans le dossier qui contient `.env`.

```bash
pocket-id version
pocket-id healthcheck --verbose
pocket-id one-time-access-token jean                # lien de connexion, valable une heure
pocket-id export --path pocket-id-export.zip        # possible pendant le service
```

Service arrêté :

```bash
docker compose stop pocket-id
docker compose run --rm pocket-id /app/pocket-id key-rotate --alg ES256          # clés de signature
docker compose run --rm pocket-id /app/pocket-id key-rotate --discard-old-keys   # après une fuite
docker compose run --rm pocket-id /app/pocket-id encryption-key-rotate --new-key "$NOUVELLE_CLE"
docker compose up -d pocket-id
```

Après `encryption-key-rotate`, remplacez `ENCRYPTION_KEY` dans `.env` **avant** de redémarrer. Seule la nouvelle clé déchiffre alors les données.

```bash
curl -s https://id.corp.exemple.fr/.well-known/openid-configuration | jq '{issuer, authorization_endpoint, token_endpoint, userinfo_endpoint}'
```
