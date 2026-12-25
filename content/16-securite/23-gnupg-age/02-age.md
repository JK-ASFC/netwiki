---
title: age
description: age (BSD) — outil de chiffrement de fichiers moderne, simple et sans configuration : clés post-quantiques ou X25519 (age-keygen), destinataires multiples, chiffrement vers des clés SSH, chiffrement par phrase de passe, armure ASCII, intégration avec SOPS, greffons (YubiKey avec age-plugin-yubikey, TPM), installation Linux, Windows, macOS, implémentation Rust rage, et comparaison avec GnuPG.
tags: [age, chiffrement, x25519, sops, ssh, fichiers]
icon: info
verifie: 2026-12-22
version_testee: age 1.4.0
source: https://github.com/FiloSottile/age/blob/main/doc/age.1.ronn
---

**age** (« a-gué ») ne fait qu'une chose : **chiffrer des fichiers**, avec des clés courtes et sans trousseau ni configuration. Il convient pour chiffrer des sauvegardes, transmettre un secret ou protéger des fichiers dans Git avec [[24-sops/01-presentation-utilisation|SOPS]]. Pour les signatures et la messagerie, [[01-gnupg|GnuPG]] reste nécessaire.

| Système | Installation |
| --- | --- |
| Debian/Ubuntu, RHEL | `sudo apt install age` · `sudo dnf install age` |
| Windows | `winget install FiloSottile.age` |
| macOS | `brew install age` |

```bash
age-keygen -o ~/.config/age/cle.txt              # affiche la clé publique « age1… »
age -r age1qz…exemple -r age1xy…collegue -o secrets.tar.age secrets.tar     # plusieurs destinataires
age -d -i ~/.config/age/cle.txt -o secrets.tar secrets.tar.age
age -R ~/.ssh/id_ed25519.pub -o note.age note.txt                           # vers une clé SSH existante
age -d -i ~/.ssh/id_ed25519 note.age
age -p -o sauvegarde.tar.age sauvegarde.tar                                 # phrase de passe
age -a -r age1qz…exemple message.txt                                        # sortie ASCII (copier-coller)
tar czf - /etc | age -r age1qz…exemple > etc-$(date +%F).tar.gz.age         # sauvegarde chiffrée à la volée
```

> [!WARNING]
> Depuis la version 1.4, `age-keygen` crée par défaut des clés **post-quantiques** (ML-KEM-768 + X25519) : la clé publique commence par `age1pq1` et compte environ 2 000 caractères. Un fichier ne peut pas être chiffré à la fois pour une clé post-quantique et une clé classique (`age1…`). Si vos correspondants ont encore d'anciennes clés ou une version ancienne d'age, générez une clé classique avec `age-keygen -pq=false`.

Clé sur **YubiKey** : `age-plugin-yubikey` (la clé privée reste dans la clé matérielle). Conserver une **clé de secours** hors ligne parmi les destinataires des sauvegardes.

## Destinataires et identités

Une clé publique étant longue, mieux vaut un **fichier de destinataires**, à versionner avec le projet :

```bash
age-keygen -y ~/.config/age/cle.txt >> destinataires.txt      # clé publique tirée de la clé privée
age -R destinataires.txt -o secrets.tar.age secrets.tar        # une clé par ligne, # pour les commentaires
age -e -i ~/.config/age/cle.txt -o note.age note.txt           # chiffrer pour soi-même
age-inspect secrets.tar.age                                    # type de destinataires et tailles, sans déchiffrer
```

| Préfixe | Nature |
| --- | --- |
| `age1pq1…` | Clé publique post-quantique (défaut depuis 1.4) |
| `age1…` | Clé publique classique X25519 |
| `AGE-SECRET-KEY-PQ-1…`, `AGE-SECRET-KEY-1…` | Clés **privées** : jamais dans un dépôt |
| `age1tag1…`, `age1tagpq1…` | Clé détenue par un matériel |
| `ssh-ed25519`, `ssh-rsa` | Clé SSH existante (RSA de 2048 bits au moins) |

Les clés SSH sont une commodité : leur usage révèle à quelle clé publique le fichier est destiné, et une clé conservée dans `ssh-agent` ou sur un jeton matériel ne fonctionne pas.

## Passage au post-quantique

age avertit quand une clé classique est utilisée ; une future version refusera de chiffrer avec. Pour s'y préparer :

```bash
export AGE_PQC_REQUIRED=ALLOW_ONLY_DECRYPT      # refuse dès maintenant de chiffrer avec d'anciennes clés
export AGE_PQC_WARNINGS=VERBOSE                 # indique quelles clés remplacer
```

Les fichiers déjà chiffrés restent lisibles : les conserver suppose de garder l'ancienne clé privée, ou de les rechiffrer avec la nouvelle.

## Protéger la clé privée

```bash
age-keygen | age -p -o ~/.config/age/cle.age        # clé elle-même chiffrée par phrase de passe
age -d -i ~/.config/age/cle.age -o secrets.tar secrets.tar.age   # la phrase est demandée
```

Dans une CI, stocker la clé dans le coffre à secrets et la fournir sans fichier : `age -d -i <(echo "$CLE_AGE") secrets.tar.age`. age ne **signe** pas : il garantit qu'un fichier n'a pas été altéré, mais pas qui l'a produit.

Commandes : [[90-aide-memoire|aide-mémoire]] · [[03-reference-commandes|Référence complète des commandes]].
