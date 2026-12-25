---
title: Présentation, installation et configuration
description: BunkerWeb — pare-feu applicatif web (WAF) open source bâti sur NGINX : installation Docker, Debian, Ubuntu et RHEL, assistant web, variables.env, proxy inverse, Let's Encrypt, ModSecurity et OWASP CRS, mode détection, bannissement, limites de requêtes, sauvegarde et dépannage.
tags: [bunkerweb, waf, nginx, modsecurity, owasp crs, proxy inverse, docker]
icon: info
source: https://docs.bunkerweb.io/1.6.20/
---

**BunkerWeb** (licence AGPLv3) est un proxy inverse bâti sur NGINX, avec des protections actives dès l'installation : ModSecurity et les règles **OWASP CRS**, listes noires, limites de requêtes et bannissement automatique. Il se place devant vos applications web.

| Composant | Rôle |
| --- | --- |
| **bunkerweb** | NGINX, qui reçoit et filtre le trafic |
| **scheduler** | Lit les réglages, fabrique la configuration, l'envoie aux instances et lance les tâches |
| **ui** | Interface web d'administration |
| **autoconf** | Facultatif : configure les services d'après les étiquettes Docker |

L'éditeur conseille 8 Go de mémoire et 2 cœurs pour un essai ou quelques sites, 16 Go et 4 cœurs pour une production plus large.

## Essayer avec Docker

L'image tout-en-un réunit les composants :

```bash
docker run -d \
  --name bunkerweb-aio \
  -v bw-storage:/data \
  -p 80:8080/tcp \
  -p 443:8443/tcp \
  -p 443:8443/udp \
  bunkerity/bunkerweb-all-in-one:1.6.20
```

Ouvrez ensuite `https://ADRESSE_DU_SERVEUR/setup` : l'assistant crée le compte administrateur et publie l'interface sous le nom choisi.

> [!WARNING]
> Terminez l'assistant aussitôt après le démarrage : tant qu'il est ouvert, toute personne qui atteint la page peut créer le compte administrateur.

## Installer avec Docker Compose

Version minimale, sans interface web, pour une application nommée `monapp` :

```yaml compose.yaml
x-bw-api-env: &bw-api-env
  API_WHITELIST_IP: "127.0.0.0/24 10.20.30.0/24"

services:
  bunkerweb:
    image: bunkerity/bunkerweb:1.6.20
    ports:
      - "80:8080/tcp"
      - "443:8443/tcp"
      - "443:8443/udp"
    environment:
      <<: *bw-api-env
    restart: unless-stopped
    networks:
      - bw-universe
      - bw-services

  bw-scheduler:
    image: bunkerity/bunkerweb-scheduler:1.6.20
    depends_on:
      - bunkerweb
    environment:
      <<: *bw-api-env
      BUNKERWEB_INSTANCES: "bunkerweb"
      MULTISITE: "yes"
      SERVER_NAME: "www.exemple.fr"
      www.exemple.fr_USE_REVERSE_PROXY: "yes"
      www.exemple.fr_REVERSE_PROXY_URL: "/"
      www.exemple.fr_REVERSE_PROXY_HOST: "http://monapp:8080"
      www.exemple.fr_AUTO_LETS_ENCRYPT: "yes"
      EMAIL_LETS_ENCRYPT: "admin@exemple.fr"
    volumes:
      - bw-storage:/data
    restart: unless-stopped
    networks:
      - bw-universe

volumes:
  bw-storage:

networks:
  bw-universe:
    ipam:
      config:
        - subnet: 10.20.30.0/24
  bw-services:
```

Rattachez le conteneur `monapp` au réseau `bw-services`. Les réglages se donnent au **scheduler**, pas à `bunkerweb`. `API_WHITELIST_IP` doit couvrir le réseau `bw-universe`, sinon le scheduler ne peut pas envoyer la configuration.

Pour ajouter l'interface web, la documentation fournit un fichier complet avec `bw-ui`, MariaDB et Redis.

## Installer sous Linux

Systèmes pris en charge : Debian 12 et 13, Ubuntu 22.04, 24.04 et 26.04, Fedora 44 et 45, RHEL, Rocky et Alma 8 à 10. Le script officiel installe la version de NGINX attendue par BunkerWeb et la **verrouille**, pour qu'une mise à jour du système ne la remplace pas :

```bash
curl -fsSL -O https://github.com/bunkerity/bunkerweb/releases/download/v1.6.20/install-bunkerweb.sh
curl -fsSL -O https://github.com/bunkerity/bunkerweb/releases/download/v1.6.20/install-bunkerweb.sh.sha256
sha256sum -c install-bunkerweb.sh.sha256      # ne pas continuer en cas d'échec
chmod +x install-bunkerweb.sh
sudo ./install-bunkerweb.sh
```

L'installation paquet par paquet est décrite dans la [documentation d'intégration](https://docs.bunkerweb.io/1.6.20/integrations/).

Trois services tournent : `bunkerweb`, `bunkerweb-scheduler` et `bunkerweb-ui`. Windows et macOS passent par Docker.

## Protéger un site

Sous Linux, les réglages s'écrivent dans `variables.env`. Avec `MULTISITE=yes`, le nom du site placé devant un réglage le limite à ce site :

```bash /etc/bunkerweb/variables.env
MULTISITE=yes
SERVER_NAME=www.exemple.fr intranet.exemple.fr
AUTO_LETS_ENCRYPT=yes
EMAIL_LETS_ENCRYPT=admin@exemple.fr

www.exemple.fr_USE_REVERSE_PROXY=yes
www.exemple.fr_REVERSE_PROXY_URL=/
www.exemple.fr_REVERSE_PROXY_HOST=http://10.0.10.20:8080

intranet.exemple.fr_USE_REVERSE_PROXY=yes
intranet.exemple.fr_REVERSE_PROXY_URL=/
intranet.exemple.fr_REVERSE_PROXY_HOST=http://10.0.10.21:3000
intranet.exemple.fr_REVERSE_PROXY_WS=yes
```

```bash
sudo systemctl restart bunkerweb-scheduler    # applique les réglages sans coupure
sudo systemctl restart bunkerweb              # seulement pour les ports d'écoute, par exemple
```

Avec Docker et `autoconf`, les mêmes réglages deviennent des étiquettes du conteneur : `bunkerweb.SERVER_NAME=www.exemple.fr`, `bunkerweb.USE_REVERSE_PROXY=yes`, etc.

## Réglages à connaître

| Réglage | Défaut | Rôle |
| --- | --- | --- |
| `SECURITY_MODE` | `block` | `detect` journalise sans bloquer |
| `USE_MODSECURITY`, `USE_MODSECURITY_CRS` | `yes` | Moteur et règles OWASP CRS |
| `USE_BAD_BEHAVIOR` | `yes` | Bannit une adresse après trop d'erreurs |
| `BAD_BEHAVIOR_THRESHOLD` | `10` | Nombre d'erreurs avant bannissement |
| `BAD_BEHAVIOR_BAN_TIME` | un jour | Durée ; `0` = définitif |
| `USE_LIMIT_REQ`, `LIMIT_REQ_RATE` | `yes`, `2r/s` | Requêtes par seconde et par adresse, pour une même page |
| `USE_ANTIBOT` | `no` | Épreuve : `cookie`, `javascript`, `captcha`, `turnstile`… |
| `USE_REAL_IP`, `REAL_IP_FROM` | `no` | Adresse réelle derrière un autre proxy |
| `USE_BACKUP`, `BACKUP_ROTATION` | `yes`, `7` | Sauvegarde quotidienne dans `/var/lib/bunkerweb/backups` |

**Mise en service conseillée** : commencez avec `SECURITY_MODE=detect`, utilisez l'application normalement, relevez les faux positifs dans les journaux, ajoutez les exceptions, puis passez à `block`.

> [!IMPORTANT]
> Derrière un autre proxy ou un répartiteur, activez `USE_REAL_IP` et indiquez ses adresses dans `REAL_IP_FROM`. Sinon, BunkerWeb bannira ce proxy, donc tous les visiteurs.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| Erreur 403 sur une action légitime | Faux positif de ModSecurity | Lire `error.log`, exclure la règle précise ; jamais la 949110, qui ne fait que totaliser le score |
| Un utilisateur est bloqué partout | Adresse bannie | `sudo bwcli unban 10.0.30.12`, puis ajuster le seuil |
| Erreur 429 | `LIMIT_REQ_RATE` trop bas pour l'application | L'augmenter pour ce site |
| `upstream sent too big header` | Tampons trop petits | Régler `PROXY_BUFFERS` et `PROXY_BUFFER_SIZE` |
| `could not build server_names_hash` | Noms de site longs ou nombreux | Augmenter `SERVER_NAMES_HASH_BUCKET_SIZE` |
| Double authentification perdue après recréation du conteneur | Clés non conservées | Monter un volume sur `/data` ou définir `TOTP_ENCRYPTION_KEYS` |

Commandes : [[90-aide-memoire|aide-mémoire]].
