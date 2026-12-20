## Rapport de veille du 2026-12-20

| Sources suivies | Nouvelles versions | Correctifs de sécurité | Changements à vérifier | Fins de vie < 120 j | Erreurs |
| --- | --- | --- | --- | --- | --- |
| 600 | 174 | 59 | 64 | 25 | 7 |

### Nouvelles versions

| Service | Avant | Maintenant | Date | Alertes | Fiche |
| --- | --- | --- | --- | --- | --- |
| [QEMU](https://github.com/qemu/qemu/releases/tag/v11.2.0) | v11.1.4 | **v11.2.0** |  | — | `13-conteneurs/14-kvm-qemu-libvirt` |
| [Incus](https://github.com/lxc/incus/releases/tag/v7.8.0) | v7.7.0 | **v7.8.0** | 2026-12-18 | 🔒 sécurité | `13-conteneurs/17-incus-lxd-lxc` |
| [Kata Containers](https://github.com/kata-containers/kata-containers/releases/tag/4.5.0) | 4.4.0 | **4.5.0** | 2026-12-18 | 🔒 sécurité | `13-conteneurs/22-runtimes-isoles` |
| [Firecracker](https://github.com/firecracker-microvm/firecracker/releases/tag/v1.19.0) | v1.18.0 | **v1.19.0** | 2026-12-17 | ⚠️ changements | `13-conteneurs/22-runtimes-isoles` |
| [Bareos](https://github.com/bareos/bareos/releases/tag/Release/26.0.0) | Release/25.1.3 | **Release/26.0.0** | 2026-12-16 | ⚠️ changements | `19-sauvegarde/08-bareos` |
| [FreeBSD](https://endoflife.date/freebsd) | 14.5 | **15.2** | 2026-12-15 | — | `24-systemes-exploitation/09-bsd` |
| [Alpine Linux](https://endoflife.date/alpine) | 3.25.0 | **3.25.1** | 2026-12-15 | — | `24-systemes-exploitation/06-alpine-linux` |
| [TrueNAS SCALE](https://github.com/truenas/middleware/releases/tag/TS-27.0.1) | TS-27.0.0 | **TS-27.0.1** |  | — | `09-fichiers-partage/21-truenas-scale` |
| [Umbrel](https://github.com/getumbrel/umbrel/releases/tag/2.1.1) | 2.0.1 | **2.1.1** | 2026-12-18 | 🔒 sécurité | `31-auto-hebergement/01-plateformes-auto-hebergement` |
| [YunoHost](https://github.com/YunoHost/yunohost/releases/tag/debian/12.1.46) | debian/12.1.44 | **debian/12.1.46** | 2026-12-17 | — | `31-auto-hebergement/01-plateformes-auto-hebergement` |
| [Runtipi](https://github.com/runtipi/runtipi/releases/tag/v4.13.0) | v4.12.0 | **v4.13.0** | 2026-12-19 | 🔒 sécurité ⚠️ changements | `31-auto-hebergement/01-plateformes-auto-hebergement` |
| [389 Directory Server](https://github.com/389ds/389-ds-base/releases/tag/389-ds-base-3.4.2) | 389-ds-base-3.4.1 | **389-ds-base-3.4.2** | 2026-12-16 | — | `01-annuaire-identite/12-389-directory-server` |
| [Samba](https://github.com/samba-team/samba/releases/tag/talloc-2.6.0) | talloc-2.5.0 | **talloc-2.6.0** |  | — | `09-fichiers-partage/01-samba` |
| [Keycloak](https://github.com/keycloak/keycloak/releases/tag/26.8.3) | 26.8.2 | **26.8.3** | 2026-12-15 | 🔒 sécurité ⚠️ changements | `01-annuaire-identite/05-keycloak` |
| [Authentik](https://github.com/goauthentik/authentik/releases/tag/version/2026.11.1) | version/2026.11.0 | **version/2026.11.1** | 2026-12-17 | 🔒 sécurité ⚠️ changements | `01-annuaire-identite/13-authentik` |
| [Kanidm](https://github.com/kanidm/kanidm/releases/tag/v1.12.4) | v1.12.3 | **v1.12.4** | 2026-12-15 | 🔒 sécurité | `01-annuaire-identite/14-kanidm` |
| [Zitadel](https://github.com/zitadel/zitadel/releases/tag/v4.22.1) | v4.22.0 | **v4.22.1** | 2026-12-16 | — | `01-annuaire-identite/19-plateformes-iam` |
| [Casdoor](https://github.com/casdoor/casdoor/releases/tag/v4.38.0) | v4.37.0 | **v4.38.0** | 2026-12-19 | — | `01-annuaire-identite/19-plateformes-iam` |
| [gopass](https://github.com/gopasspw/gopass/releases/tag/v1.18.0) | v1.17.8 | **v1.18.0** | 2026-12-18 | 🔒 sécurité ⚠️ changements | `01-annuaire-identite/21-gopass` |
| [Ralph](https://github.com/allegro/ralph/releases/tag/20261216.1) | 20261203.1 | **20261216.1** | 2026-12-16 | — | `18-infrastructure-systeme/10-ipam-dcim-alternatives` |
| [RackTables](https://github.com/RackTables/racktables/releases/tag/RackTables-0.22.1) | RackTables-0.22.0 | **RackTables-0.22.1** |  | — | `18-infrastructure-systeme/10-ipam-dcim-alternatives` |
| [Tailscale (client open source)](https://github.com/tailscale/tailscale/releases/tag/v1.106.7) | v1.106.5 | **v1.106.7** | 2026-12-16 | — | `08-acces-distant-vpn/05-tailscale-headscale` |
| [NetBird](https://github.com/netbirdio/netbird/releases/tag/v0.85.2) | v0.85.1 | **v0.85.2** | 2026-12-17 | — | `08-acces-distant-vpn/11-netbird-nebula` |
| [Mullvad VPN app](https://github.com/mullvad/mullvadvpn-app/releases/tag/android/2026.14) | android/2026.13 | **android/2026.14** | 2026-12-16 | — | `08-acces-distant-vpn/13-softether-pritunl-mullvad` |
| [HAProxy](https://endoflife.date/haproxy) | 3.5.0 | **3.5.1** | 2026-12-17 | — | `07-proxy-cache/01-haproxy` |
| [Traefik Proxy](https://github.com/traefik/traefik/releases/tag/v3.8.3) | v3.8.2 | **v3.8.3** | 2026-12-17 | 🔒 sécurité | `07-proxy-cache/04-traefik` |
| [mitmproxy](https://github.com/mitmproxy/mitmproxy/releases/tag/v12.3.2) | v12.3.1 | **v12.3.2** | 2026-12-15 | — | `07-proxy-cache/09-mitmproxy` |
| [Apache Traffic Server](https://github.com/apache/trafficserver/releases/tag/10.2.2) | 10.2.1 | **10.2.2** |  | — | `07-proxy-cache/10-apache-traffic-server` |
| [PgBouncer](https://github.com/pgbouncer/pgbouncer/releases/tag/pgbouncer_1_26_2) | pgbouncer_1_26_1 | **pgbouncer_1_26_2** | 2026-12-15 | 🔒 sécurité ⚠️ changements | `07-proxy-cache/14-proxys-bases-de-donnees` |
| [ProxySQL](https://github.com/sysown/proxysql/releases/tag/v3.1.14) | v3.0.13 | **v3.1.14** | 2026-12-19 | — | `07-proxy-cache/14-proxys-bases-de-donnees` |
| [PHP](https://github.com/php/php-src/releases/tag/php-8.6.1) | php-8.6.0 | **php-8.6.1** | 2026-12-17 | 🔒 sécurité | `05-web/05-php-fpm` |
| [Node.js](https://github.com/nodejs/node/releases/tag/v27.0.0-alpha.0.4.0) | v27.0.0-alpha.0.3.0 | **v27.0.0-alpha.0.4.0** | 2026-12-17 | — | `05-web/06-nodejs` |
| [Bun](https://github.com/oven-sh/bun/releases/tag/bun-v1.5.0) | bun-v1.4.5 | **bun-v1.5.0** | 2026-12-18 | — | `05-web/15-bun` |
| [Clang/LLVM](https://github.com/llvm/llvm-project/releases/tag/llvmorg-23.1.8) | llvmorg-23.1.7 | **llvmorg-23.1.8** | 2026-12-15 | — | `30-developpement-api/01-gcc-clang` |
| [CMake](https://github.com/Kitware/CMake/releases/tag/v4.5.2) | v4.5.1 | **v4.5.2** | 2026-12-18 | — | `30-developpement-api/02-cmake-ninja-meson` |
| [Jenkins](https://github.com/jenkinsci/jenkins/releases/tag/jenkins-2.595) | jenkins-2.594 | **jenkins-2.595** | 2026-12-15 | ⚠️ changements | `14-devops/05-jenkins` |
| [Argo Workflows](https://github.com/argoproj/argo-workflows/releases/tag/v4.1.8) | v4.1.7 | **v4.1.8** | 2026-12-18 | ⚠️ changements | `14-devops/11-tekton-argo-workflows` |
| [Just](https://github.com/casey/just/releases/tag/1.60.0) | 1.59.0 | **1.60.0** | 2026-12-20 | — | `30-developpement-api/03-task-just` |
| [CockroachDB](https://github.com/cockroachdb/cockroach/releases/tag/v26.2.15) | v26.2.14 | **v26.2.15** | 2026-10-26 | — | `11-bases-de-donnees/12-sql-distribue` |
| [YugabyteDB](https://github.com/yugabyte/yugabyte-db/releases/tag/v2026.1.3.3) | v2026.1.3.2 | **v2026.1.3.3** | 2026-12-16 | — | `11-bases-de-donnees/12-sql-distribue` |
| [Citus](https://github.com/citusdata/citus/releases/tag/v15.0.0) | v14.4.1 | **v15.0.0** | 2026-12-16 | — | `11-bases-de-donnees/13-extensions-postgresql` |
| [QuestDB](https://github.com/questdb/questdb/releases/tag/10.4.0) | 10.3.0 | **10.4.0** | 2026-12-18 | ⚠️ changements | `11-bases-de-donnees/14-questdb` |
| [Dragonfly](https://github.com/dragonflydb/dragonfly/releases/tag/v2.2.1) | v2.2.0 | **v2.2.1** | 2026-12-16 | ⚠️ changements | `11-bases-de-donnees/17-keydb-dragonfly` |
| [etcd](https://github.com/etcd-io/etcd/releases/tag/v3.7.5) | v3.7.4 | **v3.7.5** | 2026-12-16 | ⚠️ changements | `11-bases-de-donnees/18-etcd-consul` |
| [ArangoDB Community](https://github.com/arangodb/arangodb/releases/tag/v4.0.0) | v3.12.14 | **v4.0.0** |  | — | `11-bases-de-donnees/21-multi-modeles` |
| [Apache Doris](https://github.com/apache/doris/releases/tag/4.2.0) | 4.1.5-release | **4.2.0** | 2026-12-14 | — | `11-bases-de-donnees/25-olap-temps-reel` |
| [ClickHouse](https://github.com/ClickHouse/ClickHouse/releases/tag/v26.12.1.2964-stable) | v26.9.55.4-stable | **v26.12.1.2964-stable** | 2026-12-19 | — | `11-bases-de-donnees/24-clickhouse` |
| [Apache Pinot](https://github.com/apache/pinot/releases/tag/release-1.6.1) | release-1.6.0 | **release-1.6.1** | 2026-12-11 | 🔒 sécurité | `11-bases-de-donnees/25-olap-temps-reel` |
| [H2 Database](https://github.com/h2database/h2database/releases/tag/version-2.6.260) | version-2.5.252 | **version-2.6.260** | 2026-12-18 | — | `11-bases-de-donnees/30-bases-java-embarquees` |
| [NFS-Ganesha](https://github.com/nfs-ganesha/nfs-ganesha/releases/tag/V16.0) | V15.14 | **V16.0** | 2026-12-19 | — | `09-fichiers-partage/02-nfs` |
| [SeaweedFS](https://github.com/seaweedfs/seaweedfs/releases/tag/4.58) | 4.57 | **4.58** | 2026-12-14 | — | `09-fichiers-partage/32-stockage-objet` |
| [Rook](https://github.com/rook/rook/releases/tag/v1.21.5) | v1.21.4 | **v1.21.5** | 2026-12-18 | 🔒 sécurité | `09-fichiers-partage/33-stockage-kubernetes` |
| [Longhorn](https://github.com/longhorn/longhorn/releases/tag/v1.13.1) | v1.13.0 | **v1.13.1** | 2026-12-15 | 🔒 sécurité ⚠️ changements | `09-fichiers-partage/33-stockage-kubernetes` |
| [Kubernetes](https://github.com/kubernetes/kubernetes/releases/tag/v1.38.0) | v1.37.4 | **v1.38.0** | 2026-12-16 | — | `13-conteneurs/04-kubernetes` |
| [K3s](https://github.com/k3s-io/k3s/releases/tag/v1.37.4%2Bk3s1) | v1.37.3+k3s1 | **v1.37.4+k3s1** | 2026-12-16 | — | `13-conteneurs/05-k3s` |
| [MicroK8s](https://github.com/canonical/microk8s/releases/tag/v1.37) | v1.36 | **v1.37** | 2026-12-15 | ⚠️ changements | `13-conteneurs/24-microk8s-k0s` |
| [RKE2](https://github.com/rancher/rke2/releases/tag/v1.37.4%2Brke2r1) | v1.37.3+rke2r1 | **v1.37.4+rke2r1** | 2026-12-17 | 🔒 sécurité | `13-conteneurs/26-rke2-rancher` |
| [Argo CD](https://github.com/argoproj/argo-cd/releases/tag/v3.6.7) | v3.6.6 | **v3.6.7** | 2026-12-15 | ⚠️ changements | `13-conteneurs/30-gitops-argocd-flux` |
| [Portainer CE](https://github.com/portainer/portainer/releases/tag/2.45.6) | 2.45.5 | **2.45.6** | 2026-12-17 | 🔒 sécurité ⚠️ changements | `13-conteneurs/08-portainer` |
| [KEDA](https://github.com/kedacore/keda/releases/tag/v2.21.2) | v2.21.1 | **v2.21.2** | 2026-12-16 | 🔒 sécurité ⚠️ changements | `13-conteneurs/34-serverless-keda` |
| [Cluster API](https://github.com/kubernetes-sigs/cluster-api/releases/tag/v1.15.1) | v1.15.0 | **v1.15.1** | 2026-12-17 | ⚠️ changements | `13-conteneurs/35-crossplane-cluster-api` |
| [Cilium](https://github.com/cilium/cilium/releases/tag/v1.20.6) | v1.20.5 | **v1.20.6** | 2026-12-17 | ⚠️ changements | `13-conteneurs/36-reseau-cni` |
| [Flannel](https://github.com/flannel-io/flannel/releases/tag/v0.29.0) | v0.28.11 | **v0.29.0** | 2026-12-18 | ⚠️ changements | `13-conteneurs/36-reseau-cni` |
| [cert-manager](https://github.com/cert-manager/cert-manager/releases/tag/v1.22.0) | v1.21.3 | **v1.22.0** | 2026-12-17 | ⚠️ changements | `13-conteneurs/37-ingress-certificats-dns` |
| [LibreNMS](https://github.com/librenms/librenms/releases/tag/26.12.2) | 26.11.0 | **26.12.2** | 2026-12-18 | — | `06-supervision/14-supervision-reseau-snmp` |
| [Netdata](https://github.com/netdata/netdata/releases/tag/v2.13.1) | v2.13.0 | **v2.13.1** | 2026-12-17 | ⚠️ changements | `06-supervision/07-netdata` |
| [Cockpit](https://github.com/cockpit-project/cockpit/releases/tag/375) | 374 | **375** | 2026-12-16 | — | `06-supervision/15-glances-cockpit` |
| [Telegraf](https://github.com/influxdata/telegraf/releases/tag/v1.41.0) | v1.40.4 | **v1.41.0** | 2026-12-14 | ⚠️ changements | `06-supervision/09-telegraf` |
| [Grafana Alloy](https://github.com/grafana/alloy/releases/tag/v1.23.0) | v1.22.1 | **v1.23.0** | 2026-12-14 | ⚠️ changements | `06-supervision/17-opentelemetry-alloy` |
| [Fluent Bit](https://github.com/fluent/fluent-bit/releases/tag/v5.2.2) | v5.2.1 | **v5.2.2** | 2026-12-15 | — | `15-journalisation/03-fluent-bit` |
| [Vector](https://github.com/vectordotdev/vector/releases/tag/v0.64.0) | v0.63.0 | **v0.64.0** | 2026-12-14 | ⚠️ changements | `15-journalisation/10-fluentd-vector` |
| [Wazuh](https://github.com/wazuh/wazuh/releases/tag/v5.0.0) | v4.14.11 | **v5.0.0** | 2026-12-15 | 🔒 sécurité ⚠️ changements | `15-journalisation/05-wazuh` |
| [SigNoz](https://github.com/SigNoz/signoz/releases/tag/v0.156.0) | v0.154.0 | **v0.156.0** | 2026-12-17 | ⚠️ changements | `06-supervision/19-observabilite-unifiee` |
| [Sentry self-hosted](https://github.com/getsentry/self-hosted/releases/tag/26.12.1) | 26.11.0 | **26.12.1** | 2026-12-18 | 🔒 sécurité | `06-supervision/20-suivi-erreurs` |
| [Healthchecks](https://github.com/healthchecks/healthchecks/releases/tag/v5.1) | v5.0.3 | **v5.1** | 2026-12-14 | 🔒 sécurité | `06-supervision/21-disponibilite-pages-statut` |
| [Suricata](https://github.com/OISF/suricata/releases/tag/suricata-8.0.9) | suricata-8.0.8 | **suricata-8.0.9** | 2026-12-15 | — | `16-securite/05-suricata` |
| [MISP](https://github.com/MISP/MISP/releases/tag/v3.0.1) | v3.0.0 | **v3.0.1** | 2026-12-18 | 🔒 sécurité ⚠️ changements | `16-securite/14-reponse-incident-cti` |
| [OpenCTI](https://github.com/OpenCTI-Platform/opencti/releases/tag/7.261215.0) | 7.261210.0 | **7.261215.0** | 2026-12-15 | 🔒 sécurité | `16-securite/14-reponse-incident-cti` |
| [Velociraptor](https://github.com/Velocidex/velociraptor/releases/tag/v0.77.5) | v0.77.4 | **v0.77.5** | 2026-12-17 | 🔒 sécurité ⚠️ changements | `16-securite/15-velociraptor-grr` |
| [FleetDM](https://github.com/fleetdm/fleet/releases/tag/fleet-v5.0.1) | fleet-v5.0.0 | **fleet-v5.0.1** | 2026-12-19 | — | `16-securite/16-osquery-fleet` |
| [Greenbone Community Edition](https://github.com/greenbone/gvmd/releases/tag/v26.47.0) | v26.46.0 | **v26.47.0** | 2026-12-17 | — | `21-outils/02-reseau-diagnostic/08-greenbone-openvas` |
| [OpenVAS](https://github.com/greenbone/openvas-scanner/releases/tag/v23.54.0) | v23.53.1 | **v23.54.0** | 2026-12-15 | — | `21-outils/02-reseau-diagnostic/08-greenbone-openvas` |
| [Certbot](https://github.com/certbot/certbot/releases/tag/v5.12.1) | v5.11.0 | **v5.12.1** | 2026-12-17 | — | `16-securite/20-acme-certbot` |
| [step-ca](https://github.com/smallstep/certificates/releases/tag/v0.31.0) | v0.30.2 | **v0.31.0** | 2026-12-16 | — | `16-securite/21-pki-step-ca-ejbca` |
| [Smallstep CLI](https://github.com/smallstep/cli/releases/tag/v0.31.1) | v0.31.0 | **v0.31.1** | 2026-12-16 | — | `16-securite/21-pki-step-ca-ejbca` |
| [OpenBao](https://github.com/openbao/openbao/releases/tag/v2.7.4) | v2.7.3 | **v2.7.4** | 2026-12-17 | 🔒 sécurité ⚠️ changements | `16-securite/25-openbao-infisical` |
| [Infisical (open source core)](https://github.com/Infisical/infisical/releases/tag/v0.167.29) | v0.167.26 | **v0.167.29** | 2026-12-17 | — | `16-securite/25-openbao-infisical` |
| [Bitwarden self-hosted (clients open source)](https://github.com/bitwarden/server/releases/tag/v2026.11.4) | v2026.11.3 | **v2026.11.4** | 2026-12-15 | — | `21-outils/03-cybersecurite/06-keepassxc-bitwarden` |
| [XCP-ng Xen Orchestra (community)](https://github.com/vatesfr/xen-orchestra/releases/tag/xo-lite-v0.29.0) | xo-lite-v0.28.1 | **xo-lite-v0.29.0** | 2026-12-17 | ⚠️ changements | `13-conteneurs/15-xcp-ng-xen` |
| [Semaphore UI](https://github.com/semaphoreui/semaphore/releases/tag/v2.20.26) | v2.20.23 | **v2.20.26** | 2026-12-16 | — | `17-automatisation/06-awx-semaphore` |
| [OpenTofu](https://github.com/opentofu/opentofu/releases/tag/v1.13.12) | v1.13.11 | **v1.13.12** | 2026-12-17 | 🔒 sécurité | `17-automatisation/04-terraform` |
| [Pulumi](https://github.com/pulumi/pulumi/releases/tag/v3.281.0) | v3.280.0 | **v3.281.0** | 2026-12-16 | — | `17-automatisation/09-pulumi` |
| [n8n (source available/community)](https://github.com/n8n-io/n8n/releases/tag/n8n%403.6.8) | n8n@3.5.6 | **n8n@3.6.8** | 2026-12-18 | — | `21-outils/05-ia-productivite/06-n8n` |
| [Node-RED](https://github.com/node-red/node-red/releases/tag/5.0.12) | 5.0.10 | **5.0.12** | 2026-12-18 | — | `17-automatisation/18-workflows-low-code` |
| [Activepieces (community)](https://github.com/activepieces/activepieces/releases/tag/0.95.0) | 0.94.0-hotfix.1 | **0.95.0** | 2026-12-14 | ⚠️ changements | `17-automatisation/18-workflows-low-code` |
| [Windmill (community)](https://github.com/windmill-labs/windmill/releases/tag/v1.917.0) | v1.908.1 | **v1.917.0** | 2026-12-19 | — | `17-automatisation/18-workflows-low-code` |
| [Kestra](https://github.com/kestra-io/kestra/releases/tag/v2.1.1) | v2.1.0 | **v2.1.1** | 2026-12-15 | 🔒 sécurité ⚠️ changements | `17-automatisation/19-orchestration-donnees` |
| [Apache Airflow](https://github.com/apache/airflow/releases/tag/3.4.1) | 3.4.0 | **3.4.1** | 2026-12-14 | 🔒 sécurité ⚠️ changements | `17-automatisation/19-orchestration-donnees` |
| [Dagster](https://github.com/dagster-io/dagster/releases/tag/1.13.35) | 1.13.33 | **1.13.35** | 2026-12-18 | ⚠️ changements | `17-automatisation/19-orchestration-donnees` |
| [Temporal](https://github.com/temporalio/temporal/releases/tag/v1.33.0) | v1.32.3 | **v1.33.0** | 2026-12-17 | 🔒 sécurité ⚠️ changements | `17-automatisation/20-temporal-conductor` |
| [Matrix Synapse](https://github.com/element-hq/synapse/releases/tag/v1.167.1) | v1.167.0 | **v1.167.1** | 2026-12-17 | 🔒 sécurité | `10-messagerie/11-matrix` |
| [Mattermost Team Edition](https://github.com/mattermost/mattermost/releases/tag/v12.2.1) | v12.1.1 | **v12.2.1** | 2026-12-16 | 🔒 sécurité | `10-messagerie/12-mattermost` |
| [Rocket.Chat Community](https://github.com/RocketChat/Rocket.Chat/releases/tag/9.1.1) | 9.1.0 | **9.1.1** | 2026-12-19 | — | `10-messagerie/13-rocketchat` |
| [MongooseIM](https://github.com/esl/MongooseIM/releases/tag/6.13.0) | 6.12.0 | **6.13.0** | 2026-12-18 | — | `10-messagerie/15-xmpp` |
| [Chatwoot](https://github.com/chatwoot/chatwoot/releases/tag/v4.21.0) | v4.20.3 | **v4.21.0** | 2026-12-17 | 🔒 sécurité ⚠️ changements | `21-outils/06-support-parc` |
| [FreeScout](https://github.com/freescout-help-desk/freescout/releases/tag/1.8.256) | 1.8.255 | **1.8.256** | 2026-12-19 | ⚠️ changements | `21-outils/06-support-parc` |
| [OTOBO](https://github.com/RotherOSS/otobo/releases/tag/rel-11_1_3) | rel-11_1_2 | **rel-11_1_3** |  | — | `21-outils/06-support-parc` |
| [Plane (community)](https://github.com/makeplane/plane/releases/tag/v1.5.2) | v1.5.1 | **v1.5.2** | 2026-12-15 | 🔒 sécurité ⚠️ changements | `10-messagerie/16-gestion-projet` |
| [Kanboard](https://github.com/kanboard/kanboard/releases/tag/v1.2.59) | v1.2.58 | **v1.2.59** | 2026-12-14 | 🔒 sécurité ⚠️ changements | `10-messagerie/16-gestion-projet` |
| [Wekan](https://github.com/wekan/wekan/releases/tag/v13.74) | v13.56 | **v13.74** | 2026-12-20 | — | `10-messagerie/16-gestion-projet` |
| [Vikunja](https://github.com/go-vikunja/vikunja/releases/tag/v2.9.1) | v2.8.0 | **v2.9.1** | 2026-12-18 | 🔒 sécurité | `10-messagerie/16-gestion-projet` |
| [BookStack](https://github.com/BookStackApp/BookStack/releases/tag/v26.12.1) | v26.12 | **v26.12.1** | 2026-12-16 | 🔒 sécurité | `21-outils/05-ia-productivite/09-bookstack` |
| [Wiki.js](https://github.com/requarks/wiki/releases/tag/3.10.2) | 3.9.0 | **3.10.2** | 2026-12-19 | 🔒 sécurité | `10-messagerie/17-wikis` |
| [MediaWiki](https://github.com/wikimedia/mediawiki/releases/tag/1.47.1) | 1.47.0 | **1.47.1** |  | — | `10-messagerie/17-wikis` |
| [Etherpad](https://github.com/ether/etherpad/releases/tag/v3.3.30) | v3.3.26 | **v3.3.30** | 2026-12-19 | 🔒 sécurité ⚠️ changements | `10-messagerie/18-edition-collaborative` |
| [Mailu](https://github.com/Mailu/Mailu/releases/tag/2024.06.80) | 2024.06.79 | **2024.06.80** | 2026-12-17 | 🔒 sécurité | `10-messagerie/20-suites-messagerie` |
| [Mailcow](https://github.com/mailcow/mailcow-dockerized/releases/tag/2026-12a) | 2026-11b | **2026-12a** | 2026-12-17 | 🔒 sécurité | `10-messagerie/20-suites-messagerie` |
| [Modoboa](https://github.com/modoboa/modoboa/releases/tag/2.14.1) | 2.14.0 | **2.14.1** | 2026-12-16 | — | `10-messagerie/20-suites-messagerie` |
| [Rspamd](https://github.com/rspamd/rspamd/releases/tag/4.3.4) | 4.3.3 | **4.3.4** | 2026-12-19 | ⚠️ changements | `10-messagerie/04-rspamd` |
| [SnappyMail](https://github.com/the-djmaze/snappymail/releases/tag/v3.3.3) | v3.3.1 | **v3.3.3** | 2026-12-17 | ⚠️ changements | `10-messagerie/21-webmail` |
| [Drupal](https://github.com/drupal/drupal/releases/tag/12.0.1) | 12.0.0 | **12.0.1** | 2026-12-16 | — | `25-web-cms-portails/02-drupal-joomla` |
| [Ghost](https://github.com/TryGhost/Ghost/releases/tag/v6.85.0) | v6.83.0 | **v6.85.0** | 2026-12-18 | — | `25-web-cms-portails/04-ghost-grav-october` |
| [Grav](https://github.com/getgrav/grav/releases/tag/2.2.47) | 2.2.44 | **2.2.47** | 2026-12-17 | — | `25-web-cms-portails/04-ghost-grav-october` |
| [TYPO3](https://github.com/TYPO3/typo3/releases/tag/v14.3.14) | v14.3.13 | **v14.3.14** | 2026-12-15 | — | `25-web-cms-portails/03-typo3-contao` |
| [Contao](https://github.com/contao/contao/releases/tag/6.0.9) | 6.0.8 | **6.0.9** |  | — | `25-web-cms-portails/03-typo3-contao` |
| [Strapi](https://github.com/strapi/strapi/releases/tag/v5.67.0) | v5.66.0 | **v5.67.0** | 2026-12-16 | ⚠️ changements | `25-web-cms-portails/05-cms-headless-python` |
| [Payload CMS](https://github.com/payloadcms/payload/releases/tag/v3.97.0) | v3.96.0 | **v3.97.0** | 2026-12-16 | 🔒 sécurité ⚠️ changements | `25-web-cms-portails/05-cms-headless-python` |
| [Sanity Studio (source available)](https://github.com/sanity-io/sanity/releases/tag/v7.1.0) | v7.0.0 | **v7.1.0** | 2026-12-15 | — | `25-web-cms-portails/05-cms-headless-python` |
| [Plone](https://github.com/plone/Products.CMFPlone/releases/tag/6.2.4) | 6.2.3 | **6.2.4** |  | — | `25-web-cms-portails/05-cms-headless-python` |
| [ILIAS](https://github.com/ILIAS-eLearning/ILIAS/releases/tag/v11.7) | v11.6 | **v11.7** | 2026-12-15 | 🔒 sécurité | `25-web-cms-portails/07-lms` |
| [Kimai](https://github.com/kimai/kimai/releases/tag/2.76.0) | 2.74.0 | **2.76.0** | 2026-12-17 | 🔒 sécurité | `25-web-cms-portails/09-facturation-temps` |
| [PrestaShop](https://github.com/PrestaShop/PrestaShop/releases/tag/9.2.2) | 9.2.1 | **9.2.2** | 2026-12-17 | 🔒 sécurité ⚠️ changements | `25-web-cms-portails/10-ecommerce` |
| [WooCommerce](https://github.com/woocommerce/woocommerce/releases/tag/11.4.1) | 11.3.2 | **11.4.1** | 2026-12-17 | — | `25-web-cms-portails/10-ecommerce` |
| [Saleor](https://github.com/saleor/saleor/releases/tag/3.23.56) | 3.23.54 | **3.23.56** | 2026-12-18 | — | `25-web-cms-portails/10-ecommerce` |
| [Medusa](https://github.com/medusajs/medusa/releases/tag/v2.25.0) | v2.23.2 | **v2.25.0** | 2026-12-18 | ⚠️ changements | `25-web-cms-portails/10-ecommerce` |
| [Sylius](https://github.com/Sylius/Sylius/releases/tag/v2.3.5) | v2.3.4 | **v2.3.5** | 2026-12-17 | 🔒 sécurité | `25-web-cms-portails/10-ecommerce` |
| [Shopware Community](https://github.com/shopware/shopware/releases/tag/v6.7.17.1) | v6.7.17.0 | **v6.7.17.1** | 2026-12-15 | 🔒 sécurité ⚠️ changements | `25-web-cms-portails/10-ecommerce` |
| [Spree Commerce](https://github.com/spree/spree/releases/tag/v6.1.1) | v6.1.0 | **v6.1.1** | 2026-12-16 | ⚠️ changements | `25-web-cms-portails/10-ecommerce` |
| [Vendure](https://github.com/vendurehq/vendure/releases/tag/v3.9.0) | v3.8.3 | **v3.9.0** | 2026-12-18 | — | `25-web-cms-portails/10-ecommerce` |
| [Solidus](https://github.com/solidusio/solidus/releases/tag/v4.8.3) | v4.8.2 | **v4.8.3** | 2026-12-15 | 🔒 sécurité ⚠️ changements | `25-web-cms-portails/10-ecommerce` |
| [Open Source POS (OSPOS)](https://github.com/opensourcepos/opensourcepos/releases/tag/3.4.4) | 3.4.3 | **3.4.4** | 2026-12-16 | 🔒 sécurité ⚠️ changements | `25-web-cms-portails/11-caisse-inventaire` |
| [Inventree](https://github.com/inventree/InvenTree/releases/tag/1.7.7) | 1.7.6 | **1.7.7** | 2026-12-17 | 🔒 sécurité | `25-web-cms-portails/11-caisse-inventaire` |
| [Gitea](https://github.com/go-gitea/gitea/releases/tag/v28.5.0) | v28.4.0 | **v28.5.0** | 2026-12-17 | — | `14-devops/03-gitea` |
| [GitLab Community Edition](https://endoflife.date/gitlab) | 19.6.3 | **19.7.0** | 2026-12-16 | — | `14-devops/02-gitlab` |
| [OneDev](https://github.com/theonedev/onedev/releases/tag/v17.2.12) | v17.2.11 | **v17.2.12** | 2026-12-16 | ⚠️ changements | `14-devops/13-forges-revue-vcs` |
| [Harbor](https://github.com/goharbor/harbor/releases/tag/v2.16.0) | v2.15.5 | **v2.16.0** | 2026-11-10 | 🔒 sécurité | `14-devops/14-registres-artefacts` |
| [Semgrep CE](https://github.com/semgrep/semgrep/releases/tag/v1.190.0) | v1.189.0 | **v1.190.0** | 2026-12-17 | ⚠️ changements | `14-devops/15-analyse-code` |
| [CodeQL CLI (license restrictions)](https://github.com/github/codeql-cli-binaries/releases/tag/v2.27.7) | v2.27.6 | **v2.27.7** | 2026-12-14 | 🔒 sécurité ⚠️ changements | `14-devops/15-analyse-code` |
| [Prettier](https://github.com/prettier/prettier/releases/tag/3.10.3) | 3.10.2 | **3.10.3** | 2026-12-14 | — | `14-devops/15-analyse-code` |
| [Ruff](https://github.com/astral-sh/ruff/releases/tag/0.17.8) | 0.17.7 | **0.17.8** | 2026-12-17 | 🔒 sécurité ⚠️ changements | `14-devops/15-analyse-code` |
| [Mypy](https://github.com/python/mypy/releases/tag/v2.5.0) | v2.4.1 | **v2.5.0** |  | — | `14-devops/15-analyse-code` |
| [Grype](https://github.com/anchore/grype/releases/tag/v0.124.0) | v0.122.1 | **v0.124.0** | 2026-12-17 | 🔒 sécurité ⚠️ changements | `14-devops/16-chaine-approvisionnement` |
| [Syft](https://github.com/anchore/syft/releases/tag/v1.58.0) | v1.57.2 | **v1.58.0** | 2026-12-16 | 🔒 sécurité ⚠️ changements | `14-devops/16-chaine-approvisionnement` |
| [Cosign](https://github.com/sigstore/cosign/releases/tag/v3.1.7) | v3.1.6 | **v3.1.7** | 2026-12-17 | — | `14-devops/16-chaine-approvisionnement` |
| [Renovate](https://github.com/renovatebot/renovate/releases/tag/45.44.5) | 45.32.2 | **45.44.5** | 2026-12-20 | — | `14-devops/17-dependances-modernisation` |
| [Mend Renovate CLI](https://github.com/mend/renovate-ce-ee/releases/tag/16.0.0) | mend-renovate-enterprise-edition-11.0.0-beta1 | **16.0.0** | 2026-12-16 | ⚠️ changements | `14-devops/17-dependances-modernisation` |
| [OpenRewrite](https://github.com/openrewrite/rewrite/releases/tag/v8.138.0) | v8.132.5 | **v8.138.0** | 2026-12-19 | — | `14-devops/17-dependances-modernisation` |
| [Gatling (core)](https://github.com/gatling/gatling/releases/tag/v3.17.0) | v3.16.1 | **v3.17.0** | 2026-12-15 | — | `14-devops/18-tests` |
| [Windows Terminal](https://github.com/microsoft/terminal/releases/tag/v1.25.3521.0) | v1.25.3131.0 | **v1.25.3521.0** | 2026-12-19 | 🔒 sécurité ⚠️ changements | `26-gestion-parc/01-outils-windows` |
| [FreeRDP](https://github.com/FreeRDP/FreeRDP/releases/tag/3.35.0) | 3.34.2 | **3.35.0** | 2026-12-18 | 🔒 sécurité ⚠️ changements | `26-gestion-parc/02-bureau-distant` |
| [FOG Project](https://github.com/FOGProject/fogproject/releases/tag/1.8.1.30) | 1.7.1 | **1.8.1.30** | 2026-12-18 | — | `26-gestion-parc/03-supports-deploiement` |
| [GLPI Agent](https://github.com/glpi-project/glpi-agent/releases/tag/1.22) | 1.21 | **1.22** | 2026-12-15 | — | `21-outils/06-support-parc/04-glpi-installation` |
| [AutoHotkey](https://github.com/AutoHotkey/AutoHotkey/releases/tag/v2.0.35) | v2.0.34 | **v2.0.35** | 2026-12-19 | — | `26-gestion-parc/05-automatisation-poste` |
| [Nix](https://github.com/NixOS/nix/releases/tag/2.36.1) | 2.36.0 | **2.36.1** |  | — | `21-outils/08-gestionnaires-paquets` |
| [systemd](https://github.com/systemd/systemd/releases/tag/v263) | v262.2 | **v263** | 2026-12-17 | ⚠️ changements | `21-outils/09-init-processus` |
| [nushell](https://github.com/nushell/nushell/releases/tag/0.118.0) | 0.117.0 | **0.118.0** | 2026-12-19 | — | `21-outils/10-shells-terminal` |
| [Starship](https://github.com/starship/starship/releases/tag/v1.28.1) | v1.28.0 | **v1.28.1** | 2026-12-19 | 🔒 sécurité | `21-outils/10-shells-terminal` |
| [RabbitMQ](https://github.com/rabbitmq/rabbitmq-server/releases/tag/v4.4.2) | v4.4.1 | **v4.4.2** | 2026-12-14 | ⚠️ changements | `12-recherche-messages/03-rabbitmq` |
| [JupyterLab](https://github.com/jupyterlab/jupyterlab/releases/tag/v4.7.0) | v4.6.7 | **v4.7.0** | 2026-12-14 | 🔒 sécurité ⚠️ changements | `21-outils/05-ia-productivite/05-jupyterlab` |
| [Ollama](https://github.com/ollama/ollama/releases/tag/v0.40.25) | v0.40.22 | **v0.40.25** | 2026-12-19 | — | `21-outils/05-ia-productivite/04-ollama-open-webui` |
| [Open WebUI](https://github.com/open-webui/open-webui/releases/tag/v0.14.3) | v0.14.0 | **v0.14.3** | 2026-12-18 | 🔒 sécurité ⚠️ changements | `21-outils/05-ia-productivite/04-ollama-open-webui` |
| [iperf3](https://github.com/esnet/iperf/releases/tag/3.22.2) | 3.22.1 | **3.22.2** | 2026-12-18 | 🔒 sécurité | `21-outils/02-reseau-diagnostic/05-iperf3` |
| [mtr](https://github.com/traviscross/mtr/releases/tag/v0.97) | v0.96 | **v0.97** |  | — | `21-outils/02-reseau-diagnostic/06-dig-mtr-curl` |
| [Playwright](https://github.com/microsoft/playwright/releases/tag/v1.66.1) | v1.66.0 | **v1.66.1** | 2026-12-18 | — | `21-outils/04-developpement/09-playwright` |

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
| Eclipse Temurin | 27 | 2027-03-09 | `05-web/09-openjdk` |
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
| Moodle | 5.1 | 2027-04-19 | `25-web-cms-portails/07-lms` |
| GitLab Community Edition | 19.7 | 2027-03-18 | `14-devops/02-gitlab` |
| GitLab Community Edition | 19.6 | 2027-02-18 | `14-devops/02-gitlab` |
| GitLab Community Edition | 19.5 | 2027-01-21 | `14-devops/02-gitlab` |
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
