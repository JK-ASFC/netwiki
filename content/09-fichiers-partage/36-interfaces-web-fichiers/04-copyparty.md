---
title: Copyparty
description: Copyparty — serveur de fichiers en un seul fichier Python (licence MIT) : envoi repris et vérifié depuis le navigateur, WebDAV, FTP, SFTP ; installation (sfx, pip, Docker, systemd), fichier de configuration (global, accounts, volumes, permissions r w m d g a), mots de passe hachés, dossier de dépôt en écriture seule, reverse proxy nginx, client u2c.py, sauvegarde, métriques et dépannage.
tags: [copyparty, partage de fichiers, webdav, upload, python]
icon: info
verifie: 2026-12-26
version_testee: Copyparty 1.20.29
source: https://github.com/9001/copyparty
---

**Copyparty** transforme un dossier en site de partage : envoi par glisser-déposer avec **reprise après coupure** et contrôle d'intégrité, recherche, lecture des médias, et accès **WebDAV**, FTP, SFTP ou TFTP. Il tient dans un seul fichier et ne demande que **Python**.

> [!WARNING]
> Lancé **sans argument**, Copyparty donne à tout le monde le droit de lire et d'écrire dans le dossier courant. Toujours partir d'un fichier de configuration.

## Installation

```bash
# Le plus simple : le fichier autonome (Linux, macOS, Windows avec Python)
sudo wget https://github.com/9001/copyparty/releases/latest/download/copyparty-sfx.py -O /usr/local/bin/copyparty-sfx.py
python3 /usr/local/bin/copyparty-sfx.py --version

# Ou par le gestionnaire de paquets
python3 -m pip install --user -U copyparty
brew install copyparty ffmpeg          # macOS
sudo pacman -S copyparty               # Arch Linux
```

Sous Windows sans Python, le projet publie `copyparty.exe`. Les miniatures demandent Pillow et FFmpeg :

```bash
sudo apt install --no-install-recommends python3-pil ffmpeg
```

Avec Docker, `/w` est le dossier partagé et `/cfg` reçoit les fichiers `*.conf` :

```bash
docker run --rm -it -u 1000 -p 3923:3923 -v /mnt/nas:/w -v $PWD/cfgdir:/cfg copyparty/ac
```

## Configuration

Le fichier ressemble à du YAML, sans en être. Un commentaire en fin de ligne doit être précédé de **deux espaces**.

```yaml
# /etc/copyparty.conf
[global]
  i: 127.0.0.1       # écouter seulement derrière le reverse proxy
  p: 3923
  e2dsa              # indexer les fichiers (recherche, annulation d'envoi)
  usernames          # demander un nom ET un mot de passe
  ah-alg: argon2     # mots de passe hachés
  hist: /var/lib/copyparty/hist

[accounts]
  jean: +HACHAGE

[/]
  /srv/partage
  accs:
    r: *             # lecture pour tous
    rwmd: jean

[/prive]
  /srv/prive
  accs:
    rwmda: jean

[/depot]
  /srv/depot
  accs:
    w: *             # chacun dépose, personne ne voit le contenu
    rwmd: jean
  flags:
    e2d
    nodupe
```

| Permission | Effet |
| --- | --- |
| `r` | Lister et télécharger |
| `w` | Envoyer (sans voir le contenu si `r` manque) |
| `m`, `d` | Déplacer, supprimer définitivement |
| `g` | Télécharger un fichier dont on connaît l'adresse, sans lister |
| `a` | Administration : adresses IP des envois, rechargement de la configuration |
| `A` | Tout : équivaut à `rwmda.` |

Des limites se posent par volume dans `flags` : `vmaxb: 100g` (taille totale), `maxb: 1g,300` (volume envoyé par période en secondes), `sz: 1k-3m` (taille d'un fichier), `lifetime: 3600` (suppression automatique), `df: 1g` (espace libre à préserver).

### Hacher les mots de passe

Argon2 demande le module Python `argon2-cffi`. Avec `usernames`, on hache la forme `nom:motdepasse` :

```bash
python3 -m pip install argon2-cffi
python3 /usr/local/bin/copyparty-sfx.py --ah-alg argon2 --usernames --ah-cli
```

Coller dans `[accounts]` la valeur affichée, qui commence par `+`. Le hachage dépend d'un **sel** propre au compte système : le lire sur le service avec `--show-ah-salt` et donner le même avec `--ah-salt` si le hachage est produit ailleurs. Au démarrage, Copyparty affiche aussi la forme hachée de tout mot de passe resté en clair.

### Service systemd

Le dépôt fournit une unité prête, `contrib/systemd/copyparty.service`, qui lit `/etc/copyparty.conf` :

```bash
sudo useradd -r -s /sbin/nologin -m -d /var/lib/copyparty copyparty
sudo cp -pv copyparty.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now copyparty
sudo systemctl reload copyparty        # relire la configuration (signal USR1)
```

### Derrière nginx

```nginx
location / {
    proxy_pass http://127.0.0.1:3923;
    proxy_redirect off;
    proxy_http_version 1.1;
    proxy_buffering off;
    proxy_request_buffering off;
    proxy_set_header Connection        "Keep-Alive";
    proxy_set_header Host              $host;
    proxy_set_header X-Real-IP         $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
}
client_max_body_size 1024M;
```

Copyparty n'accepte l'adresse transmise que si le proxy est dans `xff-src`, limité par défaut à la machine locale. Pour un proxy distant, y ajouter son réseau.

## Utiliser

```bash
# Envoyer, lister, télécharger (avec usernames : nom:motdepasse)
curl -H 'PW: jean:MOTDEPASSE' -T rapport.pdf https://fichiers.corp.exemple.fr/prive/
curl -H 'PW: jean:MOTDEPASSE' 'https://fichiers.corp.exemple.fr/prive/?ls=t'
curl -H 'PW: jean:MOTDEPASSE' -O https://fichiers.corp.exemple.fr/prive/rapport.pdf

# Envoyer un dossier entier avec le client fourni par le serveur
curl -o u2c.py https://fichiers.corp.exemple.fr/.cpr/a/u2c.py
python3 u2c.py -a jean:MOTDEPASSE https://fichiers.corp.exemple.fr/prive/ ./dossier
```

La barre oblique finale compte : sans elle, `curl -T` remplace le nom du fichier. Avec `--dr`, `u2c.py` supprime aussi du serveur ce qui n'existe plus en local. La synchronisation reste à **sens unique** ; pour les deux sens, voir [[11-syncthing/01-presentation-installation|Syncthing]].

WebDAV répond à la même adresse que le site. Les autres protocoles s'activent à part : `ftp: 3921`, `ftps: 3990`, `sftp: 3922` (le SFTP demande le module `paramiko`).

## Sécurité

- Les options `s`, `ss` et `sss` durcissent par paliers : `-s` coupe les miniatures et les outils multimédias, `-ss` ajoute la protection contre l'injection de JavaScript, `-sss` active la journalisation sur disque.
- Garder l'indexation multimédia éteinte sur un dossier où n'importe qui peut déposer.
- Publier en HTTPS par le reverse proxy : sans certificat, Copyparty utilise le sien, qui n'apporte aucune garantie.
- `--stats` publie des métriques OpenMetrics sur `/.cpr/metrics`, réservées aux comptes ayant la permission `a`.

## Sauvegarder et mettre à jour

Sauvegarder les dossiers partagés, `/etc/copyparty.conf` et le dossier de configuration du compte de service (sel des mots de passe, sessions, partages). L'index et les miniatures de `hist` se reconstruisent.

Mettre à jour revient à remplacer le fichier `copyparty-sfx.py`, puis à redémarrer le service. Garder l'ancien fichier pour revenir en arrière.

## Dépannage

| Symptôme | Cause et solution |
| --- | --- |
| `ModuleNotFoundError: No module named 'argon2'` | `ah-alg: argon2` sans le module : installer `argon2-cffi`, ou choisir `scrypt` |
| Le mot de passe haché est refusé | Sel différent, ou nom oublié : avec `usernames`, hacher `jean:motdepasse` |
| `thank you for playing` | Adresse bannie. Derrière un proxy, tous les clients ont peut-être la même : corriger `xff-hdr` et `xff-src` |
| `could not create TLS certificates … cfssl` | Sans gravité derrière un reverse proxy ; installer `cfssl` seulement pour servir en HTTPS directement |
| WebDAV sous Windows : écriture impossible | Le dossier autorise la lecture anonyme, Windows ne s'authentifie donc pas : utiliser rclone ou retirer `r: *` |
| Volume vide « will not be indexed » | Protection contre un disque non monté : normal pour un dossier neuf |

Suite : [[90-aide-memoire|aide-mémoire]] · [[02-sftpgo|SFTPGo]] pour des comptes et des quotas d'entreprise.
