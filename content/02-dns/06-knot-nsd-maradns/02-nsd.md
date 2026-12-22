---
title: NSD
description: NSD (Name Server Daemon, NLnet Labs) — serveur DNS uniquement faisant autorité, sobre et sûr, utilisé par des serveurs racine et OpenBSD, installation, nsd.conf (zones primaires et secondaires, TSIG, notify, provide-xfr, request-xfr), contrôle à distance (nsd-control), vérification des zones (nsd-checkzone), DNSSEC (signature externe avec ldns-signzone) et association avec Unbound.
tags: [nsd, dns, autoritaire, nlnet labs, axfr, tsig, openbsd]
icon: globe
verifie: 2026-12-22
version_testee: NSD 4.8.0
source: https://manpages.ubuntu.com/manpages/noble/man5/nsd.conf.5.html
---

**NSD** (BSD, NLnet Labs) ne fait **que** répondre pour ses zones : pas de récursion, pas de cache, une surface d'attaque minimale. Il est utilisé par plusieurs serveurs **racine** et inclus dans **OpenBSD**. Architecture courante : NSD pour les zones publiques + [[02-unbound/01-presentation-installation|Unbound]] comme résolveur interne.

## Installation

```bash
sudo apt install nsd                  # Debian / Ubuntu
sudo dnf install nsd                  # RHEL / Rocky (EPEL), Fedora
pkg install nsd                       # FreeBSD (base d'OpenBSD : déjà présent)
sudo nsd-control-setup                # clés pour nsd-control
```

## Configuration

```yaml /etc/nsd/nsd.conf
server:
  ip-address: 0.0.0.0
  ip-address: ::
  hide-version: yes
  zonesdir: "/etc/nsd/zones"

remote-control:
  control-enable: yes

key:
  name: "transfert"
  algorithm: hmac-sha256
  secret: "Rk9PQkFSY2xlVFNJR3BhcnRhZ2Vl"

zone:
  name: "exemple.fr"
  zonefile: "exemple.fr.zone"
  notify: 203.0.113.54 transfert
  provide-xfr: 203.0.113.54 transfert
```

Secondaire :

```yaml
zone:
  name: "exemple.fr"
  zonefile: "exemple.fr.zone"
  allow-notify: 203.0.113.53 transfert
  request-xfr: AXFR 203.0.113.53 transfert
```

```bash
sudo nsd-checkconf /etc/nsd/nsd.conf
sudo nsd-checkzone exemple.fr /etc/nsd/zones/exemple.fr.zone
sudo systemctl enable --now nsd
sudo nsd-control reload exemple.fr ; sudo nsd-control zonestatus exemple.fr
```

Sous Debian et Ubuntu, `nsd.conf` inclut tous les fichiers de `/etc/nsd/nsd.conf.d/*.conf` : y placer sa configuration évite les conflits lors des mises à jour du paquet.

Exemple de zone complète :

```text
$ORIGIN exemple.fr.
$TTL 3600
@       IN SOA ns1.exemple.fr. admin.exemple.fr. ( 2026122201 7200 3600 1209600 3600 )
        IN NS  ns1.exemple.fr.
        IN NS  ns2.exemple.fr.
        IN MX  10 mail.exemple.fr.
ns1     IN A   203.0.113.53
ns2     IN A   203.0.113.54
mail    IN A   203.0.113.25
www     IN CNAME mail
```

Augmenter le numéro de série à chaque modification, sinon les secondaires ne se mettent pas à jour.

## Gérer beaucoup de zones : les motifs

Un **motif** (`pattern`) regroupe les options communes ; `%s` est remplacé par le nom de la zone. Il permet aussi d'ajouter des zones **sans redémarrer** :

```yaml
pattern:
  name: "clients"
  zonefile: "%s.zone"
  notify: 203.0.113.54 transfert
  provide-xfr: 203.0.113.54 transfert

zone:
  name: "exemple.net"
  include-pattern: "clients"
```

```bash
sudo nsd-control addzone exemple.org clients       # conservée après redémarrage
sudo nsd-control changezone exemple.org autre-motif
sudo nsd-control delzone exemple.org               # le fichier de zone reste sur le disque
sudo nsd-control addzones < zones.txt              # une ligne « zone motif » par zone
```

Une zone écrite dans `nsd.conf` ne peut être ni modifiée ni supprimée par ces commandes : éditer le fichier, puis `sudo nsd-control reconfig`.

## Durcir un serveur public

```yaml
server:
  hide-version: yes
  hide-identity: yes
  refuse-any: yes              # réponse tronquée aux requêtes ANY en UDP
  minimal-responses: yes       # paquets plus petits
  rrl-ratelimit: 200           # réponses par seconde et par réseau source (0 = illimité)
  rrl-slip: 2                  # une réponse bloquée sur deux est tronquée : un client légitime repasse en TCP
```

La limitation de débit (**RRL**) évite que le serveur serve d'amplificateur. Elle regroupe les sources par /24 en IPv4 et /64 en IPv6. Avec `verbosity: 2`, les réseaux bloqués sont inscrits au journal.

## Chiffrer les transferts de zone (XoT)

Le primaire écoute en TLS sur le port 853 ; le secondaire vérifie son nom :

```yaml
# Primaire
server:
  ip-address: 203.0.113.53            # port 53, requêtes ordinaires
  ip-address: 203.0.113.53@853        # port 853, TLS
  tls-service-key: "/etc/nsd/tls/ns1.key"
  tls-service-pem: "/etc/nsd/tls/ns1.crt"
```

```yaml
# Secondaire
server:
  tls-cert-bundle: "/etc/ssl/certs/ca-certificates.crt"
tls-auth:
  name: "primaire"
  auth-domain-name: ns1.exemple.fr
zone:
  name: "exemple.fr"
  zonefile: "exemple.fr.zone"
  allow-notify: 203.0.113.53 transfert
  request-xfr: AXFR 203.0.113.53@853 transfert primaire
```

Changer la clé ou le certificat demande un **redémarrage** : un simple rechargement ne suffit pas.

## DNSSEC

NSD sert des zones déjà signées : signer avec `ldns-signzone` (paquet `ldns-utils`) ou un outil comme OpenDNSSEC, puis recharger.

```bash
ldns-keygen -a ECDSAP256SHA256 -k exemple.fr       # KSK
ldns-keygen -a ECDSAP256SHA256 exemple.fr          # ZSK
ldns-signzone -n exemple.fr.zone Kexemple.fr.+013+12345 Kexemple.fr.+013+54321
```

Pour une signature automatique, préférez [[01-knot-dns|Knot DNS]].

## Exploitation

| Commande | Rôle |
| --- | --- |
| `nsd-control status` | État ; code de sortie 3 si le serveur est arrêté |
| `nsd-control reload <zone>` | Relire un fichier de zone modifié |
| `nsd-control reconfig` | Appliquer clés, motifs et zones ajoutés (pas l'adresse d'écoute : redémarrer) |
| `nsd-control zonestatus <zone>` | Série servie, état `master`, `ok`, `refreshing` ou `expired` |
| `nsd-control transfer <zone>` | Secondaire : demander une mise à jour maintenant |
| `nsd-control force_transfer <zone>` | Secondaire : transfert complet, même si la série est identique |
| `nsd-control write <zone>` | Écrire sur disque une zone reçue |
| `nsd-control stats_noreset` | Compteurs (requêtes, types, codes de réponse) sans remise à zéro |
| `nsd-control add_tsig <nom> <secret>` | Ajouter une clé TSIG **en mémoire** : la reporter dans `nsd.conf`, sinon elle disparaît au redémarrage |

## Dépannage

| Symptôme | Piste |
| --- | --- |
| Secondaire en `expired` | Plus aucun transfert réussi : pare-feu (TCP 53 ou 853), adresse absente de `provide-xfr`, clé TSIG différente |
| La zone modifiée n'est pas propagée | Numéro de série non augmenté ; sinon `nsd-control notify <zone>` |
| Échec TSIG alors que la clé est bonne | Horloges décalées entre les deux serveurs |
| `nsd-control` refuse la connexion | `nsd-control-setup` non lancé ou `control-enable` absent ; port 8952 en local |

Commandes : [[90-aide-memoire|aide-mémoire]].
