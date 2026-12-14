---
title: "fastcgi_cache"
description: "Directive nginx fastcgi_cache (ngx_http_fastcgi_module) — Définit une zone de mémoire partagée utilisée pour le cache. La même zone peut servir à plusieurs endroits. La valeur du paramètre peut contenir des variables (1.7.9). Le paramètre off désactive le…"
tags: [nginx, directive, ngx_http_fastcgi_module]
icon: settings-2
---

| Propriété | Valeur |
| --- | --- |
| **Syntaxe** | `fastcgi_cache zone \| off;` |
| **Valeur par défaut** | `fastcgi_cache off;` |
| **Contexte** | `http`, `server`, `location` |
| **Module** | [[11-modules/02-http/ngx_http_fastcgi_module\|ngx_http_fastcgi_module]] |

## Utilisation

Définit une zone de mémoire partagée utilisée pour le cache. La même zone peut servir à plusieurs endroits. La valeur du paramètre peut contenir des variables (1.7.9). Le paramètre `off` désactive le cache hérité du niveau de configuration précédent.

La zone désignée doit être déclarée dans un bloc `http` avec [[12-directives/fastcgi-cache-path|fastcgi_cache_path]] ; sans cela, la directive est inactive et nginx renvoie l'erreur `no cache name "<zone>"` au démarrage. Les clés en cache sont indexées dans la zone mémoire partagée (`keys_zone`) tandis que les réponses elles-mêmes sont écrites sur disque ; une entrée non consultée pendant la durée `inactive` est supprimée, que soit fraîche ou non.

> [!NOTE]
> `fastcgi_cache` est l'équivalent de [[12-directives/proxy-cache|proxy_cache]] pour le protocole FastCGI : mêmes mécanismes (zones, clés, invalidation conditionnelle par [[12-directives/fastcgi-cache-bypass|fastcgi_cache_bypass]] et [[12-directives/fastcgi-no-cache|fastcgi_no_cache]]) et mêmes directives de mise en cache (`fastcgi_cache_valid`, `fastcgi_cache_use_stale`, `fastcgi_cache_lock`, `fastcgi_cache_background_update`).

## Directives associées

| Directive | Rôle |
| --- | --- |
| [[12-directives/fastcgi-cache-path\|fastcgi_cache_path]] | Déclare la zone de cache (chemin disque, `levels`, `keys_zone`, `max_size`, `inactive`) — contexte `http` uniquement |
| [[12-directives/fastcgi-cache-key\|fastcgi_cache_key]] | Définit la clé de cache (URL, cookies, en-têtes…) |
| [[12-directives/fastcgi-cache-valid\|fastcgi_cache_valid]] | Durée de mise en cache selon le code de réponse |
| [[12-directives/fastcgi-cache-use-stale\|fastcgi_cache_use_stale]] | Autorise l'utilisation d'une réponse en cache périmée (`error`, `updating`, `http_500`…) |
| [[12-directives/fastcgi-cache-lock\|fastcgi_cache_lock]] | Une seule requête alimente un nouvel élément de cache à la fois (cf. [[12-directives/fastcgi-cache-lock-timeout\|fastcgi_cache_lock_timeout]] et [[12-directives/fastcgi-cache-lock-age\|fastcgi_cache_lock_age]]) |
| [[12-directives/fastcgi-cache-background-update\|fastcgi_cache_background_update]] | Met à jour l'entrée expirée en arrière-plan, en continuant de servir le cache périmé (1.11.10) |
| [[12-directives/fastcgi-cache-bypass\|fastcgi_cache_bypass]] | N'unit pas la réponse en cache dans la condition donnée |
| [[12-directives/fastcgi-no-cache\|fastcgi_no_cache]] | N'enregistre pas la réponse en cache dans la condition donnée |
| [[12-directives/fastcgi-cache-purge\|fastcgi_cache_purge]] | Purge d'une entrée de cache via une requête dédiée (version nginx commercial) |
| [[12-directives/fastcgi-store\|fastcgi_store]] / [[12-directives/fastcgi-store-access\|fastcgi_store_access]] | Écrit la réponse sur disque indépendamment du cache |

## Exemple : déclaration de la zone (bloc `http`)

```nginx
http {
    # Une zone de cache par site : niveaux de hiérarchie, zone mémoire
    # partagée pour les clés, taille maximale sur disque, durée d'inactivité
    fastcgi_cache_path /var/cache/nginx/fastcgi levels=1:2
                       keys_zone=fcgi_cache:10m max_size=1g
                       inactive=60m use_temp_path=off;

    # ... includes des serveurs ...
}
```

| Paramètre | Rôle |
| --- | --- |
| `levels=1:2` | Structure l'arborescence en 1 puis 2 caractères du nom de fichier MD5 (`/var/cache/nginx/fastcgi/f/29/2b4c…`) ; évite trop d'entrées dans un même répertoire |
| `keys_zone=fcgi_cache:10m` | Zone mémoire partagée nommée utilisée par [[12-directives/fastcgi-cache\|fastcgi_cache]] ; ~8 000 clés par mégaoctet |
| `max_size=1g` | Taille maximale du cache sur disque ; au-delà, le « gestionnaire de cache » supprime les entrées les moins récemment utilisées |
| `inactive=60m` | Supprime les entrées non consultées depuis 60 minutes, qu'elles soient fraîches ou périmées |

## Exemple : activation dans un `location {}`

```nginx
server {
    listen 443 ssl;
    server_name app.exemple.fr;

    location ~ \.php$ {
        fastcgi_pass        unix:/run/php/php-fpm.sock;
        include             fastcgi_params;

        fastcgi_cache       fcgi_cache;
        fastcgi_cache_key   "$scheme$request_method$host$request_uri";
        fastcgi_cache_valid 200 301 302 10m;
        fastcgi_cache_valid 404      1m;

        fastcgi_cache_lock on;
        fastcgi_cache_lock_timeout 5s;

        fastcgi_cache_background_update on;
        fastcgi_cache_use_stale error timeout updating http_500 http_502 http_503 http_504;
        fastcgi_cache_min_uses 2;
    }
}
```

- `fastcgi_cache_key` doit être **stable** : inclure `$scheme`, `$request_method` et `$host` évite qu'une même ressource serve des entrées différentes selon le protocole ou le nom utilisé ;
- `fastcgi_cache_lock` évite l'« effet troupeau » : une seule requête alimente un nouvel élément, les autres attendent (borné par [[12-directives/fastcgi-cache-lock-timeout|fastcgi_cache_lock_timeout]]) ;
- `fastcgi_cache_background_update` (1.11.10) sert immédiatement le cache périmé pendant que la mise à jour se fait en arrière-plan — à combiner avec `updating` dans [[12-directives/fastcgi-cache-use-stale|fastcgi_cache_use_stale]] ;
- `fastcgi_cache_min_uses` (1.5.6) : ne met en cache qu'après au moins 2 requêtes, ce qui évite de payer le coût disque d'entrées unique.

## Exemple : contournement conditionnel du cache

`fastcgi_cache_bypass` empêche la **lecture** en cache, `fastcgi_no_cache` empêche l'**écriture** : les deux se combinent (par exemple via un cookie `nocache` posé par l'application ou un paramètre d'URL `?nocache=1`) :

```nginx
map $http_cookie $cookie_nocache {
    ~*nocache=1   1;
    default        0;
}

server {
    location ~ \.php$ {
        fastcgi_pass          unix:/run/php/php-fpm.sock;
        include               fastcgi_params;

        fastcgi_cache         fcgi_cache;
        fastcgi_cache_key     "$scheme$request_method$host$request_uri";

        # Bypass de la lecture ET de l'écriture si un cookie nocache=1 est présent
        fastcgi_cache_bypass  $cookie_nocache;
        fastcgi_no_cache      $cookie_nocache;

        # Les réponses authentifiées ne sont jamais mises en cache
        fastcgi_cache_bypass  $http_authorization;
        fastcgi_no_cache      $http_authorization;
    }
}
```

Règle générale : une chaîne non vide et différente de « `0` » active le contournement pour la requête courante ; l'évaluation est un OU logique entre tous les paramètres.

## Commandes utilitaires : vider le cache

| Méthode | Commande | Remarques |
| --- | --- | --- |
| Purge complète | `find /var/cache/nginx/fastcgi -type f ! -name '.nginx.fcgi.lock' -delete` | Vide tout le cache ; les en-têtes périmés restent comptés par le cache manager jusqu'à `inactive` |
| Purge partielle par motif | `find /var/cache/nginx/fastcgi -type f -name '*2b4c*' -delete` | Le nom de fichier est le MD5 de la clé (voir [[12-directives/fastcgi-cache-path\|fastcgi_cache_path]]) |
| Purge par requête (nginx commercial) | `curl -X PURGE https://app.exemple.fr/chemin/` | Via [[12-directives/fastcgi-cache-purge\|fastcgi_cache_purge]] ; renvoie `204 No Content` |
| Purge par module tiers | `ngx_cache_purge` (module tiers) | Purge par clé générique, équivalent open source de la purge commerciale |

> [!WARNING]
> Supprimer les fichiers du cache ne suffit pas toujours : la mémoire partagée (`keys_zone`) contient toujours les clés. Après une purge manuelle, les requêtes sur les entrées supprimées renvoient d'abord `MISS`, puis le cache se remplit. Pour repartir d'un cache totalement vierge, rechargez nginx (`nginx -s reload`) — la zone mémoire est réinitialisée au redémarrage complet.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| `502 Bad Gateway` systématique alors que le backend répond | Réponse mise en cache alors que le backend est tombé en panne ; `fastcgi_cache_use_stale` désactivé | Ajouter `error timeout http_500 http_502 http_503 http_504` à `fastcgi_cache_use_stale` pour servir les entrées périmées en cas de panne |
| Réponses périmées (stale) servies plus longtemps que prévu | `inactive` trop long, ou en-têtes `Cache-Control`/`X-Accel-Expires` renvoyés par l'application | Réduire `inactive` ; ignorer les en-têtes contradictoires avec [[12-directives/fastcgi-ignore-headers\|fastcgi_ignore_headers]] ; vérifier que le backend n'envoie pas `Set-Cookie` (qui désactive la mise en cache) |
| `MISS` constant dans les journaux | Clé instable : `$args` changeant, en-tête de requête variable, `fastcgi_cache_min_uses` jamais atteint, ou `fastcgi_no_cache` toujours actif | Fixer une clé déterministe (`fastcgi_cache_key`), réduire `fastcgi_cache_min_uses` à 1 pour tester, vérifier `map`/variables utilisées par `fastcgi_no_cache` |
| `MISS` uniquement sur les premières requêtes d'un nouvel élément | Comportement normal : l'élément n'est pas encore en cache | Attendre la deuxième requête (ou `fastcgi_cache_min_uses 1`) ; surveiller avec `fastcgi_cache_lock` |
| `no cache name "fcgi_cache"` au démarrage | La zone référencée par [[12-directives/fastcgi-cache\|fastcgi_cache]] n'est pas déclarée avec [[12-directives/fastcgi-cache-path\|fastcgi_cache_path]] | Ajouter la déclaration dans le bloc `http` (même nom de zone) |
| Le cache ne se remplit pas malgré une configuration valide | `Set-Cookie`, `Vary: *` ou `Cache-Control: no-store` renvoyés par le backend FastCGI | Inspecter les en-têtes de réponse (`curl -I`) ; ignorer les en-têtes bloquants avec `fastcgi_ignore_headers` |

### Méthode de diagnostic

1. `nginx -t` puis `nginx -T | grep fastcgi_cache` pour vérifier la configuration **réelle** chargée.
2. Ajouter un en-tête de suivi personnalisé côté application (ou inspecter via les journaux d'accès) : `add_header X-Cache-Status $upstream_cache_status;` — valeurs typiques `HIT`, `MISS`, `EXPIRED`, `STALE`, `BYPASS`, `UPDATING`.
3. Contrôler le contenu du cache : `find /var/cache/nginx/fastcgi -type f | wc -l` et `du -sh /var/cache/nginx/fastcgi` pour vérifier la croissance, puis corréler avec `max_size`.
4. Activer le niveau `debug` dans `error_log` pour tracer les décisions de cache (entrées `fastcgi cache`).
5. Vérifier que les en-têtes de réponse du backend ne désactivent pas la mise en cache (`Set-Cookie`, `Vary: *`, `Cache-Control: no-store`).

## Voir aussi

- [[11-modules/02-http/ngx_http_fastcgi_module|ngx_http_fastcgi_module]] — module complet
- [[12-directives/fastcgi-cache-path|fastcgi_cache_path]] — déclaration de la zone
- [[12-directives/fastcgi-cache-key|fastcgi_cache_key]] — clé de cache
- [[12-directives/fastcgi-cache-valid|fastcgi_cache_valid]] — durées de mise en cache
- [[12-directives/fastcgi-cache-use-stale|fastcgi_cache_use_stale]] — réponses périmées
- [[12-directives/fastcgi-cache-lock|fastcgi_cache_lock]] — verrou de mise en cache
- [[12-directives/fastcgi-cache-bypass|fastcgi_cache_bypass]] / [[12-directives/fastcgi-no-cache|fastcgi_no_cache]] — contournement
- Documentation officielle nginx, directives *fastcgi_cache_* : <https://nginx.org/en/docs/http/ngx_http_fastcgi_module.html>

---

*Source : documentation officielle de nginx (nginx.org), © Igor Sysoev, © Nginx, Inc., licence BSD à 2 clauses ; traduction française NetWiki.*