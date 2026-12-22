---
title: RavenDB
description: RavenDB — base documentaire ACID en .NET (Windows, Linux, macOS, ARM) avec interface d'administration Studio : licence Community gratuite (limites de cœurs et de mémoire, enregistrement), installation (archive, paquet .deb, Docker, service Windows), assistant de configuration sécurisé (certificats, domaine ravendb.run ou certificat propre), Studio, collections, index et requêtes RQL, cluster et réplication, sauvegardes périodiques, rvn admin-channel.
tags: [ravendb, nosql, document, .net, acid, studio]
icon: info
---

**RavenDB** est une base documentaire **transactionnelle** (ACID multi-documents) très appréciée des équipes .NET, avec une interface web complète (**Studio**). La licence **Community** est gratuite (enregistrement requis) avec des limites de cœurs et de mémoire par nœud ; les fonctions avancées (chiffrement au repos, certaines intégrations) demandent une licence payante.

## Installation

```bash
# Linux (Debian/Ubuntu) : paquet .deb depuis ravendb.net/download
sudo apt install ./ravendb_*_amd64.deb      # service ravendb, assistant sur http://127.0.0.1:53700 (indiqué à l'installation)
# Archive (Linux, macOS, Windows) : ./run.sh (Linux/macOS) ou .\run.ps1 puis .\setup-as-service.ps1 (Windows)
docker run -d -p 8080:8080 -p 38888:38888 ravendb/ravendb
```

L'**assistant de configuration** propose : sécurisé avec certificat Let's Encrypt et sous-domaine `*.ravendb.run`, sécurisé avec votre propre certificat, ou non sécurisé (laboratoire uniquement). Il génère le **certificat client d'administration** (`.pfx`) à importer dans le navigateur.

| Port | Usage |
| --- | --- |
| 443 ou 8080 | HTTP(S) : Studio, API, clients |
| 38888 | TCP entre nœuds du cluster et réplication |

## Utilisation

- Studio : bases, collections, documents, **index** (Map/Reduce), requêtes **RQL** (`from Equipements where Site = "paris"`), tâches (sauvegardes périodiques, réplication externe, ETL vers SQL ou Elasticsearch).
- Console serveur : `rvn admin-channel` (Linux) pour les commandes d'administration locales (réinitialiser un certificat, voir l'état).

## Configuration

Avec le paquet Debian, la configuration est dans `/etc/ravendb/settings.json` et les données dans `/var/lib/ravendb/data`.

```json
{
  "ServerUrl": "https://0.0.0.0:443",
  "PublicServerUrl": "https://ravendb.corp.exemple.fr",
  "DataDir": "/var/lib/ravendb/data",
  "Setup.Mode": "None",
  "Security.Certificate.Path": "/etc/ravendb/serveur.pfx"
}
```

RavenDB **refuse de démarrer** en HTTP sur une adresse accessible du réseau, sauf si `Security.UnsecuredAccessAllowed` l'autorise (`None`, `Local`, `PrivateNetwork`, `PublicNetwork` ; `Local` par défaut). Sans certificat, toute personne qui atteint le port est administratrice : ne changez cette valeur que dans un laboratoire isolé.

## Licence Community

L'éditeur annonce 3 nœuds, 3 cœurs et 6 Gio de mémoire pour l'ensemble du cluster. La licence dure un an et se renouvelle. Le serveur doit utiliser la **dernière version majeure**, sinon l'accès au Studio est bloqué : prévoyez les mises à jour.

## Sauvegarde et restauration

- Une **tâche de sauvegarde périodique** crée des sauvegardes complètes et incrémentales. Elle se définit dans le Studio, base par base.
- Réglez la **rétention** dans cette tâche : sans elle, les sauvegardes s'accumulent sans fin. Une complète n'est supprimée qu'une fois toutes ses incrémentales périmées.
- Les sauvegardes de type *snapshot*, plus rapides à restaurer, demandent une licence Enterprise.
- La restauration crée une **nouvelle** base. Ses tâches (sauvegarde, ETL, réplication) y sont réactivées : désactivez-les pour un simple essai, sinon elles écriront vers les destinations de production.

## Console d'administration

```bash
sudo rvn admin-channel          # sur le serveur lui-même, avec des droits suffisants
```

```text
ravendb> info                    (version, mémoire, adresse)
ravendb> log on info             (afficher les journaux)
ravendb> gc 2                    (libérer la mémoire inutilisée)
```

La commande `stats` ne fonctionne que dans la console du serveur, pas par ce canal.

Interface : [[05-interface-graphique|interfaces graphiques]] · commandes : [[90-aide-memoire|aide-mémoire]].
