---
title: Kong Gateway (OSS)
description: Kong Gateway open source — passerelle d'API sur NGINX/OpenResty : notions (services, routes, upstreams et targets, consommateurs, greffons), modes (base PostgreSQL, sans base déclaratif DB-less, hybride), installation Docker, paquets Linux, Kubernetes (Kong Ingress Controller), fichier kong.yml, greffons courants (key-auth, jwt, oauth2, acl, rate-limiting, cors, request-transformer, prometheus), API d'administration (port 8001), Kong Manager OSS (8002), decK, sécurité de l'administration, sauvegarde, mise à jour, dépannage et état des versions libres.
tags: [kong, api gateway, passerelle api, openresty, rate limiting, deck, kubernetes]
icon: info
verifie: 2026-12-25
version_testee: Kong Gateway 3.9
source: https://developer.konghq.com/gateway/
---

**Kong** est la passerelle d'API la plus répandue : bâtie sur [[12-openresty/01-presentation-installation|OpenResty]], elle place devant vos services l'**authentification**, la **limitation de débit**, la transformation, la journalisation et la supervision, sous forme de **greffons** activés par service, route ou consommateur.

| Objet | Rôle |
| --- | --- |
| **Service** | API amont (URL) |
| **Route** | Règle d'entrée (chemins, hôtes, méthodes) vers un service |
| Upstream / Target | Répartition de charge et contrôles de santé entre plusieurs instances |
| **Consumer** | Client de l'API (application, partenaire) avec ses identifiants |
| **Plugin** | Fonction appliquée globalement, par service, route ou consommateur |

> [!WARNING]
> Les versions libres s'arrêtent à la branche **3.9**, qui ne reçoit plus que des correctifs. Les versions suivantes (3.10 et plus) ne sortent qu'en édition Enterprise, dont le mode gratuit sans licence est annoncé comme déprécié. Pour un nouveau projet entièrement libre, comparez avec [[02-apisix|Apache APISIX]].

## Installation sans base (DB-less, Docker)

```yaml
# kong.yml — configuration déclarative
_format_version: "3.0"
services:
  - name: api-commandes
    url: http://10.0.20.10:8080
    routes:
      - name: commandes
        paths: ["/commandes"]
    plugins:
      - name: key-auth
        config: { hide_credentials: true }   # ne pas transmettre la clé au service
      - name: rate-limiting
        config: { minute: 60, policy: local }
consumers:
  - username: appli-mobile
    keyauth_credentials:
      - key: cle-appli-mobile-2026
plugins:
  - name: prometheus
```

```bash
docker run --rm -v "$PWD/kong.yml:/kong/kong.yml:ro" kong:3.9 kong config parse /kong/kong.yml    # vérifier la syntaxe
docker run -d --name kong \
  -e KONG_DATABASE=off -e KONG_DECLARATIVE_CONFIG=/kong/kong.yml \
  -e KONG_PROXY_LISTEN="0.0.0.0:8000, 0.0.0.0:8443 ssl" \
  -e KONG_ADMIN_LISTEN="0.0.0.0:8001" -e KONG_ADMIN_GUI_LISTEN="0.0.0.0:8002" \
  -v "$PWD/kong.yml:/kong/kong.yml:ro" \
  -p 8000:8000 -p 8443:8443 -p 127.0.0.1:8001:8001 -p 127.0.0.1:8002:8002 kong:3.9
curl -i http://localhost:8000/commandes -H "apikey: cle-appli-mobile-2026"
```

Sans base, l'API d'administration est en **lecture seule** : `POST /services` renvoie `405`. Pour changer la configuration, modifiez `kong.yml` puis rechargez-le sans coupure :

```bash
curl -s -X POST http://localhost:8001/config -F config=@kong.yml
```

Chaque nœud a sa propre copie : il faut recharger tous les nœuds. Avec `policy: local`, chaque nœud compte aussi ses requêtes de son côté ; à plusieurs nœuds, utilisez `policy: redis`.

## Installation avec PostgreSQL

La configuration devient modifiable à chaud par l'API, Kong Manager ou decK.

```bash
docker network create kong-net
docker run -d --name kong-db --network kong-net -v kong-db:/var/lib/postgresql/data \
  -e POSTGRES_USER=kong -e POSTGRES_DB=kong -e POSTGRES_PASSWORD="$KONG_DB_PASS" postgres:16

# Créer les tables, une seule fois
docker run --rm --network kong-net -e KONG_DATABASE=postgres -e KONG_PG_HOST=kong-db \
  -e KONG_PG_USER=kong -e KONG_PG_PASSWORD="$KONG_DB_PASS" kong:3.9 kong migrations bootstrap

docker run -d --name kong --network kong-net -e KONG_DATABASE=postgres -e KONG_PG_HOST=kong-db \
  -e KONG_PG_USER=kong -e KONG_PG_PASSWORD="$KONG_DB_PASS" \
  -e KONG_ADMIN_LISTEN="0.0.0.0:8001" -e KONG_ADMIN_GUI_LISTEN="0.0.0.0:8002" \
  -p 8000:8000 -p 8443:8443 -p 127.0.0.1:8001:8001 -p 127.0.0.1:8002:8002 kong:3.9
```

Kubernetes : **Kong Ingress Controller** (CRD `KongPlugin`, ressources Ingress ou Gateway API).

## API d'administration

Les commandes de création ci-dessous demandent une installation avec base.

```bash
curl -s localhost:8001/status | jq .
curl -s -X POST localhost:8001/services --data name=api-stock --data url=http://10.0.20.11:8080
curl -s -X POST localhost:8001/services/api-stock/routes --data 'paths[]=/stock' --data name=stock
curl -s -X POST localhost:8001/services/api-stock/plugins --data name=rate-limiting --data config.minute=120
curl -s localhost:8001/routes | jq '.data[] | {name, paths}'
```

### Catalogue de greffons

| Catégorie | Greffons |
| --- | --- |
| Authentification | `key-auth`, `basic-auth`, `hmac-auth`, `jwt`, `oauth2`, `ldap-auth`, `session` ; `openid-connect` et `mtls-auth` en Enterprise seulement |
| Sécurité | `acl`, `cors`, `ip-restriction`, `bot-detection`, `request-size-limiting` |
| Trafic | `rate-limiting`, `response-ratelimiting`, `request-termination`, `proxy-cache`, `request-transformer`, `response-transformer`, `correlation-id` |
| Observabilité | `prometheus`, `http-log`, `file-log`, `tcp-log`, `syslog`, `datadog`, `zipkin`, `opentelemetry` |
| Sans serveur / divers | `pre-function`, `post-function`, `aws-lambda`, `azure-functions`, `grpc-gateway`, `grpc-web`, `acme` (certificats Let's Encrypt) |

L'ordre d'exécution des greffons est fixé par leur priorité ; un même greffon peut être posé globalement puis affiné par service, route ou consommateur (le plus spécifique gagne). Greffons sur mesure en **Lua** ou, via le *plugin server*, en Go/Python/JS.

> [!WARNING]
> L'API d'administration donne le contrôle total de la passerelle : ne l'exposez **jamais** publiquement (écoute sur `127.0.0.1` ou réseau d'administration, filtrage, ou greffon d'authentification devant elle).

## decK : la configuration dans Git

**decK** compare un fichier à la configuration en place, puis applique la différence. Il a besoin d'une installation **avec base** ; en mode DB-less, utilisez `POST /config`.

```bash
deck gateway ping                        # joindre l'API d'administration (http://localhost:8001 par défaut)
deck gateway dump -o kong.yml            # exporter la configuration
deck file validate kong.yml              # contrôle hors ligne
deck gateway validate kong.yml           # contrôle par l'API d'administration
deck gateway diff kong.yml               # voir ce qui va changer
deck gateway sync kong.yml               # appliquer
```

> [!WARNING]
> `deck gateway sync` **supprime** ce qui n'est pas dans le fichier. Lancez toujours `diff` avant. `deck gateway apply` ajoute et modifie sans rien supprimer.

## Sauvegarde et mise à jour

```bash
docker exec kong-db pg_dump -U kong -d kong -F c > kong-$(date +%F).dump      # sauvegarde de référence
deck gateway dump -o kong-$(date +%F).yml                                     # copie lisible, en complément
```

Une migration de base ne se défait pas : sauvegardez avant. Ensuite :

1. Lire les changements incompatibles de la version visée.
2. Arrêter les modifications de configuration et les anciens nœuds.
3. Avec la nouvelle image, lancer `kong migrations up`, puis `kong migrations finish`.
4. Démarrer les nouveaux nœuds et contrôler `curl -s localhost:8001/status`.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| `no Route matched with those values` | Aucune route pour ce chemin, cet hôte ou cette méthode | Vérifier `curl -s localhost:8001/routes` ; tester avec l'en-tête `Host` attendu |
| Le service reçoit un chemin inattendu | `strip_path` retire le préfixe de la route (actif par défaut) | Mettre `strip_path: false` sur la route |
| `No API key found in request` | Clé absente ou envoyée sous un autre nom | En-tête `apikey`, ou régler `key_names` |
| `405` sur l'API d'administration | Mode DB-less | Passer par `kong.yml` et `POST /config` |
| Kong ne démarre pas, base non initialisée | Migrations non faites | `kong migrations bootstrap` ou `kong migrations up` |
| `502` ou `503` | Service injoignable, ou toutes les cibles en mauvaise santé | Tester depuis le conteneur ; `curl -s localhost:8001/upstreams/<NOM>/health` |

Interface : [[03-interface-graphique|interfaces graphiques]] · commandes : [[90-aide-memoire|aide-mémoire]].
