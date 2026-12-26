---
title: GLAuth
description: GLAuth — serveur LDAP en un binaire et un fichier TOML pour laboratoires, tests et petits parcs : comptes, groupes, droit de recherche, LDAPS, double authentification, limitation des échecs, relais vers un annuaire existant et dépannage.
tags: [glauth, ldap, annuaire, toml, homelab, totp]
icon: file-key
verifie: 2026-12-25
version_testee: GLAuth 2.4.0
source: https://glauth.github.io/
---

**GLAuth** (MIT) est un serveur LDAP dont tout l'annuaire tient dans un fichier. Il est pratique pour tester une application ou centraliser les comptes d'un petit parc géré par Ansible. Il n'a pas d'interface pour gérer les comptes : dans ce cas, voyez [[01-lldap|LLDAP]].

La version 2.4.0 date d'avril 2025. Vérifiez l'activité du projet avant de l'adopter pour un service durable.

## Installation

Téléchargez le binaire de votre système depuis les [versions publiées](https://github.com/glauth/glauth/releases), ou utilisez l'image :

```bash
docker run -d --name glauth --restart unless-stopped \
  -p 389:3893 -p 636:3894 \
  -v "$PWD/glauth.cfg:/app/config/config.cfg:ro" \
  -v "$PWD/glauth.crt:/app/config/glauth.crt:ro" \
  -v "$PWD/glauth.key:/app/config/glauth.key:ro" \
  glauth/glauth
```

N'utilisez pas les certificats d'exemple de l'image en production. Dans le conteneur, `cert` et `key` désignent les chemins `/app/config/…`.

## Configuration

Calculez l'empreinte de chaque mot de passe, sans retour à la ligne :

```bash
read -rs MDP; printf '%s' "$MDP" | openssl dgst -sha256; unset MDP
```

```toml glauth.cfg
watchconfig = true

[ldap]
  enabled = true
  listen = "127.0.0.1:3893"
  tls = false

[ldaps]
  enabled = true
  listen = "0.0.0.0:3894"
  cert = "glauth.crt"
  key = "glauth.key"

[backend]
  datastore = "config"
  baseDN = "dc=corp,dc=exemple,dc=fr"

[behaviors]
  LimitFailedBinds = true
  NumberOfFailedBinds = 3
  PeriodOfFailedBinds = 10
  BlockFailedBindsFor = 60
  PruneSourceTableEvery = 600
  PruneSourcesOlderThan = 600

[[users]]
  name = "svc-ldap"
  uidnumber = 5001
  primarygroup = 5502
  passsha256 = "empreinte-du-compte-de-service"
    [[users.capabilities]]
    action = "search"
    object = "*"

[[users]]
  name = "jean"
  givenname = "Jean"
  sn = "Martin"
  mail = "jean@corp.exemple.fr"
  uidnumber = 5002
  primarygroup = 5501
  othergroups = [5503]
  passsha256 = "empreinte-de-jean"

[[groups]]
  name = "personnel"
  gidnumber = 5501

[[groups]]
  name = "services"
  gidnumber = 5502

[[groups]]
  name = "admins"
  gidnumber = 5503
```

```bash
glauth -c glauth.cfg
```

`watchconfig` recharge les comptes et groupes à chaud, mais pas les sections `[ldap]`, `[ldaps]`, `[backend]` et `[api]`.

SHA-256 simple se casse vite si le fichier fuit : préférez des mots de passe longs, ou `passbcrypt` (empreinte bcrypt codée en hexadécimal), et limitez la lecture du fichier au compte du service.

## Vérifier

Un compte sans droit `search` peut s'authentifier, mais pas interroger l'annuaire. Seul le compte de service doit pouvoir chercher.

```bash
ldapsearch -LLL -x -H ldap://localhost:3893 -D cn=svc-ldap,ou=services,dc=corp,dc=exemple,dc=fr -W \
  -b dc=corp,dc=exemple,dc=fr cn=jean
```

Le DN de liaison reprend le groupe principal : `cn=jean,ou=personnel,dc=corp,dc=exemple,dc=fr`. Dans la réponse, `memberOf` prend la forme `ou=admins,ou=groups,dc=corp,dc=exemple,dc=fr`. Copiez cette valeur dans les filtres de vos applications.

## Autres fonctions

| Besoin | Réglage |
| --- | --- |
| Double authentification | `otpsecret` sur le compte ; le code se tape à la suite du mot de passe |
| Mots de passe d'application | `passappsha256`, liste d'empreintes |
| Relayer un annuaire existant | `datastore = "ldap"` et `servers = ["ldaps://srv1:636"]` |
| Base SQL | Image `glauth/glauth-plugins` ; les extensions ne marchent pas sous Windows |
| Statistiques web | Section `[api]`, à garder sur `127.0.0.1:5555` |

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| `Insufficient access (50)` | Le compte n'a pas le droit `search` | Ajouter `[[users.capabilities]]` au compte de service |
| `Server is unwilling to perform (53)` après plusieurs échecs | Adresse bloquée par `LimitFailedBinds` | Attendre `BlockFailedBindsFor` secondes |
| `Can't contact LDAP server (-1)` en LDAPS | Certificat non reconnu, ou nom différent de celui du certificat | Vérifier le nom et l'autorité du client |
| L'exploration de l'arbre est incomplète | Limite connue du serveur | Interroger avec des filtres précis |
