---
title: ShellHub
description: Passerelle SSH centralisée (Apache 2.0) pour appareils derrière une box ou un réseau mobile — installation avec Docker Compose, HTTPS obligatoire, création du compte et de l'espace, agent des appareils, connexion par SSHID, clés publiques, sauvegarde PostgreSQL, mise à jour et dépannage.
tags: [shellhub, ssh, iot, bastion, docker, accès distant, nat]
icon: router
verifie: 2026-12-26
version_testee: ShellHub 0.33.0 (serveur)
source: https://docs.shellhub.io/
---

**ShellHub** donne un accès SSH à des appareils **sans adresse publique** : boîtiers sur site, Raspberry Pi, machines derrière une box ou une carte SIM. L'agent installé sur l'appareil ouvre lui-même la connexion vers le serveur. On s'y connecte ensuite avec un client SSH ordinaire ou depuis le navigateur.

Pour des serveurs d'entreprise avec droits détaillés et sessions enregistrées, voir plutôt [[08-acces-distant-vpn/18-jumpserver/01-jumpserver|JumpServer]].

> [!NOTE]
> L'édition Community, décrite ici, est libre. Les règles de pare-feu, les tunnels HTTP, la double authentification et l'enregistrement des sessions sont réservés aux éditions Cloud et Enterprise. Le serveur a été essayé ; l'installation de l'agent vient de la documentation.

## Installer le serveur

Il faut Docker, Docker Compose, Git et un nom de domaine qui pointe vers la machine.

```bash
git clone -b v0.33.0 https://github.com/shellhub-io/shellhub.git
cd shellhub
```

Les réglages vont dans `.env.override`, à créer. Ne pas modifier `.env`, remplacé à chaque mise à jour.

```ini
SHELLHUB_DOMAIN=shellhub.corp.exemple.fr
SHELLHUB_AUTO_SSL=true
SHELLHUB_REDIRECT_TO_HTTPS=true
SHELLHUB_SSH_PORT=2222
SHELLHUB_POSTGRES_PASSWORD=une-longue-valeur-aléatoire
SHELLHUB_TELEMETRY=false
```

```bash
make start                       # crée les clés puis lance les conteneurs
./bin/docker-compose ps          # server, ui, postgres et redis : Up
```

| Variable | Pourquoi |
| --- | --- |
| `SHELLHUB_AUTO_SSL` | Certificat Let's Encrypt automatique ; ports 80 et 443 ouverts |
| `SHELLHUB_SSH_PORT` | Le port 22 par défaut est déjà pris par le SSH de la machine |
| `SHELLHUB_POSTGRES_PASSWORD` | La valeur fournie est `admin` ; à changer **avant** le premier démarrage |
| `SHELLHUB_PROXY` | `true` derrière un répartiteur de charge utilisant le protocole PROXY |

> [!IMPORTANT]
> HTTPS n'est pas facultatif. L'agent refuse un serveur en HTTP : quelqu'un sur le trajet pourrait se faire passer pour le serveur et obtenir un accès root à l'appareil.

## Créer le premier compte

```bash
./bin/setup                      # affiche l'adresse qui termine l'installation
```

Ou entièrement en ligne de commande :

```bash
./bin/cli user create jean 'MotDePasseSolide' jean@corp.exemple.fr
./bin/cli namespace create atelier jean
./bin/cli namespace member add marie atelier operator       # owner, operator ou observer ; le compte marie doit exister
```

Un **espace** (`namespace`) regroupe des appareils et des membres.

## Ajouter un appareil

L'appareil doit avoir Docker ou Podman. Dans l'interface, **Add Device** affiche la commande complète avec l'identifiant de l'espace :

```bash
curl -Ss "https://shellhub.corp.exemple.fr/install.sh?tenant_id=<TENANT-ID>" -o install.sh
less install.sh
sh install.sh
```

L'appareil apparaît dans **Devices**, onglet **Pending**. Vérifier son nom, puis cliquer sur **Accept** : rien n'est accessible avant.

## Se connecter

Copier le **SSHID** de l'appareil dans l'interface, de la forme `espace.appareil@serveur` :

```bash
ssh -p 2222 jean@atelier.capteur-01@shellhub.corp.exemple.fr
```

Le nom avant le premier `@` est un compte **de l'appareil**. Préférer les clés : **Public Keys**, puis **Add Public Key** dans l'interface. Une clé retirée là perd l'accès à tous les appareils.

## Sauvegarder

```bash
./bin/docker-compose exec -T postgres pg_dump -U admin main > shellhub.sql
```

Sauvegarder aussi `.env.override` et les clés créées par `make start` dans le dossier : `api_private_key`, `api_public_key`, `ssh_private_key` et `ssh_ed25519_key`. Sans les clés SSH, tous les clients verront une alerte de changement d'hôte.

## Mettre à jour

```bash
make stop
git remote update origin
git checkout v0.33.0             # remplacer par la nouvelle version
make start
```

> [!WARNING]
> Depuis la version 0.24, seule PostgreSQL est prise en charge. Une installation plus ancienne sous MongoDB doit **passer par la 0.23**, qui migre les données. Un saut direct les laisse derrière.

## Dépannage

| Symptôme | Piste |
| --- | --- |
| `address already in use` sur le port 22 | Régler `SHELLHUB_SSH_PORT`, ou déplacer le SSH de la machine |
| `address already in use` sur le port 80 | Autre serveur web : `sudo ss -ltnp` |
| L'agent refuse le serveur | Adresse en `http://` : activer HTTPS |
| Appareil absent de la liste | Regarder dans **Pending**, puis les journaux du conteneur de l'agent |
| Mot de passe oublié | `./bin/cli user password jean 'NouveauMotDePasse'` |
| Autre erreur | `./bin/docker-compose logs server` |

## Voir aussi

- [[90-aide-memoire|Aide-mémoire ShellHub]]
- [[08-acces-distant-vpn/01-openssh/05-tunnels-bastion|Tunnels et bastion OpenSSH]]
