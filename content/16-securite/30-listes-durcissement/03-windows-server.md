---
title: Durcissement de Windows Server
description: Liste de durcissement d’un serveur Windows : pour chaque point, la commande PowerShell de contrôle, le résultat attendu et la correction (base de référence OSConfig de Windows Server 2025, SMB, NTLM, pare-feu, Defender, impression, LAPS, audit), avec les effets à prévoir.
tags: [durcissement, sécurité, windows server, osconfig, smb, defender, powershell, contrôle]
icon: shield-check
source: https://learn.microsoft.com/windows-server/security/osconfig/osconfig-how-to-configure-security-baselines
---

Chaque point se lit en trois temps : contrôler, comparer, corriger si besoin. Les commandes se lancent dans une console PowerShell **ouverte en administrateur**. Elles viennent de la documentation de Microsoft.

> [!WARNING]
> Essayez d'abord sur un serveur de test. Dans un domaine, une stratégie de groupe l'emporte sur un réglage local : corrigez alors la GPO, pas le serveur.

## La base de référence de Microsoft (Windows Server 2025)

### Appliquer la base de sécurité avec OSConfig

OSConfig applique en une commande plus de réglages que cette liste, puis dit lesquels sont conformes. Il existe un scénario par rôle : `MemberServer`, `WorkgroupMember` et `DomainController`.

```powershell Contrôle
Get-OSConfigDesiredConfiguration -Scenario SecurityBaseline/WindowsServer/2025/MemberServer | ft Name, @{ Name = "Status"; Expression={$_.Compliance.Status} }, @{ Name = "Reason"; Expression={$_.Compliance.Reason} } -AutoSize -Wrap
```

**Attendu :** tous les réglages conformes, ou un écart que vous savez expliquer

```powershell Correction
Install-Module -Name Microsoft.OSConfig -Scope AllUsers -Force
Set-OSConfigDesiredConfiguration -Scenario SecurityBaseline/WindowsServer/2025/MemberServer -Default
```

La base empêche notamment de copier des fichiers par le Bureau à distance. `Remove-OSConfigDesiredConfiguration -Scenario SecurityBaseline/WindowsServer/2025/MemberServer` la retire. Le contrôle demande que le module soit installé.

## Partage de fichiers

### SMB 1 absent

SMB 1 est le protocole utilisé par WannaCry. Il n’est plus installé par défaut.

```powershell Contrôle
Get-WindowsOptionalFeature -Online -FeatureName SMB1Protocol
Get-SmbServerConfiguration | Select EnableSMB1Protocol
```

**Attendu :** `State : Disabled` et `EnableSMB1Protocol : False`

```powershell Correction
Disable-WindowsOptionalFeature -Online -FeatureName SMB1Protocol
Set-SmbServerConfiguration -EnableSMB1Protocol $false
```

Pour savoir qui l’utilise encore avant de le retirer : `Set-SmbServerConfiguration -AuditSmb1Access $true`.

### Signature SMB exigée

Sans signature, un attaquant placé entre deux machines peut relayer une connexion.

```powershell Contrôle
Get-SmbServerConfiguration | FL RequireSecuritySignature
Get-SmbClientConfiguration | FL RequireSecuritySignature
```

**Attendu :** `True` des deux côtés

```powershell Correction
Set-SmbServerConfiguration -RequireSecuritySignature $true
Set-SmbClientConfiguration -RequireSecuritySignature $true
```

Un vieux NAS ou un copieur sans signature ne pourra plus se connecter.

### Pas d’accès invité en SMB

Un partage ouvert en invité ne vérifie ni le serveur ni l’utilisateur.

```powershell Contrôle
Get-SmbClientConfiguration | FL EnableInsecureGuestLogons
```

**Attendu :** `False`

```powershell Correction
Set-SmbClientConfiguration -EnableInsecureGuestLogons $false -Force
```

### Frein aux essais de mots de passe en SMB

Chaque échec d’authentification impose une attente, ce qui rend l’essai de milliers de mots de passe trop lent.

```powershell Contrôle
Get-SmbServerConfiguration | Format-List -Property InvalidAuthenticationDelayTimeInMs
```

**Attendu :** une valeur supérieure à 0 (en millisecondes)

```powershell Correction
Set-SmbServerConfiguration -InvalidAuthenticationDelayTimeInMs 2000
```

Existe à partir de Windows Server 2025 et de Windows 11 24H2. La valeur est un multiple de 100, jusqu’à 10 000 ; 2 000 est la valeur par défaut.

## Réseau et services

### Pare-feu actif sur les trois profils

Le profil peut changer tout seul, par exemple après une panne du contrôleur de domaine.

```powershell Contrôle
Get-NetFirewallProfile -PolicyStore ActiveStore | Select-Object Name, Enabled, DefaultInboundAction
```

**Attendu :** `Enabled : True` et `DefaultInboundAction : Block` pour `Domain`, `Private` et `Public`

```powershell Correction
Set-NetFirewallProfile -Profile Domain,Private,Public -Enabled True -DefaultInboundAction Block -DefaultOutboundAction Allow
```

Vérifier d’abord qu’une règle autorise votre accès distant. Détails : [[10-pare-feu-windows/01-profils-regles|pare-feu Windows]].

### Service d’impression arrêté

Microsoft indique que ce service peut être désactivé sur un serveur qui n’imprime pas et n’est pas contrôleur de domaine.

```powershell Contrôle
Get-Service Spooler | Select-Object Status, StartType
```

**Attendu :** `Stopped` et `Disabled`

```powershell Correction
Stop-Service Spooler
Set-Service Spooler -StartupType Disabled
```

Sur les contrôleurs de domaine, le service retire aussi les anciennes imprimantes de l’annuaire. L’arrêter reste conseillé pour la sécurité, mais ce ménage est alors à faire autrement : voir la [[01-active-directory/09-securite-durcissement|sécurité d’Active Directory]].

### Résolution de noms par diffusion (LLMNR)

Un attaquant répond à la place du bon serveur et récupère des authentifications.

```powershell Contrôle
Get-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient' -Name EnableMulticast
```

**Attendu :** `EnableMulticast : 0`

```powershell Correction
New-Item 'HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient' -Force
Set-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient' -Name EnableMulticast -Type DWord -Value 0
```

Une erreur au contrôle veut dire que la valeur n’existe pas : LLMNR est alors actif. Dans un domaine, passer par une [[01-active-directory/05-gpo|stratégie de groupe]].

## Antivirus

### Defender actif et à jour

Une protection coupée ou vieille de plusieurs jours ne sert à rien.

```powershell Contrôle
Get-MpComputerStatus | Select-Object AMRunningMode, RealTimeProtectionEnabled, IsTamperProtected, AntivirusSignatureLastUpdated
```

**Attendu :** `Normal`, `True`, `True` et une date du jour ou de la veille

```powershell Correction
Set-MpPreference -DisableRealtimeMonitoring $false
Update-MpSignature
```

La protection contre la falsification (`IsTamperProtected`) se règle dans l’interface de sécurité ou à distance, pas en PowerShell. Avec un autre antivirus, `AMRunningMode` est différent et c’est normal.

### Applications indésirables et protection réseau

Bloque les logiciels publicitaires et les connexions vers des adresses connues comme dangereuses.

```powershell Contrôle
Get-MpPreference | Select-Object PUAProtection, EnableNetworkProtection
```

**Attendu :** `1` pour les deux

```powershell Correction
Set-MpPreference -PUAProtection Enabled -EnableNetworkProtection Enabled
```

Sur un serveur, la protection réseau demande aussi `-AllowNetworkProtectionOnWinServer`. Commencer par `AuditMode` si le serveur héberge une application métier. Voir [[09-defender/01-antivirus-configuration|Defender]].

## Comptes et traces

### Administrateurs locaux connus

Chaque membre de ce groupe peut tout faire sur la machine. Le nom du groupe dépend de la langue, son identifiant non.

```powershell Contrôle
Get-LocalGroupMember -SID S-1-5-32-544
```

**Attendu :** seulement les comptes et groupes prévus

```powershell Correction
Remove-LocalGroupMember -SID S-1-5-32-544 -Member "CORP\ancien.compte"
```

### Mot de passe d’administrateur géré par LAPS

Un mot de passe différent par machine : celui d’un serveur volé n’ouvre pas les autres.

```powershell Contrôle
Get-LapsADPassword -Identity SRV-FIC-01
```

**Attendu :** une date de mise à jour récente

```powershell Correction
Invoke-LapsPolicyProcessing
```

La mise en place (schéma, droits, GPO) est décrite dans la [[01-active-directory/09-securite-durcissement|sécurité d’Active Directory]]. La commande de contrôle demande le droit de lecture sur le mot de passe.

### Stratégie d’audit

Sans audit, il n’y a rien à lire après un incident.

```powershell Contrôle
auditpol /get /category:*
```

**Attendu :** succès et échecs audités pour les ouvertures de session et la gestion des comptes

```powershell Correction
auditpol /list /category /v
auditpol /set /category:"{GUID}" /success:enable /failure:enable
```

La première commande donne l’identifiant (GUID) de chaque catégorie. L’utiliser à la place du nom évite les erreurs : les noms changent avec la langue de Windows. Refaire la seconde pour l’ouverture de session et pour la gestion des comptes.

## Aller plus loin

- [[01-active-directory/09-securite-durcissement|Sécurité et durcissement d'Active Directory]] pour les contrôleurs de domaine.
- [[05-clustering/01-cluster-basculement|Cluster de basculement]] et [[13-serveur-fichiers-windows/01-partages-ntfs-smb|serveur de fichiers]] : vérifier leurs prérequis avant de restreindre SMB ou NTLM.
