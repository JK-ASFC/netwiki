---
title: OpenZiti — aide-mémoire
description: Commandes OpenZiti — quickstart, connexion, identités et inscription, configurations host.v1 et intercept.v1, services, stratégies Bind et Dial, policy-advisor, tunnels, copie de la base.
tags: [aide-mémoire, openziti, ziti, ztna, zero trust]
icon: terminal
---

Explications : [[01-openziti|OpenZiti]].

```bash
# Essai local
ziti edge quickstart --home ~/ziti-essai --ctrl-address 127.0.0.1 --router-address 127.0.0.1 -p 'MotDePasse'
ziti edge login 127.0.0.1:1280 -u admin

# Identités
ziti edge create identity jean -a equipe -o jean.jwt
ziti edge enroll --jwt jean.jwt
ziti edge delete identity jean

# Service et droits
ziti edge create service intranet -c intranet.hote,intranet.client
ziti edge create service-policy intranet-bind Bind --service-roles '@intranet' --identity-roles '#serveurs'
ziti edge create service-policy intranet-dial Dial --service-roles '@intranet' --identity-roles '#equipe'

# Contrôler
ziti edge policy-advisor identities jean intranet -q
ziti edge list edge-routers
ziti edge list terminators

# Tunnels
ziti tunnel host -i serveur.json
ziti tunnel proxy -i jean.json intranet:9000

# Sauvegarde
ziti edge db snapshot
```
