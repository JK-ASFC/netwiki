---
title: Rançongiciel, le premier quart d'heure
description: Premiers gestes face à un rançongiciel, dans l'ordre — couper le réseau sans éteindre, protéger les sauvegardes, garder les preuves, prévenir (17Cyber, plainte sous 72 heures, CNIL), et ce qu'il ne faut surtout pas faire.
tags: [rançongiciel, ransomware, incident, urgence, sauvegarde, isolement, 17cyber, cnil]
icon: siren
source: https://cyber.gouv.fr/sites/default/files/document/rancongiciel_infographie_anssi.pdf
---

Des fichiers ne s'ouvrent plus, leur extension a changé, un message demande de l'argent. Suivez les étapes dans l'ordre. Elles reprennent les consignes de l'[ANSSI](https://cyber.gouv.fr/sites/default/files/document/rancongiciel_infographie_anssi.pdf) et la [liste de contrôle de la CISA](https://www.cisa.gov/stopransomware/ive-been-hit-ransomware).

> [!CAUTION]
> **Ne pas éteindre les machines touchées** : la mémoire contient des traces utiles à l'enquête. **Ne pas payer** : rien ne garantit le retour des données. **Ne rien rebrancher** avant de savoir par où l'attaquant est entré.

## Minutes 0 à 5 : couper le réseau

1. Débrancher le câble réseau des machines touchées et couper leur Wi-Fi. Si possible, les mettre en veille prolongée.
2. Si plusieurs machines sont touchées, couper au niveau du commutateur ou du pare-feu, en commençant par les services les plus importants.
3. Isoler les machines virtuelles en déconnectant leur carte réseau virtuelle, sans les arrêter.

À distance, sur une machine que vous tenez encore :

```powershell Windows : couper toutes les cartes réseau (la session distante se ferme)
Disable-NetAdapter -Name "*" -Confirm:$false
```

```bash Linux : couper une carte réseau
ip -br link
sudo ip link set dev eth0 down
```

Avec Defender for Endpoint, l'action [[09-defender/02-endpoint-exploitation|Isoler l'appareil]] coupe tout sauf le lien avec la console.

## Minutes 5 à 10 : protéger ce qui reste

- [ ] Déconnecter le serveur de sauvegarde et les disques de sauvegarde encore sains
- [ ] Suspendre les tâches de sauvegarde, pour ne pas écraser de bonnes copies par des fichiers chiffrés
- [ ] Couper les accès distants : VPN, Bureau à distance, outils de prise en main
- [ ] Désactiver les comptes utilisés par l'attaquant, sans supprimer quoi que ce soit

Trouver qui écrit sur un serveur de fichiers Windows, puis bloquer son compte :

```powershell
Get-SmbOpenFile | Group-Object ClientComputerName, ClientUserName | Sort-Object Count -Descending | Select-Object -First 10 Count, Name
Disable-ADAccount -Identity alice
```

Sur un serveur Samba, `sudo smbstatus` donne la même information.

## Minutes 10 à 15 : prévenir et noter

1. Ouvrir une main courante sur papier : heure, constat, action, auteur.
2. Prévenir la direction et la sécurité **par téléphone**. L'attaquant lit peut-être la messagerie.
3. Photographier le message de rançon. Garder un fichier chiffré, sans toucher à l'original.
4. Appeler à l'aide : [17Cyber](https://17cyber.gouv.fr) oriente les victimes, jour et nuit.

| Démarche | Délai |
| --- | --- |
| Plainte, si l'on veut être indemnisé par son assurance | **72 heures** à partir du moment où l'on constate le dommage, pour les professionnels ([FAQ du Trésor](https://www.tresor.economie.gouv.fr/Institutionnel/Niveau2/Pages/39db1de3-1230-46a0-8e1b-d38a739e0885/files/9065d98f-099e-4eb4-9ba5-23b68cd50feb)) |
| Notification à la CNIL, si des données personnelles sont touchées | **72 heures** après en avoir pris connaissance, sur le [site de la CNIL](https://www.cnil.fr/fr/services-en-ligne/notifier-une-violation-de-donnees-personnelles) (article 33 du RGPD) |
| Assurance cyber | selon le contrat : le lire maintenant |

## Et ensuite

- Copier la mémoire et les disques d'une machine touchée avant toute réparation.
- Chercher le point d'entrée : comptes inconnus, connexions VPN anormales, outils de prise en main ajoutés, tâches planifiées. [[15-velociraptor-grr/01-presentation-installation|Velociraptor]] et [[14-reponse-incident-cti/01-thehive|TheHive]] aident à conduire l'enquête.
- Réinstaller à partir d'images saines. Nettoyer une machine compromise ne suffit pas.
- Changer les mots de passe, d'abord ceux d'administration. Dans un domaine, renouveler deux fois le [[01-active-directory/09-securite-durcissement|compte krbtgt]].
- Restaurer, en vérifiant que la copie date d'avant l'intrusion et pas seulement d'avant le chiffrement.

## Avant que cela arrive

- [ ] Une sauvegarde hors ligne ou non modifiable, essayée
- [ ] Le plan de reprise imprimé : page **Outils**, « Modèles à imprimer »
- [ ] Les numéros d'urgence sur papier
- [ ] Une [[30-listes-durcissement/03-windows-server|liste de durcissement]] appliquée
