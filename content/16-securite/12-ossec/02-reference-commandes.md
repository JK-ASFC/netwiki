---
title: Référence complète des commandes
description: Référence exhaustive des outils OSSEC 4.5 — ossec-control (start, stop, reload, enable), manage_agents, agent_control, syscheck_control, rootcheck_control, syscheck_update, ossec-logtest, ossec-reportd, ossec-authd et agent-auth, clear_stats, list_agents, verify-agent-conf, util.sh, agentless et options communes des démons.
tags: [ossec, hids, référence, commandes, agent_control, ossec-logtest, manage_agents]
icon: terminal
verifie: 2026-12-25
version_testee: OSSEC 4.5 (aide des outils lue dans les sources)
source: https://github.com/ossec/ossec-hids
---

Référence des outils d'**OSSEC HIDS 4.5**, établie d'après l'aide contenue dans leurs sources. Ils sont installés dans `/var/ossec/bin` et s'exécutent en `root`. Explications : [[01-presentation-installation|OSSEC]]. Une version plus ancienne n'a pas toutes ces options : `-h` les affiche.

## `ossec-control` — service

```bash
sudo /var/ossec/bin/ossec-control status
sudo /var/ossec/bin/ossec-control restart
sudo /var/ossec/bin/ossec-control enable client-syslog      # puis restart
```

| Commande | Rôle |
| --- | --- |
| `start` · `stop` · `restart` · `status` | Gérer les démons ; `start` et `restart` testent d'abord la configuration |
| `reload` | Redémarrer les démons, sauf l'exécution des réponses actives (`ossec-execd`) |
| `enable <option>` · `disable <option>` | Démon facultatif : `database`, `client-syslog`, `agentless`, ou mode `debug` |

## `manage_agents` — clés des agents

Sans option, l'outil ouvre un menu interactif.

| Option | Rôle |
| --- | --- |
| `-l` | Lister les agents |
| `-a <ip>` avec `-n <nom>` | Ajouter un agent |
| `-e <id>` | Afficher la clé d'un agent (serveur) |
| `-r <id>` | Supprimer un agent (serveur) |
| `-i <clé>` | Importer la clé (agent) |
| `-F <secondes>` | Remplacer un agent de même adresse s'il est déconnecté depuis ce délai |
| `-f <fichier>` | Créer des clés en lot ; une ligne `IP,NOM` par agent (`-f -` : entrée standard) |
| `-j` | Sortie JSON |

```bash
sudo /var/ossec/bin/manage_agents -a 10.0.20.15 -n srv-web-01
sudo /var/ossec/bin/manage_agents -l
sudo /var/ossec/bin/manage_agents -e 001
```

## `agent_control` — état et actions

| Option | Rôle |
| --- | --- |
| `-l` · `-lc` | Tous les agents · seulement les agents connectés |
| `-i <id>` | Détail d'un agent |
| `-R <id>` | Redémarrer un agent |
| `-r -a` · `-r -u <id>` | Lancer le contrôle d'intégrité et de rootkits sur tous les agents · sur un seul |
| `-M enable\|disable\|status\|end` avec `-u <id>` | Maintenance de l'intégrité ; `end` après une mise à jour (analyse puis remise à zéro), `disable` immédiat |
| `-L` | Lister les réponses actives disponibles |
| `-b <ip>` avec `-f <réponse>` et `-u <id>` | Bloquer une adresse avec la réponse choisie |
| `-m` | Nombre maximal d'agents |
| `-s` · `-j` | Sortie CSV · JSON |

```bash
sudo /var/ossec/bin/agent_control -lc -j
sudo /var/ossec/bin/agent_control -r -u 001
sudo /var/ossec/bin/agent_control -L                                             # noms des réponses actives
sudo /var/ossec/bin/agent_control -b 203.0.113.50 -f firewall-drop600 -u 001      # nom à reprendre de la liste
```

## Intégrité et rootkits

| Outil et option | Rôle |
| --- | --- |
| `syscheck_control -i <id>` | Fichiers modifiés d'un agent |
| `syscheck_control -r -i <id>` | Clés de registre modifiées (Windows) |
| `syscheck_control -i <id> -f <fichier>` | Historique d'un fichier ; `-z` remet son compteur à zéro, `-d` l'ignore |
| `syscheck_control -u <id>\|all` | Vider la base d'intégrité ; ne lance pas d'analyse |
| `syscheck_update -a` · `-u <id>` · `-u local` | Même remise à zéro : tous, un agent, le serveur lui-même |
| `rootcheck_control -i <id>` | Résultats des contrôles ; `-q` en cours, `-r` résolus, `-L` dernière analyse |
| `rootcheck_control -u <id>\|all` | Vider la base |

`syscheck_control` et `rootcheck_control` acceptent aussi `-l`, `-lc`, `-s` (CSV) et `-j` (JSON).

```bash
sudo /var/ossec/bin/syscheck_control -i 001 -f /etc/passwd
sudo /var/ossec/bin/rootcheck_control -i 001 -q
```

## `ossec-logtest` — tester décodeurs et règles

```bash
echo 'Dec 25 10:12:01 srv-web-01 sshd[1234]: Failed password for root from 203.0.113.50 port 4242 ssh2' \
  | sudo /var/ossec/bin/ossec-logtest
sudo /var/ossec/bin/ossec-logtest -t                    # valider la configuration et les règles
```

| Option | Rôle |
| --- | --- |
| `-t` | Tester la configuration |
| `-v` | Détail de l'évaluation des règles |
| `-a` | Sortie au format des alertes |
| `-q` · `-F` | Sans messages de configuration · message de file complet |
| `-U <règle:niveau:décodeur>` | Test unitaire : échoue si le résultat diffère |
| `-c <fichier>` · `-D <rép>` · `-d` | Configuration · répertoire racine · débogage |

Autres validations : `verify-agent-conf` contrôle la configuration partagée `agent.conf` (`-f <fichier>` pour un autre chemin) ; `ossec-makelists` compile les listes CDB (`-F` pour tout reconstruire).

## `ossec-reportd` — rapports

Lit les alertes sur l'entrée standard.

```bash
sudo cat /var/ossec/logs/alerts/alerts.log | sudo /var/ossec/bin/ossec-reportd -n "Connexions réussies" -f group authentication_success
sudo cat /var/ossec/logs/alerts/alerts.log | sudo /var/ossec/bin/ossec-reportd -f level 10 -s
sudo cat /var/ossec/logs/alerts/alerts.log | sudo /var/ossec/bin/ossec-reportd -f group authentication -r user srcip
```

| Option | Rôle |
| --- | --- |
| `-f <filtre> <valeur>` | Filtrer : `group`, `rule`, `level` (supérieur ou égal), `location`, `user`, `srcip`, `filename` |
| `-r <filtre> <valeur>` | Afficher les éléments liés |
| `-n <texte>` · `-s` | Titre du rapport · inclure les alertes |

## Inscription automatique des agents

`ossec-authd` (serveur, port **1515/TCP**) délivre les clés ; `agent-auth` (agent) les demande.

```bash
sudo /var/ossec/bin/ossec-authd -i -p 1515 -x /var/ossec/etc/sslmanager.cert -k /var/ossec/etc/sslmanager.key
sudo /var/ossec/bin/agent-auth -m 10.0.10.5 -A srv-web-01 -v /var/ossec/etc/ca.pem
```

| Option | `ossec-authd` | `agent-auth` |
| --- | --- | --- |
| `-m <ip>` · `-A <nom>` | — | Serveur · nom de l'agent (défaut : nom d'hôte) |
| `-p <port>` | Port d'écoute | Port du serveur |
| `-i` | Enregistrer l'adresse réelle du client | — |
| `-v <ca>` | Vérifier le certificat des clients | Vérifier le certificat du serveur |
| `-x` · `-k` | Certificat et clé du serveur | Certificat et clé de l'agent |
| `-P <fichier>` | — | Mot de passe partagé (défaut `/var/ossec/etc/authd.pass`) |
| `-n` | Sans mot de passe partagé (déconseillé) | — |
| `-c <liste>` | Suites de chiffrement | Suites de chiffrement |
| `-f` | Premier plan | — |

## Autres outils

| Commande | Rôle |
| --- | --- |
| `list_agents -a` · `-c` · `-n` | Tous les agents · connectés · déconnectés |
| `clear_stats -a` · `-d` · `-w` | Effacer toutes les moyennes · quotidiennes · hebdomadaires |
| `util.sh addfile <fichier> [format]` | Surveiller un journal de plus |
| `util.sh addsite <domaine>` · `util.sh adddns <domaine>` | Surveiller les changements d'un site · d'une zone DNS |
| `/var/ossec/agentless/register_host.sh add <utilisateur@hôte> [mot de passe]` | Déclarer un équipement sans agent ; `list` les affiche |

## Options communes des démons

`ossec-analysisd`, `ossec-monitord`, `ossec-csyslogd`, `ossec-agentlessd`… partagent :

| Option | Rôle |
| --- | --- |
| `-t` · `-f` · `-d` | Tester la configuration · premier plan · débogage (répétable) |
| `-u <utilisateur>` · `-g <groupe>` | Compte d'exécution |
| `-c <fichier>` · `-D <rép>` | Configuration · répertoire racine |
| `-V` · `-h` | Version · aide |

```bash
sudo /var/ossec/bin/ossec-analysisd -t && sudo /var/ossec/bin/ossec-control restart
```

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
