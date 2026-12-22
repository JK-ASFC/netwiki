---
title: Référence complète des commandes
description: Référence exhaustive de cscli (CrowdSec 1.8) établie d'après l'aide intégrée de l'outil — options globales, décisions, alertes, hub et objets (collections, parseurs, scénarios, postoverflows, contexts, appsec-configs, appsec-rules), listes d'autorisation, bouncers, machines, LAPI, CAPI, PAPI, console, métriques, notifications, simulation, setup, explain, hubtest, bot et support.
tags: [crowdsec, cscli, référence, commandes, hub, décisions, bouncers, appsec, allowlists]
icon: terminal
verifie: 2026-12-22
version_testee: CrowdSec 1.8.3
source: https://docs.crowdsec.net/docs/cscli/
---

Référence de **`cscli`**, relevée sur la version **1.8.3** (aide intégrée de l'outil). Explications : [[01-presentation-installation|CrowdSec]] · remédiation : [[02-remediation-exploitation|bouncers]]. Sur une version plus ancienne, certaines commandes manquent : `cscli <groupe> --help` fait foi.

## Options globales

| Option | Rôle |
| --- | --- |
| `-c, --config <fichier>` | Configuration (défaut `/etc/crowdsec/config.yaml`) |
| `-o, --output human\|json\|raw` | Format de sortie (`json` et `raw` pour les scripts) |
| `--color yes\|no\|auto` | Couleurs |
| `--trace` · `--debug` · `--info` · `--warning` · `--error` | Niveau de journalisation |

`cscli version` affiche la version et les options de compilation ; `cscli completion bash` (ou `zsh`, `powershell`, `fish`) génère la complétion.

## Décisions

Une **décision** est une sanction en cours (bannissement, captcha) appliquée par les bouncers.

```bash
cscli decisions list
cscli decisions add --ip 203.0.113.50                                  # bannissement de 4 h (défaut)
cscli decisions add --ip 203.0.113.50 --duration 24h --type captcha --reason "robot suspect"
cscli decisions add --range 198.51.100.0/24 --duration 48h
cscli decisions add --scope username --value alice --duration 1h
cscli decisions delete --ip 203.0.113.50
cscli decisions delete --origin lists --scenario nom_de_la_liste       # retirer toute une liste importée
cscli decisions import -i decisions.csv
echo "203.0.113.7" | cscli decisions import -i - --format values --duration 24h
```

| Option de `add` | Rôle |
| --- | --- |
| `-i, --ip` · `-r, --range` | Adresse · sous-réseau |
| `--scope` · `-v, --value` | Portée (`ip`, `range`, `username`…) et valeur |
| `-d, --duration` | Durée (`30m`, `4h`, `24h` ; défaut `4h`) |
| `-t, --type` | `ban` (défaut), `captcha`, `throttle` |
| `-R, --reason` | Motif |
| `-B, --bypass-allowlist` | Appliquer même si la valeur figure dans une liste d'autorisation |

`delete` accepte `--ip`, `--range`, `--value`, `--type`, `--scenario`, `--origin`, `--id`, `--contained` et `--all`. `import` lit du CSV (`duration,scope,value`), du JSON ou une valeur par ligne (`--format csv|json|values`, obligatoire sur l'entrée standard) ; `--batch N` découpe les gros fichiers.

## Alertes

Une **alerte** est la trace d'un scénario déclenché ; elle survit à la décision.

```bash
cscli alerts list --since 24h --limit 0                    # 0 = sans limite (50 par défaut)
cscli alerts list --scenario crowdsecurity/ssh-bf --type ban
cscli alerts list --origin lists --all                     # --all : inclure l'API centrale
cscli alerts inspect 123 --details                         # événements à l'origine de l'alerte
cscli alerts delete --range 198.51.100.0/24
cscli alerts flush --max-items 1000 --max-age 7d           # purge de la base
```

Filtres de `list` : `--since`, `--until`, `--ip`, `--range`, `--scope`, `--value`, `--scenario`, `--type`, `--origin` (`cscli`, `crowdsec`, `console`, `cscli-import`, `lists`, `CAPI`…), `--kind` (`crowdsec`, `waf`, `bot-detection`, `capi`…), `--contained`, `--machine`.

## Hub

```bash
cscli hub update                       # télécharger l'index (--with-content : avec le contenu)
cscli hub upgrade --dry-run            # montrer ce qui serait mis à jour
cscli hub upgrade --interactive
cscli hub list --status outdated,tainted
cscli hub search nginx                 # rechercher un objet
cscli hub types ; cscli hub branch
```

États possibles pour `--status` : `installed`, `not-installed`, `up-to-date`, `outdated`, `tainted` (modifié localement), `local`.

### Objets du hub

`collections`, `parsers`, `scenarios`, `postoverflows`, `contexts`, `appsec-configs` et `appsec-rules` partagent les mêmes sous-commandes :

```bash
cscli collections list -a                                    # -a : y compris non installées
cscli collections install crowdsecurity/nginx crowdsecurity/sshd
cscli scenarios inspect crowdsecurity/ssh-bf                 # état, dépendances, métriques
cscli parsers inspect crowdsecurity/sshd-logs --diff         # écart avec la version du hub
cscli appsec-rules install crowdsecurity/crs --dry-run
cscli collections upgrade --all
cscli collections remove crowdsecurity/nginx --purge
sudo systemctl reload crowdsec                               # appliquer
```

| Sous-commande | Options |
| --- | --- |
| `install` | `-d, --download-only`, `--dry-run`, `--force`, `--ignore`, `-i, --interactive` |
| `remove` | `--all`, `--purge` (supprime aussi le fichier), `--force`, `--dry-run`, `-i` |
| `upgrade` | `-a, --all`, `--force`, `--dry-run`, `-i` |
| `inspect` | `--diff`, `--rev`, `--no-metrics`, `-u, --url` |
| `list` | `-a, --all` |

`--force` écrase un objet **modifié localement** : sauvegardez vos adaptations avant.

## Listes d'autorisation

Gérées dans la base, elles s'appliquent à toutes les machines reliées à l'API locale, sans redémarrage.

```bash
cscli allowlists create admins -d "Réseaux d'administration"
cscli allowlists add admins 10.0.99.0/24 192.0.2.10 -d "bastion"
cscli allowlists add admins 198.51.100.4 -e 24h              # expiration automatique
cscli allowlists import admins -i admins.csv                 # colonnes value,expiration,comment
cscli allowlists check 10.0.99.12                            # l'adresse est-elle couverte ?
cscli allowlists list ; cscli allowlists inspect admins
cscli allowlists remove admins 192.0.2.10 ; cscli allowlists delete admins
```

## Bouncers et machines

```bash
cscli bouncers add pare-feu-01                   # affiche la clé d'API une seule fois
cscli bouncers list ; cscli bouncers inspect pare-feu-01
cscli bouncers delete ancien --ignore-missing
cscli bouncers prune -d 45m                      # sans contact depuis 45 min (défaut 1 h)

cscli machines add srv-web-01 --auto             # mot de passe généré
cscli machines add srv-web-02 --auto -f- > identifiants.yaml
cscli machines list ; cscli machines inspect srv-web-01 --hub
cscli machines validate srv-web-01
cscli machines prune --duration 1h --not-validated-only --force
```

> [!WARNING]
> Sans `-f`, `machines add` écrit dans `/etc/crowdsec/local_api_credentials.yaml` : sur le serveur central, précisez toujours un autre fichier pour ne pas remplacer ses propres identifiants.

## API locale, centrale et de scrutation

```bash
cscli lapi status
cscli lapi register -u http://10.0.98.40:8080 --machine srv-web-01        # --token : inscription automatique
cscli lapi context detect crowdsecurity/sshd-logs                         # champs disponibles
cscli lapi context add --key source_ip --value evt.Meta.source_ip
cscli lapi context status ; cscli lapi context delete
cscli capi register ; cscli capi status                                   # renseignement communautaire
cscli papi status ; cscli papi sync                                       # ordres venant de la console
```

## Console

```bash
cscli console enroll --name srv-web-01 --tags production CLE_D_INSCRIPTION
cscli console enroll --quick                       # inscription par lien, sans clé
cscli console enable context manual ; cscli console disable tainted
cscli console status
```

Données partagées, activables séparément : `custom` (scénarios maison), `manual` (décisions manuelles), `tainted` (scénarios modifiés), `context` (contexte des alertes), `console_management` (gestion depuis la console).

## Métriques, notifications, simulation

```bash
cscli metrics                                      # vue d'ensemble
cscli metrics list                                 # familles disponibles
cscli metrics show acquisition parsers scenarios -o json
cscli metrics show engine --url http://10.0.98.40:6060/metrics

cscli notifications list ; cscli notifications inspect email_default
cscli notifications test email_default             # envoyer une alerte factice
cscli notifications reinject 123                   # renvoyer une alerte existante

cscli simulation enable crowdsecurity/ssh-bf       # détecter sans bannir
cscli simulation enable --global ; cscli simulation status
```

## Installation assistée

```bash
cscli setup interactive                            # détecte, demande, installe
cscli setup unattended                             # sans question
cscli setup detect --yaml > setup.yaml             # ou étape par étape
cscli setup validate setup.yaml
cscli setup install-hub setup.yaml --dry-run
cscli setup install-acquisition setup.yaml --acquis-dir /etc/crowdsec/acquis.d
cscli setup detect --list-supported-services
```

## Diagnostic

```bash
cscli explain --file /var/log/nginx/access.log --type nginx
cscli explain --log "Failed password for root from 203.0.113.50 port 51234 ssh2" --type syslog -v
tail -n 5 access.log | cscli explain --type nginx -f -
cscli explain --dsn "file:///var/log/auth.log" --type syslog --failures     # lignes non reconnues
cscli config show ; cscli config show --key Config.API.Server.ListenURI
cscli config show-yaml ; cscli config feature-flags
cscli bot match --ip 66.249.66.1 --user-agent "Googlebot/2.1"               # robot légitime ?
cscli support dump -f /tmp/crowdsec-support.zip                             # --fast : sans profilage
```

> [!NOTE]
> `cscli config backup`, `cscli config restore` et `cscli dashboard` ont disparu des versions actuelles. Sauvegardez `/etc/crowdsec/` et la base (`/var/lib/crowdsec/data/`), et utilisez les métriques Prometheus pour les tableaux de bord.

## Tester ses parseurs et scénarios

```bash
cscli hubtest create mon-test --type syslog
cscli hubtest create mon-scenario --parsers crowdsecurity/nginx --scenarios crowdsecurity/http-probing
cscli hubtest run mon-test ; cscli hubtest run --all --max-jobs 4
cscli hubtest explain mon-test -v ; cscli hubtest eval mon-test -e 'results["s00-raw"]'
cscli hubtest list ; cscli hubtest info mon-test
cscli hubtest coverage --percent ; cscli hubtest clean mon-test
```

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
