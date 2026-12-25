---
title: Backrest — interface web pour restic
description: Backrest — interface web et planificateur pour restic : installation Linux, macOS, Windows et Docker, port 9898, dépôts, plans de sauvegarde, rétention, prune et check planifiés, restauration, notifications et hooks, variables BACKREST_, proxy HTTPS, métriques Prometheus et équivalents en ligne de commande.
tags: [backrest, restic, interface web, sauvegarde, planification, docker]
icon: layout-dashboard
verifie: 2026-12-25
version_testee: Backrest 1.15.1
source: https://garethgeorge.github.io/backrest/introduction/getting-started
---

**Backrest** ajoute à [[01-presentation-installation|restic]] une interface web et un planificateur : sauvegardes, rétention, vérifications et restaurations se règlent à la souris. Les dépôts restent des **dépôts restic ordinaires**, utilisables avec la commande `restic`, et un dépôt existant peut être importé. Si restic est absent, Backrest télécharge une version adaptée.

## Installation

| Système | Méthode |
| --- | --- |
| Linux (systemd, OpenRC), macOS | Script officiel ci-dessous |
| macOS (Homebrew) | `brew tap garethgeorge/homebrew-backrest-tap`, `brew trust garethgeorge/backrest-tap`, `brew install backrest`, puis `brew services start backrest` |
| Windows | Installateur `Backrest-setup-[arch].exe` de la page des versions, avec icône de notification |
| Arch Linux | Paquet `backrest` de l'AUR, maintenu par un tiers |
| Docker | `ghcr.io/garethgeorge/backrest` |

```bash
curl -fsSL https://raw.githubusercontent.com/garethgeorge/backrest/main/install.sh -o install.sh
less install.sh                    # relire avant d'exécuter
bash install.sh                    # service de l'utilisateur courant, 127.0.0.1:9898
```

Le service tourne sous votre compte. Pour sauvegarder `/etc` ou les données d'autres comptes, installez-le avec `sudo bash install.sh --root`. Sous macOS, accordez à Backrest l'**accès complet au disque**.

```yaml compose.yaml
services:
  backrest:
    image: ghcr.io/garethgeorge/backrest:latest
    container_name: backrest
    hostname: backrest
    volumes:
      - ./backrest/data:/data
      - ./backrest/config:/config
      - ./backrest/cache:/cache
      - ./backrest/tmp:/tmp
      - /srv/donnees:/userdata:ro
      - /mnt/nas/restic:/repos
    environment:
      - BACKREST_DATA=/data
      - BACKREST_CONFIG=/config/config.json
      - XDG_CACHE_HOME=/cache
      - TMPDIR=/tmp
      - TZ=Europe/Paris
    ports:
      - "127.0.0.1:9898:9898"
    restart: unless-stopped
```

Gardez un `hostname` fixe. Les données sont ici montées en lecture seule : pour restaurer, choisissez un autre dossier monté en écriture.

## Mise en route

1. Ouvrir `http://localhost:9898`, choisir l'**identifiant d'instance** (définitif) et créer le compte.
2. **Add Repo** : URI restic (`/repos/srv-web-01`, `sftp:sauv@nas.corp.exemple.fr:/volume1/restic`, `s3:…`), mot de passe, variables d'environnement éventuelles, puis politiques **prune** et **check**.
3. Pour un dépôt existant, cliquer sur **Index Snapshots** afin d'importer son historique.
4. **Add Plan** : dépôt, chemins, exclusions, planification (intervalle ou expression cron) et rétention (nombre ou durée).

<!-- CAPTURE: Tableau de bord Backrest avec un plan de sauvegarde | _assets/backrest-tableau-de-bord.png -->

> [!WARNING]
> `config.json` contient les mots de passe des dépôts. Conservez-en une copie chiffrée ailleurs : sans mot de passe, aucune restauration n'est possible.

## Tâches courantes

| Tâche | Dans Backrest | Avec restic |
| --- | --- | --- |
| Appliquer la rétention | Politique du plan | `restic forget --keep-daily 7 --keep-weekly 4` |
| Libérer l'espace | Politique *prune* du dépôt | `restic prune` |
| Vérifier le dépôt | Politique *check* du dépôt | `restic check` |
| Restaurer | Instantané, **Snapshot Browser**, icône de restauration, **Restore to path** | `restic restore latest --target /srv/restauration` |

## Notifications et scripts

Un *hook* associe un événement à une action : Discord, Slack, Gotify, Shoutrrr, Healthchecks, commande ou conteneur Docker. Pour exporter une base avant la copie, utilisez une commande sur `CONDITION_SNAPSHOT_START` avec `ON_ERROR_CANCEL` : la sauvegarde est annulée si l'export échoue. Ajoutez au minimum une alerte sur `CONDITION_ANY_ERROR`.

## Exploitation

| Variable | Rôle | Défaut (Linux) |
| --- | --- | --- |
| `BACKREST_PORT` | Adresse et port | `127.0.0.1:9898` (`0.0.0.0:9898` en conteneur) |
| `BACKREST_CONFIG` | Configuration | `~/.config/backrest/config.json` |
| `BACKREST_DATA` | Données et historique | `~/.local/share/backrest` |
| `BACKREST_RESTIC_COMMAND` | Binaire restic imposé | version gérée par Backrest |

- **Accès distant** : laissez l'écoute locale et publiez l'interface derrière un proxy HTTPS ([[07-proxy-cache/04-traefik/01-presentation-installation|Traefik]], [[05-web/04-caddy/01-presentation-installation|Caddy]]).
- **Mot de passe oublié** : supprimer la clé `"users"` de `config.json`, puis redémarrer le service.
- **Supervision** : métriques Prometheus sur `/metrics`, avec l'authentification de l'interface. Surveillez l'âge de `backrest_last_task_completion_timestamp_seconds`.
- **Plusieurs machines** : la synchronisation *Multihost* regroupe l'historique de plusieurs instances, reliées par un jeton d'appairage.

Voir aussi : [[02-retention-automatisation-exploitation|rétention et automatisation de restic]] · [[90-aide-memoire|aide-mémoire]].
