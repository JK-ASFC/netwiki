---
title: Semaphore UI
description: Semaphore UI (MIT, Go) — interface web légère pour Ansible, Terraform/OpenTofu, PowerShell, Bash et Python : installation (paquet .deb/.rpm, binaire, Docker, snap), base (SQLite, MySQL, PostgreSQL), semaphore setup, projets, magasin de clés, dépôts, inventaires, environnements, modèles de tâches, planifications, intégrations par webhook, LDAP et OIDC, rôles, notifications (e-mail, Telegram, Slack, Teams), et comparaison avec AWX.
tags: [semaphore, ansible, terraform, interface web, ci, automatisation]
icon: info
---

**Semaphore UI** offre l'essentiel d'[[01-awx|AWX]] (lancer des playbooks depuis une interface avec historique, droits et planifications) avec une installation **bien plus simple** : un binaire Go et une base de données, sans Kubernetes. Il sait aussi exécuter **Terraform/OpenTofu**, PowerShell, Bash et Python.

## Installation

```bash
# Paquet .deb depuis les versions GitHub (semaphoreui/semaphore)
sudo apt install ./semaphore_*_linux_amd64.deb ansible git
semaphore setup                       # assistant : base (SQLite, MySQL ou PostgreSQL), URL, administrateur → config.json
semaphore server --config ./config.json
# Docker
docker run -d --name semaphore -p 3000:3000 -e SEMAPHORE_DB_DIALECT=sqlite -e SEMAPHORE_DB_PATH=/var/lib/semaphore -e SEMAPHORE_ADMIN=admin -e SEMAPHORE_ADMIN_PASSWORD=MdpInitial2026 \
  -e SEMAPHORE_ADMIN_NAME=Admin -e SEMAPHORE_ADMIN_EMAIL=admin@corp.exemple.fr \
  -e SEMAPHORE_ACCESS_KEY_ENCRYPTION="$(openssl rand -base64 32)" \
  -v semaphore-data:/var/lib/semaphore -v semaphore-conf:/etc/semaphore semaphoreui/semaphore:latest
```

> [!WARNING]
> Le stockage **BoltDB** (`bolt`), encore présent dans beaucoup d'exemples, est déprécié et remplacé par SQLite. Conservez aussi la valeur de `SEMAPHORE_ACCESS_KEY_ENCRYPTION` hors du serveur : sans elle, les clés et mots de passe enregistrés sont illisibles après une restauration.

Interface : `http://<hôte>:3000` (à publier en HTTPS derrière un reverse proxy). Service systemd pour la version paquet.

## Organisation

| Élément | Rôle |
| --- | --- |
| **Key Store** | Clés SSH, mots de passe, phrase Ansible Vault |
| **Repositories** | Dépôts Git des playbooks ou modules Terraform |
| **Inventory** | Fichier statique, fichier du dépôt ou inventaire dynamique |
| **Variable Groups** | Variables d'environnement et extra-vars (secrets masqués) |
| **Task Templates** | Playbook + inventaire + clés, questionnaire, planification, webhook |

Authentification LDAP/AD ou OIDC dans `config.json` ; rôles par projet (propriétaire, gestionnaire, exécutant, invité).

## Comptes et jetons

```bash
semaphore user add --login jk --name JK --email jk@corp.exemple.fr --password "$MDP" --admin --config config.json
semaphore user add --login cm --name CM --email cm@corp.exemple.fr --external --config config.json      # compte LDAP ou OIDC
semaphore user totp enable --login jk --config config.json                                              # double authentification
semaphore user token create --login robot-ci --name gitlab --ttl 720h --config config.json              # jeton d'API
```

Sans `--ttl`, un jeton n'expire jamais.

## Lancer une tâche par l'API

```bash
curl -s -X POST https://semaphore.corp.exemple.fr/api/project/1/tasks \
  -H "Authorization: Bearer $JETON" -H "Content-Type: application/json" \
  -d '{"template_id": 4, "limit": "srv-web-01", "dry_run": true, "message": "Contrôle depuis la CI"}'
curl -s -H "Authorization: Bearer $JETON" https://semaphore.corp.exemple.fr/api/project/1/tasks/812/raw_output
```

| Champ | Effet |
| --- | --- |
| `template_id` ou `template_name` | Modèle de tâche à lancer |
| `limit` | Machines visées, comme `ansible-playbook --limit` |
| `dry_run`, `diff` | Simulation et affichage des différences |
| `git_branch` | Autre branche du dépôt |
| `environment` | Variables supplémentaires en JSON |

## Exécuteurs distants

Un **runner** exécute les tâches à la place du serveur : utile pour un site distant ou une zone réseau isolée. C'est lui qui appelle le serveur, donc aucun port entrant n'est à ouvrir de son côté.

```bash
# Serveur : SEMAPHORE_USE_REMOTE_RUNNER=True et SEMAPHORE_RUNNER_REGISTRATION_TOKEN=jeton
semaphore runner setup                                                         # assistant, crée la configuration du runner
semaphore runner register --name site-lyon --tags lyon,production --registration-token-file /etc/semaphore/jeton --config runner.json
semaphore runner start --config runner.json
```

## Sauvegarde

```bash
semaphore project export --project-name Production --file production.json --config config.json
semaphore project import --file production.json --project-name Production-copie --config config.json
```

L'export d'un projet ne remplace pas la sauvegarde de la base et de `config.json`. Pour changer la clé de chiffrement, `semaphore vault rekey` rechiffre les secrets et `semaphore vault check` indique quelle clé protège chacun d'eux.

Interface : [[03-interface-graphique|interfaces graphiques]] · commandes : [[90-aide-memoire|aide-mémoire]].
