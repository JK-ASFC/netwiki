---
title: Sunshine et Moonlight
description: Diffusion de bureau et de jeux à faible latence (GPL 3) — Sunshine sur le PC hôte (Windows, Linux, macOS), Moonlight sur le client, installation, appairage par code PIN, ports, accès par VPN, réglages réseau, ligne de commande moonlight, mot de passe oublié et dépannage.
tags: [sunshine, moonlight, streaming, bureau distant, jeux, gpu, accès distant]
icon: gamepad-2
source: https://docs.lizardbyte.dev/projects/sunshine/
---

> [!NOTE]
> Fiche écrite d'après la documentation officielle de Sunshine et le code de Moonlight 6.2.0, sans essai sur une machine équipée d'une carte graphique.

**Sunshine** capture l'écran d'un PC et l'encode avec la carte graphique (NVIDIA, AMD ou Intel). **Moonlight** l'affiche sur un autre appareil : PC, Mac, téléphone, télévision, Raspberry Pi. L'ensemble vise les **jeux**, mais convient aussi à la vidéo, à la 3D ou à tout travail où un bureau distant classique manque de fluidité.

| Besoin | Outil adapté |
| --- | --- |
| Jeux, vidéo, 3D, manettes | Sunshine et Moonlight |
| Dépannage d'un utilisateur | [[21-outils/06-support-parc/02-rustdesk\|RustDesk]] |
| Accès depuis un navigateur | [[26-gestion-parc/02-bureau-distant/01-apache-guacamole\|Apache Guacamole]] |

## Installer Sunshine (PC à contrôler)

**Windows** : lancer [Sunshine-Windows-installer.exe](https://github.com/SunshineStream/Sunshine/releases/latest). Il installe Sunshine comme service. Lire chaque option avant de l'accepter.

**Debian et Ubuntu** : prendre dans la même page le paquet qui correspond **exactement** à la version du système. La fin du nom attendu se calcule ainsi :

```bash
( . /etc/os-release; arch=$(dpkg --print-architecture)
  case "$ID" in
    ubuntu) echo "+ubuntu${VERSION_ID}_${arch}.deb" ;;
    debian) echo "+debian${VERSION_CODENAME}_${arch}.deb" ;;
  esac )
sudo apt install ./PAQUET.deb
systemctl --user --now enable app-dev.lizardbyte.app.Sunshine
```

**Arch Linux, Fedora, Alpine, macOS, FreeBSD** : voir la documentation. Le Flatpak et l'AppImage ne permettent pas la capture KMS ; préférer le paquet de la distribution.

## Premier réglage

Ouvrir `https://localhost:47990` sur le PC. L'avertissement du navigateur est normal : le certificat est auto-signé. Créer le nom d'utilisateur et le mot de passe **dès l'installation**.

La configuration est dans `~/.config/sunshine` sous Linux, macOS et FreeBSD.

## Installer Moonlight et l'appairer

Moonlight est disponible pour Windows, macOS et Steam Link dans ses [versions publiées](https://github.com/moonlight-stream/moonlight-qt/releases), en Snap et en Flatpak pour Linux.

```bash
flatpak install flathub com.moonlight_stream.Moonlight
```

1. Dans Moonlight, choisir le PC, ou l'ajouter par son adresse s'il n'apparaît pas.
2. Moonlight affiche un code à quatre chiffres.
3. Dans l'interface de Sunshine, ouvrir **PIN**, choisir la demande, saisir le code et un nom d'appareil.
4. Lancer **Desktop** pour le bureau complet, ou une application déclarée dans Sunshine.

## Accès depuis l'extérieur

> [!WARNING]
> Un appareil appairé contrôle le PC entier. Ne pas rediriger ces ports depuis Internet : passer par un VPN comme [[08-acces-distant-vpn/03-wireguard/01-presentation-installation|WireGuard]] ou [[08-acces-distant-vpn/05-tailscale-headscale/01-presentation-installation|Tailscale]].

| Port par défaut | Usage |
| --- | --- |
| 47984/tcp, 47989/tcp | HTTPS et HTTP de Moonlight |
| 47990/tcp | Interface web d'administration |
| 48010/tcp | Négociation du flux (RTSP) |
| 47998 à 48000/udp | Vidéo, contrôle, son |

Tous se décalent ensemble avec l'option `port` (47989 par défaut). Dans `sunshine.conf` :

```ini
# Interface web accessible depuis ce PC seulement (« lan » par défaut)
origin_web_ui_allowed = pc
# Ne pas demander l'ouverture des ports à la box (valeur par défaut)
upnp = disabled
```

## Moonlight en ligne de commande

Utile pour créer un raccourci ou un poste dédié :

```bash
moonlight pair pc-salon --pin 1234
moonlight list pc-salon
moonlight stream pc-salon "Desktop" --1080 --fps 60 --bitrate 20000 --display-mode borderless
moonlight quit pc-salon
```

`--bitrate` est en kbit/s. `--absolute-mouse` convient mieux au travail de bureau, `--performance-overlay` affiche la latence et les pertes.

## Sauvegarder et mettre à jour

Copier `~/.config/sunshine` conserve les réglages, les applications et les appareils appairés. Ce dossier contient aussi la clé privée de l'hôte : le protéger. Mettre à jour avec l'installateur ou le nouveau paquet de la même version de système.

## Dépannage

| Symptôme | Piste |
| --- | --- |
| Mot de passe de l'interface oublié | `sunshine --creds nouvel-utilisateur nouveau-mot-de-passe` |
| Interface web inaccessible | Pare-feu, puis valeur de `origin_web_ui_allowed` |
| Souris, clavier ou manette sans effet sous Linux | `sudo usermod -aG input $USER`, puis fermer et rouvrir la session |
| Écran noir avec NVIDIA et la capture KMS | Paramètre du noyau `nvidia_drm.modeset=1` |
| Image saccadée | Relier le PC par câble, mesurer le réseau avec `iperf3`, baisser le débit |
| Pertes de paquets sur un seul client | En dernier recours, réduire la MTU de la carte réseau du PC |
| Paquet Debian ou Ubuntu impossible à configurer | Paquet prévu pour une autre version du système : reprendre le bon suffixe |

Les journaux sont dans l'onglet **Troubleshooting** de l'interface.

## Voir aussi

- [[90-aide-memoire|Aide-mémoire Sunshine et Moonlight]]
