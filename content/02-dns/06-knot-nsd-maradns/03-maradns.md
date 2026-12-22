---
title: MaraDNS
description: MaraDNS — petit serveur DNS libre et sûr (Sam Trenholme) avec deux démons : maradns (faisant autorité) et Deadwood (résolveur récursif et cache), installation sous Linux et Windows, fichiers mararc et dwood3rc, zones au format csv2, cas d'usage (petits réseaux, DNS interne léger, poste Windows) et limites.
tags: [maradns, deadwood, dns, windows, léger]
icon: globe
verifie: 2026-12-22
version_testee: MaraDNS et Deadwood 2.0.13
source: https://manpages.ubuntu.com/manpages/noble/man1/deadwood.1.html
---

**MaraDNS** (licence BSD) est un serveur DNS minimaliste, conçu pour la sécurité, utilisable sous **Linux** et **Windows** :

| Démon | Rôle |
| --- | --- |
| `maradns` | Faisant autorité (zones au format *csv2*) |
| **Deadwood** | Résolveur récursif avec cache, ou redirecteur vers des résolveurs amont |

Usage : petit réseau, laboratoire, DNS local sur un poste Windows sans rôle serveur. Pour un DNS d'entreprise, préférez [[01-bind9/01-presentation|BIND9]], [[02-unbound/01-presentation-installation|Unbound]] ou [[08-technitium/01-presentation-installation|Technitium]].

## Installation

```bash
sudo apt install maradns maradns-deadwood        # Debian / Ubuntu
# Autres systèmes et Windows : archive depuis maradns.samiam.org (sous Windows, Deadwood s'installe comme service)
```

## Configuration

```text /etc/maradns/mararc
ipv4_bind_addresses = "10.0.10.60"
chroot_dir = "/etc/maradns"
csv2 = {}
csv2["labo.exemple.fr."] = "db.labo"
```

```text /etc/maradns/db.labo
labo.exemple.fr. NS ns1.labo.exemple.fr. ~
ns1.labo.exemple.fr. A 10.0.10.60 ~
srv-test-01.labo.exemple.fr. A 10.0.50.11 ~
labo.exemple.fr. MX 10 mail.labo.exemple.fr. ~
```

```text /etc/maradns/deadwood/dwood3rc
bind_address = "127.0.0.1, 10.0.10.61"
chroot_dir = "/etc/maradns/deadwood"
recursive_acl = "127.0.0.1/8, 10.0.0.0/8"
maradns_uid = 65534
maradns_gid = 65534
maximum_cache_elements = 20000
filter_rfc1918 = 0
reject_mx = 0
upstream_servers = {}
upstream_servers["."] = "10.0.10.53, 10.0.10.54"
upstream_servers["labo.exemple.fr."] = "10.0.10.60"
```

> [!WARNING]
> Deux protections de Deadwood surprennent sur un réseau d'entreprise. `filter_rfc1918` vaut 1 par défaut : les réponses contenant une adresse **privée** sont remplacées par une réponse vide. `reject_mx` vaut 1 par défaut : les questions **MX** restent sans réponse. Les mettre à 0 pour résoudre des noms internes ou servir une messagerie.

`maradns` démarre avec son paquet. Sous Debian et Ubuntu, le paquet `maradns-deadwood` ne contient **que le programme** : ni service, ni configuration. Créer l'unité soi-même :

```ini
# /etc/systemd/system/deadwood.service
[Unit]
Description=Deadwood, résolveur DNS de MaraDNS
After=network-online.target
Wants=network-online.target

[Service]
ExecStart=/usr/sbin/deadwood -f /etc/maradns/deadwood/dwood3rc
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

```bash
sudo mkdir -p /etc/maradns/deadwood                 # puis y écrire dwood3rc
sudo systemctl daemon-reload && sudo systemctl enable --now deadwood
sudo systemctl restart maradns
dig @10.0.10.60 srv-test-01.labo.exemple.fr         # MaraDNS (autoritaire)
dig @10.0.10.61 srv-test-01.labo.exemple.fr         # Deadwood (récursif)
```

MaraDNS et Deadwood utilisent tous deux le port 53 : leur donner des adresses différentes.

## Écrire les fichiers

Les deux fichiers de configuration suivent une syntaxe proche de Python :

- un paramètre commence **en première colonne**, sans espace devant ;
- les textes sont entre guillemets, les nombres sans guillemets ;
- un dictionnaire (`csv2`, `upstream_servers`) est créé vide avec `= {}` avant d'être rempli ;
- un nom de domaine se termine par un point : `"labo.exemple.fr."`.

### Zones au format csv2

Chaque enregistrement a la forme `nom [+durée] [type] données ~` :

```text
labo.exemple.fr.             SOA ns1.labo.exemple.fr. admin@labo.exemple.fr. /serial 7200 3600 604800 1800 ~
srv-test-01.%                FQDN4 10.0.50.11 ~
wiki.%                       +300 CNAME srv-test-01.% ~
_http._tcp.%                 SRV 0 0 80 srv-test-01.% ~
%                            TXT 'v=spf1 mx -all' ~
```

| Écriture | Effet |
| --- | --- |
| `%` | Nom de la zone |
| `+300` | Durée de vie en secondes (86400 par défaut) |
| `FQDN4` / `FQDN6` | Crée l'adresse **et** l'enregistrement inverse (PTR) |
| `/serial` | Numéro de série calculé d'après la date du fichier |

SOA et NS sont facultatifs : MaraDNS les fabrique s'ils manquent.

## Outils et migration

```bash
askmara Asrv-test-01.labo.exemple.fr. 10.0.10.60    # question de type A (lettre A collée au nom)
fetchzone exemple.fr 10.0.10.53 > db.exemple        # copier une zone par transfert, au format csv2
bind2csv2 -c exemple.fr.zone                        # convertir un fichier BIND (écrase le .csv2 existant)
```

`fetchzone` exige que le serveur source autorise le transfert de zone.

## Dépannage

| Symptôme | Cause probable |
| --- | --- |
| Deadwood répond sans adresse pour un nom interne | `filter_rfc1918` resté à 1 |
| Aucune réponse aux questions MX | `reject_mx` resté à 1 |
| Aucune réponse pour un poste | Son réseau manque dans `recursive_acl` |
| Deadwood s'arrête avec « All bind_address values must be in recursive_acl » | Ses propres adresses d'écoute doivent aussi figurer dans `recursive_acl` |
| Deadwood s'arrête au démarrage, autre cas | Lancer `sudo deadwood -f /etc/maradns/deadwood/dwood3rc` à la main pour lire l'erreur ; souvent un espace en début de ligne ou un `= {}` oublié |
| Réponses tronquées | Le DNS sur TCP est désactivé par défaut : `tcp_listen = 1` |

Limites : pas de DNSSEC signé pour les zones servies, peu d'outils d'administration ; projet maintenu par une seule personne.

Commandes : [[90-aide-memoire|aide-mémoire]].
