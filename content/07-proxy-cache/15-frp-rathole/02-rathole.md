---
title: rathole
description: rathole — relais TCP et UDP léger pour traverser un NAT, écrit en Rust : installation, server.toml et client.toml, un jeton par service, chiffrement Noise sans certificat ou TLS, rechargement à chaud, service systemd, journaux et dépannage.
tags: [rathole, tunnel, nat, proxy inverse, noise, rust, toml]
icon: info
verifie: 2026-12-25
version_testee: rathole 0.5.0
source: https://github.com/rapiz1/rathole
---

**rathole** (licence Apache 2.0, écrit en Rust) remplit le même rôle que [[01-frp|frp]] avec moins de fonctions : il relaie des ports TCP et UDP d'une machine située derrière un NAT vers un serveur public. Un seul programme fait les deux rôles, et **chaque service a son propre jeton**.

| | frp | rathole |
| --- | --- | --- |
| Protocoles publiés | TCP, UDP, HTTP, HTTPS | TCP, UDP |
| Port public choisi par | Le client, dans les limites du serveur | Le serveur |
| Chiffrement | TLS par défaut | Aucun par défaut ; Noise ou TLS à activer |
| Accès privé, tableau de bord | Oui | Non |

## Installation

Téléchargez l'exécutable de votre système sur la [page des versions](https://github.com/rapiz1/rathole/releases), ou utilisez l'image Docker `rapiz1/rathole`. Avec Rust, la compilation se fait par `cargo build --release` dans les sources.

```bash
sudo install -m 755 rathole /usr/bin/rathole
sudo install -d -m 750 /etc/rathole
rathole --version
```

## Configuration chiffrée avec Noise

Noise évite de gérer des certificats. Créez une paire de clés, sur n'importe quelle machine :

```bash
rathole --genkey
```

La **clé privée** va sur le serveur, la **clé publique** sur le client. Le client vérifie ainsi l'identité du serveur.

```toml /etc/rathole/server.toml
[server]
bind_addr = "0.0.0.0:2333"

[server.transport]
type = "noise"

[server.transport.noise]
local_private_key = "CLE_PRIVEE"

[server.services.ssh_srv_app]
token = "JetonDuServiceSsh2026"
bind_addr = "0.0.0.0:5202"
```

```toml /etc/rathole/client.toml
[client]
remote_addr = "tunnel.exemple.fr:2333"

[client.transport]
type = "noise"

[client.transport.noise]
remote_public_key = "CLE_PUBLIQUE"

[client.services.ssh_srv_app]
token = "JetonDuServiceSsh2026"
local_addr = "127.0.0.1:22"
```

```bash
sudo chmod 600 /etc/rathole/*.toml
sudo rathole --server /etc/rathole/server.toml      # sur le serveur
sudo rathole --client /etc/rathole/client.toml      # sur le client
ssh -p 5202 admin@tunnel.exemple.fr
```

Le nom du service (`ssh_srv_app`) et son jeton doivent être identiques des deux côtés. Pour un service UDP, ajoutez `type = "udp"` dans les deux fichiers.

> [!WARNING]
> Sans bloc `transport`, le trafic passe en clair (`tcp`). Le jeton authentifie le service mais ne chiffre rien.

## Avec TLS

Le serveur attend un fichier PKCS#12, le client l'autorité qui a signé le certificat :

```toml
# server.toml
[server.transport]
type = "tls"
[server.transport.tls]
pkcs12 = "/etc/rathole/serveur.pfx"
pkcs12_password = "MdpPfx2026"
```

```toml
# client.toml
[client.transport]
type = "tls"
[client.transport.tls]
trusted_root = "/etc/rathole/ca.pem"
hostname = "tunnel.exemple.fr"
```

## Service systemd

```ini /etc/systemd/system/rathole-client.service
[Unit]
Description=Client rathole
After=network.target

[Service]
ExecStart=/usr/bin/rathole --client /etc/rathole/client.toml
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now rathole-client
```

rathole surveille son fichier : un service ajouté ou retiré est pris en compte **sans redémarrage**.

## Réglages utiles

| Clé | Côté | Défaut | Rôle |
| --- | --- | --- | --- |
| `default_token` | Les deux | aucun | Jeton des services qui n'en définissent pas |
| `heartbeat_interval` | Serveur | 30 s | Intervalle des signaux de présence |
| `heartbeat_timeout` | Client | 40 s | Doit rester supérieur à `heartbeat_interval` |
| `retry_interval` | Client | 1 s | Délai entre deux tentatives de connexion |
| `nodelay` | Les deux | `true` | `false` favorise le débit au détriment de la latence |

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| `Service … failed the authentication` côté serveur | Jeton différent | Recopier le jeton du service |
| Le client boucle sans se connecter | Port 2333 fermé, ou transports différents | Ouvrir le port, aligner les blocs `transport` |
| Port public muet | `bind_addr` du service sur `127.0.0.1` ou port filtré | Écouter sur `0.0.0.0` et ouvrir le port |
| Journaux insuffisants | Niveau `info` par défaut | `RUST_LOG=debug rathole …` |

Commandes : [[90-aide-memoire|aide-mémoire]].
