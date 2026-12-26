---
title: Bazel
description: Construire et tester un projet avec Bazel — installation par Bazelisk, MODULE.bazel, règles C++, tests, requêtes sur les dépendances, cache et dépannage.
tags: [bazel, bazelisk, compilation, monorepo, tests]
icon: blocks
verifie: 2026-12-26
version_testee: Bazel 9.4.0
source: https://github.com/bazelbuild/bazel/tree/master/docs
---

**Bazel** construit et teste des projets de grande taille, en plusieurs langages. Il connaît **toutes les dépendances** de chaque élément et ne refait que ce qui a changé. Chaque étape tourne dans un bac à sable : une dépendance oubliée provoque une erreur au lieu de marcher par hasard.

Pour un petit projet, [[30-developpement-api/02-cmake-ninja-meson/01-presentation-utilisation|CMake ou Meson]] demandent moins d'efforts.

## Installer

La méthode conseillée est **Bazelisk**, qui télécharge la version demandée par chaque projet :

```bash
npm install -g @bazel/bazelisk
bazel --version
```

Écrire la version voulue dans un fichier `.bazelversion`, à mettre dans Git :

```text
9.4.0
```

On peut aussi prendre le programme directement :

```bash
curl -L -o bazel https://github.com/bazelbuild/bazel/releases/download/9.4.0/bazel-9.4.0-linux-x86_64
sudo install -m 0755 bazel /usr/local/bin/bazel
```

## Un premier projet en C++

`MODULE.bazel` nomme le projet et ses dépendances :

```python
module(name = "bonjour", version = "0.1.0")

bazel_dep(name = "rules_cc", version = "0.2.14")
```

`BUILD.bazel` décrit ce qu'il faut construire :

```python
load("@rules_cc//cc:defs.bzl", "cc_binary", "cc_library", "cc_test")

cc_library(
    name = "calcul",
    srcs = ["calcul.cc"],
    hdrs = ["calcul.h"],
)

cc_binary(
    name = "bonjour",
    srcs = ["bonjour.cc"],
    deps = [":calcul"],
)

cc_test(
    name = "calcul_test",
    size = "small",
    srcs = ["calcul_test.cc"],
    deps = [":calcul"],
)
```

## Construire et tester

```bash
bazel build //:bonjour
bazel-bin/bonjour
bazel test //...
bazel test --test_output=errors //...
```

| Écriture | Sens |
| --- | --- |
| `//:bonjour` | Cible `bonjour` à la racine |
| `//outils/lecteur:tests` | Cible `tests` du dossier `outils/lecteur` |
| `//...` | Toutes les cibles du projet |
| `:calcul` | Cible du même dossier |

Un test réussi n'est pas relancé tant que rien n'a changé.

## Comprendre les dépendances

```bash
bazel query 'deps(//:bonjour)' --noimplicit_deps     # de quoi dépend le programme
bazel query 'rdeps(//..., //:calcul)'                # ce qui dépend de la bibliothèque
```

La seconde commande montre ce qu'un changement risque de casser.

## Cache et réglages

Les options communes vont dans `.bazelrc` :

```text
build --disk_cache=~/.cache/bazel-disque
test --test_output=errors
```

Ce cache sur disque est partagé entre plusieurs copies du projet. Un cache distant peut servir toute une équipe : voir la documentation, et ne laisser que l'intégration continue y **écrire**.

Ajouter les liens créés par Bazel au `.gitignore` :

```text
/bazel-*
```

## Nettoyer

```bash
bazel info output_base     # dossier de travail, hors du projet
bazel clean
bazel shutdown             # arrête le serveur resté en mémoire
```

`clean` est rarement utile : Bazel sait ce qui a changé.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Fichier d'en-tête introuvable | Dépendance non déclarée | L'ajouter à `hdrs` ou `deps` |
| Règle `cc_binary` inconnue | Ligne `load` ou `bazel_dep` absente | Déclarer `rules_cc` comme ci-dessus |
| Téléchargement refusé en entreprise | Registre des modules bloqué | Autoriser `bcr.bazel.build` et GitHub, ou définir `--registry` |
| Beaucoup de mémoire utilisée | Serveur Bazel resté actif | `bazel shutdown` |
