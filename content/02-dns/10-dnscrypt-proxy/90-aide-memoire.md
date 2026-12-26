---
title: dnscrypt-proxy — aide-mémoire
description: Commandes dnscrypt-proxy — contrôle de la configuration, serveurs disponibles, essai de résolution, service.
tags: [aide-mémoire, dnscrypt-proxy, dns chiffré, doh]
icon: terminal
---

Explications : [[01-dnscrypt-proxy|dnscrypt-proxy]].

```bash
# Contrôler
./dnscrypt-proxy -check
./dnscrypt-proxy -version
./dnscrypt-proxy -list
./dnscrypt-proxy -list-all
./dnscrypt-proxy -show-certs
./dnscrypt-proxy -resolve example.com

# Service (en root, dans le dossier du programme)
./dnscrypt-proxy -service install
./dnscrypt-proxy -service start
./dnscrypt-proxy -service restart
./dnscrypt-proxy -service stop
./dnscrypt-proxy -service uninstall

# Qui occupe le port 53 ?
sudo ss -lp 'sport = :domain'
```
