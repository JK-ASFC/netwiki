---
title: Lazydocker
description: Gérer ses conteneurs Docker depuis le terminal avec Lazydocker — installation, touches, fichier de configuration, commandes personnalisées et dépannage.
tags: [lazydocker, docker, compose, terminal]
icon: square-terminal
verifie: 2026-12-26
version_testee: Lazydocker 0.25.2 (Docker 29.10.2)
source: https://github.com/jesseduffield/lazydocker
---

**Lazydocker** affiche dans un terminal les conteneurs, services Compose, images, volumes et réseaux. Une touche suffit pour lire des journaux, redémarrer un service ou ouvrir un shell. Pratique en SSH, sans rien exposer sur le réseau.

## Installer

Il faut Docker 29 ou plus.

```bash
curl -LO https://github.com/jesseduffield/lazydocker/releases/download/v0.25.2/lazydocker_0.25.2_Linux_x86_64.tar.gz
tar xzf lazydocker_0.25.2_Linux_x86_64.tar.gz lazydocker
sudo install lazydocker /usr/local/bin/
lazydocker --version
```

| Système | Commande |
| --- | --- |
| macOS | `brew install lazydocker` |
| Windows | `scoop install lazydocker` ou `choco install lazydocker` |

> [!WARNING] Droits
> Lazydocker utilise le socket de Docker. Un compte du groupe `docker` a en pratique les droits root sur la machine : voir [[05-securite-exploitation|Sécurité de Docker]].

## Démarrer

```bash
lazydocker
```

Lancé dans un dossier contenant un fichier Compose, il affiche aussi les services du projet. On peut désigner le projet :

```bash
lazydocker --file compose.prod.yaml --project boutique
```

## Touches utiles

| Touche | Effet |
| --- | --- |
| `1` à `6` | Projet, services, conteneurs, images, volumes, réseaux |
| `[` et `]` | Onglet précédent ou suivant (journaux, statistiques, configuration) |
| `/` | Filtrer la liste |
| `m` | Journaux |
| `r`, `s`, `p` | Redémarrer, arrêter, mettre en pause |
| `E` | Ouvrir un shell dans le conteneur |
| `d` | Supprimer l'élément |
| `b` | Actions groupées, dont le nettoyage |
| `c` | Commandes personnalisées |
| `x` | Menu de toutes les touches |
| `q` | Quitter |

> [!WARNING] Suppression
> Sur un volume, `d` efface les **données**. Vérifier le panneau actif avant d'appuyer.

## Configurer

| Système | Fichier |
| --- | --- |
| Linux | `~/.config/lazydocker/config.yml` |
| macOS | `~/Library/Application Support/jesseduffield/lazydocker/config.yml` |
| Windows | `%APPDATA%\lazydocker\config.yml` |

`lazydocker --config` affiche les réglages par défaut. N'écrire que ceux que l'on change :

```yaml
logs:
  since: 24h
customCommands:
  containers:
    - name: bash
      attach: true
      command: 'docker exec -it {{ .Container.ID }} bash'
      serviceNames: []
```

Ici, on affiche les journaux des dernières 24 heures, et la touche `c` propose un `bash` dans le conteneur choisi.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Connexion à Docker refusée | Service arrêté ou droits manquants | Tester avec `docker ps` sous le même compte |
| Journaux vides | Seule la dernière heure est affichée | Augmenter `logs.since` |
| Panneau des services absent | Pas de fichier Compose dans le dossier | Se placer dans le projet ou utiliser `--file` |
| Sélection de texte impossible | La souris est captée par l'application | Maintenir Option (macOS) en glissant |

## Voir aussi

- [[04-compose|Docker Compose]].
- [[13-conteneurs/08-portainer/01-presentation-installation|Portainer]], dans le navigateur.
