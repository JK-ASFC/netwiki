// Modèles de documents à imprimer ou à remplir dans le wiki. Écrits en Markdown : la même source sert aux deux.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

const lignes = (n, colonnes) => Array.from({ length: n }, () => `|${'   |'.repeat(colonnes)}`).join('\n');
const table = (tetes, n, premieres = []) =>
  [`| ${tetes.join(' | ')} |`, `|${' --- |'.repeat(tetes.length)}`, ...premieres.map((p) => `| ${[...p, ...Array(tetes.length - p.length).fill(' ')].join(' | ')} |`), lignes(n, tetes.length)].filter(Boolean).join('\n');

export const MODELES = [
  {
    id: 'sauvegarde',
    titre: 'Plan de sauvegarde',
    desc: 'Quoi, où, quand, pendant combien de temps, et la preuve que la restauration marche.',
    icone: 'archive',
    corps: () => `## 1. Ce qui est sauvegardé

Une ligne par serveur, base, partage ou équipement réseau. Le RPO est la quantité de données que l'on accepte de perdre, le RTO la durée d'arrêt acceptée.

${table(['Élément', 'Données et chemins', 'Responsable', 'RPO', 'RTO'], 10)}

## 2. Ce qui n'est pas sauvegardé, et pourquoi

${table(['Élément', 'Raison', 'Accepté par'], 4)}

## 3. Tâches de sauvegarde

${table(['Élément', 'Outil', 'Type', 'Jours et heure', 'Destination', 'Durée de conservation'], 10)}

## 4. Copies

- [ ] Au moins trois exemplaires des données, l'original compris
- [ ] Sur deux supports différents
- [ ] Une copie hors du site
- [ ] Une copie hors ligne ou non modifiable, hors de portée d'un administrateur compromis
- [ ] Les sauvegardes sont chiffrées
- [ ] La clé de chiffrement est gardée ailleurs que sur les serveurs sauvegardés
- [ ] Le serveur de sauvegarde n'utilise pas les comptes du domaine

Emplacement de la copie hors site :

Emplacement de la clé, et personnes qui y ont accès :

## 5. Surveillance

- [ ] Une tâche en échec prévient quelqu'un
- [ ] Une tâche qui ne s'est pas lancée prévient aussi
- [ ] L'espace libre de la destination est surveillé

${table(['Qui est prévenu', 'Par quel moyen', 'Délai de réaction'], 3)}

## 6. Tests de restauration

Une sauvegarde jamais restaurée n'est pas une sauvegarde. Chaque ligne est un essai réel.

${table(['Date', 'Élément restauré', 'Durée', 'Données complètes ?', 'Fait par', 'Remarques'], 8)}

## 7. Suivi du document

${table(['Date', 'Changement', 'Auteur'], 4)}`,
  },
  {
    id: 'reprise',
    titre: 'Plan de reprise',
    desc: 'Qui décide, qui appeler et dans quel ordre redémarrer après un sinistre.',
    icone: 'life-buoy',
    corps: () => `> Garder un exemplaire imprimé hors du site : le jour du sinistre, le wiki et le réseau peuvent être arrêtés.

## 1. Déclenchement

${table(['Situation', 'Qui décide', 'Remplaçant'], 1, [['Salle serveurs inutilisable'], ['Rançongiciel ou intrusion'], ['Panne électrique longue'], ['Perte du lien Internet'], ['Perte du stockage']])}

Date et heure du déclenchement :

Décidé par :

## 2. Personnes à joindre

${table(['Rôle', 'Nom', 'Téléphone', 'Remplaçant et téléphone'], 3, [['Direction'], ['Responsable informatique'], ['Sécurité'], ['Communication'], ['Fournisseur d’accès'], ['Hébergeur ou infogérant'], ['Assurance'], ['Support du matériel']])}

## 3. Ce qu'il faut avoir sous la main

- [ ] Coffre des mots de passe et sa clé, accessibles sans le réseau
- [ ] Emplacement des sauvegardes et clé de déchiffrement
- [ ] Schéma du réseau et plan d'adressage
- [ ] Configurations des équipements réseau
- [ ] Supports d'installation et licences
- [ ] Contrats de support et numéros de client

Emplacement de ces éléments :

## 4. Ordre de redémarrage

Chaque service attend ceux dont il dépend. Un service n'est coché qu'après un essai par un utilisateur.

${table(['Ordre', 'Service', 'Dépend de', 'RTO', 'Heure de remise en route', 'Vérifié par'], 7, [['1', 'Électricité, réseau, pare-feu'], ['2', 'Heure, DNS, DHCP'], ['3', 'Annuaire et authentification'], ['4', 'Stockage et sauvegarde'], ['5', 'Bases de données']])}

## 5. Procédure d'un service

À recopier pour chaque service.

Service :

${table(['Étape', 'Action', 'Résultat attendu', 'Fait'], 8)}

## 6. Pendant la reprise

${table(['Heure', 'Événement ou décision', 'Par'], 12)}

## 7. Retour à la normale

- [ ] Les données saisies pendant la panne sont reportées
- [ ] Les accès ouverts en urgence sont refermés
- [ ] Les mots de passe utilisés pendant la crise sont changés
- [ ] Les sauvegardes tournent de nouveau, et une restauration a été essayée
- [ ] Un bilan est écrit : ce qui a marché, ce qui a manqué

## 8. Exercices

${table(['Date', 'Scénario', 'Durée réelle', 'Écarts constatés', 'Corrigé le'], 5)}`,
  },
  {
    id: 'recette',
    titre: 'Fiche de recette',
    desc: 'Les essais à passer avant une mise en production, avec la décision et les signatures.',
    icone: 'clipboard-check',
    corps: () => `## 1. Ce qui est livré

Service ou changement :

Version :

Environnement (adresses, serveurs) :

## 2. Avant de commencer

- [ ] Les critères d'acceptation sont écrits et connus de tous
- [ ] La sauvegarde a été faite et essayée
- [ ] Le retour arrière est décrit, avec sa durée
- [ ] Les utilisateurs concernés sont prévenus

## 3. Essais

${table(['N°', 'Action', 'Résultat attendu', 'Résultat obtenu', 'Conforme'], 10)}

## 4. Exploitation

- [ ] Le service redémarre seul après un arrêt de la machine
- [ ] La panne d'un élément a été essayée
- [ ] La supervision voit le service, et l'alerte a été reçue
- [ ] Les journaux sont collectés
- [ ] La sauvegarde du nouveau service est en place, et une restauration a été essayée
- [ ] Les comptes et mots de passe par défaut sont supprimés
- [ ] Les flux ouverts dans le pare-feu sont les seuls nécessaires
- [ ] La documentation est à jour

## 5. Réserves

${table(['N°', 'Réserve', 'Bloquante ?', 'Responsable', 'Échéance', 'Levée le'], 6)}

## 6. Décision

- [ ] Accepté
- [ ] Accepté avec réserves
- [ ] Refusé

${table(['Rôle', 'Nom', 'Date', 'Signature'], 0, [['Demandeur'], ['Réalisateur'], ['Exploitation']])}`,
  },
];

export const modele = (id) => MODELES.find((m) => m.id === id) || MODELES[0];

/** Texte sur une ligne, sans caractère qui casserait le tableau d'en-tête. */
const propre = (t) => String(t || '').replace(/[|\r\n<>]/g, ' ').trim();

/** Document complet : tableau d'identification, puis le corps. */
export function documentModele(m, { organisation, redacteur, date } = {}) {
  return `| Organisation ou site | Rédigé par | Date | Version |\n| --- | --- | --- | --- |\n| ${propre(organisation) || ' '} | ${propre(redacteur) || ' '} | ${propre(date) || ' '} |   |\n\n${m.corps()}\n`;
}
