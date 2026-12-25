---
title: Présentation, installation et configuration
description: BackupPC 4 — serveur de sauvegarde centralisé sans agent pour Linux, Windows et macOS : méthodes rsync sur SSH, rsyncd, SMB et tar, mise en commun des fichiers identiques, installation Debian, Ubuntu, RHEL et Fedora, fichier hosts, config.pl, sauvegardes complètes et incrémentales, rétention, compte restreint avec sudo, HTTPS, restauration en ligne de commande et dépannage.
tags: [backuppc, sauvegarde, rsync, smb, déduplication, sans agent, linux, windows]
icon: info
verifie: 2026-12-25
version_testee: BackupPC 4.4.0
source: https://backuppc.github.io/backuppc/BackupPC.html
---

**BackupPC** (logiciel libre, Perl) sauvegarde un parc de serveurs et de postes vers le disque d'un serveur Linux, **sans agent** : il se connecte aux machines par rsync, SMB ou tar. Les fichiers identiques, même issus de machines différentes, ne sont stockés **qu'une fois** et sont compressés. Chaque utilisateur peut retrouver ses fichiers depuis l'interface web.

Il convient aux parcs mixtes, y compris aux portables rarement connectés. Pour des sauvegardes chiffrées côté client ou vers S3, voir [[01-restic/01-presentation-installation|restic]] ou [[09-kopia/01-presentation-installation|Kopia]] ; avec agent Windows et images disque, [[04-urbackup/01-presentation-installation|UrBackup]]. BackupPC ne crée pas d'image de disque : pour reconstruire un serveur Linux entier, le compléter par [[13-relax-and-recover/01-presentation-installation|ReaR]].

## Méthodes de transfert

| `XferMethod` | Transport | Usage conseillé |
| --- | --- | --- |
| `rsync` | rsync sur SSH (22/tcp) | Linux, Unix, macOS : détecte les fichiers supprimés et renommés |
| `rsyncd` | Démon rsync (873/tcp), non chiffré | Windows avec rsync, réseau de confiance |
| `smb` | Partages Windows (445/tcp) | Windows sans installation ; les incrémentales ignorent suppressions et renommages |
| `tar` | tar sur SSH | Unix sans rsync ; mêmes limites que SMB |
| `ftp` | FTP | Déconseillé par la documentation |

## Installation

| Système | Commande |
| --- | --- |
| Debian / Ubuntu | `sudo apt install backuppc smbclient` |
| Fedora | `sudo dnf install BackupPC` |
| RHEL / Rocky / Alma 8 et 9 | Dépôt EPEL, puis `sudo dnf install BackupPC` |
| Windows, macOS | Machines **sauvegardées** seulement ; le serveur s'installe sous Linux ou Unix |

La suite décrit le paquet Debian/Ubuntu. L'installation affiche l'adresse de l'interface et le mot de passe du compte `backuppc`. Pour le changer :

```bash
sudo htpasswd /etc/backuppc/htpasswd backuppc
systemctl status backuppc
```

| Élément | Emplacement (Debian/Ubuntu) |
| --- | --- |
| Configuration générale | `/etc/backuppc/config.pl` |
| Machines à sauvegarder | `/etc/backuppc/hosts` |
| Réglages d'une machine | `/etc/backuppc/srv-web-01.pl` |
| Données | `/var/lib/backuppc` |
| Programmes | `/usr/share/backuppc/bin` |
| Interface | `http://srv-sauv-01.corp.exemple.fr/backuppc/` |

> [!NOTE]
> `/var/lib/backuppc` doit être un **seul système de fichiers** compatible avec les liens physiques. Montez-y un volume dédié avant la première sauvegarde.

## Ajouter une machine Linux (rsync)

1. Sur le serveur, créer une clé pour le compte `backuppc` :

```bash
sudo -u backuppc ssh-keygen -t ed25519
sudo cat /var/lib/backuppc/.ssh/id_ed25519.pub
```

2. Sur la machine à sauvegarder, créer un compte limité à rsync. La documentation déconseille la connexion SSH directe en `root` :

```bash
sudo useradd --create-home --shell /bin/bash sauvegarde
sudo install -d -m 700 -o sauvegarde -g sauvegarde /home/sauvegarde/.ssh
# coller la clé publique dans /home/sauvegarde/.ssh/authorized_keys
```

```text /etc/sudoers.d/backuppc
sauvegarde ALL=(root) NOPASSWD: /usr/bin/rsync
```

> [!WARNING]
> Un droit `sudo` sur rsync permet de lire et d'écrire tout le système. Limitez la clé à l'adresse du serveur, avec `from="10.0.10.20"` au début de la ligne dans `authorized_keys`.

3. Déclarer la machine, puis ses réglages :

```text /etc/backuppc/hosts
host        dhcp    user        moreUsers
srv-web-01  0       backuppc
```

```perl /etc/backuppc/srv-web-01.pl
$Conf{XferMethod}      = 'rsync';
$Conf{RsyncSshArgs}    = ['-e', '$sshPath -l sauvegarde'];
$Conf{RsyncClientPath} = 'sudo /usr/bin/rsync';
$Conf{RsyncShareName}  = ['/'];
$Conf{BackupFilesExclude} = {
    '/' => ['/proc', '/sys', '/dev', '/run', '/tmp', '/var/cache', '/var/log/lastlog'],
};
```

4. Accepter la clé d'hôte, recharger, puis lancer une première sauvegarde visible à l'écran :

```bash
sudo -u backuppc ssh sauvegarde@srv-web-01 true
sudo systemctl reload backuppc
sudo -u backuppc /usr/share/backuppc/bin/BackupPC_dump -v -f srv-web-01
```

## Ajouter un poste Windows (SMB)

```perl /etc/backuppc/pc-compta-01.pl
$Conf{XferMethod}     = 'smb';
$Conf{SmbShareName}   = ['Donnees'];
$Conf{SmbShareUserName} = 'CORP\\svc-backuppc';
$Conf{SmbSharePasswd} = 'MotDePasseLong';
```

Le compte de service n'a besoin que de la lecture du partage pour sauvegarder, et de l'écriture pour y restaurer directement. Les fichiers verrouillés par une application ne sont pas copiés : utilisez l'export natif des bases de données.

## Calendrier et rétention

| Variable | Défaut | Effet |
| --- | --- | --- |
| `$Conf{FullPeriod}` | `6.97` | Jours entre deux complètes |
| `$Conf{IncrPeriod}` | `0.97` | Jours entre deux incrémentales |
| `$Conf{FullKeepCnt}` | `1` | Complètes conservées ; `[4, 0, 6]` en garde 4 hebdomadaires, puis 6 espacées de 4 semaines |
| `$Conf{IncrKeepCnt}` | `6` | Incrémentales conservées |
| `$Conf{MaxBackups}` | `4` | Sauvegardes simultanées |
| `$Conf{BlackoutPeriods}` | heures ouvrées | Plages sans sauvegarde pour les machines toujours connectées |
| `$Conf{DfMaxUsagePct}` | `95` | Arrêt des nouvelles sauvegardes au-delà de ce remplissage |
| `$Conf{EMailNotifyOldBackupDays}` | `7.0` | Alerte par courriel sans sauvegarde récente |

La valeur par défaut d'une seule complète est basse : augmentez `FullKeepCnt` selon votre besoin.

## Restaurer en ligne de commande

L'[[03-interface-graphique|interface web]] couvre les cas courants. Pour extraire une arborescence depuis la dernière sauvegarde (`-n -1`) :

```bash
sudo -u backuppc /usr/share/backuppc/bin/BackupPC_tarCreate -h srv-web-01 -n -1 -s / /etc/nginx > /tmp/nginx.tar
tar -tvf /tmp/nginx.tar
```

## Sécuriser le serveur

- Le fichier Apache fourni n'autorise que la machine locale (`Require local`). Activez HTTPS, décommentez `SSLRequireSSL`, puis retirez `Require local` dans `/etc/backuppc/apache.conf`.
- Les sauvegardes ne sont **pas chiffrées** sur le disque : placez `/var/lib/backuppc` sur un volume LUKS.
- Le serveur détient des accès à toutes les machines. Isolez-le et répliquez ses données hors site.
- Pour le sauvegarder, copiez `/etc/backuppc` et `/var/lib/backuppc`, service arrêté.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| Rien ne démarre pour une machine | Ping sans réponse | Autoriser l'ICMP depuis le serveur, ou adapter `$Conf{PingCmd}` |
| Échec rsync immédiat | Clé d'hôte ou clé SSH refusée | Tester `sudo -u backuppc ssh sauvegarde@srv-web-01 true` : aucune question ni aucun texte |
| Sauvegarde « partielle » | Transfert interrompu | Elle reste utilisable et sert de base à la suivante ; lire le journal de la machine |
| Interface refusée à distance | `Require local` | Voir la sécurisation ci-dessus |
| Plus aucune sauvegarde | Disque rempli au-delà de `DfMaxUsagePct` | Agrandir le volume ou réduire la rétention |

Commandes : [[90-aide-memoire|aide-mémoire]].
