## Rapport de veille du 2026-12-13

| Sources suivies | Nouvelles versions | Correctifs de sécurité | Changements à vérifier | Fins de vie < 120 j | Erreurs |
| --- | --- | --- | --- | --- | --- |
| 600 | 163 | 57 | 48 | 24 | 7 |

### Nouvelles versions

| Service | Avant | Maintenant | Date | Alertes | Fiche |
| --- | --- | --- | --- | --- | --- |
| [Docker Engine](https://github.com/moby/moby/releases/tag/docker-v29.10.2) | docker-v29.10.1 | **docker-v29.10.2** | 2026-12-10 | 🔒 sécurité | `13-conteneurs/01-docker` |
| [openSUSE Leap](https://endoflife.date/opensuse) | 16.0 | **16.1** | 2026-11-03 | — | `24-systemes-exploitation/03-opensuse` |
| [TrueNAS SCALE](https://github.com/truenas/middleware/releases/tag/TS-27.0.0) | TS-25.10.8 | **TS-27.0.0** |  | — | `09-fichiers-partage/21-truenas-scale` |
| [Kanidm](https://github.com/kanidm/kanidm/releases/tag/v1.12.3) | v1.12.2 | **v1.12.3** | 2026-12-08 | 🔒 sécurité | `01-annuaire-identite/14-kanidm` |
| [Gluu Flex](https://github.com/JanssenProject/jans/releases/tag/v2.7.1) | v2.6.1 | **v2.7.1** | 2026-12-08 | ⚠️ changements | `01-annuaire-identite/19-plateformes-iam` |
| [LinOTP](https://github.com/LinOTP/LinOTP/releases/tag/release%2F4.0.1) | release/4.0.0 | **release/4.0.1** |  | — | `01-annuaire-identite/17-privacyidea-linotp` |
| [Zitadel](https://github.com/zitadel/zitadel/releases/tag/v4.22.0) | v4.21.0 | **v4.22.0** | 2026-12-09 | ⚠️ changements | `01-annuaire-identite/19-plateformes-iam` |
| [Casdoor](https://github.com/casdoor/casdoor/releases/tag/v4.37.0) | v4.34.0 | **v4.37.0** | 2026-12-12 | — | `01-annuaire-identite/19-plateformes-iam` |
| [Logto](https://github.com/logto-io/logto/releases/tag/v1.47.0) | v1.46.0 | **v1.47.0** | 2026-12-07 | 🔒 sécurité | `01-annuaire-identite/19-plateformes-iam` |
| [gopass](https://github.com/gopasspw/gopass/releases/tag/v1.17.8) | v1.17.5 | **v1.17.8** | 2026-12-10 | — | `01-annuaire-identite/21-gopass` |
| [Knot DNS](https://github.com/CZ-NIC/knot/releases/tag/v3.6.3) | v3.6.2 | **v3.6.3** |  | — | `02-dns/06-knot-nsd-maradns` |
| [Unbound](https://github.com/NLnetLabs/unbound/releases/tag/release-1.26.3) | release-1.26.2 | **release-1.26.3** | 2026-12-09 | 🔒 sécurité | `02-dns/02-unbound` |
| [AdGuard Home](https://github.com/AdguardTeam/AdGuardHome/releases/tag/v1.0.2) | v1.0.1 | **v1.0.2** | 2026-12-07 | 🔒 sécurité | `02-dns/09-dns-filtrants` |
| [Kea Stork](https://github.com/isc-projects/stork/releases/tag/v2.7.0) | v2.6.0 | **v2.7.0** |  | — | `03-dhcp/02-kea` |
| [phpIPAM](https://github.com/phpipam/phpipam/releases/tag/v1.9.4) | v1.9.2 | **v1.9.4** | 2026-12-13 | 🔒 sécurité | `18-infrastructure-systeme/09-phpipam` |
| [NetBox](https://github.com/netbox-community/netbox/releases/tag/v4.7.7) | v4.7.6 | **v4.7.7** | 2026-12-08 | — | `18-infrastructure-systeme/08-netbox-nautobot` |
| [Nautobot](https://github.com/nautobot/nautobot/releases/tag/v3.3.0) | v3.2.11 | **v3.3.0** | 2026-12-07 | ⚠️ changements | `18-infrastructure-systeme/08-netbox-nautobot` |
| [strongSwan](https://github.com/strongswan/strongswan/releases/tag/6.2.0) | 6.1.0 | **6.2.0** | 2026-12-07 | 🔒 sécurité ⚠️ changements | `08-acces-distant-vpn/04-strongswan` |
| [Tailscale (client open source)](https://github.com/tailscale/tailscale/releases/tag/v1.106.5) | v1.106.4 | **v1.106.5** | 2026-12-11 | — | `08-acces-distant-vpn/05-tailscale-headscale` |
| [NetBird](https://github.com/netbirdio/netbird/releases/tag/v0.85.1) | v0.84.1 | **v0.85.1** | 2026-12-11 | ⚠️ changements | `08-acces-distant-vpn/11-netbird-nebula` |
| [NGINX](https://github.com/nginx/nginx/releases/tag/release-1.31.11) | release-1.31.10 | **release-1.31.11** | 2026-12-09 | 🔒 sécurité | `05-web/03-nginx` |
| [HAProxy](https://endoflife.date/haproxy) | 3.4.9 | **3.5.0** | 2026-12-02 | — | `07-proxy-cache/01-haproxy` |
| [Traefik Proxy](https://github.com/traefik/traefik/releases/tag/v3.8.2) | v3.8.0 | **v3.8.2** | 2026-12-10 | — | `07-proxy-cache/04-traefik` |
| [KrakenD Community](https://github.com/krakend/krakend-ce/releases/tag/v3.0.7) | v3.0.6 | **v3.0.7** | 2026-12-09 | — | `07-proxy-cache/12-passerelles-api-alternatives` |
| [Odyssey](https://github.com/yandex/odyssey/releases/tag/v1.5.5) | v1.5.3 | **v1.5.5** | 2026-12-09 | — | `07-proxy-cache/14-proxys-bases-de-donnees` |
| [Node.js](https://github.com/nodejs/node/releases/tag/v27.0.0-alpha.0.3.0) | v27.0.0-alpha.0.2.0 | **v27.0.0-alpha.0.3.0** | 2026-12-09 | — | `05-web/06-nodejs` |
| [Deno](https://github.com/denoland/deno/releases/tag/v2.9.9) | v2.9.8 | **v2.9.9** | 2026-12-09 | — | `05-web/14-deno` |
| [Python](https://endoflife.date/python) | 3.15.2 | **3.15.3** | 2026-12-08 | — | `05-web/07-python` |
| [.NET SDK](https://endoflife.date/dotnet) | 11.0.0 | **11.0.1** | 2026-12-08 | — | `05-web/18-dotnet-mono` |
| [PowerShell](https://github.com/PowerShell/PowerShell/releases/tag/v7.7.1) | v7.7.0 | **v7.7.1** | 2026-12-08 | — | `05-web/19-powershell` |
| [Erlang/OTP](https://github.com/erlang/otp/releases/tag/OTP-29.2) | OTP-27.3.4.20 | **OTP-29.2** | 2026-12-09 | 🔒 sécurité ⚠️ changements | `05-web/21-erlang-elixir` |
| [Payara Community](https://github.com/payara/Payara/releases/tag/payara-server-7.2026.12) | payara-server-7.2026.11 | **payara-server-7.2026.12** | 2026-12-09 | 🔒 sécurité | `05-web/22-serveurs-jakarta-ee` |
| [Jenkins](https://github.com/jenkinsci/jenkins/releases/tag/jenkins-2.594) | jenkins-2.593 | **jenkins-2.594** | 2026-12-08 | — | `14-devops/05-jenkins` |
| [CockroachDB](https://github.com/cockroachdb/cockroach/releases/tag/v26.2.14) | v26.2.13 | **v26.2.14** | 2026-10-26 | — | `11-bases-de-donnees/12-sql-distribue` |
| [TimescaleDB](https://github.com/timescale/timescaledb/releases/tag/2.32.3) | 2.32.2 | **2.32.3** | 2026-12-10 | — | `11-bases-de-donnees/13-extensions-postgresql` |
| [QuestDB](https://github.com/questdb/questdb/releases/tag/10.3.0) | 10.2.0 | **10.3.0** | 2026-12-11 | ⚠️ changements | `11-bases-de-donnees/14-questdb` |
| [MongoDB Community Server](https://endoflife.date/mongodb) | 9.0.8 | **9.0.9** | 2026-12-09 | — | `11-bases-de-donnees/03-mongodb` |
| [CouchDB](https://github.com/apache/couchdb/releases/tag/3.5.4) | 3.5.3.post1 | **3.5.4** |  | — | `11-bases-de-donnees/07-couchdb` |
| [Redis](https://github.com/redis/redis/releases/tag/8.12.2) | 8.12.1 | **8.12.2** | 2026-12-08 | 🔒 sécurité | `11-bases-de-donnees/04-redis` |
| [Valkey](https://github.com/valkey-io/valkey/releases/tag/9.2.2) | 9.2.1 | **9.2.2** | 2026-12-09 | 🔒 sécurité | `11-bases-de-donnees/04-redis` |
| [Dragonfly](https://github.com/dragonflydb/dragonfly/releases/tag/v2.2.0) | v2.1 | **v2.2.0** | 2026-12-09 | 🔒 sécurité ⚠️ changements | `11-bases-de-donnees/17-keydb-dragonfly` |
| [Memcached](https://github.com/memcached/memcached/releases/tag/1.6.47) | 1.6.46 | **1.6.47** |  | — | `11-bases-de-donnees/05-memcached` |
| [Neo4j Community](https://endoflife.date/neo4j) | 2026.10.2 | **2026.11.0** | 2026-12-08 | — | `11-bases-de-donnees/09-neo4j` |
| [SeaweedFS](https://github.com/seaweedfs/seaweedfs/releases/tag/4.57) | 4.56 | **4.57** | 2026-12-07 | — | `09-fichiers-partage/32-stockage-objet` |
| [Rook](https://github.com/rook/rook/releases/tag/v1.21.4) | v1.21.3 | **v1.21.4** | 2026-12-09 | 🔒 sécurité ⚠️ changements | `09-fichiers-partage/33-stockage-kubernetes` |
| [Rclone](https://github.com/rclone/rclone/releases/tag/v1.76.1) | v1.76.0 | **v1.76.1** | 2026-12-09 | — | `09-fichiers-partage/35-rsync-rclone` |
| [Syncthing](https://github.com/syncthing/syncthing/releases/tag/v2.2.0) | v2.1.7 | **v2.2.0** | 2026-12-08 | 🔒 sécurité | `09-fichiers-partage/11-syncthing` |
| [Nextcloud](https://github.com/nextcloud/server/releases/tag/v35.0.4) | v35.0.3 | **v35.0.4** | 2026-12-10 | — | `09-fichiers-partage/08-nextcloud` |
| [SFTPGo](https://github.com/drakkan/sftpgo/releases/tag/v2.8.0) | v2.7.6 | **v2.8.0** | 2026-12-08 | 🔒 sécurité ⚠️ changements | `09-fichiers-partage/36-interfaces-web-fichiers` |
| [Kubernetes](https://github.com/kubernetes/kubernetes/releases/tag/v1.37.4) | v1.37.3 | **v1.37.4** | 2026-12-09 | — | `13-conteneurs/04-kubernetes` |
| [k0s](https://github.com/k0sproject/k0s/releases/tag/v1.37.4%2Bk0s.0) | v1.37.2+k0s.1 | **v1.37.4+k0s.0** | 2026-12-11 | — | `13-conteneurs/24-microk8s-k0s` |
| [Talos Linux](https://github.com/siderolabs/talos/releases/tag/v1.14.8) | v1.14.7 | **v1.14.8** | 2026-12-09 | 🔒 sécurité | `13-conteneurs/25-talos-linux` |
| [OpenShift OKD](https://github.com/okd-project/okd/releases/tag/5.0.0-okd-scos.10) | 5.0.0-okd-scos.9 | **5.0.0-okd-scos.10** | 2026-12-08 | — | `13-conteneurs/27-openshift-okd` |
| [Helm](https://github.com/helm/helm/releases/tag/v4.3.3) | v4.3.2 | **v4.3.3** | 2026-12-06 | 🔒 sécurité | `13-conteneurs/29-helm-kustomize` |
| [Argo CD](https://github.com/argoproj/argo-cd/releases/tag/v3.6.6) | v3.6.4 | **v3.6.6** | 2026-12-10 | 🔒 sécurité ⚠️ changements | `13-conteneurs/30-gitops-argocd-flux` |
| [Flux CD](https://github.com/fluxcd/flux2/releases/tag/v2.10.2) | v2.10.1 | **v2.10.2** | 2026-12-10 | ⚠️ changements | `13-conteneurs/30-gitops-argocd-flux` |
| [Portainer CE](https://github.com/portainer/portainer/releases/tag/2.45.5) | 2.45.4 | **2.45.5** | 2026-12-09 | 🔒 sécurité ⚠️ changements | `13-conteneurs/08-portainer` |
| [Knative](https://github.com/knative/serving/releases/tag/knative-v1.24.2) | knative-v1.24.1 | **knative-v1.24.2** | 2026-12-08 | — | `13-conteneurs/34-serverless-keda` |
| [Cluster API](https://github.com/kubernetes-sigs/cluster-api/releases/tag/v1.15.0) | v1.14.4 | **v1.15.0** | 2026-12-08 | ⚠️ changements | `13-conteneurs/35-crossplane-cluster-api` |
| [Prometheus](https://github.com/prometheus/prometheus/releases/tag/v3.17.0) | v3.16.0 | **v3.17.0** | 2026-12-11 | 🔒 sécurité ⚠️ changements | `06-supervision/02-prometheus` |
| [Grafana OSS](https://github.com/grafana/grafana/releases/tag/v13.4.0) | v13.3.2 | **v13.4.0** | 2026-12-08 | 🔒 sécurité ⚠️ changements | `06-supervision/03-grafana` |
| [VictoriaMetrics](https://github.com/VictoriaMetrics/VictoriaMetrics/releases/tag/v1.158.0) | v1.157.0 | **v1.158.0** | 2026-12-07 | 🔒 sécurité ⚠️ changements | `06-supervision/13-stockage-metriques-long-terme` |
| [Icinga 2](https://github.com/Icinga/icinga2/releases/tag/v2.16.7) | v2.16.6 | **v2.16.7** | 2026-12-07 | 🔒 sécurité | `06-supervision/06-icinga` |
| [Nagios Core](https://github.com/NagiosEnterprises/nagioscore/releases/tag/nagios-4.5.15) | nagios-4.5.14 | **nagios-4.5.15** | 2026-12-09 | 🔒 sécurité | `06-supervision/05-nagios` |
| [Centreon Open Source](https://github.com/centreon/centreon/releases/tag/centreon-web-26.12.0) | centreon-web-25.10.20 | **centreon-web-26.12.0** | 2026-12-08 | — | `06-supervision/01-centreon` |
| [OpenTelemetry Collector](https://github.com/open-telemetry/opentelemetry-collector-releases/releases/tag/v0.167.0) | v0.166.0 | **v0.167.0** | 2026-12-11 | ⚠️ changements | `06-supervision/17-opentelemetry-alloy` |
| [Tempo](https://github.com/grafana/tempo/releases/tag/v3.1.2) | v3.1.1 | **v3.1.2** | 2026-12-10 | 🔒 sécurité | `06-supervision/18-tracage-distribue` |
| [Grafana Alloy](https://github.com/grafana/alloy/releases/tag/v1.22.1) | v1.22.0 | **v1.22.1** | 2026-12-10 | 🔒 sécurité | `06-supervision/17-opentelemetry-alloy` |
| [Logstash](https://endoflife.date/logstash) | 9.5.7 | **9.6.0** | 2026-12-07 | — | `15-journalisation/02-logstash` |
| [SigNoz](https://github.com/SigNoz/signoz/releases/tag/v0.154.0) | v0.153.0 | **v0.154.0** | 2026-12-10 | ⚠️ changements | `06-supervision/19-observabilite-unifiee` |
| [OSSEC](https://github.com/ossec/ossec-hids/releases/tag/4.5.1) | 4.5.0 | **4.5.1** | 2026-12-06 | 🔒 sécurité | `16-securite/12-ossec` |
| [Snort](https://github.com/snort3/snort3/releases/tag/3.13.3.0) | 3.13.2.0 | **3.13.3.0** | 2026-12-08 | — | `16-securite/06-snort` |
| [Security Onion](https://github.com/Security-Onion-Solutions/securityonion/releases/tag/3.5.0-20261208) | 3.4.0-20261102 | **3.5.0-20261208** | 2026-12-09 | 🔒 sécurité | `16-securite/13-security-onion` |
| [MISP](https://github.com/MISP/MISP/releases/tag/v3.0.0) | v2.5.53 | **v3.0.0** | 2026-12-10 | ⚠️ changements | `16-securite/14-reponse-incident-cti` |
| [OpenCTI](https://github.com/OpenCTI-Platform/opencti/releases/tag/7.261210.0) | 7.261204.1 | **7.261210.0** | 2026-12-10 | 🔒 sécurité | `16-securite/14-reponse-incident-cti` |
| [FleetDM](https://github.com/fleetdm/fleet/releases/tag/fleet-v5.0.0) | fleet-v4.96.0 | **fleet-v5.0.0** | 2026-12-08 | 🔒 sécurité ⚠️ changements | `16-securite/16-osquery-fleet` |
| [Greenbone Community Edition](https://github.com/greenbone/gvmd/releases/tag/v26.46.0) | v26.45.0 | **v26.46.0** | 2026-12-07 | — | `21-outils/02-reseau-diagnostic/08-greenbone-openvas` |
| [SSLyze](https://github.com/nabla-c0d3/sslyze/releases/tag/7.0.1) | 7.0.0 | **7.0.1** | 2026-12-06 | — | `16-securite/19-audit-tls` |
| [Certbot](https://github.com/certbot/certbot/releases/tag/v5.11.0) | v5.10.0 | **v5.11.0** | 2026-12-09 | ⚠️ changements | `16-securite/20-acme-certbot` |
| [acme.sh](https://github.com/acmesh-official/acme.sh/releases/tag/3.1.8) | 3.1.7 | **3.1.8** | 2026-12-10 | 🔒 sécurité ⚠️ changements | `16-securite/20-acme-certbot` |
| [Infisical (open source core)](https://github.com/Infisical/infisical/releases/tag/v0.167.26) | v0.167.23 | **v0.167.26** | 2026-12-11 | — | `16-securite/25-openbao-infisical` |
| [Bitwarden self-hosted (clients open source)](https://github.com/bitwarden/server/releases/tag/v2026.11.3) | v2026.11.1 | **v2026.11.3** | 2026-12-09 | — | `21-outils/03-cybersecurite/06-keepassxc-bitwarden` |
| [Passbolt Community](https://github.com/passbolt/passbolt_api/releases/tag/v5.19.0) | v5.18.0 | **v5.19.0** | 2026-12-10 | 🔒 sécurité | `16-securite/26-passbolt-psono` |
| [CrowdSec](https://github.com/crowdsecurity/crowdsec/releases/tag/v1.8.3) | v1.8.2 | **v1.8.3** | 2026-12-07 | 🔒 sécurité | `16-securite/02-crowdsec` |
| [AIDE](https://github.com/aide/aide/releases/tag/v0.19.6) | v0.19.5 | **v0.19.6** | 2026-12-13 | — | `16-securite/03-aide` |
| [Rundeck Community](https://github.com/rundeck/rundeck/releases/tag/v6.4.0) | v6.3.0 | **v6.4.0** | 2026-12-09 | — | `17-automatisation/07-rundeck` |
| [Pulumi](https://github.com/pulumi/pulumi/releases/tag/v3.280.0) | v3.279.0 | **v3.280.0** | 2026-12-09 | ⚠️ changements | `17-automatisation/09-pulumi` |
| [Cloud-init](https://github.com/canonical/cloud-init/releases/tag/26.2.1) | 26.2 | **26.2.1** | 2026-12-10 | 🔒 sécurité | `17-automatisation/11-cloud-init-ignition` |
| [n8n (source available/community)](https://github.com/n8n-io/n8n/releases/tag/n8n%403.5.6) | n8n@3.4.4 | **n8n@3.5.6** | 2026-12-10 | — | `21-outils/05-ia-productivite/06-n8n` |
| [Windmill (community)](https://github.com/windmill-labs/windmill/releases/tag/v1.908.1) | v1.900.0 | **v1.908.1** | 2026-12-12 | — | `17-automatisation/18-workflows-low-code` |
| [Prefect](https://github.com/PrefectHQ/prefect/releases/tag/3.9.8) | 3.9.6 | **3.9.8** | 2026-12-10 | — | `17-automatisation/19-orchestration-donnees` |
| [Dagster](https://github.com/dagster-io/dagster/releases/tag/1.13.33) | 1.13.32 | **1.13.33** | 2026-12-10 | ⚠️ changements | `17-automatisation/19-orchestration-donnees` |
| [Temporal](https://github.com/temporalio/temporal/releases/tag/v1.32.3) | v1.32.2 | **v1.32.3** | 2026-12-07 | 🔒 sécurité | `17-automatisation/20-temporal-conductor` |
| [Matrix Synapse](https://github.com/element-hq/synapse/releases/tag/v1.167.0) | v1.166.0 | **v1.167.0** | 2026-12-08 | — | `10-messagerie/11-matrix` |
| [Zulip](https://github.com/zulip/zulip/releases/tag/13.5) | 13.3 | **13.5** | 2026-12-11 | — | `10-messagerie/14-zulip` |
| [MongooseIM](https://github.com/esl/MongooseIM/releases/tag/6.12.0) | 6.11.0 | **6.12.0** | 2026-12-09 | ⚠️ changements | `10-messagerie/15-xmpp` |
| [FreeScout](https://github.com/freescout-help-desk/freescout/releases/tag/1.8.255) | 1.8.254 | **1.8.255** | 2026-12-12 | — | `21-outils/06-support-parc` |
| [OTOBO](https://github.com/RotherOSS/otobo/releases/tag/rel-11_1_2) | rel-11_1_1 | **rel-11_1_2** |  | — | `21-outils/06-support-parc` |
| [Znuny](https://github.com/znuny/Znuny/releases/tag/rel-7_5_2) | rel-7_5_1 | **rel-7_5_2** |  | — | `21-outils/06-support-parc` |
| [OpenProject](https://github.com/opf/openproject/releases/tag/v18.0.2) | v18.0.1 | **v18.0.2** | 2026-12-09 | 🔒 sécurité ⚠️ changements | `10-messagerie/16-gestion-projet` |
| [Leantime](https://github.com/Leantime/leantime/releases/tag/v3.18.0) | v3.17.0 | **v3.18.0** | 2026-12-13 | ⚠️ changements | `10-messagerie/16-gestion-projet` |
| [Wekan](https://github.com/wekan/wekan/releases/tag/v13.56) | v13.46 | **v13.56** | 2026-12-13 | — | `10-messagerie/16-gestion-projet` |
| [AppFlowy](https://github.com/AppFlowy-IO/AppFlowy/releases/tag/0.15.3) | 0.15.1 | **0.15.3** | 2026-12-11 | ⚠️ changements | `10-messagerie/17-wikis` |
| [BookStack](https://github.com/BookStackApp/BookStack/releases/tag/v26.12) | v26.09.3 | **v26.12** | 2026-12-08 | ⚠️ changements | `21-outils/05-ia-productivite/09-bookstack` |
| [Wiki.js](https://github.com/requarks/wiki/releases/tag/3.9.0) | 3.8.1 | **3.9.0** | 2026-12-08 | 🔒 sécurité | `10-messagerie/17-wikis` |
| [Etherpad](https://github.com/ether/etherpad/releases/tag/v3.3.26) | v3.3.22 | **v3.3.26** | 2026-12-11 | 🔒 sécurité | `10-messagerie/18-edition-collaborative` |
| [Baïkal](https://github.com/sabre-io/Baikal/releases/tag/0.13.1) | 0.13.0 | **0.13.1** | 2026-12-07 | — | `10-messagerie/19-groupware-agendas` |
| [Mailu](https://github.com/Mailu/Mailu/releases/tag/2024.06.79) | 2024.06.78 | **2024.06.79** | 2026-12-10 | 🔒 sécurité | `10-messagerie/20-suites-messagerie` |
| [Modoboa](https://github.com/modoboa/modoboa/releases/tag/2.14.0) | 2.13.1 | **2.14.0** | 2026-12-08 | 🔒 sécurité | `10-messagerie/20-suites-messagerie` |
| [Rspamd](https://github.com/rspamd/rspamd/releases/tag/4.3.3) | 4.3.2 | **4.3.3** | 2026-12-11 | ⚠️ changements | `10-messagerie/04-rspamd` |
| [SnappyMail](https://github.com/the-djmaze/snappymail/releases/tag/v3.3.1) | v3.2.1 | **v3.3.1** | 2026-12-09 | 🔒 sécurité ⚠️ changements | `10-messagerie/21-webmail` |
| [WordPress](https://github.com/WordPress/WordPress/releases/tag/7.2) | 7.1.5 | **7.2** | 2026-12-08 | — | `25-web-cms-portails/01-wordpress` |
| [Drupal](https://github.com/drupal/drupal/releases/tag/12.0.0) | 11.4.14 | **12.0.0** | 2026-11-25 | — | `25-web-cms-portails/02-drupal-joomla` |
| [Ghost](https://github.com/TryGhost/Ghost/releases/tag/v6.83.0) | v6.81.2 | **v6.83.0** | 2026-12-10 | 🔒 sécurité | `25-web-cms-portails/04-ghost-grav-october` |
| [Grav](https://github.com/getgrav/grav/releases/tag/2.2.44) | 2.2.40 | **2.2.44** | 2026-12-11 | ⚠️ changements | `25-web-cms-portails/04-ghost-grav-october` |
| [ClassicPress](https://github.com/ClassicPress/ClassicPress-release/releases/tag/2.8.0) | 2.7.4 | **2.8.0** | 2026-12-09 | 🔒 sécurité ⚠️ changements | `25-web-cms-portails/01-wordpress` |
| [TYPO3](https://github.com/TYPO3/typo3/releases/tag/v14.3.13) | v14.3.12 | **v14.3.13** | 2026-12-08 | — | `25-web-cms-portails/03-typo3-contao` |
| [Contao](https://github.com/contao/contao/releases/tag/6.0.8) | 6.0.7 | **6.0.8** |  | — | `25-web-cms-portails/03-typo3-contao` |
| [Strapi](https://github.com/strapi/strapi/releases/tag/v5.66.0) | v5.65.0 | **v5.66.0** | 2026-12-09 | ⚠️ changements | `25-web-cms-portails/05-cms-headless-python` |
| [Payload CMS](https://github.com/payloadcms/payload/releases/tag/v3.96.0) | v3.94.2 | **v3.96.0** | 2026-12-10 | — | `25-web-cms-portails/05-cms-headless-python` |
| [Sanity Studio (source available)](https://github.com/sanity-io/sanity/releases/tag/v7.0.0) | v6.27.0 | **v7.0.0** | 2026-12-08 | ⚠️ changements | `25-web-cms-portails/05-cms-headless-python` |
| [Wagtail](https://github.com/wagtail/wagtail/releases/tag/v8.1.1) | v8.1 | **v8.1.1** | 2026-12-07 | 🔒 sécurité | `25-web-cms-portails/05-cms-headless-python` |
| [Frappe Framework](https://github.com/frappe/frappe/releases/tag/v16.65.0) | v16.63.1 | **v16.65.0** | 2026-12-09 | — | `25-web-cms-portails/08-erp` |
| [ERPNext](https://github.com/frappe/erpnext/releases/tag/v16.63.0) | v14.92.15 | **v16.63.0** | 2026-12-09 | ⚠️ changements | `25-web-cms-portails/08-erp` |
| [Akaunting (community)](https://github.com/akaunting/akaunting/releases/tag/3.3.3) | 3.3.2 | **3.3.3** | 2026-12-11 | — | `25-web-cms-portails/09-facturation-temps` |
| [WooCommerce](https://github.com/woocommerce/woocommerce/releases/tag/11.3.2) | 11.3.1 | **11.3.2** | 2026-12-10 | — | `25-web-cms-portails/10-ecommerce` |
| [Saleor](https://github.com/saleor/saleor/releases/tag/3.23.54) | 3.23.51 | **3.23.54** | 2026-12-11 | 🔒 sécurité | `25-web-cms-portails/10-ecommerce` |
| [Sylius](https://github.com/Sylius/Sylius/releases/tag/v2.3.4) | v2.3.3 | **v2.3.4** | 2026-12-08 | — | `25-web-cms-portails/10-ecommerce` |
| [Shopware Community](https://github.com/shopware/shopware/releases/tag/v6.7.17.0) | v6.7.16.2 | **v6.7.17.0** | 2026-12-07 | ⚠️ changements | `25-web-cms-portails/10-ecommerce` |
| [Spree Commerce](https://github.com/spree/spree/releases/tag/v6.1.0) | v6.0.7 | **v6.1.0** | 2026-12-12 | — | `25-web-cms-portails/10-ecommerce` |
| [Vendure](https://github.com/vendurehq/vendure/releases/tag/v3.8.3) | v3.8.2 | **v3.8.3** | 2026-12-11 | 🔒 sécurité ⚠️ changements | `25-web-cms-portails/10-ecommerce` |
| [Inventree](https://github.com/inventree/InvenTree/releases/tag/1.7.6) | 1.7.5 | **1.7.6** | 2026-12-10 | — | `25-web-cms-portails/11-caisse-inventaire` |
| [GitLab Community Edition](https://endoflife.date/gitlab) | 19.6.2 | **19.6.3** | 2026-12-08 | — | `14-devops/02-gitlab` |
| [OneDev](https://github.com/theonedev/onedev/releases/tag/v17.2.11) | v17.2.8 | **v17.2.11** | 2026-12-08 | ⚠️ changements | `14-devops/13-forges-revue-vcs` |
| [Distribution Registry](https://github.com/distribution/distribution/releases/tag/v3.1.4) | v3.1.3 | **v3.1.4** | 2026-12-08 | 🔒 sécurité | `14-devops/14-registres-artefacts` |
| [Zot](https://github.com/project-zot/zot/releases/tag/v2.1.24) | v2.1.23 | **v2.1.24** | 2026-12-06 | — | `14-devops/14-registres-artefacts` |
| [Verdaccio](https://github.com/verdaccio/verdaccio/releases/tag/v7.2.0) | v6.11.4 | **v7.2.0** | 2026-12-12 | 🔒 sécurité ⚠️ changements | `14-devops/14-registres-artefacts` |
| [Semgrep CE](https://github.com/semgrep/semgrep/releases/tag/v1.189.0) | v1.188.0 | **v1.189.0** | 2026-12-09 | ⚠️ changements | `14-devops/15-analyse-code` |
| [ESLint](https://github.com/eslint/eslint/releases/tag/v10.17.0) | v10.16.0 | **v10.17.0** | 2026-12-11 | — | `14-devops/15-analyse-code` |
| [Ruff](https://github.com/astral-sh/ruff/releases/tag/0.17.7) | 0.17.6 | **0.17.7** | 2026-12-10 | — | `14-devops/15-analyse-code` |
| [Pylint](https://github.com/pylint-dev/pylint/releases/tag/v4.2.0) | v4.1.5 | **v4.2.0** | 2026-12-09 | ⚠️ changements | `14-devops/15-analyse-code` |
| [Renovate](https://github.com/renovatebot/renovate/releases/tag/45.32.2) | 45.16.1 | **45.32.2** | 2026-12-13 | — | `14-devops/17-dependances-modernisation` |
| [OpenRewrite](https://github.com/openrewrite/rewrite/releases/tag/v8.132.5) | v8.127.0 | **v8.132.5** | 2026-12-12 | — | `14-devops/17-dependances-modernisation` |
| [Allure Report](https://github.com/allure-framework/allure3/releases/tag/v3.34.1) | v3.33.0 | **v3.34.1** | 2026-12-09 | — | `14-devops/18-tests` |
| [PowerShell 7](https://github.com/PowerShell/PowerShell/releases/tag/v7.7.1) | v7.7.0 | **v7.7.1** | 2026-12-08 | — | `05-web/19-powershell` |
| [WinGet CLI](https://github.com/microsoft/winget-cli/releases/tag/v1.30.320) | v1.29.380 | **v1.30.320** | 2026-12-08 | — | `26-gestion-parc/01-outils-windows` |
| [Chocolatey (community edition)](https://github.com/chocolatey/choco/releases/tag/2.8.0) | 2.7.5 | **2.8.0** | 2026-12-07 | 🔒 sécurité ⚠️ changements | `26-gestion-parc/01-outils-windows` |
| [WinSW](https://github.com/winsw/winsw/releases/tag/v2.15.0) | v2.14.2 | **v2.15.0** | 2026-12-12 | — | `26-gestion-parc/01-outils-windows` |
| [FreeRDP](https://github.com/FreeRDP/FreeRDP/releases/tag/3.34.2) | 3.34.1 | **3.34.2** | 2026-12-07 | 🔒 sécurité | `26-gestion-parc/02-bureau-distant` |
| [FOG Project](https://github.com/FOGProject/fogproject/releases/tag/1.7.1) | 1.6.1 | **1.7.1** | 2026-12-11 | 🔒 sécurité ⚠️ changements | `26-gestion-parc/03-supports-deploiement` |
| [AutoHotkey](https://github.com/AutoHotkey/AutoHotkey/releases/tag/v2.0.34) | v2.0.33 | **v2.0.34** | 2026-12-11 | — | `26-gestion-parc/05-automatisation-poste` |
| [Homebrew](https://github.com/Homebrew/brew/releases/tag/7.0.21) | 7.0.19 | **7.0.21** | 2026-12-11 | ⚠️ changements | `21-outils/08-gestionnaires-paquets` |
| [Starship](https://github.com/starship/starship/releases/tag/v1.28.0) | v1.27.0 | **v1.28.0** | 2026-12-06 | 🔒 sécurité | `21-outils/10-shells-terminal` |
| [chezmoi](https://github.com/twpayne/chezmoi/releases/tag/v2.75.0) | v2.74.2 | **v2.75.0** | 2026-12-09 | — | `21-outils/10-shells-terminal` |
| [Transmission](https://github.com/transmission/transmission/releases/tag/4.1.5) | 4.1.4 | **4.1.5** | 2026-12-08 | 🔒 sécurité | `20-multimedia-services/06-bittorrent/01-transmission` |
| [Mailpit](https://github.com/axllent/mailpit/releases/tag/v1.35.1) | v1.34.1 | **v1.35.1** | 2026-12-13 | 🔒 sécurité | `10-messagerie/07-mailpit` |
| [Ollama](https://github.com/ollama/ollama/releases/tag/v0.40.22) | v0.40.21 | **v0.40.22** | 2026-12-05 | ⚠️ changements | `21-outils/05-ia-productivite/04-ollama-open-webui` |
| [Open WebUI](https://github.com/open-webui/open-webui/releases/tag/v0.14.0) | v0.13.5 | **v0.14.0** | 2026-12-07 | — | `21-outils/05-ia-productivite/04-ollama-open-webui` |
| [Elasticsearch (license changed)](https://github.com/elastic/elasticsearch/releases/tag/v9.6.0) | v9.5.7 | **v9.6.0** | 2026-12-07 | — | `12-recherche-messages/01-elasticsearch` |
| [fping](https://github.com/schweikert/fping/releases/tag/v5.6) | v5.5 | **v5.6** | 2026-12-08 | 🔒 sécurité ⚠️ changements | `21-outils/26-diagnostic-l2-l3` |
| [CUPS](https://github.com/OpenPrinting/cups/releases/tag/v2.4.21) | v2.4.20 | **v2.4.21** | 2026-12-08 | 🔒 sécurité | `18-infrastructure-systeme/03-impression` |
| [curl](https://github.com/curl/curl/releases/tag/curl-8_24_0) | curl-8_23_0 | **curl-8_24_0** | 2026-12-09 | — | `21-outils/02-reseau-diagnostic/06-dig-mtr-curl` |
| [Playwright](https://github.com/microsoft/playwright/releases/tag/v1.66.0) | v1.65.2 | **v1.66.0** | 2026-12-10 | — | `21-outils/04-developpement/09-playwright` |

### Fins de support proches

| Service | Version | Fin de support | Fiche |
| --- | --- | --- | --- |
| FreeBSD | 15.1 | 2027-03-31 | `24-systemes-exploitation/09-bsd` |
| FreeBSD | 14.4 | 2026-12-31 | `24-systemes-exploitation/09-bsd` |
| NixOS | 26.05 | 2026-12-31 | `24-systemes-exploitation/07-nixos` |
| HAProxy | 3.3 | 2027-01-01 | `07-proxy-cache/01-haproxy` |
| HAProxy | 2.6 | 2027-04-01 | `07-proxy-cache/01-haproxy` |
| PHP | 8.2 | 2026-12-31 | `05-web/05-php-fpm` |
| Ruby | 3.3 | 2027-03-31 | `05-web/08-ruby` |
| Eclipse Temurin | 27 | 2027-03-23 | `05-web/09-openjdk` |
| Apache Tomcat | 9.0 | 2027-03-31 | `05-web/10-tomcat` |
| MariaDB Server | 13.1 | 2027-03-31 | `11-bases-de-donnees/01-mariadb-mysql` |
| MariaDB Server | 13.0 | 2026-12-31 | `11-bases-de-donnees/01-mariadb-mysql` |
| CockroachDB | 26.3 | 2027-02-19 | `11-bases-de-donnees/12-sql-distribue` |
| Redis | 8.8 | 2027-01-29 | `11-bases-de-donnees/04-redis` |
| Redis | 6.2 | 2027-04-01 | `11-bases-de-donnees/04-redis` |
| ClickHouse | 26.3 | 2027-03-26 | `11-bases-de-donnees/24-clickhouse` |
| Nextcloud | 33 | 2027-02-28 | `09-fichiers-partage/08-nextcloud` |
| Kubernetes | 1.35 | 2027-02-28 | `13-conteneurs/04-kubernetes` |
| Grafana OSS | 13.1 | 2027-03-20 | `06-supervision/03-grafana` |
| Grafana OSS | 13.0 | 2027-01-09 | `06-supervision/03-grafana` |
| Zabbix | 6.0 | 2027-02-28 | `06-supervision/04-zabbix` |
| GitLab Community Edition | 19.6 | 2027-02-18 | `14-devops/02-gitlab` |
| GitLab Community Edition | 19.5 | 2027-01-21 | `14-devops/02-gitlab` |
| GitLab Community Edition | 19.4 | 2026-12-17 | `14-devops/02-gitlab` |
| RabbitMQ | 4.3 | 2027-01-31 | `12-recherche-messages/03-rabbitmq` |

<details><summary>Sources en erreur (7)</summary>

- GCC : endoflife.date 404 (gcc)
- Tuleap Community : GitHub 404 (Enalean/tuleap, étiquettes)
- MSYS2 : aucune version publiée (msys2/MSYS2-packages)
- Open-AudIT : GitHub 404 (Open-AudIT/Open-AudIT, étiquettes)
- Actiona : GitHub 404 (actiona/actiona, étiquettes)
- OpenRC : aucune version publiée (OpenRC/openrc)
- Oh My Zsh : aucune version publiée (ohmyzsh/ohmyzsh)

</details>

L'agent IA prépare une demande de fusion avec les mises à jour des fiches concernées (si la clé de l'agent est configurée). Rien n'est publié sans validation de JK-ASFC.
