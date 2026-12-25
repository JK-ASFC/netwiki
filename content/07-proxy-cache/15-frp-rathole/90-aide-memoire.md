---
title: frp et rathole — aide-mémoire des commandes
description: Commandes frps, frpc et rathole : lancement, vérification de configuration, état et rechargement des proxys, arrêt, génération de clés Noise, journaux systemd.
tags: [aide-mémoire, frp, frps, frpc, rathole, tunnel]
icon: terminal
verifie: 2026-12-25
version_testee: frp 0.72.1, rathole 0.5.0
source: https://github.com/fatedier/frp
---

Explications : [[01-frp|frp]] · [[02-rathole|rathole]].

## frp

```bash
frps -c /etc/frp/frps.toml                 # lancer le serveur
frpc -c /etc/frp/frpc.toml                 # lancer un client
frps verify -c /etc/frp/frps.toml          # vérifier la configuration
frpc verify -c /etc/frp/frpc.toml
frps --version

# Avec webServer.port défini dans frpc.toml
frpc status -c /etc/frp/frpc.toml          # état de chaque proxy
frpc reload -c /etc/frp/frpc.toml          # relire proxys et visiteurs
frpc stop -c /etc/frp/frpc.toml            # arrêter le client

journalctl -u frps -f
curl -u admin http://127.0.0.1:7500/api/serverinfo      # état du serveur en JSON
```

| Clé | Fichier | Rôle |
| --- | --- | --- |
| `bindPort` | frps | Port des clients (7000) |
| `allowPorts` | frps | Ports publics autorisés |
| `subDomainHost` | frps | Domaine des sous-domaines HTTP |
| `transport.tls.force` | frps | Refuser les clients sans TLS |
| `remotePort` | frpc | Port ouvert sur le serveur |
| `secretKey` | frpc | Clé d'un accès `stcp` ou `xtcp` |

## rathole

```bash
rathole --server /etc/rathole/server.toml
rathole --client /etc/rathole/client.toml
rathole --genkey                           # paire de clés Noise
RUST_LOG=debug rathole --client /etc/rathole/client.toml
journalctl -u rathole-client -f
```
