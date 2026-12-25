---
title: Référence complète des commandes
description: Référence exhaustive d'AIDE 0.19 — commandes (init, check, update, compare, dry-init, list, config-check, path-check), options (config, limit, before, after, workers, log-level), codes de retour, signaux, options d'aide.conf (bases, rapports, format JSON), niveaux de rapport et lecture du résumé des changements.
tags: [aide, référence, commandes, intégrité, fim, aide.conf]
icon: terminal
verifie: 2026-12-25
version_testee: AIDE 0.18.6
source: https://github.com/aide/aide/blob/v0.19.6/doc/aide.1
---

Référence d'**AIDE**, établie d'après les pages de manuel de la version **0.19.6** ; les commandes communes ont été exécutées avec la 0.18.6 (Ubuntu 24.04). Explications : [[01-installation-utilisation|AIDE]].

```bash
aide [options] commande
```

## Commandes

Sans commande, AIDE effectue une vérification (`--check`).

| Commande | Rôle |
| --- | --- |
| `-i, --init` | Créer la base (écrite dans `database_out`) |
| `-C, --check` | Comparer le système à la base `database_in` |
| `-u, --update` | Vérifier **et** écrire une nouvelle base ; `database_in` et `database_out` doivent être différentes |
| `-E, --compare` | Comparer deux bases : `database_in` et `database_new` |
| `-n, --dry-init` | Parcourir le système et afficher la règle appliquée à chaque fichier, sans rien écrire (depuis 0.17) |
| `--list` | Lister le contenu de la base sous forme lisible (depuis 0.19) |
| `-D, --config-check` | Valider la configuration |
| `-p, --path-check TYPE:CHEMIN` | Indiquer quelle règle s'applique à un chemin (depuis 0.17) |
| `-v, --version` | Version, options de compilation, chemins et attributs pris en charge |
| `-h, --help` | Aide |

```bash
sudo aide --config /etc/aide/aide.conf --init
sudo aide --config /etc/aide/aide.conf --check
sudo aide --config /etc/aide/aide.conf --update --limit /etc
sudo aide --config /etc/aide/aide.conf --config-check
sudo aide --config /etc/aide/aide.conf --path-check f:/etc/ssh/sshd_config
```

`--path-check` attend le type du fichier (`f` fichier, `d` répertoire, `l` lien…) suivi d'un chemin absolu, qui n'a pas besoin d'exister. Code de retour : 0 si le fichier serait surveillé, 1 sinon, 2 s'il est écarté par `--limit`. Depuis la 0.19, sous Linux, le système de fichiers peut être précisé : `f=ext4:/etc/passwd`.

## Options

| Option | Rôle |
| --- | --- |
| `-c, --config=FICHIER` | Fichier de configuration (`-` : entrée standard) |
| `-l, --limit=REGEX` | Restreindre aux entrées correspondantes ; l'expression s'applique depuis le début du chemin |
| `-B, --before="OPTION"` | Ligne de configuration traitée **avant** le fichier |
| `-A, --after="OPTION"` | Ligne de configuration traitée **après** le fichier |
| `-L, --log-level=NIVEAU` | Niveau des messages (remplace `log_level`) |
| `-W, --workers=N` | Nombre de fils de calcul (depuis 0.18 ; remplace `num_workers`) |
| `--no-progress` · `--no-color` | Sans barre de progression · sans couleurs (depuis 0.19) |

```bash
sudo aide --config /etc/aide/aide.conf --check --before 'report_format=json'
sudo aide --config /etc/aide/aide.conf --check --workers 4
```

> [!WARNING]
> `--verbose` (`-V`) et `--report` (`-r`) ont été **supprimées en 0.17** : utiliser `log_level`, `report_level` et `report_url`. En 0.19, les anciens paramètres `database`, `grouped` et `summarize_changes` disparaissent aussi au profit de `database_in`, `report_grouped` et `report_summarize_changes`.

## Codes de retour

Pour `--check`, `--compare` et `--update`, les valeurs s'additionnent :

| Code | Signification |
| --- | --- |
| 0 | Aucune différence |
| 1 | Fichiers ajoutés |
| 2 | Fichiers supprimés |
| 4 | Fichiers modifiés |
| 3, 5, 6, 7 | Combinaisons des précédents (7 = ajouts, suppressions et modifications) |

| Code d'erreur | Cause |
| --- | --- |
| 14 · 18 | Écriture · entrée/sortie |
| 15 · 16 · 17 | Argument invalide · fonction absente · configuration |
| 19 · 24 | Version incompatible · base de données |
| 20 · 21 · 22 · 23 | Exécution · verrou · mémoire · fil d'exécution |
| 25 | Arrêt par `SIGINT`, `SIGTERM` ou `SIGHUP` |

```bash
sudo aide --config /etc/aide/aide.conf --check > /var/log/aide/rapport.txt
code=$?
[ "$code" -ge 14 ] && echo "AIDE en erreur : code $code"
[ "$code" -ge 1 ] && [ "$code" -le 7 ] && echo "Changements détectés : code $code"
```

Signaux : `SIGUSR1` bascule le niveau de journal entre la valeur courante et `debug` ; `SIGINT`, `SIGTERM` et `SIGHUP` suppriment la base incomplète et arrêtent AIDE.

## Options de `aide.conf`

### Bases de données

| Option | Rôle |
| --- | --- |
| `database_in=URL` | Base de référence (`file:/chemin`, `stdin`, ou `https://…` si AIDE est compilé avec cURL) |
| `database_out=URL` | Base écrite par `--init` et `--update` |
| `database_new=URL` | Seconde base de `--compare` |
| `database_attrs=ATTRIBUTS` | Empreintes de la base indiquées dans le rapport (`E` : aucune) |
| `database_add_metadata=true\|false` | Ajouter version et date en commentaire dans la base |
| `gzip_dbout=true\|false` | Compresser la base écrite |

### Fonctionnement

| Option | Rôle |
| --- | --- |
| `log_level` | `error`, `warning` (défaut), `notice`, `info`, `compare`, puis `rule`, `config`, `debug`, `limit`, `thread`, `trace` (très volumineux) |
| `num_workers=4` ou `num_workers=60%` | Fils de calcul : nombre ou part des processeurs (défaut 1 ; 0 désactive) |
| `root_prefix=/mnt/image` | Préfixe retiré des chemins : contrôler un système monté ailleurs |
| `warn_dead_symlinks` · `acl_no_symlink_follow` | Liens cassés · ACL des liens symboliques |
| `config_version=TEXTE` | Repère libre recopié dans le rapport et la base |
| `config_check_warn_unrestricted_rules` | Signaler les règles sans restriction de type (depuis 0.18) |

### Rapports

Ces options doivent être placées **avant** la ligne `report_url` concernée. `report_url` peut être répété.

| Option | Rôle |
| --- | --- |
| `report_url=file:/var/log/aide/aide.log` | Destination : `stdout` (défaut), `file:…`, `syslog:LOG_AUTH`… |
| `report_level` | Détail du rapport, voir ci-dessous |
| `report_format=plain\|json` | Texte ou JSON (depuis 0.18) |
| `report_quiet=true` | Rien à afficher s'il n'y a aucune différence |
| `report_append=true` | Ajouter au fichier au lieu de l'écraser |
| `report_base16=true` | Empreintes en hexadécimal au lieu de base64 |
| `report_grouped` · `report_summarize_changes` | Grouper par type de changement · afficher le résumé en une chaîne (activés par défaut) |
| `report_detailed_init=true` | Détailler les fichiers ajoutés pendant `--init` |

Niveaux de `report_level`, chacun incluant le précédent : `minimal`, `summary`, `database_attributes`, `list_entries`, `changed_attributes` (défaut), `added_removed_attributes`, `added_removed_entries`.

```text
report_level=changed_attributes
report_format=json
report_append=true
report_url=file:/var/log/aide/aide.json
```

## Lire le résumé des changements

Chaque fichier modifié est précédé d'une chaîne du type `f>.p..mc..H` : le type (`f` fichier, `d` répertoire, `l` lien, `!` type modifié), la taille (`=` identique, `<` réduite, `>` augmentée), puis une lettre par attribut modifié.

| Lettre | Attribut | Lettre | Attribut |
| --- | --- | --- | --- |
| `l` | Cible du lien | `n` | Nombre de liens |
| `b` | Blocs | `H` | Empreintes |
| `p` | Permissions | `A` | ACL |
| `u` · `g` | Propriétaire · groupe | `X` | Attributs étendus |
| `a` · `m` · `c` | Accès · modification · changement | `S` | Contexte SELinux |
| `i` | Inode | `E` · `C` | Attributs ext · *capabilities* |

`.` : inchangé · `+` : attribut ajouté · `-` : retiré · `:` : ignoré · espace : non vérifié.

Convertir une empreinte base64 du rapport en hexadécimal, pour la comparer à `sha256sum` :

```bash
echo '47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=' | base64 -d | hexdump -v -e '32/1 "%02x" "\n"'
```

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
