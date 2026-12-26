---
title: Tinc
description: VPN maillé libre (GPL 2) — chaque nœud relaie le trafic des autres, fichiers tinc.conf et hosts, clés RSA, tinc-up, modes router et switch, démarrage avec systemd, ajout et retrait d'un nœud, signaux de diagnostic, limites de la branche 1.0 et dépannage.
tags: [tinc, vpn, maillé, mesh, tunnel, site à site, linux]
icon: network
verifie: 2026-12-26
version_testee: tinc 1.0.36
source: https://www.tinc-vpn.org/documentation/
---

**Tinc** est un VPN **maillé** : il suffit que chaque machine connaisse un ou deux nœuds, tinc découvre les autres et leur parle directement quand c'est possible. Si le lien direct échoue, un autre nœud relaie. Un seul démon, un seul port et quelques fichiers texte suffisent.

> [!WARNING]
> La branche stable 1.0 est ancienne : clés RSA, et code d'authentification des paquets de **4 octets** seulement par défaut. La branche 1.1, plus moderne, n'existe qu'en préversion. Pour une **nouvelle installation**, préférer [[08-acces-distant-vpn/03-wireguard/01-presentation-installation|WireGuard]], ou [[08-acces-distant-vpn/11-netbird-nebula/90-aide-memoire|Nebula et NetBird]] pour un réseau maillé. Cette fiche sert surtout à maintenir un réseau existant.

## Installer

```bash
sudo apt install tinc          # Debian, Ubuntu : branche 1.0
```

Ouvrir le port **655 en TCP et en UDP** sur les nœuds joignables depuis l'extérieur.

## Organisation des fichiers

Un réseau nommé `prive` tient dans `/etc/tinc/prive/` :

| Fichier | Contenu |
| --- | --- |
| `tinc.conf` | Nom du nœud et nœuds à contacter |
| `rsa_key.priv` | Clé privée, à ne jamais copier |
| `hosts/<nœud>` | Fiche publique de chaque nœud : adresse, réseaux, clé publique |
| `tinc-up`, `tinc-down` | Scripts lancés au démarrage et à l'arrêt |

## Relier deux machines

`alpha` a une adresse publique (`192.0.2.1`), `beta` est derrière une box.

**Sur alpha :**

```bash
sudo mkdir -p /etc/tinc/prive/hosts
sudo tee /etc/tinc/prive/tinc.conf <<'EOF'
Name = alpha
Interface = tinc0
EOF
sudo tee /etc/tinc/prive/hosts/alpha <<'EOF'
Address = 192.0.2.1
Subnet = 10.20.0.1/32
EOF
sudo tee /etc/tinc/prive/tinc-up <<'EOF'
#!/bin/sh
ip link set $INTERFACE up
ip addr add 10.20.0.1/24 dev $INTERFACE
EOF
sudo chmod +x /etc/tinc/prive/tinc-up
sudo tincd -n prive -K4096
```

**Sur beta :** même chose avec `Name = beta`, `10.20.0.2`, sans ligne `Address`, et une ligne de plus dans `tinc.conf` :

```ini
Name = beta
ConnectTo = alpha
Interface = tinc0
```

`tincd -K` ajoute la clé publique à la fin de `hosts/<nœud>`. **Échanger ensuite ces deux fichiers** : `hosts/alpha` va sur beta, `hosts/beta` va sur alpha, par un canal sûr (`scp` par exemple).

```bash
sudo systemctl enable --now tinc@prive
ping 10.20.0.1                       # depuis beta
```

> [!IMPORTANT]
> `Subnet` et l'adresse de l'interface n'ont pas le même masque. `Subnet` annonce ce que **ce nœud** dessert (`/32` pour lui seul), l'interface porte le masque du **VPN entier** (`/24`).

## Relier des réseaux

Pour donner accès au réseau local d'alpha, ajouter une ligne dans `hosts/alpha` **sur tous les nœuds** :

```ini
Subnet = 192.168.10.0/24
```

Ajouter la route dans le `tinc-up` des autres nœuds et activer le routage IP sur alpha :

```bash
ip route add 192.168.10.0/24 dev $INTERFACE
```

## Réglages utiles

| Option | Fichier | Effet |
| --- | --- | --- |
| `Mode = switch` | `tinc.conf` | Transporte des trames Ethernet, pour relier des ponts ; le mode normal est `router` |
| `AddressFamily = ipv4` | `tinc.conf` | N'écoute qu'en IPv4 |
| `StrictSubnets = yes` | `tinc.conf` | Ignore les réseaux absents des fiches locales |
| `TunnelServer = yes` | `tinc.conf` | N'accepte que les nœuds connus localement et ne relaie plus les annonces |
| `LocalDiscovery = yes` | `tinc.conf` | Cherche les nœuds du même réseau local |
| `MACLength`, `Cipher`, `Digest` | `hosts/<nœud>` | Authentification et chiffrement des paquets (`4`, `aes-256-cbc`, `sha256` par défaut) |
| `Port` | `hosts/<nœud>` | Autre port que 655 |

Par défaut, un nœud **fait confiance aux réseaux annoncés** par les autres. Si tous ne sont pas gérés par la même personne, activer `StrictSubnets`.

## Ajouter ou retirer un nœud

Pour ajouter un nœud, copier sa fiche `hosts/` sur les nœuds auxquels il se connecte. Pour le retirer, supprimer sa fiche partout, puis relire la configuration : les connexions des fiches supprimées sont fermées.

```bash
sudo rm /etc/tinc/prive/hosts/gamma
sudo systemctl reload tinc@prive
```

## Sauvegarder et mettre à jour

Sauvegarder `/etc/tinc/`, y compris `rsa_key.priv`, dans un emplacement chiffré. La mise à jour passe par `apt`, suivie de `systemctl restart tinc@prive`.

Pour renouveler une clé, retirer d'abord l'ancienne des deux fichiers (tinc ne l'efface pas), relancer `tincd -n prive -K4096`, puis redistribuer la fiche.

## Dépannage

```bash
sudo tincd -n prive -D -d3          # au premier plan, messages détaillés (service arrêté)
sudo tincd -n prive -kUSR2          # écrit nœuds, liens et réseaux connus dans le journal
sudo tincd -n prive -kINT           # niveau de détail 5 ; relancer pour revenir au niveau initial
sudo tincd -n prive -kALRM          # retente tout de suite les connexions
sudo journalctl -u tinc@prive
```

| Message | Cause |
| --- | --- |
| `Creating metasocket failed: Address family not supported` | Pas d'IPv6 sur la machine. Sans gravité si `Ready` suit |
| `Network address and prefix length do not match!` | `Subnet` doit être une adresse de **réseau** (`192.168.10.0/24`) ou une adresse seule en `/32` |
| `Cannot route packet: unknown IPv4 destination` | Aucun nœud n'annonce cette adresse dans `Subnet` |
| `Got bad/bogus/unauthorized REQUEST` | La clé publique de la fiche ne correspond pas à la clé privée du nœud |
| `insecure file permissions for RSA private key file` | `chmod 600` sur `rsa_key.priv` |
| Connecté, mais aucun ping | `tinc-up` non exécutable, ou masque de l'interface en `/32` |

## Voir aussi

- [[90-aide-memoire|Aide-mémoire Tinc]]
- [[08-acces-distant-vpn/06-zerotier/01-presentation-installation|ZeroTier]]
