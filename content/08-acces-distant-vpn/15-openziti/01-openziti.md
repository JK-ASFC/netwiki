---
title: OpenZiti
description: Réseau superposé à confiance nulle (Apache 2.0) — contrôleur, routeurs et identités, publication d'un service sans port ouvert, stratégies Bind et Dial, tunnel client et serveur, installation par paquets Linux, essai avec quickstart, sauvegarde de la base et de la PKI, dépannage avec policy-advisor.
tags: [openziti, ziti, ztna, zero trust, vpn, tunnel, accès distant, identité]
icon: shield-check
verifie: 2026-12-26
version_testee: OpenZiti 2.0.9
source: https://github.com/openziti/ziti-doc
---

**OpenZiti** donne accès à **un service précis** (une application, un port) et non à un réseau entier. Chaque personne ou serveur possède une **identité** à certificat. Le serveur qui héberge le service se connecte **vers l'extérieur** : aucun port n'est ouvert chez lui. Une fois une identité supprimée, l'accès cesse.

Pour relier des machines ou des sites entiers, un VPN reste plus simple : [[08-acces-distant-vpn/03-wireguard/01-presentation-installation|WireGuard]] ou [[08-acces-distant-vpn/11-netbird-nebula/90-aide-memoire|NetBird et Nebula]]. Pour partager un seul service en quelques secondes, [[07-proxy-cache/16-cloudflared-zrok/02-zrok|zrok]] est construit sur OpenZiti.

## Les éléments

| Élément | Rôle | Port par défaut |
| --- | --- | --- |
| **Contrôleur** | Identités, services, stratégies, certificats | 1280/tcp |
| **Routeur** | Transporte les données entre les identités | 3022/tcp |
| **Tunnel** | Logiciel posé sur le poste ou le serveur, qui porte l'identité | aucun en écoute |
| **Service** | Application publiée, avec ses configurations | |
| **Stratégie** | `Bind` : qui héberge le service. `Dial` : qui peut l'utiliser | |

Les postes et les serveurs doivent seulement joindre le contrôleur et un routeur.

## Essayer sur une seule machine

Le binaire `ziti` contient un mode d'essai qui lance un contrôleur et un routeur. Sans `--home`, tout est effacé à l'arrêt.

```bash
ziti edge quickstart --home ~/ziti-essai --ctrl-address 127.0.0.1 --router-address 127.0.0.1 -p 'MotDePasse'
```

Dans un autre terminal :

```bash
ziti edge login 127.0.0.1:1280 -u admin        # demande le mot de passe et la confiance dans le certificat
ziti edge list edge-routers                    # attendre ONLINE = true
```

> [!WARNING]
> `quickstart` est réservé aux essais. Son mot de passe par défaut est `admin`.

## Installer sur Linux

```bash
curl -sS https://get.openziti.io/install.bash | sudo bash -s openziti   # lire le script avant de le lancer
sudo apt-get install openziti-controller
sudo /opt/openziti/etc/controller/bootstrap.bash
```

Le script demande l'**adresse externe définitive** du contrôleur (un nom DNS), le port et le mot de passe d'administration. Il crée la PKI, la configuration et la base dans `/var/lib/ziti-controller`, puis démarre le service.

Déclarer ensuite un routeur, puis l'installer sur sa machine :

```bash
ziti edge login ziti.corp.exemple.fr:1280 -u admin
ziti edge create edge-router routeur1 --jwt-output-file routeur1.jwt
```

```bash
sudo apt-get install openziti-router
sudo /opt/openziti/etc/router/bootstrap.bash   # demande l'adresse du routeur, son port et le jeton routeur1.jwt
```

## Publier un service

Exemple : un intranet qui écoute sur `127.0.0.1:8000` d'un serveur, ouvert à l'équipe sous le nom `intranet.ziti`.

**1. Les identités.** Le jeton `.jwt` ne sert qu'une fois ; l'inscription le transforme en fichier `.json` à protéger comme une clé privée.

```bash
ziti edge create identity serveur -a serveurs -o serveur.jwt
ziti edge create identity jean -a equipe -o jean.jwt
ziti edge enroll --jwt serveur.jwt        # crée serveur.json
ziti edge enroll --jwt jean.jwt           # crée jean.json
```

**2. Le service.** `host.v1` dit où se trouve l'application, `intercept.v1` sous quel nom le client l'appelle.

```bash
ziti edge create config intranet.hote host.v1 '{"protocol":"tcp","address":"127.0.0.1","port":8000}'
ziti edge create config intranet.client intercept.v1 '{"protocols":["tcp"],"addresses":["intranet.ziti"],"portRanges":[{"low":80,"high":80}]}'
ziti edge create service intranet -c intranet.hote,intranet.client
```

**3. Les droits.** `@` désigne un élément par son nom, `#` un groupe d'éléments portant le même attribut.

```bash
ziti edge create service-policy intranet-bind Bind --service-roles '@intranet' --identity-roles '#serveurs'
ziti edge create service-policy intranet-dial Dial --service-roles '@intranet' --identity-roles '#equipe'
```

**4. Vérifier**, avant même de toucher aux postes :

```bash
ziti edge policy-advisor identities jean intranet -q
# OKAY : jean (1) -> intranet (1) Common Routers: (1/1) Dial: Y Bind: N
```

**5. Connecter les deux côtés.**

```bash
ziti tunnel host -i serveur.json                    # sur le serveur
ziti tunnel proxy -i jean.json intranet:9000        # sur le poste : le service répond sur le port 9000
curl http://localhost:9000/
```

> [!NOTE]
> `ziti tunnel proxy` écoute sur **toutes les interfaces** du poste. Le protéger par le pare-feu, ou utiliser le tunnel complet ci-dessous.

## Tunnel permanent sur les postes

Le paquet `ziti-edge-tunnel` ajoute une interface réseau et un DNS local : `http://intranet.ziti` fonctionne alors dans n'importe quelle application. Des clients existent aussi pour Windows, macOS, Android et iOS.

```bash
curl -sSLf https://get.openziti.io/tun/scripts/install-ubuntu.bash | bash
sudo ziti-edge-tunnel add --jwt "$(< ./jean.jwt)" --identity jean
resolvectl dns                                      # le DNS du tunnel est 100.64.0.2 par défaut
```

Sur un serveur qui ne fait qu'héberger, `ziti-edge-tunnel run-host` se passe de DNS et d'interception.

## Retirer un accès

```bash
ziti edge delete identity jean
```

L'accès est coupé en quelques secondes, sans changer de mot de passe ailleurs.

## Sauvegarder et mettre à jour

```bash
ziti edge db snapshot           # copie cohérente de la base, à côté de l'originale
```

Sauvegarder ensuite `/var/lib/ziti-controller` : configuration, base et copies, et surtout la **PKI**. La racine de certification perdue, toutes les identités sont à refaire. La base active copiée à chaud peut être incohérente : restaurer la **dernière copie** créée par `snapshot`.

Un routeur se remplace sans sauvegarde :

```bash
ziti edge re-enroll edge-router routeur1 --jwt-output-file routeur1.jwt
```

Les mises à jour passent par `apt`, après une copie de la base.

## Dépannage

| Symptôme | Piste |
| --- | --- |
| `Common edge routers are all off-line` | Le routeur est arrêté ou vient de démarrer : `ziti edge list edge-routers` |
| `no edge routers connected in time` côté client | Port 3022 du routeur bloqué, ou adresse annoncée injoignable depuis le poste |
| `Dial: N` dans policy-advisor | Attribut absent de l'identité, ou stratégie `Dial` manquante |
| Service autorisé mais sans réponse | `ziti edge list terminators` vide : le tunnel du serveur n'est pas connecté |
| Nom `.ziti` non résolu | Tester `dig intranet.ziti @100.64.0.2`, puis vérifier systemd-resolved |
| Tunnel qui ne démarre pas | `sudo journalctl -u ziti-edge-tunnel.service` |

## Voir aussi

- [[90-aide-memoire|Aide-mémoire OpenZiti]]
- [[08-acces-distant-vpn/05-tailscale-headscale/01-presentation-installation|Tailscale et Headscale]]
