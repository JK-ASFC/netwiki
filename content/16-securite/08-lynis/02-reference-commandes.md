---
title: Référence complète des commandes
description: Référence exhaustive de Lynis 3.1 — audit system, audit system remote, audit dockerfile, show (tests, groups, categories, details, settings, profiles), generate (hostids, systemd-units), update, upload-only, configure, toutes les options, codes de retour et réglages du profil custom.prf.
tags: [lynis, référence, commandes, audit, durcissement, profil]
icon: terminal
verifie: 2026-12-25
version_testee: Lynis 3.1.7
source: https://github.com/CISOfy/lynis
---

Référence de **Lynis 3.1.7**, relevée avec l'aide intégrée et la page de manuel. Explications : [[01-installation-audit|Lynis]].

## Audits

```bash
sudo lynis audit system                            # audit complet du système local
sudo lynis audit system --quick                    # sans attente entre les sections
sudo lynis audit system --cronjob                  # tâche planifiée : sans couleurs ni questions
lynis audit system --pentest                       # sans privilèges, tests root ignorés
lynis audit dockerfile Dockerfile                  # contrôler un fichier de construction Docker
lynis audit system remote 10.0.10.21               # afficher les commandes d'audit à distance
```

`audit system remote` ne se connecte pas : il affiche les étapes à exécuter soi-même (créer l'archive, la copier, lancer l'audit par SSH, récupérer le rapport).

## Options

### Choix des tests

| Option | Rôle |
| --- | --- |
| `--tests "SSH-7408 AUTH-9286"` | Seulement ces tests (guillemets s'il y en a plusieurs) |
| `--tests-from-group "ssh firewalls"` | Seulement ces groupes (`lynis show groups`) |
| `--tests-from-category "security"` | Seulement cette catégorie : `performance`, `privacy`, `security` |
| `--profile FICHIER` | Autre profil d'audit |
| `--no-plugins` · `--plugin-dir RÉPERTOIRE` | Sans extensions · répertoire des extensions |
| `--pentest` | Analyse sans privilèges |
| `--forensics` · `--rootdir RÉPERTOIRE` | Analyse d'un système en marche ou monté · racine de ce système |
| `--devops` | Mode destiné aux chaînes d'intégration |
| `--usecwd` | Travailler depuis le répertoire courant |

### Affichage et exécution

| Option | Rôle |
| --- | --- |
| `-Q, --quick` · `--wait` | Ne pas attendre · attendre une touche après chaque section |
| `-q, --quiet` | Aucun affichage (active aussi `--quick`) |
| `--warnings-only` | N'afficher que les avertissements |
| `--cronjob` (`--cron`) | Exécution planifiée |
| `--no-colors` · `--reverse-colors` | Sans couleurs · couleurs pour fond clair |
| `--verbose` · `--debug` · `--developer` | Plus de détails · débogage · création de tests |

### Fichiers et rapport

| Option | Rôle |
| --- | --- |
| `--log-file FICHIER` | Journal (défaut `/var/log/lynis.log`) |
| `--no-log` | Ne pas écrire de journal |
| `--report-file FICHIER` | Rapport (défaut `/var/log/lynis-report.dat`) |
| `--auditor "Prénom Nom"` | Nom de l'auditeur dans le rapport |
| `--upload` | Envoyer les données au serveur Lynis Enterprise |

`-h, --help`, `--man` et `-V, --version` affichent l'aide, le manuel et la version.

```bash
sudo lynis audit system --quick --auditor "Équipe sécurité" \
  --log-file /var/log/lynis-web.log --report-file /var/log/lynis-web.dat
```

## `lynis show`

| Commande | Affiche |
| --- | --- |
| `show commands` · `show options` · `show help [commande]` | Commandes · options · aide d'une commande |
| `show tests` · `show tests SSH-7408` · `show tests skipped` | Tous les tests · un test · tests ignorés par le profil |
| `show groups` · `show categories` | Groupes et catégories de tests |
| `show details SSH-7408` | Résultat détaillé d'un test, lu dans le dernier journal |
| `show settings` · `show settings --brief --nocolors` | Réglages actifs |
| `show profiles` · `show plugindir` · `show includedir` · `show dbdir` · `show workdir` | Emplacements utilisés |
| `show logfile` · `show report` · `show pidfile` | Fichiers produits |
| `show os` · `show environment` · `show eol` · `show language` | Système · type de machine · fin de support · langue |
| `show hostids` | Identifiants de la machine |
| `show version` · `show release` · `show releasedate` · `show changelog 3.1.7` | Version et nouveautés |
| `show license` · `show man` | Licence · manuel |

Groupes disponibles : `accounting`, `authentication`, `banners`, `boot_services`, `containers`, `crypto`, `databases`, `dns`, `file_integrity`, `file_permissions`, `filesystems`, `firewalls`, `hardening`, `homedirs`, `insecure_services`, `kernel`, `kernel_hardening`, `ldap`, `logging`, `mac_frameworks`, `mail_messaging`, `malware`, `memory_processes`, `nameservices`, `networking`, `php`, `ports_packages`, `printers_spoolers`, `scheduling`, `shells`, `snmp`, `squid`, `ssh`, `storage`, `storage_nfs`, `system_integrity`, `time`, `tooling`, `usb`, `virtualization`, `webservers`.

## Autres commandes

```bash
lynis update info                    # version installée et version disponible
lynis update check                   # indiquer seulement si Lynis est à jour
lynis generate hostids               # proposer des identifiants de machine aléatoires
sudo lynis generate hostids --save   # les générer et les enregistrer
lynis generate systemd-units         # unités systemd pour un audit planifié
sudo lynis upload-only               # renvoyer le dernier rapport (Lynis Enterprise)
sudo touch /etc/lynis/custom.prf && sudo lynis configure settings quick=yes    # réglage écrit dans custom.prf, qui doit exister
```

## Codes de retour

| Code | Signification |
| --- | --- |
| 0 | Fin normale |
| 1 | Erreur fatale |
| 64 | Paramètre inconnu ou incomplet |
| 65 | Données incorrectes |
| 66 | Fichier ou répertoire impossible à ouvrir |
| 78 | Avertissements ou erreurs de configuration, seulement avec `error-on-warnings=yes` |

## Profil `custom.prf`

Ne pas modifier `default.prf` : écrire uniquement les différences dans `custom.prf`, dans le même répertoire (`lynis show profiles`).

| Réglage | Rôle |
| --- | --- |
| `skip-test=FILE-6310` | Ignorer un test (une ligne par test) |
| `skip-test=SSH-7408:permitrootlogin` | Ignorer un seul contrôle d'un test |
| `error-on-warnings=yes` | Code 78 s'il y a des avertissements : utile en intégration continue |
| `machine-role=server` | `personal`, `workstation` ou `server` |
| `test-scan-mode=full` | `light`, `normal` ou `full` |
| `quick=yes` · `pause-between-tests=0` | Sans attente · pause en secondes entre les tests |
| `colors=yes` · `verbose=no` · `language=fr` | Affichage et langue |
| `refresh-repositories=yes` | Actualiser les dépôts avant de chercher les paquets vulnérables |
| `skip-upgrade-test=yes` | Ne pas chercher de nouvelle version de Lynis |
| `ssl-certificate-paths=/etc/ssl:/srv/certs` | Emplacements des certificats à contrôler |
| `plugin=NOM` · `disable-plugin=NOM` · `skip-plugins=yes` | Extensions |
| `ntpd-role=client` · `connections-max-wait-state=5000` | Rôle NTP · seuil de connexions en attente |
| `config-data=sysctl;kernel.sysrq;0;1;Touche SysRq désactivée;sysctl -a;-;category:security;` | Valeur attendue d'une clé `sysctl` : clé, valeur, points, description, commande, solution |

```text
# /etc/lynis/custom.prf
machine-role=server
error-on-warnings=yes
skip-test=SSH-7408:permitrootlogin
```

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
