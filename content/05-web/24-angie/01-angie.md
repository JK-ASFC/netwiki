---
title: Angie
description: Serveur web et proxy dérivé de Nginx — passage depuis Nginx, certificats ACME intégrés, sessions persistantes, API d'état et mesures Prometheus, sauvegarde, mise à jour et dépannage.
tags: [angie, nginx, serveur web, reverse proxy, acme, répartition de charge, prometheus]
icon: server
verifie: 2026-12-26
version_testee: Angie 1.12.7
source: https://en.angie.software/angie/docs/
---

**Angie** est un serveur web dérivé de [[05-web/03-nginx/01-presentation|Nginx]], écrit par d'anciens développeurs de Nginx. Il lit la même configuration et livre d'office des fonctions qui demandent ailleurs un module, un outil séparé ou une offre payante.

| Besoin | Avec Angie | Côté Nginx |
| --- | --- | --- |
| Certificats Let's Encrypt | Directive `acme` | Module [[05-web/03-nginx/11-modules/02-http/ngx_http_acme_module\|ngx_http_acme_module]] à ajouter, ou [[16-securite/20-acme-certbot/01-certbot\|Certbot]] |
| Sessions persistantes | `sticky cookie` | [[05-web/03-nginx/12-directives/sticky\|sticky]], inclus depuis la 1.29.6 |
| État détaillé | API JSON `/status/` et mesures Prometheus | `stub_status`, ou [[05-web/03-nginx/11-modules/02-http/ngx_http_api_module\|API]] de l'offre payante |
| Serveurs Docker | Groupes mis à jour d'après les étiquettes des conteneurs | Configuration écrite à la main |

## Installer

Les paquets Linux et les images viennent du dépôt de l'éditeur : suivre la [page d'installation officielle](https://en.angie.software/angie/docs/installation/), qui donne les commandes de chaque distribution.

La configuration principale s'appelle `angie.conf`, et le programme `angie` :

```bash
angie -v           # version
angie -V           # version et modules compilés
sudo angie -t      # vérifier la configuration
sudo angie -T      # vérifier et afficher toute la configuration
sudo angie -s reload
```

## Venir de Nginx

1. Installer Angie sans arrêter Nginx.
2. Recopier les sites et adapter les chemins qui contiennent `nginx`.
3. Lancer `sudo angie -t` et corriger ce qui est signalé. Un module dynamique compilé pour Nginx doit être remplacé par celui d'Angie.
4. Arrêter Nginx, puis démarrer Angie.

Garder la configuration de Nginx jusqu'à la fin des essais : le retour en arrière consiste à inverser les deux services.

## Certificat automatique

```nginx
http {
    resolver 192.168.1.53;
    acme_client letsencrypt https://acme-v02.api.letsencrypt.org/directory email=admin@corp.exemple.fr;

    server {
        listen 80;
        listen 443 ssl;
        http2 on;
        server_name www.corp.exemple.fr;

        acme letsencrypt;
        ssl_certificate     $acme_cert_letsencrypt;
        ssl_certificate_key $acme_cert_key_letsencrypt;

        root /var/www/site;
    }
}
```

Le nom donné à `acme_client` se retrouve dans `acme` et dans les deux variables. `resolver` est nécessaire pour joindre l'autorité de certification. Angie demande le certificat au démarrage et le renouvelle seul.

> [!NOTE]
> Pour un premier essai, utiliser l'adresse de test de Let's Encrypt, `https://acme-staging-v02.api.letsencrypt.org/directory`, afin de ne pas épuiser les limites de demandes.

## Répartir la charge avec des sessions persistantes

```nginx
upstream appli {
    zone appli 256k;
    server 192.168.1.21:8080 sid=a;
    server 192.168.1.22:8080 sid=b;
    sticky cookie serveur path=/;
}

server {
    listen 80;
    server_name appli.corp.exemple.fr;
    status_zone appli;
    location / { proxy_pass http://appli; }
}
```

À la première visite, Angie pose un cookie `serveur`. Les requêtes suivantes du même navigateur vont au même serveur.

## Suivre l'état

```nginx
http {
    include prometheus_all.conf;

    server {
        listen 127.0.0.1:8088;
        location /status/ {
            api /status/;
            allow 127.0.0.1;
            deny all;
        }
        location =/p8s { prometheus all; }
    }
}
```

```bash
curl http://127.0.0.1:8088/status/
curl http://127.0.0.1:8088/status/http/upstreams/
curl http://127.0.0.1:8088/p8s
```

`status_zone` dans un site et `zone` dans un groupe font apparaître leurs compteurs. Ne pas exposer cette API sur Internet.

## Sauvegarde et mise à jour

- **À sauvegarder** : le dossier de configuration, les sites et le dossier où Angie range les clés ACME (voir `angie -V`).
- **Mise à jour** : par le gestionnaire de paquets, puis `sudo angie -t` avant de recharger.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Pas de certificat | `resolver` absent, port 80 fermé ou DNS faux | Lire le journal d'erreurs, corriger, recharger |
| Erreur TLS juste après le démarrage | Certificat pas encore obtenu | Attendre la fin de la demande dans le journal |
| `unknown directive` | Module absent de cette version | Comparer avec `angie -V` |
| Les sessions changent de serveur | Cookie refusé par le navigateur | Contrôler le cookie et le `path` de `sticky` |
| Groupe absent de `/status/` | Pas de `zone` dans l'`upstream` | Ajouter `zone nom 256k;` |

## Voir aussi

- [[90-aide-memoire|Aide-mémoire Angie]]
- [[05-web/03-nginx/05-reverse-proxy-repartition|Nginx : proxy et répartition de charge]]
- [[05-web/12-openresty/01-presentation-installation|OpenResty]]
