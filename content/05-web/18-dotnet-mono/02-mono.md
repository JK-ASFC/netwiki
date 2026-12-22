---
title: Mono
description: Mono — implémentation libre historique du .NET Framework (Linux, macOS, Windows) : état du projet (transféré à WineHQ en 2024, plus d'évolution), cas encore rencontrés (anciennes applications .NET Framework sous Linux, outils, Unity historique), installation (paquets mono-complete, dépôt mono-project), commandes mono, mcs, csc, xbuild/msbuild, mozroots et cert-sync, et migration vers .NET moderne.
tags: [mono, .net framework, migration, linux, historique]
icon: info
---

**Mono** a permis d'exécuter des applications **.NET Framework** hors de Windows. Microsoft a confié le projet à **WineHQ** en 2024 ; il ne reçoit plus d'évolutions significatives. Les nouvelles applications doivent cibler [[01-dotnet|.NET]] (8, 10…), qui est multiplate-forme.

On le rencontre encore pour des outils anciens (par exemple certains utilitaires d'administration ou de jeux), des applications WinForms simples ou des scripts de construction hérités.

## Installation

```bash
sudo apt install mono-complete            # Debian/Ubuntu (paquets de la distribution)
sudo dnf install mono-complete            # Fedora ; RHEL via EPEL selon la version
brew install mono                         # macOS
mono --version
```

## Utilisation

```bash
mono OutilAncien.exe --aide              # exécuter un assemblage .NET Framework
mcs -out:bonjour.exe Bonjour.cs           # compiler (compilateur C# de Mono)
csc Bonjour.cs                            # compilateur Roslyn fourni avec Mono récent
msbuild Projet.sln /p:Configuration=Release
sudo cert-sync /etc/ssl/certs/ca-certificates.crt   # importer les CA du système dans le magasin Mono
```

## Migrer

1. Inventorier les dépendances Windows (registre, WCF serveur, WebForms, COM) avec l'**assistant de mise à niveau .NET** (`dotnet tool install -g upgrade-assistant`).
2. Convertir le projet au format SDK, cibler `net8.0` ou plus récent, remplacer les API absentes.
3. Publier en mode autonome pour Linux.

## Applications web ASP.NET

Les anciennes applications ASP.NET peuvent tourner derrière un serveur web, avec les paquets Debian et Ubuntu suivants :

| Paquet | Usage |
| --- | --- |
| `mono-xsp4` | Petit serveur web de test |
| `mono-fastcgi-server4` | Liaison FastCGI avec NGINX, lighttpd ou Apache |
| `libapache2-mod-mono` | Module Apache |

À réserver à une application interne en fin de vie, jamais à un nouveau service exposé.

## Diagnostiquer

```bash
MONO_LOG_LEVEL=debug MONO_LOG_MASK=dll mono OutilAncien.exe     # bibliothèque native introuvable
MONO_LOG_LEVEL=info MONO_LOG_MASK=asm mono OutilAncien.exe      # quels assemblages sont chargés, et d'où
mono --debug OutilAncien.exe                                    # numéros de ligne dans les traces d'erreur
mono --trace=N:System.Net OutilAncien.exe                       # appels d'un espace de noms
monodis --assemblyref OutilAncien.exe                           # dépendances déclarées
monodis --assembly OutilAncien.exe                              # nom et version
```

| Erreur | Cause probable |
| --- | --- |
| `System.DllNotFoundException` | Bibliothèque Windows appelée directement, ou bibliothèque Linux à installer |
| `System.IO.FileNotFoundException` sur un assemblage | Fichier `.dll` manquant à côté du programme |
| Échec de certificat TLS | Magasin de Mono vide : relancer `cert-sync` |
| Échec de connexion TLS 1.2 | `MONO_TLS_PROVIDER=legacy` défini : cette pile s'arrête à TLS 1.0 |
| `Could not load file or assembly System.Windows.Forms` | Installation partielle : prendre `mono-complete` |

## Certificats

```bash
sudo certmgr -list -c -m Trust                                  # autorités reconnues par la machine
sudo certmgr -add -c -m Trust ac-corp.cer                       # ajouter l'autorité interne
```

Mono n'utilise pas directement le magasin du système : après l'ajout d'une autorité à Linux, relancer `cert-sync`.

## Livrer un exécutable unique

```bash
mkbundle --simple --deps -o outil-ancien OutilAncien.exe        # programme, bibliothèques et moteur Mono réunis
```

Le résultat s'exécute sans installer Mono, mais seulement sur la même architecture. Cette copie ne recevra plus de correctifs : notez-la dans l'inventaire.

Commandes : [[90-aide-memoire|aide-mémoire]].
