---
title: Lefthook
description: Partager les hooks Git d'une équipe avec Lefthook — installation, contrôles avant commit et avant push, exécution en parallèle, réglages personnels et dépannage.
tags: [lefthook, git, hooks, qualité, pre-commit]
icon: webhook
verifie: 2026-12-26
version_testee: Lefthook 2.3.3
source: https://github.com/evilmartians/lefthook/tree/master/docs
---

**Lefthook** installe les mêmes [[03-serveur-hooks-depannage|hooks Git]] chez tous les développeurs, à partir d'un fichier du dépôt. C'est un seul binaire, sans dépendance, quel que soit le langage du projet. Il peut lancer les contrôles **en parallèle** et seulement sur les fichiers modifiés.

## Installer

```bash
curl -L -o lefthook https://github.com/evilmartians/lefthook/releases/download/v2.3.3/lefthook_2.3.3_Linux_x86_64
sudo install -m 0755 lefthook /usr/local/bin/lefthook
lefthook version
```

Il existe aussi des paquets par langage, plus simples à partager dans un projet :

| Projet | Commande |
| --- | --- |
| Node.js | `npm install --save-dev lefthook` |
| Python | `uv add --dev lefthook` ou `pipx install lefthook` |

## Écrire les contrôles

Fichier `lefthook.yml` à la racine du dépôt :

```yaml
pre-commit:
  parallel: true
  jobs:
    - name: json
      glob: "*.json"
      run: python3 -m json.tool {staged_files} > /dev/null
    - name: shell
      glob: "*.sh"
      run: bash -n {staged_files}

commit-msg:
  jobs:
    - name: message
      run: grep -qE '^(Ajout|Correction|Contenu) ' {1}

pre-push:
  jobs:
    - name: tests
      run: ./tests.sh
```

| Élément | Rôle |
| --- | --- |
| `{staged_files}` | Fichiers ajoutés au commit, filtrés par `glob` |
| `{1}` | Premier argument donné par Git, ici le fichier du message |
| `parallel: true` | Lance les contrôles ensemble ; par défaut, l'un après l'autre |
| `stage_fixed: true` | Ajoute au commit les fichiers corrigés par l'outil |

Un contrôle dont aucun fichier ne correspond est ignoré. Garder `pre-commit` rapide et placer les tests longs dans `pre-push`.

## Activer

```bash
lefthook validate
lefthook install
```

Chaque développeur lance `lefthook install` une fois après le clonage. Les hooks se mettent ensuite à jour quand le fichier change.

Pour essayer sans faire de commit :

```bash
lefthook run pre-commit --all-files
```

## Réglages personnels

`lefthook-local.yml` complète ou remplace le fichier commun. Le mettre dans `.gitignore` :

```yaml
pre-commit:
  jobs:
    - name: json
      skip: true
```

`lefthook dump` affiche la configuration finale.

## Contourner

```bash
LEFTHOOK=0 git commit -m "Correction urgente"
```

> [!NOTE] Un hook n'est pas une sécurité
> Chacun peut le contourner. Relancer les mêmes contrôles dans l'intégration continue, par exemple avec `lefthook run pre-commit --all-files`.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Aucun contrôle au commit | Hooks non installés | `lefthook check-install`, puis `lefthook install` |
| « no matching files » | `glob` ne correspond à aucun fichier ajouté | Vérifier `git add` et le motif |
| Fichiers corrigés absents du commit | `stage_fixed` absent | L'ajouter au contrôle |
| Commande introuvable | Outil absent du `PATH` de l'éditeur | Lancer le commit depuis un terminal pour comparer |

Pour tout retirer : `lefthook uninstall`.
