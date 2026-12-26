---
title: GoReleaser
description: Publier un logiciel avec GoReleaser — configuration, essai local, archives et paquets deb et rpm, publication depuis une étiquette Git et GitHub Actions.
tags: [goreleaser, go, publication, ci, paquets]
icon: package-check
verifie: 2026-12-26
version_testee: GoReleaser 2.20.7
source: https://github.com/goreleaser/goreleaser/tree/main/www/content
---

**GoReleaser** part d'une **étiquette Git** et fabrique tout ce qu'il faut pour publier : programmes pour chaque système, archives, paquets, sommes de contrôle, notes de version. Il envoie ensuite le tout sur GitHub, GitLab ou Gitea. Né pour Go, il sait aussi construire d'autres langages.

L'édition libre couvre cette fiche. Une édition Pro payante ajoute des fonctions.

## Installer

```bash
curl -LO https://github.com/goreleaser/goreleaser/releases/download/v2.20.7/goreleaser_Linux_x86_64.tar.gz
tar xzf goreleaser_Linux_x86_64.tar.gz goreleaser
sudo install goreleaser /usr/local/bin/
goreleaser --version
```

Go doit être installé pour construire un projet Go.

## Préparer le projet

```bash
goreleaser init
```

La commande crée `.goreleaser.yaml` et ajoute `dist/` au `.gitignore`. Réduire ensuite le fichier au nécessaire :

```yaml
version: 2

before:
  hooks:
    - go mod tidy

builds:
  - main: ./...
    env:
      - CGO_ENABLED=0
    goos: [linux, windows]
    goarch: [amd64, arm64]

archives:
  - formats: [tar.gz]
    format_overrides:
      - goos: windows
        formats: [zip]

nfpms:
  - maintainer: Jean <jean@exemple.fr>
    description: Dit bonjour
    formats: [deb, rpm]
```

La section `nfpms` fabrique les paquets Debian et Red Hat, sans outil supplémentaire. Le numéro de version est placé dans la variable `main.version` du programme :

```go
var version = "dev"
```

## Essayer sans publier

```bash
goreleaser check
goreleaser build --single-target --snapshot --clean
goreleaser release --snapshot --clean
ls dist/
```

`--snapshot` construit tout **sans rien envoyer**. `--clean` vide d'abord `dist/`. `check` a besoin que le dépôt Git ait une adresse distante.

## Publier

```bash
git tag -a v0.1.0 -m "Première version"
git push origin v0.1.0
export GITHUB_TOKEN="$(cat ~/.secrets/github-publication)"
goreleaser release --clean
```

Le dépôt doit être propre et l'étiquette posée sur le commit courant. Pour relire avant de rendre public, ajouter `--draft` : la version reste en brouillon.

## Automatiser avec GitHub Actions

```yaml
name: publication
on:
  push:
    tags: ["*"]
permissions:
  contents: write
jobs:
  goreleaser:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
      - uses: actions/setup-go@v7
        with:
          go-version: stable
      - uses: goreleaser/goreleaser-action@v7
        with:
          distribution: goreleaser
          version: "~> v2"
          args: release --clean
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

`fetch-depth: 0` récupère tout l'historique, nécessaire aux notes de version.

## Dépannage

| Message | Cause | Solution |
| --- | --- | --- |
| « no remote configured to list refs from » | Dépôt sans adresse distante | `git remote add origin …` |
| « missing GITHUB_TOKEN, GITLAB_TOKEN and GITEA_TOKEN » | Jeton absent | Définir la variable, ou utiliser `--snapshot` |
| Dépôt signalé comme modifié | Fichiers non validés | Faire un commit ; vérifier que `go mod tidy` ne change rien |
| Notes de version vides en CI | Historique incomplet | `fetch-depth: 0` |

## Voir aussi

- [[14-devops/16-chaine-approvisionnement/01-sbom-signature-attestations|SBOM, signature et attestations]], à ajouter à ses publications.
