---
title: Présentation, installation et configuration
description: Perses — tableaux de bord open source (CNCF) pour Prometheus, Loki, Tempo et Pyroscope : installation Docker et Homebrew, base sur fichiers, comptes et rôles, provisioning, sources de données par proxy, ligne de commande percli, migration depuis Grafana et dépannage.
tags: [perses, percli, tableaux de bord, prometheus, dashboard as code, cncf, grafana]
icon: info
verifie: 2026-12-25
version_testee: Perses 0.55.2
source: https://perses.dev/perses/docs/
---

**Perses** (licence Apache 2.0, projet *sandbox* de la CNCF) affiche des métriques Prometheus, des traces Tempo, des journaux Loki et des profils Pyroscope. Tout y est décrit en YAML ou en JSON, ce qui facilite le suivi dans Git. Il est plus jeune que [[03-grafana/01-presentation-installation|Grafana]] : moins de sources de données, et pas d'alertes.

## Installation

```bash
docker run --name perses --rm -p 127.0.0.1:8080:8080 persesdev/perses:v0.55.2
```

Sous macOS et Linux, Homebrew installe le serveur et l'outil en ligne de commande :

```bash
brew install perses/tap/perses
brew install perses/tap/percli
```

Des archives sont aussi publiées sur la [page des versions](https://github.com/perses/perses/releases). L'image Docker contient `percli` et range ses données dans `/perses`.

## Configuration avec comptes

Par défaut, l'accès est **libre et sans mot de passe**. La configuration suivante impose une connexion et ferme les inscriptions :

```yaml config/config.yaml
security:
  enable_auth: true
  encryption_key_file: /etc/perses/secrets/cle
  authentication:
    disable_sign_up: true
    providers:
      enable_native: true

database:
  file:
    folder: /perses
    extension: yaml

provisioning:
  folders:
    - /etc/perses/provisioning
```

La clé chiffre les secrets et les jetons. Elle fait **exactement 32 octets** :

```bash
mkdir -p config/provisioning config/secrets
openssl rand -base64 24 | head -c 32 > config/secrets/cle
```

```yaml compose.yaml
services:
  perses:
    image: persesdev/perses:v0.55.2
    restart: unless-stopped
    ports:
      - "127.0.0.1:8080:8080"
    volumes:
      - perses_data:/perses
      - ./config/config.yaml:/etc/perses/config.yaml:ro
      - ./config/provisioning:/etc/perses/provisioning:ro
      - ./config/secrets:/etc/perses/secrets:ro
volumes:
  perses_data:
```

Le conteneur ne tourne pas en `root` : il doit pouvoir lire le fichier de clé.

### Premier administrateur

Un nouvel utilisateur n'a **aucun droit**, même s'il est le premier. Le compte et ses droits se déclarent dans le dossier de *provisioning* :

```yaml config/provisioning/acces.yaml
kind: User
metadata:
  name: jean
spec:
  nativeProvider:
    password: MdpAdmin2026
---
kind: GlobalRole
metadata:
  name: administrateur
spec:
  permissions:
    - actions: ["*"]
      scopes: ["*"]
---
kind: GlobalRoleBinding
metadata:
  name: administrateurs
spec:
  role: administrateur
  subjects:
    - kind: User
      name: jean
```

> [!WARNING]
> Ce dossier est réappliqué toutes les heures et **remplace** ce qui a été modifié dans l'interface. Le mot de passe y est en clair : gardez ce fichier hors de Git.

OIDC et OAuth sont aussi pris en charge, sous `authentication.providers`.

## Projet et source de données

Les tableaux de bord sont rangés dans des **projets**. Une source `GlobalDatasource` sert à tous les projets :

```yaml ressources.yaml
kind: Project
metadata:
  name: production
---
kind: GlobalDatasource
metadata:
  name: prometheus
spec:
  default: true
  plugin:
    kind: PrometheusDatasource
    spec:
      proxy:
        kind: HTTPProxy
        spec:
          url: http://prometheus.corp.exemple.fr:9090
```

Avec `HTTPProxy`, c'est le serveur Perses qui interroge Prometheus. Le navigateur n'a pas besoin d'y accéder.

```bash
percli login http://localhost:8080 -u jean        # demande le mot de passe
percli lint -f ressources.yaml
percli apply -f ressources.yaml
percli project production                          # projet par défaut
percli get dashboard
```

<!-- CAPTURE: tableau de bord Perses alimenté par Prometheus | _assets/perses-tableau.png -->

## Venir de Grafana

La migration couvre les tableaux de bord de Grafana **9 à 11**, pas les alertes ni les utilisateurs :

```bash
percli migrate -f tableau-grafana.json --online --use-default-datasource --project production -o json > tableau-perses.json
percli apply -f tableau-perses.json
```

Un élément non reconnu est remplacé par une valeur où figurent les mots `grafana`, `migration`, `not`, `supported`. Cherchez-les avant de publier le tableau.

## Tableaux de bord dans Git

- **En YAML ou JSON** : exportez avec `percli get dashboard -p production -o yaml`, suivez le fichier dans Git, puis `percli lint` et `percli apply` dans la chaîne d'intégration.
- **En CUE ou Go** : `percli dac setup` prépare le projet et `percli dac build -d tableaux` produit les fichiers dans `built/`.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| `forbidden access: missing 'create' permission` | Utilisateur sans rôle | Ajouter un `GlobalRoleBinding` |
| `Method Not Allowed` à la création d'un compte | `disable_sign_up: true` | Déclarer l'utilisateur dans le *provisioning* |
| `encryption_key size must be 32 bytes` au démarrage | Clé de mauvaise longueur | Fichier de 32 octets, sans retour à la ligne |
| `datasource schemas are not loaded` | Extensions absentes | Utiliser l'image officielle ou l'archive complète |
| « Load failed » alors que la source est enregistrée | Perses en HTTPS, Prometheus en HTTP, accès direct | Passer la source en `HTTPProxy` |
| Une modification disparaît au bout d'une heure | Ressource gérée par le *provisioning* | Modifier le fichier, pas l'interface |

Commandes : [[90-aide-memoire|aide-mémoire]].
