---
title: Référence complète des commandes
description: Référence exhaustive de Zeek 9 — options de zeek (capture, relecture, scripts, profilage), zeekctl (deploy, status, cron, print, process), zeek-cut, zkg (install, test, bundle, upgrade, config), zeek-client pour le mode supervisé, zeek-config, zeek-archiver et variables d'environnement.
tags: [zeek, zeekctl, zeek-cut, zkg, zeek-client, référence, commandes, nsm]
icon: terminal
verifie: 2026-12-25
version_testee: Zeek 9.0.2
source: https://docs.zeek.org/en/lts/
---

Référence de **Zeek 9.0** (ZeekControl 2.6, zkg 3), relevée avec l'aide intégrée des outils. Explications : [[01-presentation-installation|Zeek]] · [[02-scripts-cluster-integration|scripts et grappe]].

## `zeek` — le moteur

```bash
zeek [options] [scripts]
sudo zeek -i eth1 local                                   # capture en direct avec les scripts du site
zeek -C -r capture.pcap local                             # relire une capture, sommes de contrôle ignorées
zeek -r capture.pcap LogAscii::use_json=T                 # variable de script fixée en ligne de commande
zeek -a local                                             # vérifier la syntaxe des scripts
zeek -e 'print zeek_version();'                           # exécuter une instruction
```

### Entrées et filtres

| Option | Rôle |
| --- | --- |
| `-i, --iface <interface>` | Capture en direct (une seule interface) |
| `-r, --readfile <fichier>` | Relire une capture (`-` : entrée standard) |
| `-f, --filter <filtre>` | Filtre au format tcpdump |
| `-C, --no-checksums` | Ignorer les sommes de contrôle : nécessaire si la carte réseau les calcule |
| `-w, --writefile <fichier>` | Écrire les paquets dans une capture |
| `-c, --capture-unprocessed <fichier>` | Écrire les paquets non traités |
| `--pseudo-realtime[=<vitesse>]` | Rejouer à la vitesse d'origine, multipliée au besoin |

### Scripts

| Option | Rôle |
| --- | --- |
| `-a, --parse-only` | Analyser les scripts et quitter |
| `-b, --bare-mode` | Ne pas charger les scripts de `base/` |
| `-e, --exec <code>` | Ajouter du code aux scripts chargés |
| `-p, --prefix <préfixe>` | Préfixe de recherche des scripts |
| `-s, --rulefile <fichier>` | Signatures |
| `-u, --usage-issues` · `--no-unused-warnings` | Chercher les variables mal utilisées · taire les avertissements d'éléments inutilisés |
| `-I, --print-id <nom>` | Afficher la valeur d'un identifiant |
| `-N, --print-plugins` (`-NN` détaillé) | Extensions disponibles |
| `-X, --zeekygen <fichier>` | Générer la documentation des scripts |
| `-j, --jobs` | Mode superviseur |

### Débogage et performance

| Option | Rôle |
| --- | --- |
| `-d, --debug-script` · `-t, --tracefile <f>` | Débogueur de scripts · trace d'exécution |
| `-S, --debug-rules` · `-T, --re-level <n>` | Débogage des signatures · niveau `RE_level` |
| `-Q, --time` | Temps d'exécution sur la sortie d'erreur |
| `--profile-scripts[=<f>]` · `--profile-script-call-stacks` | Profil des scripts · avec les piles d'appels |
| `-O, --optimize <option>` | Optimisation des scripts (`-O help` : liste) |
| `-0, --optimize-files=<motif>` · `-o, --optimize-funcs=<motif>` | Optimiser certains fichiers · certaines fonctions (formes `--no-optimize-…` pour exclure) |
| `-D, --deterministic` · `-G, --load-seeds <f>` · `-H, --save-seeds <f>` | Résultats reproductibles · graines à charger · à enregistrer |
| `-E, --event-trace <f>` | Trace d'événements rejouable |
| `-F, --force-dns` · `-P, --prime-dns` | Utiliser seulement le cache DNS · le préparer |
| `-U, --status-file <f>` · `-W, --watchdog` | État du processus dans un fichier · minuterie de surveillance |

`-v, --version` affiche la version, `-V, --build-info` les options de compilation, `-h, --help` l'aide.

### Variables d'environnement

| Variable | Rôle |
| --- | --- |
| `ZEEKPATH` | Répertoires de recherche des scripts |
| `ZEEK_PLUGIN_PATH` · `ZEEK_PLUGIN_ACTIVATE` | Recherche des extensions · extensions toujours activées |
| `ZEEK_LOG_SUFFIX` | Extension des journaux (défaut `.log`) |
| `ZEEK_DNS_RESOLVER` · `ZEEK_DNS_FAKE` | Résolveur à utiliser · désactiver les requêtes DNS |
| `ZEEK_SEED_FILE` · `ZEEK_SEED_VALUES` | Graines aléatoires |
| `ZEEK_PROFILER_FILE` | Statistiques d'exécution des scripts |

## `zeekctl` — piloter une instance ou une grappe

Sans argument, `zeekctl` ouvre un shell interactif. La plupart des commandes acceptent des noms de nœuds (`zeekctl status worker-1`).

| Commande | Rôle |
| --- | --- |
| `deploy` | Vérifier, installer et redémarrer : à lancer après toute modification |
| `check [nœuds]` · `install` | Vérifier la configuration · l'installer sans redémarrer |
| `start` · `stop` · `restart [--clean]` | Démarrer · arrêter · redémarrer (`--clean` efface l'état) |
| `status` · `top` · `ps.zeek` | État · charge · processus Zeek |
| `diag [nœuds]` | Diagnostic après un arrêt anormal |
| `netstats` · `capstats [nœuds] [secondes]` | Paquets reçus et perdus · débit des interfaces |
| `peerstatus` | Connexions entre les nœuds |
| `nodes` · `config` · `df` | Nœuds · configuration de zeekctl · espace disque |
| `scripts [-c] [nœuds]` | Scripts chargés (`-c` : d'après la configuration non encore installée) |
| `print <id> [nœuds]` | Valeur d'une variable de script dans les nœuds actifs |
| `process <capture> [options] [-- <scripts>]` | Analyser une capture avec la configuration de l'instance |
| `cleanup [--all] [nœuds]` | Effacer les répertoires de travail |
| `exec <commande>` | Lancer une commande sur tous les hôtes |
| `cron [--no-watch]` · `cron enable\|disable\|?` | Tâches périodiques (relance, nettoyage) · les activer, désactiver, consulter |

```bash
sudo zeekctl deploy
sudo zeekctl print Site::local_nets
sudo zeekctl process /srv/captures/incident.pcap
echo '*/5 * * * * root /opt/zeek/bin/zeekctl cron' | sudo tee /etc/cron.d/zeekctl
```

Réglages utiles de `zeekctl.cfg` (valeurs relevées avec `zeekctl config`) : `LogRotationInterval` (3600 s), `LogExpireInterval` (0 : jamais), `MinDiskSpace` (5 %), `MailTo`, `MailConnectionSummary`, `LogDir`, `StatsLogEnable`.

## `zeek-cut` — extraire des colonnes

```bash
zeek-cut -d ts id.orig_h id.resp_h id.resp_p < conn.log
zeek-cut -U '%Y-%m-%dT%H:%M:%SZ' ts query < dns.log
zeek-cut -F ';' ts host uri < http.log > http.csv
zeek-cut -n uid history < conn.log                         # tout sauf ces colonnes
```

| Option | Rôle |
| --- | --- |
| `-d` · `-D <format>` | Dates lisibles, heure locale · format `strftime` |
| `-u` · `-U <format>` | Idem en UTC |
| `-c` · `-C` | Inclure le premier en-tête · tous les en-têtes |
| `-m` · `-M` | Idem, en-tête réduit |
| `-F <séparateur>` · `-n` | Séparateur de sortie · exclure les colonnes citées |

`ZEEK_CUT_TIMEFMT` fixe le format des options `-d` et `-u`. L'outil ne lit que les journaux au format texte de Zeek ; pour du JSON, utiliser `jq`.

## `zkg` — gestionnaire de paquets

| Commande | Rôle |
| --- | --- |
| `refresh` | Actualiser la liste des paquets |
| `search <texte>` · `info <paquet>` | Chercher · décrire (`--json`, `--allvers`, `--version`) |
| `list [all\|installed\|not_installed\|loaded\|unloaded\|outdated]` | Lister (`--nodesc`, `--include-builtin`) |
| `test <paquet>` | Lancer les tests du paquet |
| `install <paquet>` | Installer (`--version`, `--force`, `--skiptests`, `--nodeps`, `--nosuggestions`, `--user-var NOM=VALEUR`) |
| `upgrade [paquets]` | Mettre à jour |
| `remove <paquet>` · `purge` | Désinstaller · tout désinstaller |
| `load` · `unload` · `pin` · `unpin` | Charger ou non dans Zeek · figer la version ou non |
| `bundle` · `unbundle` | Archive de paquets pour un site sans Internet · l'installer (`--replace`) |
| `config [élément]` · `autoconfig` · `env` | Configuration · la générer · variables à définir |
| `create --packagedir <rép>` · `template info` | Créer un paquet · décrire le modèle |

Options globales : `--configfile <f>`, `--user` (état dans le répertoire personnel), `--extra-source NOM=URL`, `-v, --verbose`.

```bash
sudo zkg refresh
sudo zkg list outdated
sudo zkg upgrade --force
sudo zkg bundle --force paquets-zeek.bundle            # sur le poste connecté
sudo zkg unbundle --force paquets-zeek.bundle          # sur la sonde isolée
```

## `zeek-client` — cadre de gestion

Client du contrôleur du *Management framework*, l'autre façon de piloter une grappe (contrôleur par défaut : `127.0.0.1:2149`).

| Commande | Rôle |
| --- | --- |
| `stage-config` · `deploy` · `deploy-config` | Déposer une configuration · la déployer · les deux à la fois |
| `get-config` · `get-instances` · `get-nodes` | Configuration · instances connectées · nœuds actifs |
| `get-id-value` · `restart` | Valeur d'une variable · redémarrer les nœuds |
| `monitor` · `test-timeout` · `show-settings` | Dépannage · réglages du client |

Options : `-c, --configfile`, `--controller HÔTE:PORT`, `--set SECTION.CLÉ=VALEUR`, `-q, --quiet`, `-v, --verbose`.

## Outils annexes

```bash
zeek-config --version ; zeek-config --site_dir ; zeek-config --zeekpath     # emplacements d'installation
zeek-config --have-geoip                                                    # fonction compilée ? (code de retour)
zeek-archiver -1 /opt/zeek/spool/archive /srv/zeek-archives                 # archiver une fois les journaux tournés
trace-summary capture.pcap                                                  # répartition du trafic d'une capture
```

`zeek-archiver` surveille un répertoire et range les journaux : `-i, --interval` (30 s), `-c, --compress <extension,commande>` (`gz,gzip`), `-d, --delimiter`, `-t, --time-fmt`, `-z, --zip-extensions`, `-v, --verbose`.

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
