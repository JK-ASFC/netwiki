---
title: Référence complète des commandes
description: Référence de la ligne de commande Microsoft Defender Antivirus — MpCmdRun.exe (Scan, SignatureUpdate, Restore, RemoveDefinitions, GetFiles, Trace, CheckExclusion, ValidateMapsConnection), module PowerShell Defender (Get-MpComputerStatus, Start-MpScan, Update-MpSignature, menaces) et tous les réglages utiles de Set-MpPreference.
tags: [defender, mpcmdrun, powershell, set-mppreference, référence, commandes, antivirus]
icon: terminal
verifie: 2026-12-25
version_testee: Windows 11 et Windows Server 2025 (documentation Microsoft)
source: https://learn.microsoft.com/en-us/defender-endpoint/command-line-arguments-microsoft-defender-antivirus
---

Référence établie d'après la documentation Microsoft Learn ; les commandes n'ont pas été exécutées pour cette page. Explications : [[01-antivirus-configuration|antivirus]] · [[02-endpoint-exploitation|exploitation]]. Tout se lance dans une console **administrateur**.

## `MpCmdRun.exe`

L'outil n'est pas dans le `PATH`. La version à jour se trouve dans `C:\ProgramData\Microsoft\Windows Defender\Platform\<version>`, sinon dans `C:\Program Files\Windows Defender`.

```powershell
$racine = "$env:ProgramData\Microsoft\Windows Defender\Platform"
$mp = Get-ChildItem $racine -Directory | Sort-Object Name -Descending | Select-Object -First 1
Set-Location $mp.FullName
.\MpCmdRun.exe -Scan -ScanType 1
```

### Analyse : `-Scan`

| Option | Rôle |
| --- | --- |
| `-ScanType 0\|1\|2\|3` | Selon la configuration · rapide · complète · personnalisée |
| `-File <chemin>` | Fichier ou dossier (analyse personnalisée) |
| `-DisableRemediation` | Analyse personnalisée sans action ni journal ; ignore les exclusions de fichiers |
| `-BootSectorScan` | Secteur de démarrage (analyse personnalisée) |
| `-Timeout <jours>` | Durée maximale : 7 pour une analyse complète, 1 sinon ; 30 au plus |
| `-CpuThrottling` | Part maximale du processeur (50 par défaut) |
| `-Cancel` | Interrompre l'analyse rapide ou complète en cours |
| `-ReturnHR` | Renvoyer le code HRESULT au lieu de 0 ou 2 |

Code de retour : **0** si rien n'a été trouvé ou si tout a été corrigé ; **2** si une menace reste à traiter ou en cas d'erreur.

```powershell
.\MpCmdRun.exe -Scan -ScanType 3 -File "D:\Partage" -DisableRemediation
```

### Signatures et plateforme

| Commande | Rôle |
| --- | --- |
| `-SignatureUpdate` | Mettre à jour ; `-UNC <partage>` depuis un partage, `-MMPC` directement chez Microsoft |
| `-RemoveDefinitions -All` | Revenir à la sauvegarde ou au jeu de signatures d'origine |
| `-RemoveDefinitions -DynamicSignatures` · `-Engine` | Retirer les signatures dynamiques · revenir au moteur précédent |
| `-ListAllDynamicSignatures` · `-AddDynamicSignature -Path <f>` · `-RemoveDynamicSignature -SignatureSetID <id>` | Gérer les signatures dynamiques |
| `-RevertPlatform` · `-ResetPlatform` | Version précédente de la plateforme · version livrée avec Windows |
| `-RevertEdr -ToVersion Inbox\|Previous` | Revenir à une version antérieure de l'EDR (plateforme 4.18.26030.3011 ou plus récente) |

### Quarantaine : `-Restore`

| Option | Rôle |
| --- | --- |
| `-ListAll` | Lister les éléments |
| `-Name <menace> [-All]` | Restaurer le dernier élément de cette menace, ou tous |
| `-FilePath <chemin>` | Restaurer selon le chemin d'origine |
| `-Path <dossier>` | Restaurer ailleurs ; l'élément reste alors en quarantaine |
| `-Output <fichier>` | Écrire la liste des éléments dans un fichier |

### Contrôle et diagnostic

| Commande | Rôle |
| --- | --- |
| `-ValidateMapsConnection` | Tester la connexion au service cloud |
| `-CheckExclusion -Path <chemin>` | Ce chemin est-il exclu ? |
| `-TrustCheck -File <fichier>` | Niveau de confiance d'un fichier |
| `-GetFiles [-SupportLogLocation <partage>] [-DlpTrace]` | Rassembler les journaux dans `C:\ProgramData\Microsoft\Windows Defender\Support\MpSupportFiles.cab` |
| `-GetFilesDiagTrack` | Même collecte, dans `%TEMP%\DiagOutputDir` |
| `-Trace [-Grouping <masque>] [-Level <masque>]` | Trace du service |
| `-CaptureNetworkTrace -Path <dossier>` | Capturer le trafic de la protection réseau ; `-Path` sans valeur arrête |
| `-ListCustomASR` | Règles ASR personnalisées |
| `-DeviceControl -TestPolicyXml <f> -Rules` ou `-Groups` | Valider une stratégie de contrôle des périphériques |
| `-DisplayECSConnection` · `-OSCA` · `-HeapSnapshotConfig` | URL du service ECS · accélération de copie · instantanés mémoire |
| `-RegisterWmiSchema` · `-WdEnable` | Réenregistrer le schéma WMI · réactiver l'antivirus |

| Erreur de `-ValidateMapsConnection` | Cause probable |
| --- | --- |
| `800106BA` | Service Defender désactivé |
| `80070005`, code 450 | Console non administrateur |
| `80070006` ou `80072EE7`, code 451 ; `0x80508015` | Pare-feu ou inspection TLS |
| `80004005`, code 450 | Réseau, par exemple résolution de noms |
| `0x80070667` | Version de Windows non prise en charge |

## Module PowerShell `Defender`

| Commande | Rôle |
| --- | --- |
| `Get-MpComputerStatus` | État de la protection, versions, dates des analyses |
| `Get-MpPreference` · `Set-MpPreference` · `Add-MpPreference` · `Remove-MpPreference` | Lire · remplacer · ajouter · retirer des réglages |
| `Start-MpScan` | Analyse : `-ScanType QuickScan\|FullScan\|CustomScan`, `-ScanPath` |
| `Start-MpWDOScan` | Analyse hors ligne : **redémarre la machine** |
| `Update-MpSignature` | Signatures : `-UpdateSource InternalDefinitionUpdateServer\|MicrosoftUpdateServer\|MMPC\|FileShares` |
| `Get-MpThreat` · `Get-MpThreatDetection` | Menaces détectées · détail des détections |
| `Remove-MpThreat` · `Get-MpThreatCatalog` | Supprimer les menaces actives · catalogue des menaces connues |

Toutes acceptent `-CimSession` (machine distante), `-ThrottleLimit` et `-AsJob`.

```powershell
Get-MpComputerStatus | Select-Object AMServiceEnabled, RealTimeProtectionEnabled, AntivirusSignatureLastUpdated
Start-MpScan -ScanType CustomScan -ScanPath "D:\Partage"
Update-MpSignature -UpdateSource MicrosoftUpdateServer
Get-MpComputerStatus -CimSession SRV-FIC-01, SRV-FIC-02
Get-MpThreatDetection | Sort-Object InitialDetectionTime -Descending | Select-Object -First 10
```

> [!WARNING]
> `Set-MpPreference` **remplace** une liste entière d'exclusions ; `Add-MpPreference` ajoute et `Remove-MpPreference` retire un seul élément. Au démarrage, les réglages d'Intune ou de Configuration Manager remplacent ceux, contraires, de PowerShell ou d'une stratégie de groupe.

## Réglages de `Set-MpPreference`

Les paramètres `Disable…` fonctionnent à l'envers : `$false` signifie que la protection est **active**.

### Protections

| Paramètre | Valeurs et rôle |
| --- | --- |
| `-DisableRealtimeMonitoring` · `-DisableBehaviorMonitoring` · `-DisableIOAVProtection` · `-DisableScriptScanning` | Temps réel · comportement · téléchargements et pièces jointes · scripts |
| `-RealTimeScanDirection` | `0` entrées et sorties, `1` entrées, `2` sorties |
| `-PUAProtection` | `Disabled`, `Enabled`, `AuditMode` : applications indésirables |
| `-EnableNetworkProtection` | `Disabled`, `Enabled`, `AuditMode` |
| `-AllowNetworkProtectionOnWinServer` · `-AllowDatagramProcessingOnWinServer` | Protection réseau sur Windows Server · inspection UDP |
| `-EnableControlledFolderAccess` | Dossiers contrôlés (rançongiciels), avec `-ControlledFolderAccessProtectedFolders` et `-ControlledFolderAccessAllowedApplications` |
| `-AttackSurfaceReductionRules_Ids` · `-AttackSurfaceReductionRules_Actions` | Règles ASR et leur état, dans le même ordre |
| `-AttackSurfaceReductionOnlyExclusions` | Exclusions propres aux règles ASR |
| `-EnableFileHashComputation` · `-EnableDnsSinkhole` | Empreintes des fichiers analysés · neutraliser l'exfiltration DNS |

### Cloud

| Paramètre | Valeurs et rôle |
| --- | --- |
| `-MAPSReporting` | `0` désactivé, `1` de base, `2` avancé |
| `-SubmitSamplesConsent` | `0` toujours demander, `1` échantillons sûrs, `2` jamais, `3` tous |
| `-CloudBlockLevel` · `-CloudExtendedTimeout` | Sévérité du blocage · secondes d'attente supplémentaires (50 au plus) |
| `-DisableBlockAtFirstSeen` | Blocage à la première apparition |

### Exclusions et actions

| Paramètre | Valeurs et rôle |
| --- | --- |
| `-ExclusionPath` · `-ExclusionExtension` · `-ExclusionProcess` · `-ExclusionIpAddress` | Exclusions par chemin, extension, processus, adresse |
| `-DisableAutoExclusions` | Exclusions automatiques des rôles Windows Server |
| `-SevereThreatDefaultAction` · `-HighThreatDefaultAction` · `-ModerateThreatDefaultAction` · `-LowThreatDefaultAction` · `-UnknownThreatDefaultAction` | `Clean`, `Quarantine`, `Remove`, `Allow`, `UserDefined`, `NoAction`, `Block` |
| `-ThreatIDDefaultAction_Ids` · `-ThreatIDDefaultAction_Actions` | Action pour des menaces précises |
| `-QuarantinePurgeItemsAfterDelay` | Jours de conservation en quarantaine (0 : sans limite) |

### Analyses

| Paramètre | Valeurs et rôle |
| --- | --- |
| `-ScanParameters` | `QuickScan` ou `FullScan` pour l'analyse planifiée |
| `-ScanScheduleDay` · `-ScanScheduleTime` · `-ScanScheduleQuickScanTime` | Jour · heure · heure de l'analyse rapide quotidienne |
| `-ScanAvgCPULoadFactor` · `-ThrottleForScheduledScanOnly` · `-EnableLowCpuPriority` | Processeur : 5 à 100 % (0 : sans limite, 50 par défaut) · portée de la limite · priorité basse |
| `-ScanOnlyIfIdleEnabled` · `-RandomizeScheduleTaskTimes` · `-SchedulerRandomizationTime` | Machine inactive seulement · étalement · fenêtre de 1 à 23 heures |
| `-CheckForSignaturesBeforeRunningScan` | Mettre à jour avant l'analyse planifiée |
| `-DisableCatchupQuickScan` · `-DisableCatchupFullScan` | Rattrapage des analyses manquées |
| `-DisableArchiveScanning` · `-DisableEmailScanning` · `-DisableRemovableDriveScanning` · `-DisableScanningNetworkFiles` · `-DisableScanningMappedNetworkDrivesForFullScan` | Archives · courriels · supports amovibles · fichiers réseau · lecteurs réseau |
| `-RemediationScheduleDay` · `-RemediationScheduleTime` · `-ScanPurgeItemsAfterDelay` | Analyse de correction · conservation de l'historique (15 jours) |

### Mises à jour

| Paramètre | Valeurs et rôle |
| --- | --- |
| `-SignatureFallbackOrder` | Ordre des sources, séparées par une barre verticale : `InternalDefinitionUpdateServer`, `MicrosoftUpdateServer`, `MMPC`, `FileShares` |
| `-SignatureDefinitionUpdateFileSharesSources` · `-SharedSignaturesPath` | Partages de signatures · signatures préchargées (VDI) |
| `-SignatureUpdateInterval` · `-SignatureScheduleDay` · `-SignatureScheduleTime` | Toutes les 1 à 24 heures · jour · heure |
| `-SignatureUpdateCatchupInterval` | Jours avant rattrapage |
| `-EngineUpdatesChannel` · `-PlatformUpdatesChannel` | `NotConfigured`, `Beta`, `Preview`, `Staged`, `Broad` |
| `-MeteredConnectionUpdates` · `-DisableGradualRelease` | Connexions limitées · recevoir les mises à jour en fin de déploiement progressif |
| `-ProxyServer` · `-ProxyPacUrl` · `-ProxyBypass` · `-ForceUseProxyOnly` | Mandataire |

```powershell
Set-MpPreference -MAPSReporting Advanced -SubmitSamplesConsent SendSafeSamples -PUAProtection Enabled
Set-MpPreference -SignatureFallbackOrder "InternalDefinitionUpdateServer | MicrosoftUpdateServer | MMPC"
Add-MpPreference -ExclusionPath "D:\SQLData"
Remove-MpPreference -ExclusionPath "D:\SQLData"
Set-MpPreference -EnableNetworkProtection AuditMode
```

La protection contre les falsifications (*tamper protection*) verrouille les protections principales : une modification peut sembler réussir sans être appliquée.

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
