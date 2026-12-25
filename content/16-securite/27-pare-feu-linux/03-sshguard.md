---
title: SSHGuard
description: SSHGuard (BSD) — protection contre les attaques par force brute en lisant les journaux (SSH, FTP, messagerie, serveurs web selon les motifs) et en bloquant les adresses fautives via nftables, iptables, firewalld, ipfw ou pf : installation (Debian/Ubuntu, RHEL, FreeBSD, OpenBSD, macOS), sshguard.conf (BACKEND, LOGREADER journalctl, THRESHOLD, BLOCK_TIME, DETECTION_TIME), liste blanche, comparaison avec Fail2ban et CrowdSec.
tags: [sshguard, force brute, ssh, pare-feu, bsd, fail2ban]
icon: info
verifie: 2026-12-22
version_testee: SSHGuard 2.4.2
source: https://manpages.ubuntu.com/manpages/noble/man8/sshguard.8.html
---

**SSHGuard** surveille les journaux et **bloque** temporairement les adresses qui multiplient les échecs d'authentification. Plus léger et plus simple que [[01-fail2ban/01-presentation-configuration|Fail2ban]] (aucune expression régulière à écrire, analyseur intégré), il fonctionne aussi sur les **BSD** avec `pf`. Pour une protection collaborative et plus large, voir [[02-crowdsec/01-presentation-installation|CrowdSec]].

```bash
sudo apt install sshguard            # Debian/Ubuntu ; RHEL : EPEL ; FreeBSD : pkg install sshguard ; macOS : brew install sshguard
```

```ini
# /etc/sshguard/sshguard.conf (Debian)
BACKEND="/usr/libexec/sshguard/sshg-fw-nft-sets"     # nftables (ou sshg-fw-iptables, sshg-fw-firewalld, sshg-fw-pf)
LOGREADER="LANG=C /bin/journalctl -afb -p info -n1 -t sshd -t dovecot -t postfix -o cat"
THRESHOLD=30            # score (10 par tentative) avant blocage
BLOCK_TIME=600          # 10 minutes, puis durée multipliée par 1,5 à chaque récidive (défaut : 120)
DETECTION_TIME=1800
WHITELIST_FILE=/etc/sshguard/whitelist
```

```bash
echo "10.0.99.0/24" | sudo tee -a /etc/sshguard/whitelist
sudo systemctl enable --now sshguard
sudo nft list set ip sshguard attackers  # adresses IPv4 bloquées (backend nft-sets)
sudo nft list set ip6 sshguard attackers # adresses IPv6 bloquées
```

## Comment un blocage est décidé

1. `LOGREADER` (commande) ou `FILES` (liste de fichiers séparés par des espaces) fournit les lignes de journal ; les deux peuvent être combinés.
2. L'analyseur reconnaît une attaque et lui donne un **score**, 10 le plus souvent.
3. Quand le total d'une adresse dépasse `THRESHOLD` pendant `DETECTION_TIME`, le *backend* la bloque pendant `BLOCK_TIME` secondes.
4. À chaque nouveau blocage, la durée est multipliée par **1,5**. Le déblocage est vérifié à intervalles aléatoires : la durée réelle est donc un peu plus longue que la valeur réglée.

## Réglages complémentaires

| Variable | Option | Rôle |
| --- | --- | --- |
| `BLACKLIST_FILE=100:/var/lib/sshguard/blacklist` | `-b` | Blocage **permanent** au-delà du score indiqué, conservé après redémarrage |
| `WHITELIST_FILE` | `-w` | Adresses, blocs CIDR ou noms d'hôtes jamais bloqués ; un nom est résolu une seule fois, au démarrage |
| `IPV4_SUBNET=24` | `-n` | Bloquer tout le sous-réseau de l'attaquant (défaut : 32, l'adresse seule) |
| `IPV6_SUBNET=64` | `-N` | Même principe en IPv6 (défaut : 128) ; 64 est utile, un attaquant disposant souvent d'un /64 entier |
| `PID_FILE` | `-i` | Fichier contenant le numéro du processus |

Créer le dossier de la liste noire avant de redémarrer : `sudo install -d /var/lib/sshguard`.

## Relier SSHGuard au pare-feu

Avec **nftables**, rien à ajouter : SSHGuard crée ses propres tables (`ip sshguard` et `ip6 sshguard`), évaluées avant le filtrage habituel. Le service les supprime à l'arrêt : arrêter SSHGuard débloque tout le monde. Les autres *backends* demandent une règle :

```bash
# iptables : chaîne dédiée, à placer AVANT la règle qui autorise SSH
sudo iptables -N sshguard && sudo iptables -I INPUT -j sshguard
sudo ip6tables -N sshguard && sudo ip6tables -I INPUT -j sshguard
# firewalld : refuser les adresses de l'ensemble sshguard4 (sshguard6 en IPv6)
sudo firewall-cmd --permanent --zone=public --add-rich-rule="rule source ipset=sshguard4 drop"
sudo firewall-cmd --reload
sudo firewall-cmd --permanent --info-ipset=sshguard4
```

```text
# pf (FreeBSD, OpenBSD) : dans /etc/pf.conf
table <sshguard> persist
block in proto tcp from <sshguard>
```

```bash
sudo pfctl -t sshguard -T show           # pf : adresses bloquées
sudo ipfw table 22 list                  # ipfw : adresses bloquées
```

## Vérifier et dépanner

```bash
sudo journalctl -u sshguard -f                       # attaques vues et blocages
# L'analyseur reconnaît-il vos journaux ? Les lignes d'attaque sont précédées d'une étoile
sudo journalctl -t sshd -n 200 | /usr/libexec/sshguard/sshg-parser -a
```

Exemple obtenu avec la version 2.4.2 :

```text
* Dec 22 10:00:01 srv sshd[1]: Failed password for root from 203.0.113.9 port 4242 ssh2
  Dec 22 10:00:02 srv sshd[1]: Accepted publickey for admin from 10.0.99.5 port 22 ssh2
```

| Symptôme | Cause probable |
| --- | --- |
| Attaques reconnues, mais l'adresse passe encore | Une règle qui autorise SSH est placée avant celle de SSHGuard (iptables, firewalld) |
| Aucune attaque reconnue | `LOGREADER` ne lit pas le bon service : ajouter `-t nom` pour chaque service à surveiller |
| Un administrateur est bloqué | Ajouter son réseau à la liste blanche, puis redémarrer le service |
| Le service ne démarre pas | `BACKEND` est obligatoire et doit pointer vers un fichier existant de `/usr/libexec/sshguard/` |

> [!TIP]
> Pour un essai sans risque, `BACKEND="/usr/libexec/sshguard/sshg-fw-null"` fait tourner la détection sans rien bloquer. SSHGuard réduit le bruit, il ne remplace pas l'essentiel : connexion SSH par clé et mots de passe désactivés.

Commandes : [[90-aide-memoire|aide-mémoire]] · [[04-reference-commandes|Référence complète des commandes]].
