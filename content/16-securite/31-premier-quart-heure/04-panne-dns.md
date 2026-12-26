---
title: Panne DNS, le premier quart d'heure
description: Plus rien ne répond par son nom — vérifier que c'est bien le DNS, savoir si la panne vient du poste, du résolveur, de la zone ou de l'extérieur, rétablir le service (BIND, Unbound, DNS Windows) et vider les caches.
tags: [dns, panne, résolution de noms, dig, nslookup, servfail, nxdomain, bind, incident, urgence]
icon: globe
---

« Internet est en panne », « le lecteur réseau a disparu », « impossible d'ouvrir une session » : beaucoup de pannes différentes en apparence sont une seule panne DNS.

> [!CAUTION]
> Ne remplacez pas le DNS des postes d'un domaine Active Directory par un DNS public : ils ne trouveraient plus leur contrôleur de domaine, et les noms internes demandés sortiraient de l'entreprise.

## Minutes 0 à 5 : est-ce bien le DNS ?

```bash L'adresse répond, mais pas le nom : c'est le DNS
ping -c 2 10.0.10.53
ping -c 2 www.exemple.fr
```

Puis demander le même nom à trois serveurs. La comparaison situe la panne.

```bash Linux
dig www.exemple.fr                      # le résolveur du poste
dig @10.0.10.53 www.exemple.fr          # votre serveur DNS, nommément
dig @1.1.1.1 www.exemple.fr             # un résolveur extérieur
```

```powershell Windows
Resolve-DnsName www.exemple.fr
Resolve-DnsName www.exemple.fr -Server 10.0.10.53
Resolve-DnsName www.exemple.fr -Server 1.1.1.1
```

| Poste | Votre serveur | Extérieur | La panne est… |
| --- | --- | --- | --- |
| Échec | Bon | Bon | sur le **poste** : mauvais DNS reçu, cache, VPN |
| Échec | Échec | Bon | sur **votre serveur** DNS |
| Échec | Échec | Échec | dans la **zone** elle-même, ou chez son hébergeur |
| Bon | Bon | Bon | ailleurs : ce n'est pas le DNS |

Le code de réponse précise la cause :

| Réponse | Sens |
| --- | --- |
| `NXDOMAIN` | Le nom n'existe pas : enregistrement effacé, faute de frappe, domaine non renouvelé |
| `SERVFAIL` | Le serveur n'a pas pu répondre : zone non chargée, DNSSEC invalide, serveurs de la zone injoignables |
| `REFUSED` | Le serveur refuse ce client : règle d'accès |
| Aucune réponse | Service arrêté, ou port 53 bloqué en UDP ou en TCP |

## Minutes 5 à 10 : rétablir

```bash BIND
systemctl status named
sudo named-checkconf -z
sudo rndc status
sudo journalctl -u named --since "1 hour ago"
```

`named-checkconf -z` charge toutes les zones et nomme celle qui a une erreur. Revenir à la version précédente de ce fichier, puis `sudo rndc reload`.

```bash Unbound
sudo unbound-checkconf
systemctl status unbound
```

```powershell DNS Windows
Get-Service DNS
Restart-Service DNS
dcdiag /test:dns /v
```

**Résolution coupée vers l'extérieur seulement** : le redirecteur ne répond plus. L'interroger directement (`dig @ADRESSE_DU_REDIRECTEUR exemple.com`), puis en indiquer un autre.

**`SERVFAIL` sur un seul domaine** : comparer avec la validation DNSSEC coupée. Si la seconde commande répond, la signature de ce domaine est en cause, pas votre serveur.

```bash
dig www.exemple.fr
dig +cd www.exemple.fr
```

En attendant, un nom vital peut être ajouté au fichier `hosts` d'un serveur. Le noter, pour le retirer après.

## Minutes 10 à 15 : vider les caches et vérifier

Une mauvaise réponse reste en mémoire jusqu'à la fin de son TTL.

```bash
sudo rndc flushname www.exemple.fr      # BIND
sudo unbound-control flush www.exemple.fr
sudo resolvectl flush-caches            # poste Linux
```

```powershell
Clear-DnsServerCache -Force             # serveur DNS Windows
Clear-DnsClientCache                    # poste Windows
```

Vérifier un nom interne, un nom externe et, dans un domaine, l'enregistrement qui sert à trouver les contrôleurs :

```powershell
Resolve-DnsName -Type SRV _ldap._tcp.dc._msdcs.corp.exemple.fr
```

## Pour que cela ne revienne pas

- [ ] Deux serveurs DNS, sur deux machines physiques différentes, donnés à tous les clients
- [ ] Supervision d'un nom interne **et** d'un nom externe sur chaque serveur
- [ ] Zones versionnées et contrôlées avant chargement
- [ ] Date de fin du nom de domaine suivie, avec renouvellement automatique
- [ ] TTL baissé **avant** un changement prévu

Pour aller plus loin : [[01-bind9/01-presentation|BIND]], [[05-dns-windows/02-dnssec-securite-depannage|DNS Windows]], [[03-dns-integre|DNS intégré à Active Directory]].
