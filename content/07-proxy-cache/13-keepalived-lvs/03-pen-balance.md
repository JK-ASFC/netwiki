---
title: Pen et Balance
description: Pen et Balance — petits répartiteurs de charge TCP en espace utilisateur pour Linux et BSD : installation, syntaxe de lancement (port d'écoute, serveurs amont, connexions maximales), persistance par adresse client, en-tête X-Forwarded-For (Pen), port de contrôle penctl, mode interactif de Balance, service systemd, cas d'usage (laboratoire, petite répartition TCP) et limites face à HAProxy et LVS.
tags: [pen, balance, répartition de charge, tcp, proxy]
icon: info
---

**Pen** et **Balance** sont des répartiteurs **TCP** minimalistes : une ligne de commande suffit pour répartir un port entre plusieurs serveurs. Ils dépannent en laboratoire ou pour un service interne simple ; pour la production, préférez [[01-haproxy/01-presentation|HAProxy]] (contrôles de santé riches, TLS, statistiques) ou [[02-lvs-ipvs|LVS]] (performance noyau).

## Pen

```bash
sudo apt install pen                         # Debian/Ubuntu ; FreeBSD : pkg install pen ; autres : compilation
# Écoute sur 80, répartition tourniquet (-r) entre deux serveurs, X-Forwarded-For (-H), port de contrôle local
sudo pen -u nobody -r -H -C 127.0.0.1:10080 -p /run/pen-web.pid 80 10.0.20.21:8080 10.0.20.22:8080
penctl 127.0.0.1:10080 servers               # état des serveurs
penctl 127.0.0.1:10080 status
```

Sans `-r`, Pen garde un client sur le même serveur (persistance par adresse IP). Option `-f` pour rester au premier plan (service systemd de type `simple`). Pen gère aussi UDP (`-U`) et, selon la compilation, la terminaison TLS.

### Options utiles de Pen

| Option | Rôle |
| --- | --- |
| `-r` | Tourniquet, sans mémoriser les clients |
| `-W` | Répartition selon le poids des serveurs |
| `-h` | Choix initial par empreinte de l'adresse du client |
| `-b 60` | Écarter un serveur en panne pendant 60 s (30 par défaut) |
| `-t 3` | Délai de connexion au serveur (5 s par défaut) |
| `-T 3600` | Oublier un client après une heure (jamais par défaut) |
| `-x 2000` | Connexions simultanées (500 par défaut) |
| `-c 8192` | Clients mémorisés (2048 par défaut) |
| `-e 10.0.20.29:8080` | Serveur de secours, par exemple une page de maintenance |
| `-F /etc/pen/web.cfg` | Fichier de commandes `penctl`, relu au signal `HUP` |

Un serveur se décrit par `hôte:port:max:max-strict:poids:priorité` ; par exemple `10.0.20.21:8080:200` limite à 200 connexions.

### Piloter Pen sans l'arrêter

```bash
penctl 127.0.0.1:10080 server 0 blacklist 600       # retirer le premier serveur pendant 10 minutes
penctl 127.0.0.1:10080 server 1 weight 5
penctl 127.0.0.1:10080 blacklist 60
penctl 127.0.0.1:10080 acl 1 permit 10.0.0.0 255.0.0.0
penctl 127.0.0.1:10080 client_acl 1                 # n'accepter que le réseau interne
penctl 127.0.0.1:10080 write                        # enregistrer la configuration
```

> [!WARNING]
> Le port de contrôle n'a **pas d'authentification**. Gardez-le sur `127.0.0.1`, ou utilisez une socket Unix : `-C /run/pen/ctrl`.

### Service systemd

```ini /etc/systemd/system/pen-web.service
[Unit]
Description=Pen, répartition web
After=network-online.target

[Service]
ExecStart=/usr/bin/pen -f -u nobody -r -H -C 127.0.0.1:10080 80 10.0.20.21:8080 10.0.20.22:8080
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

Pen ne contrôle pas la santé des serveurs à l'avance : il découvre une panne lors d'une connexion, puis écarte le serveur. Une application qui répond en erreur 500 reste donc dans la répartition.

## Balance

```bash
sudo apt install balance                     # selon la distribution, sinon compilation (inlab.net)
sudo balance -f 80 10.0.20.21:8080 10.0.20.22:8080        # -f : premier plan
sudo balance 3306 10.0.20.31:3306 ! 10.0.20.32:3306       # « ! » : groupe de secours utilisé si le premier échoue
```

Commandes : [[90-aide-memoire|aide-mémoire]].
