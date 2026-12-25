---
title: Référence complète des commandes
description: Référence exhaustive de Snort 3 — options de snort (capture, DAQ, relecture de pcap, règles, alertes, journaux, processus, avertissements), aide intégrée et introspection (--help-module, --list-builtin, --dump-config), commandes du shell de contrôle, signaux et conversion depuis Snort 2 avec snort2lua.
tags: [snort, snort3, référence, commandes, ids, ips, daq, snort2lua]
icon: terminal
verifie: 2026-12-25
version_testee: Snort 3.10.0.0
source: https://github.com/snort3/snort3
---

Référence de **Snort 3.10**, relevée avec l'aide intégrée de l'outil (`snort --help-options`). Explications : [[01-presentation-installation|Snort]] · [[02-regles-ips-exploitation|règles et IPS]].

```bash
snort -c /usr/local/etc/snort/snort.lua -T                                   # tester la configuration
sudo snort -c /usr/local/etc/snort/snort.lua -i eth1 -A alert_fast           # détection sur une interface
sudo snort -c /usr/local/etc/snort/snort.lua -Q --daq afpacket -i eth1:eth2  # blocage en coupure
snort -c /usr/local/etc/snort/snort.lua -r capture.pcap -A alert_fast -q     # relire une capture
```

## Configuration et règles

| Option | Rôle |
| --- | --- |
| `-c <fichier>` | Configuration Lua |
| `-T` | Tester la configuration et quitter |
| `--mem-check` | Comme `-T`, en compilant aussi les moteurs de recherche |
| `-R <fichier>` | Ajouter un fichier de règles à la politique par défaut |
| `--rule '<règle>'` | Ajouter une règle en ligne (répétable) |
| `--rule-path <rép>` · `--include-path <rép>` | Répertoire de règles · recherche des fichiers inclus |
| `--stdin-rules` | Lire les règles sur l'entrée standard, jusqu'à `END` |
| `--lua '<code>'` | Compléter ou remplacer la configuration (répétable) |
| `--tweaks <nom>` · `--talos` | Appliquer un réglage prédéfini · celui de Talos |
| `--plugin-path <rép>` · `--script-path <rép>` | Extensions binaires · scripts LuaJIT |
| `--metadata-filter <texte>` | Ne charger que les règles dont les métadonnées contiennent ce texte |
| `--alert-before-pass` | Évaluer les règles `alert` avant les règles `pass` |
| `--process-all-events` | Traiter tous les groupes d'actions |
| `--enable-inline-test` | Simuler le mode bloquant : signaler sans bloquer |

```bash
snort -c /usr/local/etc/snort/snort.lua -r capture.pcap -A alert_fast -q \
  --rule 'alert tcp any any -> any 3389 ( msg:"LOCAL RDP"; sid:1000001; rev:1; )'
snort -c /usr/local/etc/snort/snort.lua --lua 'ips.enable_builtin_rules = true' -T
```

## Capture et DAQ

| Option | Rôle |
| --- | --- |
| `-i <interface>` | Interface(s) ; `eth1:eth2` forme une paire en coupure avec `afpacket` |
| `-Q` | Mode en coupure (*inline*) |
| `--daq <type>` | Module d'acquisition (défaut `pcap`) |
| `--daq-dir <rép>` · `--daq-list` | Répertoire des modules · les lister (placer `--daq-dir` avant) |
| `--daq-mode passive\|inline\|read-file` | Forcer le mode du module |
| `--daq-var <nom=valeur>` | Paramètre du module |
| `--daq-batch-size <n>` | Paquets reçus par lot (défaut 64) |
| `-s, --snaplen <n>` | Taille capturée par paquet (défaut 1518) |
| `-k all\|noip\|notcp\|noudp\|noicmp\|none` | Contrôle des sommes (défaut `all`) |
| `--bpf '<filtre>'` | Filtre BPF, comme tcpdump |
| `-n <n>` · `--skip <n>` | S'arrêter après n paquets · ignorer les n premiers |
| `-z, --max-packet-threads <n>` | Fils de traitement (défaut 1 ; 0 = nombre de cœurs) |
| `--retry-timeout <ms>` | Délai avant réexamen d'un paquet mis en attente |

Modules livrés : `afpacket`, `pcap`, `savefile`, `dump`, `trace`, `bpf`, `fst`, `gwlb`. `snort --daq-list` indique ceux qui prennent en charge le mode `inline`.

## Relire des captures

| Option | Rôle |
| --- | --- |
| `-r <pcap>` ou `--pcap-list "<a> <b>"` | Une ou plusieurs captures |
| `--pcap-file <fichier>` | Fichier contenant la liste des captures |
| `--pcap-dir <rép>` · `--pcap-filter '<motif>'` · `--pcap-no-filter` | Répertoire parcouru récursivement · filtre de noms · le retirer |
| `--pcap-loop <n>` | Rejouer n fois (0 : sans fin) |
| `--pcap-show` | Afficher la capture en cours de lecture |

```bash
snort -c /usr/local/etc/snort/snort.lua --pcap-dir /srv/captures --pcap-filter '*.pcap' --pcap-show -A alert_fast -l /tmp/sortie
```

## Alertes et journaux

| Option | Rôle |
| --- | --- |
| `-A <mode>` | `none`, `cmg` ou un module `alert_*` |
| `-L <mode>` | Journalisation des paquets : `none`, `dump`, `pcap` ou `log_*` |
| `-l <rép>` | Répertoire des journaux (défaut : répertoire courant) |
| `-q` · `-v` | Silencieux · verbeux |
| `-d` · `-e` · `-X` · `-C` | Données applicatives · en-tête de couche 2 · paquet brut · texte seul, sans hexadécimal |
| `-U` · `-y` | Horodatage UTC · avec l'année |
| `-O` · `-B <masque>` | Masquer les adresses IP · les remplacer selon un masque CIDR |
| `-M` | Messages (hors alertes) vers syslog |
| `-G, --logid <0xid>` | Identifiant d'événements, pour distinguer plusieurs instances |
| `--run-prefix <préfixe>` · `--id-subdir` · `--id-zero` · `--id-offset <n>` | Nommage des fichiers par instance |
| `--nostamps` · `-f` | Noms de fichiers sans horodatage · sans vidage du tampon à chaque écriture |

Modules de sortie : `alert_csv`, `alert_fast`, `alert_full`, `alert_json`, `alert_syslog`, `alert_talos`, `alert_unixsock`, `log_codecs`, `log_hext`, `log_pcap`, `unified2`. Leurs réglages se placent dans `snort.lua` :

```lua
alert_json = { file = true, limit = 100, fields = 'timestamp proto src_ap dst_ap rule action msg' }
alert_fast = { file = true, packet = false }
```

`file = true` écrit dans `alert_json.txt` au lieu de la sortie standard ; `limit` est la taille en Mo avant rotation (0 : sans limite).

## Processus

| Option | Rôle |
| --- | --- |
| `-D` | Arrière-plan (démon) |
| `-u <utilisateur>` · `-g <groupe>` | Abandonner les privilèges après l'initialisation |
| `-t <rép>` · `-m <masque>` | `chroot` · umask |
| `--create-pidfile` · `--nolock-pidfile` | Fichier PID même hors mode démon · sans verrou |
| `--max-procs <n>` · `--create-instance-file` | Processus Snort simultanés · fichier de correspondance des instances |
| `--pause` | Attendre l'ordre de reprise avant de traiter les paquets |
| `--dirty-pig` | Arrêt immédiat, sans vider les paquets en cours |
| `-H` | Tables de hachage déterministes |

| Signal | Effet |
| --- | --- |
| `TERM` (15), `INT` (2) | Arrêt normal |
| `QUIT` (3) | Arrêt immédiat, comme `--dirty-pig` |
| `HUP` (1) | Recharger la configuration |
| 10 (`USR1`) | Afficher les statistiques |
| 12 (`USR2`) | Rotation des fichiers de statistiques |
| 23 | Recharger le fichier des hôtes |

La liste exacte pour la plateforme s'obtient avec `snort --help-signals`.

## Avertissements

`--warn-all` les active tous ; `--pedantic` (ou `-x`) les rend bloquants. Par thème : `--warn-conf`, `--warn-conf-strict`, `--warn-daq`, `--warn-flowbits`, `--warn-hosts`, `--warn-plugins`, `--warn-rules`, `--warn-scripts`, `--warn-symbols`, `--warn-vars`. À l'inverse, `--no-warn-flowbits` et `--no-warn-rules` les masquent.

```bash
snort -c /usr/local/etc/snort/snort.lua -T --warn-all --pedantic      # contrôle strict avant déploiement
```

## Aide et introspection

Les options `--help-*` et `--list-*` se placent **en dernier** : ce qui les suit est ignoré. Un préfixe de module filtre la sortie.

| Option | Affiche |
| --- | --- |
| `--help` · `-?` ou `--help-options [préfixe]` | Vue d'ensemble · options de la ligne de commande |
| `--help-modules` · `--help-module <module>` | Tous les modules · un module en détail |
| `--help-config [module]` | Paramètres de configuration, types et valeurs par défaut |
| `--help-commands [module]` | Commandes du shell de contrôle |
| `--help-counts [module]` | Compteurs |
| `--help-plugins` · `--help-signals` · `--help-limits` | Extensions · signaux · bornes `max*` |
| `--list-modules [type]` · `--list-plugins` · `--show-plugins` | Modules et extensions, avec leurs versions |
| `--list-builtin [module]` · `--list-gids [module]` · `--list-buffers` | Règles intégrées · générateurs · tampons d'inspection |
| `--dump-config all\|top` · `--dump-config-text` · `--gen-dump-config <fichier>` | Configuration en JSON · en texte · dans un fichier au démarrage |
| `--dump-defaults [module]` | Valeurs par défaut au format Lua |
| `--dump-rule-meta` · `--dump-rule-state` · `--dump-rule-deps` | Règles chargées, en JSON |
| `--dump-builtin-rules [module]` · `--dump-dynamic-rules` · `--gen-msg-map` | Souches de règles · fichier `gen-msg.map` |
| `--help-modules-json` · `--markup` | Sortie JSON · AsciiDoc |
| `-V, --version` · `--dump-version` | Version détaillée · numéro seul |

```bash
snort --help-module alert_json
snort --help-config stream_tcp
snort --list-gids | head
```

Conversions pour l'écriture de règles : `--c2x <caractère>`, `--x2c <hexa>`, `--x2s <octets>`, `--rule-to-hex`, `--rule-to-text`.

## Shell de contrôle

Commandes acceptées par une instance en marche (`snort --help-commands` ; le shell doit être compilé dans Snort) :

| Domaine | Commandes |
| --- | --- |
| Capture | `packet_capture.enable(filter, group, tenants, check_inner_pkt, capture_path, max_packet_count)`, `packet_capture.disable()` |
| Suivi d'un paquet | `packet_tracer.enable(proto, src_ip, src_port, dst_ip, dst_port, tenants, regex, stop_after_match)`, `packet_tracer.disable()` |
| Profilage | `profiler.rule_start()`, `profiler.rule_stop()`, `profiler.rule_status()`, `profiler.rule_dump(output)`, `profiler.module_start()`, `profiler.module_stop()`, `profiler.module_dump()` |
| Flux | `stream.dump_flows()`, `stream.dump_flows_summary()` |
| Hôtes | `host_cache.dump(file_name)`, `host_cache.get_stats()`, `host_cache.delete_host(host_ip)` |
| Réputation | `reputation.reload()` |
| AppID | `appid.enable_debug(proto, src_ip, src_port, dst_ip, dst_port, tenants)`, `appid.disable_debug()`, `appid.reload_detectors()`, `appid.print_appid_config()` |
| Traces | `trace.set(modules, constraints, ntuple, timestamp)`, `trace.clear()` |

## `snort2lua` — convertir depuis Snort 2

```bash
snort2lua -c /etc/snort/snort.conf -o snort.lua -r local.rules      # configuration et règles
snort2lua -c /etc/snort/snort.conf -d -o differences.lua            # différences seulement
```

| Option | Rôle |
| --- | --- |
| `-c, --conf-file=<f>` | Fichier à convertir (obligatoire ; accepte aussi un fichier de règles) |
| `-o, --output-file=<f>` · `-r, --rule-file=<f>` | Configuration produite (défaut `snort.lua`) · règles converties |
| `-e, --error-file=<f>` | Éléments non convertis (défaut `snort.rej`) |
| `-a, --print-all` · `-d, --print-differences` | Tout écrire (défaut) · seulement les différences |
| `-i, --dont-parse-includes` | Ne pas suivre les fichiers inclus |
| `-t, --single-conf-file` · `-s, --single-rule-file` | Regrouper les inclusions dans un seul fichier |
| `-m, --remark` | Ajouter une remarque à chaque règle convertie |
| `--bind-wizard` · `--bind-port` | Ajouter l'assistant de détection aux liaisons · convertir les liaisons de ports |
| `-q, --quiet` · `-V, --version` | Silencieux · version |

Autres outils livrés : `u2spewfoo` affiche un journal `unified2`, `u2boat` le convertit en pcap.

```bash
u2spewfoo unified2.log | head
u2boat unified2.log sortie.pcap
```

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
