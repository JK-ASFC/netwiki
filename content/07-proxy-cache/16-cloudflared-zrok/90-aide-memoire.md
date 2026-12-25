---
title: Cloudflare Tunnel et zrok — aide-mémoire des commandes
description: Commandes cloudflared (login, create, route dns, run, info, ingress validate, service install, access ssh, diag) et zrok2 (enable, status, share public, share private, access private, create name, disable).
tags: [aide-mémoire, cloudflared, zrok, zrok2, tunnel]
icon: terminal
source: https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/
---

Explications : [[01-cloudflared|Cloudflare Tunnel]] · [[02-zrok|zrok]].

## cloudflared

```bash
cloudflared tunnel login
cloudflared tunnel create srv-app
cloudflared tunnel list
cloudflared tunnel info srv-app                             # connecteurs actifs
cloudflared tunnel route dns srv-app intranet.exemple.fr
cloudflared tunnel token srv-app                            # jeton pour lancer le tunnel ailleurs
cloudflared tunnel run srv-app
cloudflared tunnel run --token-file /etc/cloudflared/jeton  # sans exposer le jeton dans la liste des processus
cloudflared tunnel cleanup srv-app                          # retirer les connexions mortes
cloudflared tunnel delete srv-app

cloudflared tunnel --config /etc/cloudflared/config.yml ingress validate
cloudflared tunnel --config /etc/cloudflared/config.yml ingress rule https://intranet.exemple.fr/

sudo cloudflared service install JETON_DU_TUNNEL
sudo cloudflared service uninstall
journalctl -u cloudflared -f
cloudflared tunnel --metrics 127.0.0.1:20241 ready          # code de retour utilisable par une sonde
cloudflared tunnel diag                                     # rapport de diagnostic
```

## zrok

```bash
zrok2 enable JETON_DU_COMPTE
zrok2 status
zrok2 disable                                               # retirer l'autorisation de cette machine
zrok2 share public 8080
zrok2 share private --backend-mode tcpTunnel localhost:22
zrok2 access private --bind 127.0.0.1:2222 JETON_DU_PARTAGE
zrok2 list namespaces
zrok2 create name demo
zrok2 share public http://127.0.0.1:8080 --name-selection public:demo
zrok2 config set apiEndpoint https://zrok.exemple.fr        # instance auto-hébergée
```
