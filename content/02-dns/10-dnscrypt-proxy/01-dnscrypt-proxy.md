---
title: dnscrypt-proxy
description: Proxy DNS local qui chiffre les requêtes (DNSCrypt, DNS sur HTTPS) — installation sous Linux, Windows et macOS, choix des serveurs, noms locaux, transfert de zones internes, blocage, relais anonymes, mise à jour et dépannage.
tags: [dnscrypt-proxy, dnscrypt, doh, dns chiffré, vie privée, résolveur]
icon: lock
verifie: 2026-12-26
version_testee: dnscrypt-proxy 2.1.22
source: https://github.com/DNSCrypt/dnscrypt-proxy/wiki
---

**dnscrypt-proxy** répond aux requêtes DNS du poste ou du réseau, puis les envoie **chiffrées** à un résolveur public. Le fournisseur d'accès ne voit plus les noms demandés, et ne peut plus modifier les réponses.

> [!NOTE]
> La configuration, la liste des serveurs, les noms locaux, le blocage et le journal ont été testés. L'envoi vers les serveurs publics est décrit d'après la documentation.

## Installer sous Linux

Le port 53 doit être libre :

```bash
sudo ss -lp 'sport = :domain'
```

Si `systemd-resolved` l'occupe :

```bash
sudo systemctl stop systemd-resolved
sudo systemctl disable systemd-resolved
```

Télécharger l'archive de la [page des versions](https://github.com/DNSCrypt/dnscrypt-proxy/releases), l'extraire dans un dossier définitif comme `/opt/dnscrypt-proxy`, puis, en root dans ce dossier :

```bash
cp example-dnscrypt-proxy.toml dnscrypt-proxy.toml
./dnscrypt-proxy -check
./dnscrypt-proxy                       # essai au premier plan, Ctrl+C pour arrêter
```

Dans un autre terminal, vérifier **avant** de changer le DNS du système :

```bash
./dnscrypt-proxy -resolve example.com
```

Installer ensuite le service :

```bash
./dnscrypt-proxy -service install
./dnscrypt-proxy -service start
```

Faire enfin pointer le système vers `127.0.0.1`, après avoir gardé une copie de l'ancien réglage :

```bash
cp /etc/resolv.conf /etc/resolv.conf.backup
rm -f /etc/resolv.conf
printf 'nameserver 127.0.0.1\noptions edns0\n' > /etc/resolv.conf
```

Les distributions proposent un paquet `dnscrypt-proxy`, souvent plus ancien. S'il utilise l'activation par socket systemd, `listen_addresses` doit valoir `[]`.

## Windows et macOS

Les mêmes archives et la même option `-service install` existent sous Windows, dans un terminal administrateur, et sous macOS. Régler ensuite le DNS de la carte réseau sur `127.0.0.1`.

## Choisir les serveurs

```toml
# dnscrypt-proxy.toml
listen_addresses = ['127.0.0.1:53']

require_dnssec = true      # serveurs qui valident DNSSEC
require_nolog = true       # serveurs qui déclarent ne pas journaliser
require_nofilter = true    # serveurs qui ne filtrent pas
```

Sans autre réglage, le proxy choisit les plus rapides de la liste publique. Pour imposer un choix :

```toml
server_names = ['scaleway-fr', 'cloudflare']
```

Quand `server_names` est rempli, les filtres `require_…` ne s'appliquent plus.

```bash
./dnscrypt-proxy -list         # serveurs retenus par la configuration
./dnscrypt-proxy -list-all     # tous les serveurs connus
./dnscrypt-proxy -show-certs   # certificats des serveurs
```

## Noms locaux et zones internes

```toml
cloaking_rules = 'cloaking-rules.txt'
forwarding_rules = 'forwarding-rules.txt'
```

```text
# cloaking-rules.txt : réponse fixe
nas.lan            192.168.1.20
```

```text
# forwarding-rules.txt : zone envoyée au DNS interne
corp.exemple.fr    192.168.1.53
```

La seconde règle est indispensable sur un poste membre d'un domaine : sans elle, les noms internes partent vers le résolveur public.

## Bloquer des domaines et journaliser

```toml
[blocked_names]
blocked_names_file = 'blocked-names.txt'

[query_log]
file = 'query.log'
```

```text
# blocked-names.txt
ads.*
*.pistage.exemple.fr
```

L'archive contient `utils/generate-domains-blocklist`, qui réunit plusieurs listes publiques. Pour un filtrage avec interface et statistiques, préférer [[02-dns/09-dns-filtrants/01-adguard-home|AdGuard Home]].

> [!WARNING]
> Le journal contient tous les sites consultés. Ne l'activer que le temps d'un diagnostic, ou prévenir les personnes concernées.

## Masquer son adresse au résolveur

Avec un relais, le relais connaît l'adresse du client mais pas la question, et le serveur l'inverse :

```toml
[anonymized_dns]
routes = [
   { server_name='example-server-1', via=['anon-example-1', 'anon-example-2'] }
]
```

Choisir un serveur DNSCrypt et des relais tenus par des organismes différents.

## Sauvegarde et mise à jour

- **À sauvegarder** : `dnscrypt-proxy.toml` et les fichiers de règles.
- **Mise à jour** : remplacer le programme, comparer la configuration avec le nouvel exemple, puis `./dnscrypt-proxy -check` et `./dnscrypt-proxy -service restart`.
- **Retour en arrière** : `cp /etc/resolv.conf.backup /etc/resolv.conf`, puis `-service stop` et `-service uninstall`.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| `address already in use` | Autre service sur le port 53 | `ss -lp 'sport = :domain'` |
| `permission denied` sur le port 53 | Lancement sans droits | Lancer en root ou installer le service |
| `bare keys cannot contain '\n'` | Erreur de syntaxe TOML | `./dnscrypt-proxy -check` |
| Erreur IPv6 au démarrage | IPv6 absent de la machine | Retirer `[::1]:53` de `listen_addresses` |
| Noms internes introuvables | Pas de règle de transfert | Compléter `forwarding-rules.txt` |
| Aucun serveur retenu | Filtres `require_…` trop stricts | Comparer `-list` et `-list-all` |

## Voir aussi

- [[90-aide-memoire|Aide-mémoire dnscrypt-proxy]]
- [[02-dns/02-unbound/01-presentation-installation|Unbound]]
- [[02-dns/09-dns-filtrants/02-pi-hole|Pi-hole]]
