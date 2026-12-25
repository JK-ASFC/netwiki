---
title: Référence complète des commandes
description: Référence des commandes d'administration du serveur Passbolt CE (cake passbolt — healthcheck, register_user, recover_user, sql_export, migrate, cleanup, datacheck) et du client go-passbolt-cli (configure, list, get, create, update, share, move, export, exec), avec toutes les options et exemples.
tags: [passbolt, go-passbolt-cli, mots de passe, référence, commandes]
icon: terminal
verifie: 2026-12-25
version_testee: Passbolt CE 5.19.0, go-passbolt-cli 0.5.4
source: https://www.passbolt.com/docs/hosting/useful-commands/
---

Référence relevée avec l'aide intégrée des deux outils ; Psono n'est pas couvert, faute de serveur d'essai. Explications : [[01-presentation-installation|présentation et installation]].

## `cake passbolt` — serveur

Les commandes se lancent avec le compte du serveur web, jamais en `root`.

```bash
sudo -H -u www-data /usr/share/php/passbolt/bin/cake passbolt healthcheck
docker compose exec passbolt su -s /bin/bash -c "/usr/share/php/passbolt/bin/cake passbolt healthcheck" www-data
```

`cake passbolt --help` liste les commandes, `cake passbolt <commande> --help` leurs options.

### Diagnostic

| Commande | Rôle et options |
| --- | --- |
| `healthcheck` | Contrôle général. `--filter <domaine>` : `environment`, `config-files`, `core`, `ssl`, `smtp-settings`, `jwt`, `gpg`, `application`, `database`, `email-queue` |
| `healthcheck --posix` | Code de sortie 1 en cas de problème, pour la supervision |
| `healthcheck --hide-pass`, `--hide-help`, `--hide-warning`, `--hide-notice`, `--hide-title` | Alléger l'affichage |
| `datacheck` | Revalider les données |
| `show_logs_path` · `show_queued_emails` · `version` | Emplacement des journaux · courriels en attente · version |
| `send_test_email --recipient=<adresse>` | Tester l'envoi |

### Utilisateurs

| Commande | Rôle et options |
| --- | --- |
| `register_user` | Créer : `-u, --username`, `-f, --first-name`, `-l, --last-name`, `-r, --role admin\|user`, `-i, --interactive` |
| `recover_user -u <adresse>` | Lien de récupération existant ; `-c, --create` en crée un nouveau |
| `users_index` | Lister |
| `user_promote_to_administrator -u <adresse> -a <admin>` | Rendre administrateur |

### Base et maintenance

| Commande | Rôle et options |
| --- | --- |
| `sql_export` | Sauvegarder la base : `--dir`, `--file`, `--force`, `--clear-previous`, `--include-authentication-tokens`. Remplace `mysql_export` |
| `mysql_import` | Restaurer : `--dir` ou `--file` |
| `migrate` | Mettre la base à niveau : `--backup`, `--no-clear-cache` |
| `cleanup` | Réparer les relations de la base ; `--dry-run` pour voir d'abord |
| `purge_email_queue` · `purge_sessions` | Purger |
| `keyring_init` · `create_jwt_keys` | Trousseau GnuPG du serveur · clés JWT |
| `install` · `drop_tables` | Installer · **supprimer toutes les tables** |

```bash
CAKE="sudo -H -u www-data /usr/share/php/passbolt/bin/cake"
$CAKE passbolt register_user -u alice@corp.exemple.fr -f Alice -l Martin -r user
$CAKE passbolt sql_export --dir /var/sauvegardes/passbolt --clear-previous
$CAKE passbolt migrate --backup
```

La sauvegarde de la base ne contient pas la clé du serveur : copier aussi `/etc/passbolt/gpg/` et `/etc/passbolt/passbolt.php`.

## `passbolt` — client `go-passbolt-cli`

```bash
passbolt configure --serverAddress https://passbolt.corp.exemple.fr --userPrivateKeyFile alice.asc --userPassword "PhraseDePasse"
passbolt verify                                  # retenir l'identité du serveur
passbolt list resource --filter 'name.startsWith("Commutateur")' --column id --column name
passbolt get resource --id <uuid> --json
```

`configure` enregistre les options dans le fichier de configuration : la phrase de passe y est lisible, donc protéger ce fichier ou ne pas la fournir.

### Options communes

| Option | Rôle |
| --- | --- |
| `--serverAddress` · `--userPrivateKey` · `--userPrivateKeyFile` · `--userPassword` | Serveur et identité |
| `--mfaMode none\|interactive-totp\|noninteractive-totp` | Second facteur ; sans dialogue : `--mfaTotpToken`, `--mfaTotpOffset`, `--mfaRetrys`, `--mfaDelay` |
| `--tlsClientCert`, `--tlsClientCertFile` · `--tlsClientPrivateKey`, `--tlsClientPrivateKeyFile` · `--tlsSkipVerify` | Certificat client · certificat autosigné accepté |
| `--config` · `--timeout` · `--workers` · `--debug` · `-y, --yes` | Fichier · délai (1 min) · tâches parallèles · débogage · sans confirmation |
| `-j, --json` | Sortie JSON (`create`, `get`, `list`) |

### Commandes

| Commande | Rôle |
| --- | --- |
| `list resource\|folder\|user\|group` | Lister : `--filter <expression CEL>`, `-c, --column` ; pour les ressources `--favorite`, `--own`, `-g, --group`, `-f, --folder` |
| `get resource\|folder\|user\|group --id <uuid>` | Lire ; `get resource permission` pour les droits |
| `create` · `update` · `delete` | Mêmes objets |
| `move resource\|folder` · `share resource\|folder` | Déplacer · partager |
| `export keepass` | Fichier KeePass : `-f, --file`, `-p, --password`, `--kdbx-version v3\|v4` |
| `exec -- <commande>` | Lancer avec les secrets en variables d'environnement |

| Option de `create resource` et `update resource` | Rôle |
| --- | --- |
| `-n, --name` · `-u, --username` · `-p, --password` · `--uri` · `-d, --description` | Champs courants |
| `-f, --folderParentID` · `--type` | Dossier · type, par exemple `v5-default` (`create`) |
| `--expiry` | Date RFC 3339 ou durée (`48h`) ; `none` pour l'enlever (`update`) |
| `--field clé=valeur` · `--secret-field clé=valeur` | Champs libres · champs secrets |

| Option de `share` | Rôle |
| --- | --- |
| `--id` · `-u, --user <uuid>` · `-g, --group <uuid>` | Objet · destinataires, option répétable |
| `-t, --type 1\|7\|15` | Lecture · modification · propriétaire |

```bash
passbolt create resource --name "SRV-WEB-01" --username admin --password "$MDP" --uri https://srv-web-01.corp.exemple.fr
passbolt share resource --id <uuid> --group <uuid> --type 7
DB_MDP='passbolt://<uuid>' passbolt exec -- ./sauvegarde.sh
```

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
