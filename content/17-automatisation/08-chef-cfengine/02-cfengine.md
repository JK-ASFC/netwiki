---
title: CFEngine
description: CFEngine (Northern.tech, GPL pour la Community Edition) — pionnier de la gestion de configuration fondée sur les promesses : agent en C très léger et autonome, architecture hub et clients (cf-agent, cf-serverd, cf-execd, cf-monitord), installation (paquets Community, quick-install), amorçage sur le hub, politique (bundles, promesses files, packages, services, commands, classes), masterfiles et Masterfiles Policy Framework, exécution toutes les 5 minutes, CFEngine Enterprise (Mission Portal), et cas d'usage (très grands parcs, systèmes embarqués).
tags: [cfengine, gestion de configuration, promesses, agent, grande échelle]
icon: info
---

**CFEngine** (1993) a inventé l'idée de **convergence** : chaque agent vérifie toutes les 5 minutes que la machine respecte ses **promesses** et corrige les écarts, même sans réseau. Son agent en C consomme très peu et passe à l'échelle de centaines de milliers de machines.

## Installation

```bash
wget -O- https://s3.amazonaws.com/cfengine.packages/quick-install-cfengine-community.sh | sudo bash   # Linux (Community)
sudo /var/cfengine/bin/cf-agent --bootstrap 10.0.20.70           # sur le hub : s'amorcer sur sa propre adresse
sudo /var/cfengine/bin/cf-agent --bootstrap 10.0.20.70           # sur chaque client : adresse du hub
```

Les politiques vivent sur le hub dans `/var/cfengine/masterfiles/` et sont distribuées aux clients.

> [!NOTE]
> Le paquet `cfengine3` de Debian et d'Ubuntu suit d'autres chemins : programmes dans `/usr/bin`, données dans `/var/lib/cfengine3`. Ses démons ne démarrent qu'après activation dans `/etc/default/cfengine3`, et seulement si `inputs/promises.cf` existe.

| Programme | Rôle |
| --- | --- |
| `cf-agent` | Évalue la politique et corrige la machine |
| `cf-execd` | Lance `cf-agent` à intervalle régulier |
| `cf-serverd` | Distribue les politiques et répond aux demandes distantes |
| `cf-monitord` | Collecte des mesures locales |
| `cf-promises` | Contrôle une politique avant sa mise en service |
| `cf-runagent` | Déclenche `cf-agent` sur d'autres machines |
| `cf-key` | Gère les clés d'authentification |

## Politique

```text
# /var/cfengine/masterfiles/services/base.cf (déclarée dans promises.cf ou def.json)
bundle agent base_corp
{
  packages:
      "chrony" policy => "present";
  files:
      "/etc/motd"
        content => "Serveur géré par CFEngine — toute modification locale sera remplacée.";
      "/etc/ssh/sshd_config.d/90-corp.conf"
        content => "PermitRootLogin no$(const.n)PasswordAuthentication no",
        classes => if_repaired("sshd_modifie");
  services:
      "chronyd" service_policy => "start";
  commands:
    sshd_modifie::
      "/usr/bin/systemctl reload sshd";
}
```

```bash
sudo /var/cfengine/bin/cf-promises -f /var/cfengine/masterfiles/promises.cf     # vérifier la syntaxe
sudo /var/cfengine/bin/cf-agent -KI                                             # exécuter immédiatement, verbeux sur les changements
```

L'édition **Enterprise** ajoute le **Mission Portal** (rapports de conformité, inventaire, alertes).

## Tester sans rien modifier

```bash
sudo cf-promises -c -f ./promises.cf                      # contrôle complet de la politique
sudo cf-promises --show-classes                           # classes détectées sur cette machine
sudo cf-agent --dry-run --inform -K                       # promesses non tenues, sans correction
sudo cf-agent --simulate=diff -f ./test.cf                # différences sur les fichiers
sudo cf-agent -KI -b base_corp                            # un seul bundle
sudo cf-agent -KI -D maintenance                          # définir une classe pour cette exécution
```

`-K` ignore le délai minimal entre deux exécutions : sans lui, une promesse vérifiée trop récemment est ignorée, et l'on croit à tort que la politique ne fait rien.

## Classes : cibler les machines

```text
bundle agent ntp
{
  vars:
    debian::  "service" string => "chrony";
    redhat::  "service" string => "chronyd";

  services:
    !maintenance::
      "$(service)" service_policy => "start";

  reports:
    maintenance::
      "Machine en maintenance : service de temps non géré.";
}
```

Une **classe** est une condition vraie ou fausse : système détecté, nom de machine, heure, ou classe définie avec `-D`. Tout ce qui suit `classe::` ne s'applique que si elle est vraie ; `.` signifie « et », `|` « ou », `!` « non ».

## Clés et déclenchement distant

```bash
sudo cf-key -s                                            # machines connues et empreinte de leur clé
sudo cf-key -r 10.0.20.81                                 # oublier une machine réinstallée
sudo cf-runagent -H 10.0.20.81,10.0.20.82 -D urgence      # exécution immédiate sur deux machines
sudo cf-agent --bootstrap 10.0.20.70 --trust-server=no    # refuser un hub dont la clé n'est pas déjà connue
```

L'amorçage fait confiance au hub à la première connexion. Sur un réseau peu sûr, copiez d'abord sa clé publique puis utilisez `--trust-server=no`.

## Dépannage

| Symptôme | Piste |
| --- | --- |
| La politique n'est pas appliquée | Bundle absent de `bundlesequence`, ou fichier non déclaré dans `inputs` |
| « Rien ne se passe » lors d'un test | Relancer avec `-K`, puis `--verbose` |
| Client refusé après réinstallation | Ancienne clé sur le hub : `cf-key -r` |
| Les clients gardent l'ancienne politique | Erreur de syntaxe sur le hub : lancer `cf-promises -c` |

Commandes : [[90-aide-memoire|aide-mémoire]].
