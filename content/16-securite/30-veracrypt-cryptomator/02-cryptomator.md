---
title: Cryptomator
description: Cryptomator — coffres chiffrés fichier par fichier pour le stockage en ligne (Dropbox, OneDrive, Nextcloud) : ce qui est chiffré ou non, installation Windows, macOS, Linux, création, clé de récupération, types de volume WinFsp, FUSE et WebDAV, cryptomator-cli sur un serveur, conflits de synchronisation, sauvegarde, restauration et dépannage.
tags: [cryptomator, chiffrement, cloud, coffre, fuse]
icon: cloud
verifie: 2026-12-26
version_testee: cryptomator-cli 0.7.1
source: https://github.com/cryptomator/docs
---

**Cryptomator** chiffre des fichiers **avant** leur envoi vers un stockage en ligne. Un *coffre* est un simple dossier : chaque fichier y est chiffré à part, donc seule la partie modifiée est synchronisée, à l'inverse d'un conteneur [[01-veracrypt|VeraCrypt]] qu'il faut renvoyer en bloc.

| Chiffré | Visible par l'hébergeur |
| --- | --- |
| Contenu des fichiers | Taille des fichiers |
| Noms des fichiers et dossiers | Nombre de fichiers et de dossiers |
| Arborescence, masquée | Dates de création, de modification et d'accès |

Cryptomator ne protège pas un poste infecté, ni les copies temporaires que d'autres logiciels font d'un fichier ouvert. Le compléter par le chiffrement du disque.

## Installation de l'application

| Système | Méthode |
| --- | --- |
| Windows | Installeur `.exe`, qui ajoute WinFsp |
| macOS | `.dmg`, puis **macFUSE** (Intel) ou **FUSE-T** (Apple Silicon) ; sans eux, WebDAV |
| Linux | AppImage (conseillée par le projet), Flatpak, PPA ou AUR |
| Android, iOS | Applications séparées |

## Créer un coffre

1. Bouton `+`, nouveau coffre, choisir un emplacement **dans le dossier synchronisé**.
2. Choisir un mot de passe long. Il ne pourra pas être renforcé après coup : le changer protège autrement la même clé.
3. **Créer la clé de récupération** et l'imprimer ou la ranger dans un gestionnaire de mots de passe. Elle permet de redéfinir le mot de passe, et vaut autant que lui.
4. Déverrouiller et travailler **uniquement** dans le lecteur monté, jamais dans le dossier chiffré.

> [!WARNING]
> Mot de passe et clé de récupération perdus : les données le sont aussi. Il n'existe aucun autre recours.

## Type de volume

*Préférences → Lecteur virtuel* choisit la valeur par défaut, *Options du coffre → Montage* la remplace pour un coffre.

| Type | Système | Remarque |
| --- | --- | --- |
| WinFsp, WinFsp (Local Drive) | Windows | Le second est nécessaire pour monter dans un dossier ou pour un autre compte |
| macFUSE, FUSE-T | macOS | Les deux ne peuvent pas servir en même temps |
| FUSE | Linux | Paquet `fuse3` |
| WebDAV | Tous | Repli compatible partout, plus lent |

## En ligne de commande : cryptomator-cli

`cryptomator-cli` ouvre un coffre sur un serveur sans écran, par exemple pour une sauvegarde.

```bash
curl -L https://github.com/cryptomator/cli/releases/download/0.7.1/cryptomator-cli-0.7.1-linux-x64.zip -o cryptomator-cli.zip
sudo unzip cryptomator-cli.zip -d /opt
sudo ln -s /opt/cryptomator-cli/bin/cryptomator-cli /usr/local/bin/cryptomator-cli
sudo apt install fuse3
cryptomator-cli list-mounters
```

```bash
# Mot de passe dans un fichier protégé
install -m 600 /dev/null ~/.coffre-mdp
read -rs MDP && printf '%s' "$MDP" > ~/.coffre-mdp ; unset MDP

cryptomator-cli create --password:file=$HOME/.coffre-mdp /srv/coffre

mkdir -p ~/coffre-ouvert
cryptomator-cli unlock --password:file=$HOME/.coffre-mdp \
  --mounter=org.cryptomator.frontend.fuse.mount.LinuxFuseMountProvider \
  --mountPoint=$HOME/coffre-ouvert /srv/coffre
```

La commande reste au premier plan : `Ctrl+C` referme le coffre. Le mot de passe peut aussi venir de `--password:stdin` ou d'une variable avec `--password:env=NOM`.

Sans FUSE, servir le coffre en WebDAV sur la machine locale :

```bash
cryptomator-cli unlock --password:file=$HOME/.coffre-mdp \
  --mounter=org.cryptomator.frontend.webdav.mount.FallbackMounter \
  --loopbackPort=8080 --volumeId=coffre /srv/coffre
curl http://localhost:8080/coffre/test.txt
```

> [!WARNING]
> En WebDAV, tout programme de la machine peut lire le coffre ouvert, sans mot de passe. À éviter sur un serveur partagé.

## Synchronisation, sauvegarde et restauration

- **Conflits** : si deux postes modifient le même fichier, le service en ligne crée une seconde copie. Cryptomator la montre avec un suffixe, par exemple `rapport (1).odt`. Comparer, puis supprimer la copie inutile.
- **Sauvegarder** le dossier du coffre entier : `d/`, `vault.cryptomator` et `masterkey.cryptomator`. Sans ce dernier, seule la clé de récupération permet de le recréer.
- **Restaurer** : remettre le coffre **complet** dans un dossier à part, hors du dossier synchronisé, l'ouvrir comme un second coffre avec le mot de passe de l'époque, puis copier les fichiers voulus. Les noms étant chiffrés, chercher un fichier dans la sauvegarde brute ne mène à rien.

Pour partager des coffres en entreprise avec des comptes et des groupes, l'éditeur propose **Cryptomator Hub**, hébergeable soi-même.

## Dépannage

| Symptôme | Cause et solution |
| --- | --- |
| `InvalidPassphraseException` | Mot de passe faux : vérifier le fichier, qui doit être en UTF-8, et la disposition du clavier utilisée à la création |
| `GRACEFUL UNMOUNT FAILED` | Fichier encore ouvert : le fermer, puis `fusermount -u ~/coffre-ouvert` |
| Coffre en lecture seule sous Windows | Plusieurs comptes AD ou Entra ouverts : choisir *WinFsp (Local Drive)* |
| Onglet *Mot de passe* grisé | `masterkey.cryptomator` absent : le remettre, ou passer par la clé de récupération |
| « Cryptomator needs to be restarted » sous macOS | Passage de macFUSE à FUSE-T : redémarrer l'application |
| Un programme refuse le lecteur WebDAV | Limite de WebDAV, comme 4 Go par fichier sous Windows : installer FUSE ou WinFsp |

Suite : [[90-aide-memoire|aide-mémoire]].
