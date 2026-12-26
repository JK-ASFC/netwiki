---
title: ddclient
description: Client DNS dynamique — installation sous Linux, choix de l'adresse IP, exemples OVH, Cloudflare, Gandi et BIND, service, passage à la version 4, sauvegarde et dépannage.
tags: [ddclient, ddns, dyndns, dynhost, ip dynamique, cloudflare, ovh]
icon: refresh-cw
verifie: 2026-12-26
version_testee: ddclient 4.0.0 (protocole nsupdate avec BIND 9)
source: https://ddclient.net/
---

**ddclient** surveille l'adresse IP publique d'une connexion et met à jour un nom DNS quand elle change. Il sert à joindre une box ou un serveur dont l'adresse n'est pas fixe. Il connaît une quarantaine de services.

> [!NOTE]
> La mise à jour a été testée sur un serveur BIND 9. Les exemples OVH, Cloudflare et Gandi viennent de la documentation.

Avec une connexion en **CGNAT**, l'adresse publique est partagée : le nom sera juste, mais aucun port ne pourra être ouvert. Utiliser alors un tunnel, comme [[07-proxy-cache/16-cloudflared-zrok/01-cloudflared|Cloudflare Tunnel]].

## Installer

```bash
sudo apt install ddclient        # Debian, Ubuntu
ddclient --version
```

| Version | Fichier de configuration |
| --- | --- |
| 3.x | `/etc/ddclient.conf` |
| 4.x | `/etc/ddclient/ddclient.conf` |

Le fichier contient des mots de passe : le réserver à root.

```bash
sudo chmod 600 /etc/ddclient/ddclient.conf
```

## Choisir d'où vient l'adresse

| Réglage | Source |
| --- | --- |
| `usev4=webv4` | Un site web qui renvoie l'adresse publique |
| `usev4=ifv4, ifv4=eth0` | Une carte réseau de la machine |
| `usev4=cmdv4, cmdv4=/chemin/script` | Le résultat d'une commande |
| `usev6=webv6` ou `usev6=ifv6, ifv6=eth0` | Mêmes choix en IPv6 |

```bash
ddclient --query                 # adresses trouvées par chaque méthode
ddclient --list-protocols        # services connus
```

> [!WARNING]
> Éviter l'ancien réglage `use=` : avec la version 3.10.0 il provoque des mises à jour répétées chez Cloudflare, Hetzner et d'autres. Écrire `usev4=` et `usev6=`.

## Exemples

```ini
# Réglages communs
daemon=300
syslog=yes
usev4=webv4
```

```ini
# OVH (identifiant DynHost)
protocol=ovh \
login=corp.exemple.fr-maison \
password=MotDePasseDynHost \
maison.corp.exemple.fr
```

```ini
# Cloudflare : jeton limité à la zone, droits « Zone DNS Edit » et « Zone Zone Read »
protocol=cloudflare \
zone=corp.exemple.fr \
password=JetonCloudflare \
maison.corp.exemple.fr
```

```ini
# Gandi : jeton personnel
protocol=gandi \
zone=corp.exemple.fr \
use-personal-access-token=yes \
password=JetonGandi \
maison.corp.exemple.fr
```

```ini
# Serveur BIND, avec un fichier de clé TSIG
protocol=nsupdate \
server=ns1.corp.exemple.fr \
password=/etc/ddclient/tsig.key \
zone=corp.exemple.fr \
ttl=600 \
maison.corp.exemple.fr
```

Pour BIND, la clé se crée avec `tsig-keygen` et la zone doit l'accepter dans `allow-update`.

> [!NOTE]
> Séparer les réglages d'un nom par une **espace** et `\`, sans virgule. Lors de l'essai de la version 4.0.0, une virgule suivie d'une espace restait collée à la valeur, et le mot de passe devenait faux.

## Tester puis lancer

```bash
sudo ddclient --daemon=0 --foreground --verbose
sudo systemctl enable --now ddclient
dig +short maison.corp.exemple.fr
```

`--foreground` affiche les messages dans le terminal. Avec la version 4.0.0, `--daemon=0` recommence toutes les minutes au lieu de s'arrêter : quitter avec Ctrl+C. ddclient garde en cache la dernière adresse envoyée et ne contacte plus le service tant qu'elle ne change pas. Il attend aussi avant de réessayer après un échec.

## Sauvegarde et mise à jour

- **À sauvegarder** : `ddclient.conf`. Le cache se recrée seul.
- **Passage de la 3.x à la 4.x** : déplacer le fichier vers `/etc/ddclient/ddclient.conf`, remplacer `use=` par `usev4=` et `usev6=`, puis relancer l'essai. Le HTTPS est utilisé par défaut.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Aucun message, aucun changement | Cache ou délai après un échec | `sudo ddclient --daemon=0 --foreground --debug --verbose` |
| Identifiants refusés alors qu'ils sont justes | Virgule collée à la valeur | Retirer les virgules des lignes terminées par `\` |
| Adresse privée envoyée | `ifv4` sur une carte derrière une box | Utiliser `usev4=webv4` |
| Mises à jour à chaque passage | `use=` avec la version 3.10.0 | Passer à `usev4=` |
| Le nom est juste mais rien ne répond | Port non ouvert ou CGNAT | Vérifier la box, sinon passer par un tunnel |

## Voir aussi

- [[90-aide-memoire|Aide-mémoire ddclient]]
- [[02-dns/01-bind9/01-presentation|BIND9]]
