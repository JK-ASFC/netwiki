---
title: Endian Firewall Community
description: Endian Firewall Community (EFW) — distribution UTM libre basée sur Linux : zones (GREEN, RED, ORANGE, BLUE), installation, interface web sur le port 10443, pare-feu (entrant, sortant, inter-zones, NAT), proxy HTTP et filtre de contenu, antivirus, IPS, VPN OpenVPN et IPsec, état du projet et différences avec la version commerciale et avec IPFire, pfSense et OPNsense.
tags: [endian, efw, pare-feu, utm, vpn, proxy]
icon: shield
---

**Endian Firewall Community** (EFW, GPL) est l'édition libre d'un **UTM** italien. Comme [[01-ipfire|IPFire]], il organise le réseau en **zones de couleur** (GREEN interne, RED Internet, ORANGE DMZ, BLUE Wi-Fi) et s'administre par une interface web.

> [!WARNING]
> L'édition Community évolue lentement (versions 3.x espacées) ; les fonctions récentes (gestion centralisée, SD-WAN, mises à jour fréquentes) sont réservées aux éditions commerciales. Pour un nouveau déploiement libre, comparez avec [[01-ipfire|IPFire]] et [[19-pfsense-opnsense/01-pfsense|pfSense/OPNsense]].

## Installation

ISO depuis le site d'Endian (*Community*) → installation (efface le disque) → adresse GREEN par défaut `192.168.0.15` → assistant web : `https://192.168.0.15:10443` (mots de passe `admin` web et `root` console/SSH, type de RED, zones, DNS).

## Fonctions

| Menu | Contenu |
| --- | --- |
| **Firewall** | Redirections de ports et NAT source, trafic sortant (règles par zone), inter-zones, VPN, accès au système |
| **Proxy** | HTTP (transparent ou authentifié, filtre de contenu), POP3/SMTP avec antispam et antivirus, DNS |
| **Services** | DHCP, NTP, IPS (Snort/Suricata selon la version), antivirus ClamAV, surveillance du trafic |
| **VPN** | OpenVPN (serveur et client, accès distant et site à site), IPsec |
| Network | Interfaces, VLAN, routage, *uplinks* multiples avec bascule |
| System | Sauvegarde, mises à jour, accès SSH, utilisateurs |

## Premiers réglages

1. Changer l'adresse GREEN si elle ne convient pas : possible depuis le menu de la **console**, sans l'interface web.
2. Mettre le système à jour depuis la console ou en SSH : `efw-update update && efw-update upgrade`.
3. Restreindre l'accès à l'administration : **Firewall → System access**, limité au réseau des administrateurs.
4. Revoir le trafic sortant (tableau ci-dessous).
5. Créer une sauvegarde et la **télécharger** hors du pare-feu.

## Les modules du pare-feu

| Module | Trafic concerné | À savoir |
| --- | --- | --- |
| **Port forwarding / NAT** | Entrée depuis RED vers un serveur interne (DNAT) ; NAT source en sortie | Le NAT source fait sortir un serveur avec sa propre adresse publique ; `Auto` prend celle de l'interface de sortie |
| **Outgoing traffic** | Des zones internes vers RED | Autorisés par défaut depuis GREEN : HTTP, HTTPS, FTP, SMTP, POP, IMAP, DNS et ICMP ; **le reste est bloqué** |
| **Inter-Zone traffic** | Entre GREEN, BLUE et ORANGE | N'ouvrir que le nécessaire de ORANGE vers GREEN |
| **VPN traffic** | Utilisateurs et sites distants | À filtrer comme une zone à part |
| **System access** | Vers le pare-feu lui-même | Interface web, SSH, DNS |

Le champ **Position** d'une règle fixe son rang : placer les règles précises avant les règles générales.

### Exemple : publier un serveur web

1. Placer le serveur en zone **ORANGE** (`10.0.60.10`).
2. **Firewall → Port forwarding / NAT** → nouvelle règle : arrivée par l'*uplink* principal, service HTTPS (TCP 443), destination `10.0.60.10`, port 443.
3. Limiter les adresses sources si le service n'est pas public, activer la journalisation, enregistrer puis **appliquer**.
4. Tester depuis l'extérieur (réseau mobile) : un essai depuis GREEN ne prouve pas que la règle fonctionne.

## Sauvegarde et restauration

**System → Backup** enregistre les réglages sur le pare-feu ou sur une clé USB formatée en FAT, détectée automatiquement.

- L'archive contient des données sensibles (certificats VPN) : la chiffrer avec une clé **GPG**.
- Une archive chiffrée ne se restaure pas directement : la déchiffrer d'abord sur un poste sûr.
- **Factory defaults** remet les réglages d'usine : une sauvegarde est créée, l'appareil redémarre et reprend l'adresse `192.168.0.15`.

## Mises à jour

| Cas | Méthode |
| --- | --- |
| Correctifs dans la même version | `efw-update update && efw-update upgrade` |
| Changement de version majeure | Sauvegarder → installer la nouvelle image → choisir *Restore a backup* dans l'assistant |

La version **3.3.25** apporte le démarrage **UEFI** et une meilleure prise en charge des disques. La Community n'a pas accès aux services en ligne Endian Network.

## Dépannage

| Symptôme | Piste |
| --- | --- |
| Interface web injoignable | Préciser `https://` et le port `10443` ; poste dans le réseau GREEN |
| Une application ne sort pas, la navigation fonctionne | Port absent de **Outgoing traffic** |
| Redirection de port sans effet | Passerelle du serveur différente du pare-feu, ou mauvais *uplink* choisi dans la règle |
| Règle créée mais inactive | Bouton d'application des changements oublié |

Captures : [[03-interface-graphique|interfaces graphiques]].
