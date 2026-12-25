---
title: acme.sh
description: acme.sh — client ACME écrit en shell POSIX, sans dépendance (Linux, BSD, macOS, routeurs, WSL) : installation pour un utilisateur, AC par défaut (ZeroSSL) et choix de Let's Encrypt, modes webroot, standalone, nginx et apache, plus de 150 API DNS (Cloudflare, OVH, Gandi, PowerDNS, nsupdate RFC 2136, Infoblox…), mode alias DNS (délégation _acme-challenge), certificats ECC, installation des certificats dans les services (--install-cert et --reloadcmd), déploiement vers des équipements (hooks deploy : HAProxy, Synology, routeurs, FortiGate…), renouvellement par cron et mises à jour.
tags: [acme.sh, acme, letsencrypt, zerossl, dns-01, certificats]
icon: info
---

**acme.sh** est un client ACME en **shell pur** : il fonctionne partout (serveurs minimalistes, NAS, routeurs, conteneurs) et prend en charge un très grand nombre de **fournisseurs DNS** pour le défi DNS-01, ainsi que des scripts de **déploiement** vers des équipements (HAProxy, Synology, pare-feu…).

## Installation

```bash
curl https://get.acme.sh | sh -s email=admin@corp.exemple.fr     # installe dans ~/.acme.sh et crée une tâche cron
source ~/.bashrc
acme.sh --set-default-ca --server letsencrypt                   # l'AC par défaut est ZeroSSL
```

## Obtenir des certificats

```bash
acme.sh --issue -d www.corp.exemple.fr -w /var/www/html                            # webroot
acme.sh --issue --standalone -d srv-app-01.corp.exemple.fr                         # serveur temporaire (port 80)
export OVH_AK=… OVH_AS=… OVH_CK=…
acme.sh --issue --dns dns_ovh -d corp.exemple.fr -d '*.corp.exemple.fr' --keylength ec-256   # DNS-01, ECC
export NSUPDATE_SERVER=10.0.10.53 NSUPDATE_KEY=/etc/acme/tsig.key
acme.sh --issue --dns dns_nsupdate -d '*.interne.corp.exemple.fr'                  # BIND en RFC 2136
```

**Mode alias** : si le DNS principal n'a pas d'API, créer un CNAME `_acme-challenge.corp.exemple.fr` vers une zone dédiée gérable (`--challenge-alias acme.exemple.net`).

## Installer et déployer

```bash
acme.sh --install-cert -d www.corp.exemple.fr --ecc \
  --key-file /etc/nginx/tls/www.key --fullchain-file /etc/nginx/tls/www.crt --reloadcmd "systemctl reload nginx"
export DEPLOY_HAPROXY_PEM_PATH=/etc/haproxy/certs DEPLOY_HAPROXY_RELOAD="systemctl reload haproxy"
acme.sh --deploy -d corp.exemple.fr --ecc --deploy-hook haproxy
acme.sh --list ; acme.sh --cron --home ~/.acme.sh       # renouvellement (tâche cron quotidienne installée)
```

## HAProxy : renouveler sans recharger

HAProxy peut répondre lui-même au défi HTTP-01 (mode *stateless*), puis recevoir le nouveau certificat par son socket d'administration, **sans rechargement**.

1. Créer le compte et noter l'empreinte (`ACCOUNT_THUMBPRINT`) affichée :

```bash
acme.sh --register-account --server letsencrypt -m admin@corp.exemple.fr
```

2. Répondre au défi dans HAProxy :

```text
# /etc/haproxy/haproxy.cfg
global
    setenv ACCOUNT_THUMBPRINT "EMPREINTE_DU_COMPTE"
    stats socket /var/run/haproxy/admin.sock level admin mode 660

frontend web
    bind :80
    http-request return status 200 content-type text/plain lf-string "%[path,field(-1,/)].${ACCOUNT_THUMBPRINT}\n" if { path_beg /.well-known/acme-challenge/ }
    bind :443 ssl crt /etc/haproxy/certs/ strict-sni
```

3. Obtenir et déployer :

```bash
acme.sh --issue --stateless --server letsencrypt -d www.corp.exemple.fr
DEPLOY_HAPROXY_HOT_UPDATE=yes DEPLOY_HAPROXY_STATS_SOCKET=/var/run/haproxy/admin.sock \
  DEPLOY_HAPROXY_PEM_PATH=/etc/haproxy/certs \
  acme.sh --deploy -d www.corp.exemple.fr --deploy-hook haproxy
```

- Pas de `/` à la fin de `DEPLOY_HAPROXY_PEM_PATH` : le chemin doit correspondre exactement à celui de HAProxy.
- acme.sh n'a pas besoin d'être `root` si son utilisateur peut lire et écrire dans le socket.
- Au tout premier démarrage, le dossier des certificats est vide : commencer sans la ligne `bind :443`, puis l'ajouter.

Pour contrôler la règle : `curl http://www.corp.exemple.fr/.well-known/acme-challenge/essai` doit répondre `essai.EMPREINTE_DU_COMPTE`. HAProxy 3.2 et suivants proposent aussi un client ACME intégré, encore expérimental.

## ZeroSSL : identifiants EAB

ZeroSSL rattache le compte ACME à un compte client par des identifiants **EAB** (`eab_kid` et `eab_hmac_key`), créés dans la section *Developer* du tableau de bord ou par l'API. Ils ne sont **pas** conservés par ZeroSSL : les noter dans un coffre. Un même couple est réutilisable. Adresse ACME : `https://acme.zerossl.com/v2/DV90`.

## Durée des certificats et renouvellement

Let's Encrypt raccourcit la durée de ses certificats :

| Date | Durée par défaut |
| --- | --- |
| Jusqu'au 9 février 2027 | 90 jours |
| À partir du 10 février 2027 | 64 jours |
| D'ici 2028 | 45 jours |

> [!WARNING]
> acme.sh renouvelle par défaut tous les 60 jours : avec un certificat de 64 jours, il ne reste que 4 jours de marge en cas d'échec. Let's Encrypt conseille de renouveler aux **deux tiers** de la durée. Mettez acme.sh à jour, vérifiez la prochaine date avec `acme.sh --list` et surveillez l'expiration depuis un outil externe.

## Limites de Let's Encrypt

- 50 certificats par domaine enregistré et par semaine.
- 5 certificats par semaine pour **exactement la même liste** de noms : relancer `--issue --force` en boucle bloque vite le domaine.
- Pour les essais, utiliser l'environnement de test, aux limites bien plus hautes (ses certificats ne sont pas reconnus par les navigateurs) : `acme.sh --issue --server letsencrypt_test -d www.corp.exemple.fr -w /var/www/html`.

Commandes : [[90-aide-memoire|aide-mémoire]] · [[03-reference-commandes|Référence complète des commandes]].
