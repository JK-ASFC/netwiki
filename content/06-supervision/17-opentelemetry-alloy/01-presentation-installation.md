---
title: Présentation, installation et configuration
description: OpenTelemetry Collector (CNCF) et Grafana Alloy — collecteurs unifiés de métriques, journaux et traces : OpenTelemetry (standard, SDK, protocole OTLP, distributions core et contrib du Collector, récepteurs, processeurs, exportateurs, pipelines, extensions, déploiement agent ou passerelle, installation Linux paquets, Windows MSI, Docker, Kubernetes avec l'opérateur), Grafana Alloy (successeur de Grafana Agent et Promtail, syntaxe Alloy, composants prometheus.scrape, loki.source, otelcol, interface de débogage, conversion des anciennes configurations) et exemples vers Prometheus, Loki, Tempo et autres.
tags: [opentelemetry, otel, collector, otlp, grafana alloy, télémétrie, traces]
icon: info
verifie: 2026-12-25
version_testee: Alloy 1.23, Collector 0.167
source: https://github.com/grafana/alloy/tree/main/docs/sources
---

**OpenTelemetry** (OTel) est le standard ouvert d'instrumentation : les applications produisent métriques, journaux et **traces** au format **OTLP**, et un **Collector** les reçoit, les transforme et les envoie vers les outils de votre choix, sans dépendre d'un fournisseur. **Grafana Alloy** est la distribution du Collector de Grafana Labs, qui remplace Grafana Agent et Promtail.

Les trois **signaux** (traces, métriques, journaux) partagent une même description de la source (*resource* : `service.name`, `deployment.environment.name`, hôte) définie par les **conventions sémantiques** OTel, ce qui permet de passer d'une trace lente au journal correspondant.

| Brique du Collector | Exemples |
| --- | --- |
| **Receivers** | `otlp` (4317 gRPC, 4318 HTTP), `prometheus`, `hostmetrics`, `filelog`, `journald`, `syslog`, `kafka`, `jaeger`, `zipkin`, `statsd`, `fluentforward`, `k8s_cluster`, `kubeletstats`, `loki` |
| **Processors** | `queue_batch`, `memory_limiter`, `resource`, `resourcedetection`, `attributes`, `filter`, `transform` (OTTL), `k8sattributes`, `tail_sampling`, `probabilistic_sampler`, `redaction` |
| **Exporters** | `otlp`/`otlphttp` (Tempo, Jaeger, SigNoz), `prometheusremotewrite`, `prometheus` (expose en `/metrics`), `otlphttp` vers Loki, `kafka`, `file`, `debug` |
| **Connectors** | `spanmetrics` (métriques RED à partir des traces), `servicegraph`, `count`, `routing` |
| **Extensions** | `health_check`, `pprof`, `zpages`, `basicauth`, `oauth2client`, `file_storage` (file d'attente persistante) |

> [!NOTE]
> Les versions récentes du Collector renomment plusieurs composants : `otlphttp` devient `otlp_http`, `otlp` (exportateur) `otlp_grpc`, `hostmetrics` `host_metrics`, `filelog` `file_log`, `prometheusremotewrite` `prometheus_remote_write`, `spanmetrics` `span_metrics`. Les anciens noms sont encore acceptés mais dépréciés. Le processeur `batch` l'est aussi : `queue_batch` le remplace. `otelcol-contrib components` affiche ceux de votre version.

### Agent ou passerelle

- **Agent** : un Collector par hôte/nœud (collecte locale `host_metrics`/`file_log`, enrichissement, relais). Faible latence, résilient.
- **Passerelle** (*gateway*) : un (ou plusieurs) Collector central recevant l'OTLP des agents et des applications — c'est là que se font l'échantillonnage par traces complètes (`tail_sampling`), la limitation de débit et le routage par destination. Les deux se combinent (agents → passerelle → bases).

## OpenTelemetry Collector

```bash
# Debian/Ubuntu : paquet .deb des versions GitHub (distribution contrib, la plus complète)
sudo apt install ./otelcol-contrib_0.167.0_linux_amd64.deb      # service otelcol-contrib, configuration /etc/otelcol-contrib/config.yaml
```

Windows : MSI ; Docker : `otel/opentelemetry-collector-contrib` ; Kubernetes : **OpenTelemetry Operator** (ressource `OpenTelemetryCollector` et injection automatique de l'instrumentation).

```yaml
receivers:
  otlp:
    protocols: { grpc: { endpoint: 0.0.0.0:4317 }, http: { endpoint: 0.0.0.0:4318 } }
  host_metrics:
    collection_interval: 30s
    scrapers: { cpu: {}, memory: {}, filesystem: {}, network: {} }
processors:
  memory_limiter: { check_interval: 1s, limit_percentage: 80 }
  queue_batch: {}
  resource:
    attributes: [{ key: deployment.environment.name, value: prod, action: upsert }]
extensions:
  health_check: { endpoint: localhost:13133 }
exporters:
  otlp_grpc/tempo: { endpoint: tempo.corp.exemple.fr:4317, tls: { insecure: true } }
  prometheus_remote_write: { endpoint: http://vm.corp.exemple.fr:8428/api/v1/write }
  otlp_http/loki: { endpoint: http://loki.corp.exemple.fr:3100/otlp }
service:
  extensions: [health_check]
  pipelines:
    traces: { receivers: [otlp], processors: [memory_limiter, queue_batch], exporters: [otlp_grpc/tempo] }
    metrics: { receivers: [otlp, host_metrics], processors: [memory_limiter, resource, queue_batch], exporters: [prometheus_remote_write] }
    logs: { receivers: [otlp], processors: [memory_limiter, queue_batch], exporters: [otlp_http/loki] }
```

```bash
otelcol-contrib validate --config /etc/otelcol-contrib/config.yaml && sudo systemctl restart otelcol-contrib
```

> [!WARNING]
> `0.0.0.0` ouvre la réception OTLP à tout le réseau, sans authentification. Sur un agent qui ne sert que des applications locales, écoutez sur `localhost`. Sur une passerelle, filtrez les ports 4317 et 4318 et activez TLS.

### Échantillonnage des traces (passerelle)

Sur une passerelle, `tail_sampling` décide de garder ou non une trace **une fois complète** (par ex. toujours les erreurs et les traces lentes, 10 % du reste) :

```yaml
processors:
  tail_sampling:
    decision_wait: 10s
    policies:
      - name: erreurs
        type: status_code
        status_code: { status_codes: [ERROR] }
      - name: lentes
        type: latency
        latency: { threshold_ms: 1000 }
      - name: echantillon
        type: probabilistic
        probabilistic: { sampling_percentage: 10 }
```

Le connecteur `span_metrics` dérive en plus des métriques de débit, d'erreurs et de latence (RED) par service directement des traces.

## Grafana Alloy

```bash
# Debian, Ubuntu
sudo mkdir -p /etc/apt/keyrings
sudo wget -O /etc/apt/keyrings/grafana.asc https://apt.grafana.com/gpg-full.key
sudo chmod 644 /etc/apt/keyrings/grafana.asc
echo "deb [signed-by=/etc/apt/keyrings/grafana.asc] https://apt.grafana.com stable main" | sudo tee /etc/apt/sources.list.d/grafana.list
sudo apt update && sudo apt install alloy
sudo systemctl enable --now alloy
```

| Système | Installation |
| --- | --- |
| RHEL, AlmaLinux, Fedora | Dépôt `https://rpm.grafana.com`, puis `sudo dnf install alloy` |
| Windows | `winget install GrafanaLabs.Alloy`, ou l'installeur (`/S` pour une installation silencieuse) |
| macOS | `brew install grafana/grafana/alloy` |
| Docker | Image `grafana/alloy` |

```bash
docker run -d --name alloy -p 127.0.0.1:12345:12345 -v $PWD/config.alloy:/etc/alloy/config.alloy \
  grafana/alloy:v1.23.0 run --server.http.listen-addr=0.0.0.0:12345 --storage.path=/var/lib/alloy/data /etc/alloy/config.alloy
```

Le service lit `/etc/alloy/config.alloy`. Ses options de lancement (`CONFIG_FILE`, `CUSTOM_ARGS`) sont dans `/etc/default/alloy` (Debian, Ubuntu) ou `/etc/sysconfig/alloy` (RHEL).

```text
// /etc/alloy/config.alloy
prometheus.exporter.unix "noeud" { }
prometheus.scrape "noeud" {
  targets    = prometheus.exporter.unix.noeud.targets
  forward_to = [prometheus.remote_write.mimir.receiver]
}
prometheus.remote_write "mimir" {
  endpoint { url = "http://mimir.corp.exemple.fr/api/v1/push" }
}
local.file_match "journaux" { path_targets = [{"__path__" = "/var/log/*.log", "job" = "syslog"}] }
loki.source.file "journaux" {
  targets    = local.file_match.journaux.targets
  forward_to = [loki.write.central.receiver]
}
loki.write "central" {
  endpoint { url = "http://loki.corp.exemple.fr:3100/loki/api/v1/push" }
}
```

Alloy décrit un **graphe de composants** reliés par leurs références (`forward_to`, `.targets`). Familles de composants :

| Préfixe | Rôle | Exemples |
| --- | --- | --- |
| `prometheus.*` | Métriques | `prometheus.scrape`, `prometheus.exporter.unix`, `prometheus.exporter.windows`, `prometheus.relabel`, `prometheus.remote_write` |
| `loki.*` | Journaux | `loki.source.file`, `loki.source.journal`, `loki.source.syslog`, `loki.process` (étapes), `loki.write` |
| `otelcol.*` | OTLP (traces/métriques/logs) | `otelcol.receiver.otlp`, `otelcol.processor.batch`, `otelcol.processor.tail_sampling`, `otelcol.exporter.otlp` |
| `discovery.*` | Découverte de cibles | `discovery.kubernetes`, `discovery.docker`, `discovery.file`, `discovery.relabel` |
| `pyroscope.*` | Profilage continu | `pyroscope.scrape`, `pyroscope.write` |
| Utilitaires | Divers | `local.file_match`, `remote.http` |

S'y ajoutent des **blocs de configuration**, qui ne sont pas des composants : `logging`, `livedebugging`, `declare` (composants personnalisés).

### Lire le journal systemd

```text
loki.relabel "journal" {
  forward_to = []
  rule {
    source_labels = ["__journal__systemd_unit"]
    target_label  = "unit"
  }
}
loki.source.journal "systeme" {
  relabel_rules = loki.relabel.journal.rules
  labels        = {"job" = "journal"}
  forward_to    = [loki.write.central.receiver]
}
```

Le service tourne sous le compte `alloy`, qui doit avoir le droit de lire les journaux :

```bash
sudo usermod -aG adm,systemd-journal alloy
sudo systemctl restart alloy
```

### Contrôler, appliquer, convertir

```bash
alloy validate /etc/alloy/config.alloy                # contrôler la configuration
alloy fmt --write config.alloy                        # remettre en forme ; sans --write, affiche seulement le résultat
sudo systemctl reload alloy                           # recharger sans arrêter la collecte
alloy convert --source-format=promtail --report=rapport.txt -o config.alloy promtail.yaml
```

`convert` accepte aussi `prometheus`, `static` (Grafana Agent) et `otelcol`. Relisez le rapport avant de mettre le résultat en service.

L'interface de débogage écoute sur `http://localhost:12345` : elle montre le graphe des composants, leur état et leurs valeurs. Pour voir passer les données en direct, ajoutez ce bloc à la configuration :

```text
livedebugging {
  enabled = true
}
```

> [!WARNING]
> Cette interface n'est pas protégée par défaut. N'ouvrez pas le port 12345 au réseau ; passez par un tunnel SSH ou un reverse proxy avec authentification.

<!-- CAPTURE: Grafana Alloy — interface de débogage, graphe des composants | _assets/alloy-ui.png -->

## Mise à jour

Sauvegardez le fichier de configuration, lisez les changements de la nouvelle version, puis mettez à jour le paquet. Contrôlez ensuite la configuration avec la nouvelle version (`otelcol-contrib validate` ou `alloy validate`) avant de redémarrer le service.

## Dépannage

| Symptôme | Cause probable | Correction |
| --- | --- | --- |
| Le service ne démarre pas | Erreur de configuration | `validate`, puis `journalctl -u alloy` ou `-u otelcol-contrib` |
| `unknown type` au démarrage du Collector | Composant absent de la distribution installée | Prendre la distribution `contrib` ; vérifier avec `components` |
| Composant en rouge dans l'interface d'Alloy | Cible injoignable ou droits insuffisants | Ouvrir le composant et lire son message d'état |
| Journaux absents | Le compte `alloy` ne peut pas lire les fichiers | `sudo -u alloy head -1 /var/log/syslog`, puis corriger les groupes |
| Rien n'arrive dans la base | Mauvaise adresse, port ou TLS | Ajouter l'exportateur `debug` et suivre les journaux du Collector |
| Traces incomplètes avec `tail_sampling` | Les parties d'une trace arrivent sur des passerelles différentes | Répartir par identifiant de trace, ou garder une seule passerelle |

Commandes : [[90-aide-memoire|aide-mémoire]].
