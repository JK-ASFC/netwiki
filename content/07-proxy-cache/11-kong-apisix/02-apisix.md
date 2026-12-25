---
title: Apache APISIX
description: Apache APISIX — passerelle d'API dynamique de la fondation Apache (OpenResty + etcd) : architecture (plan de données, etcd, API d'administration port 9180), installation Docker Compose, paquets RPM/DEB (repos.apiseven.com), Kubernetes (Helm, APISIX Ingress Controller), mode autonome (apisix.yaml), routes, upstreams, services, consommateurs, greffons (key-auth, jwt-auth, openid-connect, limit-count, limit-req, proxy-rewrite, cors, prometheus), configuration déclarative ADC, tableau de bord intégré, sécurité de la clé d'administration, sauvegarde etcd, mise à jour et dépannage.
tags: [apisix, api gateway, passerelle api, etcd, openresty, kubernetes, apache]
icon: info
verifie: 2026-12-25
version_testee: Apache APISIX 3.21
source: https://apisix.apache.org/docs/apisix/getting-started/README/
---

**Apache APISIX** (Apache 2.0) est une passerelle d'API **entièrement dynamique** : routes, upstreams et greffons sont stockés dans **etcd** et appliqués en quelques millisecondes, sans rechargement. Elle propose plus de 80 greffons (authentification, sécurité, trafic, observabilité) et un mode autonome sans etcd.

## Installation (Docker Compose)

```bash
git clone https://github.com/apache/apisix-docker.git && cd apisix-docker/example
docker compose -p apisix up -d          # APISIX + etcd (+ Prometheus/Grafana d'exemple)
```

> [!WARNING]
> Cet exemple n'est pas fait pour un réseau partagé : il publie l'API d'administration sur toutes les interfaces avec une clé connue de tous. Avant de le lancer, remplacez les clés de `apisix_conf/config.yaml` et écrivez `127.0.0.1:9180:9180/tcp` et `127.0.0.1:9092:9092/tcp` dans `docker-compose.yml`.

### Paquets

```bash
# RHEL, Rocky, Alma 9
sudo dnf install -y dnf-plugins-core && sudo dnf config-manager --set-enabled crb
sudo dnf config-manager --add-repo https://repos.apiseven.com/packages/redhat/apache-apisix.repo
sudo dnf install -y apisix

# Debian 12 (amd64)
sudo apt install -y ca-certificates curl gnupg
curl -fsSL https://repos.apiseven.com/pubkey.gpg | sudo gpg --dearmor -o /usr/share/keyrings/apache-apisix.gpg
echo "deb [signed-by=/usr/share/keyrings/apache-apisix.gpg] https://repos.apiseven.com/packages/debian debian12 main" | sudo tee /etc/apt/sources.list.d/apache-apisix.list
sudo apt update && sudo apt install -y apisix
```

**etcd** s'installe à part, avec authentification et TLS en production. Réglez ensuite `conf/config.yaml`, en n'y mettant que ce qui change :

```yaml
# /usr/local/apisix/conf/config.yaml
deployment:
  role: traditional
  role_traditional:
    config_provider: etcd
  etcd:
    host: ["https://etcd.corp.exemple.fr:2379"]
  admin:
    allow_admin: ["127.0.0.0/24", "10.0.20.0/24"]
    admin_key:
      - name: admin
        key: ${{ADMIN_KEY}}        # lue dans l'environnement
        role: admin                # rôle obligatoire
```

```bash
export ADMIN_KEY="$(openssl rand -hex 32)"
sudo --preserve-env=ADMIN_KEY apisix init
sudo --preserve-env=ADMIN_KEY apisix test
sudo --preserve-env=ADMIN_KEY apisix start
curl -i http://127.0.0.1:9080/              # 404 attendu tant qu'aucune route n'existe
```

### Kubernetes

```bash
helm repo add apisix https://apache.github.io/apisix-helm-chart && helm repo update
helm install apisix apisix/apisix --namespace ingress-apisix --create-namespace
```

L'etcd fourni par le chart sert aux essais ; en production, branchez un etcd géré à part. L'**APISIX Ingress Controller** traduit les ressources Ingress et Gateway API en routes APISIX.

Ports : **9080/9443** (trafic), **9180** (API d'administration), 9091 (métriques Prometheus, sur `127.0.0.1` par défaut).

> [!WARNING]
> Une clé d'administration connue donne le contrôle de la passerelle. Choisissez la vôtre, limitez `allow_admin` aux adresses d'administration et ne mettez jamais la clé dans une URL. Si `key` est vide, APISIX en génère une au démarrage et l'écrit dans `config.yaml`.

## Créer une route

```bash
ADMIN="X-API-KEY: $ADMIN_KEY"
curl -s http://127.0.0.1:9180/apisix/admin/upstreams/commandes -H "$ADMIN" -X PUT -d '{
  "type": "roundrobin",
  "nodes": { "10.0.20.10:8080": 1, "10.0.20.12:8080": 1 },
  "checks": { "active": { "http_path": "/sante", "healthy": { "interval": 5 }, "unhealthy": { "interval": 2, "http_failures": 3 } } }
}'
curl -s http://127.0.0.1:9180/apisix/admin/routes/commandes -H "$ADMIN" -X PUT -d '{
  "uri": "/commandes/*",
  "upstream_id": "commandes",
  "plugins": {
    "key-auth": { "hide_credentials": true },
    "limit-count": { "count": 60, "time_window": 60, "rejected_code": 429 },
    "proxy-rewrite": { "regex_uri": ["^/commandes/(.*)", "/api/v1/$1"] }
  }
}'
curl -s http://127.0.0.1:9180/apisix/admin/consumers -H "$ADMIN" -X PUT -d '{
  "username": "appli_mobile", "plugins": { "key-auth": { "key": "cle-appli-mobile-2026" } }
}'
curl -i http://127.0.0.1:9080/commandes/123 -H "apikey: cle-appli-mobile-2026"
```

`limit-count` compte par nœud (`policy: local`). Avec plusieurs nœuds, la limite réelle est multipliée d'autant : utilisez `"policy": "redis"` et `redis_host` pour un compteur commun.

## Catalogue de greffons (plus de 80)

| Catégorie | Greffons |
| --- | --- |
| Authentification | `key-auth`, `basic-auth`, `jwt-auth`, `hmac-auth`, `openid-connect`, `ldap-auth`, `authz-keycloak`, `opa` |
| Sécurité | `cors`, `ip-restriction`, `ua-restriction`, `csrf`, `referer-restriction`, `consumer-restriction` |
| Trafic | `limit-count`, `limit-req`, `limit-conn`, `proxy-cache`, `request-validation`, `traffic-split` (canari/A-B), `api-breaker` (disjoncteur), `proxy-rewrite`, `response-rewrite` |
| Observabilité | `prometheus`, `skywalking`, `opentelemetry`, `zipkin`, `http-logger`, `kafka-logger`, `syslog`, `datadog` |
| Sans serveur / divers | `serverless-pre-function`/`post-function`, `aws-lambda`, `azure-functions`, `grpc-transcode`, `grpc-web`, `fault-injection`, `mocking` |

Les greffons s'écrivent en **Lua**, ou en Go/Python/Java/JS via les *plugin runners* externes, ou en **WASM** (proxy-wasm). L'ordre d'exécution suit leur priorité.

## Configuration déclarative

### Mode autonome, sans etcd

Dans `conf/config.yaml` : `deployment.role: data_plane` et `deployment.role_data_plane.config_provider: yaml`. Les routes viennent alors de `conf/apisix.yaml`, relu chaque seconde. L'API d'administration n'est pas utilisée.

```yaml
# conf/apisix.yaml
routes:
  - uri: /commandes/*
    upstream:
      type: roundrobin
      nodes:
        "10.0.20.10:8080": 1
#END
```

La dernière ligne `#END` est **obligatoire** : sans elle, APISIX ignore le fichier.

### ADC : la configuration dans Git

```bash
npm install --global @api7/adc
export ADC_BACKEND=apisix ADC_SERVER=http://127.0.0.1:9180 ADC_TOKEN="$ADMIN_KEY"
adc ping
adc dump --with-id -o adc.yaml       # exporter l'existant avec ses identifiants
adc lint -f adc.yaml                 # contrôle hors ligne
adc diff -f adc.yaml                 # voir ce qui va changer
adc sync -f adc.yaml                 # appliquer
```

> [!WARNING]
> `adc sync` **supprime** les ressources absentes du fichier. Lisez toujours le résultat de `adc diff` avant. La prise en charge d'APISIX par ADC est encore signalée comme expérimentale.

## Sauvegarde et mise à jour

Toute la configuration est dans etcd, sous le préfixe `/apisix`. Sauvegardez-la avec `etcdctl snapshot save` et gardez une copie de `conf/config.yaml`.

Avant une mise à jour, lisez les entrées marquées d'un avertissement dans le `CHANGELOG.md`. Par exemple, la version 3.21 :

- refuse une clé d'administration sans `role` (`admin` ou `viewer`) ;
- chiffre autrement les champs sensibles : après réenregistrement, une version plus ancienne ne sait plus les lire. Sauvegardez etcd avant, et n'écrivez rien par l'API pendant une mise à jour nœud par nœud.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| `404 Route Not Found` | Aucune route ne correspond | Lister `/apisix/admin/routes`, vérifier `uri` (`/commandes/*` ne couvre pas `/commandes`), `host`, `methods` |
| `401` sur l'API d'administration | Clé absente ou fausse | En-tête `X-API-KEY` |
| `403` sur l'API d'administration | Adresse non autorisée | Compléter `allow_admin`, puis `apisix reload` |
| `Missing API key in request` (401) | Clé client absente | En-tête `apikey` |
| `502` ou `503` | Service injoignable ou aucun nœud sain | Tester le service depuis le nœud, lire `logs/error.log` |
| Une modification n'est pas prise en compte | etcd injoignable, ou `#END` absent en mode autonome | Lire `logs/error.log`, vérifier etcd |

Interface : [[03-interface-graphique|interfaces graphiques]] · commandes : [[90-aide-memoire|aide-mémoire]].
