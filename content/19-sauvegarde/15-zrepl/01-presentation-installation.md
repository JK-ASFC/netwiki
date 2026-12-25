---
title: Présentation, installation et configuration
description: zrepl — démon d'instantanés, de réplication et de rétention ZFS (Linux, FreeBSD, macOS) : installation Debian, Ubuntu, RHEL, Fedora, openSUSE et FreeBSD, travaux snap, push, sink, pull et source, transport TLS mutuel, TCP, SSH et local, grille de rétention, envoi chiffré, zrepl status, configcheck, métriques Prometheus et dépannage.
tags: [zrepl, zfs, openzfs, réplication, instantanés, sauvegarde, tls]
icon: info
verifie: 2026-12-25
version_testee: zrepl 0.7.0
source: https://zrepl.github.io/
---

**zrepl** (licence MIT, écrit en Go) est un démon qui automatise trois tâches sur [[09-fichiers-partage/27-openzfs/01-presentation-installation|OpenZFS]] : prendre des **instantanés**, les **répliquer** vers une autre machine et supprimer les anciens selon une **rétention**. Tout tient dans un fichier YAML. La réplication est incrémentale et reprend après une coupure.

Il s'utilise pour sauvegarder un serveur ZFS vers un autre, ou vers un disque externe. Les deux côtés doivent être en ZFS ; sinon, voir [[01-restic/01-presentation-installation|restic]] ou [[02-borgbackup/01-presentation-installation|BorgBackup]].

## Travaux

La réplication réunit toujours un côté **actif**, qui se connecte et décide, et un côté **passif**.

| Montage | Actif | Passif | Usage |
| --- | --- | --- | --- |
| Envoi | `push` (prend les instantanés) | `sink` | Machine derrière un NAT vers un site distant |
| Collecte | `pull` | `source` (prend les instantanés) | Serveur de sauvegarde central |
| Local | `push` | `sink`, transport `local` | Second pool ou disque externe |
| Instantanés seuls | `snap` | aucun | Rétention locale sans réplication |

## Installation

Debian et Ubuntu, dépôt officiel :

```bash
sudo apt update && sudo apt install curl gnupg lsb-release
curl -fsSL https://zrepl.cschwarz.com/apt/apt-key.asc | gpg --dearmor | sudo tee /usr/share/keyrings/zrepl.gpg > /dev/null
DISTRO="$(lsb_release -i -s | tr '[:upper:]' '[:lower:]') $(lsb_release -c -s)"
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/zrepl.gpg] https://zrepl.cschwarz.com/apt/$DISTRO main" | sudo tee /etc/apt/sources.list.d/zrepl.list
sudo apt update && sudo apt install zrepl
```

Fedora, RHEL, Rocky et Alma :

```ini /etc/yum.repos.d/zrepl.repo
[zrepl]
name = zrepl
baseurl = https://zrepl.cschwarz.com/rpm/repo
gpgkey = https://zrepl.cschwarz.com/rpm/rpm-key.asc
repo_gpgcheck = 1
```

```bash
sudo rpmkeys --import https://zrepl.cschwarz.com/rpm/rpm-key.asc
sudo dnf install zrepl
```

| Autre système | Commande |
| --- | --- |
| openSUSE | `sudo zypper ar --check --gpgcheck-strict --refresh https://zrepl.cschwarz.com/rpm/repo zrepl`, puis `sudo zypper install zrepl` |
| Arch Linux | Paquet `zrepl` de l'AUR |
| FreeBSD | `pkg install zrepl` |
| macOS | `brew install zrepl` |
| Windows | Non pris en charge |

> [!NOTE]
> Avant la version 1.0, une mise à jour peut contenir des changements incompatibles. Bloquez la version avec `sudo apt-mark hold zrepl` et lisez les notes de version avant de mettre à jour.

La configuration se trouve dans `/etc/zrepl/zrepl.yml` (`/usr/local/etc/zrepl/zrepl.yml` sous FreeBSD).

## Instantanés et rétention locale

```yaml /etc/zrepl/zrepl.yml
jobs:
- name: instantanes
  type: snap
  filesystems: {
    "tank/donnees<": true
  }
  snapshotting:
    type: cron
    prefix: zrepl_
    cron: "0 * * * *"
  pruning:
    keep:
    - type: grid
      grid: 24x1h | 14x1d
      regex: "^zrepl_"
    - type: regex
      negate: true
      regex: "^zrepl_"
```

Le `<` final désigne le jeu de données **et tous ses enfants**. La grille garde un instantané par heure pendant 24 heures, puis un par jour pendant 14 jours.

> [!WARNING]
> Tout instantané qu'**aucune règle** ne retient est détruit, y compris ceux créés à la main ou par un autre outil. La règle `negate: true` ci-dessus protège tout ce qui ne commence pas par `zrepl_`.

## Réplication vers un serveur de sauvegarde (TLS)

Générer un certificat par machine. Le nom commun (CN) sert d'identité :

```bash
name=srv-prod-01
openssl req -x509 -sha256 -nodes -newkey rsa:4096 -days 365 \
  -keyout $name.key -out $name.crt -addext "subjectAltName = DNS:$name" -subj "/CN=$name"
```

Répéter avec `name=srv-sauv-01`. Chaque machine reçoit dans `/etc/zrepl` sa clé, son certificat et le **certificat seul** de l'autre. Notez l'échéance : au-delà de 365 jours, la réplication s'arrête.

Sur `srv-prod-01` :

```yaml /etc/zrepl/zrepl.yml
global:
  monitoring:
    - type: prometheus
      listen: '127.0.0.1:9811'
jobs:
- name: prod_vers_sauvegarde
  type: push
  connect:
    type: tls
    address: "srv-sauv-01.corp.exemple.fr:8888"
    ca: /etc/zrepl/srv-sauv-01.crt
    cert: /etc/zrepl/srv-prod-01.crt
    key: /etc/zrepl/srv-prod-01.key
    server_cn: "srv-sauv-01"
  filesystems: {
    "tank<": true,
    "tank/tmp<": false
  }
  snapshotting:
    type: periodic
    prefix: zrepl_
    interval: 10m
  pruning:
    keep_sender:
    - type: not_replicated
    - type: last_n
      count: 10
      regex: "^zrepl_"
    - type: regex
      negate: true
      regex: "^zrepl_"
    keep_receiver:
    - type: grid
      grid: 1x1h(keep=all) | 24x1h | 30x1d | 12x30d
      regex: "^zrepl_"
    - type: regex
      negate: true
      regex: "^zrepl_"
```

Sur `srv-sauv-01` :

```yaml /etc/zrepl/zrepl.yml
jobs:
- name: puits
  type: sink
  serve:
    type: tls
    listen: ":8888"
    ca: /etc/zrepl/srv-prod-01.crt
    cert: /etc/zrepl/srv-sauv-01.crt
    key: /etc/zrepl/srv-sauv-01.key
    client_cns:
      - "srv-prod-01"
  recv:
    placeholder:
      encryption: inherit
  root_fs: "stockage/zrepl"
```

Les données arrivent dans `stockage/zrepl/srv-prod-01/tank/…`. Vérifier, puis démarrer des deux côtés :

```bash
sudo zfs create -p stockage/zrepl            # serveur de sauvegarde seulement
sudo zrepl configcheck                       # aucune sortie = configuration valide
sudo zrepl test filesystems --job prod_vers_sauvegarde --all
sudo systemctl enable --now zrepl
sudo zrepl status
```

N'ouvrez le port 8888/tcp qu'à l'adresse du serveur de production.

## Données chiffrées

| Besoin | Réglage |
| --- | --- |
| Source chiffrée par ZFS, serveur de sauvegarde sans la clé | Côté `push` : `send: { encrypted: true }` ; côté `sink` : `placeholder` avec `encryption: off` |
| Source en clair, chiffrée à l'arrivée | `root_fs` chiffré, clé chargée, et `encryption: inherit` |

Avec `encrypted: true`, un jeu de données non chiffré n'est pas envoyé et provoque une erreur : c'est une protection. Conservez la clé ZFS hors des deux serveurs.

## Restaurer

Les instantanés reçus sont des instantanés ZFS ordinaires. Pour quelques fichiers, monter un clone :

```bash
zfs list -t snapshot -o name,creation stockage/zrepl/srv-prod-01/tank/donnees
sudo zfs clone -o mountpoint=/mnt/restauration stockage/zrepl/srv-prod-01/tank/donnees@zrepl_20261225_020000_000 stockage/restauration
sudo zfs destroy stockage/restauration       # une fois les fichiers copiés
```

Pour un jeu de données entier, utiliser `zfs send` et `zfs receive` vers le serveur reconstruit.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| Erreur TLS à la connexion | CN différent de `server_cn` ou `client_cns`, SAN absent, certificat expiré | Régénérer le certificat avec `subjectAltName` |
| Instantanés qui s'accumulent à la source | Réplication bloquée et règle `not_replicated` | Lire `zrepl status`, rétablir la liaison ; surveiller la réplication |
| Création d'un *placeholder* refusée | Parent chiffré et réglage absent | Définir `recv.placeholder.encryption` |
| `signal wakeup` ne crée pas d'instantané | Comportement normal | La commande ne déclenche que réplication et rétention |
| Rien ne se passe pour un jeu de données | Filtre sans correspondance | `zrepl test filesystems --job … --all` |

> [!TIP]
> Un nom de travail est enregistré dans ZFS et ne se change pas facilement. Choisissez-le définitif.

Commandes : [[90-aide-memoire|aide-mémoire]].
