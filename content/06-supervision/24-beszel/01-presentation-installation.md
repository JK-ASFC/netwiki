---
title: Présentation, installation et utilisation
description: Beszel — supervision légère de serveurs, conteneurs Docker et Podman, disques SMART et pools ZFS : hub Docker ou binaire, agent Linux, macOS, Windows et FreeBSD, clé et jeton, alertes, comptes et OIDC, variables utiles, sauvegarde, mise à jour et dépannage.
tags: [beszel, supervision, docker, podman, agent, alertes, smart, zfs]
icon: info
verifie: 2026-12-25
version_testee: Beszel 0.21.2
source: https://beszel.dev/guide/getting-started
---

**Beszel** (licence MIT) convient à quelques serveurs ou à un petit parc : une interface claire, un historique et des alertes, sans base de données à installer. Pour des règles complexes ou des milliers de machines, voir [[02-prometheus/01-presentation-installation|Prometheus]] ou [[04-zabbix/01-presentation-installation|Zabbix]].

| Élément | Rôle |
| --- | --- |
| **Hub** | Interface web, comptes, historique et alertes ; port 8090 |
| **Agent** | Sur chaque machine, relève les mesures ; port 45876 si le hub vient le contacter |

Mesures suivies : processeur, mémoire, disques, réseau, charge, températures, ventilateurs, GPU, conteneurs, état SMART et pools ZFS.

## Installer le hub

Avec Docker :

```yaml compose.yaml
services:
  beszel:
    image: henrygd/beszel:0.21.2
    container_name: beszel
    restart: unless-stopped
    environment:
      APP_URL: https://beszel.corp.exemple.fr
    ports:
      - 8090:8090
    volumes:
      - ./beszel_data:/beszel_data
```

Sans Docker, le script officiel crée un compte `beszel` et un service systemd :

```bash
curl -sL https://raw.githubusercontent.com/henrygd/beszel/main/supplemental/scripts/install-hub.sh -o install-hub.sh
less install-hub.sh                 # relire avant d'exécuter
chmod +x install-hub.sh
sudo ./install-hub.sh -p 8090
systemctl status beszel-hub
```

Ouvrez ensuite le port 8090 et créez **tout de suite** le compte administrateur : la page de création reste ouverte tant qu'aucun compte n'existe. Placez le hub derrière un proxy inverse en HTTPS.

## Ajouter une machine

Dans l'interface, cliquez sur **Ajouter un système**. La fenêtre donne la clé publique du hub, un jeton et une commande prête à copier. Il y a deux façons de se connecter :

- l'agent appelle le hub, avec `HUB_URL` et `TOKEN` : aucun port à ouvrir sur la machine ;
- le hub appelle l'agent sur le port 45876, avec la seule clé `KEY`.

| Système | Méthode |
| --- | --- |
| Linux, FreeBSD | Script `install-agent.sh`, ci-dessous |
| Docker, Podman | Image `henrygd/beszel-agent`, en réseau `host` |
| macOS | `brew install beszel-agent`, puis `brew services start beszel-agent` |
| Windows | Script PowerShell officiel : installe l'agent avec Scoop ou WinGet, et un service avec NSSM |

```bash
curl -sL https://get.beszel.dev -o install-agent.sh
chmod +x install-agent.sh
sudo ./install-agent.sh -k "ssh-ed25519 AAAA…" -t JETON -url https://beszel.corp.exemple.fr
```

```yaml compose.yaml
services:
  beszel-agent:
    image: henrygd/beszel-agent:0.21.2
    container_name: beszel-agent
    restart: unless-stopped
    network_mode: host
    volumes:
      - ./beszel_agent_data:/var/lib/beszel-agent
      - /var/run/docker.sock:/var/run/docker.sock:ro
    environment:
      LISTEN: 45876
      KEY: "ssh-ed25519 AAAA…"
      HUB_URL: https://beszel.corp.exemple.fr
      TOKEN: JETON
```

> [!WARNING]
> L'accès au socket Docker donne beaucoup de pouvoir sur la machine, même monté en lecture seule. Retirez cette ligne si le suivi des conteneurs ne sert pas.

Sur la machine, `beszel-agent health` répond `ok` quand l'agent est connecté au hub.

<!-- CAPTURE: tableau de bord Beszel avec plusieurs systèmes connectés | _assets/beszel-tableau.png -->

## Alertes et comptes

- L'icône en forme de cloche d'un système règle ses alertes : machine injoignable, processeur, mémoire, disque, température, etc.
- Les notifications partent par e-mail (serveur SMTP à renseigner) ou vers des services de messagerie, dans les paramètres.
- Chaque utilisateur voit ses propres systèmes. `SHARE_ALL_SYSTEMS=true` sur le hub les partage avec tous.
- La connexion par OAuth2 ou OIDC est possible ; `DISABLE_PASSWORD_AUTH=true` interdit alors les mots de passe.

## Variables utiles de l'agent

| Variable | Rôle |
| --- | --- |
| `KEY`, `KEY_FILE` | Clé publique du hub, directement ou dans un fichier |
| `TOKEN`, `TOKEN_FILE` | Jeton d'enregistrement |
| `LISTEN` | Adresse et port d'écoute, ou socket Unix |
| `EXTRA_FILESYSTEMS` | Autres disques ou partitions à suivre |
| `EXCLUDE_CONTAINERS` | Conteneurs à ignorer |
| `NICS`, `SENSORS` | Choix des cartes réseau et des sondes |
| `SKIP_GPU` | Ne pas interroger la carte graphique |
| `LOG_LEVEL` | `debug` pour chercher une panne |

## Sauvegarde et mise à jour

Tout est dans le dossier `beszel_data` : base SQLite et clé `id_ed25519` du hub. Sans cette clé, il faut réenregistrer les agents. L'administration (`/_/`) propose des sauvegardes planifiées, sur disque ou vers un stockage S3.

```bash
docker compose pull && docker compose up -d                              # Docker, après changement de version
sudo /opt/beszel/beszel update && sudo systemctl restart beszel-hub      # hub installé par script
```

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| Système en rouge | Port 45876 filtré, ou `HUB_URL` injoignable | Ouvrir le port depuis le hub, ou tester l'adresse avec `curl` depuis la machine |
| `no key provided: must set -key flag, KEY env var` | Clé absente ou vide | Renseigner `KEY` |
| Pas de conteneurs affichés | Socket Docker non accessible | Monter le socket, ou ajouter l'utilisateur `beszel` au groupe `docker` |
| Mot de passe perdu | Compte sans envoi d'e-mail configuré | `beszel superuser upsert adresse@exemple.fr NOUVEAU`, dans le dossier du hub, puis corriger l'utilisateur dans l'administration (`/_/`) |
| Un seul disque visible | Les autres ne sont pas suivis par défaut | `EXTRA_FILESYSTEMS` |

Commandes : [[90-aide-memoire|aide-mémoire]].
