---
title: Node-RED
description: Node-RED (OpenJS Foundation, Apache 2.0) — programmation visuelle de flux pour l'IoT, l'intégration et l'automatisation : installation (npm sur Linux, Windows et macOS, script pour Debian et Raspberry Pi, Docker), éditeur web (port 1880), nœuds (inject, debug, function, change, switch, http in/request, mqtt, tcp, exec, file, delay), palette de nœuds supplémentaires (Modbus, SNMP, InfluxDB, Telegram, bases de données), contexte et variables, sous-flux, projets Git, sécurisation (adminAuth, HTTPS, settings.js), sauvegarde des flux et exemples (supervision MQTT vers InfluxDB, webhook vers alerte).
tags: [node-red, low-code, iot, mqtt, automatisation, flux]
icon: info
---

**Node-RED** relie des **nœuds** par glisser-déposer pour transformer et router des messages : capteurs MQTT ([[05-mosquitto/01-presentation-configuration|Mosquitto]]), API HTTP, bases de données, fichiers, commandes système. Très utilisé en IoT, domotique, supervision industrielle et pour des intégrations rapides. Pour des workflows métier avec de nombreuses applications SaaS, voir aussi [[05-ia-productivite/06-n8n|n8n]] et [[02-huginn-activepieces-windmill|Activepieces]].

## Concepts

| Notion | Rôle |
| --- | --- |
| **Nœud** | Une brique : entrée (`mqtt in`, `inject`, `http in`), traitement (`function`, `change`, `switch`), sortie (`mqtt out`, `debug`, `http response`) |
| **Flux** (*flow*) | Un onglet de nœuds câblés ensemble |
| **Message** (`msg`) | Objet qui circule entre nœuds ; charge utile dans `msg.payload`, topic dans `msg.topic` |
| **Câble** | Relie une sortie à une (ou plusieurs) entrée(s) |
| **Contexte** | Mémoire persistante : `context` (nœud), `flow` (onglet), `global` (instance) |
| **Palette** | Catalogue des types de nœuds installés (extensible depuis la bibliothèque) |

## Installation

```bash
# Debian, Ubuntu, Raspberry Pi OS : script officiel (Node.js LTS + service systemd nodered)
bash <(curl -sL https://github.com/node-red/linux-installers/releases/latest/download/update-nodejs-and-nodered-deb)
sudo systemctl enable --now nodered          # éditeur http://<hôte>:1880
# Toutes plates-formes avec Node.js : npm install -g --unsafe-perm node-red && node-red
docker run -d -p 1880:1880 -v node_red_data:/data --name nodered nodered/node-red
```

Windows : `npm install -g --unsafe-perm node-red` puis service via NSSM ou PM2.

## Sécuriser

```bash
node-red admin hash-pw              # hacher un mot de passe
```

```javascript
// ~/.node-red/settings.js (extraits)
adminAuth: { type: "credentials", users: [{ username: "admin", password: "$2b$08$…", permissions: "*" }] },
https: { key: require("fs").readFileSync("/etc/nodered/tls.key"), cert: require("fs").readFileSync("/etc/nodered/tls.crt") },
credentialSecret: process.env.NODE_RED_CREDENTIAL_SECRET,
```

Sans `adminAuth`, n'importe qui accédant au port 1880 peut exécuter du code sur le serveur (nœuds *exec* et *function*).

## Nœuds de base

| Nœud | Usage |
| --- | --- |
| `inject` | Déclencher un flux (bouton, périodique, au démarrage) |
| `debug` | Afficher `msg` dans le panneau de débogage |
| `function` | Code JavaScript (`return msg;`) pour une logique sur mesure |
| `change` | Modifier des propriétés de `msg` sans code (set, move, delete, jsonata) |
| `switch` | Router selon une condition |
| `template` | Mettre en forme (Mustache) |
| `http in` / `http response` / `http request` | Créer une API ou appeler une API |
| `mqtt in` / `mqtt out` | S'abonner / publier sur un courtier MQTT |
| `exec` | Lancer une commande système |
| `link in`/`link out` | Relier des flux entre onglets |

## Palette : installer des nœuds

```bash
# Depuis l'interface : menu → « Manage palette » → onglet Install
# ou en ligne de commande, dans le dossier de données :
cd ~/.node-red && npm install node-red-dashboard node-red-contrib-home-assistant-websocket
sudo systemctl restart nodered
```

Nœuds très utilisés : **node-red-dashboard** (tableau de bord web `/ui`, ou **Dashboard 2.0**), `node-red-contrib-home-assistant-websocket`, nœuds Modbus, SNMP, Telegram, e-mail, InfluxDB, PostgreSQL. L'IoT se câble typiquement ainsi : [[33-materiel-iot/06-zigbee-zwave/01-zigbee2mqtt-zwavejs|Zigbee2MQTT]] → MQTT → Node-RED (logique) → tableau de bord ou Home Assistant.

## Exemple de flux

`mqtt in` (topic `usine/+/temperature`) → `change` (extraire la valeur) → `switch` (> 60 °C) → `http request` vers un webhook d'alerte (Teams, [[17-stackstorm/01-presentation-installation|StackStorm]]) ; en parallèle `influxdb out` vers [[10-influxdb/01-presentation-installation|InfluxDB]] pour les graphiques Grafana.

Flux enregistrés dans `~/.node-red/flows.json` : sauvegarder ce fichier, `flows_cred.json` et `settings.js`, ou activer les **projets** (dépôt Git).

## Dépannage

| Symptôme | Cause | Solution |
| --- | --- | --- |
| Identifiants des nœuds perdus après restauration | `credentialSecret` manquant/différent | Restaurer la même clé dans `settings.js` |
| Nœud absent après import d'un flux | Nœud de palette non installé | *Manage palette* → installer le `node-red-contrib-…` |
| `mqtt in` reste « connecting » | Courtier injoignable, identifiants, TLS | Vérifier le courtier ([[12-recherche-messages/05-mosquitto/02-ponts-exploitation\|Mosquitto]]), port 1883/8883 |
| Éditeur inaccessible | Service arrêté, port, lié à 127.0.0.1 | `systemctl status nodered`, reverse proxy |
| Flux qui boucle / fuite mémoire | Câblage récursif, contexte non borné | Panneau de débogage, revoir les `function`/contexte |

<!-- CAPTURE: Node-RED — éditeur de flux | _assets/node-red-editeur.png -->

Suite : [[02-huginn-activepieces-windmill|Huginn, Activepieces et Windmill]] · [[90-aide-memoire|aide-mémoire]].
