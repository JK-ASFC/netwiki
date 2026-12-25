---
title: Stalwart et Maddy
description: Serveurs de messagerie tout-en-un en un seul binaire — Stalwart (Rust) : SMTP, IMAP, POP3, JMAP, ManageSieve, CalDAV, CardDAV, antispam intégré, DKIM, SPF, DMARC, stockage RocksDB, PostgreSQL ou FoundationDB, installation Docker et Linux, premier démarrage, stalwart-cli, sauvegarde et migration ; et Maddy (Go) : installation, maddy.conf, comptes, DKIM. Dépannage et comparaison avec les suites à base de Postfix et Dovecot.
tags: [stalwart, maddy, messagerie, smtp, imap, jmap, dkim, rust, go]
icon: mails
verifie: 2026-12-25
version_testee: Stalwart 1.3, Maddy 0.9
source: https://github.com/stalwartlabs/stalwart
---

Contrairement aux suites assemblant [[01-postfix/01-presentation|Postfix]] + [[02-dovecot/01-presentation-installation|Dovecot]] + antispam, **Stalwart** et **Maddy** regroupent tout le serveur de messagerie dans **un seul programme** : SMTP, IMAP et le reste partagent une configuration unique. Moins de pièces à accorder, au prix d'un écosystème plus récent.

## Stalwart

**Stalwart** (Rust, AGPL-3.0 ou licence commerciale SELv3) regroupe :

| Domaine | Ce qui est pris en charge |
| --- | --- |
| Courrier | **SMTP**, **IMAP**, **POP3**, **JMAP**, **ManageSieve** |
| Agendas, contacts, fichiers | CalDAV, CardDAV, WebDAV, JMAP |
| Clients Microsoft | EWS, MAPI et ActiveSync depuis la version 1.2, désactivés par défaut |
| Protection | Antispam et antiphishing intégrés, SPF, DKIM, DMARC, ARC, MTA-STS, DANE |
| Stockage | **RocksDB** (embarqué), SQLite, PostgreSQL, MySQL, FoundationDB ; fichiers sur S3 ou Azure |
| Comptes | Annuaire interne, LDAP, SQL, OIDC |

> [!WARNING]
> Depuis la version 0.16, il n'y a **plus de fichier TOML** ni d'API REST `/api`. Le fichier `/etc/stalwart/config.json` décrit seulement la base de données ; tous les autres réglages sont dans cette base et se modifient par l'interface web ou `stalwart-cli`. Beaucoup de tutoriels décrivent encore l'ancien fonctionnement.

### Installer avec Docker

```bash
docker run -d --name stalwart --restart unless-stopped \
  -p 25:25 -p 465:465 -p 587:587 -p 143:143 -p 993:993 -p 4190:4190 -p 443:443 -p 127.0.0.1:8080:8080 \
  -v stalwart-etc:/etc/stalwart -v stalwart-data:/var/lib/stalwart \
  stalwartlabs/stalwart:v1.3
docker logs stalwart 2>&1 | grep -A8 'bootstrap mode'      # mot de passe temporaire, affiché une seule fois
```

Le conteneur tourne avec l'UID 2000 : si vous montez des dossiers de l'hôte à la place des volumes, donnez-les à cet UID.

### Installer sur Linux, macOS ou FreeBSD

```bash
curl --proto '=https' --tlsv1.2 -sSfL -o install.sh https://raw.githubusercontent.com/stalwartlabs/stalwart/main/install.sh
less install.sh                                            # relire avant d'exécuter
sudo sh install.sh
sudo journalctl -u stalwart -n 200 | grep -A8 'bootstrap mode'
```

| Élément | Emplacement |
| --- | --- |
| Programme | `/usr/local/bin/stalwart` |
| Accès à la base de données | `/etc/stalwart/config.json` |
| Variables d'environnement | `/etc/stalwart/stalwart.env` |
| Données | `/var/lib/stalwart/` |
| Journaux | `/var/log/stalwart/` |

### Premier démarrage

1. Le serveur démarre en mode *bootstrap* et affiche un compte administrateur temporaire dans ses journaux.
2. Ouvrir `http://127.0.0.1:8080/admin` (par un tunnel SSH si le serveur est distant) et suivre l'assistant.
3. Créer le domaine, puis les comptes. Le nom d'un compte est son **adresse complète** (`jk@corp.exemple.fr`).
4. Publier les enregistrements DNS : `A`, `PTR`, `MX`, **SPF**, **DKIM**, **DMARC**.
5. N'exposez pas le port 8080 : une fois le certificat en place, l'interface est servie en HTTPS.

Si l'accès administrateur est perdu, ajouter `STALWART_RECOVERY_ADMIN=admin:<MOT_DE_PASSE>` dans `/etc/stalwart/stalwart.env`, redémarrer, corriger le compte, puis **retirer la ligne**.

### Administrer en ligne de commande

`stalwart-cli` est un programme séparé, qui s'installe sur le poste d'administration :

```bash
npm install -g stalwart-cli                  # ou : brew install stalwartlabs/tap/stalwart-cli
export STALWART_URL=https://mail.corp.exemple.fr
export STALWART_USER=admin@corp.exemple.fr   # le mot de passe est demandé
stalwart-cli describe                        # types d'objets disponibles
stalwart-cli describe domain                 # champs d'un type
stalwart-cli query domain
stalwart-cli create domain --field name=corp.exemple.fr --field isEnabled=true
stalwart-cli snapshot Tenant Domain --output reglages.ndjson
stalwart-cli apply --file reglages.ndjson --dry-run
```

`snapshot` exporte des réglages et `apply` les rejoue. Les secrets sont retirés de l'export, sauf avec `--include-secrets`. Ce n'est pas une sauvegarde des messages.

### Sauvegarder et mettre à jour

Avec le stockage embarqué, arrêter le service le temps de la copie :

```bash
sudo systemctl stop stalwart
sudo tar -czf /srv/sauvegardes/stalwart.tar.gz /etc/stalwart /var/lib/stalwart
sudo systemctl start stalwart
```

Avec PostgreSQL, sauvegarder la base avec `pg_dump`, ainsi que `/etc/stalwart` et le stockage S3 s'il y en a un.

| Montée de version | Méthode |
| --- | --- |
| Au sein de la 1.x | Sauvegarder, lire les notes, remplacer le programme ou l'image |
| 0.15 vers 0.16 | Migration hors ligne avec le script fourni ; suivre [le guide officiel](https://github.com/stalwartlabs/stalwart/blob/main/UPGRADING/v0_16.md) |
| 0.16 vers 1.x | **Impossible sur place** : nouvelle organisation de la base, données à migrer avec l'[outil dédié](https://stalw.art/docs/migration/upgrade-0-16/) |

Après une mise à jour 1.x, les rôles existants ne reçoivent pas d'eux-mêmes les nouvelles permissions : démarrer une fois avec `STALWART_UPDATE_ROLE_PERMISSIONS=true`.

## Maddy

**Maddy** (Go, GPLv3) est un serveur de messagerie **compact** en un binaire : MTA, soumission et **IMAP**, avec stockage local et authentification, configuré par un unique fichier au style déclaratif.

### Installer

L'archive des versions GitHub contient le programme pour Linux amd64, la configuration et les unités systemd. Une fois ces fichiers en place :

```bash
sudo useradd -mrU -s /sbin/nologin -d /var/lib/maddy -c "maddy mail server" maddy
sudo setfacl -R -m u:maddy:rX /etc/letsencrypt/live /etc/letsencrypt/archive      # lire le certificat
sudo -u maddy maddy verify-config                                             # contrôler /etc/maddy/maddy.conf
sudo systemctl daemon-reload
sudo systemctl enable --now maddy
```

Avec Docker, l'image `foxcpp/maddy` garde tout dans `/data`, certificat compris (`/data/tls/fullchain.pem` et `privkey.pem`) :

```bash
docker run -d --name maddy -e MADDY_HOSTNAME=mx1.corp.exemple.fr -e MADDY_DOMAIN=corp.exemple.fr \
  -v maddydata:/data -p 25:25 -p 143:143 -p 465:465 -p 587:587 -p 993:993 foxcpp/maddy:0.9
```

### Configurer

Dans `/etc/maddy/maddy.conf`, adapter au minimum :

```text
$(hostname) = mx1.corp.exemple.fr
$(primary_domain) = corp.exemple.fr
$(local_domains) = $(primary_domain)

tls file /etc/letsencrypt/live/mx1.corp.exemple.fr/fullchain.pem /etc/letsencrypt/live/mx1.corp.exemple.fr/privkey.pem
```

Le fichier d'origine déclare déjà les points d'écoute (SMTP 25, soumission 465 et 587, IMAP 993 et 143), le stockage `imapsql` et la signature DKIM. La clé est créée au premier démarrage : publier le contenu de `/var/lib/maddy/dkim_keys/corp.exemple.fr_default.dns` en `TXT` sur `default._domainkey.corp.exemple.fr`.

### Gérer les comptes

Un utilisateur a besoin d'un **identifiant** (`creds`) et d'une **boîte** (`imap-acct`) :

```bash
sudo -u maddy maddy creds create jk@corp.exemple.fr
sudo -u maddy maddy imap-acct create jk@corp.exemple.fr
sudo -u maddy maddy creds list
sudo -u maddy maddy creds password jk@corp.exemple.fr        # changer le mot de passe
sudo -u maddy maddy imap-mboxes list jk@corp.exemple.fr
```

Sauvegarder `/etc/maddy` et `/var/lib/maddy` (service arrêté) : comptes, messages et clés DKIM s'y trouvent. Maddy convient à un serveur personnel ou d'équipe ; pour un antispam avancé, on l'associe à [[04-rspamd/01-presentation-installation|Rspamd]] avec le contrôle `rspamd`.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| Mot de passe initial de Stalwart introuvable | Affiché une seule fois, journaux tournés | `STALWART_RECOVERY_ADMIN`, comme ci-dessus |
| Stalwart ignore `config.toml` | Format abandonné en 0.16 | Régler dans l'interface web ou avec `stalwart-cli` |
| Agendas et contacts cassés après le passage en 0.16 | L'adresse contient maintenant le compte complet | Utiliser `/dav/cal/jk%40corp.exemple.fr` dans le client |
| Maddy : `permission denied` sur le certificat | Le compte `maddy` ne peut pas le lire | Refaire le `setfacl` |
| Maddy : connexion refusée alors que l'identifiant existe | Boîte IMAP non créée | `maddy imap-acct create` |
| Envoi impossible vers l'extérieur | Port 25 sortant fermé par l'hébergeur | Demander l'ouverture, ou passer par un relais SMTP |

## Choisir

| Besoin | Outil |
| --- | --- |
| Suite éprouvée, antispam riche, nombreux webmails | [[01-mailcow-mailu-docker-mailserver\|Mailcow / Mailu]] |
| Panneau d'administration classique (Postfix/Dovecot) | [[02-modoboa-iredmail\|Modoboa / iRedMail]] |
| Tout-en-un moderne, JMAP, cluster, un binaire | **Stalwart** |
| Serveur minimal en un binaire (perso/équipe) | **Maddy** |

Quel que soit le serveur, les règles d'authentification de courrier (SPF, DKIM, DMARC) et de délivrabilité restent les mêmes — voir [[01-postfix/06-spf-dkim-dmarc|SPF, DKIM et DMARC]].

Commandes : [[90-aide-memoire|aide-mémoire]].
