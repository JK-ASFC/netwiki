---
title: zrok
description: zrok 2 — partager un site, un fichier ou un port TCP et UDP sans ouvrir de pare-feu, en public ou en privé, sur OpenZiti : installation de zrok2, activation de l'environnement, partages publics et privés, noms réservés, SSH et bases de données, auto-hébergement et dépannage.
tags: [zrok, zrok2, openziti, tunnel, partage, zero trust]
icon: share-2
source: https://netfoundry.io/docs/zrok/
---

**zrok** (licence Apache 2.0) partage une ressource locale sans port entrant, en s'appuyant sur le réseau **OpenZiti**. Il s'utilise avec le service en ligne de l'éditeur ou avec sa propre instance.

| Partage | Qui y accède | Ce qui peut être partagé |
| --- | --- | --- |
| **Public** | Toute personne qui a l'adresse HTTPS | HTTP seulement : `proxy`, `web`, `drive`, `caddy` |
| **Privé** | Un utilisateur zrok de la même instance qui a reçu le jeton | Tous les modes, dont `tcpTunnel`, `udpTunnel` et `socks` |

> [!NOTE]
> Depuis la version 2, la commande et les paquets s'appellent **`zrok2`**. Les exemples qui utilisent `zrok` concernent la version 1.

## Installation et activation

Sous Linux :

```bash
curl -sSf https://get.openziti.io/install.bash | sudo bash -s zrok2
zrok2 version
```

Pour Windows et macOS, téléchargez l'archive sur la [page des versions](https://github.com/openziti/zrok/releases).

```bash
zrok2 enable JETON_DU_COMPTE      # associe cette machine au compte
zrok2 status                      # « Account Token » et « EnvZId » doivent afficher <<SET>>
```

Avec sa propre instance, indiquez son adresse **avant** l'activation : `zrok2 config set apiEndpoint https://zrok.exemple.fr`.

## Partage public

```bash
zrok2 test endpoint               # petit serveur d'essai sur le port 9090
zrok2 share public 9090           # dans un autre terminal : affiche l'adresse publique
```

Le partage dure tant que la commande tourne. Pour garder la même adresse d'une fois sur l'autre, réservez un nom :

```bash
zrok2 list namespaces
zrok2 create name demo
zrok2 share public http://127.0.0.1:8080 --name-selection public:demo
```

`public` est ici l'espace de noms : prenez celui que montre `list namespaces`.

## Partage privé : SSH ou base de données

```bash
# Sur le serveur : affiche un jeton de partage
zrok2 share private --backend-mode tcpTunnel localhost:22

# Sur le poste, avec ce jeton
zrok2 access private --bind 127.0.0.1:2222 JETON_DU_PARTAGE
ssh -p 2222 admin@127.0.0.1
```

La même méthode convient à PostgreSQL (`localhost:5432`). Pour de l'UDP, utilisez `udpTunnel`.

## Héberger sa propre instance

Une instance demande un contrôleur et un routeur OpenZiti, les paquets `zrok2`, `zrok2-controller`, `zrok2-frontend` et `zrok2-metrics-bridge`, ainsi que RabbitMQ, PostgreSQL et InfluxDB.

| Élément | Valeur |
| --- | --- |
| DNS | `*.zrok.exemple.fr` vers l'adresse publique |
| Certificat | Certificat générique pour `*.zrok.exemple.fr` |
| Configuration | `/etc/zrok2/ctrl.yml` et `/etc/zrok2/frontend.yml` |
| Ports | 443 (visiteurs), 18080 (contrôleur zrok), 1280 (OpenZiti) |

La mise en place complète est longue : suivez le [guide Linux](https://netfoundry.io/docs/zrok/self-hosting/deployment/linux/) ou le [guide Docker](https://netfoundry.io/docs/zrok/self-hosting/deployment/docker/) de l'éditeur. Un compte se crée ensuite avec `zrok2 admin create account`.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| `zrok2 status` sans `<<SET>>` | Machine non activée | `zrok2 enable` avec le jeton du compte |
| Le destinataire ne peut pas ouvrir un partage privé | Pas de compte sur la même instance, ou machine non activée | Lui créer un compte, puis `zrok2 enable` |
| L'adresse publique ne répond plus | La commande `share` s'est arrêtée | La relancer, avec un nom réservé pour garder l'adresse |
| Impossible de publier SSH en public | Les partages publics sont limités à HTTP | Partage privé en `tcpTunnel` |

Commandes : [[90-aide-memoire|aide-mémoire]].
