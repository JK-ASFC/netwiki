---
title: Apache Geode et VoltDB
description: Apache Geode (ex-GemFire libre : locators, serveurs, régions, gfsh, Pulse ; activité réduite) et VoltDB / Volt Active Data (base SQL en mémoire ACID pour le transactionnel temps réel ; fin de l'édition communautaire libre, versions historiques AGPL) : architecture, installation, commandes principales, état des projets et alternatives.
tags: [apache geode, gemfire, voltdb, en mémoire, gfsh, transactionnel]
icon: info
---

## Apache Geode

**Geode** est la version libre de **GemFire** (VMware/Broadcom) : grille de données en mémoire avec des **locators** (découverte, port 10334) et des **serveurs** hébergeant des **régions** (cartes répliquées ou partitionnées). Le projet évolue peu ; GemFire commercial poursuit son développement. On le rencontre dans des applications Spring (Spring Data Geode) existantes.

```bash
tar xzf apache-geode-*.tgz -C /opt && export PATH=$(echo /opt/apache-geode-*/bin):$PATH
java -version        # Java n'est pas fourni ; la documentation de Geode 2.0 utilise Java 17 (1.15 : Java 8, 11 ou 17)
gfsh
```

```text
gfsh> start locator --name=loc1 --bind-address=10.0.20.61
gfsh> start server --name=srv1 --locators=10.0.20.61[10334] --server-port=40404
gfsh> create region --name=sessions --type=PARTITION_REDUNDANT
gfsh> list members ; describe region --name=sessions ; status server --name=srv1
gfsh> start pulse              # interface web de supervision (port 7070)
```

### Conserver les données sur disque

Une région `PARTITION_REDUNDANT` garde une copie de secours en mémoire, mais un arrêt complet perd tout. Pour la persistance :

```text
gfsh> create disk-store --name=ds1 --dir=/srv/geode/ds1
gfsh> create region --name=commandes --type=PARTITION_REDUNDANT_PERSISTENT --disk-store=ds1
```

Sans `--groups`, l'espace disque est créé sur tous les serveurs. Alerte à 90 % d'occupation du disque, seuil critique à 99 %.

### Mémoire

```text
gfsh> start server --name=srv2 --locators=10.0.20.61[10334] --initial-heap=8g --max-heap=8g --critical-heap-percentage=80 --eviction-heap-percentage=60
```

Donner la même valeur à `--initial-heap` et `--max-heap` : Geode règle alors ses seuils. Passer `--J=-Xmx` à la place **désactive** ces réglages automatiques. Le seuil d'éviction doit rester sous le seuil critique.

### Ajouter un serveur

Un nouveau serveur reste **vide** si les copies sont déjà complètes. Répartir les données ensuite :

```text
gfsh> rebalance --simulate=true
gfsh> rebalance
```

### Arrêt, sauvegarde et restauration

```text
gfsh> backup disk-store --dir=/sauv/geode
gfsh> backup disk-store --dir=/sauv/geode-incr --baseline-dir=/sauv/geode
gfsh> export data --region=sessions --member=srv1 --file=/sauv/sessions.gfd
gfsh> shutdown --include-locators=true
```

- La sauvegarde ne couvre que les membres **en marche** : tous les démarrer avant.
- La restauration se fait cluster arrêté, avec le script créé dans la sauvegarde de chaque serveur ; il refuse d'écraser des fichiers existants.
- Arrêter avec `shutdown`, tous les membres étant présents, évite des données divergentes au redémarrage.

### Coupure réseau

Geode donne un poids à chaque membre : 15 au serveur principal, 10 aux autres serveurs, 3 aux locators. Si un groupe perd **51 %** du poids d'un coup, il s'arrête pour éviter deux clusters divergents. Répartir serveurs et locators sur des machines et des baies différentes ; un cluster de deux serveurs supporte mal la perte du principal.

## VoltDB (Volt Active Data)

**VoltDB** est une base **SQL en mémoire** ACID conçue pour des millions de transactions par seconde (télécoms, facturation temps réel, fraude), avec procédures stockées Java et réplication. L'éditeur (**Volt Active Data**) a arrêté l'édition communautaire libre : seules d'anciennes versions AGPL restent disponibles, sans correctifs. Pour un nouveau projet, préférez une base maintenue ([[12-sql-distribue/03-tidb|TiDB]], [[01-ignite-hazelcast|Ignite]]) ou l'offre commerciale.

```bash
voltdb init --dir=/srv/voltdb --config=deploiement.xml
voltdb start --dir=/srv/voltdb --host=10.0.20.71,10.0.20.72,10.0.20.73 --count=3
sqlcmd --servers=10.0.20.71
voltadmin status ; voltadmin save /sauv/volt instantane ; voltadmin pause ; voltadmin resume
```

### Tolérance aux pannes et instantanés

```xml
<?xml version="1.0"?>
<!-- deploiement.xml -->
<deployment>
  <cluster sitesperhost="8" kfactor="1"/>
  <snapshot enabled="true" frequency="6h" prefix="auto" retain="4"/>
</deployment>
```

- `kfactor` vaut **0** par défaut : la perte d'une machine arrête la base. Avec 1, chaque partition existe en double, et la capacité utile est divisée par deux.
- Le nombre de machines × `sitesperhost` doit être divisible par `kfactor + 1`. Ici : 3 × 8 = 24, divisible par 2.

### Arrêt et mise à jour

| Commande | Effet |
| --- | --- |
| `voltadmin shutdown --save` | Instantané final, puis arrêt : à utiliser avant une mise à jour |
| `voltadmin shutdown --cancel` | Annuler un arrêt en cours |
| `voltadmin shutdown --force` | Arrêt immédiat, **sans** instantané final |
| `voltadmin show snapshots` | Suivre les instantanés, qui se font en arrière-plan |

Le journal de commandes, qui évite de perdre les transactions entre deux instantanés, n'existe que dans l'édition commerciale. Avec une ancienne édition libre, tout ce qui suit le dernier instantané est perdu en cas de panne générale. L'éditeur propose désormais une *Developer Edition* avec une licence de 100 jours ; depuis la version 12, `voltdb init` exige un fichier de licence (`--license`).

Interface : [[03-interface-graphique|interfaces graphiques]] · commandes : [[90-aide-memoire|aide-mémoire]].
