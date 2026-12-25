---
title: Interfaces graphiques (Kong Manager et APISIX)
description: Interfaces web des passerelles d'API — Kong Manager OSS (port 8002 : Gateway Services, Routes, Consumers, Plugins, Upstreams, Certificates) et tableau de bord d'Apache APISIX (routes, upstreams, services, consommateurs, greffons), avec emplacements de captures d'écran.
tags: [kong manager, apisix dashboard, interface graphique, api gateway, captures]
icon: monitor
verifie: 2026-12-25
version_testee: Kong Gateway 3.9, Apache APISIX 3.21
source: https://apisix.apache.org/docs/apisix/dashboard/
---

## Kong Manager OSS (`http://<hôte>:8002`)

| Menu | Contenu |
| --- | --- |
| **Gateway Services** | Services, route(s) et greffons associés |
| **Routes** | Chemins, hôtes, méthodes, protocoles |
| **Consumers** | Clients et identifiants (clés, JWT, ACL) |
| **Plugins** | Greffons globaux ou ciblés, formulaire de configuration |
| Upstreams, Certificates, SNIs, Keys | Répartition, TLS |

En mode DB-less, Kong Manager ne peut **rien créer, modifier ni supprimer**, et ses compteurs d'objets peuvent être faux : la configuration vient du fichier déclaratif.

Kong Manager appelle l'API d'administration depuis votre navigateur. S'il s'affiche mais reste vide, l'API (port 8001) n'est pas joignable depuis votre poste : ouvrez un tunnel SSH pour les deux ports, ou indiquez son adresse publique dans `KONG_ADMIN_GUI_API_URL`.

```bash
ssh -L 8001:127.0.0.1:8001 -L 8002:127.0.0.1:8002 jk@passerelle.corp.exemple.fr
```

<!-- CAPTURE: Kong Manager — liste des Gateway Services | _assets/kong-manager-services.png -->
<!-- CAPTURE: Kong Manager — ajout du greffon rate-limiting à une route | _assets/kong-manager-greffon.png -->

## Apache APISIX

APISIX intègre un tableau de bord, actif par défaut et servi par l'API d'administration (`http://<hôte>:9180/ui/`). Il remplace l'ancien projet séparé *apisix-dashboard* : routes, upstreams, services, consommateurs, certificats SSL, greffons globaux, avec éditeur de formulaire ou JSON. À la première visite, il demande la clé d'administration. Les adresses autorisées sont celles d'`allow_admin`.

Pour le désactiver, mettez `enable_admin_ui: false` sous `deployment.admin` dans `conf/config.yaml`, puis redémarrez APISIX.

<!-- CAPTURE: APISIX — liste des routes | _assets/apisix-routes.png -->
<!-- CAPTURE: APISIX — configuration des greffons d'une route | _assets/apisix-greffons.png -->
