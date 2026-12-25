---
title: Référence complète des commandes
description: Référence exhaustive de yara et yarac 4.5, de YARA-X (yr scan, check, compile, dump, fmt, fix, deps), de chkrootkit 0.58 et de rkhunter 1.4 — toutes les options, tests disponibles, listes blanches de rkhunter.conf et exemples.
tags: [yara, yara-x, yarac, chkrootkit, rkhunter, référence, commandes]
icon: terminal
verifie: 2026-12-25
version_testee: YARA 4.5.0, YARA-X 1.25.0, chkrootkit 0.58b, rkhunter 1.4.6
source: https://virustotal.github.io/yara-x/docs/cli/commands/
---

Référence relevée avec l'aide intégrée de chaque outil. Explications : [[01-yara|YARA]] · [[02-chkrootkit-rkhunter|chkrootkit et rkhunter]].

## `yara` — analyse

```bash
yara [options] [espace:]regles.yar [autres règles] cible     # fichier, répertoire ou PID
yara -r -s regles.yar /srv/partage
yara -C regles.yac /srv/partage                               # règles compilées
sudo yara regles.yar 1234                                     # mémoire d'un processus
yara -d seuil=10 -t Telechargeur regles.yar /tmp
```

### Sélection et variables

| Option | Rôle |
| --- | --- |
| `-r, --recursive` · `-N, --no-follow-symlinks` | Sous-répertoires · sans suivre les liens |
| `--scan-list` | La cible est une liste de fichiers, un par ligne |
| `-z, --skip-larger=<octets>` | Ignorer les gros fichiers |
| `-i, --identifier=<règle>` · `-t, --tag=<étiquette>` | N'afficher que cette règle · cette étiquette |
| `-n, --negate` | Règles **non** satisfaites |
| `-C, --compiled-rules` | Charger des règles compilées |
| `-d, --define=VAR=VALEUR` | Variable externe |
| `-x, --module-data=MODULE=FICHIER` | Données pour un module |

### Affichage

| Option | Rôle |
| --- | --- |
| `-s, --print-strings` · `-L, --print-string-length` · `-X, --print-xor-key` | Chaînes trouvées · longueur · clé XOR |
| `-m, --print-meta` · `-g, --print-tags` · `-e, --print-namespace` | Métadonnées · étiquettes · espace de noms |
| `-c, --count` | Nombre de correspondances |
| `-D, --print-module-data` · `-M, --module-names` | Données extraites par les modules · liste des modules |
| `-S, --print-stats` | Statistiques des règles |
| `-w, --no-warnings` · `--fail-on-warnings` · `-E, --strict-escape` | Avertissements : masquer · rendre bloquants · séquences inconnues |
| `-q, --disable-console-logs` | Sans messages du module `console` |

### Performance et limites

| Option | Rôle |
| --- | --- |
| `-p, --threads=<n>` · `-f, --fast-scan` | Fils pour un répertoire · mode rapide |
| `-a, --timeout=<s>` · `-l, --max-rules=<n>` | Durée maximale · arrêt après n règles satisfaites |
| `-k, --stack-size` (16384) · `--max-strings-per-rule` (10000) | Pile · chaînes par règle |
| `--max-process-memory-chunk` | Taille des blocs lus en mémoire de processus |
| `--atom-quality-table=<f>` | Table de qualité des atomes |

`yarac` compile : `yarac [options] [espace:]regles.yar sortie.yac`. Il accepte `-d`, `-w`, `-E`, `--fail-on-warnings`, `--max-strings-per-rule` et `--atom-quality-table`. Un fichier compilé doit être relu par la même version de YARA.

## `yr` — YARA-X

Réécriture en Rust. Les règles compilées de YARA et de YARA-X ne sont pas interchangeables.

| Commande | Rôle |
| --- | --- |
| `yr scan <règles>… <cible>` | Analyser un fichier ou un répertoire |
| `yr check <chemin>` | Vérifier des règles (`-f, --filter <motif>`, `-r`, `-p`) |
| `yr compile <règles>…` | Compiler (`-o, --output`, défaut `output.yarc`) |
| `yr dump <fichier>` | Données vues par les modules (`-m, --module`, `-o json\|yaml`, `--no-colors`) |
| `yr fmt <chemin>` | Mettre en forme (`-c, --check` : signaler seulement, `-r`, `-t, --tab-size`) |
| `yr fix encoding` · `yr fix warnings` | Convertir en UTF-8 · corriger les avertissements |
| `yr deps <règles>` | Dépendances entre règles (`-r, --rule <nom>`) |
| `yr completion bash` | Complétion (`bash`, `elvish`, `fish`, `powershell`, `zsh`) |

```bash
yr check regles/
yr scan --recursive --print-strings=50 regles.yar /srv/partage
yr scan -r --exclude /srv/partage/archives -o ndjson regles.yar /srv/partage > resultats.ndjson
yr compile regles/ -o regles.yarc && yr scan -C regles.yarc /tmp/suspect.bin
yr dump -m pe -o json suspect.exe
```

| Option de `scan` | Rôle |
| --- | --- |
| `-r, --recursive[=<n>]` · `--exclude <chemin>` · `--scan-list` · `-z, --skip-larger` | Profondeur · exclusion · liste de fichiers · taille maximale |
| `-s, --print-strings[=<n>]` · `-m` · `-g` · `-e` · `-c, --count` | Motifs trouvés (120 caractères) · métadonnées · étiquettes · espace de noms · nombre |
| `-o, --output-format text\|ndjson\|json` | Format |
| `-t, --tag` · `-n, --negate` | Étiquette · règles non satisfaites |
| `-C, --compiled-rules` · `-d, --define` · `-x, --module-data` | Comme `yara` |
| `-p, --threads` · `-a, --timeout` · `--cpu-limit <1-99>` · `-f, --fast-scan` | Ressources |
| `--max-matches-per-pattern <n>` · `--no-mmap` | Limite par motif · sans projection en mémoire |
| `-w, --disable-warnings[=<ids>]` · `--ignore-invalid-rules` · `-I, --ignore-module` | Tolérance aux règles imparfaites |
| `--include-dir` · `--path-as-namespace` · `--relaxed-re-syntax` | Inclusions · espace de noms par fichier · expressions régulières permissives |
| `--profiling` | Règles les plus lentes |

`-C, --config <f>`, placée avant la commande, choisit le fichier de réglages (défaut `~/.yara-x.toml`).

> [!NOTE]
> Contrairement à `yara`, `yr scan` n'accepte pas de PID : pour la mémoire d'un processus, garder `yara`.

## `chkrootkit`

```bash
sudo chkrootkit                              # tous les tests
sudo chkrootkit -q                           # seulement ce qui est suspect
sudo chkrootkit ls ps sshd                   # certains tests
sudo chkrootkit -r /mnt/disque-suspect       # système monté depuis un média sain
```

| Option | Rôle |
| --- | --- |
| `-l` | Lister les tests |
| `-q` · `-x` · `-d` | Discret · expert (chaînes des binaires) · débogage |
| `-r <rép>` | Racine à examiner |
| `-p <rép1:rép2>` | Répertoires des commandes de confiance à utiliser |
| `-n` · `-T <type>` | Ignorer les montages NFS · un type de système de fichiers |
| `-e '<f1> <f2>'` | Exclure des fichiers des résultats |
| `-s <regex>` | Filtrer les résultats du test `sniffer` |
| `-V` · `-h` | Version · aide |

Tests généraux : `aliens`, `asp`, `bindshell`, `lkm`, `rexedcs`, `sniffer`, `w55808`, `wted`, `scalper`, `slapper`, `z2`, `chkutmp`, `OSX_RSPLUG` ; les autres portent le nom du binaire contrôlé (`ls`, `ps`, `netstat`, `sshd`…).

> [!NOTE]
> `-e` et `-s` masquent des faux positifs connus : lire d'abord `/usr/share/doc/chkrootkit/README.FALSE-POSITIVES` (Debian).

## `rkhunter`

| Commande | Rôle |
| --- | --- |
| `-c, --check` | Contrôler le système |
| `--propupd [fichier\|répertoire\|paquet]` | Enregistrer les propriétés des fichiers, en totalité ou pour ces éléments |
| `--update` · `--versioncheck` | Mettre à jour les données · chercher une nouvelle version |
| `-C, --config-check` | Vérifier la configuration |
| `--list tests\|languages\|rootkits\|perl\|propfiles` | Lister |
| `--unlock` | Retirer un verrou resté après un arrêt brutal |

```bash
sudo rkhunter --config-check
sudo rkhunter --check --skip-keypress --report-warnings-only
sudo rkhunter --check --enable known_rkts,trojans --skip-keypress
sudo rkhunter --propupd openssh-server                # après la mise à jour de ce paquet
sudo rkhunter --cronjob --report-warnings-only
```

| Option | Rôle |
| --- | --- |
| `--enable <tests>` · `--disable <tests>` · `--nocf` | Choisir les tests · ignorer ceux désactivés dans la configuration (avec `--disable`) |
| `--sk, --skip-keypress` · `--cronjob` | Sans pause · exécution planifiée |
| `--rwo, --report-warnings-only` · `-q, --quiet` · `--ns, --nosummary` | Avertissements seuls · aucun affichage · sans résumé |
| `-l, --logfile <f>` · `--append-log` · `--nolog` · `--display-logfile` | Journal (défaut `/var/log/rkhunter.log`) |
| `--vl` · `--novl` · `--debug` | Journal détaillé ou non · débogage |
| `--syslog [facilité.priorité]` · `--nomow` | Début et fin dans syslog · sans courriel |
| `--configfile <f>` · `--dbdir` · `--bindir` · `--tmpdir` | Emplacements |
| `--hash SHA256` · `--pkgmgr DPKG\|RPM\|BSD\|BSDng\|SOLARIS\|NONE` | Empreinte · gestionnaire de paquets de référence |
| `--lang <langue>` · `--nocolors` · `--cs2` · `-x` · `-X` | Langue et affichage |

Tests individuels : `apps`, `attributes`, `avail_modules`, `deleted_files`, `filesystem`, `group_changes`, `hashes`, `hidden_ports`, `hidden_procs`, `immutable`, `ipc_shared_mem`, `known_rkts`, `loaded_modules`, `login_backdoors`, `packet_cap_apps`, `passwd_changes`, `ports`, `possible_rkt_files`, `possible_rkt_strings`, `promisc`, `running_procs`, `scripts`, `shared_libs_path`, `sniffer_logs`, `startup_malware`, `strings`, `susp_dirs`, `suspscan`, `system_configs_ssh`, `system_configs_syslog`, `tripwire`, `trojans`. Groupes : `additional_rkts`, `group_accounts`, `local_host`, `malware`, `network`, `os_specific`, `properties`, `rootkits`, `shared_libs`, `startup_files`, `system_commands`, `system_configs`.

### Réglages de `rkhunter.conf`

| Réglage | Rôle |
| --- | --- |
| `ENABLE_TESTS` · `DISABLE_TESTS` | Tests actifs ; Debian désactive notamment `suspscan`, `hidden_ports`, `hidden_procs` et `deleted_files` |
| `SCRIPTWHITELIST` · `ATTRWHITELIST` · `WRITEWHITELIST` · `IMMUTWHITELIST` | Fichiers dont l'état particulier est normal |
| `ALLOWHIDDENDIR` · `ALLOWHIDDENFILE` · `ALLOWDEVFILE` | Éléments cachés ou fichiers de `/dev` acceptés |
| `ALLOWPROCDELFILE` · `ALLOWPROCLISTEN` · `ALLOWPROMISCIF` · `ALLOWIPCPROC` | Processus et interfaces acceptés |
| `ALLOW_SSH_ROOT_USER` · `ALLOW_SYSLOG_REMOTE_LOGGING` | Valeurs attendues dans les configurations |
| `USER_FILEPROP_FILES_DIRS` | Fichiers à ajouter au contrôle des propriétés |
| `PKGMGR` · `HASH_CMD` · `LOGFILE` · `APPEND_LOG` | Paquets · empreinte · journal |

> [!WARNING]
> Sous Debian et Ubuntu, la configuration livrée bloque `--update` (`UPDATE_MIRRORS=0`, `MIRRORS_MODE=1`) et `WEB_CMD="/bin/false"` fait échouer `--config-check` (« Relative pathname »). Pour mettre à jour par Internet, définir `UPDATE_MIRRORS=1`, `MIRRORS_MODE=0` et `WEB_CMD=""`.

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
