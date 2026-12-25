---
title: Référence complète des commandes
description: Référence de BitLocker en ligne de commande — manage-bde (status, on, off, protectors, unlock, autounlock, forcerecovery, wipefreespace) avec toutes ses options, repair-bde pour un disque endommagé et module PowerShell BitLocker (Enable-BitLocker, Add-BitLockerKeyProtector, Suspend-BitLocker, sauvegarde AD DS et Entra ID).
tags: [bitlocker, manage-bde, repair-bde, powershell, chiffrement, référence, commandes]
icon: terminal
verifie: 2026-12-25
version_testee: Windows Server 2025 (documentation Microsoft)
source: https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/manage-bde
---

Référence établie d'après la documentation Microsoft Learn ; les commandes n'ont pas été exécutées pour cette page. Explications : [[01-presentation-activation|BitLocker]] · [[02-gestion-recuperation-depannage|récupération et dépannage]]. Tout se lance dans une console **administrateur**.

## `manage-bde`

| Commande | Rôle |
| --- | --- |
| `-status [lecteur]` | État des lecteurs ; `-protectionaserrorlevel` (`-p`) renvoie 0 si le lecteur est protégé, 1 sinon |
| `-on <lecteur>` | Chiffrer et activer la protection |
| `-off <lecteur>` | Déchiffrer ; tous les protecteurs sont supprimés à la fin |
| `-pause` · `-resume` | Suspendre · reprendre le chiffrement ou le déchiffrement |
| `-lock` · `-unlock` | Verrouiller · déverrouiller un lecteur de données |
| `-autounlock -enable\|-disable\|-clearallkeys <lecteur>` | Déverrouillage automatique |
| `-protectors` | Gérer les protecteurs de clé, voir ci-dessous |
| `-forcerecovery <lecteur>` | Imposer la récupération au prochain démarrage ; supprime les protecteurs TPM |
| `-changepassword` · `-changepin` · `-changekey <lecteur> <dossier>` | Changer le mot de passe · le code PIN · la clé de démarrage |
| `-keypackage <lecteur> -id <id> -path <dossier>` | Exporter le paquet de clés, utile à `repair-bde` |
| `-setidentifier <lecteur>` | Appliquer l'identifiant d'organisation défini par GPO |
| `-upgrade <lecteur>` | Mettre à niveau la version de BitLocker |
| `-wipefreespace <lecteur>` (`-w`) | Effacer l'espace libre ; `-cancel` interrompt |
| `-tpm` | Ancienne gestion du TPM, non prise en charge depuis Windows 8 : utiliser `Get-Tpm` |

`-computername <nom>` (`-cn`) agit sur une autre machine. `-?` affiche l'aide courte, `-help` l'aide complète.

```bat
manage-bde -status C:
manage-bde -on C: -recoverypassword -usedspaceonly -encryptionmethod aes256
manage-bde -status C: -protectionaserrorlevel && echo Protege || echo Non protege
```

### Options de `-on`

| Option (abrégé) | Rôle |
| --- | --- |
| `-recoverypassword` (`-rp`) | Mot de passe de récupération à 48 chiffres |
| `-recoverykey <dossier>` (`-rk`) | Fichier de clé de récupération |
| `-startupkey <dossier>` (`-sk`) | Clé de démarrage sur support externe |
| `-tpmandpin` (`-tp`) | TPM et code PIN |
| `-tpmandstartupkey <dossier>` (`-tsk`) | TPM et clé de démarrage |
| `-tpmandpinandstartupkey <dossier>` (`-tpsk`) | TPM, code PIN et clé de démarrage |
| `-password` (`-pw`) | Mot de passe (lecteur de données) |
| `-certificate` (`-cert`) | Clé publique d'un certificat : `-cf <fichier>` ou `-ct <empreinte>` |
| `-adaccountorgroup <compte>` (`-sid`) | Compte ou groupe Active Directory |
| `-usedspaceonly` (`-used`) | Ne chiffrer que l'espace utilisé ; l'espace libre d'un disque ayant déjà servi peut encore contenir d'anciennes données |
| `-encryptionmethod` (`-em`) | `aes128`, `aes256` (et les anciens `aes128_diffuser`, `aes256_diffuser`) |
| `-skiphardwaretest` (`-s`) | Sans test matériel ni redémarrage préalable |
| `-forceencryptiontype hardware\|software` (`-fet`) | Chiffrement matériel ou logiciel |
| `-removevolumeshadowcopies` (`-rvsc`) | Supprimer les clichés instantanés |
| `-discoveryvolumetype` | Lecteur de découverte BitLocker To Go : `FAT32`, `default`, `none` |

### Protecteurs : `-protectors`

| Commande | Rôle |
| --- | --- |
| `-protectors -get <lecteur>` | Lister les protecteurs, leurs identifiants et le mot de passe de récupération |
| `-protectors -add <lecteur>` | Ajouter : mêmes options que `-on`, plus `-tpm` et `-forceupgrade` |
| `-protectors -delete <lecteur>` | Supprimer ; `-type` ou `-id` précise lequel, **sinon tous** |
| `-protectors -disable <lecteur>` | Suspendre la protection ; `-rebootcount <0-15>` (`-rc`), 0 : jusqu'à réactivation |
| `-protectors -enable <lecteur>` | Rétablir la protection |
| `-protectors -adbackup <lecteur> -id <id>` | Sauvegarder dans AD DS |
| `-protectors -aadbackup <lecteur> -id <id>` | Sauvegarder dans Microsoft Entra ID |

Types pour `-delete -type` : `recoverypassword`, `externalkey`, `certificate`, `tpm`, `tpmandstartupkey`, `tpmandpin`, `tpmandpinandstartupkey`, `password`, `identity`.

```bat
manage-bde -protectors -get C:
manage-bde -protectors -add C: -tpmandpin
manage-bde -protectors -disable C: -rebootcount 1
manage-bde -protectors -delete C: -type recoverypassword
manage-bde -protectors -adbackup C: -id {00000000-0000-0000-0000-000000000000}
```

### Déverrouiller

```bat
manage-bde -unlock E: -password
manage-bde -unlock E: -recoverypassword 111111-222222-333333-444444-555555-666666-777777-888888
manage-bde -unlock E: -recoverykey F:\Cles\recuperation.bek
manage-bde -autounlock -enable E:
```

Un certificat s'emploie avec `-certificate -cf <fichier>` ou `-ct <empreinte>`, et `-pin` s'il est protégé.

## `repair-bde` — disque endommagé

Reconstruit ce qui peut l'être vers un autre volume, **entièrement écrasé**.

```bat
repair-bde E: F: -rp 111111-222222-333333-444444-555555-666666-777777-888888 -lf G:\reparation.txt
repair-bde E: F: -kp G:\PaquetDeCles -rk G:\recuperation.bek -f
```

| Option | Rôle |
| --- | --- |
| `-rp, -recoverypassword` · `-rk, -recoverykey` · `-pw, -password` | Moyen de déverrouillage |
| `-kp, -keypackage` | Paquet de clés : nécessaire si les métadonnées sont abîmées |
| `-lf, -logfile` | Journal |
| `-f, -force` | Démonter le volume même s'il ne peut être verrouillé |

L'outil ne répare pas un disque dont le chiffrement ou le déchiffrement n'était pas terminé.

## Module PowerShell `BitLocker`

| Commande | Rôle |
| --- | --- |
| `Get-BitLockerVolume` | État, protecteurs et progression |
| `Enable-BitLocker` · `Disable-BitLocker` | Chiffrer · déchiffrer |
| `Suspend-BitLocker` · `Resume-BitLocker` | Suspendre (`-RebootCount 0` à `15`, 1 par défaut, 0 sans limite) · rétablir la protection |
| `Lock-BitLocker` · `Unlock-BitLocker` | Verrouiller · déverrouiller |
| `Add-BitLockerKeyProtector` · `Remove-BitLockerKeyProtector` | Ajouter · retirer un protecteur |
| `Backup-BitLockerKeyProtector` · `BackupToAAD-BitLockerKeyProtector` | Sauvegarde dans AD DS · Microsoft Entra ID |
| `Enable-BitLockerAutoUnlock` · `Disable-BitLockerAutoUnlock` · `Clear-BitLockerAutoUnlock` | Déverrouillage automatique · effacer toutes ses clés |

Un seul protecteur par appel d'`Enable-BitLocker` ou `Add-BitLockerKeyProtector` :

| Protecteur | Paramètre associé |
| --- | --- |
| `-TpmProtector` | — |
| `-TpmAndPinProtector` | `-Pin` (chaîne sécurisée) |
| `-TpmAndStartupKeyProtector` · `-StartupKeyProtector` | `-StartupKeyPath` |
| `-TpmAndPinAndStartupKeyProtector` | `-Pin` et `-StartupKeyPath` |
| `-PasswordProtector` | `-Password` (chaîne sécurisée) |
| `-RecoveryPasswordProtector` | `-RecoveryPassword`, généré s'il est absent |
| `-RecoveryKeyProtector` | `-RecoveryKeyPath` |
| `-AdAccountOrGroupProtector` | `-AdAccountOrGroup`, et `-Service` pour un compte d'ordinateur |

Autres paramètres d'`Enable-BitLocker` : `-EncryptionMethod` (`XtsAes128` par défaut, `XtsAes256`, `Aes128`, `Aes256`), `-UsedSpaceOnly`, `-SkipHardwareTest`, `-HardwareEncryption` (déconseillé par Microsoft), `-WhatIf`.

```powershell
Add-BitLockerKeyProtector -MountPoint "C:" -RecoveryPasswordProtector
Enable-BitLocker -MountPoint "C:" -EncryptionMethod XtsAes256 -UsedSpaceOnly -TpmProtector
$id = ((Get-BitLockerVolume -MountPoint "C:").KeyProtector | Where-Object KeyProtectorType -eq "RecoveryPassword").KeyProtectorId
Backup-BitLockerKeyProtector -MountPoint "C:" -KeyProtectorId $id
Suspend-BitLocker -MountPoint "C:" -RebootCount 1        # avant une mise à jour du BIOS
Unlock-BitLocker -MountPoint "E:" -Password (Read-Host "Mot de passe" -AsSecureString)
```

## `bdehdcfg` — préparer le disque

Crée la partition système nécessaire à BitLocker : `-driveinfo <lecteur>` (possibilités), `-target default|unallocated|<lecteur> shrink|merge`, `-newdriveletter`, `-size <Mo>`, `-quiet`, `-restart`.

```bat
bdehdcfg -driveinfo C:
bdehdcfg -target default -restart
```

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
