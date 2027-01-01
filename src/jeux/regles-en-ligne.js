// Règles des jeux en ligne qui suivent une compétition, avec nos mots, vérifiées le 01/01/2027 dans les pages citées. Elles changent d'une saison à l'autre. { but, regles, litiges, sources }
export const REGLES_EN_LIGNE = {
  cde: {
    but: 'Monter l’équipe de Ligue 1 qui marque le plus de points sur la saison.',
    regles: [
      ['L’équipe', 'Onze titulaires et jusqu’à cinq remplaçants à chaque journée, payés avec un budget en étoiles.'],
      ['Le capitaine', 'Ses points comptent double.'],
      ['Ligue classique', 'Tout le monde peut prendre les mêmes joueurs. C’est aussi le mode du classement général.'],
      ['Ligue originale', 'En ligue privée, à dix au plus : un footballeur n’appartient qu’à un seul manager, et on se les dispute sur un marché des transferts.'],
    ],
    litiges: [],
    sources: [['Le Championnat des Étoiles, App Store', 'https://apps.apple.com/fr/app/le-championnat-des-etoiles/id580529927']],
  },
  mpp: {
    but: 'Marquer le plus de points en devinant les scores d’une compétition.',
    regles: [
      ['Bon résultat', 'Victoire, nul ou défaite : tu gagnes les points de la cote affichée. Raté, zéro.'],
      ['Score exact', 'De 20 à 100 points de plus, selon le nombre de joueurs qui l’avaient trouvé.'],
      ['Le X2', 'Au Mondial 2026 : une seule fois dans la compétition, il double les points d’un prono réussi.'],
      ['Matchs à élimination', 'Au Mondial 2026 : le prono porte sur 120 minutes, sans les tirs au but.'],
      ['Entre potes', 'Une ligue privée, sans limite de joueurs, avec un code ou un lien.'],
    ],
    litiges: [],
    sources: [['Les règles du Mondial 2026, Ligue 1', 'https://ligue1.com/fr/articles/l1_article_5224-mpp-mondial-tout-savoir-sur-les-regles-26']],
  },
  mpg: {
    but: 'Gagner le mini-championnat de votre ligue, avec des vrais joueurs achetés aux enchères.',
    regles: [
      ['La ligue', '2, 4, 6, 8 ou 10 équipes, en aller-retour. Ligue Express : une seule rencontre.'],
      ['Le mercato', '500 millions et 18 joueurs au moins. Enchères secrètes, le plus offrant gagne. À égalité, le premier à avoir validé.'],
      ['Les buts', 'Les vrais buts comptent. Un joueur bien noté qui n’a pas marqué peut en donner un s’il passe les lignes adverses, puis le gardien.'],
    ],
    litiges: [],
    sources: [['Les règles de MPG, Ligue 1', 'https://ligue1.com/fr/articles/l1_article_443-']],
  },
  fantasyligue1: {
    but: 'Aligner les joueurs les mieux notés de la journée de Ligue 1.',
    regles: [
      ['L’équipe', '200 millions à chaque journée, onze titulaires, un remplaçant au plus par ligne, trois joueurs au plus d’un même club.'],
      ['Les points', 'Chaque titulaire est noté sur 10. Un titulaire qui ne joue pas vaut zéro. Le capitaine prend 5 % de plus.'],
      ['Oubli', 'Ta dernière équipe est reprise, sans capitaine ni remplaçants, avec 10 % en moins.'],
    ],
    litiges: [],
    sources: [['Règles du jeu, Ligue 1', 'https://ligue1.com/fr/fantasy/rules']],
  },
  fpl: {
    but: 'Marquer le plus de points avec ton équipe de Premier League.',
    regles: [
      ['L’équipe', '100 millions pour 2 gardiens, 5 défenseurs, 5 milieux et 3 attaquants. Trois joueurs au plus d’un même club.'],
      ['Le capitaine', 'Ses points comptent double. S’il ne joue pas, c’est le vice-capitaine.'],
      ['Les transferts', 'Un gratuit par journée, 4 points de moins pour chaque transfert en plus.'],
      ['Entre potes', 'Une ligue privée, sans limite d’équipes.'],
    ],
    litiges: [],
    sources: [['How to play FPL, Premier League', 'https://www.premierleague.com/news/1252542']],
  },
}
