---
title: JumpServer
description: Bastion et gestion des accès à privilèges (GPL 3) — accès SSH, RDP, bases de données et Kubernetes depuis un point unique, installation avec jmsctl, config.txt, HTTPS, ports, sauvegarde et restauration de la base, mise à jour, versions maintenues et dépannage.
tags: [jumpserver, bastion, pam, ssh, rdp, audit, accès distant, docker]
icon: key-round
source: https://github.com/jumpserver/installer
---

> [!NOTE]
> Fiche écrite d'après la documentation officielle de JumpServer 5.3.0 et de son installateur, sans installation d'essai.

**JumpServer** est un **bastion** : les administrateurs s'y connectent, et lui seul se connecte aux serveurs. Il donne accès au SSH, au RDP, aux bases de données, à Kubernetes et à des sites web, selon des droits par personne et par groupe, et **garde une trace** de chaque session. Les mots de passe des serveurs restent chez lui.

| Besoin | Outil adapté |
| --- | --- |
| Bastion complet avec droits, coffre et audit | JumpServer |
| Passerelle de bureau distant plus légère | [[26-gestion-parc/02-bureau-distant/01-apache-guacamole\|Apache Guacamole]] |
| Simple rebond SSH | [[08-acces-distant-vpn/01-openssh/05-tunnels-bastion\|Bastion OpenSSH]] |
| Appareils derrière une box ou un réseau mobile | [[08-acces-distant-vpn/19-shellhub/01-shellhub\|ShellHub]] |

L'édition Community est libre. Le proxy RDP natif, le proxy de bases de données et le VNC NEC font partie de l'édition Enterprise.

## Avant d'installer

- Linux avec systemd, x86_64 ou aarch64, noyau 4.0 ou plus récent ;
- 4 processeurs, 8 Go de mémoire et 100 Go de disque pour une petite production ;
- une machine **dédiée** : l'installateur configure Docker lui-même.

| Version | Suivi |
| --- | --- |
| 5.x | Active |
| 4.10.x | Longue durée (LTS) |
| 3.10.x | Corrections critiques ; fin de l'édition Community le **31 décembre 2026** |

## Installer

```bash
VERSION=v5.3.0      # vérifier la dernière version sur github.com/jumpserver/installer/releases
curl -fLO "https://github.com/jumpserver/installer/releases/download/${VERSION}/jumpserver-installer-${VERSION}.tar.gz"
curl -fLO "https://github.com/jumpserver/installer/releases/download/${VERSION}/jumpserver-installer-${VERSION}.tar.gz.sha256"
sha256sum -c "jumpserver-installer-${VERSION}.tar.gz.sha256"
sudo sh -c 'umask 022; tar --no-same-owner --no-same-permissions -xzf "$1" -C /opt' sh "jumpserver-installer-${VERSION}.tar.gz"
cd "/opt/jumpserver-installer-${VERSION}"
sudo ./jmsctl.sh install
sudo ./jmsctl.sh start
```

Ouvrir `http://<serveur>/`, se connecter avec `admin` et le mot de passe affiché **à la fin de l'installation**, puis le changer aussitôt.

> [!NOTE]
> Une installation en ligne envoie une statistique à l'éditeur. Pour la refuser, mettre `INSTALLATION_TELEMETRY_ENABLED=false` dans `config-example.txt` avant `install`.

## Configurer

Tout se règle dans `/opt/jumpserver/config/config.txt`, puis `sudo ./jmsctl.sh restart`.

```ini
TZ=Europe/Paris
HTTP_PORT=80
HTTPS_PORT=443
SERVER_NAME=bastion.corp.exemple.fr
SSL_CERTIFICATE=server.crt
SSL_CERTIFICATE_KEY=server.key
```

Le fuseau horaire par défaut est `Asia/Shanghai` : le corriger pour que les journaux soient lisibles. Les certificats vont dans `/opt/jumpserver/config/nginx/cert/`. La commande `sudo ./jmsctl.sh config ssl` guide ce réglage.

| Port | Usage |
| --- | --- |
| 80, 443/tcp | Interface web et API |
| 2222/tcp | SSH et SFTP vers les serveurs |
| 5001/tcp | Proxy web, à restreindre avec `WEB_PROXY_ALLOWED_HOSTS` |

Les réseaux Docker `192.168.250.0/24` et `192.168.252.0/24` ne doivent pas chevaucher les vôtres (`DOCKER_SUBNET`, `DOCKER_EXECUTOR_SUBNET`).

## Durcir

- Placer le bastion derrière un VPN ou limiter les adresses autorisées, et exiger une double authentification.
- Sur les serveurs, n'accepter le SSH et le RDP que depuis l'adresse du bastion. Sans cela, il se contourne.
- Appliquer vite les mises à jour : ce serveur détient tous les accès.

## Sauvegarder et restaurer

```bash
sudo ./jmsctl.sh backup             # configuration et base entière
sudo ./jmsctl.sh backup_db          # base seule, dans /data/jumpserver/db_backup
```

Conserver aussi, hors de la machine, `/data/jumpserver` (enregistrements des sessions) et les valeurs **`SECRET_KEY`** et **`BOOTSTRAP_TOKEN`** de `config.txt`. Elles doivent être reprises à l'identique lors d'une migration.

```bash
sudo ./jmsctl.sh restore_db /chemin/vers/la-sauvegarde    # écrase la base ; confirmer la cible affichée
```

## Mettre à jour

```bash
sudo ./jmsctl.sh check_update
sudo ./jmsctl.sh backup
sudo ./jmsctl.sh upgrade
```

L'installateur sauvegarde la base avant la mise à jour. Si cette sauvegarde échoue, il pose une question et **continue par défaut** après 30 secondes : répondre `n` tant qu'une autre sauvegarde n'est pas vérifiée. Une base PostgreSQL 10 à 17 intégrée est migrée en version 18 pendant l'opération, à prévoir dans la durée d'arrêt.

## Dépannage

| Symptôme | Piste |
| --- | --- |
| Un service ne démarre pas | `sudo ./jmsctl.sh status`, puis `sudo ./jmsctl.sh tail` |
| Tâches planifiées arrêtées, interface normale | `sudo ./jmsctl.sh status celery` ; le contrôle de santé du conteneur ne les surveille pas |
| Serveurs injoignables depuis le bastion | Réseau Docker qui chevauche le réseau local |
| Heures décalées dans les journaux | `TZ` resté sur `Asia/Shanghai` |
| Installation sans systemd | Installer Docker et Compose, puis `UNCHECK_DEPENDENCIES=1` |

`stop` conserve les données de `VOLUME_DIR`. `uninstall` peut supprimer les fichiers : lire chaque question.

## Voir aussi

- [[90-aide-memoire|Aide-mémoire JumpServer]]
