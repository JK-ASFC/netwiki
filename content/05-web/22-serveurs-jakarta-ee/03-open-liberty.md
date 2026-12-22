---
title: Open Liberty
description: Open Liberty — serveur Java modulaire d'IBM (base de WebSphere Liberty) pour Jakarta EE et MicroProfile : installation (archive, Docker icr.io/appcafe/open-liberty, plugins Maven et Gradle), commande server (create, start, run, stop, status, package), server.xml et fonctionnalités (features), déploiement par dossier dropins ou application déclarée, TLS et keystore, variables, mode développement liberty:dev, Admin Center, mises à jour et images conteneur.
tags: [open liberty, websphere liberty, jakarta ee, microprofile, java]
icon: info
---

**Open Liberty** (EPL) ne charge que les **fonctionnalités** déclarées dans `server.xml` : démarrage en quelques secondes, faible empreinte, parfait en conteneur. C'est la base libre de **WebSphere Liberty** (IBM), avec lequel il est compatible.

## Installation

```bash
unzip openliberty-*.zip -d /opt && export PATH=/opt/wlp/bin:$PATH
server create inventaire                      # /opt/wlp/usr/servers/inventaire/server.xml
cp inventaire.war /opt/wlp/usr/servers/inventaire/dropins/
server start inventaire ; server status inventaire
tail -f /opt/wlp/usr/servers/inventaire/logs/messages.log
```

Windows : `server.bat`, service via `server registerWinService` (selon version) ou WinSW. Docker : `icr.io/appcafe/open-liberty:full-java21-openj9-ubi-minimal` (ou `kernel-slim` + `features.sh` pour n'installer que le nécessaire).

## server.xml

```xml
<server description="Inventaire">
  <featureManager>
    <feature>jakartaee-10.0</feature>
    <feature>mpHealth-4.0</feature>
    <feature>mpMetrics-5.1</feature>
    <feature>adminCenter-1.0</feature>
  </featureManager>
  <variable name="http.port" defaultValue="9080"/>
  <httpEndpoint id="defaultHttpEndpoint" host="*" httpPort="${http.port}" httpsPort="9443"/>
  <keyStore id="defaultKeyStore" password="{xor}…"/>          <!-- securityUtility encode -->
  <quickStartSecurity userName="admin" userPassword="{xor}…"/>
  <dataSource id="ds" jndiName="jdbc/inventaire">
    <jdbcDriver libraryRef="pg"/>
    <properties.postgresql serverName="srv-db-01" portNumber="5432" databaseName="inventaire" user="inventaire" password="{aes}…"/>
  </dataSource>
  <library id="pg"><fileset dir="${shared.resource.dir}/jdbc" includes="postgresql-*.jar"/></library>
  <webApplication location="inventaire.war" contextRoot="/inventaire"/>
</server>
```

```bash
/opt/wlp/bin/securityUtility encode --encoding=aes 'MdpBase2026'
server package inventaire --include=minify     # archive autonome pour déploiement
```

Développement : `mvn liberty:dev` (rechargement à chaud). Santé MicroProfile : `/health/ready`, métriques : `/metrics` (format Prometheus).

## Commandes du serveur

| Commande | Effet |
| --- | --- |
| `server run inventaire` | Lance au premier plan : conteneur ou service systemd |
| `server debug inventaire` | Lance avec le débogueur Java |
| `server dump inventaire` | Archive de diagnostic : configuration, journaux, état |
| `server javadump inventaire` | État de la machine virtuelle Java, pour un blocage |
| `server list` | Serveurs définis |
| `featureUtility installServerFeatures inventaire` | Installe les fonctionnalités citées dans `server.xml` |

`featureUtility` vérifie la signature des fonctionnalités téléchargées depuis la version 23.0.0.10. Ne désactivez pas ce contrôle avec `--verify=skip`, même derrière un proxy.

## Image de conteneur minimale

```dockerfile
FROM icr.io/appcafe/open-liberty:kernel-slim-java21-openj9-ubi-minimal
COPY --chown=1001:0 server.xml /config/
RUN features.sh
COPY --chown=1001:0 inventaire.war /config/apps/
COPY --chown=1001:0 postgresql.jar /opt/ol/wlp/usr/shared/resources/jdbc/
RUN configure.sh
```

`features.sh` n'installe que les fonctionnalités de `server.xml`, `configure.sh` prépare le cache de classes. Copier `server.xml` **avant** l'application garde l'étape la plus longue en cache d'une construction à l'autre. Les mots de passe se passent au démarrage, par variables ou secrets, jamais dans l'image.

### Démarrage très rapide : InstantOn

InstantOn enregistre l'état du serveur déjà démarré dans l'image, puis le restaure. Il demande :

- Linux avec un noyau **5.9** ou plus récent ;
- la machine virtuelle Java **IBM Semeru**, seule prise en charge ;
- les capacités `CHECKPOINT_RESTORE` et `SETPCAP` accordées au conteneur.

Intéressant pour une mise à l'échelle depuis zéro ([[13-conteneurs/34-serverless-keda/01-knative|Knative]]), inutile pour un service toujours actif.

## Sondes Kubernetes

```yaml
startupProbe:   { httpGet: { path: /health/started, port: 9080 }, failureThreshold: 30, periodSeconds: 2 }
readinessProbe: { httpGet: { path: /health/ready, port: 9080 } }
livenessProbe:  { httpGet: { path: /health/live, port: 9080 } }
```

## Dépannage

| Symptôme | Piste |
| --- | --- |
| Page 404 sur l'application | Attendre `CWWKT0016I` dans `messages.log`, qui donne l'adresse exacte |
| Fonctionnalité introuvable | Absente du noyau minimal : lancer `featureUtility` ou `features.sh` |
| Accès impossible depuis une autre machine | `host="*"` manquant dans `httpEndpoint` : l'écoute se limite à `localhost` |
| Erreur de source de données | Pilote JDBC absent du dossier `shared/resources/jdbc` |

Interface : [[04-interface-graphique|Admin Center]] · commandes : [[90-aide-memoire|aide-mémoire]].
