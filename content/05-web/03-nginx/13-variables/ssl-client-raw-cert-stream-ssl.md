---
title: "$ssl_client_raw_cert (ngx_stream_ssl_module)"
description: "Variable nginx $ssl_client_raw_cert (ngx_stream_ssl_module) — renvoie le certificat client au format PEM pour une connexion SSL établie (1.11.8) ;"
tags: [nginx, variable, ngx_stream_ssl_module]
icon: dollar-sign
---

| Propriété | Valeur |
| --- | --- |
| **Variable** | `$ssl_client_raw_cert` |
| **Module** | [[11-modules/03-stream/ngx_stream_ssl_module\|ngx_stream_ssl_module]] |

renvoie le certificat client au format PEM pour une connexion SSL établie (1.11.8) ;

---

## Description

La variable `$ssl_client_raw_cert` expose le certificat TLS présenté par le client, **au format PEM**, dans la configuration nginx. Elle est disponible uniquement dans le contexte **stream** (module `ngx_stream_ssl_module`, version 1.11.8+).

Cette variable est particulièrement utile pour :
- la journalisation des certificats clients (mTLS),
- la transmission du certificat à un backend tiers,
- le filtrage basé sur le contenu du certificat.

## Directives associées

| Directive | Rôle | Contexte | Version | Module |
| --- | --- | --- | --- | --- |
| [[12-directives/ssl-client-certificate-stream-ssl\|ssl_client_certificate]] | Liste des AC de confiance pour vérifier les certificats clients | `stream`, `server` | 1.11.8 | ngx_stream_ssl_module |
| [[12-directives/ssl-verify-client-stream-ssl\|ssl_verify_client]] | Active la vérification des certificats clients | `stream`, `server` | 1.11.8 | ngx_stream_ssl_module |
| [[12-directives/ssl-verify-depth-stream-ssl\|ssl_verify_depth]] | Profondeur maximale de la chaîne de certification | `stream`, `server` | 1.11.8 | ngx_stream_ssl_module |
| [[12-directives/ssl-crl-stream-ssl\|ssl_crl]] | Fichier CRL pour révocation des certificats clients | `stream`, `server` | 1.11.8 | ngx_stream_ssl_module |
| [[12-directives/ssl-certificate-stream-ssl\|ssl_certificate]] | Certificat du serveur | `stream`, `server` | 1.9.0 | ngx_stream_ssl_module |
| [[12-directives/ssl-protocols-stream-ssl\|ssl_protocols]] | Versions TLS autorisées | `stream`, `server` | 1.9.0 | ngx_stream_ssl_module |
| [[12-directives/ssl-stapling-stream-ssl\|ssl_stapling]] | Agrafage OCSP pour le certificat serveur | `stream`, `server` | 1.9.11 | ngx_stream_ssl_module |

## Exemple de configuration : mTLS simple

Configuration d'un serveur stream exigeant un certificat client signé par une AC interne :

```nginx
stream {
    server {
        listen 3306 ssl;

        # Certificat serveur
        ssl_certificate     /etc/nginx/certs/stream.exemple.fr.fullchain.pem;
        ssl_certificate_key /etc/nginx/certs/stream.exemple.fr.key;

        # Vérification du certificat client
        ssl_client_certificate /etc/nginx/certs/ac-clients.pem;
        ssl_verify_client on;
        ssl_verify_depth 2;

        # Protocoles et suites sécurisées
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers HIGH:!aNULL:!MD5;

        proxy_pass 10.0.40.11:3306;
    }
}
```

### Utilisation dans un format de journal

Pour tracer le certificat client dans les journaux :

```nginx
log_format stream_ssl '$remote_addr [$time_local] $protocol '
                      'client_subject="$ssl_client_subject" '
                      'client_verify=$ssl_client_verify';

access_log /var/log/nginx/stream_ssl.log stream_ssl;
```

> [!NOTE]
> La variable `$ssl_client_raw_cert` peut être volumineuse ( PEM complet ) ; évitez de la journaliser directement et préférez `$ssl_client_subject` ou `$ssl_client_serial` pour les journaux.

## Exemple : vérification OCSP/CRL

Pour une vérification plus stricte incluant la liste de révocation des certificats (CRL) :

```nginx
stream {
    server {
        listen 5432 ssl;

        ssl_certificate     /etc/nginx/certs/postgres.exemple.fr.fullchain.pem;
        ssl_certificate_key /etc/nginx/certs/postgres.exemple.fr.key;

        # Vérification OCSP (si l'AC publie un répondeur OCSP)
        ssl_stapling on;
        ssl_stapling_verify on;
        ssl_trusted_certificate /etc/nginx/certs/chaine-ac-complet.pem;

        # CRL pour révocation des certificats clients
        ssl_client_certificate /etc/nginx/certs/ac-clients.pem;
        ssl_crl /etc/nginx/certs/ac-clients.crl;
        ssl_verify_client on;
        ssl_verify_depth 2;

        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
        ssl_prefer_server_ciphers on;

        proxy_pass 10.0.40.12:5432;
    }
}
```

### Génération d'un CRL avec OpenSSL

```bash
# Créer un fichier CRL vide
openssl crl -new -days 365 -outform PEM -out ac-clients.crl

# Ajouter un certificat révoqué
openssl ca -revoke client-revoque.pem -keyfile ac.key -cert ac.pem
openssl ca -gencrl -keyfile ac.key -cert ac.pem -out ac-clients.crl
```

## Dépannage

### Erreurs courantes

| Message dans les journaux | Cause probable | Solution |
| --- | --- | --- |
| `SSL_do_handshake() failed (SSL: error:1409442E:...:SSL routines:...:sslv3 alert handshake failure)` | Certificat client refusé, protocole incompatible, ou SNI absent | Vérifier `ssl_verify_client`, les protocoles et le SNI côté client |
| `peer closed connection in SSL handshake` | Le client ferme la connexion (certificat non accepté) | Contrôler `error.log` côté client et la validité du certificat présenté |
| `no "ssl_client_certificate" is defined` | Absence de fichier AC pour vérifier les certificats clients | Définir `ssl_client_certificate` avec la chaîne AC racine |
| `certificate verify failed` dans le journal du backend | Profondeur de vérification insuffisante ou chaîne incomplète | Augmenter `ssl_verify_depth` et fournir la chaîne complète |

### Commandes de diagnostic

```bash
# Tester la connexion TLS avec un certificat client
openssl s_client -connect stream.exemple.fr:3306 \
  -cert client.pem -key client.key \
  -servername stream.exemple.fr </dev/null 2>/dev/null \
  | grep -E "subject=|Protocol|Cipher|Verify return code"

# Vérifier le certificat serveur
echo | openssl s_client -connect stream.exemple.fr:3306 -servername stream.exemple.fr 2>/dev/null \
  | openssl x509 -noout -dates -subject -ext subjectAltName

# Vérifier la validité d'un CRL
openssl crl -in ac-clients.crl -noout -text | head -20

# Lister les certificats présents dans une chaîne
openssl crl2pkcs7 -nocrl -certfile chaine.pem | openssl pkcs7 -print_certs -noout
```

### Méthode de diagnostic

1. `nginx -t` puis `nginx -T | grep -n "ssl_"` pour voir la configuration **réelle** chargée.
2. Vérifier les journaux d'erreur (`error_log /var/log/nginx/error.log debug;` ou niveau `info`).
3. Tester avec `openssl s_client` depuis une machine cliente pour isoler les problèmes de certificat.
4. Contrôler la cohérence entre `ssl_client_certificate` (AC de confiance) et le certificat présenté par le client.
5. Vérifier que `ssl_verify_depth` est suffisant pour la profondeur de la chaîne presented par le client.

---

*Source : documentation officielle de nginx (nginx.org), © Igor Sysoev, © Nginx, Inc., licence BSD à 2 clauses ; traduction française NetWiki.*
