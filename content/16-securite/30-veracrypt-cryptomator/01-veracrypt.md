---
title: VeraCrypt
description: VeraCrypt — chiffrement de conteneurs, de partitions et du disque système Windows, successeur de TrueCrypt : installation et vérification PGP, création, montage et démontage en ligne de commande, Argon2id et PIM, fichiers clés, sauvegarde des en-têtes, volume caché, TRIM, commandes Windows, anciens volumes TrueCrypt et dépannage.
tags: [veracrypt, chiffrement, conteneur, truecrypt, argon2]
icon: lock
verifie: 2026-12-26
version_testee: VeraCrypt 1.26.31
source: https://github.com/veracrypt/VeraCrypt/tree/master/doc/html/en
---

**VeraCrypt** chiffre un **conteneur** (un fichier monté comme un disque), une **partition** ou une clé USB, et sous Windows le **disque système**. Le même volume s'ouvre sous Windows, Linux et macOS.

| Besoin | Outil conseillé |
| --- | --- |
| Clé USB ou conteneur lu sur plusieurs systèmes | **VeraCrypt** |
| Disque système d'un parc Windows | [[11-bitlocker/01-presentation-activation\|BitLocker]], administrable par stratégie |
| Dossier synchronisé dans un service en ligne | [[02-cryptomator\|Cryptomator]] |
| Fichier isolé à transmettre | [[23-gnupg-age/02-age\|age]] |

## Installation

- **Windows** (10 1809 ou plus récent, 11, Server 2019 ou plus récent) et **macOS** (12 ou plus récent) : installeur du site officiel.
- **Linux** : paquet de la version, avec ou sans interface graphique. Exemple pour un serveur Ubuntu 24.04 :

```bash
wget https://github.com/veracrypt/VeraCrypt/releases/download/VeraCrypt_1.26.31/veracrypt-console-1.26.31-Ubuntu-24.04-amd64.deb
sudo apt install ./veracrypt-console-1.26.31-Ubuntu-24.04-amd64.deb
veracrypt --text --version
veracrypt --text --test          # autotest des algorithmes
```

Vérifier la signature PGP du paquet avant de l'installer. L'empreinte de la clé du projet est `5069A233D55A0EEB174A5FC3821ACD02680D16DE` :

```bash
gpg --import VeraCrypt_PGP_public_key.asc
gpg --fingerprint 0x680D16DE
gpg --verify veracrypt-console-1.26.31-Ubuntu-24.04-amd64.deb.sig veracrypt-console-1.26.31-Ubuntu-24.04-amd64.deb
```

## Créer et utiliser un conteneur

La commande sans autre option pose toutes les questions :

```bash
veracrypt --text --create
```

En une ligne, mot de passe demandé au clavier :

```bash
veracrypt --text --create coffre.hc --size=2G --volume-type=normal \
  --encryption=AES --hash=argon2id --filesystem=ext4 --pim=0 -k "" \
  --random-source=/dev/urandom

sudo mkdir -p /mnt/coffre
veracrypt --text --pim=0 -k "" --protect-hidden=no coffre.hc /mnt/coffre
veracrypt --text --list
veracrypt --text --unmount coffre.hc
```

- `--filesystem=FAT` ou `exFAT` pour un volume lu aussi sous Windows et macOS.
- `-k ""` signifie « aucun fichier clé », `--pim=0` « valeur par défaut » : sans eux, l'outil pose la question.
- `-m ro` monte en lecture seule. `--unmount` sans nom démonte tout.
- `--quick` va plus vite mais laisse voir quelle part du volume est utilisée.

> [!WARNING]
> `--password` rend le mot de passe visible dans la liste des processus et l'historique. Dans un script, utiliser `--stdin --non-interactive` et lire le secret dans un fichier protégé.

```bash
veracrypt --text --stdin --non-interactive --pim=0 -k "" --protect-hidden=no \
  coffre.hc /mnt/coffre < /root/.secret-coffre
```

Seul root doit pouvoir lire ce fichier : `sudo chmod 600 /root/.secret-coffre`.

## Dérivation de clé et PIM

| Fonction | Par défaut | Le PIM règle |
| --- | --- | --- |
| **Argon2id**, conseillé pour les nouveaux volumes hors système | 416 Mio et 6 passes (PIM 12) | Mémoire et temps |
| PBKDF2-HMAC (SHA-512, SHA-256, BLAKE2s, Whirlpool, Streebog) | 500 000 itérations (PIM 485) | 15 000 + PIM × 1000 itérations |

Un PIM choisi devient un **second secret** : l'oublier empêche d'ouvrir le volume.

## Protéger l'accès

```bash
# Fichier clé : exigé en plus du mot de passe
veracrypt --text --create-keyfile cle.key

# Changer le mot de passe
veracrypt --text --change coffre.hc

# Sauvegarder puis restaurer les en-têtes
veracrypt --text --backup-headers coffre.hc
veracrypt --text --restore-headers coffre.hc
```

L'**en-tête** contient la clé du volume : abîmé, il rend toutes les données illisibles. Une copie est incluse dans le volume, une autre doit être gardée ailleurs.

Changer le mot de passe **ne change pas la clé**. Qui possède une ancienne copie du volume et l'ancien mot de passe peut toujours l'ouvrir. En cas de doute, créer un nouveau volume et y déplacer les données.

## Volume caché

Un second volume peut être logé dans l'espace libre du premier. Le mot de passe saisi décide lequel s'ouvre, et rien ne permet de prouver l'existence du second. Écrire dans le volume extérieur peut **détruire** le volume caché : le monter avec `--protect-hidden=yes`, qui refuse les écritures dans sa zone. Le projet conseille l'interface graphique pour créer ces volumes.

## Windows en ligne de commande

```batch
rem Monter avec demande du mot de passe, sans fenêtre principale
veracrypt /q /v D:\coffre.hc /l X

rem Démonter X, puis tout démonter
veracrypt /q /u X
veracrypt /q /u

rem Créer un conteneur
"C:\Program Files\VeraCrypt\VeraCrypt Format.exe" /create D:\coffre.hc /size 100M /password MOTDEPASSE /hash sha512 /encryption AES /filesystem FAT
```

Pour le disque système, passer par *Système → Chiffrer la partition/le disque système* et conserver le **disque de secours** : il répare le chargeur de démarrage, mais ne remplace pas le mot de passe.

## Bonnes pratiques

- **Sauvegarder les fichiers, pas le conteneur ouvert.** Créer un second volume avec l'assistant et y copier les fichiers. Ne pas dupliquer un conteneur existant pour s'en servir comme second volume : les deux auraient la même clé.
- **SSD** : sous Linux, TRIM traverse le volume et révèle les zones libres. `-m nokernelcrypto` le bloque, au prix des performances.
- Démonter avant l'**hibernation** : elle recopie la mémoire, donc les clés, sur le disque. Sans effet si le disque système est lui-même chiffré.
- Un conteneur ne se monte que sur **une machine à la fois** en écriture. Pour un accès partagé, le monter sur un serveur et partager son contenu.

## Anciens volumes

Depuis la version **1.26**, VeraCrypt n'ouvre plus les volumes TrueCrypt, ni ceux qui utilisent RIPEMD-160 ou GOST89. Convertir avec VeraCrypt **1.25.9** (nouveau format ou autre fonction de hachage). Un volume en GOST89 doit être recréé.

## Dépannage

| Symptôme | Cause et solution |
| --- | --- |
| Mot de passe refusé alors qu'il est juste | PIM ou fichier clé oublié, clavier différent, ancien algorithme, en-tête abîmé : essayer `-m headerbak` |
| `Volume uses an old algorithm that has been removed` | Volume d'avant 1.26 : voir ci-dessus |
| `Incompatible libdevmapper … and kernel driver` | device-mapper absent (conteneur, noyau minimal) : `-m nokernelcrypto` |
| `unknown filesystem type` | Module du système de fichiers absent du noyau : autre format, ou `--filesystem=none` pour intervenir sur le périphérique |
| Démontage impossible | Un programme utilise le volume : `lsof +f -- /mnt/coffre`, puis `--force` en dernier recours |

Suite : [[02-cryptomator|Cryptomator]] · [[90-aide-memoire|aide-mémoire]].
