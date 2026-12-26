---
title: Anubis
description: Filtre contre les robots aspirateurs placé devant un site — installation, réglages par service, intégration à Nginx, règles ALLOW, DENY, CHALLENGE et WEIGH, mesures, limites, sauvegarde et dépannage.
tags: [anubis, robots, scraping, ia, reverse proxy, protection, nginx]
icon: shield-alert
verifie: 2026-12-26
version_testee: Anubis 1.29.1
source: https://anubis.techaro.lol/docs/
---

**Anubis** se place entre le proxy et le site. Quand une visite ressemble à un robot déguisé en navigateur, il affiche une page qui fait faire un petit calcul au navigateur. Une personne passe en un instant et reçoit un cookie. Un robot qui aspire des milliers de pages est freiné.

> [!WARNING]
> Le calcul demande **JavaScript** : un visiteur qui l'a désactivé reste bloqué. Anubis ne remplace ni un pare-feu applicatif, ni [[16-securite/02-crowdsec/01-presentation-installation|CrowdSec]].

## Installer

Télécharger le paquet de la [page des versions](https://github.com/TecharoHQ/anubis/releases), puis :

```bash
sudo apt install ./anubis-$VERSION-$ARCH.deb          # Debian, Ubuntu
sudo dnf -y install ./anubis-$VERSION.$ARCH.rpm       # famille Red Hat
```

Chaque site protégé possède son fichier de réglages et ses règles. Pour un [[14-devops/03-gitea/01-presentation-installation|Gitea]] :

```bash
sudo cp /etc/anubis/default.env /etc/anubis/gitea.env
sudo cp /usr/share/doc/anubis/botPolicies.yaml /etc/anubis/gitea.botPolicies.yaml
openssl rand -hex 32        # clé à copier dans ED25519_PRIVATE_KEY_HEX
```

```ini
# /etc/anubis/gitea.env
BIND=127.0.0.1:8923
METRICS_BIND=127.0.0.1:9090
POLICY_FNAME=/etc/anubis/gitea.botPolicies.yaml
TARGET=http://127.0.0.1:3000
DIFFICULTY=4
SERVE_ROBOTS_TXT=true
ED25519_PRIVATE_KEY_HEX=<clé générée ci-dessus>
```

```bash
sudo systemctl enable --now anubis@gitea.service
curl http://127.0.0.1:9090/metrics
```

| Réglage | Rôle |
| --- | --- |
| `TARGET` | Adresse du vrai site |
| `DIFFICULTY` | Difficulté du calcul |
| `SERVE_ROBOTS_TXT` | Sert un `robots.txt` qui refuse les robots d'IA |
| `ED25519_PRIVATE_KEY_HEX` | Clé qui signe les cookies. Sans elle, un redémarrage oblige les visiteurs à refaire le calcul |
| `COOKIE_EXPIRATION_TIME` | Durée du laissez-passer, 168 heures par défaut |
| `WEBMASTER_EMAIL` | Adresse affichée au visiteur bloqué |

## Placer Anubis derrière Nginx

Nginx reçoit le HTTPS, passe la requête à Anubis, qui la transmet au site :

```nginx
upstream anubis {
    server 127.0.0.1:8923;
}

server {
    listen 443 ssl;
    http2 on;
    server_name git.corp.exemple.fr;
    ssl_certificate     /etc/ssl/certs/git.corp.exemple.fr.crt;
    ssl_certificate_key /etc/ssl/private/git.corp.exemple.fr.key;

    location / {
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Http-Version $server_protocol;
        proxy_set_header X-TLS-SNI-Name $ssl_server_name;
        proxy_pass http://anubis;
    }
}
```

```bash
sudo nginx -t && sudo systemctl reload nginx
```

Anubis reconnaît le visiteur grâce à `X-Real-IP`. À défaut, il le déduit de `X-Forwarded-For`. Le site protégé ne doit plus être joignable directement, sinon les robots contournent le filtre.

## Régler les règles

| Action | Effet |
| --- | --- |
| `ALLOW` | Laisse passer sans calcul |
| `DENY` | Refuse |
| `CHALLENGE` | Demande le calcul |
| `WEIGH` | Ajoute ou retire des points de méfiance |

Une requête qui ne correspond à aucune règle est **acceptée**. C'est pourquoi `curl` passe avec les règles fournies, alors qu'un navigateur doit faire le calcul. Pour laisser passer un outil interne, ajouter une règle au début de `bots` :

```yaml
bots:
  - name: outil-interne
    user_agent_regex: ^SuiviInterne/
    action: ALLOW
```

Les règles fournies bloquent déjà les robots d'IA et laissent passer les grands moteurs de recherche. Elles s'importent par blocs, par exemple `import: (data)/meta/ai-block-aggressive.yaml`, à remplacer par `ai-block-moderate.yaml` pour être moins strict.

Un refus renvoie par défaut le code **200**, pour ne pas renseigner le robot. Pour renvoyer 403 :

```yaml
status_codes:
  CHALLENGE: 200
  DENY: 403
```

Redémarrer ensuite : `sudo systemctl restart anubis@gitea.service`.

## Vérifier

```bash
curl -s https://git.corp.exemple.fr/ | head                       # le site répond
curl -s -A 'Mozilla/5.0 Firefox/140.0' https://git.corp.exemple.fr/ | grep -i 'not a bot'
curl -s -A 'GPTBot/1.2' https://git.corp.exemple.fr/ | grep -i 'denied'
```

## Sauvegarde et mise à jour

- **À sauvegarder** : `/etc/anubis/`, avec la clé privée.
- **Mise à jour** : lire les notes de version, installer le nouveau paquet, comparer ses règles avec `/etc/anubis/gitea.botPolicies.yaml`, puis redémarrer le service.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Le calcul revient à chaque page | Cookie refusé, ou clé qui change au redémarrage | Fixer `ED25519_PRIVATE_KEY_HEX` et tester un autre navigateur |
| Erreur interne sur toutes les pages | En-têtes `X-Real-IP` et `X-Forwarded-For` absents | Ajouter `X-Real-IP` dans Nginx |
| Une API ou un client Git est bloqué | Son nom ressemble à un navigateur | Ajouter une règle `ALLOW` pour ce chemin ou cet outil |
| Tous les visiteurs ont la même adresse | Proxy ou CDN placé devant Nginx | Rétablir la vraie adresse dans Nginx avant Anubis |
| Mesures visibles de l'extérieur | `METRICS_BIND` écoute partout (`:9090` par défaut) | Le limiter à `127.0.0.1` |

## Voir aussi

- [[90-aide-memoire|Aide-mémoire Anubis]]
- [[05-web/03-nginx/07-securite|Sécuriser Nginx]]
- [[05-web/03-nginx/05-reverse-proxy-repartition|Nginx : proxy et répartition de charge]]
