---
title: Référence complète des commandes
description: Référence exhaustive d'osquery 5.25 et de fleetctl 5.0 — osqueryi (options, commandes du shell, formats), osqueryd et ses options (configuration, journaux, événements, audit, watchdog, TLS), osqueryctl, puis fleetctl (login, get, report, apply, gitops, package, run-script, mdm, hosts, user, debug, api).
tags: [osquery, osqueryi, osqueryd, fleetctl, fleetdm, référence, commandes]
icon: terminal
verifie: 2026-12-25
version_testee: osquery 5.25.0, fleetctl 5.0.1
source: https://osquery.readthedocs.io/
---

Référence d'**osquery 5.25** et de **fleetctl 5.0** (Fleet), relevée avec l'aide intégrée des outils. Explications : [[01-presentation-installation|osquery et FleetDM]].

## `osqueryi` — shell interactif

```bash
osqueryi "SELECT name, version FROM os_version;"
osqueryi --json "SELECT pid, name, path FROM processes LIMIT 5;"
osqueryi --query_file controle.sql --csv --output controle.csv
osqueryi --A users                                     # toutes les lignes d'une table
osqueryi --L                                           # noms des tables
```

| Option | Rôle |
| --- | --- |
| `--json` · `--json_pretty` · `--csv` · `--line` · `--list` | Format de sortie |
| `--header` · `--separator <c>` · `--nullvalue <texte>` | En-têtes · séparateur (défaut `\|`) · texte des valeurs nulles |
| `--query "<SQL>"` · `--query_file <f>` | Exécuter une requête · un fichier, puis quitter |
| `--output <f>` | Écrire dans un fichier |
| `--pack <nom>` | Lancer toutes les requêtes d'un pack |
| `--A <table>` · `--L` | Contenu d'une table · liste des tables |
| `--connect <socket>` · `--extension <f>` | Se connecter à une instance · charger une extension |
| `--profile <n>` · `--planner` | Mesurer une requête sur n exécutions · plan d'exécution |

| Commande du shell | Rôle |
| --- | --- |
| `.tables [motif]` · `.schema [table]` | Tables · définition |
| `.all <table>` · `.types <SQL>` | Tout afficher · types des colonnes d'une requête |
| `.mode csv\|column\|line\|list\|pretty` | Affichage |
| `.headers` · `.separator` · `.nullvalue` · `.width` | Mise en forme |
| `.timer ON` · `.echo ON` · `.bail ON` | Durée · rappel des commandes · arrêt à la première erreur |
| `.features` · `.show` · `.summary` · `.socket` | Fonctions actives · réglages · socket des extensions |
| `.connect <socket>` · `.disconnect` | Rejoindre ou quitter une instance |
| `.help` · `.exit` · `.quit` | Aide · quitter |

## `osqueryd` et `osqueryctl` — service

```bash
sudo osqueryctl config-check                           # valider la configuration
sudo osqueryctl start                                  # aussi : stop, restart, status, clean
sudo osqueryd --config_path /etc/osquery/osquery.conf --config_check --verbose
sudo osqueryd --config_path /etc/osquery/osquery.conf --config_dump
```

`osqueryctl` accepte `clean`, `config-check`, `start`, `stop`, `status` et `restart`.

Les options d'`osqueryd` se placent une par ligne dans un fichier (`--flagfile`, par convention `/etc/osquery/osquery.flags`) ; celles du second groupe de l'aide peuvent aussi figurer dans la section `options` de la configuration.

### Configuration et processus

| Option | Rôle |
| --- | --- |
| `--flagfile <f>` · `--config_path <f>` · `--config_plugin <nom>` | Fichier d'options · configuration · source (`filesystem`, `tls`…) |
| `--config_check` · `--config_dump` | Vérifier · afficher, puis quitter |
| `--config_refresh <s>` · `--config_accelerated_refresh <s>` | Relecture périodique · en cas d'échec |
| `--config_enable_backup` | Garder une copie utilisée si la lecture échoue |
| `--database_path <rép>` · `--database_dump` · `--disable_database` | Base locale · l'afficher · s'en passer |
| `--pidfile <f>` · `--force` · `--ephemeral` | Fichier PID · arrêter une instance existante · sans contrôle d'unicité |
| `--daemonize` · `--install` · `--uninstall` | Arrière-plan · installer ou retirer le service |
| `--disable_tables` · `--enable_tables` | Interdire · n'autoriser que certaines tables (séparées par des virgules) |
| `--host_identifier hostname\|uuid\|instance\|ephemeral\|specified` | Identifiant de la machine |
| `--specified_identifier <valeur>` | Identifiant libre, avec `specified` |

### Limites (*watchdog*)

| Option | Rôle |
| --- | --- |
| `--watchdog_level 0\|1\|-1` | Normal · restrictif · désactivé |
| `--watchdog_memory_limit <Mo>` · `--watchdog_utilization_limit <%>` · `--watchdog_latency_limit <s>` | Remplacer les limites du niveau |
| `--watchdog_delay <s>` · `--watchdog_forced_shutdown_delay <s>` | Délai avant surveillance · avant arrêt forcé |
| `--disable_watchdog` · `--enable_extensions_watchdog` · `--enable_watchdog_debug` | Désactiver · surveiller aussi les extensions · journaliser |
| `--table_delay <ms>` | Pause entre deux lectures de table |

### Requêtes planifiées et distribuées

| Option | Rôle |
| --- | --- |
| `--schedule_splay_percent` · `--schedule_default_interval` · `--schedule_timeout` · `--schedule_max_drift` | Étalement · intervalle par défaut · durée maximale · dérive tolérée |
| `--schedule_lognames` · `--schedule_epoch` · `--schedule_reload` | Journaliser les noms · époque · rechargement mémoire |
| `--pack_delimiter` · `--pack_refresh_interval` | Nom des requêtes de pack · cache de découverte |
| `--disable_distributed=false` · `--distributed_plugin tls` · `--distributed_interval <s>` | Activer les requêtes en direct depuis un serveur |
| `--distributed_tls_read_endpoint` · `--distributed_tls_write_endpoint` | Points d'accès correspondants |

### Journaux

| Option | Rôle |
| --- | --- |
| `--logger_plugin <liste>` | `filesystem`, `tls`, `syslog`, `aws_kinesis`, `aws_firehose`, `kafka_producer`… |
| `--logger_path <rép>` · `--logger_mode 0640` | Répertoire · droits des fichiers |
| `--logger_rotate` · `--logger_rotate_size <octets>` · `--logger_rotate_max_files <n>` | Rotation intégrée |
| `--logger_min_status <n>` · `--logger_stderr` · `--disable_logging` | Niveau minimal · sortie d'erreur · désactiver |
| `--logger_snapshot_event_type` · `--logger_event_type` · `--logger_numerics` | Forme des résultats |
| `--buffered_log_max` · `--buffered_log_max_age` · `--buffered_log_max_batch_bytes` | Tampon quand le serveur est injoignable |
| `--logger_kafka_brokers` · `--logger_kafka_topic` · `--logger_kafka_acks` · `--logger_kafka_compression` | Kafka |
| `--logger_syslog_facility` · `--logger_syslog_prepend_cee` | Syslog |

### Événements

| Option | Rôle |
| --- | --- |
| `--disable_events=false` | Activer les tables `*_events` |
| `--enable_file_events` | Intégrité des fichiers (`file_events`) |
| `--enable_bpf_events` | Processus et connexions par BPF |
| `--disable_audit=false` avec `--audit_allow_config` | Utiliser le sous-système audit de Linux |
| `--audit_allow_process_events` · `--audit_allow_sockets` · `--audit_allow_user_events` · `--audit_allow_fim_events` | Familles d'événements audit |
| `--audit_persist` · `--audit_backlog_limit` | Garder le contrôle d'audit · taille de la file |
| `--events_expiry <s>` · `--events_max <n>` · `--events_optimize` | Durée de conservation · nombre maximal · optimisation |
| `--enable_syslog` · `--syslog_pipe_path` | Table `syslog_events` alimentée par rsyslog |

### Serveur TLS (Fleet ou autre)

| Option | Rôle |
| --- | --- |
| `--tls_hostname <hôte:port>` · `--tls_server_certs <pem>` | Serveur · certificats de confiance |
| `--tls_client_cert` · `--tls_client_key` | Certificat client |
| `--enroll_secret_path <f>` · `--enroll_secret_env <variable>` · `--enroll_tls_endpoint` | Secret et point d'inscription |
| `--config_tls_endpoint` · `--config_tls_max_attempts` | Configuration distante |
| `--logger_tls_endpoint` · `--logger_tls_period <s>` · `--logger_tls_compress` | Envoi des résultats |
| `--disable_carver=false` · `--carver_start_endpoint` · `--carver_continue_endpoint` | Récupération de fichiers |
| `--proxy_hostname <hôte:port>` | Mandataire HTTP |

### Extensions et YARA

`--extensions_socket`, `--extensions_autoload <f>`, `--extensions_require <noms>`, `--extensions_timeout`, `--disable_extensions` ; `--yara_delay <ms>` espace les analyses de la table `yara`.

## `fleetctl` — administrer Fleet

Depuis **Fleet 5**, les « requêtes » s'appellent *reports* et les « équipes » *fleets* ; `fleetctl query` et `fleetctl get queries` restent acceptés.

### Connexion

```bash
fleetctl config set --address https://fleet.corp.exemple.fr
fleetctl login --email admin@corp.exemple.fr                 # mot de passe demandé
fleetctl config set --token "$FLEET_API_TOKEN"               # compte d'API, sans mot de passe
fleetctl logout
```

| Option | Rôle |
| --- | --- |
| `--config <f>` · `--context <nom>` | Fichier de réglages · contexte (plusieurs serveurs) |
| `config set --rootca <pem>` · `--tls-skip-verify` | Autorité du serveur · ignorer la vérification (essai seulement) |
| `config set --url-prefix` · `--custom-header 'Nom:Valeur'` | Serveur derrière un mandataire |
| `config get <clé>` | Lire un réglage |

`fleetctl setup` crée le premier administrateur (`--email`, `--name`, `--org-name`) ; `fleetctl preview` lance une instance d'essai dans Docker (`preview stop`, `preview reset`).

### Consulter : `get`

| Commande | Rôle |
| --- | --- |
| `get hosts [hôte]` | Machines (`--fleet`, `--mdm`, `--mdm-pending`) |
| `get reports [nom]` · `get labels` · `get fleets` | Requêtes · étiquettes · groupes de machines |
| `get software --versions` | Logiciels installés et leurs versions |
| `get config` · `get enroll_secret` · `get user_roles` | Configuration (`--include-server-config`) · secrets d'inscription · rôles |
| `get carves` · `get carve <id> --outfile <f>` | Fichiers récupérés |
| `get mdm-apple` · `get mdm-ab` · `get mdm-commands --host <hôte>` · `get mdm-command-results` | Gestion des appareils |

`--json` et `--yaml` changent le format.

### Interroger et agir

```bash
fleetctl report --hosts srv-web-01 --query "SELECT * FROM listening_ports;" --exit --timeout 30s
fleetctl report --labels "Ubuntu Linux" --query "SELECT version FROM os_version;" --exit --quiet
fleetctl run-script --host srv-web-01 --script-path ./nettoyage.sh
fleetctl hosts transfer --fleet "Serveurs" --hosts srv-web-01,srv-web-02
fleetctl trigger --name vulnerabilities
```

| Commande | Rôle |
| --- | --- |
| `report` (`query`) | Requête en direct : `--hosts`, `--labels`, `--query`, `--report-name`, `--exit`, `--quiet`, `--pretty`, `--timeout` |
| `run-script` | Script sur une machine : `--script-path` ou `--script-name`, `--async`, `--quiet` |
| `hosts transfer` | Changer de groupe : `--hosts`, `--label`, `--status`, `--search_query` |
| `mdm lock\|unlock\|wipe\|reset\|clear-passcode --host <hôte>` | Actions sur l'appareil ; `wipe` efface tout |
| `mdm run-command --hosts <liste> --payload <f>` | Commande MDM personnalisée |
| `trigger --name <tâche>` | Lancer une tâche planifiée du serveur |

### Configuration par fichiers

```bash
fleetctl new --org-name "Exemple" --dir it-and-security          # modèle de dépôt GitOps
fleetctl generate-gitops --dir export-fleet                      # exporter l'existant
fleetctl gitops -f default.yml --dry-run                         # valider
fleetctl gitops -f default.yml -f fleets/serveurs.yml
fleetctl apply -f etiquettes.yml                                 # import ponctuel
fleetctl convert -f pack.json -o reports.yml                     # anciens packs osquery
```

> [!WARNING]
> `fleetctl gitops --delete-other-fleets` supprime les groupes absents des fichiers. Toujours commencer par `--dry-run`.

### Construire l'agent : `package`

```bash
fleetctl package --type=deb --fleet-url=https://fleet.corp.exemple.fr --enroll-secret="$SECRET" --fleet-desktop
fleetctl package --type=msi --fleet-url=https://fleet.corp.exemple.fr --enroll-secret="$SECRET" --enable-scripts
```

| Option | Rôle |
| --- | --- |
| `--type` · `--arch` · `--outfile` | Format (`deb`, `rpm`, `msi`, `pkg`…) · architecture · nom du fichier |
| `--fleet-url` · `--enroll-secret` · `--fleet-certificate` | Serveur · secret · chaîne de certificats |
| `--fleet-desktop` · `--enable-scripts` | Icône et page utilisateur · autoriser les scripts |
| `--osquery-flagfile` · `--osquery-db` · `--host-identifier` | Réglages d'osquery |
| `--disable-updates` · `--update-interval` · `--update-url` | Mises à jour automatiques |
| `--osqueryd-channel` · `--orbit-channel` · `--desktop-channel` | Canal ou version de chaque composant |
| `--sign-identity` · `--notarize` | Signature macOS |
| `--local-wix-dir` · `--native-tooling` | Construire sans Docker (Windows et macOS · Linux) |

### Comptes, API et dépannage

```bash
fleetctl user create --name "Automate" --api-only --global-role observer
fleetctl user delete --email ancien@corp.exemple.fr
fleetctl api -X GET hosts/count
fleetctl debug connection https://fleet.corp.exemple.fr
fleetctl debug archive
```

`debug` regroupe aussi `errors`, `migrations`, `db-locks`, `db-innodb-status`, `db-process-list`, `profile`, `heap`, `goroutine`, `trace` et `cmdline`. `updates` (`init`, `roots`, `add`, `timestamp`, `rotate`) gère un dépôt de mises à jour privé.

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
