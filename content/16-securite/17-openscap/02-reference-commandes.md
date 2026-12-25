---
title: Référence complète des commandes
description: Référence exhaustive d'oscap (info, xccdf eval, remediate et generate, oval, ds, cpe, cvss, cve, cvrf), d'autotailor pour adapter un profil et des outils oscap-ssh, oscap-chroot, oscap-podman, oscap-docker, oscap-vm et scap-as-rpm — toutes les options, codes de retour et exemples.
tags: [openscap, oscap, scap, xccdf, oval, autotailor, conformité, référence, commandes]
icon: terminal
verifie: 2026-12-25
version_testee: OpenSCAP 1.3.9
source: https://static.open-scap.org/openscap-1.3/oscap_user_manual.html
---

Référence relevée avec l'aide de chaque sous-commande. Explications : [[01-presentation-installation|présentation et installation]].

```bash
oscap [options générales] module opération [options] fichier
oscap xccdf eval -h          # aide de n'importe quelle opération
oscap -V                     # versions SCAP, contenu et objets pris en charge
```

| Option générale | Rôle |
| --- | --- |
| `--verbose DEVEL\|INFO\|WARNING\|ERROR` · `--verbose-log-file <f>` | Détail des messages · les écrire dans un fichier |
| `-q, --quiet` · `-V, --version` · `-h, --help` | Silencieux · versions · aide |

| Module | Rôle |
| --- | --- |
| `info` | Décrire un fichier SCAP : type, profils, identifiants |
| `xccdf` · `oval` | Évaluer une politique · évaluer des définitions techniques |
| `ds` | Découper et assembler des flux de données (*data streams*) |
| `cpe` · `cvss` · `cve` · `cvrf` | Plateformes · scores · flux de vulnérabilités |

## `oscap info`

```bash
oscap info --profiles /usr/share/xml/scap/ssg/content/ssg-debian12-ds.xml
oscap info --profile xccdf_org.ssgproject.content_profile_standard ssg-debian12-ds.xml
```

`--profiles` affiche une ligne `<id>:<titre>` par profil, `--profile <id>` le détail d'un seul.

## `oscap xccdf eval`

```bash
sudo oscap xccdf eval --profile standard --results-arf arf.xml --report rapport.html ssg-debian12-ds.xml
sudo oscap xccdf eval --profile standard --rule xccdf_org.ssgproject.content_rule_sshd_disable_root_login ssg-debian12-ds.xml
```

### Quoi évaluer

| Option | Rôle |
| --- | --- |
| `--profile <id>` | Profil à appliquer |
| `--rule <id>` · `--skip-rule <id>` | Évaluer une seule règle · en ignorer une |
| `--tailoring-file <f>` · `--tailoring-id <id>` | Profil adapté : dans un fichier · dans le flux |
| `--datastream-id` · `--xccdf-id` · `--benchmark-id` | Choisir dans un flux qui contient plusieurs éléments |
| `--cpe <f>` | Dictionnaire CPE pour l'applicabilité |

### Résultats

| Option | Rôle |
| --- | --- |
| `--report <f>` | Rapport HTML |
| `--results <f>` · `--results-arf <f>` | Résultats XCCDF · archive ARF complète |
| `--stig-viewer <f>` | Résultats lisibles par DISA STIG Viewer |
| `--oval-results` · `--check-engine-results` · `--export-variables` | Garder aussi les résultats OVAL · des autres moteurs · les variables |
| `--thin-results` · `--without-syschar` | Résultats allégés · sans les caractéristiques du système |
| `--progress` · `--progress-full` | Sortie `règle:résultat` · `règle\|titre\|résultat` |

### Contenu et correction

| Option | Rôle |
| --- | --- |
| `--fetch-remote-resources` · `--local-files <dossier>` | Télécharger les contenus référencés · utiliser des copies locales |
| `--skip-validation` · `--skip-signature-validation` · `--enforce-signature` | Sans validation · sans contrôle de signature · signature obligatoire |
| `--remediate` | **Corriger immédiatement** les règles en échec |

Code de retour : `0` si toutes les règles réussissent, `1` en cas d'erreur, `2` si au moins une règle échoue ou reste indéterminée. Dans un script avec `set -e`, prévoir ce `2`.

> [!WARNING]
> `--remediate` modifie le système sans confirmation et sans retour arrière. Générer d'abord le correctif avec `generate fix`, le relire et l'essayer sur une machine de test.

## Autres opérations `xccdf`

| Commande | Rôle |
| --- | --- |
| `xccdf remediate [--result-id <id>] <résultats>` | Corriger d'après des résultats déjà enregistrés (XCCDF ou ARF) |
| `xccdf resolve [--force] -o <sortie> <entrée>` | Résoudre les héritages d'un document |
| `xccdf validate [--skip-schematron] <f>` | Valider un document |
| `xccdf export-oval-variables` | Extraire les valeurs en variables OVAL |
| `xccdf generate report` | Rapport HTML à partir de résultats : `--output`, `--result-id`, `--oval-template` |
| `xccdf generate guide` | Guide HTML d'un profil, sans rien évaluer : `--output`, `--tailoring-file` |
| `xccdf generate fix` | Script de correction, voir ci-dessous |
| `xccdf generate custom --stylesheet <xsl>` | Sortie selon une feuille XSLT |

| Option de `generate fix` | Rôle |
| --- | --- |
| `--fix-type` | `bash` (défaut), `ansible`, `puppet`, `anaconda`, `ignition`, `kubernetes`, `blueprint` |
| `--output <f>` | Fichier produit |
| `--result-id <id>` | Seulement les règles en échec de ce résultat |
| `--template <id\|fichier>` | Modèle de correctif |
| `--tailoring-file`, `--tailoring-id`, `--xccdf-id`, `--benchmark-id` | Comme pour `eval` |

Si les résultats viennent d'un profil adapté, ajouter `--tailoring-file` à `generate fix`, sinon le profil est introuvable.

```bash
oscap xccdf generate guide --profile standard --output guide.html ssg-debian12-ds.xml
oscap xccdf generate fix --profile standard --fix-type ansible --output correctif.yml ssg-debian12-ds.xml
oscap xccdf generate fix --result-id "" --output echecs.sh arf.xml        # uniquement ce qui a échoué
oscap xccdf generate report --output rapport.html arf.xml
```

## `oscap oval`

| Commande | Rôle et options |
| --- | --- |
| `oval eval` | Évaluer : `--id <définition>`, `--results`, `--report`, `--variables`, `--directives`, `--without-syschar`, `--datastream-id`, `--oval-id` |
| `oval collect` | Collecter seulement : `--syschar <f>`, `--id <objet>`, `--variables` |
| `oval analyse --results <f> <définitions> <syschar>` | Évaluer une collecte faite ailleurs |
| `oval validate` | Valider : `--definitions`, `--variables`, `--syschar`, `--results`, `--skip-schematron` |
| `oval generate report --output <f> <résultats>` | Rapport HTML |

```bash
oscap oval eval --results resultats.xml --report vulnerabilites.html definitions-oval.xml
```

## `oscap ds`

| Commande | Rôle |
| --- | --- |
| `ds sds-split <flux> <dossier>` | Séparer un flux source en fichiers |
| `ds sds-compose <xccdf> <flux>` | Créer un flux source |
| `ds sds-add <composant> <flux>` | Ajouter un composant |
| `ds sds-validate <flux>` · `ds rds-validate <arf>` | Valider un flux source · un résultat ARF |
| `ds rds-split [--report-id <id>] <arf> <dossier>` | Séparer un ARF |
| `ds rds-create <flux> <arf> <xccdf> [oval]` | Assembler un ARF |

## `cpe`, `cvss`, `cve`, `cvrf`

```bash
oscap cpe check "cpe:/o:debian:debian_linux:12"
oscap cvss score "AV:N/AC:L/Au:N/C:C/I:C/A:C"        # note d'un vecteur CVSS v2
oscap cvss describe "AV:N/AC:L/Au:N/C:C/I:C/A:C"
```

| Commande | Rôle |
| --- | --- |
| `cpe match <nom> <dictionnaire>` · `cpe check <nom>` · `cpe validate <f>` | Rechercher · nom valide ? · valider un dictionnaire |
| `cve validate <flux>` · `cve find` | Valider un flux NVD · y chercher une CVE |
| `cvrf eval` · `cvrf export` · `cvrf validate` | Évaluer · exporter · valider un document CVRF |

## `autotailor` — adapter un profil

Écrit un fichier d'adaptation sans modifier le contenu d'origine.

| Option | Rôle |
| --- | --- |
| `-u, --unselect <règle>` · `-s, --select <règle>` | Retirer · ajouter une règle (option répétable) |
| `-v, --var-value <variable>=<valeur>` | Changer une valeur |
| `-p, --new-profile-id <id>` · `--title <titre>` | Identifiant et titre du profil obtenu |
| `-o, --output <f>` · `--id-namespace <nom>` | Fichier produit · espace de noms (`org.ssgproject.content` par défaut) |

```bash
autotailor -u sshd_disable_root_login -p corp -o adaptation.xml ssg-debian12-ds.xml standard
sudo oscap xccdf eval --profile corp --tailoring-file adaptation.xml --report rapport.html ssg-debian12-ds.xml
```

Le nouveau profil reçoit le préfixe complet `xccdf_org.ssgproject.content_profile_` ; `oscap info adaptation.xml` affiche son identifiant exact.

## Autres cibles

| Commande | Cible |
| --- | --- |
| `oscap-ssh [--sudo] utilisateur@hôte 22 xccdf eval` | Machine distante, où `oscap` doit être installé ; les rapports reviennent sur le poste local |
| `oscap-chroot <racine> xccdf eval` | Système monté dans un répertoire |
| `oscap-podman <image\|conteneur> xccdf eval` | Image ou conteneur Podman (en root) |
| `oscap-docker image\|container <nom> xccdf eval` | Image ou conteneur Docker ; `image-cve` et `container-cve` cherchent les vulnérabilités |
| `oscap-vm domain\|image <nom\|disque> xccdf eval` | Machine virtuelle libvirt ou image disque |
| `scap-as-rpm <fichiers>` | Emballer un contenu SCAP dans un RPM : `--pkg-name`, `--pkg-version`, `--rpm-destination` |

```bash
oscap-ssh --sudo admin@srv-web-01.corp.exemple.fr 22 xccdf eval --profile standard --report srv-web-01.html ssg-debian12-ds.xml
```

`--sudo` doit être le premier argument. Les options SSH supplémentaires passent par la variable `SSH_ADDITIONAL_OPTIONS`.

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
