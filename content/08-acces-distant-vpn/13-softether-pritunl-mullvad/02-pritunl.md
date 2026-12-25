---
title: Pritunl
description: Pritunl — serveur VPN d'entreprise basé sur OpenVPN et WireGuard avec interface web (édition gratuite et éditions payantes) : architecture (MongoDB), installation (dépôts officiels), configuration initiale (setup-key, default-password), organisations, utilisateurs, serveurs, routes, profils clients (Pritunl Client, OpenVPN), SSO et MFA selon l'édition, commandes, sauvegarde, mise à jour et dépannage.
tags: [pritunl, openvpn, wireguard, vpn, interface web, mongodb]
icon: info
verifie: 2026-12-25
version_testee: Pritunl 1.34
source: https://github.com/pritunl/pritunl
---

**Pritunl** facilite le déploiement d'un VPN [[02-openvpn/01-presentation|OpenVPN]] (et WireGuard) via une **interface web** : on crée des organisations et des utilisateurs, on les attache à des serveurs, et chaque utilisateur télécharge son profil. L'édition gratuite couvre un serveur VPN simple ; les éditions payantes, facturées par hôte, ajoutent des fonctions (voir plus bas).

## Installation

### AlmaLinux 10

```bash
sudo tee /etc/yum.repos.d/mongodb-org.repo << 'EOF'
[mongodb-org]
name=MongoDB Repository
baseurl=https://repo.mongodb.org/yum/redhat/10/mongodb-org/9.0/x86_64/
gpgcheck=1
enabled=1
gpgkey=https://www.mongodb.org/static/pgp/server-9.asc
EOF
sudo tee /etc/yum.repos.d/pritunl.repo << 'EOF'
[pritunl]
name=Pritunl Repository
baseurl=https://repo.pritunl.com/stable/yum/almalinux/10/
gpgcheck=1
enabled=1
gpgkey=https://raw.githubusercontent.com/pritunl/pgp/master/pritunl_repo_pub.asc
EOF
sudo dnf --allowerasing -y install pritunl-openvpn
sudo dnf -y install pritunl mongodb-org
sudo systemctl enable --now mongod pritunl
```

`pritunl-openvpn` est la version d'OpenVPN fournie par Pritunl ; `--allowerasing` lui permet de remplacer celle de la distribution.

### Ubuntu et Debian

Ajouter les dépôts **Pritunl** et **MongoDB** selon la documentation officielle (`docs.pritunl.com`, clés GPG publiées), puis :

```bash
sudo apt update && sudo apt install pritunl openvpn mongodb-org wireguard wireguard-tools
sudo systemctl enable --now mongod pritunl
```

### Premier accès

```bash
sudo pritunl setup-key            # clé à saisir dans l'assistant web
sudo pritunl default-password     # identifiants initiaux
```

Ouvrir `https://vpn.corp.exemple.fr`, coller la clé et l'adresse de la base (`mongodb://localhost:27017/pritunl`), se connecter, puis changer le mot de passe. Un certificat Let's Encrypt se demande dans les réglages, en indiquant le nom de domaine.

Ports à ouvrir : **443/tcp** (interface et connexion des clients), **80/tcp** (redirection, Let's Encrypt), et les ports UDP choisis pour OpenVPN et WireGuard. N'exposez jamais MongoDB (27017).

> [!WARNING]
> Vérifiez que la version de MongoDB choisie prend en charge votre distribution avant d'installer.

## Mise en service

1. **Users → Add Organization** (`Corp`), puis **Add User** (nom, e-mail, PIN facultatif) ou import en masse.
2. **Servers → Add Server** : port UDP, réseau virtuel `10.11.0.0/24`, DNS, puis **Attach Organization**. Pour un tunnel partagé, supprimer la route `0.0.0.0/0` et ajouter les seuls réseaux internes avec **Add Route** (`10.0.0.0/8`).
3. **Start Server**.
4. Chaque utilisateur télécharge son profil (lien temporaire, URI `pritunl://`) et l'importe dans **Pritunl Client** (Windows, macOS, Linux) ou tout client OpenVPN.

### Modes de serveur et options

| Réglage (onglet Server) | Rôle |
| --- | --- |
| Port, Protocol | Port et protocole d'OpenVPN (`udp` ou `tcp`) |
| Enable WireGuard, WG Port, Virtual WG Network | Ajoute WireGuard à côté d'OpenVPN, avec son port et son réseau. Les paquets WireGuard doivent être installés |
| Virtual Network | Sous-réseau des clients (`10.11.0.0/24`) ; `Network Mode` *Tunnel* ou *Bridge* (Enterprise) |
| Routes | Réseaux routés par le VPN ; le *NAT* masque les clients derrière le serveur ; le désactiver (Enterprise) impose une route de retour sur le réseau |
| DNS Server | Résolution poussée aux clients |
| Restrict Routing | Refuser le trafic vers les réseaux non déclarés |
| Block Outside DNS | Bloquer les autres DNS sous Windows ; l'adresse du DNS doit faire partie des routes |
| Inter-Client Routing, VXLan Routing | Communication entre clients, y compris entre serveurs répliqués |
| Max Clients, Ping Interval, Ping Timeout | Capacité et détection des clients disparus |

### SSO, MFA et haute disponibilité

| Fonction | Édition |
| --- | --- |
| Code à usage unique (*Google Authenticator*), réglé par serveur | Gratuite |
| Redirection de ports, passerelles de site, envoi des clés par e-mail | Premium |
| SSO (Azure, Google, Okta, OneLogin, Auth0, JumpCloud, Slack, SAML, Duo, Radius) | Enterprise |
| Serveurs répliqués, bascule automatique, VXLan, mode pont | Enterprise |
| Validation des postes par TPM (*Device Authentication*), plusieurs administrateurs, politique de PIN | Enterprise |
| Liens IPsec entre sites, bascule automatique des liens | Enterprise+ |

En haute disponibilité, plusieurs hôtes Pritunl partagent la même base **MongoDB**. *Replication Count* fixe le nombre d'hôtes qui portent un serveur VPN.

## Commandes

```bash
sudo pritunl version
sudo pritunl logs --limit 200               # journaux ; --tail pour les suivre
sudo pritunl reset-password                 # nouvel accès administrateur
sudo pritunl clear-auth-limit               # lever le blocage après trop d'échecs de connexion
sudo pritunl get-mongodb                    # adresse de la base
sudo pritunl set-mongodb "mongodb://10.0.20.30:27017/pritunl"
sudo pritunl renew-ssl-cert                 # renouveler le certificat Let's Encrypt
sudo pritunl reset-ssl-cert                 # réinitialiser le certificat du serveur
sudo pritunl get app                        # voir tous les réglages d'un groupe
sudo pritunl set app.server_port 8443       # changer le port de l'interface
sudo pritunl set app.redirect_server false  # couper la redirection HTTP vers HTTPS
sudo pritunl set app.reverse_proxy true     # derrière un reverse proxy
```

`set` écrit dans la base : le réglage vaut pour **tous** les hôtes du cluster. L'adresse de MongoDB est, elle, propre à chaque hôte (`/etc/pritunl.conf`).

### Client en ligne de commande

```bash
pritunl-client add "pritunl://vpn.corp.exemple.fr/ku/<CODE>"     # ou un fichier .tar ou .ovpn
pritunl-client list
pritunl-client start <ID>
pritunl-client stop <ID>
pritunl-client enable <ID>                                       # connexion automatique
pritunl-client logs <ID>
```

## Sauvegarde et mise à jour

La configuration, les certificats et les utilisateurs sont dans MongoDB :

```bash
mongodump --uri "mongodb://localhost:27017/pritunl" --gzip --archive=pritunl.gz
mongorestore --uri "mongodb://localhost:27017" --gzip --archive=pritunl.gz      # sur le serveur de secours
```

Cette sauvegarde contient les clés des utilisateurs : chiffrez-la. Avant une mise à jour, faites une sauvegarde, puis mettez à jour le paquet `pritunl` et redémarrez le service, à une heure où une coupure du VPN est acceptable.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| L'interface ne répond pas | MongoDB arrêté ou injoignable | `systemctl status mongod pritunl`, puis `/var/log/pritunl.log` |
| Compte administrateur bloqué | Trop d'essais ratés | `sudo pritunl clear-auth-limit`, au besoin `reset-password` |
| Client connecté, réseau interne injoignable | Route absente, ou NAT désactivé sans route de retour | Ajouter la route au serveur ; vérifier la passerelle du réseau interne |
| « Server must be offline » | Le serveur VPN est démarré | L'arrêter, modifier, le redémarrer |
| WireGuard ne démarre pas | Outils absents ou port UDP fermé | Installer `wireguard-tools`, ouvrir *WG Port* |
| Codes à usage unique refusés | Horloge du serveur ou du téléphone décalée | Vérifier `timedatectl` |

**Pritunl Zero** (projet séparé) fournit un accès Zero Trust aux services web et SSH par certificats. Interface : [[04-interface-graphique|interfaces graphiques]].
