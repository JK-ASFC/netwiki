---
title: Cozy Cloud
description: Cozy Cloud — cloud personnel libre (AGPL, Cozy/Linagora) : fichiers, photos, contacts, mots de passe (Cozy Pass), notes, connecteurs vers des services en ligne ; architecture (cozy-stack en Go, CouchDB, sous-domaines par instance et par application), installation auto-hébergée sur Debian/Ubuntu (dépôt, cozy-stack, CouchDB, NGINX, certificats génériques), création d'instances (cozy-stack instances add), applications, client de synchronisation et limites.
tags: [cozy cloud, cloud personnel, couchdb, auto-hébergement, linagora]
icon: info
---

**Cozy** fournit à chaque utilisateur (ou famille) son **cloud personnel** : fichiers, photos, contacts, agenda, notes, gestionnaire de mots de passe et applications de récupération automatique de documents (factures, relevés). Le service est proposé en ligne ; l'auto-hébergement est possible mais demande un peu de préparation DNS.

## Architecture

- **cozy-stack** (Go) : API, authentification, applications.
- [[07-couchdb/01-presentation-installation|CouchDB]] : données.
- **Un sous-domaine par instance et par application** (`jk.cozy.corp.exemple.fr`, `jk-drive.cozy.corp.exemple.fr`) : prévoir un enregistrement DNS générique et un **certificat générique** (`*.cozy.corp.exemple.fr`).

## Installation (Debian/Ubuntu)

```bash
# Dépôt apt.cozy.io (clé et sources selon la documentation), puis
sudo apt install cozy-stack couchdb nginx
sudo cozy-stack instances add jk.cozy.corp.exemple.fr --apps home,drive,photos,settings,contacts,notes,passwords \
  --email jk@corp.exemple.fr --locale fr --passphrase "$MDP"
sudo cozy-stack instances ls
```

Le composant serveur est aujourd'hui développé sous le nom **Twake Workplace** (Linagora) ; la commande et les paquets gardent le nom `cozy-stack`.

Docker : image `cozy/cozy-stack` pour le développement. Clients : Cozy Drive (Windows, macOS, Linux), applications Android et iOS.

## Configuration

La configuration se place dans `/etc/cozy/cozy.yml` ; un fichier `/etc/cozy/cozy.yml.local` accueille vos changements sans gêner les mises à jour du paquet.

```yaml
host: localhost
port: 8080
subdomains: flat                    # jk-drive.cozy.corp.exemple.fr ; « nested » : drive.jk.cozy.corp.exemple.fr
admin:
  host: localhost                   # ne jamais exposer l'API d'administration
  port: 6060
  secret_filename: cozy-admin-passphrase
fs:
  url: file://localhost/var/lib/cozy
couchdb:
  url: http://localhost:5984/
mail:
  noreply_address: cozy@corp.exemple.fr
  host: smtp.corp.exemple.fr
  port: 587
```

`flat` convient à un certificat générique unique. Les fichiers peuvent aussi être stockés dans **S3** ou Swift. Le mot de passe d'administration se crée avec `cozy-stack config passwd /etc/cozy/cozy-admin-passphrase` ; la variable `COZY_ADMIN_PASSPHRASE` évite de le saisir à chaque commande.

## Gérer les instances

```bash
cozy-stack instances modify jk.cozy.corp.exemple.fr --disk-quota 50GB --email jk@corp.exemple.fr
cozy-stack instances set-passphrase jk.cozy.corp.exemple.fr "$NOUVEAU_MDP"
cozy-stack instances fsck jk.cozy.corp.exemple.fr                          # cohérence fichiers et base
cozy-stack apps ls --domain jk.cozy.corp.exemple.fr
cozy-stack apps install notes registry://notes/stable --domain jk.cozy.corp.exemple.fr
cozy-stack apps update drive --all-domains --safe                         # ignore les mises à jour bloquantes
cozy-stack status
```

## Sauvegarde

| Élément | Méthode |
| --- | --- |
| Une instance | `cozy-stack instances export --domain jk.cozy.corp.exemple.fr --path /srv/sauvegarde` |
| Restauration | `cozy-stack instances import` avec l'adresse de l'archive (remplace le contenu de l'instance) |
| Serveur complet | Bases CouchDB et dossier `/var/lib/cozy`, au même moment |
| Configuration | `/etc/cozy`, y compris les clés créées par `config gen-keys` |

Sans les clés de chiffrement, les identifiants enregistrés par les connecteurs sont **irrécupérables**.

## Dépannage

| Symptôme | Piste |
| --- | --- |
| Page d'accueil correcte, applications inaccessibles | DNS ou certificat générique absent, ou `subdomains` différent du reverse proxy |
| Miniatures absentes | ImageMagick non installé (6.9 ou plus récent pour les photos HEIC) |
| Aucun message envoyé | Section `mail` : le serveur SMTP est obligatoire pour les invitations et réinitialisations |
| `cozy-stack` ne démarre pas | CouchDB 3 arrêté, ou mauvais compte dans `couchdb.url` |

Suite : [[03-projectsend-pingvin|ProjectSend et Pingvin Share]] · [[90-aide-memoire|aide-mémoire]].
