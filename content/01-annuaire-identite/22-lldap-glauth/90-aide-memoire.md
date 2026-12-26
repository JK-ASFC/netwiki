---
title: LLDAP et GLAuth — aide-mémoire des commandes
description: Commandes LLDAP et GLAuth : démarrage, contrôle de santé, changement d'un mot de passe, jeton et requête GraphQL, recherche LDAP et LDAPS, empreinte SHA-256.
tags: [aide-mémoire, lldap, glauth, ldap, ldapsearch]
icon: terminal
---

Explications : [[01-lldap|LLDAP]] · [[02-glauth|GLAuth]].

## LLDAP

```bash
lldap run --config-file /etc/lldap/lldap_config.toml
lldap healthcheck --config-file /etc/lldap/lldap_config.toml
lldap create_schema -d 'postgres://lldap:MotDePasse@srv-db/lldap'     # préparer une base vide
lldap send_test_email --help                                          # tester l'envoi de courriels
```

Changer le mot de passe d'un compte. L'outil lit `LLDAP_USER_PASSWORD` si `--password` est absent :

```bash
lldap_set_password --base-url http://127.0.0.1:17170 --admin-username admin --admin-password "$ADMIN" --username jean
```

Interroger l'API GraphQL :

```bash
URL=http://127.0.0.1:17170
JETON=$(jq -n --arg p "$ADMIN" '{username:"admin",password:$p}' | curl -s -H 'Content-Type: application/json' -d @- $URL/auth/simple/login | jq -r .token)
curl -s -H "Authorization: Bearer $JETON" -H 'Content-Type: application/json' \
  -d '{"query":"{ groups { id displayName } }"}' $URL/api/graphql | jq
```

## GLAuth

```bash
glauth -c glauth.cfg
glauth --version
printf '%s' "$MDP" | openssl dgst -sha256        # valeur de passsha256
```

## Tests LDAP

```bash
ldapwhoami -x -H ldap://127.0.0.1:3890 -D uid=jean,ou=people,dc=corp,dc=exemple,dc=fr -W          # LLDAP
ldapwhoami -x -H ldap://127.0.0.1:3893 -D cn=jean,ou=personnel,dc=corp,dc=exemple,dc=fr -W       # GLAuth
openssl s_client -connect annuaire.corp.exemple.fr:6360 </dev/null | openssl x509 -noout -subject -enddate
```
