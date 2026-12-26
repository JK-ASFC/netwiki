---
title: phpMyAdmin
description: Installer phpMyAdmin pour MariaDB ou MySQL (paquet Debian/Ubuntu, archive officielle, Docker), le sécuriser, le mettre à jour et dépanner la connexion.
tags: [phpmyadmin, mariadb, mysql, php, administration web]
icon: table-properties
verifie: 2026-12-26
version_testee: phpMyAdmin 5.2.1 (paquet Ubuntu 24.04)
source: https://docs.phpmyadmin.net/en/release_5_2_3/setup.html
---

**phpMyAdmin** administre **MariaDB** et **MySQL** depuis un navigateur : tables, requêtes SQL, comptes, import et export. L'application est écrite en PHP et n'a pas de comptes à elle : on s'y connecte avec un **compte de la base**, et on y a exactement ses droits.

> [!WARNING] Une cible permanente
> Une page phpMyAdmin ouverte sur Internet reçoit des essais de mots de passe en continu. La laisser derrière un [[08-acces-distant-vpn/03-wireguard/01-presentation-installation|VPN]] ou un filtre d'adresses, toujours en HTTPS.

## Prérequis

| Élément | Version 5.2 |
| --- | --- |
| PHP | 7.2.5 ou plus, avec `session`, `hash`, `ctype` et JSON |
| Extensions conseillées | `mbstring`, `openssl`, `zip`, `gd` |
| Serveur web | Apache, Nginx ou IIS |

## Installer

### Paquet Debian ou Ubuntu

```bash
sudo apt install phpmyadmin
```

L'installation demande le serveur web à configurer et propose de créer la base de réglages. La page est ensuite servie sur `/phpmyadmin`.

| Chemin | Contenu |
| --- | --- |
| `/etc/phpmyadmin/config.inc.php` | Configuration principale, à ne pas modifier |
| `/etc/phpmyadmin/conf.d/*.php` | Réglages locaux, lus en dernier |
| `/etc/phpmyadmin/config-db.php` | Accès à la base de réglages |
| `/etc/phpmyadmin/apache.conf` | Alias `/phpmyadmin` et dossiers interdits |
| `/usr/share/phpmyadmin` | Application |

> [!NOTE] Version du paquet
> La distribution garde la même version et y reporte les correctifs de sécurité. Pour la dernière version, prendre l'archive officielle ou l'image Docker.

### Docker

```bash
docker run --name phpmyadmin -d -e PMA_HOST=db.corp.exemple.fr -p 127.0.0.1:8080:80 phpmyadmin:latest
```

| Variable | Rôle |
| --- | --- |
| `PMA_HOST`, `PMA_PORT` | Serveur de base et son port |
| `PMA_HOSTS` | Liste de serveurs séparés par des virgules, utilisée si `PMA_HOST` est vide |
| `PMA_ARBITRARY=1` | Laisse saisir n'importe quel serveur : à éviter |
| `PMA_ABSOLUTE_URI` | Adresse publique complète, derrière un proxy |
| `UPLOAD_LIMIT` | Taille maximale des fichiers importés |

Ne pas renseigner `PMA_USER` et `PMA_PASSWORD` sur une page partagée : tout visiteur serait connecté avec ce compte.

## Sécuriser

Avec le paquet, créer un fichier dans `conf.d` :

```php
<?php
// /etc/phpmyadmin/conf.d/99-local.php
$cfg['Servers'][1]['AllowRoot'] = false;
$cfg['LoginCookieValidity'] = 1440;
```

`AllowRoot` à `false` refuse la connexion de `root`. `LoginCookieValidity` est la durée de session en secondes.

Vérifier la syntaxe avant de recharger la page :

```bash
php -l /etc/phpmyadmin/conf.d/99-local.php
```

Limiter ensuite les adresses admises dans Apache :

```apache
<Directory /usr/share/phpmyadmin>
    Require ip 10.0.10.0/24
</Directory>
```

Avec l'archive officielle, supprimer aussi le dossier `setup` une fois la configuration faite. Le paquet d'Ubuntu 24.04 ne le contient pas : les commandes `pma-configure` et `pma-secure` citées par la documentation officielle n'y existent plus.

## Créer un compte d'administration

Donner à chaque personne son compte, limité à sa base :

```sql
CREATE USER 'jean'@'localhost' IDENTIFIED BY 'mot-de-passe-long';
GRANT ALL PRIVILEGES ON boutique.* TO 'jean'@'localhost';
```

Voir [[01-mariadb-mysql/04-utilisateurs-securite|Utilisateurs et sécurité de MariaDB]].

## Importer et exporter

L'onglet **Exporter** convient à une table ou à une petite base. Pour une sauvegarde régulière ou une grosse base, les limites de PHP (taille d'envoi, durée) gênent : utiliser `mariadb-dump`, décrit dans [[01-mariadb-mysql/05-sauvegarde-restauration|Sauvegarde et restauration]].

## Mettre à jour l'archive officielle

Ne jamais décompresser une nouvelle version par-dessus l'ancienne : des fichiers périmés resteraient en place.

1. Renommer le dossier actuel, par exemple en `phpmyadmin-old`.
2. Décompresser la nouvelle version à l'emplacement d'origine.
3. Y copier l'ancien `config.inc.php`.
4. Vérifier la connexion, puis supprimer l'ancien dossier.
5. Se déconnecter et vider le cache du navigateur.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| « Access denied for user » | Compte, mot de passe ou hôte refusé par la base | Tester avec `mariadb -u jean -p` depuis le même serveur |
| `root` refusé | `AllowRoot` à `false`, ou `root` limité au socket Unix | Utiliser un compte nominatif |
| « There is a mismatch between HTTPS indicated on the server and client » | Proxy qui termine le HTTPS sans le dire à PHP | Transmettre `X-Forwarded-Proto` ou définir `PMA_ABSOLUTE_URI` |
| « The phpMyAdmin configuration storage is not completely configured » | Base de réglages absente | Sans gravité ; suivre le lien affiché pour la créer |
| Import refusé pour sa taille | Limites de PHP | Augmenter `upload_max_filesize` et `post_max_size`, ou importer en ligne de commande |

## Voir aussi

- [[02-adminer|Adminer]], plus léger et compatible avec d'autres bases.
- [[21-outils/04-developpement/08-pgadmin-mysql-workbench|pgAdmin et MySQL Workbench]], en application de bureau.
