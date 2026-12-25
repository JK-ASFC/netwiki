---
title: Présentation, installation et utilisation
description: Plakar 1.1 — sauvegarde dédupliquée, compressée et chiffrée (licence ISC) dans un dépôt Kloset : installation Debian, Ubuntu, RHEL, Fedora, macOS, Windows et Arch, création de dépôt, instantanés, exclusions, vérification, restauration, politiques de rétention et prune, synchronisation 3-2-1, archives .ptar, intégrations, interface web et serveur HTTP.
tags: [plakar, kloset, sauvegarde, déduplication, chiffrement, ptar, instantanés]
icon: info
verifie: 2026-12-25
version_testee: Plakar 1.1.8
source: https://plakar.io/docs/community/v1.1.0/
---

**Plakar** (licence ISC, écrit en Go) sauvegarde des fichiers en **instantanés** dédupliqués, compressés et **chiffrés par défaut**, dans un dépôt appelé *Kloset*. Il se compare à [[01-restic/01-presentation-installation|restic]] et [[09-kopia/01-presentation-installation|Kopia]]. Ses particularités : une **interface web** intégrée, la **synchronisation** directe entre dépôts et l'archive portable **`.ptar`**.

## Installation

Debian et Ubuntu :

```bash
sudo apt-get install -y curl gnupg2
curl -fsSL https://plakar.io/dist/keys/plakar-packages.gpg | sudo gpg --dearmor -o /usr/share/keyrings/plakar.gpg
echo "deb [signed-by=/usr/share/keyrings/plakar.gpg] https://plakar.io/dist/repos/deb/ stable main" | sudo tee /etc/apt/sources.list.d/plakar.list
sudo apt-get update && sudo apt-get install plakar
```

RHEL, Rocky, Alma et Fedora :

```ini /etc/yum.repos.d/plakar.repo
[plakar]
name=Plakar Repository
baseurl=https://plakar.io/dist/repos/rpm/$basearch/
enabled=1
gpgcheck=0
repo_gpgcheck=1
gpgkey=https://plakar.io/dist/keys/plakar-packages.gpg
```

| Système | Commande |
| --- | --- |
| RHEL / Fedora | `sudo dnf install plakar`, une fois le dépôt ajouté |
| macOS | `brew install plakarkorp/tap/plakar` |
| Windows | Exécutable de la page de téléchargement, à placer dans le `PATH` |
| Arch Linux | Paquet `plakar` de l'AUR |
| Avec Go | `go install github.com/PlakarKorp/plakar@latest` |

`plakar version` confirme l'installation.

## Premier dépôt

Les options s'écrivent avec **un seul tiret**. `at` désigne le dépôt ; sans lui, Plakar utilise `~/.plakar`.

```bash
plakar at /mnt/nas/plakar create                       # demande une phrase secrète
plakar store add nas /mnt/nas/plakar                   # alias : @nas
plakar at @nas backup -tag quotidien -ignore '*.tmp' -check /srv/donnees
plakar at @nas ls
```

`-check` relit l'instantané juste après sa création. Plusieurs dossiers peuvent former un seul instantané : `plakar at @nas backup /etc /home`.

> [!WARNING]
> Sans la phrase secrète, le dépôt est définitivement illisible. Gardez-en une copie dans un coffre, hors de la machine sauvegardée.

## Restaurer

```bash
plakar at @nas ls                                      # repérer l'identifiant, ici 851aa19d
plakar at @nas ls 851aa19d:/srv/donnees
plakar at @nas restore -to /srv/restauration 851aa19d
plakar at @nas restore -to /srv/restauration 851aa19d:/srv/donnees/compta
plakar at @nas mount -to /mnt/plakar                   # parcourir tous les instantanés (FUSE)
```

Sans `-to`, les fichiers sont restaurés dans le dossier courant. Le chemin d'origine n'est pas recréé : le **contenu** du dossier sauvegardé, ou du chemin demandé, arrive directement dans la destination.

## Rétention

```bash
plakar policy add production
plakar policy set production days=14 weeks=8 months=12
plakar at @nas prune -policy production                # simulation : ce qui serait supprimé
plakar at @nas prune -policy production -apply         # suppression réelle
plakar at @nas maintenance                             # libère l'espace inutilisé
```

`prune` retire les instantanés ; seule `maintenance` supprime les données devenues inutiles.

## Automatiser

La phrase secrète se lit dans un fichier protégé, avec l'option `-keyfile` placée **avant** `at` :

```bash
sudo install -m 600 /dev/null /etc/plakar.cle
sudoedit /etc/plakar.cle
```

```bash /etc/cron.d/plakar
30 1 * * * root plakar -quiet -keyfile /etc/plakar.cle at /mnt/nas/plakar backup -tag quotidien /etc /srv/donnees
30 4 * * 0 root plakar -quiet -keyfile /etc/plakar.cle at /mnt/nas/plakar check
```

La variable `PLAKAR_PASSPHRASE` joue le même rôle. La phrase peut aussi être enregistrée avec l'alias (`passphrase=…`), mais elle est alors écrite **en clair** dans `~/.config/plakar/stores.yml`.

Surveillez le code de retour : `0` pour un succès, `65` pour une erreur d'intégrité, `66` pour un dépôt introuvable et `77` pour une phrase refusée.

## Copie hors site

`sync` copie les instantanés d'un dépôt à l'autre, chacun ayant sa propre phrase secrète :

```bash
plakar at /mnt/usb/plakar create
plakar store add hors-site /mnt/usb/plakar
plakar at @nas sync to @hors-site
```

`sync from` fait l'inverse et `sync with` agit dans les deux sens. Les autres stockages (S3, SFTP…) passent par des **intégrations**, installées avec `plakar pkg add` après `plakar login` :

```bash
plakar login
plakar pkg add s3
plakar store add s3-paris location=s3://s3.eu-west-3.amazonaws.com/sauvegardes access_key="CLE" secret_access_key="SECRET"
plakar at @s3-paris create
```

## Archive portable `.ptar`

Un fichier unique, dédupliqué et chiffré, lisible comme un dépôt :

```bash
plakar ptar -o /mnt/usb/projet-2026.ptar /srv/projets/2026
plakar at /mnt/usb/projet-2026.ptar ls
```

## Interface web

```bash
plakar at @nas ui                                      # ouvre le navigateur sur un port local aléatoire
plakar at @nas ui -addr 127.0.0.1:9090 -no-spawn       # port fixe, sans navigateur
```

L'interface liste les instantanés, parcourt et compare leur contenu et restaure des fichiers. L'adresse affichée contient un jeton d'accès. Depuis un autre poste, passez par un tunnel SSH plutôt que d'exposer le port, et n'utilisez pas `-no-auth`.

<!-- CAPTURE: Liste des instantanés dans l'interface web de Plakar | _assets/plakar-instantanes.png -->

## Partager un dépôt sur le réseau

```bash
plakar at /srv/plakar server -listen 10.0.10.20:9876 -cert /etc/plakar/fullchain.pem -key /etc/plakar/privkey.pem -token "$JETON"
```

Les suppressions sont **refusées par défaut**, ce qui limite les dégâts d'un client compromis ; `-allow-delete` les autorise. Sans certificat, le service est en HTTP simple.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| « flag provided but not defined » | Option absente de la sous-commande, ou placée au mauvais endroit | Options générales avant `at`, options de la commande après son nom |
| Refus d'ouvrir un dépôt non chiffré | Dépôt créé avec `-plaintext` | Définir `PLAKAR_INSECURE_PLAINTEXT`, ou recréer un dépôt chiffré |
| L'espace ne diminue pas après `prune` | Maintenance non exécutée | `plakar at @nas maintenance` |
| Protocole `s3://` inconnu | Intégration absente | `plakar pkg show`, puis `plakar pkg add s3` |

Commandes : [[90-aide-memoire|aide-mémoire]].
