---
title: Présentation, installation et utilisation
description: Pomerium — proxy d'accès selon l'identité : installation par paquet, binaire ou Docker, fournisseur OIDC, routes, politiques PPL, en-têtes d'identité, accès SSH et TCP, licence, sauvegarde, mise à jour et dépannage.
tags: [pomerium, zero trust, proxy, oidc, ppl, ssh, tcp]
icon: info
verifie: 2026-12-25
version_testee: Pomerium 0.34.4
source: https://www.pomerium.com/docs/deploy/core
---

**Pomerium** place un contrôle d'identité devant les applications internes. À chaque requête, il vérifie la session et la politique de la route, puis transmet au serveur. Il remplace un VPN pour des usages web, SSH ou base de données. Cette fiche porte sur **Pomerium Core**, que l'on gère soi-même ; Pomerium Zero ajoute une console hébergée par l'éditeur.

> [!warning] Licence des binaires officiels
> Le code source est sous Apache 2.0. Depuis la 0.34.0, les binaires et images officiels sont sous une licence distincte : ils sont gratuits pour les particuliers et pour les organisations de moins de 10 millions de dollars de revenus **et** de moins de 100 personnes. Au-delà, il faut une licence commerciale ou compiler soi-même.

## Installation

Avec Docker, voir plus bas. Sous Linux, le dépôt officiel fournit des paquets :

```bash
curl -1sLf 'https://dl.cloudsmith.io/public/pomerium/pomerium/setup.deb.sh' -o pomerium-depot.sh
less pomerium-depot.sh               # relire avant d'exécuter
sudo -E bash pomerium-depot.sh
sudo apt-get update && sudo apt-get install pomerium
```

Autorisez le service à écouter sur le port 443 :

```bash
echo -e "[Service]\nAmbientCapabilities=CAP_NET_BIND_SERVICE" | sudo SYSTEMD_EDITOR=tee systemctl edit pomerium
```

Avec Docker :

```yaml compose.yaml
services:
  pomerium:
    image: pomerium/pomerium:v0.34.4
    restart: unless-stopped
    ports:
      - 443:443
      - 80:80
    volumes:
      - ./config.yaml:/pomerium/config.yaml:ro
      - pomerium-donnees:/data
    healthcheck:
      test: ["CMD", "pomerium", "health"]
      interval: 30s
      timeout: 5s
      retries: 5

volumes:
  pomerium-donnees:
```

## Configuration

Dans votre fournisseur d'identité, par exemple [[05-keycloak/01-presentation-installation|Keycloak]], créez un client confidentiel avec l'adresse de retour `https://authenticate.corp.exemple.fr/oauth2/callback`. Générez deux secrets différents avec `head -c32 /dev/urandom | base64`.

```yaml config.yaml
address: :443
autocert: true

authenticate_service_url: https://authenticate.corp.exemple.fr
idp_provider: oidc
idp_provider_url: https://sso.corp.exemple.fr/realms/corp
idp_client_id: pomerium
idp_client_secret: secret-du-client

shared_secret: PREMIER_SECRET
cookie_secret: SECOND_SECRET

databroker_storage_type: file
databroker_storage_connection_string: file:///data/pomerium

routes:
  - from: https://grafana.corp.exemple.fr
    to: http://10.0.40.10:3000
    pass_identity_headers: true
    policy:
      - allow:
          and:
            - domain:
                is: corp.exemple.fr
            - claim/groups: supervision
        deny:
          or:
            - email:
                is: stagiaire@corp.exemple.fr
```

`autocert` obtient les certificats auprès de Let's Encrypt : les ports 80 et 443 doivent être joignables depuis Internet, car la validation par DNS n'est pas prise en charge. Avec une autorité interne, remplacez-le par `certificate_file` et `certificate_key_file`.

Sans `authenticate_service_url`, Pomerium utilise le service d'authentification **hébergé par l'éditeur**.

## Politiques

Une route est ouverte si au moins une règle `allow` correspond et si aucune règle `deny` ne correspond. Sans règle `allow`, l'accès est refusé.

| Critère | Correspond à |
| --- | --- |
| `email`, `domain` | Adresse ou domaine de l'adresse |
| `claim/groups` | Valeur exacte d'une revendication du jeton |
| `authenticated_user` | Toute personne connectée |
| `source_ip` | Adresse ou réseau d'origine |
| `http_method`, `http_path` | Méthode ou chemin |
| `client_certificate` | Certificat présenté par le client |
| `accept` | Tout le monde, **sans connexion** |

Les critères se combinent avec `and`, `or`, `not` et `nor`. N'employez qu'un opérateur par règle. Le critère `groups`, sans `claim/`, est réservé à l'édition Enterprise.

Avec `pass_identity_headers`, l'application reçoit un jeton signé dans `X-Pomerium-Jwt-Assertion`. Elle doit en vérifier la signature, et n'être joignable que depuis Pomerium.

## SSH et autres flux TCP

```yaml config.yaml
  - from: tcp+https://ssh.corp.exemple.fr:22
    to: tcp://10.0.10.21:22
    policy:
      - allow:
          or:
            - email:
                is: jean@corp.exemple.fr
```

Sur le poste, installez `pomerium-cli` :

```bash
ssh -o ProxyCommand='pomerium-cli tcp --listen - %h:%p' ssh.corp.exemple.fr
pomerium-cli tcp ssh.corp.exemple.fr:22 --listen :2222     # port local, pour un autre client
```

Le navigateur s'ouvre pour la connexion si aucune session n'existe.

## Vérifier

```bash
pomerium health -v
curl -sI https://grafana.corp.exemple.fr | grep -i '^location'      # renvoi vers authenticate.…
```

## Sauvegarde et mise à jour

Sauvegardez `config.yaml`, ses secrets et `/data`. Avec le stockage `memory`, choisi par défaut, un redémarrage oblige tout le monde à se reconnecter. Plusieurs instances demandent PostgreSQL.

Lisez toujours les [notes de mise à jour](https://www.pomerium.com/docs/deploy/upgrading). Depuis la 0.34.3, `address` et `grpc_address` doivent être différents, et en mode services séparés les proxys se mettent à jour avant le service `authorize`.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Accès refusé après connexion | Aucune règle `allow` ne correspond | Vérifier l'adresse et les revendications du jeton |
| `claim/groups` ne correspond jamais | Le fournisseur n'envoie pas `groups` | Ajouter la revendication au client OIDC |
| Reconnexion à chaque redémarrage | Stockage en mémoire ou secret régénéré | Fixer `shared_secret` et utiliser `file` |
| Certificat non délivré | Ports 80 et 443 fermés, ou DNS erroné | Ouvrir les ports ; essayer d'abord `autocert_use_staging` |

Les versions officielles envoient des statistiques d'usage, sans noms ni adresses. Pour les désactiver :

```yaml config.yaml
runtime_flags:
  product_analytics: false
```
