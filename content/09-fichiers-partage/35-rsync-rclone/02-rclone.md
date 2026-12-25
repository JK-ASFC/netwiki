---
title: Rclone
description: Rclone — « rsync pour le cloud » (MIT) : plus de 70 stockages (S3 et compatibles, Azure Blob, Google Drive, OneDrive et SharePoint, Dropbox, SFTP, WebDAV, SMB, Backblaze B2, Swift), installation (Linux, macOS, Windows, Docker), rclone config, commandes copy, sync, move, check, bisync, montage (mount avec FUSE ou WinFsp, cache VFS), chiffrement (crypt), copie serveur à serveur, filtres, limitation de bande passante, serveur (rclone serve S3, WebDAV, SFTP), interface graphique (rclone gui), planification et dépannage.
tags: [rclone, cloud, s3, synchronisation, onedrive, sharepoint, chiffrement]
icon: info
verifie: 2026-12-25
version_testee: Rclone 1.76
source: https://rclone.org/docs/
---

**Rclone** copie et synchronise des fichiers entre stockages locaux et **cloud** : migrer un partage vers SharePoint, sauvegarder vers un bucket S3 chiffré, monter Google Drive comme un disque, ou transférer entre deux clouds sans passer par le disque local.

## Installation

| Système | Commande |
| --- | --- |
| Linux, macOS | `sudo -v ; curl https://rclone.org/install.sh \| sudo bash` (ou paquet de la distribution, souvent plus ancien) |
| Windows | `winget install Rclone.Rclone` + **WinFsp** pour `rclone mount` |
| macOS | `brew install rclone` (montage : macFUSE ou `rclone nfsmount`) |
| Docker | `rclone/rclone` |

## Configuration

```bash
rclone config                       # assistant interactif : nouveau « remote » (s3, onedrive, drive, sftp…)
rclone config show ; rclone listremotes
```

```ini
# ~/.config/rclone/rclone.conf (Windows : %APPDATA%\rclone\rclone.conf)
[minio]
type = s3
provider = Minio
access_key_id = SAUVACCES
secret_access_key = SecretSauv2026
endpoint = https://minio.corp.exemple.fr

[minio-chiffre]
type = crypt
remote = minio:sauvegardes/serveurs
password = <généré par rclone config>
```

Les mots de passe de ce fichier sont seulement **masqués**, pas chiffrés : `rclone reveal` les relit. Protégez-le :

```bash
rclone config file                       # emplacement du fichier utilisé
chmod 600 ~/.config/rclone/rclone.conf
rclone config encryption set             # chiffrer tout le fichier avec un mot de passe
rclone config encryption check
```

Pour une tâche planifiée, donnez ce mot de passe par la variable `RCLONE_CONFIG_PASS` ou par `--password-command`.

> [!WARNING]
> Avec un remote `crypt`, la perte du mot de passe (et du sel, si vous en avez mis un) rend les données illisibles. Gardez-les dans un gestionnaire de mots de passe, pas seulement dans `rclone.conf`.

## Commandes courantes

```bash
rclone lsd minio: ; rclone ls minio:sauvegardes | head ; rclone size minio:sauvegardes
rclone copy /srv/exports minio:sauvegardes/exports --progress --transfers 8
rclone sync /srv/donnees minio-chiffre:actuel --dry-run    # puis sans --dry-run (sync supprime à la destination)
rclone sync /srv/donnees minio-chiffre:actuel --backup-dir minio-chiffre:archives/$(date +%F)   # garder les versions remplacées
rclone cryptcheck /srv/donnees minio-chiffre:actuel        # vérifier une destination chiffrée
rclone check /srv/exports minio:sauvegardes/exports        # vérifier une destination en clair
rclone copy onedrive-ancien:Documents sharepoint-nouveau:Documents --progress   # cloud à cloud
rclone mount minio:sauvegardes /mnt/minio --vfs-cache-mode writes --daemon
rclone serve webdav /srv/partage --addr :8080 --user jk --pass "$MDP"
rclone gui                                                 # interface graphique dans le navigateur (1.74 et plus)
```

- `--backup-dir` doit être sur le **même remote** que la destination, dans un dossier qui ne la recouvre pas. D'où les deux dossiers `actuel` et `archives` : en synchronisant vers la racine `minio-chiffre:`, rclone refuse avec `destination and parameter to --backup-dir mustn't overlap`.
- `check` ne peut pas comparer les empreintes d'un remote `crypt` : il se contente des tailles. `cryptcheck` fait la vraie vérification.
- `rclone gui` écoute sur la machine locale. `--addr`, `--user` et `--pass` changent l'adresse et le compte ; `--no-open-browser` évite d'ouvrir le navigateur. L'ancien `rclone rcd --rc-web-gui` est déprécié.

### Synchronisation dans les deux sens

```bash
rclone bisync ~/Documents onedrive:Documents --resync --dry-run    # premier passage, en simulation
rclone bisync ~/Documents onedrive:Documents --resync              # premier passage réel
rclone bisync ~/Documents onedrive:Documents --resilient --recover --check-access
```

`--resync` ne sert qu'au premier passage ou après une erreur grave. `--check-access` exige un fichier `RCLONE_TEST` présent des deux côtés et arrête tout si l'un des deux est absent (disque non monté, par exemple).

<!-- CAPTURE: Rclone Web GUI — explorateur de remotes | _assets/rclone-webgui.png -->

### Sous-commandes utiles

| Commande | Rôle |
| --- | --- |
| `copy` / `move` | Copier / déplacer (`move` efface la source) ; ne suppriment rien d'autre à la destination |
| `sync` | Rendre la destination **identique** à la source (supprime le surplus) |
| `bisync` | Synchronisation **bidirectionnelle** (deux sens) |
| `check` / `cryptcheck` | Vérifier que source et destination concordent (`cryptcheck` pour un remote chiffré) |
| `dedupe` | Fusionner les doublons (Google Drive notamment) |
| `mount` / `serve` | Monter un remote (FUSE/WinFsp) / l'exposer (S3, WebDAV, SFTP, HTTP, NFS) |
| `lsd`, `ls`, `lsl`, `tree`, `size` | Lister, arborescence, taille |
| `cleanup` / `purge` | Vider la corbeille du remote / supprimer un dossier et son contenu |

### Indicateurs globaux fréquents

| Indicateur | Effet |
| --- | --- |
| `--transfers N` / `--checkers N` | Transferts / comparaisons en parallèle |
| `--bwlimit 10M` | Limiter la bande passante (`--bwlimit "08:00,1M 20:00,off"` par plage horaire) |
| `--fast-list` | Moins d'appels API (gros buckets S3) |
| `--filter`, `--include`, `--exclude`, `--exclude-from` | Sélection des fichiers |
| `--max-age 7d` / `--min-size 1M` | Filtres par date / taille |
| `--backup-dir` | Déplacer les fichiers remplacés/supprimés ailleurs (versions) |
| `--track-renames` | Détecter les renommages (évite de recopier) |
| `--dry-run` / `--interactive` | Simulation / confirmation |
| `--progress` / `--stats 10s` | Avancement / statistiques périodiques |
| `--log-file` / `--log-level` | Journalisation (`INFO`, `DEBUG`) |

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| `mustn't overlap` | `--backup-dir` recouvre la destination | Utiliser deux dossiers voisins du même remote |
| Une erreur vide la destination | Source non montée au moment du `sync` | Ajouter `--max-delete 100`, tester avec `--dry-run` |
| Erreurs 403 ou 429 | Trop d'appels vers le fournisseur | Réduire `--transfers` et `--checkers`, ajouter `--tpslimit 10` |
| Fichiers illisibles dans un montage | Application qui écrit au milieu d'un fichier | Monter avec `--vfs-cache-mode writes` ou `full` |
| Montage visible par un seul compte | Comportement normal de FUSE | `--allow-other`, avec `user_allow_other` dans `/etc/fuse.conf` |
| Cause inconnue | | Relancer avec `-vv` |

Planification : minuterie systemd ou cron ; sous Windows, tâche planifiée avec `--log-file`. Commandes : [[90-aide-memoire|aide-mémoire]].
