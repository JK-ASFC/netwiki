---
title: Cloudflare Tunnel (cloudflared)
description: cloudflared — publier un site, SSH ou une application interne via Cloudflare sans ouvrir de port entrant : installation Debian, Ubuntu, RHEL, macOS, Windows, Docker, tunnel géré en ligne ou par config.yml, règles ingress, DNS, service systemd, accès SSH, métriques et dépannage.
tags: [cloudflared, cloudflare tunnel, tunnel, ingress, zero trust, proxy inverse]
icon: cloud
verifie: 2026-12-25
version_testee: cloudflared 2026.12.2
source: https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/
---

**cloudflared** (client open source sous licence Apache 2.0) ouvre des connexions **sortantes** vers le réseau Cloudflare, qui relaie ensuite les visiteurs vers vos services. Aucun port entrant n'est ouvert et l'adresse IP du site n'apparaît pas dans le DNS.

> [!IMPORTANT]
> Seul le client est libre : le service lui-même appartient à Cloudflare, qui déchiffre le trafic HTTP. Pour garder la maîtrise du relais, voir [[15-frp-rathole/01-frp|frp]] ou [[17-pangolin/01-presentation-installation|Pangolin]].

**Prérequis** : un compte Cloudflare et un domaine dont les serveurs DNS sont ceux de Cloudflare.

## Installation

Debian et Ubuntu :

```bash
sudo mkdir -p --mode=0755 /usr/share/keyrings
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | sudo tee /usr/share/keyrings/cloudflare-main.gpg > /dev/null
echo 'deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared any main' | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt-get update && sudo apt-get install cloudflared
```

RHEL, Rocky, Alma et Fedora :

```bash
curl -fsSL https://pkg.cloudflare.com/cloudflared.repo | sudo tee /etc/yum.repos.d/cloudflared.repo
sudo yum install cloudflared
```

| Système | Méthode |
| --- | --- |
| macOS | `brew install cloudflared` |
| Windows | Exécutable ou MSI de la [page de téléchargement](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/downloads/) |
| Docker | Image `cloudflare/cloudflared` |

## Choisir le mode de gestion

| | Géré en ligne | Géré par fichier |
| --- | --- | --- |
| Règles | Dans le tableau de bord Cloudflare | Dans `config.yml`, sur la machine |
| Démarrage | Un jeton suffit | `login`, `create`, puis fichier |
| Convient à | La plupart des cas | Configuration suivie dans Git |

### Tunnel géré en ligne

Créez le tunnel dans le tableau de bord, copiez son jeton, puis sur la machine :

```bash
sudo cloudflared service install JETON_DU_TUNNEL
sudo systemctl status cloudflared
```

Le jeton est écrit dans le dossier de configuration du service. Les noms publiés s'ajoutent ensuite dans le tableau de bord.

### Tunnel géré par fichier

```bash
cloudflared tunnel login                                    # ouvre le navigateur, choisir le domaine
cloudflared tunnel create srv-app                           # affiche l'identifiant et le fichier d'accès créé
cloudflared tunnel route dns srv-app intranet.exemple.fr    # enregistrement CNAME vers le tunnel
```

Copiez le fichier JSON créé (dans `~/.cloudflared/`) vers `/etc/cloudflared/`, puis écrivez les règles :

```yaml /etc/cloudflared/config.yml
tunnel: 6ff42ae2-765d-4adf-8112-31c55c1551ef
credentials-file: /etc/cloudflared/6ff42ae2-765d-4adf-8112-31c55c1551ef.json

ingress:
  - hostname: intranet.exemple.fr
    service: http://localhost:8080
  - hostname: ssh.exemple.fr
    service: ssh://localhost:22
  # Bloquer l'API avant la règle générale du même nom
  - hostname: grafana.exemple.fr
    path: ^/api/
    service: http_status:403
  - hostname: grafana.exemple.fr
    service: https://10.0.10.20:3000
    originRequest:
      originServerName: grafana.corp.exemple.fr
      caPool: /etc/cloudflared/ca-interne.pem
  # Obligatoire : une dernière règle sans nom ni chemin
  - service: http_status:404
```

Les règles sont lues **de haut en bas** et la première qui correspond s'applique. Contrôlez-les avant de lancer le service :

```bash
cloudflared tunnel --config /etc/cloudflared/config.yml ingress validate
cloudflared tunnel --config /etc/cloudflared/config.yml ingress rule https://grafana.exemple.fr/api/x
cloudflared tunnel --config /etc/cloudflared/config.yml run srv-app      # essai au premier plan
sudo cloudflared service install                                         # service, d'après config.yml
```

## Protéger l'accès

Un nom publié est accessible à tous. Pour une application interne, ajoutez dans le tableau de bord une règle **Cloudflare Access** qui exige une connexion. Pour SSH, le poste de l'utilisateur passe aussi par `cloudflared` :

```text ~/.ssh/config
Host ssh.exemple.fr
    ProxyCommand cloudflared access ssh --hostname %h
```

## Exploitation

- **Haute disponibilité** : lancez le même tunnel sur plusieurs machines. `cloudflared tunnel info srv-app` liste les connecteurs actifs.
- **Mises à jour** : sous Linux, `service install` crée aussi un minuteur de mise à jour automatique. `--no-update-service` l'évite.
- **Métriques** : `cloudflared` écoute par défaut sur le premier port libre entre 20241 et 20245 de `localhost`. `--metrics 127.0.0.1:20241` fixe ce port.

> [!WARNING]
> Dans un conteneur, le port des métriques écoute par défaut sur toutes les interfaces. Ne le publiez pas.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| `The last ingress rule must match all URLs` | Règle finale absente | Ajouter `- service: http_status:404` en dernier |
| Le service ne s'installe pas, configuration introuvable | `config.yml` absent de `/etc/cloudflared` | Y placer le fichier et le JSON d'accès |
| Erreur de certificat vers un service HTTPS interne | Autorité interne inconnue ou nom différent | Régler `caPool` et `originServerName` |
| Page 404 pour un nom publié | Aucune règle ne correspond | `ingress rule` avec l'adresse complète |
| Suppression du tunnel refusée | Connexions encore actives | Arrêter le service, puis `cloudflared tunnel cleanup srv-app` |

Commandes : [[90-aide-memoire|aide-mémoire]].
