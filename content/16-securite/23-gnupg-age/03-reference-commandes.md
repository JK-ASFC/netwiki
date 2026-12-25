---
title: Référence complète des commandes
description: Référence exhaustive de gpg 2.4 (clés, chiffrement, signature, import et export, serveurs de clés, carte, scripts), de gpgv, gpgconf, gpg-connect-agent et gpgtar, puis d'age 1.4 (age, age-keygen, age-inspect et greffons) — commandes, options et exemples.
tags: [gnupg, gpg, gpgconf, age, chiffrement, signature, référence, commandes]
icon: terminal
verifie: 2026-12-25
version_testee: GnuPG 2.4.4, age 1.4.0
source: https://www.gnupg.org/documentation/manuals/gnupg/
---

Référence relevée avec l'aide et la liste des options de chaque outil. Explications : [[01-gnupg|GnuPG]] · [[02-age|age]].

## `gpg` — clés

| Commande | Rôle |
| --- | --- |
| `--quick-generate-key <id> [algo] [usage] [durée]` | Créer sans dialogue ; `--generate-key` et `--full-generate-key` posent des questions |
| `--quick-add-key <empreinte> [algo] [usage] [durée]` | Ajouter une sous-clé : usages `sign`, `encr`, `auth` |
| `--quick-set-expire <empreinte> <durée> ['*' \| sous-clés]` | Changer l'expiration ; `'*'` pour toutes les sous-clés |
| `--quick-add-uid` · `--quick-revoke-uid` · `--quick-set-primary-uid` | Identités : ajouter · révoquer · choisir la principale |
| `--quick-add-adsk` | Ajouter une sous-clé de déchiffrement supplémentaire (ADSK) |
| `--edit-key` | Mode interactif : `trust`, `expire`, `adduid`, `keytocard`, `save` |
| `--change-passphrase` | Changer la phrase de passe |
| `--generate-revocation` · `--generate-designated-revocation` | Certificat de révocation · par un tiers désigné |
| `--delete-keys` · `--delete-secret-keys` · `--delete-secret-and-public-keys` | Supprimer : publique · privée · les deux |

```bash
gpg --quick-generate-key "Alice <alice@corp.exemple.fr>" ed25519 cert 2y      # clé principale de certification
gpg --quick-add-key <empreinte> ed25519 sign 1y
gpg --quick-add-key <empreinte> cv25519 encr 1y
gpg --quick-set-expire <empreinte> 1y '*'
```

### Lister et contrôler

| Commande ou option | Rôle |
| --- | --- |
| `-k, --list-keys` · `-K, --list-secret-keys` · `--fingerprint` | Clés publiques · privées · avec empreintes |
| `--list-signatures` · `--check-signatures` | Signatures · les vérifier |
| `--show-keys <f>` | Voir un fichier de clé **sans l'importer** |
| `--list-packets <f>` | Structure d'un fichier OpenPGP |
| `--card-status` · `--edit-card` · `--change-pin` | Carte à puce ou YubiKey |
| `--with-colons` · `--with-keygrip` · `--with-subkey-fingerprint` · `--with-wkd-hash` | Sortie pour scripts · identifiant interne · sous-clés · empreinte WKD |
| `--keyid-format none\|short\|0xshort\|long\|0xlong` · `--list-options` | Forme des identifiants · détails affichés (`--list-options help`) |

### Importer, exporter, certifier

| Commande | Rôle |
| --- | --- |
| `--import` · `--export` | Importer · exporter les clés publiques |
| `--export-secret-keys` · `--export-secret-subkeys` | Clés privées · sous-clés seulement (poste sans clé principale) |
| `--export-ssh-key` | Clé d'authentification au format SSH |
| `--export-ownertrust` · `--import-ownertrust` | Niveaux de confiance, à sauvegarder avec les clés |
| `--sign-key` · `--lsign-key` · `--quick-sign-key` · `--quick-lsign-key` · `--quick-revoke-sig` | Certifier une clé · localement · sans dialogue · retirer |
| `--receive-keys` · `--send-keys` · `--search-keys` · `--refresh-keys` · `--fetch-keys <url>` | Serveurs de clés |
| `--locate-keys` · `--locate-external-keys` | Trouver par adresse (WKD) · sans regarder le trousseau |
| `--update-trustdb` · `--check-trustdb` | Base de confiance |

## `gpg` — chiffrer et signer

| Commande | Rôle |
| --- | --- |
| `-e, --encrypt` · `-d, --decrypt` · `-c, --symmetric` | Chiffrer · déchiffrer · par phrase de passe |
| `-s, --sign` · `--clear-sign` · `-b, --detach-sign` | Signer · en clair · dans un fichier séparé |
| `--verify <signature> [fichier]` | Vérifier |
| `--print-md <algo>` · `--enarmor` · `--dearmor` | Empreinte · vers ASCII · vers binaire |

| Option | Rôle |
| --- | --- |
| `-r, --recipient` · `-R, --hidden-recipient` · `-f, --recipient-file` | Destinataire · masqué · clé lue dans un fichier |
| `-u, --local-user` · `--default-key` | Clé utilisée pour signer |
| `--encrypt-to` · `--default-recipient-self` · `--group nom=clés` | S'ajouter toujours · par défaut soi-même · groupe |
| `-a, --armor` · `-o, --output` · `--textmode` · `-z <n>` | ASCII · fichier produit · texte · compression |
| `--multifile` | Traiter plusieurs fichiers avec `-e`, `-d` ou `--verify` |
| `--throw-keyids` · `--set-notation` · `--sender` | Cacher les destinataires · annotation · adresse de l'expéditeur |
| `--assert-signer <empreinte>` | Exiger ce signataire lors d'une vérification |

```bash
gpg -e -s -a -r alice@corp.exemple.fr -r bob@corp.exemple.fr rapport.pdf
gpg --armor --export-secret-subkeys <empreinte> > sous-cles.asc
gpg --verify archive.tar.gz.asc archive.tar.gz
```

## `gpg` — options de fonctionnement

| Option | Rôle |
| --- | --- |
| `--homedir` · `--keyring` · `--no-default-keyring` · `--options <f>` | Autre dossier · autre trousseau · sans celui par défaut · autre configuration |
| `--batch` · `--yes` · `--no` · `--no-tty` · `-n, --dry-run` | Sans dialogue · répondre oui · non · sans terminal · essai |
| `--pinentry-mode loopback` · `--passphrase-fd <n>` · `--passphrase-file <f>` | Phrase de passe fournie par un script |
| `--status-fd <n>` · `--logger-fd` · `--log-file` · `-v` · `-q` | Résultats lisibles par un programme · journaux |
| `--trust-model pgp\|classic\|tofu\|tofu+pgp\|direct\|always\|auto` · `--always-trust` | Modèle de confiance · tout accepter |
| `--keyserver <url>` · `--auto-key-retrieve` · `--auto-key-locate` · `--disable-dirmngr` | Recherche de clés · aucun accès réseau |
| `--cipher-algo` · `--digest-algo` · `--s2k-mode` · `--s2k-count` · `--compliance` | Algorithmes imposés (à éviter : préférer les réglages par défaut) |
| `--no-symkey-cache` · `--use-keyboxd` · `--exit-on-status-write-error` | Sans mémoire des phrases · base de clés partagée · arrêt si la sortie d'état échoue |

`gpg --dump-options` liste toutes les options reconnues par la version installée.

Pour contrôler une signature dans un script, préférer `gpgv` : il n'accepte que les clés du trousseau indiqué.

```bash
gpg --export editeur@exemple.fr > editeur.gpg
gpgv --keyring ./editeur.gpg archive.tar.gz.asc archive.tar.gz && echo "signature valide"
```

## `gpgconf`, `gpg-connect-agent`, `gpgtar`

| Commande | Rôle |
| --- | --- |
| `gpgconf --list-components` · `-L, --list-dirs` · `-X, --show-configs` · `-V, --show-versions` | Composants · dossiers et sockets · configuration · versions |
| `gpgconf -K, --kill <composant\|all>` · `-R, --reload` · `--launch` | Arrêter · recharger · démarrer `gpg-agent`, `scdaemon`, `dirmngr` |
| `gpgconf --check-programs` · `--check-options <c>` · `--list-options <c>` · `--apply-defaults` | Contrôles et réglages |
| `gpg-connect-agent 'keyinfo --list' /bye` · `reloadagent /bye` · `killagent /bye` | Interroger · recharger · arrêter l'agent |
| `gpgtar -e -r <id> -o f.tar.gpg <dossier>` · `-d` · `-t` · `-s` | Archive chiffrée : créer · extraire · lister · signer |

`gpgtar` accepte aussi `-c` (phrase de passe), `-C` (dossier de travail), `-T` (liste de fichiers) et `--skip-crypto` (archive simple).

## `age`

```bash
age-keygen -o cle.txt
age -R destinataires.txt -o sauvegarde.tar.age sauvegarde.tar
age -d -i cle.txt -o sauvegarde.tar sauvegarde.tar.age
```

| Option de `age` | Rôle |
| --- | --- |
| `-e, --encrypt` (défaut) · `-d, --decrypt` | Chiffrer · déchiffrer |
| `-r, --recipient` · `-R, --recipients-file` | Clé publique age ou SSH · fichier de clés ; options répétables |
| `-i, --identity` | Clé privée age ou SSH ; avec `-e`, chiffrer pour sa propre clé |
| `-p, --passphrase` | Chiffrer par phrase de passe |
| `-j <greffon>` | Utiliser un greffon sans données supplémentaires |
| `-a, --armor` · `-o, --output` · `--version` | ASCII · fichier produit (**écrasé** s'il existe) · version |

| Outil | Rôle |
| --- | --- |
| `age-keygen [-o f]` | Clé hybride post-quantique ; `-pq=false` pour une clé X25519 classique. Refuse d'écraser un fichier |
| `age-keygen -y [-o f] <clé>` | Clé publique à partir de la clé privée |
| `age-inspect [--json] <f>` | Destinataires, protection post-quantique et taille, sans déchiffrer |
| `age-plugin-batchpass` | Phrase de passe lue dans `AGE_PASSPHRASE` ou `AGE_PASSPHRASE_FD` |
| `age-plugin-pq` · `age-plugin-tag` · `age-plugin-tagpq` | Apportent les nouveaux types de clés aux versions d'age antérieures à la 1.3 |

```bash
AGE_PASSPHRASE="$SECRET" age -e -j batchpass -o f.age f       # préférer une clé quand c'est possible
```

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
