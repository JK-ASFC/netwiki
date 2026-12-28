## Rapport de veille du 2026-12-28

| Sources suivies | Nouvelles versions | Correctifs de sécurité | Changements à vérifier | Fins de vie < 120 j | Erreurs |
| --- | --- | --- | --- | --- | --- |
| 1204 | 118 | 48 | 48 | 57 | 6 |

### Nouvelles versions

| Service | Avant | Maintenant | Date | Alertes | Fiche |
| --- | --- | --- | --- | --- | --- |
| [OpenNebula](https://github.com/OpenNebula/one/releases/tag/release-7.5.80) | release-7.4.1 | **release-7.5.80** |  | — | `13-conteneurs/20-opennebula` |
| [containerd](https://github.com/containerd/containerd/releases/tag/v2.4.4) | v2.4.3 | **v2.4.4** | 2026-12-22 | 🔒 sécurité ⚠️ changements | `13-conteneurs/03-containerd` |
| [NixOS](https://endoflife.date/nixos) | 26.05 | **26.11** | 2026-12-03 | — | `24-systemes-exploitation/07-nixos` |
| [YunoHost](https://github.com/YunoHost/yunohost/releases/tag/debian/13.0.14) | debian/12.1.46 | **debian/13.0.14** | 2026-12-27 | — | `31-auto-hebergement/01-plateformes-auto-hebergement` |
| [DietPi](https://github.com/MichaIng/DietPi/releases/tag/v10.10) | v10.9 | **v10.10** | 2026-12-25 | 🔒 sécurité | `24-systemes-exploitation/10-raspberry-pi-os-dietpi` |
| [Keycloak](https://github.com/keycloak/keycloak/releases/tag/26.8.4) | 26.8.3 | **26.8.4** | 2026-12-21 | 🔒 sécurité | `01-annuaire-identite/05-keycloak` |
| [Zitadel](https://github.com/zitadel/zitadel/releases/tag/v4.23.2) | v4.22.1 | **v4.23.2** | 2026-12-22 | 🔒 sécurité | `01-annuaire-identite/19-plateformes-iam` |
| [SSSD](https://github.com/SSSD/sssd/releases/tag/2.13.3) | 2.13.2 | **2.13.3** | 2026-12-22 | 🔒 sécurité ⚠️ changements | `01-annuaire-identite/20-sssd-realmd` |
| [gopass](https://github.com/gopasspw/gopass/releases/tag/v1.18.3) | v1.18.0 | **v1.18.3** | 2026-12-24 | — | `01-annuaire-identite/21-gopass` |
| [AdGuard Home](https://github.com/AdguardTeam/AdGuardHome/releases/tag/v1.0.3) | v1.0.2 | **v1.0.3** | 2026-12-21 | 🔒 sécurité ⚠️ changements | `02-dns/09-dns-filtrants` |
| [Pi-hole](https://github.com/pi-hole/pi-hole/releases/tag/v6.7) | v6.6 | **v6.7** | 2026-12-20 | 🔒 sécurité ⚠️ changements | `02-dns/09-dns-filtrants` |
| [Blocky](https://github.com/0xERR0R/blocky/releases/tag/v0.39.0) | v0.38.0 | **v0.39.0** | 2026-12-23 | — | `02-dns/09-dns-filtrants` |
| [phpIPAM](https://github.com/phpipam/phpipam/releases/tag/v1.9.5) | v1.9.4 | **v1.9.5** | 2026-12-20 | 🔒 sécurité | `18-infrastructure-systeme/09-phpipam` |
| [NetBox](https://github.com/netbox-community/netbox/releases/tag/v4.7.8) | v4.7.7 | **v4.7.8** | 2026-12-22 | — | `18-infrastructure-systeme/08-netbox-nautobot` |
| [Nautobot](https://github.com/nautobot/nautobot/releases/tag/v3.3.2) | v3.3.0 | **v3.3.2** | 2026-12-22 | ⚠️ changements | `18-infrastructure-systeme/08-netbox-nautobot` |
| [OpenWrt](https://github.com/openwrt/openwrt/releases/tag/v25.12.7) | v25.12.6 | **v25.12.7** | 2026-12-21 | 🔒 sécurité | `22-constructeurs/29-openwrt-openwisp` |
| [Headscale](https://github.com/juanfont/headscale/releases/tag/v0.29.9) | v0.29.8 | **v0.29.9** | 2026-12-22 | 🔒 sécurité | `08-acces-distant-vpn/05-tailscale-headscale` |
| [NetBird](https://github.com/netbirdio/netbird/releases/tag/v0.86.0) | v0.85.2 | **v0.86.0** | 2026-12-24 | 🔒 sécurité ⚠️ changements | `08-acces-distant-vpn/11-netbird-nebula` |
| [HAProxy](https://endoflife.date/haproxy) | 3.5.1 | **3.5.2** | 2026-12-23 | — | `07-proxy-cache/01-haproxy` |
| [Tyk Gateway (community)](https://github.com/TykTechnologies/tyk/releases/tag/v5.17.0) | v5.13.9 | **v5.17.0** | 2026-12-22 | 🔒 sécurité | `07-proxy-cache/12-passerelles-api-alternatives` |
| [KrakenD Community](https://github.com/krakend/krakend-ce/releases/tag/v3.0.8) | v3.0.7 | **v3.0.8** | 2026-12-23 | 🔒 sécurité | `07-proxy-cache/12-passerelles-api-alternatives` |
| [Odyssey](https://github.com/yandex/odyssey/releases/tag/v1.5.6) | v1.5.5 | **v1.5.6** | 2026-12-24 | — | `07-proxy-cache/14-proxys-bases-de-donnees` |
| [Node.js](https://github.com/nodejs/node/releases/tag/v27.0.0-alpha.0.5.0) | v27.0.0-alpha.0.4.0 | **v27.0.0-alpha.0.5.0** | 2026-12-23 | 🔒 sécurité ⚠️ changements | `05-web/06-nodejs` |
| [Deno](https://github.com/denoland/deno/releases/tag/v2.9.10) | v2.9.9 | **v2.9.10** | 2026-12-22 | — | `05-web/14-deno` |
| [Rust](https://github.com/rust-lang/rust/releases/tag/1.101.0) | 1.100.1 | **1.101.0** | 2026-12-24 | — | `05-web/17-rust` |
| [Meson](https://github.com/mesonbuild/meson/releases/tag/1.13.1) | 1.12.1 | **1.13.1** | 2026-12-22 | — | `30-developpement-api/02-cmake-ninja-meson` |
| [Jenkins](https://github.com/jenkinsci/jenkins/releases/tag/jenkins-2.596) | jenkins-2.595 | **jenkins-2.596** | 2026-12-22 | 🔒 sécurité ⚠️ changements | `14-devops/05-jenkins` |
| [Tekton](https://github.com/tektoncd/pipeline/releases/tag/v1.20.0) | v1.19.0 | **v1.20.0** | 2026-12-24 | 🔒 sécurité ⚠️ changements | `14-devops/11-tekton-argo-workflows` |
| [Dagger](https://github.com/dagger/dagger/releases/tag/v1.0.0) | v0.21.12 | **v1.0.0** | 2026-12-21 | — | `14-devops/12-dagger-earthly` |
| [Firebird](https://github.com/FirebirdSQL/firebird/releases/tag/v5.0.5) | v5.0.4 | **v5.0.5** | 2026-12-25 | — | `11-bases-de-donnees/10-firebird` |
| [InfluxDB OSS](https://github.com/influxdata/influxdb/releases/tag/v3.12.4) | v3.12.3 | **v3.12.4** | 2026-12-21 | ⚠️ changements | `06-supervision/10-influxdb` |
| [SnapRAID](https://github.com/amadvance/snapraid/releases/tag/v15.3) | v15.2 | **v15.3** | 2026-12-21 | ⚠️ changements | `09-fichiers-partage/30-mergerfs-snapraid` |
| [SeaweedFS](https://github.com/seaweedfs/seaweedfs/releases/tag/4.59) | 4.58 | **4.59** | 2026-12-21 | ⚠️ changements | `09-fichiers-partage/32-stockage-objet` |
| [ownCloud Infinite Scale](https://github.com/owncloud/ocis/releases/tag/v9.0.0) | v8.2.4 | **v9.0.0** | 2026-12-22 | 🔒 sécurité | `09-fichiers-partage/09-owncloud` |
| [Talos Linux](https://github.com/siderolabs/talos/releases/tag/v1.15.0) | v1.14.8 | **v1.15.0** | 2026-12-23 | 🔒 sécurité ⚠️ changements | `13-conteneurs/25-talos-linux` |
| [Grafana OSS](https://github.com/grafana/grafana/releases/tag/v13.4.1) | v13.4.0 | **v13.4.1** | 2026-12-22 | 🔒 sécurité | `06-supervision/03-grafana` |
| [VictoriaMetrics](https://github.com/VictoriaMetrics/VictoriaMetrics/releases/tag/v1.159.0) | v1.158.0 | **v1.159.0** | 2026-12-21 | 🔒 sécurité | `06-supervision/13-stockage-metriques-long-terme` |
| [Zabbix](https://endoflife.date/zabbix) | 8.0.0 | **8.0.1** | 2026-12-22 | — | `06-supervision/04-zabbix` |
| [Glances](https://github.com/nicolargo/glances/releases/tag/v5.0.1) | v5.0.0 | **v5.0.1** | 2026-12-24 | 🔒 sécurité ⚠️ changements | `06-supervision/15-glances-cockpit` |
| [SigNoz](https://github.com/SigNoz/signoz/releases/tag/v0.157.2) | v0.156.0 | **v0.157.2** | 2026-12-23 | — | `06-supervision/19-observabilite-unifiee` |
| [Sentry self-hosted](https://github.com/getsentry/self-hosted/releases/tag/26.12.2) | 26.12.1 | **26.12.2** | 2026-12-23 | 🔒 sécurité | `06-supervision/20-suivi-erreurs` |
| [Security Onion](https://github.com/Security-Onion-Solutions/securityonion/releases/tag/3.5.0-20261222) | 3.5.0-20261208 | **3.5.0-20261222** | 2026-12-23 | 🔒 sécurité | `16-securite/13-security-onion` |
| [MISP](https://github.com/MISP/MISP/releases/tag/v3.0.2) | v3.0.1 | **v3.0.2** | 2026-12-23 | 🔒 sécurité ⚠️ changements | `16-securite/14-reponse-incident-cti` |
| [OpenCTI](https://github.com/OpenCTI-Platform/opencti/releases/tag/7.261224.0) | 7.261215.0 | **7.261224.0** | 2026-12-24 | — | `16-securite/14-reponse-incident-cti` |
| [Velociraptor](https://github.com/Velocidex/velociraptor/releases/tag/v0.77.6) | v0.77.5 | **v0.77.6** | 2026-12-22 | — | `16-securite/15-velociraptor-grr` |
| [Greenbone Community Edition](https://github.com/greenbone/gvmd/releases/tag/v26.48.0) | v26.47.0 | **v26.48.0** | 2026-12-21 | — | `21-outils/02-reseau-diagnostic/08-greenbone-openvas` |
| [OpenVAS](https://github.com/greenbone/openvas-scanner/releases/tag/v23.54.2) | v23.54.0 | **v23.54.2** | 2026-12-22 | — | `21-outils/02-reseau-diagnostic/08-greenbone-openvas` |
| [Vault (open source core)](https://github.com/hashicorp/vault/releases/tag/v2.2.3) | v2.2.2 | **v2.2.3** | 2026-12-21 | — | `01-annuaire-identite/07-vault` |
| [Infisical (open source core)](https://github.com/Infisical/infisical/releases/tag/v0.167.31) | v0.167.29 | **v0.167.31** | 2026-12-22 | — | `16-securite/25-openbao-infisical` |
| [Vaultwarden](https://github.com/dani-garcia/vaultwarden/releases/tag/1.38.0) | 1.37.5 | **1.38.0** | 2026-12-20 | 🔒 sécurité | `01-annuaire-identite/08-vaultwarden` |
| [Rundeck Community](https://github.com/rundeck/rundeck/releases/tag/v6.4.1) | v6.4.0 | **v6.4.1** | 2026-12-21 | — | `17-automatisation/07-rundeck` |
| [Salt Project](https://github.com/saltstack/salt/releases/tag/v3008.7) | v3008.6 | **v3008.7** | 2026-12-21 | — | `17-automatisation/03-salt` |
| [OpenTofu](https://github.com/opentofu/opentofu/releases/tag/v1.13.13) | v1.13.12 | **v1.13.13** | 2026-12-22 | 🔒 sécurité | `17-automatisation/04-terraform` |
| [Pulumi](https://github.com/pulumi/pulumi/releases/tag/v3.283.0) | v3.281.0 | **v3.283.0** | 2026-12-23 | — | `17-automatisation/09-pulumi` |
| [Foreman](https://github.com/theforeman/foreman/releases/tag/5.1.1) | 5.0.2 | **5.1.1** | 2026-11-25 | — | `17-automatisation/12-foreman-katello` |
| [Nornir](https://github.com/nornir-automation/nornir/releases/tag/v3.7.0) | v3.6.1 | **v3.7.0** | 2026-12-23 | — | `17-automatisation/16-automatisation-reseau-python` |
| [Huginn](https://github.com/huginn/huginn/releases/tag/v2026.12.26) | v2026.11.30 | **v2026.12.26** | 2026-12-26 | 🔒 sécurité | `17-automatisation/18-workflows-low-code` |
| [n8n (source available/community)](https://github.com/n8n-io/n8n/releases/tag/n8n%403.7.6) | n8n@3.6.8 | **n8n@3.7.6** | 2026-12-24 | — | `21-outils/05-ia-productivite/06-n8n` |
| [Windmill (community)](https://github.com/windmill-labs/windmill/releases/tag/v1.921.2) | v1.917.0 | **v1.921.2** | 2026-12-26 | — | `17-automatisation/18-workflows-low-code` |
| [Kestra](https://github.com/kestra-io/kestra/releases/tag/v2.1.2) | v2.1.1 | **v2.1.2** | 2026-12-22 | — | `17-automatisation/19-orchestration-donnees` |
| [Prefect](https://github.com/PrefectHQ/prefect/releases/tag/3.9.9) | 3.9.8 | **3.9.9** | 2026-12-22 | ⚠️ changements | `17-automatisation/19-orchestration-donnees` |
| [Rocket.Chat Community](https://github.com/RocketChat/Rocket.Chat/releases/tag/9.1.2) | 9.1.1 | **9.1.2** | 2026-12-22 | 🔒 sécurité | `10-messagerie/13-rocketchat` |
| [ejabberd](https://github.com/processone/ejabberd/releases/tag/26.12) | 26.09 | **26.12** | 2026-12-22 | 🔒 sécurité ⚠️ changements | `10-messagerie/15-xmpp` |
| [Snikket](https://github.com/snikket-im/snikket-server/releases/tag/stable.20261222) | stable.20260611.1 | **stable.20261222** |  | — | `10-messagerie/15-xmpp` |
| [FreeScout](https://github.com/freescout-help-desk/freescout/releases/tag/1.8.257) | 1.8.256 | **1.8.257** | 2026-12-26 | — | `21-outils/06-support-parc` |
| [OpenProject](https://github.com/opf/openproject/releases/tag/v18.0.3) | v18.0.2 | **v18.0.3** | 2026-12-21 | 🔒 sécurité ⚠️ changements | `10-messagerie/16-gestion-projet` |
| [Plane (community)](https://github.com/makeplane/plane/releases/tag/v1.5.3) | v1.5.2 | **v1.5.3** | 2026-12-21 | 🔒 sécurité ⚠️ changements | `10-messagerie/16-gestion-projet` |
| [Leantime](https://github.com/Leantime/leantime/releases/tag/v3.19.0) | v3.18.0 | **v3.19.0** | 2026-12-24 | ⚠️ changements | `10-messagerie/16-gestion-projet` |
| [Kanboard](https://github.com/kanboard/kanboard/releases/tag/v1.2.60) | v1.2.59 | **v1.2.60** | 2026-12-21 | 🔒 sécurité ⚠️ changements | `10-messagerie/16-gestion-projet` |
| [Wekan](https://github.com/wekan/wekan/releases/tag/v14.05) | v13.74 | **v14.05** | 2026-12-27 | — | `10-messagerie/16-gestion-projet` |
| [AppFlowy](https://github.com/AppFlowy-IO/AppFlowy/releases/tag/0.16.0) | 0.15.3 | **0.16.0** | 2026-12-23 | ⚠️ changements | `10-messagerie/17-wikis` |
| [AFFiNE](https://github.com/toeverything/AFFiNE/releases/tag/v0.27.5) | v0.27.4 | **v0.27.5** | 2026-12-26 | ⚠️ changements | `10-messagerie/17-wikis` |
| [Outline](https://github.com/outline/outline/releases/tag/v1.14.1) | v1.13.0 | **v1.14.1** | 2026-12-22 | — | `10-messagerie/17-wikis` |
| [Wiki.js](https://github.com/requarks/wiki/releases/tag/3.13.0) | 3.10.2 | **3.13.0** | 2026-12-27 | 🔒 sécurité | `10-messagerie/17-wikis` |
| [MediaWiki](https://github.com/wikimedia/mediawiki/releases/tag/1.47.2) | 1.47.1 | **1.47.2** | 2026-12-23 | — | `10-messagerie/17-wikis` |
| [Gollum](https://github.com/gollum/gollum/releases/tag/v6.1.1) | v6.1.0 | **v6.1.1** | 2026-12-27 | 🔒 sécurité ⚠️ changements | `10-messagerie/17-wikis` |
| [Etherpad](https://github.com/ether/etherpad/releases/tag/v3.5.0) | v3.3.30 | **v3.5.0** | 2026-12-27 | 🔒 sécurité ⚠️ changements | `10-messagerie/18-edition-collaborative` |
| [Radicale](https://github.com/Kozea/Radicale/releases/tag/v3.9.4) | v3.9.3 | **v3.9.4** | 2026-12-22 | ⚠️ changements | `10-messagerie/08-radicale` |
| [Mailu](https://github.com/Mailu/Mailu/releases/tag/2024.06.82) | 2024.06.80 | **2024.06.82** | 2026-12-20 | — | `10-messagerie/20-suites-messagerie` |
| [docker-mailserver](https://github.com/docker-mailserver/docker-mailserver/releases/tag/v18.1.2) | v17.0.0 | **v18.1.2** | 2026-12-27 | 🔒 sécurité ⚠️ changements | `10-messagerie/20-suites-messagerie` |
| [Rspamd](https://github.com/rspamd/rspamd/releases/tag/4.3.5) | 4.3.4 | **4.3.5** | 2026-12-27 | 🔒 sécurité ⚠️ changements | `10-messagerie/04-rspamd` |
| [Ghost](https://github.com/TryGhost/Ghost/releases/tag/v6.85.2) | v6.85.0 | **v6.85.2** | 2026-12-27 | — | `25-web-cms-portails/04-ghost-grav-october` |
| [Grav](https://github.com/getgrav/grav/releases/tag/2.2.48) | 2.2.47 | **2.2.48** | 2026-12-21 | 🔒 sécurité ⚠️ changements | `25-web-cms-portails/04-ghost-grav-october` |
| [Contao](https://github.com/contao/contao/releases/tag/6.0.10) | 6.0.9 | **6.0.10** | 2026-12-23 | — | `25-web-cms-portails/03-typo3-contao` |
| [Strapi](https://github.com/strapi/strapi/releases/tag/v5.68.0) | v5.67.0 | **v5.68.0** | 2026-12-23 | 🔒 sécurité | `25-web-cms-portails/05-cms-headless-python` |
| [Directus](https://github.com/directus/directus/releases/tag/v12.8.0) | v12.7.0 | **v12.8.0** | 2026-12-21 | ⚠️ changements | `25-web-cms-portails/05-cms-headless-python` |
| [ILIAS](https://github.com/ILIAS-eLearning/ILIAS/releases/tag/v11.8) | v11.7 | **v11.8** | 2026-12-21 | 🔒 sécurité | `25-web-cms-portails/07-lms` |
| [Frappe Framework](https://github.com/frappe/frappe/releases/tag/v15.132.1) | v15.131.1 | **v15.132.1** | 2026-12-23 | — | `25-web-cms-portails/08-erp` |
| [ERPNext](https://github.com/frappe/erpnext/releases/tag/v15.129.5) | v15.129.3 | **v15.129.5** | 2026-12-24 | ⚠️ changements | `25-web-cms-portails/08-erp` |
| [Kimai](https://github.com/kimai/kimai/releases/tag/2.78.0) | 2.76.0 | **2.78.0** | 2026-12-27 | 🔒 sécurité | `25-web-cms-portails/09-facturation-temps` |
| [Medusa](https://github.com/medusajs/medusa/releases/tag/v2.25.5) | v2.25.0 | **v2.25.5** | 2026-12-25 | ⚠️ changements | `25-web-cms-portails/10-ecommerce` |
| [Sylius](https://github.com/Sylius/Sylius/releases/tag/v2.3.6) | v2.3.5 | **v2.3.6** | 2026-12-21 | — | `25-web-cms-portails/10-ecommerce` |
| [Bagisto](https://github.com/bagisto/bagisto/releases/tag/v2.5.3) | v2.5.2 | **v2.5.3** | 2026-12-21 | ⚠️ changements | `25-web-cms-portails/10-ecommerce` |
| [Inventree](https://github.com/inventree/InvenTree/releases/tag/1.7.8) | 1.7.7 | **1.7.8** | 2026-12-24 | 🔒 sécurité | `25-web-cms-portails/11-caisse-inventaire` |
| [Snipe-IT](https://github.com/grokability/snipe-it/releases/tag/v8.8.7) | v8.8.6 | **v8.8.7** | 2026-12-21 | 🔒 sécurité ⚠️ changements | `25-web-cms-portails/11-caisse-inventaire` |
| [OCS Inventory NG](https://github.com/OCSInventory-NG/OCSInventory-ocsreports/releases/tag/2.12.7) | 2.12.6 | **2.12.7** | 2026-12-21 | — | `21-outils/06-support-parc/07-ocs-inventory` |
| [Git](https://github.com/git/git/releases/tag/v2.98.0) | v2.56.1 | **v2.98.0** | 2026-12-21 | — | `14-devops/01-git` |
| [OneDev](https://github.com/theonedev/onedev/releases/tag/v17.2.13) | v17.2.12 | **v17.2.13** | 2026-12-21 | ⚠️ changements | `14-devops/13-forges-revue-vcs` |
| [Distribution Registry](https://github.com/distribution/distribution/releases/tag/v3.1.5) | v3.1.4 | **v3.1.5** | 2026-12-21 | 🔒 sécurité ⚠️ changements | `14-devops/14-registres-artefacts` |
| [Verdaccio](https://github.com/verdaccio/verdaccio/releases/tag/v6.11.6) | v6.11.5 | **v6.11.6** | 2026-12-27 | 🔒 sécurité ⚠️ changements | `14-devops/14-registres-artefacts` |
| [Checkstyle](https://github.com/checkstyle/checkstyle/releases/tag/checkstyle-14.6.0) | checkstyle-14.5.0 | **checkstyle-14.6.0** | 2026-12-28 | ⚠️ changements | `14-devops/15-analyse-code` |
| [Pylint](https://github.com/pylint-dev/pylint/releases/tag/v4.2.1) | v4.2.0 | **v4.2.1** | 2026-12-20 | ⚠️ changements | `14-devops/15-analyse-code` |
| [Renovate](https://github.com/renovatebot/renovate/releases/tag/45.56.3) | 45.44.5 | **45.56.3** | 2026-12-28 | — | `14-devops/17-dependances-modernisation` |
| [Mend Renovate CLI](https://github.com/mend/renovate-ce-ee/releases/tag/16.1.0) | 16.0.0 | **16.1.0** | 2026-12-20 | 🔒 sécurité | `14-devops/17-dependances-modernisation` |
| [OpenRewrite](https://github.com/openrewrite/rewrite/releases/tag/v8.145.0) | v8.138.0 | **v8.145.0** | 2026-12-27 | — | `14-devops/17-dependances-modernisation` |
| [Windows Terminal](https://github.com/microsoft/terminal/releases/tag/v1.25.3551.0) | v1.25.3521.0 | **v1.25.3551.0** | 2026-12-22 | ⚠️ changements | `26-gestion-parc/01-outils-windows` |
| [MeshCentral](https://github.com/MeshCentral-org/MeshCentral/releases/tag/1.3.3) | 1.3.2 | **1.3.3** | 2026-12-23 | — | `21-outils/06-support-parc/03-meshcentral` |
| [xrdp](https://github.com/neutrinolabs/xrdp/releases/tag/v0.10.8) | v0.10.7 | **v0.10.8** | 2026-12-25 | 🔒 sécurité ⚠️ changements | `26-gestion-parc/02-bureau-distant` |
| [PowerToys](https://github.com/microsoft/PowerToys/releases/tag/v0.103.3551) | v0.102.3290 | **v0.103.3551** | 2026-12-22 | ⚠️ changements | `26-gestion-parc/01-outils-windows` |
| [Homebrew](https://github.com/Homebrew/brew/releases/tag/7.0.22) | 7.0.21 | **7.0.22** | 2026-12-21 | — | `21-outils/08-gestionnaires-paquets` |
| [Zellij](https://github.com/zellij-org/zellij/releases/tag/v0.46.2) | v0.46.1 | **v0.46.2** | 2026-12-23 | ⚠️ changements | `21-outils/10-shells-terminal` |
| [Fish shell](https://github.com/fish-shell/fish-shell/releases/tag/4.10.0) | 4.9.3 | **4.10.0** | 2026-12-21 | ⚠️ changements | `21-outils/10-shells-terminal` |
| [Navidrome](https://github.com/navidrome/navidrome/releases/tag/v0.66.0) | v0.65.0 | **v0.66.0** | 2026-12-22 | 🔒 sécurité ⚠️ changements | `20-multimedia-services/03-navidrome` |
| [qBittorrent](https://github.com/qbittorrent/qBittorrent/releases/tag/release-5.3.2) | release-5.3.1 | **release-5.3.2** | 2026-12-24 | ⚠️ changements | `20-multimedia-services/06-bittorrent/02-qbittorrent` |
| [EMQX (community)](https://github.com/emqx/emqx/releases/tag/6.3.4) | 6.3.3 | **6.3.4** | 2026-12-25 | — | `12-recherche-messages/06-emqx` |
| [Ollama](https://github.com/ollama/ollama/releases/tag/v0.40.26) | v0.40.25 | **v0.40.26** | 2026-12-24 | ⚠️ changements | `21-outils/05-ia-productivite/04-ollama-open-webui` |
| [Joplin Server](https://github.com/laurent22/joplin/releases/tag/v3.7.27) | v3.7.24 | **v3.7.27** | 2026-12-20 | — | `10-messagerie/09-joplin-server` |
| [Bettercap](https://github.com/bettercap/bettercap/releases/tag/v2.43.0) | v2.42.0 | **v2.43.0** | 2026-12-23 | ⚠️ changements | `21-outils/27-wifi-homme-du-milieu` |

### Fins de support proches

| Service | Version | Fin de support | Fiche |
| --- | --- | --- | --- |
| containerd | 2.0 | 2027-03-01 | `13-conteneurs/03-containerd` |
| FreeBSD | 15.1 | 2027-03-31 | `24-systemes-exploitation/09-bsd` |
| FreeBSD | 14.4 | 2026-12-31 | `24-systemes-exploitation/09-bsd` |
| NixOS | 26.05 | 2026-12-31 | `24-systemes-exploitation/07-nixos` |
| Samba | 4.23 | 2027-03-31 | `09-fichiers-partage/01-samba` |
| OpenWrt | 25.12 | 2027-02-28 | `22-constructeurs/29-openwrt-openwisp` |
| HAProxy | 3.3 | 2027-01-01 | `07-proxy-cache/01-haproxy` |
| HAProxy | 2.6 | 2027-04-01 | `07-proxy-cache/01-haproxy` |
| Envoy Proxy | 1.38 | 2027-04-23 | `07-proxy-cache/07-envoy` |
| Envoy Proxy | 1.37 | 2027-01-13 | `07-proxy-cache/07-envoy` |
| PHP | 8.2 | 2026-12-31 | `05-web/05-php-fpm` |
| Ruby | 3.3 | 2027-03-31 | `05-web/08-ruby` |
| Eclipse Temurin | 27 | 2027-03-09 | `05-web/09-openjdk` |
| Apache Tomcat | 9.0 | 2027-03-31 | `05-web/10-tomcat` |
| MariaDB Server | 13.1 | 2027-03-31 | `11-bases-de-donnees/01-mariadb-mysql` |
| MariaDB Server | 13.0 | 2026-12-31 | `11-bases-de-donnees/01-mariadb-mysql` |
| DuckDB | 1.5 | 2027-03-01 | `11-bases-de-donnees/11-duckdb` |
| CockroachDB | 26.3 | 2027-02-19 | `11-bases-de-donnees/12-sql-distribue` |
| Couchbase Community | 7.6 | 2027-03-31 | `11-bases-de-donnees/16-bases-documentaires` |
| Redis | 8.8 | 2027-01-29 | `11-bases-de-donnees/04-redis` |
| Redis | 6.2 | 2027-04-01 | `11-bases-de-donnees/04-redis` |
| ClickHouse | 26.3 | 2027-03-26 | `11-bases-de-donnees/24-clickhouse` |
| Nextcloud | 33 | 2027-02-28 | `09-fichiers-partage/08-nextcloud` |
| Kubernetes | 1.35 | 2027-02-28 | `13-conteneurs/04-kubernetes` |
| Rancher | 2.12 | 2027-02-28 | `13-conteneurs/26-rke2-rancher` |
| Knative | 1.23 | 2027-02-02 | `13-conteneurs/34-serverless-keda` |
| Prometheus | 3.17 | 2027-01-22 | `06-supervision/02-prometheus` |
| Grafana OSS | 13.1 | 2027-03-20 | `06-supervision/03-grafana` |
| Grafana OSS | 13.0 | 2027-01-09 | `06-supervision/03-grafana` |
| Zabbix | 6.0 | 2027-02-28 | `06-supervision/04-zabbix` |
| Fluent Bit | 5.1 | 2027-02-09 | `15-journalisation/03-fluent-bit` |
| OpenTofu | 1.12 | 2027-02-01 | `17-automatisation/04-terraform` |
| Mattermost Team Edition | 12.2 | 2027-03-15 | `10-messagerie/12-mattermost` |
| Mattermost Team Edition | 12.1 | 2027-02-15 | `10-messagerie/12-mattermost` |
| Mattermost Team Edition | 12.0 | 2027-01-15 | `10-messagerie/12-mattermost` |
| Rocket.Chat Community | 8.8 | 2027-03-31 | `10-messagerie/13-rocketchat` |
| Rocket.Chat Community | 8.7 | 2027-02-28 | `10-messagerie/13-rocketchat` |
| Rocket.Chat Community | 8.6 | 2027-01-31 | `10-messagerie/13-rocketchat` |
| BigBlueButton | 3.0 | 2027-03-15 | `23-telephonie-ip/16-visioconference` |
| MediaWiki | 1.45 | 2026-12-31 | `10-messagerie/17-wikis` |
| Drupal | 11.4 | 2027-04-21 | `25-web-cms-portails/02-drupal-joomla` |
| Contao | 6.0 | 2027-02-14 | `25-web-cms-portails/03-typo3-contao` |
| Wagtail | 8.0 | 2027-02-02 | `25-web-cms-portails/05-cms-headless-python` |
| Moodle | 5.1 | 2027-04-19 | `25-web-cms-portails/07-lms` |
| Sylius | 1.14 | 2026-12-31 | `25-web-cms-portails/10-ecommerce` |
| Forgejo | 17.0 | 2027-01-28 | `14-devops/04-forgejo` |
| GitLab Community Edition | 19.7 | 2027-03-18 | `14-devops/02-gitlab` |
| GitLab Community Edition | 19.6 | 2027-02-18 | `14-devops/02-gitlab` |
| GitLab Community Edition | 19.5 | 2027-01-21 | `14-devops/02-gitlab` |
| Nexus Repository OSS | 3.85 | 2027-04-07 | `14-devops/14-registres-artefacts` |
| Nexus Repository OSS | 3.84 | 2027-03-09 | `14-devops/14-registres-artefacts` |
| Nexus Repository OSS | 3.83 | 2027-02-12 | `14-devops/14-registres-artefacts` |
| Nexus Repository OSS | 3.82 | 2027-01-09 | `14-devops/14-registres-artefacts` |
| RabbitMQ | 4.3 | 2027-01-31 | `12-recherche-messages/03-rabbitmq` |
| Metabase | 0.66 | 2027-03-01 | `31-auto-hebergement/13-bi-analytics` |
| Metabase | 0.65 | 2027-02-01 | `31-auto-hebergement/13-bi-analytics` |
| Metabase | 0.58 | 2027-02-17 | `31-auto-hebergement/13-bi-analytics` |

<details><summary>Sources en erreur (6)</summary>

- GitHub 404 (Enalean/tuleap, étiquettes) : Tuleap Community
- aucune version publiée (msys2/MSYS2-packages) : MSYS2
- GitHub 404 (Open-AudIT/Open-AudIT, étiquettes) : Open-AudIT
- GitHub 404 (actiona/actiona, étiquettes) : Actiona
- aucune version publiée (OpenRC/openrc) : OpenRC
- aucune version publiée (ohmyzsh/ohmyzsh) : Oh My Zsh

</details>

<details><summary>Services sans source de version (158)</summary>

bhyve, openSUSE Tumbleweed, Arch Linux, Gentoo, Kali Linux, Parrot OS, OpenMediaVault, Raspberry Pi OS, Keycloak Gatekeeper (archivé), OpenNAC, MaraDNS, Open DHCP Server, dhcpd, GestióIP, pfSense CE, IPFire, Endian Firewall Community, IPsec-tools, Cherokee, Zuul, Balance, stunnel, OpenJDK, ScyllaDB, KeyDB, Greenplum Database, Lustre, BeeGFS, OpenIO, LINSTOR, ProjectSend, Lens Open Source, Weave Net, Observium Community, OpenNMS Horizon, NetXMS, ELK Stack (Elasticsearch OSS alternatives), HyperDX, Errbit, Cabot, TheHive, Yeti, IntelOwl, EJBCA Community, Psono Community, Windows Defender Firewall Tools, OpenEDR, Rudder, Nextcloud Talk, TWiki, ownCloud, Kopano Core Community, SquirrelMail, RainLoop (abandonné), Jahia (community components), eXo Platform (community), Nuxeo (community legacy), ERP5, FrontAccounting, Crater (archivé), uniCenta oPOS, Floreant POS, SourceHut, Pagure, Phorge, RhodeCode Community, JFrog Artifactory OSS (legacy), OpenSSH for Windows, NSSM, Cygwin, WAPT Community, AutoIt, YUM, Portage, Barrier, Ampache, Airsonic-Advanced, Funkwhale, AzuraCast, LibreTime, MediaCMS, OvenMediaEngine, SRS, Restreamer, FileFlows, Postal, Mailman 2 (legacy), SoGo Connector, Nextcloud Calendar, Nextcloud Contacts, DAVx5 (client open source), VerneMQ, AnythingLLM, Dify, PrivateGPT, text-generation-webui, AUTOMATIC1111 Stable Diffusion WebUI, Fooocus, RVC Project, Teedy, OpenKM Community, LogicalDOC Community, SeedDMS, Docspell, OpenSign, LibreSign, Apache OpenOffice, Read the Docs (community stack), Quartz, 4get, LibreX, MITMf (archivé), OpenSpeedTest, Fping exporter, Netdisco, CORE Network Emulator, OpenDaylight, i-doit Open, CMDBuild, PartKeepr (archivé), ERPNext Stock, OpenWMS, OpenLMIS, openHAB, ThingsBoard Community, Kaa IoT (community), Eclipse Kura, ChirpStack, Tasmota, OpenMQTTGateway, Shinobi, Coolify, Dokku, CapRover, HomelabOS, Ansible-NAS, Sandstorm, HestiaCP, CyberPanel (open source components), ISPConfig, Virtualmin GPL, Webmin, Virtualmin, Yacht, Dockge, Homarr, Heimdall, Organizr, Fenrus, DashMachine, SUI, Baserow, Appsmith, ToolJet, Supabase (self-hosted), Appwrite, Hasura GraphQL Engine, Redash

</details>

L'agent IA prépare une demande de fusion avec les mises à jour des fiches concernées (si la clé de l'agent est configurée). Rien n'est publié sans validation de JK-ASFC.
