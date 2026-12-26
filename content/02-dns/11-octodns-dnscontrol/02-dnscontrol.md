---
title: DNSControl
description: Gérer ses zones DNS dans un fichier dnsconfig.js — installation, creds.json, import d'une zone, preview et push, fichiers BIND, fournisseur OVH, contrôle automatique, sauvegarde et dépannage.
tags: [dnscontrol, dns, infrastructure as code, git, bind, ovh]
icon: file-code
verifie: 2026-12-26
version_testee: DNSControl 5.13.0
source: https://docs.dnscontrol.org/
---

**DNSControl** décrit toutes les zones dans un fichier `dnsconfig.js`. La commande `preview` montre les changements, `push` les applique. C'est un seul programme, sans environnement à préparer, pour Linux, Windows et macOS. [[01-octodns|octoDNS]] est l'équivalent en YAML.

> [!WARNING]
> Tout enregistrement absent du fichier est **supprimé** chez le fournisseur. Importer la zone avant le premier `push`. L'option `NO_PURGE` dans la zone conserve les enregistrements inconnus.

## Installer

```bash
curl -fLO https://github.com/DNSControl/dnscontrol/releases/download/v5.13.0/dnscontrol-5.13.0.amd64.deb
sudo apt install ./dnscontrol-5.13.0.amd64.deb
dnscontrol version
```

Sur macOS :

```bash
brew trust --formula dnscontrol/tap/dnscontrol
brew install DNSControl/tap/dnscontrol
```

Pour Windows, prendre l'archive de la [page des versions](https://github.com/DNSControl/dnscontrol/releases).

## Déclarer les fournisseurs

`dnscontrol init` pose les questions et crée les fichiers. Le fichier `creds.json` peut aussi s'écrire à la main :

```json
{
  "bind": { "TYPE": "BIND", "directory": "zones" },
  "none": { "TYPE": "NONE" },
  "ovh": {
    "TYPE": "OVH",
    "app-key": "$OVH_APP_KEY",
    "app-secret-key": "$OVH_APP_SECRET_KEY",
    "consumer-key": "$OVH_CONSUMER_KEY",
    "endpoint": "eu"
  }
}
```

Une valeur qui commence par `$` est lue dans une variable d'environnement. Ne jamais envoyer un vrai secret dans Git, même dans un dépôt privé.

## Décrire une zone

```javascript
// dnsconfig.js
D("corp.exemple.fr", REGISTRAR("none"), SERVICE("bind"),
    DefaultTTL("1h"),
    NAMESERVER("ns1.corp.exemple.fr."),
    A("ns1", "192.0.2.53"),
    A("@", "192.0.2.10"),
    A("www", "192.0.2.11"),
    A("mail", "192.0.2.25"),
    MX("@", 10, "mail.corp.exemple.fr."),
    TXT("@", "v=spf1 mx -all"),
);
```

`REGISTRAR("none")` laisse la délégation chez le bureau d'enregistrement telle quelle. `SERVICE` désigne une entrée de `creds.json`.

## Importer une zone existante

```bash
dnscontrol get-zones --format=djs --out=brouillon.js bind corp.exemple.fr
```

Relire `brouillon.js`, puis le recopier dans `dnsconfig.js`.

## Simuler puis appliquer

```bash
dnscontrol check                              # syntaxe, sans contacter le fournisseur
dnscontrol fmt                                # remise en forme
dnscontrol preview                            # changements prévus
dnscontrol push                               # application
dnscontrol preview --domains corp.exemple.fr  # une seule zone
```

## Cas de BIND

Le fournisseur `BIND` écrit des **fichiers de zone** dans le dossier indiqué, qui doit exister avant :

```bash
mkdir -p zones
dnscontrol push
```

Il ne les copie pas sur le serveur et ne recharge pas BIND. Contrôler puis déployer :

```bash
named-checkzone corp.exemple.fr zones/corp.exemple.fr.zone
sudo rndc reload corp.exemple.fr
```

Pour modifier directement un serveur en marche avec une clé TSIG, utiliser le fournisseur `AXFRDDNS`.

## Contrôle automatique

Dans une chaîne d'intégration, `preview` commente la demande de fusion et `push` s'exécute après la fusion. Pour repérer une modification faite à la main chez le fournisseur :

```bash
dnscontrol preview --expect-no-changes        # code de sortie 1 s'il y a un écart
```

## Sauvegarde et mise à jour

- **À sauvegarder** : le dépôt Git avec `dnsconfig.js`. Garder les clés dans un coffre.
- **Mise à jour** : installer la nouvelle version, puis lancer `dnscontrol preview`. Aucun changement ne doit apparaître.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Suppressions inattendues | Zone non importée | `get-zones`, ou `NO_PURGE` le temps de compléter |
| Échec d'écriture avec BIND | Dossier `zones` absent | `mkdir zones` |
| Clé refusée | Variable vide ou droits insuffisants | `dnscontrol check-creds ovh OVH` |
| Nom complété deux fois | Point final oublié | Finir les noms complets par un point |
| BIND garde l'ancienne zone | Fichier non déployé | Copier le fichier, puis `rndc reload` |

## Voir aussi

- [[90-aide-memoire|Aide-mémoire octoDNS et DNSControl]]
- [[02-dns/01-bind9/01-presentation|BIND9]]
