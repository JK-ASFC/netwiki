---
title: Yeti et IntelOwl
description: Outils CTI complémentaires — Yeti (Apache 2.0 : plate-forme de renseignement orientée analystes, observables, entités, indicateurs YARA/Sigma/regex, flux, enrichissements, graphe, Yeti 2 sur ArangoDB, Docker) et IntelOwl (AGPL, Honeynet : enrichissement automatisé de fichiers et d'observables par plus de 100 analyseurs — VirusTotal, AbuseIPDB, Shodan, YARA, ClamAV, CAPE —, playbooks, connecteurs MISP et OpenCTI, API et pyintelowl, Docker), installation, usage en SOC et confidentialité des soumissions.
tags: [yeti, intelowl, cti, enrichissement, observables, analyse de fichiers]
icon: info
---

## Yeti

**Yeti** (*Your Everyday Threat Intelligence*) aide les analystes à organiser leurs connaissances : observables, entités (acteurs, campagnes, malwares), **indicateurs** (règles YARA, Sigma, expressions régulières) et liens entre eux, avec des flux et enrichissements automatiques.

```bash
git clone https://github.com/yeti-platform/yeti-docker.git && cd yeti-docker/prod
nano .env                                 # remplacer la valeur de YETI_AUTH_SECRET_KEY AVANT le premier démarrage
bash init.sh                              # première installation ; interface sur http://<hôte>:80
docker compose ps                         # tous les services doivent être démarrés
docker compose run --rm api create-user analyste 'MotDePasseLong' --admin     # affiche aussi une clé API
```

Docker est obligatoire, avec le greffon *compose*. La clé API sert à obtenir un jeton de session (JWT) pour les scripts.

### Mettre à jour Yeti

1. Lire les notes de version : certaines changent le schéma de la base.
2. Sauvegarder la base **ArangoDB** (`arangodump`, dans le conteneur `arangodb`) et le fichier `yeti.conf`.
3. Arrêter, récupérer les nouveautés, migrer, puis redémarrer :

```bash
docker compose down
git pull && docker compose pull
docker compose run --rm api /docker-entrypoint.sh migrate-arangodb
docker compose up -d
```

En cas d'échec, `arangorestore` recharge la sauvegarde.

## IntelOwl

**IntelOwl** soumet un fichier ou un observable (IP, domaine, URL, hachage) à de nombreux **analyseurs** en une fois et agrège les résultats : gain de temps considérable pour le tri des alertes.

```bash
git clone https://github.com/intelowlproject/IntelOwl && cd IntelOwl
./start prod up                           # interface http://<hôte> ; analyseurs configurés dans l'interface (clés API des services)
```

```bash
pipx install pyintelowl                   # client en ligne de commande et bibliothèque Python
pyintelowl config set -k "$CLE_API" -u https://intelowl.corp.exemple.fr       # une seule fois
pyintelowl analyse observable 198.51.100.77 -al AbuseIPDB -t AMBER -p         # -p : attendre le résultat
pyintelowl analyse file suspect.docx -al Yara -t RED
```

La clé API se crée dans l'interface, menu utilisateur → **API access**. Sans `-al` ni `-cl`, **tous** les analyseurs et connecteurs configurés sont lancés : toujours préciser la liste pour une donnée sensible.

| Commande `pyintelowl` | Rôle |
| --- | --- |
| `analyse observable <valeur>` / `analyse file <fichier>` | Nouvelle analyse ; `-tl` ajoute des étiquettes, `-r` un fichier JSON de réglages |
| `analyse playbook-observable <valeur> <playbook>` | Lancer un *playbook* complet (`playbook-file` pour un fichier) |
| `analyse batch <fichier>` | Plusieurs analyses décrites dans un fichier |
| `jobs ls` / `jobs view <n°>` | Lister les analyses, afficher un résultat (`-j` : JSON brut, pour un script) |
| `jobs poll <n°> -o resultat.json` | Attendre la fin et enregistrer le résultat |
| `jobs kill <n°>` / `jobs rm <n°>` | Interrompre ou supprimer une analyse |
| `analyzer-healthcheck <nom>` / `connector-healthcheck <nom>` | Tester un analyseur (Docker) ou un connecteur |

Par défaut, une analyse déjà faite n'est pas relancée (`--check reported`) ; `--check force-new` la force.

### Analyseurs, connecteurs et playbooks

- Un **analyseur** interroge un service ou un outil local ; il reste « non configuré » tant que sa clé manque.
- Un **connecteur** (MISP, OpenCTI, Yeti) envoie le résultat ailleurs, après une analyse réussie. Son **TLP maximal** évite d'exporter une donnée trop sensible.
- Un **playbook** enchaîne analyseurs et connecteurs : un par type d'alerte (URL d'hameçonnage, pièce jointe, adresse IP) rend le tri reproductible.

## Yeti ou IntelOwl ?

| Besoin | Outil |
| --- | --- |
| Savoir vite si une adresse ou un fichier est connu | IntelOwl |
| Conserver le contexte : acteurs, campagnes, liens, règles de détection | Yeti |
| Partager des indicateurs avec d'autres organisations | [[02-misp-opencti\|MISP]] |
| Suivre l'incident lui-même | [[01-thehive\|TheHive]] |

Enchaînement courant : IntelOwl trie, son connecteur alimente Yeti ou MISP, l'analyste complète.

> [!WARNING]
> Les analyseurs en ligne transmettent l'observable ou le **fichier** à des services tiers (VirusTotal…) : ne soumettez jamais un document interne confidentiel à un service public ; privilégiez les analyseurs locaux (YARA, ClamAV, sandbox interne) pour ces cas.

Interface : [[04-interface-graphique|interfaces graphiques]] · commandes : [[90-aide-memoire|aide-mémoire]].
