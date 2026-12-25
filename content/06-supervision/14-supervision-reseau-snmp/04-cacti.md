---
title: Cacti
description: Cacti — graphiques SNMP et RRDtool pour équipements réseau et serveurs : installation Debian et Ubuntu, base MariaDB, premier accès, ajout d'équipements SNMP v2c et v3, graphiques et arbres en ligne de commande, collecteur spine, fichiers importants, sauvegarde et dépannage.
tags: [cacti, snmp, rrdtool, graphiques, supervision réseau, spine, mariadb]
icon: chart-line
verifie: 2026-12-25
version_testee: Cacti 1.2.26 (paquet Ubuntu 24.04)
source: https://github.com/Cacti/documentation
---

**Cacti** (licence GPL 2) interroge les équipements en SNMP toutes les cinq minutes et trace des graphiques avec **RRDtool**. Il excelle dans les courbes de trafic sur la durée, avec un contrôle fin de chaque graphique. Pour la découverte automatique et les alertes, [[01-librenms|LibreNMS]] demande moins de travail.

| Terme | Sens |
| --- | --- |
| *Device* | Équipement interrogé |
| *Data Source* | Une mesure, stockée dans un fichier RRD de taille fixe |
| *Data Query* | Liste d'éléments découverts, comme les ports d'un commutateur |
| *Graph Template*, *Device Template* | Modèles de graphiques et d'équipements |
| *Tree* | Arborescence d'affichage |

## Installation sous Debian et Ubuntu

```bash
sudo apt install mariadb-server apache2
sudo apt install cacti cacti-spine snmp snmpd
```

L'installateur demande le serveur web (choisir `apache2`) et accepte de créer la base de données. Ouvrez ensuite `http://srv-supervision.corp.exemple.fr/cacti/`.

- Compte : `admin`.
- Mot de passe initial : celui de la base, sur la ligne `$database_password` de `/etc/cacti/debian.php`.

L'assistant vérifie PHP et MariaDB et signale les réglages à corriger. Changez le mot de passe dès la première connexion.

Pour les fuseaux horaires, chargez la table correspondante dans MariaDB :

```bash
mysql_tzinfo_to_sql /usr/share/zoneinfo | sudo mysql mysql
```

Autres systèmes : RHEL 8 et 9 et leurs dérivés ont un paquet dans EPEL (1.2.30). Sinon, l'archive du projet s'installe sur tout serveur avec PHP, MariaDB et RRDtool.

> [!WARNING]
> Cacti a connu des failles graves exploitées à distance. Gardez-le sur le réseau d'administration, à jour, et jamais ouvert sur Internet.

## Ajouter un équipement

Vérifiez d'abord que l'équipement répond :

```bash
snmpwalk -v2c -c lecture sw-coeur-01.corp.exemple.fr sysDescr
```

Dans l'interface : *Create › New Device*, avec le nom, l'adresse, un modèle et les paramètres SNMP. Puis *Create Graphs for this Device* et cochez les ports voulus.

<!-- CAPTURE: ajout d'un équipement SNMP dans Cacti | _assets/cacti-equipement.png -->

En ligne de commande :

```bash
cd /usr/share/cacti/cli
sudo -u www-data php add_device.php --list-host-templates

# SNMP v2c
sudo -u www-data php add_device.php --description="sw-coeur-01" --ip="10.0.30.11" --template=3 \
  --version=2 --community="lecture" --avail=pingsnmp

# SNMP v3
sudo -u www-data php add_device.php --description="sw-coeur-02" --ip="10.0.30.12" --template=3 \
  --version=3 --username="supervision" --authproto=SHA --password="MdpAuth2026" \
  --privproto=AES --privpass="MdpChiffrement2026"
```

Prenez le numéro de `--template` dans la liste affichée par la première commande.

### Graphiques et arbres

```bash
sudo -u www-data php add_graphs.php --list-hosts
sudo -u www-data php add_graphs.php --list-snmp-queries
sudo -u www-data php add_graphs.php --list-query-types --snmp-query-id=1
sudo -u www-data php add_graphs.php --list-graph-templates

# Trafic d'un port, d'après les numéros listés
sudo -u www-data php add_graphs.php --graph-type=ds --host-id=2 --graph-template-id=2 \
  --snmp-query-id=1 --snmp-query-type-id=13 --snmp-field=ifName --snmp-value="Gi1/0/1"

# Ranger l'équipement dans un arbre
sudo -u www-data php add_tree.php --type=tree --name="Site de Lyon" --sort-method=natural
sudo -u www-data php add_tree.php --list-trees
sudo -u www-data php add_tree.php --type=node --node-type=host --tree-id=2 --host-id=2
```

## La collecte

Le paquet lance `poller.php` toutes les cinq minutes depuis `/etc/cron.d/cacti`. Le collecteur d'origine, `cmd.php`, traite peu d'équipements à la fois. Au-delà de quelques dizaines, passez à **spine**, écrit en C et multi-thread :

1. *Console › Configuration › Settings › Paths* : `/usr/sbin/spine` dans *Spine Poller File Path*.
2. Onglet *Poller* : choisir `spine` dans *Poller Type*.

## Fichiers et sauvegarde

| Chemin | Contenu |
| --- | --- |
| `/etc/cacti/debian.php` | Accès à la base |
| `/etc/cacti/spine.conf` | Configuration de spine |
| `/var/lib/cacti/rra/` | Fichiers RRD, donc tout l'historique |
| `/var/log/cacti/cacti.log` | Journal principal |
| `/var/log/cacti/poller-error.log` | Erreurs du collecteur |
| `/usr/local/share/cacti` | Vos propres scripts, préservés lors des mises à jour |

La base et les fichiers RRD vont ensemble : sauvegardez les deux.

```bash
sudo mysqldump cacti > cacti-$(date +%F).sql
sudo tar czf cacti-rra-$(date +%F).tar.gz /var/lib/cacti/rra /etc/cacti
```

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| Graphiques vides juste après l'ajout | Moins de deux collectes | Attendre dix minutes |
| Aucune donnée | Collecte non lancée | `/etc/cron.d/cacti`, puis `poller-error.log` |
| Équipement *Down* alors qu'il répond au ping | Communauté, version ou filtre SNMP | `snmpwalk` depuis le serveur Cacti |
| Nouveaux ports absents | Liste non relue | `php poller_reindex_hosts.php --id=2` |
| « Partial Result » avec spine | Chemin complet absent dans un script | Écrire `/usr/bin/perl`, pas `perl`, dans les *Data Input Methods* |
| Courbes figées après une modification | Cache du collecteur périmé | `php rebuild_poller_cache.php` |
| Erreurs de tables | Base endommagée | `php repair_database.php --tables`, après sauvegarde |

Commandes : [[90-aide-memoire|aide-mémoire]].
