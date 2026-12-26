---
title: Présentation, installation et configuration
description: Scrutiny — tableau de bord SMART pour disques durs, SSD et NVMe : image Docker tout-en-un ou collecteurs répartis, installation manuelle, collector.yaml et scrutiny.yaml, cartes RAID, planification, notifications, seuils par disque et dépannage.
tags: [scrutiny, smart, smartctl, smartmontools, disque, nvme, raid, supervision]
icon: info
verifie: 2026-12-25
version_testee: Scrutiny 0.11.0
source: https://github.com/AnalogJ/scrutiny
---

**Scrutiny** (licence MIT) relève les données **SMART** des disques avec `smartctl` et garde leur historique. Il ajoute aux seuils des fabricants, souvent trop tolérants, des taux de panne observés sur un grand parc de disques.

| Composant | Rôle |
| --- | --- |
| **web** | Interface et API, port 8080 |
| **collecteur** | Lance `smartctl` sur chaque machine, une fois par jour, et envoie le résultat |
| **InfluxDB** | Historique des mesures, port 8086 |

> [!IMPORTANT]
> Scrutiny prévient d'une panne probable. Il ne remplace ni le RAID, ni les sauvegardes. Son interface n'a pas de connexion par mot de passe : placez-la derrière un proxy inverse avec authentification.

## Une seule machine : image tout-en-un

Listez d'abord les disques avec `sudo smartctl --scan`, puis déclarez-les tous :

```yaml compose.yaml
services:
  scrutiny:
    image: ghcr.io/analogj/scrutiny:v0.11.0-omnibus
    container_name: scrutiny
    restart: unless-stopped
    cap_add:
      - SYS_RAWIO
      - SYS_ADMIN          # seulement avec des disques NVMe
    ports:
      - "127.0.0.1:8080:8080"
    volumes:
      - /run/udev:/run/udev:ro
      - ./config:/opt/scrutiny/config
      - ./influxdb:/opt/scrutiny/influxdb
    devices:
      - /dev/sda
      - /dev/sdb
      - /dev/nvme0
    environment:
      COLLECTOR_CRON_SCHEDULE: "0 6 * * *"
```

```bash
docker compose up -d
docker exec scrutiny /opt/scrutiny/bin/scrutiny-collector-metrics run      # relevé immédiat
```

<!-- CAPTURE: tableau de bord Scrutiny avec l'état et la température des disques | _assets/scrutiny-tableau.png -->

## Plusieurs machines

Installez **web** et InfluxDB une seule fois, puis un collecteur par serveur :

```bash
docker run -d --restart unless-stopped \
  -v /run/udev:/run/udev:ro \
  --cap-add SYS_RAWIO \
  --device=/dev/sda \
  --device=/dev/sdb \
  -e COLLECTOR_API_ENDPOINT=http://10.0.10.15:8080 \
  -e COLLECTOR_HOST_ID=srv-fichiers \
  --name scrutiny-collector \
  ghcr.io/analogj/scrutiny:v0.11.0-collector
```

`COLLECTOR_HOST_ID` regroupe les disques par machine dans l'interface. Le dépôt fournit un fichier Compose complet pour la partie centrale (`docker/example.hubspoke.docker-compose.yml`).

## Collecteur sans Docker

Il faut `smartctl` 7 ou plus récent.

```bash
sudo apt install smartmontools          # Debian, Ubuntu
sudo mkdir -p /opt/scrutiny/bin
sudo wget -O /opt/scrutiny/bin/scrutiny-collector-metrics \
  https://github.com/AnalogJ/scrutiny/releases/latest/download/scrutiny-collector-metrics-linux-amd64
sudo chmod +x /opt/scrutiny/bin/scrutiny-collector-metrics
sudo /opt/scrutiny/bin/scrutiny-collector-metrics run --api-endpoint "http://10.0.10.15:8080" --host-id srv-fichiers
```

Comparez l'empreinte du fichier avec celle de la page des versions, puis planifiez la dernière commande avec cron. Le projet publie aussi des exécutables pour FreeBSD, macOS et Windows ; sous Windows, la planification se fait avec le Planificateur de tâches, en mode administrateur.

## Configurer le collecteur

```yaml /opt/scrutiny/config/collector.yaml
version: 1
host:
  id: srv-fichiers
devices:
  # Ignorer un disque
  - device: /dev/sdc
    ignore: true
  # Forcer le type quand la détection échoue
  - device: /dev/sda
    type: 'sat'
  # Disques derrière une carte MegaRAID
  - device: /dev/bus/0
    type:
      - megaraid,14
      - megaraid,15
```

Avec une carte RAID et Docker, passez aussi au conteneur le périphérique que montre `smartctl --scan`.

## Notifications et seuils

```yaml /opt/scrutiny/config/scrutiny.yaml
version: 1
notify:
  on_missed_upload: true         # prévenir quand un disque n'envoie plus rien
  upload_period: 24h
  on_smartctl_error: true
  urls:
    - "discord://jeton@identifiant"
devices:
  - scrutiny_uuid: 9a4d34b5-b2ee-51ef-8506-90eea09be417
    attribute_overrides:
      # Erreurs CRC : souvent un câble, pas le disque
      - protocol: ATA
        attribute_id: "199"
        warn_threshold: 100
        fail_threshold: 500
```

`scrutiny_uuid` est la fin de l'adresse de la page du disque. E-mail, ntfy, Gotify, Teams, Slack, Telegram et d'autres services sont acceptés. Dans l'adresse d'un service, les caractères spéciaux du mot de passe doivent être encodés.

```bash
curl -X POST http://localhost:8080/api/health/notify      # envoyer une notification d'essai
```

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| Tableau de bord vide | Aucun relevé encore fait | Lancer le collecteur à la main |
| Un disque manque | Périphérique non transmis au conteneur | L'ajouter sous `devices` |
| Un NVMe ne remonte rien | Droit manquant | Ajouter `SYS_ADMIN` |
| Données incomplètes derrière un RAID | Type mal détecté | Fixer `type` dans `collector.yaml` |
| Disque signalé en panne pour des erreurs CRC anciennes | Compteur qui ne redescend jamais | Vérifier le câble, puis `attribute_overrides` |
| Alerte « envoi manqué » sur un disque en veille | Relevé sauté volontairement | `on_missed_upload: false` pour ce disque |

Commandes : [[90-aide-memoire|aide-mémoire]].
