---
title: sslh (plusieurs protocoles sur un port)
description: sslh — partager le port 443 entre HTTPS, SSH, OpenVPN et d'autres protocoles : installation Debian, Ubuntu, RHEL, FreeBSD, macOS, options du service, fichier de configuration avec SNI et ALPN, adresse IP réelle des clients et dépannage.
tags: [sslh, multiplexeur, port 443, ssh, https, openvpn, sni]
icon: split
verifie: 2026-12-25
version_testee: sslh 1.22c
source: https://github.com/yrutschle/sslh
---

**sslh** (licence GPL) écoute sur un seul port et regarde les premiers octets de chaque connexion pour l'envoyer au bon service. Usage typique : joindre SSH par le port 443 depuis un réseau qui bloque le port 22, tout en gardant un site HTTPS sur ce port.

sslh ne déchiffre rien. Pour répartir des sites HTTPS selon leur contenu, utilisez [[01-haproxy/01-presentation|HAProxy]].

## Installation

| Système | Commande |
| --- | --- |
| Debian / Ubuntu | `sudo apt install sslh` |
| Fedora, RHEL (avec EPEL) | `sudo dnf install sslh` |
| FreeBSD | `sudo pkg install sslh` |
| macOS | `brew install sslh` |
| Windows | Pas de version native : utiliser WSL |

Le paquet Debian fournit deux programmes : `sslh`, qui crée un processus par connexion, et `sslh-select`, qui traite tout dans un seul processus. Le service est **désactivé** tant qu'il n'est pas configuré.

## Libérer le port 443

Le serveur web ne doit plus occuper le port 443 sur l'adresse publique. Faites-le écouter en local seulement :

```apache
# Apache : /etc/apache2/ports.conf
Listen 127.0.0.1:443
```

```nginx
# Nginx, dans chaque bloc server
listen 127.0.0.1:443 ssl;
```

## Configuration simple

```bash /etc/default/sslh
DAEMON_OPTS="--user sslh --listen 10.0.10.5:443 --ssh 127.0.0.1:22 --tls 127.0.0.1:443"
```

Indiquez l'adresse de la machine, et non `0.0.0.0` : le serveur web occupe déjà `127.0.0.1:443`.

```bash
sudo systemctl restart apache2            # ou nginx
sudo systemctl enable --now sslh
ssh -p 443 admin@srv-app.corp.exemple.fr
curl -I https://srv-app.corp.exemple.fr/
```

| Option | Envoie vers |
| --- | --- |
| `--ssh` | Serveur SSH |
| `--tls` | Serveur HTTPS |
| `--openvpn` | OpenVPN en TCP |
| `--http` | HTTP en clair |
| `--xmpp`, `--tinc`, `--socks5` | Service correspondant |
| `--anyprot` | Destination par défaut, si rien n'est reconnu |
| `--on-timeout` | Protocole choisi quand le client reste muet |

## Fichier de configuration

Il permet de choisir la destination selon le nom demandé (SNI) :

```text /etc/sslh.cfg
foreground: true;
inetd: false;
numeric: true;
timeout: 2;
user: "sslh";

listen:
(
    { host: "10.0.10.5"; port: "443"; }
);

protocols:
(
    { name: "ssh"; host: "127.0.0.1"; port: "22"; },
    { name: "tls"; host: "10.0.10.20"; port: "443"; sni_hostnames: [ "intranet.corp.exemple.fr" ]; },
    { name: "tls"; host: "127.0.0.1"; port: "443"; },
    { name: "http"; host: "127.0.0.1"; port: "80"; }
);
```

Les règles sont essayées dans l'ordre : placez la règle `tls` sans nom **après** les plus précises. `alpn_protocols` filtre de la même façon sur le protocole annoncé.

```bash
sudo sslh -F /etc/sslh.cfg                # essai au premier plan
```

Dans `/etc/default/sslh`, remplacez ensuite les options par `DAEMON_OPTS="-F /etc/sslh.cfg"`.

## Adresse réelle des clients

Le service final voit l'adresse de sslh, pas celle du client. Conséquence : les journaux et les outils comme Fail2ban ne voient que `127.0.0.1`.

`--transparent` conserve l'adresse d'origine, sous Linux seulement. Cette option demande des règles `iptables` et de routage, décrites dans la documentation du projet.

> [!WARNING]
> Ne laissez pas Fail2ban bannir `127.0.0.1` : tous les utilisateurs perdraient l'accès.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| `Address already in use` | Le serveur web occupe encore le port 443 | Le faire écouter sur `127.0.0.1:443` |
| Le service ne démarre pas après l'installation | `<change-me>` encore présent dans `/etc/default/sslh` | Indiquer l'adresse d'écoute |
| Connexion SSH qui attend deux secondes | Le client attend que le serveur parle en premier | Normal : délai réglé par `timeout` |
| Mauvais site affiché | Règle `tls` générale placée trop haut | La déplacer en dernier |

Commandes : [[90-aide-memoire|aide-mémoire]].
