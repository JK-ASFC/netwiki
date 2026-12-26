---
title: PairDrop
description: PairDrop — partage de fichiers entre appareils depuis le navigateur, façon AirDrop (GPLv3, fondé sur Snapdrop) : installation Docker, Docker Compose et Node.js, en-tête X-Forwarded-For et découverte, nginx et Apache, appairage et salons publics, serveur TURN coturn, repli WebSocket, limitation de débit, client en ligne de commande, sécurité et dépannage.
tags: [pairdrop, snapdrop, webrtc, partage de fichiers, coturn]
icon: info
verifie: 2026-12-26
version_testee: PairDrop 1.11.5
source: https://github.com/schlagmichdoch/PairDrop
---

**PairDrop** envoie des fichiers d'un appareil à l'autre, dans le navigateur, sans compte ni installation. Le transfert se fait **directement** entre les appareils (WebRTC) : le serveur les met en relation et ne stocke rien.

| Mode | Qui voit qui |
| --- | --- |
| Réseau local | Les appareils qui ont la même adresse IP publique, ou des adresses privées |
| Appareils appairés | Lien durable, créé avec un code à 6 chiffres ou un QR code |
| Salon public | Temporaire, rejoint par un code à 5 lettres ou un QR code |

## Installation

```yaml
# compose.yaml
services:
  pairdrop:
    image: ghcr.io/schlagmichdoch/pairdrop
    container_name: pairdrop
    restart: unless-stopped
    environment:
      - WS_FALLBACK=false
      - RATE_LIMIT=false
      - RTC_CONFIG=false
      - DEBUG_MODE=false
    ports:
      - "127.0.0.1:3000:3000"
```

```bash
docker compose up -d
curl -I http://127.0.0.1:3000
```

L'image `lscr.io/linuxserver/pairdrop` existe aussi ; elle accepte `PUID`, `PGID` et `TZ`.

Avec Node.js :

```bash
git clone https://github.com/schlagmichdoch/PairDrop.git && cd PairDrop
npm install
npm start -- --localhost-only              # port 3000, écoute locale
npm run start:prod -- --localhost-only     # redémarrage automatique et limitation de débit
```

> [!NOTE]
> Lors de notre essai du 26/12/2026 (Node.js 22), les versions **1.11.4 et 1.11.5** installées depuis les sources s'arrêtaient au démarrage : `The requested module 'ua-parser-js' does not provide an export named 'default'`. La version **1.11.2** démarrait : `git checkout v1.11.2`, puis `npm ci`. Les images Docker n'ont pas été essayées.

## Le reverse proxy est indispensable

PairDrop regroupe les appareils d'après leur adresse IP. Sans l'en-tête `X-Forwarded-For`, **tous les visiteurs se voient entre eux**. Le HTTPS est nécessaire pour installer l'application, garder l'appairage et recevoir les notifications.

```nginx
server {
    listen 443 ssl;
    server_name drop.corp.exemple.fr;
    ssl_certificate     /etc/ssl/certs/drop.crt;
    ssl_certificate_key /etc/ssl/private/drop.key;
    expires epoch;

    location / {
        proxy_connect_timeout 300;
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Connection "upgrade";
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header X-Forwarded-For $remote_addr;
    }
}
```

Apache, avec les modules `proxy`, `proxy_http` et `proxy_wstunnel` : `ProxyPass / http://127.0.0.1:3000/ upgrade=websocket`.

Pour contrôler, démarrer un court moment avec `DEBUG_MODE=true` : le journal affiche `PairDrop uses:` suivi de l'adresse retenue, qui doit être l'adresse publique de l'appareil. **Couper ensuite ce mode**, il journalise les adresses des visiteurs.

## Réglages

| Variable | Rôle |
| --- | --- |
| `PORT` | Port du serveur Node.js (3000) |
| `RATE_LIMIT` | 1000 requêtes par 5 minutes et par client. La valeur est le nombre de proxys traversés |
| `IPV6_LOCALIZE` | Nombre de groupes IPv6 comparés, de 1 à 7 ; `4` regroupe un même `/64` |
| `RTC_CONFIG` | Fichier JSON des serveurs STUN et TURN |
| `WS_FALLBACK` | Passage par le serveur si WebRTC est bloqué, par exemple par un VPN |
| `SIGNALING_SERVER` | Utiliser le serveur de mise en relation d'une autre instance |

Pour trouver la bonne valeur de `RATE_LIMIT`, démarrer avec `DEBUG_MODE=true` et `RATE_LIMIT=1`, ouvrir `/ip` et augmenter la valeur d'un en un jusqu'à y lire sa propre adresse publique.

> [!WARNING]
> Avec `WS_FALLBACK=true`, les fichiers passent par le serveur, qui peut les **lire**. À réserver à une instance de confiance.

## Transferts entre réseaux : serveur TURN

Entre deux réseaux différents, il faut un relais TURN. Le dépôt fournit `docker-compose-coturn.yml` :

```bash
mkdir ssl                                   # y copier le certificat et sa clé
openssl dhparam -out ./ssl/dhparams.pem 4096
cp rtc_config_example.json rtc_config.json
cp turnserver_example.conf turnserver.conf
# Remplacer <DOMAIN>, username et password dans les deux fichiers
docker compose -f docker-compose-coturn.yml up -d
```

Ports à ouvrir : **3478** et **5349** en TCP et UDP, **10000 à 20000** en TCP et UDP.

## Ligne de commande

L'archive `pairdrop-cli.zip` des versions ouvre le navigateur avec les fichiers déjà chargés :

```bash
pairdrop -d "https://drop.corp.exemple.fr/"   # choisir son instance
pairdrop rapport.pdf photos/                  # envoyer des fichiers ou des dossiers
pairdrop -t "texte à envoyer"
```

## Sauvegarder et mettre à jour

Le serveur ne garde aucun fichier : sauvegarder `compose.yaml`, `rtc_config.json`, `turnserver.conf` et les certificats suffit. Mettre à jour avec `docker compose pull && docker compose up -d`. L'appairage est conservé dans chaque navigateur.

## Dépannage

| Symptôme | Cause et solution |
| --- | --- |
| Des inconnus apparaissent | `X-Forwarded-For` absent : corriger le proxy, contrôler avec `DEBUG_MODE` |
| Deux appareils du même réseau ne se voient pas | L'un sort en IPv6 : `IPV6_LOCALIZE=4` ; sinon les appairer |
| Le transfert ne démarre pas à travers un VPN | WebRTC bloqué : serveur TURN, ou `WS_FALLBACK=true` |
| Pas d'installation ni de notification | Site servi en HTTP : passer en HTTPS |
| Tous les clients bloqués en même temps | `RATE_LIMIT` mal réglé : la limite s'applique au proxy et non au client |

Suite : [[90-aide-memoire|aide-mémoire]] · [[03-projectsend-pingvin|ProjectSend et Pingvin Share]] pour un envoi différé par lien.
