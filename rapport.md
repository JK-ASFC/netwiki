## Rapport de veille du 2026-12-06

| Sources suivies | Nouvelles versions | Correctifs de sécurité | Changements à vérifier | Fins de vie < 120 j | Erreurs |
| --- | --- | --- | --- | --- | --- |
| 600 | 50 | 11 | 11 | 26 | 7 |

### Nouvelles versions

| Service | Avant | Maintenant | Date | Alertes | Fiche |
| --- | --- | --- | --- | --- | --- |
| [LXD](https://github.com/canonical/lxd/releases/tag/lxd-6.10.3) | lxd-6.10.2 | **lxd-6.10.3** | 2026-12-03 | — | `13-conteneurs/17-incus-lxd-lxc` |
| [Alpine Linux](https://endoflife.date/alpine) | 3.24.4 | **3.25.0** | 2026-12-03 | — | `24-systemes-exploitation/06-alpine-linux` |
| [Rockstor](https://github.com/rockstor/rockstor-core/releases/tag/5.5.6-0) | 5.5.5-0 | **5.5.6-0** | 2026-12-05 | — | `09-fichiers-partage/23-rockstor` |
| [Authentik](https://github.com/goauthentik/authentik/releases/tag/version/2026.11.0) | version/2026.8.7 | **version/2026.11.0** | 2026-12-03 | — | `01-annuaire-identite/13-authentik` |
| [Casdoor](https://github.com/casdoor/casdoor/releases/tag/v4.34.0) | v4.33.0 | **v4.34.0** | 2026-12-04 | — | `01-annuaire-identite/19-plateformes-iam` |
| [Blocky](https://github.com/0xERR0R/blocky/releases/tag/v0.38.0) | v0.37.0 | **v0.38.0** | 2026-12-04 | — | `02-dns/09-dns-filtrants` |
| [Tailscale (client open source)](https://github.com/tailscale/tailscale/releases/tag/v1.106.4) | v1.106.3 | **v1.106.4** | 2026-12-04 | — | `08-acces-distant-vpn/05-tailscale-headscale` |
| [Mullvad VPN app](https://github.com/mullvad/mullvadvpn-app/releases/tag/android/2026.13) | 2026.6 | **android/2026.13** | 2026-12-03 | ⚠️ changements | `08-acces-distant-vpn/13-softether-pritunl-mullvad` |
| [Apache Tomcat](https://endoflife.date/tomcat) | 11.0.29 | **11.0.30** | 2026-12-03 | — | `05-web/10-tomcat` |
| [Eclipse Jetty](https://github.com/jetty/jetty.project/releases/tag/jetty-12.1.16) | jetty-12.1.15 | **jetty-12.1.16** | 2026-12-04 | — | `05-web/22-serveurs-jakarta-ee` |
| [Citus](https://github.com/citusdata/citus/releases/tag/v14.4.1) | v14.3.0 | **v14.4.1** | 2026-12-04 | — | `11-bases-de-donnees/13-extensions-postgresql` |
| [Redis](https://github.com/redis/redis/releases/tag/8.12.1) | 8.12.0 | **8.12.1** | 2026-12-04 | — | `11-bases-de-donnees/04-redis` |
| [SurrealDB](https://github.com/surrealdb/surrealdb/releases/tag/v4.0.2) | v4.0.1 | **v4.0.2** | 2026-12-04 | — | `11-bases-de-donnees/21-multi-modeles` |
| [OpenZFS](https://github.com/openzfs/zfs/releases/tag/zfs-2.4.5) | zfs-2.4.4 | **zfs-2.4.5** | 2026-12-03 | — | `09-fichiers-partage/27-openzfs` |
| [NFS-Ganesha](https://github.com/nfs-ganesha/nfs-ganesha/releases/tag/V15.14) | V15.13 | **V15.14** | 2026-12-05 | — | `09-fichiers-partage/02-nfs` |
| [RKE2](https://github.com/rancher/rke2/releases/tag/v1.37.3%2Brke2r1) | v1.37.2+rke2r1 | **v1.37.3+rke2r1** | 2026-12-02 | 🔒 sécurité | `13-conteneurs/26-rke2-rancher` |
| [Glances](https://github.com/nicolargo/glances/releases/tag/v5.0.0) | v4.5.9 | **v5.0.0** | 2026-12-05 | 🔒 sécurité ⚠️ changements | `06-supervision/15-glances-cockpit` |
| [Cockpit](https://github.com/cockpit-project/cockpit/releases/tag/374) | 356.5 | **374** | 2026-12-04 | — | `06-supervision/15-glances-cockpit` |
| [OpenCTI](https://github.com/OpenCTI-Platform/opencti/releases/tag/7.261204.1) | 7.261127.0 | **7.261204.1** | 2026-12-04 | ⚠️ changements | `16-securite/14-reponse-incident-cti` |
| [Greenbone Community Edition](https://github.com/greenbone/gvmd/releases/tag/v26.45.0) | v26.43.0 | **v26.45.0** | 2026-12-04 | — | `21-outils/02-reseau-diagnostic/08-greenbone-openvas` |
| [OpenVAS](https://github.com/greenbone/openvas-scanner/releases/tag/v23.53.1) | v23.53.0 | **v23.53.1** | 2026-12-04 | — | `21-outils/02-reseau-diagnostic/08-greenbone-openvas` |
| [Infisical (open source core)](https://github.com/Infisical/infisical/releases/tag/v0.167.23) | v0.167.21 | **v0.167.23** | 2026-12-04 | — | `16-securite/25-openbao-infisical` |
| [XCP-ng Xen Orchestra (community)](https://github.com/vatesfr/xen-orchestra/releases/tag/xo-lite-v0.28.1) | xo-lite-v0.28.0 | **xo-lite-v0.28.1** | 2026-12-04 | — | `13-conteneurs/15-xcp-ng-xen` |
| [n8n (source available/community)](https://github.com/n8n-io/n8n/releases/tag/n8n%403.4.4) | n8n@3.4.3 | **n8n@3.4.4** | 2026-12-04 | — | `21-outils/05-ia-productivite/06-n8n` |
| [Windmill (community)](https://github.com/windmill-labs/windmill/releases/tag/v1.900.0) | v1.896.0 | **v1.900.0** | 2026-12-06 | 🔒 sécurité | `17-automatisation/18-workflows-low-code` |
| [Dagster](https://github.com/dagster-io/dagster/releases/tag/1.13.32) | 1.13.31 | **1.13.32** | 2026-12-04 | ⚠️ changements | `17-automatisation/19-orchestration-donnees` |
| [Rocket.Chat Community](https://github.com/RocketChat/Rocket.Chat/releases/tag/9.1.0) | 9.0.0 | **9.1.0** | 2026-12-03 | 🔒 sécurité ⚠️ changements | `10-messagerie/13-rocketchat` |
| [FreeScout](https://github.com/freescout-help-desk/freescout/releases/tag/1.8.254) | 1.8.253 | **1.8.254** | 2026-12-05 | ⚠️ changements | `21-outils/06-support-parc` |
| [Wekan](https://github.com/wekan/wekan/releases/tag/v13.46) | v13.40 | **v13.46** | 2026-12-06 | 🔒 sécurité | `10-messagerie/16-gestion-projet` |
| [Wiki.js](https://github.com/requarks/wiki/releases/tag/3.8.1) | 3.8.0 | **3.8.1** | 2026-12-04 | 🔒 sécurité | `10-messagerie/17-wikis` |
| [Radicale](https://github.com/Kozea/Radicale/releases/tag/v3.9.3) | v3.9.2 | **v3.9.3** | 2026-12-05 | 🔒 sécurité ⚠️ changements | `10-messagerie/08-radicale` |
| [Mailu](https://github.com/Mailu/Mailu/releases/tag/2024.06.78) | 2024.06.76 | **2024.06.78** | 2026-12-05 | — | `10-messagerie/20-suites-messagerie` |
| [Rspamd](https://github.com/rspamd/rspamd/releases/tag/4.3.2) | 4.3.1 | **4.3.2** | 2026-12-05 | ⚠️ changements | `10-messagerie/04-rspamd` |
| [Ghost](https://github.com/TryGhost/Ghost/releases/tag/v6.81.2) | v6.80.0 | **v6.81.2** | 2026-12-05 | — | `25-web-cms-portails/04-ghost-grav-october` |
| [Grav](https://github.com/getgrav/grav/releases/tag/2.2.40) | 2.2.36 | **2.2.40** | 2026-12-05 | ⚠️ changements | `25-web-cms-portails/04-ghost-grav-october` |
| [Moodle](https://github.com/moodle/moodle/releases/tag/v5.3.2) | v5.3.1 | **v5.3.2** | 2026-12-04 | — | `25-web-cms-portails/07-lms` |
| [Frappe Framework](https://github.com/frappe/frappe/releases/tag/v16.63.1) | v16.62.2 | **v16.63.1** | 2026-12-04 | — | `25-web-cms-portails/08-erp` |
| [Medusa](https://github.com/medusajs/medusa/releases/tag/v2.23.2) | v2.23.1 | **v2.23.2** | 2026-12-03 | — | `25-web-cms-portails/10-ecommerce` |
| [Solidus](https://github.com/solidusio/solidus/releases/tag/v4.8.2) | solidus_admin/v0.5.1 | **v4.8.2** | 2026-12-03 | 🔒 sécurité | `25-web-cms-portails/10-ecommerce` |
| [Snipe-IT](https://github.com/grokability/snipe-it/releases/tag/v8.8.6) | v8.8.5 | **v8.8.6** | 2026-12-04 | — | `25-web-cms-portails/11-caisse-inventaire` |
| [OneDev](https://github.com/theonedev/onedev/releases/tag/v17.2.8) | v17.2.6 | **v17.2.8** | 2026-12-05 | ⚠️ changements | `14-devops/13-forges-revue-vcs` |
| [Distribution Registry](https://github.com/distribution/distribution/releases/tag/v3.1.3) | v3.1.2 | **v3.1.3** | 2026-12-03 | 🔒 sécurité | `14-devops/14-registres-artefacts` |
| [Renovate](https://github.com/renovatebot/renovate/releases/tag/45.16.1) | 45.13.1 | **45.16.1** | 2026-12-06 | — | `14-devops/17-dependances-modernisation` |
| [OpenRewrite](https://github.com/openrewrite/rewrite/releases/tag/v8.127.0) | v8.124.2 | **v8.127.0** | 2026-12-06 | — | `14-devops/17-dependances-modernisation` |
| [Sonobuoy](https://github.com/vmware-tanzu/sonobuoy/releases/tag/v0.57.6) | v0.57.5 | **v0.57.6** | 2026-12-04 | — | `14-devops/18-tests` |
| [xrdp](https://github.com/neutrinolabs/xrdp/releases/tag/v0.10.7) | v0.10.6.1 | **v0.10.7** | 2026-12-04 | 🔒 sécurité ⚠️ changements | `26-gestion-parc/02-bureau-distant` |
| [Ventoy](https://github.com/ventoy/Ventoy/releases/tag/v1.1.19) | v1.1.18 | **v1.1.19** | 2026-12-04 | — | `26-gestion-parc/03-supports-deploiement` |
| [PM2](https://github.com/Unitech/pm2/releases/tag/v7.1.4) | v7.1.3 | **v7.1.4** | 2026-12-04 | — | `21-outils/09-init-processus` |
| [JupyterLab](https://github.com/jupyterlab/jupyterlab/releases/tag/v4.6.7) | v4.6.6 | **v4.6.7** | 2026-12-03 | 🔒 sécurité | `21-outils/05-ia-productivite/05-jupyterlab` |
| [Ollama](https://github.com/ollama/ollama/releases/tag/v0.40.21) | v0.40.19 | **v0.40.21** | 2026-12-04 | — | `21-outils/05-ia-productivite/04-ollama-open-webui` |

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
