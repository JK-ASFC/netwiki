---
title: Certificat expiré, le premier quart d'heure
description: Un site ou un service affiche « certificat expiré » — confirmer avec OpenSSL, trouver quel fichier est servi, renouveler (Certbot, autorité interne), recharger le bon service, vérifier la chaîne et éviter la prochaine fois.
tags: [certificat, tls, https, expiration, openssl, certbot, incident, urgence]
icon: shield-alert
---

Le navigateur affiche `NET::ERR_CERT_DATE_INVALID` ou `SEC_ERROR_EXPIRED_CERTIFICATE`, une API répond `certificate has expired`. Le service marche, mais plus personne ne lui fait confiance.

> [!CAUTION]
> Ne demandez pas aux utilisateurs d'ignorer l'avertissement et ne désactivez pas la vérification dans les programmes (`curl -k`, `verify=false`) : ces contournements restent en place des années.

## Minutes 0 à 5 : confirmer

```bash Le certificat réellement servi : dates, nom, autorité
openssl s_client -connect www.exemple.fr:443 -servername www.exemple.fr </dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -dates
```

Regarder `notAfter`. Trois cas :

| Constat | Cause | Suite |
| --- | --- | --- |
| `notAfter` est passé | Certificat expiré | Étape suivante |
| `notAfter` est bon | L'heure du **client** est fausse, ou un certificat **intermédiaire** a expiré | `date`, puis la commande ci-dessous |
| Le nom ne correspond pas | Mauvais site par défaut, ou répartiteur oublié | Interroger chaque serveur par son adresse |

```bash Toute la chaîne, avec les dates de chaque certificat
openssl s_client -connect www.exemple.fr:443 -servername www.exemple.fr -showcerts </dev/null
```

Derrière un répartiteur, interroger chaque serveur : `-connect 10.0.20.11:443 -servername www.exemple.fr`.

## Minutes 5 à 10 : renouveler

```bash Certificat obtenu par Certbot (Let's Encrypt)
sudo certbot certificates
sudo certbot renew --dry-run
sudo certbot renew
```

`--dry-run` fait un essai sans consommer de quota. S'il échoue, lire l'erreur avant de recommencer : le port 80 est fermé, le DNS a changé, ou la clé d'API DNS n'est plus valable. Voir [[20-acme-certbot/01-certbot|Certbot]].

Si le fichier est déjà renouvelé mais que l'ancien est encore servi, le service n'a pas été rechargé : passer à l'étape suivante.

Pour une autorité interne, refaire une demande et la faire signer : [[01-active-directory/10-adcs-pki|AD CS]], [[21-pki-step-ca-ejbca/01-step-ca|step-ca]].

```bash La clé et le certificat vont-ils ensemble ? Les deux lignes doivent être identiques
openssl x509 -in srv.crt -noout -pubkey | openssl sha256
openssl pkey -in srv.key -pubout | openssl sha256
```

## Minutes 10 à 15 : recharger et vérifier

```bash Recharger sans couper, après un contrôle de la configuration
sudo nginx -t && sudo systemctl reload nginx
sudo apachectl configtest && sudo systemctl reload apache2      # httpd sur RHEL
sudo haproxy -c -f /etc/haproxy/haproxy.cfg && sudo systemctl reload haproxy
```

Relancer la première commande de cette fiche depuis une **autre** machine : `notAfter` doit être la nouvelle date. Penser aux autres services qui utilisent le même certificat, comme la messagerie, le VPN ou l'annuaire :

```bash
openssl s_client -connect mail.exemple.fr:587 -starttls smtp </dev/null 2>/dev/null | openssl x509 -noout -dates
openssl s_client -connect dc01.corp.exemple.fr:636 </dev/null 2>/dev/null | openssl x509 -noout -dates
```

## Pour que cela ne revienne pas

- [ ] Renouvellement automatique, avec rechargement du service : `--deploy-hook "systemctl reload nginx"`
- [ ] Alerte trente jours avant, faite **de l'extérieur**, sur le certificat servi et non sur le fichier
- [ ] Inventaire des certificats : page **Outils**, « Lecteur de certificat »

```bash Contrôle à placer dans la supervision : code de retour 1 si le certificat expire dans les 30 jours
openssl s_client -connect www.exemple.fr:443 -servername www.exemple.fr </dev/null 2>/dev/null | openssl x509 -noout -checkend 2592000
```
