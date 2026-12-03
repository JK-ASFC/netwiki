## Rapport de veille du 2026-12-03

| Sources suivies | Nouvelles versions | Correctifs de sécurité | Changements à vérifier | Fins de vie < 120 j | Erreurs |
| --- | --- | --- | --- | --- | --- |
| 600 | 101 | 30 | 26 | 27 | 7 |

### Nouvelles versions

| Service | Avant | Maintenant | Date | Alertes | Fiche |
| --- | --- | --- | --- | --- | --- |
| [libvirt](https://github.com/libvirt/libvirt/releases/tag/v12.10.0) | v12.9.0 | **v12.10.0** |  | — | `13-conteneurs/14-kvm-qemu-libvirt` |
| [containerd](https://github.com/containerd/containerd/releases/tag/v2.4.3) | v2.4.2 | **v2.4.3** | 2026-12-03 | 🔒 sécurité | `13-conteneurs/03-containerd` |
| [CRI-O](https://github.com/cri-o/cri-o/releases/tag/v1.37.5) | v1.37.4 | **v1.37.5** | 2026-12-02 | 🔒 sécurité ⚠️ changements | `13-conteneurs/22-runtimes-isoles` |
| [389 Directory Server](https://github.com/389ds/389-ds-base/releases/tag/389-ds-base-3.4.1) | 389-ds-base-3.3.1 | **389-ds-base-3.4.1** | 2026-12-01 | — | `01-annuaire-identite/12-389-directory-server` |
| [FreeIPA](https://github.com/freeipa/freeipa/releases/tag/release-4-13-7) | release-4-13-5 | **release-4-13-7** |  | — | `01-annuaire-identite/03-freeipa` |
| [Zitadel](https://github.com/zitadel/zitadel/releases/tag/v4.21.0) | v4.20.6 | **v4.21.0** | 2026-12-01 | — | `01-annuaire-identite/19-plateformes-iam` |
| [Casdoor](https://github.com/casdoor/casdoor/releases/tag/v4.33.0) | v4.32.0 | **v4.33.0** | 2026-12-01 | ⚠️ changements | `01-annuaire-identite/19-plateformes-iam` |
| [AdGuard Home](https://github.com/AdguardTeam/AdGuardHome/releases/tag/v1.0.1) | v1.0.0 | **v1.0.1** | 2026-12-02 | ⚠️ changements | `02-dns/09-dns-filtrants` |
| [phpIPAM](https://github.com/phpipam/phpipam/releases/tag/v1.9.2) | v1.9.1 | **v1.9.2** | 2026-11-29 | 🔒 sécurité ⚠️ changements | `18-infrastructure-systeme/09-phpipam` |
| [Nautobot](https://github.com/nautobot/nautobot/releases/tag/v3.2.11) | v3.2.10 | **v3.2.11** | 2026-12-02 | 🔒 sécurité | `18-infrastructure-systeme/08-netbox-nautobot` |
| [Ralph](https://github.com/allegro/ralph/releases/tag/20261203.1) | 20261123.1 | **20261203.1** | 2026-12-03 | — | `18-infrastructure-systeme/10-ipam-dcim-alternatives` |
| [OpenVPN](https://github.com/OpenVPN/openvpn/releases/tag/v2.7.10) | v2.7.9 | **v2.7.10** | 2026-12-02 | 🔒 sécurité | `08-acces-distant-vpn/02-openvpn` |
| [Tailscale (client open source)](https://github.com/tailscale/tailscale/releases/tag/v1.106.3) | v1.104.7 | **v1.106.3** | 2026-12-02 | — | `08-acces-distant-vpn/05-tailscale-headscale` |
| [NetBird](https://github.com/netbirdio/netbird/releases/tag/v0.84.1) | v0.84.0 | **v0.84.1** | 2026-12-01 | — | `08-acces-distant-vpn/11-netbird-nebula` |
| [Clang/LLVM](https://github.com/llvm/llvm-project/releases/tag/llvmorg-23.1.7) | llvmorg-23.1.6 | **llvmorg-23.1.7** | 2026-12-02 | — | `30-developpement-api/01-gcc-clang` |
| [WildFly](https://github.com/wildfly/wildfly/releases/tag/42.0.1.Final) | 42.0.0.Final | **42.0.1.Final** | 2026-12-02 | 🔒 sécurité | `05-web/11-wildfly` |
| [Jenkins](https://github.com/jenkinsci/jenkins/releases/tag/jenkins-2.593) | jenkins-2.592 | **jenkins-2.593** | 2026-12-01 | — | `14-devops/05-jenkins` |
| [Tekton](https://github.com/tektoncd/pipeline/releases/tag/v1.19.0) | v1.18.0 | **v1.19.0** | 2026-11-30 | — | `14-devops/11-tekton-argo-workflows` |
| [Task](https://github.com/go-task/task/releases/tag/v3.55.0) | v3.54.0 | **v3.55.0** | 2026-12-01 | ⚠️ changements | `30-developpement-api/03-task-just` |
| [CockroachDB](https://github.com/cockroachdb/cockroach/releases/tag/v26.2.13) | v26.2.12 | **v26.2.13** | 2026-10-26 | — | `11-bases-de-donnees/12-sql-distribue` |
| [YugabyteDB](https://github.com/yugabyte/yugabyte-db/releases/tag/v2026.1.3.2) | v2026.1.3.1 | **v2026.1.3.2** | 2026-12-01 | — | `11-bases-de-donnees/12-sql-distribue` |
| [TimescaleDB](https://github.com/timescale/timescaledb/releases/tag/2.32.2) | 2.32.1 | **2.32.2** | 2026-12-01 | — | `11-bases-de-donnees/13-extensions-postgresql` |
| [Consul](https://github.com/hashicorp/consul/releases/tag/v2.1.1) | v2.1.0 | **v2.1.1** | 2026-12-01 | 🔒 sécurité ⚠️ changements | `11-bases-de-donnees/18-etcd-consul` |
| [ClickHouse](https://github.com/ClickHouse/ClickHouse/releases/tag/v26.11.9.22-stable) | v26.10.17.2-stable | **v26.11.9.22-stable** | 2026-12-03 | — | `11-bases-de-donnees/24-clickhouse` |
| [SeaweedFS](https://github.com/seaweedfs/seaweedfs/releases/tag/4.56) | 4.55 | **4.56** | 2026-11-30 | ⚠️ changements | `09-fichiers-partage/32-stockage-objet` |
| [Duplicati](https://github.com/duplicati/duplicati/releases/tag/v2.4.1.2_stable_2026-11-30) | v2.4.1.1_stable_2026-11-25 | **v2.4.1.2_stable_2026-11-30** | 2026-11-30 | ⚠️ changements | `19-sauvegarde/10-duplicati` |
| [K3s](https://github.com/k3s-io/k3s/releases/tag/v1.37.3%2Bk3s1) | v1.37.2+k3s1 | **v1.37.3+k3s1** | 2026-12-02 | — | `13-conteneurs/05-k3s` |
| [OpenShift OKD](https://github.com/okd-project/okd/releases/tag/5.0.0-okd-scos.9) | 5.0.0-okd-scos.8 | **5.0.0-okd-scos.9** | 2026-11-30 | — | `13-conteneurs/27-openshift-okd` |
| [Argo CD](https://github.com/argoproj/argo-cd/releases/tag/v3.6.4) | v3.6.3 | **v3.6.4** | 2026-12-02 | ⚠️ changements | `13-conteneurs/30-gitops-argocd-flux` |
| [Rancher](https://github.com/rancher/rancher/releases/tag/v2.16.0) | v2.15.3 | **v2.16.0** | 2026-11-30 | ⚠️ changements | `13-conteneurs/26-rke2-rancher` |
| [Dapr](https://github.com/dapr/dapr/releases/tag/v1.19.3) | v1.19.2 | **v1.19.3** | 2026-12-02 | 🔒 sécurité | `13-conteneurs/33-dapr` |
| [Knative](https://github.com/knative/serving/releases/tag/knative-v1.24.1) | knative-v1.24.0 | **knative-v1.24.1** | 2026-12-01 | — | `13-conteneurs/34-serverless-keda` |
| [Trivy](https://github.com/aquasecurity/trivy/releases/tag/v0.77.0) | v0.76.2 | **v0.77.0** | 2026-12-01 | 🔒 sécurité | `13-conteneurs/39-securite-kubernetes` |
| [Mimir](https://github.com/grafana/mimir/releases/tag/mimir-3.2.7) | mimir-3.2.6 | **mimir-3.2.7** | 2026-11-30 | — | `06-supervision/13-stockage-metriques-long-terme` |
| [Centreon Open Source](https://github.com/centreon/centreon/releases/tag/centreon-web-25.10.20) | centreon-web-24.10.33 | **centreon-web-25.10.20** | 2026-12-02 | — | `06-supervision/01-centreon` |
| [windows_exporter](https://github.com/prometheus-community/windows_exporter/releases/tag/v0.32.2) | v0.32.1 | **v0.32.2** | 2026-12-01 | — | `06-supervision/02-prometheus` |
| [Vector](https://github.com/vectordotdev/vector/releases/tag/v0.63.0) | v0.62.0 | **v0.63.0** | 2026-11-30 | 🔒 sécurité ⚠️ changements | `15-journalisation/10-fluentd-vector` |
| [Graylog Open](https://github.com/Graylog2/graylog2-server/releases/tag/7.2.3) | 7.2.2 | **7.2.3** |  | — | `15-journalisation/04-graylog` |
| [SigNoz](https://github.com/SigNoz/signoz/releases/tag/v0.153.0) | v0.152.0 | **v0.153.0** | 2026-12-02 | — | `06-supervision/19-observabilite-unifiee` |
| [Uptime Kuma](https://github.com/louislam/uptime-kuma/releases/tag/2.5.13) | 2.5.12 | **2.5.13** | 2026-12-01 | 🔒 sécurité | `06-supervision/21-disponibilite-pages-statut` |
| [Zeek](https://github.com/zeek/zeek/releases/tag/v9.0.2) | v9.0.1 | **v9.0.2** | 2026-12-02 | 🔒 sécurité ⚠️ changements | `16-securite/07-zeek` |
| [OpenVAS](https://github.com/greenbone/openvas-scanner/releases/tag/v23.53.0) | v23.52.13 | **v23.53.0** | 2026-12-01 | — | `21-outils/02-reseau-diagnostic/08-greenbone-openvas` |
| [OWASP ZAP](https://github.com/zaproxy/zaproxy/releases/tag/v2.17.1) | v2.17.0 | **v2.17.1** | 2026-11-29 | — | `21-outils/03-cybersecurite/02-owasp-zap` |
| [OpenSSL](https://github.com/openssl/openssl/releases/tag/openssl-4.1.1) | openssl-4.1.0 | **openssl-4.1.1** | 2026-12-01 | 🔒 sécurité | `16-securite/22-openssl-libressl` |
| [age](https://github.com/FiloSottile/age/releases/tag/v1.4.0) | v1.3.2 | **v1.4.0** | 2026-12-01 | ⚠️ changements | `16-securite/23-gnupg-age` |
| [Infisical (open source core)](https://github.com/Infisical/infisical/releases/tag/v0.167.21) | v0.167.17 | **v0.167.21** | 2026-12-03 | ⚠️ changements | `16-securite/25-openbao-infisical` |
| [XCP-ng Xen Orchestra (community)](https://github.com/vatesfr/xen-orchestra/releases/tag/xo-lite-v0.28.0) | xo-lite-v0.27.0 | **xo-lite-v0.28.0** | 2026-12-01 | ⚠️ changements | `13-conteneurs/15-xcp-ng-xen` |
| [Ansible](https://github.com/ansible/ansible/releases/tag/v2.22.1) | v2.22.0 | **v2.22.1** | 2026-11-30 | — | `17-automatisation/01-ansible` |
| [Salt Project](https://github.com/saltstack/salt/releases/tag/v3008.6) | v3007.17 | **v3008.6** | 2026-12-01 | — | `17-automatisation/03-salt` |
| [Terraform](https://github.com/hashicorp/terraform/releases/tag/v1.17.3) | v1.17.2 | **v1.17.3** | 2026-12-02 | — | `17-automatisation/04-terraform` |
| [OpenTofu](https://github.com/opentofu/opentofu/releases/tag/v1.13.11) | v1.13.10 | **v1.13.11** | 2026-11-30 | 🔒 sécurité ⚠️ changements | `17-automatisation/04-terraform` |
| [Pulumi](https://github.com/pulumi/pulumi/releases/tag/v3.279.0) | v3.278.0 | **v3.279.0** | 2026-12-02 | — | `17-automatisation/09-pulumi` |
| [Terragrunt](https://github.com/gruntwork-io/terragrunt/releases/tag/v1.2.4) | v1.2.3 | **v1.2.4** | 2026-12-03 | — | `17-automatisation/10-terragrunt-terramate` |
| [Huginn](https://github.com/huginn/huginn/releases/tag/v2026.11.30) | v2026.11.27 | **v2026.11.30** | 2026-11-29 | 🔒 sécurité | `17-automatisation/18-workflows-low-code` |
| [n8n (source available/community)](https://github.com/n8n-io/n8n/releases/tag/n8n%403.4.3) | n8n@2.49.8 | **n8n@3.4.3** | 2026-12-03 | — | `21-outils/05-ia-productivite/06-n8n` |
| [Activepieces (community)](https://github.com/activepieces/activepieces/releases/tag/0.94.0-hotfix.1) | 0.94.0 | **0.94.0-hotfix.1** | 2026-12-01 | ⚠️ changements | `17-automatisation/18-workflows-low-code` |
| [Windmill (community)](https://github.com/windmill-labs/windmill/releases/tag/v1.896.0) | v1.889.1 | **v1.896.0** | 2026-12-02 | — | `17-automatisation/18-workflows-low-code` |
| [Kestra](https://github.com/kestra-io/kestra/releases/tag/v2.1.0) | v2.0.11 | **v2.1.0** | 2026-12-01 | — | `17-automatisation/19-orchestration-donnees` |
| [Prefect](https://github.com/PrefectHQ/prefect/releases/tag/3.9.6) | 3.9.5 | **3.9.6** | 2026-11-30 | — | `17-automatisation/19-orchestration-donnees` |
| [Molecule](https://github.com/ansible/molecule/releases/tag/v26.12.0) | v26.11.1 | **v26.12.0** | 2026-12-02 | 🔒 sécurité | `17-automatisation/21-tests-infrastructure` |
| [Mattermost Team Edition](https://github.com/mattermost/mattermost/releases/tag/v12.1.1) | v12.1.0 | **v12.1.1** | 2026-12-01 | 🔒 sécurité | `10-messagerie/12-mattermost` |
| [Zammad](https://github.com/zammad/zammad/releases/tag/7.3.1) | 7.3.0 | **7.3.1** |  | — | `21-outils/06-support-parc/06-zammad` |
| [Chatwoot](https://github.com/chatwoot/chatwoot/releases/tag/v4.20.3) | v4.20.2 | **v4.20.3** | 2026-12-02 | 🔒 sécurité | `21-outils/06-support-parc` |
| [osTicket](https://github.com/osTicket/osTicket/releases/tag/v1.18.5) | v1.18.4 | **v1.18.5** | 2026-12-02 | 🔒 sécurité | `21-outils/06-support-parc` |
| [GLPI](https://github.com/glpi-project/glpi/releases/tag/12.0.3) | 12.0.2 | **12.0.3** | 2026-12-02 | 🔒 sécurité | `21-outils/06-support-parc/04-glpi-installation` |
| [OpenProject](https://github.com/opf/openproject/releases/tag/v18.0.1) | v17.8.3 | **v18.0.1** | 2026-12-03 | 🔒 sécurité ⚠️ changements | `10-messagerie/16-gestion-projet` |
| [Redmine](https://github.com/redmine/redmine/releases/tag/7.0.4) | 7.0.3 | **7.0.4** |  | — | `10-messagerie/16-gestion-projet` |
| [Wekan](https://github.com/wekan/wekan/releases/tag/v13.40) | v13.36 | **v13.40** | 2026-12-02 | — | `10-messagerie/16-gestion-projet` |
| [Wiki.js](https://github.com/requarks/wiki/releases/tag/3.8.0) | 3.6.1 | **3.8.0** | 2026-12-03 | — | `10-messagerie/17-wikis` |
| [MediaWiki](https://github.com/wikimedia/mediawiki/releases/tag/1.47.0) | 1.46.3 | **1.47.0** |  | — | `10-messagerie/17-wikis` |
| [CryptPad](https://github.com/cryptpad/cryptpad/releases/tag/2026.10.2) | 2026.10.1 | **2026.10.2** | 2026-11-30 | 🔒 sécurité | `10-messagerie/18-edition-collaborative` |
| [SnappyMail](https://github.com/the-djmaze/snappymail/releases/tag/v3.2.1) | v3.1.4 | **v3.2.1** | 2026-12-02 | 🔒 sécurité | `10-messagerie/21-webmail` |
| [Joomla](https://github.com/joomla/joomla-cms/releases/tag/6.2.2) | 6.2.1 | **6.2.2** | 2026-12-01 | 🔒 sécurité | `25-web-cms-portails/02-drupal-joomla` |
| [Ghost](https://github.com/TryGhost/Ghost/releases/tag/v6.80.0) | v6.79.0 | **v6.80.0** | 2026-12-01 | ⚠️ changements | `25-web-cms-portails/04-ghost-grav-october` |
| [Grav](https://github.com/getgrav/grav/releases/tag/2.2.36) | 2.2.35 | **2.2.36** | 2026-11-30 | ⚠️ changements | `25-web-cms-portails/04-ghost-grav-october` |
| [Contao](https://github.com/contao/contao/releases/tag/6.0.7) | 6.0.6 | **6.0.7** |  | — | `25-web-cms-portails/03-typo3-contao` |
| [Strapi](https://github.com/strapi/strapi/releases/tag/v5.65.0) | v5.64.0 | **v5.65.0** | 2026-12-02 | — | `25-web-cms-portails/05-cms-headless-python` |
| [Sanity Studio (source available)](https://github.com/sanity-io/sanity/releases/tag/v6.27.0) | v6.25.0 | **v6.27.0** | 2026-12-02 | ⚠️ changements | `25-web-cms-portails/05-cms-headless-python` |
| [Frappe Framework](https://github.com/frappe/frappe/releases/tag/v16.62.2) | v16.61.0 | **v16.62.2** | 2026-12-03 | — | `25-web-cms-portails/08-erp` |
| [Saleor](https://github.com/saleor/saleor/releases/tag/3.23.51) | 3.23.50 | **3.23.51** | 2026-12-02 | — | `25-web-cms-portails/10-ecommerce` |
| [Inventree](https://github.com/inventree/InvenTree/releases/tag/1.7.5) | 1.7.4 | **1.7.5** | 2026-12-01 | 🔒 sécurité | `25-web-cms-portails/11-caisse-inventaire` |
| [Snipe-IT](https://github.com/grokability/snipe-it/releases/tag/v8.8.5) | v8.8.4 | **v8.8.5** | 2026-12-02 | 🔒 sécurité | `25-web-cms-portails/11-caisse-inventaire` |
| [SonarQube Community Build](https://github.com/SonarSource/sonarqube/releases/tag/26.12.0.136340) | 26.11.0.134175 | **26.12.0.136340** | 2026-12-03 | — | `14-devops/07-sonarqube` |
| [Semgrep CE](https://github.com/semgrep/semgrep/releases/tag/v1.188.0) | v1.187.0 | **v1.188.0** | 2026-12-02 | ⚠️ changements | `14-devops/15-analyse-code` |
| [Checkstyle](https://github.com/checkstyle/checkstyle/releases/tag/checkstyle-14.5.0) | checkstyle-14.4.0 | **checkstyle-14.5.0** | 2026-11-29 | — | `14-devops/15-analyse-code` |
| [Prettier](https://github.com/prettier/prettier/releases/tag/3.10.2) | 3.10.1 | **3.10.2** | 2026-12-03 | — | `14-devops/15-analyse-code` |
| [Pylint](https://github.com/pylint-dev/pylint/releases/tag/v4.1.5) | v4.1.4 | **v4.1.5** | 2026-11-29 | 🔒 sécurité ⚠️ changements | `14-devops/15-analyse-code` |
| [Renovate](https://github.com/renovatebot/renovate/releases/tag/45.13.1) | 45.4.0 | **45.13.1** | 2026-12-03 | — | `14-devops/17-dependances-modernisation` |
| [Mend Renovate CLI](https://github.com/mend/renovate-ce-ee/releases/tag/15.13.0) | 15.12.0 | **15.13.0** | 2026-11-30 | — | `14-devops/17-dependances-modernisation` |
| [OpenRewrite](https://github.com/openrewrite/rewrite/releases/tag/v8.124.2) | v8.120.0 | **v8.124.2** | 2026-12-03 | — | `14-devops/17-dependances-modernisation` |
| [ReportPortal](https://github.com/reportportal/reportportal/releases/tag/26.1) | 26.0.8 | **26.1** | 2026-11-20 | ⚠️ changements | `14-devops/18-tests` |
| [Locust](https://github.com/locustio/locust/releases/tag/2.48.0) | 2.47.0 | **2.48.0** | 2026-12-02 | 🔒 sécurité | `14-devops/18-tests` |
| [WinSW](https://github.com/winsw/winsw/releases/tag/v2.14.2) | v.2.14.1 | **v2.14.2** | 2026-11-29 | — | `26-gestion-parc/01-outils-windows` |
| [FreeRDP](https://github.com/FreeRDP/FreeRDP/releases/tag/3.34.1) | 3.33.1 | **3.34.1** | 2026-12-01 | — | `26-gestion-parc/02-bureau-distant` |
| [Git for Windows](https://github.com/git-for-windows/git/releases/tag/v2.56.1.windows.2) | v2.56.1.windows.1 | **v2.56.1.windows.2** | 2026-11-30 | — | `26-gestion-parc/01-outils-windows` |
| [PowerToys](https://github.com/microsoft/PowerToys/releases/tag/v0.102.3290) | v0.102.3101 | **v0.102.3290** | 2026-12-01 | — | `26-gestion-parc/01-outils-windows` |
| [Homebrew](https://github.com/Homebrew/brew/releases/tag/7.0.19) | 7.0.17 | **7.0.19** | 2026-12-02 | — | `21-outils/08-gestionnaires-paquets` |
| [PM2](https://github.com/Unitech/pm2/releases/tag/v7.1.3) | v7.1.2 | **v7.1.3** | 2026-12-02 | ⚠️ changements | `21-outils/09-init-processus` |
| [Navidrome](https://github.com/navidrome/navidrome/releases/tag/v0.65.0) | v0.64.2 | **v0.65.0** | 2026-11-29 | 🔒 sécurité ⚠️ changements | `20-multimedia-services/03-navidrome` |
| [Mailpit](https://github.com/axllent/mailpit/releases/tag/v1.34.1) | v1.34.0 | **v1.34.1** | 2026-11-30 | 🔒 sécurité | `10-messagerie/07-mailpit` |
| [Playwright](https://github.com/microsoft/playwright/releases/tag/v1.65.2) | v1.65.1 | **v1.65.2** | 2026-12-01 | — | `21-outils/04-developpement/09-playwright` |

### Fins de support proches

| Service | Version | Fin de support | Fiche |
| --- | --- | --- | --- |
| Docker Engine | 25.0 | 2026-12-04 | `13-conteneurs/01-docker` |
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
| Drupal | 11.3 | 2026-12-09 | `25-web-cms-portails/02-drupal-joomla` |
| Drupal | 10.6 | 2026-12-09 | `25-web-cms-portails/02-drupal-joomla` |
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
