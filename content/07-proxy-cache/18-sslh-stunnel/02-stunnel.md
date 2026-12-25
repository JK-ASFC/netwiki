---
title: stunnel (ajouter TLS à un service)
description: stunnel — chiffrer en TLS un service qui ne sait pas le faire (Redis, SMTP, base ancienne) : installation Linux, macOS et Windows, mode serveur et mode client, vérification du certificat, service systemd par instance, clé partagée PSK et dépannage.
tags: [stunnel, tls, chiffrement, tunnel, certificat, redis, smtp]
icon: lock
verifie: 2026-12-25
version_testee: stunnel 5.72
source: https://www.stunnel.org/static/stunnel.html
---

**stunnel** (licence GPL) ajoute TLS à une connexion TCP sans modifier l'application. Il fonctionne dans deux sens :

- **mode serveur** : il reçoit du TLS et transmet en clair au service local ;
- **mode client** : il reçoit en clair sur la machine et transmet en TLS au serveur distant.

Si l'application gère elle-même TLS, utilisez plutôt sa propre option.

## Installation

| Système | Commande |
| --- | --- |
| Debian / Ubuntu | `sudo apt install stunnel4` |
| RHEL, Fedora | `sudo dnf install stunnel` |
| Alpine | `sudo apk add stunnel` |
| FreeBSD | `sudo pkg install stunnel` |
| macOS | `brew install stunnel` |
| Windows | Installateur de la [page de téléchargement](https://www.stunnel.org/downloads.html) |

## Exemple : protéger Redis

Côté serveur, stunnel reçoit le TLS sur le port 6380 et transmet à Redis, qui n'écoute qu'en local :

```ini /etc/stunnel/redis.conf
foreground = yes
pid =

[redis-tls]
accept = 0.0.0.0:6380
connect = 127.0.0.1:6379
cert = /etc/stunnel/srv-app.crt
key = /etc/stunnel/srv-app.key
sslVersionMin = TLSv1.2
```

Côté client, l'application se connecte à `127.0.0.1:6379` :

```ini /etc/stunnel/redis.conf
foreground = yes
pid =

[redis-tls]
client = yes
accept = 127.0.0.1:6379
connect = srv-app.corp.exemple.fr:6380
verifyChain = yes
CAfile = /etc/stunnel/ca-interne.pem
checkHost = srv-app.corp.exemple.fr
```

> [!WARNING]
> Par défaut, le mode client **ne vérifie pas** le certificat. Sans `verifyChain` et `checkHost`, la connexion est chiffrée mais peut être interceptée.

Pour un certificat public, remplacez `CAfile` par `CApath = /etc/ssl/certs` sous Debian et Ubuntu.

## Démarrage sous Debian et Ubuntu

Chaque fichier `/etc/stunnel/NOM.conf` correspond à une instance `stunnel@NOM`. La ligne `foreground = yes` est nécessaire.

```bash
sudo chmod 600 /etc/stunnel/srv-app.key
sudo stunnel4 /etc/stunnel/redis.conf          # essai au premier plan
sudo systemctl enable --now stunnel@redis
journalctl -u stunnel@redis -f
```

Pour contrôler le certificat présenté :

```bash
openssl s_client -connect srv-app.corp.exemple.fr:6380 -servername srv-app.corp.exemple.fr -CAfile /etc/stunnel/ca-interne.pem
```

## Avec une clé partagée

Entre deux machines que vous gérez, une clé partagée (PSK) évite les certificats. Le fichier contient une ligne `identité:clé`, identique des deux côtés, avec une clé d'au moins 16 octets :

```bash
echo "srv-web:$(openssl rand -hex 32)" | sudo tee /etc/stunnel/psk.txt > /dev/null
sudo chmod 600 /etc/stunnel/psk.txt
```

Des deux côtés, remplacez les lignes de certificat par :

```ini
ciphers = PSK
PSKsecrets = /etc/stunnel/psk.txt
```

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| `CERT: Subject checks failed` | Nom du certificat différent de `checkHost` | Corriger le nom ou refaire le certificat |
| `certificate verify failed` | Autorité inconnue ou certificat expiré | Vérifier `CAfile` et les dates |
| Le service systemd s'arrête aussitôt | `foreground = yes` absent | Ajouter la ligne en tête du fichier |
| `connect: Connection refused` dans le journal | Service local arrêté | Vérifier l'adresse de `connect` |
| Pas assez de détails | Niveau de journal trop bas | Ajouter `debug = info` ou `debug = debug` |

Commandes : [[90-aide-memoire|aide-mémoire]].
