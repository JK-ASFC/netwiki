---
title: frp (Fast Reverse Proxy)
description: frp — publier un service situé derrière un NAT via un serveur relais (Linux, Windows, macOS) : installation, frps.toml et frpc.toml, jeton dans un fichier, TLS, ports autorisés, sous-domaines HTTP, accès privé STCP, service systemd, tableau de bord, métriques et dépannage.
tags: [frp, frps, frpc, tunnel, nat, proxy inverse, stcp, toml]
icon: info
verifie: 2026-12-25
version_testee: frp 0.72.1
source: https://github.com/fatedier/frp
---

**frp** (licence Apache 2.0, écrit en Go) rend accessible un service placé derrière un NAT ou un pare-feu, sans ouvrir de port entrant de ce côté. Il se compose de deux programmes :

- **`frps`**, le serveur, sur une machine joignable depuis Internet ;
- **`frpc`**, le client, à côté du service à publier. C'est lui qui ouvre la connexion vers `frps`.

| Type | Usage | Ce qui s'ouvre sur le serveur |
| --- | --- | --- |
| `tcp`, `udp` | SSH, base de données, DNS… | Le port `remotePort` |
| `http`, `https` | Plusieurs sites sur un même port, distingués par leur nom | `vhostHTTPPort`, `vhostHTTPSPort` |
| `stcp` | Accès réservé aux clients qui connaissent une clé | Rien |
| `xtcp` | Comme `stcp`, en pair à pair quand les NAT le permettent | Rien |

Pour relier deux réseaux entiers, préférez un VPN comme [[03-wireguard/01-presentation-installation|WireGuard]]. Pour un relais encore plus léger : [[02-rathole|rathole]].

## Installation

L'archive de la [page des versions](https://github.com/fatedier/frp/releases) contient `frps`, `frpc` et leurs fichiers d'exemple. Elle existe pour Linux, Windows, macOS et FreeBSD. Sous Linux, une fois l'archive extraite :

```bash
sudo install -m 755 frps /usr/local/bin/frps          # sur le serveur
sudo install -m 755 frpc /usr/local/bin/frpc          # sur le client
sudo install -d -m 750 /etc/frp
frps --version
```

Avec Go, les deux programmes se compilent depuis les sources du dépôt.

> [!NOTE]
> Beaucoup d'anciens tutoriels montrent des fichiers `.ini`. Ce format est abandonné : utilisez TOML, YAML ou JSON.

## Le serveur

Créez d'abord un jeton, à copier à l'identique sur chaque client :

```bash
openssl rand -hex 32 | sudo tee /etc/frp/jeton > /dev/null
sudo chmod 600 /etc/frp/jeton
```

```toml /etc/frp/frps.toml
bindPort = 7000

auth.method = "token"
auth.tokenSource.type = "file"
auth.tokenSource.file.path = "/etc/frp/jeton"

# Refuser les clients qui n'utilisent pas TLS
transport.tls.force = true

# Seuls ports que les clients peuvent ouvrir
allowPorts = [
  { start = 6000, end = 6099 }
]

# Sites HTTP : intranet.tunnel.exemple.fr, etc.
vhostHTTPPort = 8080
subDomainHost = "tunnel.exemple.fr"

# Tableau de bord, en local seulement
webServer.addr = "127.0.0.1"
webServer.port = 7500
webServer.user = "admin"
webServer.password = "MdpTableau2026"
```

```bash
sudo frps verify -c /etc/frp/frps.toml      # « syntax is ok »
sudo frps -c /etc/frp/frps.toml             # essai au premier plan
```

Ouvrez dans le pare-feu le port 7000/TCP, les ports de `allowPorts` et, si besoin, le port HTTP. Pour les sous-domaines, un enregistrement DNS `*.tunnel.exemple.fr` doit pointer vers le serveur.

## Le client

```toml /etc/frp/frpc.toml
serverAddr = "tunnel.exemple.fr"
serverPort = 7000

auth.method = "token"
auth.tokenSource.type = "file"
auth.tokenSource.file.path = "/etc/frp/jeton"

# Nécessaire pour frpc status, reload et stop
webServer.addr = "127.0.0.1"
webServer.port = 7400

# SSH de cette machine : port 6000 du serveur
[[proxies]]
name = "ssh-srv-app"
type = "tcp"
localIP = "127.0.0.1"
localPort = 22
remotePort = 6000

# Site interne : http://intranet.tunnel.exemple.fr:8080
[[proxies]]
name = "intranet"
type = "http"
localIP = "10.0.10.20"
localPort = 80
subdomain = "intranet"
```

```bash
sudo frpc verify -c /etc/frp/frpc.toml
sudo frpc -c /etc/frp/frpc.toml
ssh -p 6000 admin@tunnel.exemple.fr         # depuis n'importe où
```

`frpc` peut publier une autre machine de son réseau : il suffit d'indiquer son adresse dans `localIP`. Pour un nom de domaine complet, remplacez `subdomain` par `customDomains = ["intranet.exemple.fr"]`.

> [!WARNING]
> Un port `tcp` publié est ouvert à tout Internet. Pour SSH ou RDP, préférez l'accès privé ci-dessous.

## Accès privé (STCP)

Avec `stcp`, aucun port n'est ouvert sur le serveur. Seul un autre `frpc`, muni de la même clé, atteint le service.

Sur la machine qui héberge le service :

```toml
[[proxies]]
name = "ssh-prive"
type = "stcp"
secretKey = "CleTresLongue2026"
localIP = "127.0.0.1"
localPort = 22
```

Sur le poste qui veut s'y connecter, en plus des lignes `serverAddr` et `auth` habituelles :

```toml
[[visitors]]
name = "ssh-prive-visiteur"
type = "stcp"
serverName = "ssh-prive"
secretKey = "CleTresLongue2026"
bindAddr = "127.0.0.1"
bindPort = 6022
```

```bash
ssh -p 6022 admin@127.0.0.1
```

Si les clients déclarent un `user` différent, ajoutez au proxy `allowUsers = ["nom"]` : sans cette ligne, seuls les visiteurs du même utilisateur sont acceptés.

## Vérifier l'identité du serveur

TLS est activé par défaut entre `frpc` et `frps`, mais le client **ne vérifie pas** le certificat du serveur. Pour l'imposer, installez un certificat sur le serveur et indiquez au client à quelle autorité se fier :

```toml
# frps.toml
transport.tls.certFile = "/etc/frp/serveur.crt"
transport.tls.keyFile = "/etc/frp/serveur.key"
```

```toml
# frpc.toml : certificat d'une autorité interne
transport.tls.trustedCaFile = "/etc/frp/ca.crt"
# ou, avec un certificat public (Let's Encrypt)
# transport.tls.useSystemCa = true
```

## Service systemd

```ini /etc/systemd/system/frpc.service
[Unit]
Description=Client frp
Wants=network-online.target
After=network-online.target

[Service]
ExecStart=/usr/local/bin/frpc -c /etc/frp/frpc.toml
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Pour le serveur, le même fichier sous le nom `frps.service`, avec `ExecStart=/usr/local/bin/frps -c /etc/frp/frps.toml`.

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now frpc
```

`Restart=always` compte : par défaut, `frpc` s'arrête si sa première connexion au serveur échoue.

## Sonde, répartition et métriques

```toml
# frpc.toml : retirer le service s'il ne répond plus
[[proxies]]
name = "web-1"
type = "tcp"
localPort = 80
remotePort = 6080
loadBalancer.group = "web"
loadBalancer.groupKey = "CleDuGroupe2026"
healthCheck.type = "tcp"
healthCheck.timeoutSeconds = 3
healthCheck.maxFailed = 3
healthCheck.intervalSeconds = 10
```

Un second client qui déclare le même groupe, la même clé et le même `remotePort` partage les connexions, réparties au hasard.

Pour [[02-prometheus/01-presentation-installation|Prometheus]], `metricsServer.addr` et `metricsServer.port` dans `frps.toml` ouvrent `/metrics` sur un port séparé. Ils remplacent `enablePrometheus`, déconseillé.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| `token in login doesn't match token from configuration` | Jeton différent entre client et serveur | Recopier le fichier de jeton |
| `start error` et `port not allowed` dans `frpc status` | `remotePort` hors de `allowPorts` | Choisir un port autorisé ou élargir la plage |
| `frpc status` échoue | `webServer.port` absent de `frpc.toml` | Ajouter `webServer.addr` et `webServer.port` |
| Le site répond « not found » | Nom demandé différent de `subdomain` ou `customDomains` | Vérifier le DNS et l'en-tête `Host` |
| Erreur au démarrage sur un champ inconnu | Faute de frappe : la lecture est stricte | `frps verify` ou `frpc verify` indique la ligne |
| Un changement global n'est pas pris par `frpc reload` | Seuls les proxys et visiteurs sont rechargés | Redémarrer le service |

Commandes : [[90-aide-memoire|aide-mémoire]].
