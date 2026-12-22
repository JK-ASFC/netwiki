---
title: Blocky
description: Blocky — proxy DNS filtrant léger en Go, sans interface web, configuré en YAML (amonts chiffrés, groupes de listes par client, mise en cache et préchargement, mappage DNS personnalisé, transfert conditionnel, journal des requêtes en base), adapté à Kubernetes et aux déploiements sans état, installation binaire et conteneur, métriques Prometheus et tableau de bord Grafana, API REST.
tags: [blocky, dns filtrant, yaml, kubernetes, prometheus, doh]
icon: shield-check
verifie: 2026-12-22
version_testee: Blocky 0.38.0
source: https://0xerr0r.github.io/blocky/latest/configuration/
---

**Blocky** (Apache 2.0) est un **proxy DNS filtrant sans interface** : toute la configuration est dans un fichier YAML, ce qui le rend idéal pour l'infrastructure en code, Kubernetes et la haute disponibilité (plusieurs instances identiques, état partagé possible par Redis). Les statistiques passent par **Prometheus** et [[03-grafana/01-presentation-installation|Grafana]].

## Installation

```bash
docker run -d --name blocky -p 53:53/udp -p 53:53/tcp -p 4000:4000 -v /etc/blocky/config.yml:/app/config.yml spx01/blocky
# ou binaire des Releases GitHub (Linux, Windows, macOS, FreeBSD) avec un service systemd
```

## Configuration

```yaml /etc/blocky/config.yml
upstreams:
  groups:
    default:
      - https://dns.quad9.net/dns-query
      - tcp-tls:dns.adguard-dns.com:853
conditional:
  mapping:
    corp.exemple.fr: 10.0.10.11,10.0.10.12
    20.0.10.in-addr.arpa: 10.0.10.11
customDNS:
  mapping:
    wiki.corp.exemple.fr: 10.0.20.30
blocking:
  denylists:
    publicite:
      - https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts
    malveillant:
      - https://urlhaus.abuse.ch/downloads/hostfile/
  allowlists:
    publicite:
      - |
        site-metier.example
  clientGroupsBlock:
    default: [publicite, malveillant]
    10.0.50.0/24: [malveillant]           # réseau d'invités : uniquement les domaines malveillants
caching:
  minTime: 5m
  prefetching: true
ports:
  dns: 53
  http: 4000
prometheus:
  enable: true
queryLog:
  type: csv
  target: /var/log/blocky
  logRetentionDays: 7
```

Les clés ont changé au fil des versions (`blackLists` est devenu `denylists`) : contrôlez le fichier avec `blocky validate --config /etc/blocky/config.yml` avant chaque redémarrage. `--config` accepte aussi un dossier, dont les fichiers YAML sont fusionnés.

### Choix des amonts et du blocage

| Réglage | Valeurs |
| --- | --- |
| `upstreams.strategy` | `parallel_best` (défaut : deux serveurs interrogés, le plus rapide gagne), `random` (un seul serveur, plus discret), `strict` (dans l'ordre) |
| `upstreams.init.strategy`, `blocking.loading.strategy` | `blocking` (défaut), `failOnError` (refuse de démarrer si une liste ou un amont échoue), `fast` (répond tout de suite, charge en arrière-plan) |
| `blocking.blockType` | `zeroIP` (défaut, répond 0.0.0.0), `nxDomain`, `refused`, ou des adresses IP |
| `queryLog.type` | `csv`, `csv-client`, `sqlite`, `mysql`, `postgresql`, `timescale`, `console`, `dnstap`, `none` |

### Bloquer selon l'horaire

```yaml
blocking:
  denylists:
    reseaux-sociaux: [https://listes.corp.exemple.fr/sociaux.txt]
  schedules:
    bureau: { weekdays: [mon, tue, wed, thu, fri], start: "08:00", end: "18:00" }
  listSchedules:
    reseaux-sociaux: [bureau]                 # sans horaire associé, une liste est toujours active
  clientGroupsBlock:
    default: [publicite, malveillant, reseaux-sociaux]
```

L'heure est celle du serveur. Un horaire de `22:00` à `06:00` passe minuit.

### Haute disponibilité

Lancez deux instances avec le même fichier et annoncez les deux adresses par DHCP. Avec **Redis**, elles partagent le cache et l'état du blocage (une désactivation temporaire s'applique partout) :

```yaml
redis:
  address: redis.corp.exemple.fr:6379
  password: file:/run/secrets/redis        # secret lu dans un fichier
  required: false                          # Blocky démarre même si Redis est absent
```

## Exploitation

```bash
curl -s http://localhost:4000/api/blocking/status
curl -s -X POST http://localhost:4000/api/lists/refresh
curl -s http://localhost:4000/metrics | grep blocky_query_total | head
dig @localhost wiki.corp.exemple.fr +short
```

### Ligne de commande

```bash
blocky query www.exemple.fr --type AAAA                     # réponse, et raison (cache, blocage, amont)
blocky blocking status
blocky blocking disable --duration 10m --groups publicite    # pause temporaire
blocky blocking enable
blocky lists refresh
blocky cache flush
blocky healthcheck                                           # code de sortie utile pour Docker ou Kubernetes
```

Les sous-commandes passent par l'API HTTP : `ports.http` doit être défini. Depuis une autre machine, ajouter `--apiHost` et `--apiPort`. Cette API n'a pas d'authentification : réservez le port 4000 au réseau d'administration.

Commandes : [[90-aide-memoire|aide-mémoire]].
