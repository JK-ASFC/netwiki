---
title: Référence complète des commandes
description: Référence exhaustive de la ligne de commande Velociraptor 0.77 — options globales, config (generate, client, api_client, repack, rotate_keys), artifacts (list, show, collect, verify), query VQL, gui, frontend, client, paquets debian et rpm, utilisateurs et ACL, collector hors ligne, unzip, decrypt, deaddisk, fuse, tools.
tags: [velociraptor, vql, référence, commandes, dfir, artefacts]
icon: terminal
verifie: 2026-12-25
version_testee: Velociraptor 0.77.2
source: https://docs.velociraptor.app/
---

Référence du binaire **`velociraptor`**, relevée sur la version **0.77.2** (`velociraptor --help-long`). Le même binaire sert de serveur, de client et d'outil autonome. Explications : [[01-presentation-installation|Velociraptor]].

```bash
velociraptor [options] commande [arguments]
```

Toute option booléenne `--option` a une forme négative `--no-option`.

## Options globales

| Option | Rôle |
| --- | --- |
| `-c, --config <f>` | Configuration du serveur ou du client |
| `-a, --api_config <f>` | Configuration d'API : agir sur un serveur distant |
| `--org <id>` · `--runas <utilisateur>` | Organisation · appliquer les droits de cet utilisateur |
| `-D, --definitions <rép>` | Charger des artefacts supplémentaires |
| `-r, --run <artefact>` | Exécuter un artefact comme un outil en ligne de commande |
| `--remap <f>` | Configuration de remappage, pour l'analyse d'un disque hors ligne |
| `--embedded_config <f>` | Extraire la configuration intégrée à ce fichier |
| `-v, --verbose` · `--nobanner` · `--nocolor` | Verbeux · sans bannière · sans couleurs |
| `--logfile <f>` · `--tempdir <rép>` · `--timezone <zone>` | Journal · fichiers temporaires · fuseau (UTC par défaut) |
| `--debug` · `--debug_port 6060` | Serveur de débogage |
| `--profile <f>` · `--trace <f>` · `--trace_vql` | Profil · trace · trace VQL |
| `--max_wait 10` · `--prompt` | Mise en file maximale des résultats · attendre avant de quitter |

## Configuration : `config`

| Commande | Rôle |
| --- | --- |
| `config generate` | Produire une configuration avec de nouvelles clés (`-i` : assistant) |
| `config show` | Afficher la configuration active (`--json`) |
| `config client` | Extraire la configuration des clients |
| `config api_client --name <nom> <fichier>` | Identité d'API (`--role`, `--password`, `--pkcs12 <f>`) |
| `config repack <config> <sortie>` | Intégrer une configuration dans un binaire (`--exe`, `--msi`, `--binaries`) |
| `config reissue_certs` | Renouveler les certificats en gardant les clés (`--validity <jours>`, 365 par défaut) |
| `config rotate_keys` | Changer aussi les clés privées du serveur (`--validity`) |
| `config frontend` | Configuration à plusieurs frontaux (expérimental) |

`generate` et `show` acceptent `--merge '<json>'`, `--merge_file`, `--patch '<json>'` et `--patch_file` pour modifier la configuration sans l'éditer.

```bash
velociraptor config generate -i
velociraptor config generate --merge '{"Client":{"server_urls":["https://velo.corp.exemple.fr:8000/"]}}' > server.config.yaml
velociraptor -c server.config.yaml config client > client.config.yaml
velociraptor -c server.config.yaml config api_client --name automate --role investigator api.config.yaml
velociraptor config repack --exe velociraptor-windows-amd64.exe client.config.yaml velociraptor-corp.exe
```

## Serveur et clients

| Commande | Rôle |
| --- | --- |
| `frontend` | Lancer le serveur et son interface (`--minion` pour un frontal secondaire) |
| `client` | Lancer l'agent (`--quiet`, `--require_admin`) |
| `gui` | Instance d'essai complète (`--datastore <rép>`, `--nobrowser`, `--noclient`) |
| `debian server` · `debian client` | Paquets `.deb` (`--output <rép>`, `--binary <binaire>`) |
| `rpm server` · `rpm client` | Paquets `.rpm`, mêmes options |
| `pool_client` | Simuler de nombreux clients (`--number`, `--concurrency`, `--start_rate`, `--writeback_dir`) |

```bash
velociraptor gui --datastore /srv/velo-essai --nobrowser
velociraptor -c server.config.yaml debian server --binary velociraptor-linux-amd64 --output /tmp
velociraptor -c client.config.yaml rpm client --binary velociraptor-linux-amd64 --output /tmp
```

## Utilisateurs et droits

```bash
velociraptor -c server.config.yaml user add alice --role reader,analyst     # demande le mot de passe
velociraptor -c server.config.yaml user show alice
velociraptor -c server.config.yaml acl show alice --effective
velociraptor -c server.config.yaml acl grant alice --role investigator
velociraptor -c server.config.yaml acl grant automate '{"any_query":true}' --merge
```

`user add` sur un compte existant change son mot de passe. `acl grant` remplace la politique ; `--merge` la complète.

## Artefacts : `artifacts`

| Commande | Rôle |
| --- | --- |
| `artifacts list [regex]` | Lister (`-d`, `-dd` : détails) |
| `artifacts show <nom>` | Afficher la définition |
| `artifacts collect <nom>…` | Collecter sur la machine locale, ou sur un client par l'API |
| `artifacts fetch --flow_id <id> --output <zip>` | Télécharger une collecte par l'API (`--client_id`, `--org_id`) |
| `artifacts verify <fichiers>…` | Contrôler des définitions (`--issues_only`, `--builtin`, `--max_length`) |
| `artifacts reformat <fichiers>…` | Mettre en forme (`--dry` : signaler seulement) |

| Option de `collect` | Rôle |
| --- | --- |
| `--output <zip>` · `--password <mdp>` · `--output_level 5` | Archive de sortie · chiffrement · niveau de compression |
| `--args Nom=Valeur` | Paramètre de l'artefact (répétable) |
| `--format json\|csv\|csv_only` | Format |
| `--timeout <s>` · `--progress_timeout <s>` · `--cpu_limit <0-100>` · `--hard_memory_limit <octets>` | Limites |
| `--require_admin` | Refuser de s'exécuter sans droits d'administration |
| `--client_id <id>` · `--org_id <id>` | Cible par l'API (défaut `server`, `root`) |
| `--cli_help_mode` | Afficher les paramètres de l'artefact comme une aide |

```bash
velociraptor artifacts list -d Windows.Persistence
sudo velociraptor artifacts collect Linux.Sys.Pslist Linux.Network.Netstat --output srv-web-01.zip --cpu_limit 30
velociraptor -a api.config.yaml artifacts collect Windows.System.Pslist --client_id C.1234567890abcdef
```

## Requêtes VQL : `query`

```bash
velociraptor query "SELECT Name, Pid, Exe FROM pslist() LIMIT 5" --format csv
velociraptor query -f requete.vql --env Motif=nginx --output resultat.jsonl --format jsonl
velociraptor -a api.config.yaml query "SELECT client_id, os_info.hostname FROM clients()"
velociraptor vql list                                    # fonctions et extensions VQL disponibles
```

| Option | Rôle |
| --- | --- |
| `-f, --from_files` | Les arguments sont des fichiers VQL |
| `--format text\|json\|csv\|jsonl` · `--output <f>` · `--dump_dir <rép>` | Format · fichier · répertoire des fichiers extraits |
| `--env Nom=Valeur` | Variable de la requête |
| `--timeout` · `--cpu_limit` | Limites |
| `--scope_file <f>` · `--do_not_update_scope_file` | Conserver le contexte d'un appel à l'autre · sans le modifier |

## Collecteurs et preuves

| Commande | Rôle |
| --- | --- |
| `collector [spécification]` | Construire un collecteur hors ligne (`--datastore`, `--format`, `--force`) |
| `unzip <archive> [membres]` | Lire une collecte : `-l` lister, `-p` afficher, `--dump_dir`, `--where`, `--password`, `--report_password` |
| `decrypt <collecte> [sortie]` | Déchiffrer une collecte (`-p` : montrer le mot de passe) |
| `csv <fichiers>…` | Convertir un CSV (`--where`, `--format jsonl`) |
| `deaddisk <sortie>` | Configuration d'analyse d'un disque (`--add_windows_disk <image>`, `--add_windows_directory <rép>`, `--hostname`) |
| `fuse container <rép> <zip>…` | Monter des collectes (`--merge_accessors`, `--map_device_names_to_letters`, `--strip_colons_on_drive_letters`, `--unix_path_escaping`, `--emulate_timestamps`) |

```bash
velociraptor unzip -l srv-web-01.zip
velociraptor unzip -p srv-web-01.zip results/Linux.Sys.Pslist.json
velociraptor deaddisk --add_windows_disk /srv/preuves/poste-12.dd remap.yaml
velociraptor --remap remap.yaml artifacts collect Windows.System.TaskScheduler --output poste-12.zip
```

## Entretien du serveur

| Commande | Rôle |
| --- | --- |
| `tools show [nom]` · `tools rm <nom>` | Outils tiers enregistrés |
| `tools upload --name <nom> [fichier]` | Enregistrer un outil (`--tool_version`, `--filename`, `--github_project`, `--github_asset`, `--serve_remote`, `--download`) |
| `fs ls\|cp\|cat\|zcat\|rm` | Parcourir le magasin de fichiers du serveur |
| `hunts reconstruct` | Reconstruire les chasses depuis les journaux |
| `golden <rép>` · `vql export` | Tests de référence · description YAML des extensions VQL (développement) |
| `version` · `help [commande]` | Version · aide |

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
