---
title: Adminer
description: Déployer Adminer, un seul fichier PHP pour MariaDB, PostgreSQL, SQLite et d'autres bases ; limiter les serveurs et les adresses, protéger SQLite, dépanner.
tags: [adminer, php, mariadb, postgresql, sqlite, administration web]
icon: file-code
verifie: 2026-12-26
version_testee: Adminer 6.3.4 (PHP 8.3)
source: https://github.com/vrana/adminer
---

**Adminer** tient dans **un seul fichier PHP**. Il administre MariaDB et MySQL, PostgreSQL, SQLite, Microsoft SQL Server et Oracle, et d'autres moteurs avec des modules. Il est publié sous licence Apache 2.0 ou GPL 2, au choix.

> [!WARNING] Mettre à jour vite
> Un Adminer oublié sur un serveur est une porte d'entrée connue. La version 6.3.4 corrige une faille de sécurité (GHSA-g58q-jvwr-x3pg). Retirer le fichier dès qu'il ne sert plus.

## Installer

Il faut PHP et l'extension de la base visée :

```bash
sudo apt install php-mysql php-pgsql php-sqlite3
sudo mkdir -p /var/www/adminer
sudo curl -L -o /var/www/adminer/index.php https://github.com/vrana/adminer/releases/download/v6.3.4/adminer-6.3.4.php
```

Servir ce dossier avec [[05-web/02-apache/01-presentation|Apache]] ou [[05-web/03-nginx/01-presentation|Nginx]], en HTTPS. Pour un essai sur son poste :

```bash
php -S 127.0.0.1:8099 -t /var/www/adminer
```

## Se connecter

| Champ | Valeur |
| --- | --- |
| Système | Moteur de la base |
| Serveur | Nom ou adresse, avec le port si besoin ; vide pour la machine locale |
| Utilisateur, mot de passe | Compte **de la base** |
| Base de données | Facultatif ; pour SQLite, chemin du fichier |

Adminer refuse d'ouvrir une base **sans mot de passe**, ce qui protège les comptes laissés vides.

## Limiter les serveurs et les adresses

Sans réglage, le formulaire accepte n'importe quel serveur. Les modules du dossier `plugins` du dépôt corrigent cela. Copier `login-servers.php` et `login-ip.php` dans un dossier `adminer-plugins` placé à côté d'Adminer, puis créer `adminer-plugins.php` au même endroit que `index.php` :

```php
<?php
return array(
	new AdminerLoginServers(array(
		'Boutique (MariaDB)' => array('server' => 'localhost', 'driver' => 'server'),
		'Applications (PostgreSQL)' => array('server' => 'localhost', 'driver' => 'pgsql'),
	)),
	new AdminerLoginIp(array('127.0.0.', '10.0.10.')),
);
```

- Le pilote de MariaDB et MySQL s'appelle `server`.
- Les adresses sont des **débuts d'adresse** : `10.0.10.` admet tout le réseau 10.0.10.0/24.

La page de connexion ne propose plus que les deux serveurs de la liste.

## Ouvrir une base SQLite

SQLite n'a pas de compte. Adminer exige donc un mot de passe à lui, dont on enregistre l'empreinte :

```bash
php -r 'echo password_hash("mot-de-passe-long", PASSWORD_DEFAULT), "\n";'
```

Placer le résultat dans `adminer-plugins.php` :

```php
<?php
return array(
	new Adminer\Password('empreinte-obtenue'),
);
```

Se connecter ensuite avec le système SQLite, le mot de passe choisi et le chemin du fichier.

## Mettre à jour

Remplacer le fichier `index.php` par celui de la nouvelle version, et les modules par ceux de la même version. Il n'y a aucune donnée à migrer. À sauvegarder : `adminer-plugins.php`.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| « Adminer does not support accessing a database without a password » | Mot de passe vide ou base SQLite | Donner un mot de passe au compte, ou configurer `Adminer\Password` |
| Erreur HTTP 403 à la connexion | Identifiants refusés | Vérifier le compte directement dans la base |
| Moteur absent de la liste ou refusé | Extension PHP manquante | Vérifier avec `php -m`, installer `php-pgsql`, `php-mysql` ou `php-sqlite3` |
| Module sans effet | Fichier mal placé | `adminer-plugins.php` et `adminer-plugins/` doivent être à côté du fichier Adminer |

## Voir aussi

- [[01-phpmyadmin|phpMyAdmin]], plus complet pour MariaDB et MySQL.
- [[06-sqlite/01-presentation-utilisation|SQLite]].
