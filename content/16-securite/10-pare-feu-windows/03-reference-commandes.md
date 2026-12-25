---
title: Référence complète des commandes
description: Référence du pare-feu Windows en ligne de commande — module PowerShell NetSecurity (New-NetFirewallRule et tous ses paramètres, profils, filtres, règles Hyper-V, IPsec, GPO, mots-clés dynamiques) et netsh advfirewall (export, import, reset, set, show, firewall, consec, mainmode, monitor).
tags: [pare-feu windows, powershell, netsecurity, netsh, advfirewall, référence, commandes, ipsec]
icon: terminal
verifie: 2026-12-25
version_testee: Windows Server 2025 (documentation Microsoft)
source: https://learn.microsoft.com/en-us/powershell/module/netsecurity/
---

Référence établie d'après la documentation Microsoft Learn ; les commandes n'ont pas été exécutées pour cette page. Explications : [[01-profils-regles|profils et règles]] · [[02-gpo-ipsec-journalisation|GPO, IPsec et journaux]]. Tout se lance dans une console **administrateur**.

## Règles de pare-feu

| Commande | Rôle |
| --- | --- |
| `Get-NetFirewallRule` · `Show-NetFirewallRule` | Lister · afficher avec tous les objets associés |
| `New-NetFirewallRule` · `Copy-NetFirewallRule` | Créer · copier vers un autre magasin |
| `Set-NetFirewallRule` · `Rename-NetFirewallRule` | Modifier · renommer |
| `Enable-NetFirewallRule` · `Disable-NetFirewallRule` | Activer · désactiver |
| `Remove-NetFirewallRule` | Supprimer ; **sans critère, toutes les règles sont visées** |

```powershell
New-NetFirewallRule -DisplayName "HTTPS entrant" -Direction Inbound -Protocol TCP -LocalPort 443 -Action Allow -Profile Domain
New-NetFirewallRule -DisplayName "RDP administration" -Direction Inbound -Protocol TCP -LocalPort 3389 -RemoteAddress 10.0.10.0/24 -Action Allow
New-NetFirewallRule -DisplayName "Bloquer SMB sortant" -Direction Outbound -Protocol TCP -RemotePort 445 -RemoteAddress Internet -Action Block
Get-NetFirewallRule -DisplayName "HTTPS entrant" | Get-NetFirewallPortFilter
Set-NetFirewallRule -DisplayName "RDP administration" -RemoteAddress 10.0.10.5, 10.0.10.6
Remove-NetFirewallRule -DisplayName "HTTPS entrant" -WhatIf
```

### Paramètres de `New-NetFirewallRule`

| Paramètre | Valeurs et rôle |
| --- | --- |
| `-DisplayName` · `-Name` · `-Description` · `-Group` | Nom affiché (obligatoire) · identifiant unique · description · groupe |
| `-Direction` · `-Action` · `-Enabled` | `Inbound` (défaut) ou `Outbound` · `Allow` ou `Block` · `True` ou `False`, **sans** `$` |
| `-Profile` | `Any` (défaut), `Domain`, `Private`, `Public` |
| `-Protocol` | `TCP`, `UDP`, `ICMPv4`, `ICMPv6`, numéro, `Any` (défaut) |
| `-LocalPort` · `-RemotePort` | Port, plage (`5000-5020`), liste ou mot-clé (`RPC`, `RPCEPMap`, `Teredo`, `IPHTTPSIn`…) |
| `-IcmpType` | Type, ou `type:code` (`3:4`) |
| `-LocalAddress` · `-RemoteAddress` | Adresse, sous-réseau, plage ou mot-clé (`LocalSubnet`, `DNS`, `DHCP`, `WINS`, `DefaultGateway`, `Internet`, `Intranet`) |
| `-RemoteDynamicKeywordAddresses` | Identifiants de mots-clés dynamiques |
| `-Program` · `-Service` · `-Package` | Chemin complet · nom court du service · application du Store |
| `-InterfaceAlias` · `-InterfaceType` | Interface · `Any`, `Wired`, `Wireless`, `RemoteAccess` |
| `-EdgeTraversalPolicy` | `Block`, `Allow`, `DeferToUser`, `DeferToApp` (entrant seulement) |
| `-Authentication` · `-Encryption` | `NotRequired`, `Required`, `NoEncap` · `NotRequired`, `Required`, `Dynamic` |
| `-RemoteUser` · `-RemoteMachine` · `-LocalUser` · `-Owner` | Comptes autorisés, au format SDDL |
| `-OverrideBlockRules` | L'emporter sur les règles de blocage ; exige l'authentification |
| `-LocalOnlyMapping` · `-LooseSourceMapping` · `-DynamicTarget` | Cas UDP et transports particuliers |
| `-Platform` | Version de Windows (`10.0+` : cette version et les suivantes) |
| `-PolicyStore` · `-GPOSession` | Magasin de stratégie · session GPO |
| `-CimSession` · `-AsJob` · `-ThrottleLimit` · `-WhatIf` · `-Confirm` | Exécution distante · tâche de fond · simulation |

Valeurs de `-PolicyStore` : `PersistentStore` (règles locales), `ActiveStore` (résultat appliqué), `RSOP` (règles venues des GPO), `SystemDefaults`, `StaticServiceStore`, `ConfigurableServiceStore`, un nom d'ordinateur, ou une GPO (`corp.exemple.fr\Pare-feu serveurs`).

### Filtres

Port, adresse, programme et service sont des objets liés à la règle. Chacun a sa commande `Get-` et `Set-` : `NetFirewallAddressFilter`, `NetFirewallApplicationFilter`, `NetFirewallInterfaceFilter`, `NetFirewallInterfaceTypeFilter`, `NetFirewallPortFilter`, `NetFirewallSecurityFilter`, `NetFirewallServiceFilter`.

```powershell
# Quelles règles concernent le port 3389 ?
Get-NetFirewallPortFilter | Where-Object LocalPort -eq 3389 | Get-NetFirewallRule
```

## Profils et réglages globaux

`Get-NetFirewallProfile` et `Set-NetFirewallProfile` ; `Get-NetFirewallSetting` et `Set-NetFirewallSetting` pour les réglages communs.

| Paramètre de `Set-NetFirewallProfile` | Rôle |
| --- | --- |
| `-Name Domain,Private,Public` ou `-All` | Profils visés |
| `-Enabled` | `True`, `False`, `NotConfigured` |
| `-DefaultInboundAction` · `-DefaultOutboundAction` | `Block`, `Allow`, `NotConfigured` |
| `-AllowInboundRules` | Appliquer les règles entrantes ; `False` bloque tout |
| `-AllowLocalFirewallRules` · `-AllowLocalIPsecRules` | Fusionner les règles locales avec celles de la GPO |
| `-NotifyOnListen` · `-AllowUnicastResponseToMulticast` · `-EnableStealthModeForIPsec` | Notification · réponses à la multidiffusion · mode furtif |
| `-LogFileName` · `-LogMaxSizeKilobytes` | Journal · taille de 1 à 32767 Ko |
| `-LogBlocked` · `-LogAllowed` · `-LogIgnored` | Connexions bloquées · autorisées · ignorées |
| `-DisabledInterfaceAliases` | Interfaces exclues du pare-feu |

```powershell
Set-NetFirewallProfile -Name Domain,Private,Public -Enabled True -DefaultInboundAction Block -DefaultOutboundAction Allow
Set-NetFirewallProfile -Name Domain -LogBlocked True -LogMaxSizeKilobytes 16384
Get-NetFirewallProfile -PolicyStore ActiveStore | Select-Object Name, Enabled, DefaultInboundAction
```

## GPO, mots-clés dynamiques et Hyper-V

| Commande | Rôle |
| --- | --- |
| `Open-NetGPO` · `Save-NetGPO` | Charger une GPO en mémoire · l'enregistrer après les modifications |
| `Get-`, `New-`, `Update-`, `Remove-NetFirewallDynamicKeywordAddress` | Listes d'adresses réutilisables dans plusieurs règles |
| `Get-`, `New-`, `Set-`, `Enable-`, `Disable-`, `Rename-`, `Remove-NetFirewallHyperVRule` | Règles du pare-feu Hyper-V (WSL, conteneurs) |
| `Get-NetFirewallHyperVVMCreator` · `Get-NetFirewallHyperVPort` | Créateurs de machines virtuelles · ports |
| `Get-`, `Set-NetFirewallHyperVProfile` · `Get-`, `Set-NetFirewallHyperVVMSetting` | Réglages par profil · par machine |

```powershell
$gpo = Open-NetGPO -PolicyStore "corp.exemple.fr\Pare-feu serveurs"
New-NetFirewallRule -DisplayName "WinRM administration" -GPOSession $gpo -Direction Inbound -Protocol TCP -LocalPort 5985 -RemoteAddress 10.0.10.0/24 -Action Allow
Save-NetGPO -GPOSession $gpo
```

## IPsec

| Objet | Commandes disponibles |
| --- | --- |
| Règles `NetIPsecRule` | `Get`, `New`, `Set`, `Copy`, `Rename`, `Enable`, `Disable`, `Remove`, `Show`, `Find`, `Sync`, `Update` |
| Mode principal `NetIPsecMainModeRule`, `NetIPsecMainModeCryptoSet` | `Get`, `New`, `Set`, `Copy`, `Rename`, `Remove` |
| Mode rapide `NetIPsecQuickModeCryptoSet` | `Get`, `New`, `Set`, `Copy`, `Rename`, `Remove` |
| Authentification `NetIPsecPhase1AuthSet`, `NetIPsecPhase2AuthSet` | `Get`, `New`, `Set`, `Copy`, `Rename`, `Remove` |
| Propositions `NetIPsecAuthProposal`, `NetIPsecMainModeCryptoProposal`, `NetIPsecQuickModeCryptoProposal` | `New` |
| Associations actives `NetIPsecMainModeSA`, `NetIPsecQuickModeSA` | `Get`, `Remove` |
| Protection contre le déni de service `NetIPsecDospSetting` | `Get`, `New`, `Set`, `Remove` |

```powershell
Get-NetIPsecMainModeSA                 # négociations établies
Get-NetIPsecQuickModeSA
Find-NetIPsecRule -RemoteAddress 10.0.20.15
```

## `netsh advfirewall`

`?` après n'importe quelle commande affiche sa syntaxe.

| Commande | Rôle |
| --- | --- |
| `export <fichier.wfw>` · `import <fichier.wfw>` | Sauvegarder · restaurer toute la stratégie |
| `reset [export <fichier.wfw>]` | Revenir aux réglages d'origine, avec sauvegarde facultative |
| `dump` | Script de la configuration |
| `show allprofiles\|currentprofile\|domainprofile\|privateprofile\|publicprofile [state\|firewallpolicy\|settings\|logging]` | État des profils |
| `show global` · `show store` | Réglages globaux · magasin actif |
| `set <profil> state on\|off\|notconfigured` | Activer ou non |
| `set <profil> firewallpolicy <entrant>,<sortant>` | `blockinbound`, `blockinboundalways`, `allowinbound` · `allowoutbound`, `blockoutbound` |
| `set <profil> settings` | `localfirewallrules`, `localconsecrules`, `inboundusernotification`, `remotemanagement`, `unicastresponsetomulticast` |
| `set <profil> logging` | `allowedconnections`, `droppedconnections`, `filename`, `maxfilesize` |
| `set global statefulftp\|statefulpptp enable\|disable` | Suivi FTP et PPTP |

| Contexte | Rôle |
| --- | --- |
| `firewall add\|delete\|set\|show rule` | Règles de pare-feu |
| `consec add\|delete\|set\|show rule` | Règles de sécurité de connexion (IPsec) |
| `mainmode add\|delete\|set\|show rule` | Mode principal IPsec |
| `monitor show firewall\|consec\|mainmode\|currentprofile\|mmsa\|qmsa` | État réellement appliqué et associations actives |
| `monitor delete mmsa\|qmsa` | Supprimer des associations |

```bat
netsh advfirewall export "C:\Sauvegardes\parefeu.wfw"
netsh advfirewall show allprofiles state
netsh advfirewall set allprofiles state on
netsh advfirewall set allprofiles firewallpolicy blockinbound,allowoutbound
netsh advfirewall firewall add rule name="HTTPS entrant" dir=in action=allow protocol=TCP localport=443
netsh advfirewall firewall add rule name="Bloquer une adresse" dir=out action=block protocol=TCP remoteip=203.0.113.50
netsh advfirewall firewall set rule name="HTTPS entrant" new remoteip=10.0.0.0/16
netsh advfirewall firewall show rule name="HTTPS entrant"
netsh advfirewall firewall delete rule name="HTTPS entrant"
netsh advfirewall consec add rule name="Domaine authentifié" endpoint1=any endpoint2=any action=requireinrequestout
```

> [!WARNING]
> `delete rule name=all` supprime toutes les règles, et `delete` ou `set` agissent sur **toutes** les règles qui portent le même nom. Exporter la stratégie avant.

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
