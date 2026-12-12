---
title: FreeSWITCH — présentation et installation
description: FreeSWITCH, plateforme de commutation téléphonique libre (SignalWire) — usages (IPBX, SBC, conférence, centre d'appels, WebRTC), architecture modulaire (Sofia SIP, dialplan XML, Lua, ESL), installation sous Linux (dépôt SignalWire avec jeton, sources), Windows (MSI), macOS (Homebrew), Docker, arborescence de configuration, sécurisation initiale et interface graphique FusionPBX.
tags: [freeswitch, voip, sip, ipbx, fusionpbx, installation, windows, macos]
icon: server-cog
---

**FreeSWITCH** (licence MPL, maintenu par **SignalWire**) est un moteur de communication multi-plateforme conçu pour la montée en charge : IPBX, serveur de conférences, SBC, centre d'appels, passerelle WebRTC (module `mod_verto`). Il ne propose pas d'interface graphique : celle-ci vient de projets comme **FusionPBX** (le plus répandu).

## Architecture

| Élément | Rôle |
| --- | --- |
| **mod_sofia** | Pile SIP : *profils* (`internal` port 5060 pour les postes, `external` port 5080 pour les trunks) et *gateways* (comptes opérateurs) |
| **Annuaire** (*directory*) | Utilisateurs SIP en XML |
| **Dialplan XML** | Extensions avec conditions sur des variables (expressions régulières) et actions |
| Applications | `bridge`, `answer`, `playback`, `voicemail`, `conference`, `ivr`, `callcenter`, `record_session`… |
| Scripts | Lua, JavaScript, Python |
| **ESL** (*Event Socket Library*) | Contrôle externe par TCP 8021 (supervision, applications) |
| `fs_cli` | Console d'administration |

## Installation

### Linux (Debian 12)

Les paquets officiels sont distribués par SignalWire et nécessitent un **jeton personnel gratuit** (compte SignalWire) :

```bash
TOKEN=pat_xxxxxxxxxxxxxxxx
sudo apt update && sudo apt install -y gnupg2 wget lsb-release
sudo wget --http-user=signalwire --http-password=$TOKEN -O /usr/share/keyrings/signalwire-freeswitch-repo.gpg \
  https://freeswitch.signalwire.com/repo/deb/debian-release/signalwire-freeswitch-repo.gpg
echo "machine freeswitch.signalwire.com login signalwire password $TOKEN" | sudo tee /etc/apt/auth.conf.d/freeswitch.conf
sudo chmod 600 /etc/apt/auth.conf.d/freeswitch.conf
echo "deb [signed-by=/usr/share/keyrings/signalwire-freeswitch-repo.gpg] https://freeswitch.signalwire.com/repo/deb/debian-release/ $(lsb_release -sc) main" | sudo tee /etc/apt/sources.list.d/freeswitch.list
sudo apt update && sudo apt install -y freeswitch-meta-all
sudo systemctl enable --now freeswitch
fs_cli
```

Alternative : compilation depuis les sources (dépôt GitHub `signalwire/freeswitch`, dépendances `spandsp` et `sofia-sip` à compiler d'abord), ou **FusionPBX** dont le script d'installation installe FreeSWITCH, PostgreSQL et l'interface web.

### Linux (RHEL, Rocky Linux ou AlmaLinux)

Les distributions RHEL-like utilisent un dépôt RPM officiel SignalWire. Le jeton personnel gratuit est également requis pour télécharger les paquets signés :

```bash
TOKEN=pat_xxxxxxxxxxxxxxxx
sudo dnf install -y gnupg2 wget
sudo rpm --import https://freeswitch.signalwire.com/repo/rpm/el/RPMS/repodata/repomd.xml.key
sudo tee /etc/yum.repos.d/freeswitch.repo >/dev/null <<'EOF'
[signalwire-freeswitch]
name=SignalWire FreeSWITCH Repository
baseurl=https://freeswitch.signalwire.com/repo/rpm/el/$releasever/$basearch/
enabled=1
gpgcheck=1
gpgkey=https://freeswitch.signalwire.com/repo/rpm/el/RPMS/repodata/repomd.xml.key
EOF
sudo dnf makecache
sudo dnf install -y freeswitch-meta-all
sudo systemctl enable --now freeswitch
fs_cli
```

Si le dépôt RPM officiel n'est pas disponible pour votre version, utilisez le script d'installation de FusionPBX ou la compilation depuis les sources.

### Windows

Installeur **MSI** 64 bits (site de FreeSWITCH, section *Windows*) : installe FreeSWITCH comme service dans `C:\Program Files\FreeSWITCH` ; `fs_cli.exe` dans le même dossier. Pensez au pare-feu Windows (5060, 5080, plage RTP 16384–32768).

```powershell
Get-Service FreeSWITCH
& "C:\Program Files\FreeSWITCH\fs_cli.exe" -x "sofia status"
New-NetFirewallRule -DisplayName "FreeSWITCH SIP" -Direction Inbound -Protocol UDP -LocalPort 5060,5080 -RemoteAddress 10.0.0.0/8 -Action Allow
New-NetFirewallRule -DisplayName "FreeSWITCH RTP" -Direction Inbound -Protocol UDP -LocalPort 16384-32768 -Action Allow
```

### macOS et Docker

```bash
brew install freeswitch          # macOS (laboratoire, développement)
freeswitch -nc                   # démarrage en arrière-plan
fs_cli
```

Docker : images communautaires (réseau `host` conseillé à cause de la plage RTP).

## Arborescence de configuration

| Chemin (Linux) | Contenu |
| --- | --- |
| `/etc/freeswitch/vars.xml` | Variables globales : **`default_password`**, domaine, codecs, adresses |
| `/etc/freeswitch/sip_profiles/internal.xml`, `external.xml` | Profils SIP |
| `/etc/freeswitch/sip_profiles/external/*.xml` | Gateways (trunks) |
| `/etc/freeswitch/directory/default/*.xml` | Utilisateurs |
| `/etc/freeswitch/dialplan/default.xml`, `public.xml` | Dialplan interne / entrant |
| `/etc/freeswitch/autoload_configs/` | Configuration des modules (`modules.conf.xml`, `event_socket.conf.xml`, `acl.conf.xml`…) |
| `/var/log/freeswitch/freeswitch.log` | Journal |

### Exemple minimal de configuration SIP et dialplan

Exemple simplifié pour un poste SIP interne et une extension `1000` joignable depuis le profil `internal` :

```xml
<!-- /etc/freeswitch/sip_profiles/internal.xml : extrait minimal -->
<configuration name="internal" description="Profils SIP interne">
  <settings>
    <param name="sip-port" value="$local_ip_v4:5060"/>
    <param name="context" value="default"/>
    <param name="dialplan" value="XML"/>
  </settings>
</configuration>
```

```xml
<!-- /etc/freeswitch/directory/default/1000.xml -->
<include>
  <user id="1000">
    <params>
      <param name="password" value="Zr8vK3qW7pLx2NcT9mBd"/>
    </params>
    <variables>
      <variable name="effective_caller_id_number" value="1000"/>
      <variable name="effective_caller_id_name" value="1000"/>
    </variables>
  </user>
</include>
```

```xml
<!-- /etc/freeswitch/dialplan/default.xml : extension simple -->
<extension name="local_extension_1000">
  <condition field="destination_number" expression="^1000$">
    <action application="answer"/>
    <action application="bridge" data="user/1000"/>
  </condition>
</extension>
```

Après modification des fichiers XML, rechargez la configuration ou redémarrez FreeSWITCH :

```bash
sudo systemctl restart freeswitch
fs_cli -x "reloadxml"
```

## Sécurisation initiale

> [!WARNING]
> La configuration d'exemple définit `default_password=1234` pour **tous** les utilisateurs 1000 à 1019 : changez-la immédiatement (et supprimez les utilisateurs inutiles), sinon le serveur sera utilisé pour de la fraude en quelques heures.

```xml
<!-- /etc/freeswitch/vars.xml -->
<X-PRE-PROCESS cmd="set" data="default_password=Zr8vK3qW7pLx2NcT9mBd"/>
```

```xml
<!-- /etc/freeswitch/autoload_configs/event_socket.conf.xml -->
<configuration name="event_socket.conf" description="Socket Client">
  <settings>
    <param name="listen-ip" value="127.0.0.1"/>
    <param name="listen-port" value="8021"/>
    <param name="password" value="Qm5tY8wR2vKp6XzL"/>
  </settings>
</configuration>
```

Le mot de passe ESL par défaut (`ClueCon`) est connu de tous : changez-le et limitez l'écoute à `127.0.0.1`.

## Commandes fs_cli utiles

`fs_cli` est la console d'administration en ligne de commande de FreeSWITCH. Les commandes suivantes sont utiles pour vérifier l'état du serveur, les profils SIP et tester un appel :

```bash
fs_cli
fs_cli -x "status"
fs_cli -x "sofia status"
fs_cli -x "sofia status profile internal"
fs_cli -x "show channels"
fs_cli -x "originate user/1000 &bridge(user/1001)"
```

Commandes courantes depuis la console interactive :

```text
/status
/sofia status
/show channels
/reloadxml
```

## Interface graphique : FusionPBX

**FusionPBX** (PHP, PostgreSQL) apporte une interface web multi-locataire au-dessus de FreeSWITCH : domaines, extensions, gateways, routes, IVR, files (*call center*), conférences, messagerie, CDR, provisionnement de postes. Installation sur Debian par le script officiel du projet (dépôt `fusionpbx-install.sh`), puis administration sur `https://<serveur>`.

Suite : [[02-configuration-fs-cli|configuration, dialplan XML et fs_cli]].
