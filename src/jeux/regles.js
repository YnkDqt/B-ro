// Règles résumées avec nos mots, vérifiées le 30/12/2026 dans les documents cités. { but, regles, litiges, sources }
const FFT = 'https://fftarot.fr/assets/documents/ReglementFFT_DonnesLibres.pdf'
export const REGLES = {
  flechettes: {
    but: 'En 501 (ou 301), descendre exactement à zéro avant les autres.',
    regles: [
      ['La distance', 'Centre de la cible à 1,73 m du sol, pied derrière une ligne à 2,37 m de la cible.'],
      ['Une volée', '3 fléchettes chacun son tour. Le petit anneau extérieur double, l’anneau du milieu triple. Bull : 25 autour, 50 au centre.'],
      ['Finir', 'La dernière fléchette doit être dans un double. Le centre (50) compte comme un double.'],
      ['Trop', 'Si tu dépasses, s’il te reste 1, ou si tu tombes à 0 sans double, toute la volée est annulée.'],
      ['Qui commence', 'Une fléchette chacun au centre : la plus proche commence. Le premier lanceur change ensuite à chaque manche.'],
      ['Cricket', 'On joue les 15 à 20 et le bull. Trois touches ferment un numéro (double : 2 touches, triple : 3). Une fois fermé chez toi et ouvert chez un autre, il te rapporte des points. Tu gagnes en ayant tout fermé avec au moins autant de points que les autres.'],
    ],
    litiges: [
      ['La fléchette tombe de la cible', 'Elle compte zéro et ne se rejoue pas. Il faut qu’elle tienne jusqu’à ce qu’on vienne la retirer.'],
      ['Faut-il un double pour commencer ?', 'Non, les points comptent dès la première fléchette.'],
    ],
    sources: [['Règlement de la Fédération mondiale (WDF)', 'https://site.dartswdf.com/wp-content/uploads/2020/05/2018-02-28_WDF_Playing_and_Tournament_Rules_rev20.pdf'], ['Cricket', 'https://en.wikipedia.org/wiki/Cricket_(darts)']],
  },
  babyfoot: {
    but: 'Marquer plus de buts que l’équipe d’en face.',
    regles: [
      ['Le format', 'En bar, on joue souvent en 10. En compétition ITSF « Classique » : 2 manches gagnantes de 5 buts ; à la troisième, 2 buts d’écart, 8 buts au plus.'],
      ['L’engagement', 'Au centre, par l’équipe qui vient d’encaisser. La balle doit toucher deux joueurs avant d’être jouée.'],
      ['La roulette', 'Interdite en « Classique » : la barre ne fait pas un tour complet pour tirer.'],
      ['Le temps', '10 secondes par barre au plus, en « Classique ».'],
      ['Balle sortie', 'Elle repart des arrières de l’équipe qui ne l’a pas sortie.'],
      ['Secouer la table', 'Interdit si ça fait perdre la balle à l’autre.'],
    ],
    litiges: [
      ['Gamelle, pissette, demi, râteau', 'Ce sont surtout des règles de bar, et le règlement consulté n’en parle pas. Décidez une fois pour toutes et écrivez-le dans « Nos règles » plus bas.'],
    ],
    sources: [['Règles « Classique » de l’ITSF', 'https://s3.tablesoccer.org/organization/ITSF/rules/Classic_Rules_2016_fr.pdf']],
  },
  billard: {
    but: 'Au 8 pool anglais (blackball) : rentrer toutes ses billes, puis la noire.',
    regles: [
      ['La casse', 'La noire sur son point, la blanche dans la zone de départ.'],
      ['Les couleurs', 'Elles se décident en rentrant une bille après la casse. Une rouge et une jaune rentrées ensemble ne décident rien.'],
      ['Un coup correct', 'Toucher d’abord une de ses billes, puis rentrer une bille ou toucher une bande.'],
      ['Une faute', 'L’adversaire a deux visites. Il joue la blanche où elle est ou la replace dans la zone de départ.'],
      ['La noire', 'Seulement quand toutes tes billes sont rentrées. Trop tôt, tu perds la partie.'],
    ],
    litiges: [['Peut-on toucher une bille adverse après une faute ?', 'Oui, au premier coup après la faute, on peut toucher n’importe quelle bille. Mais rentrer la noire à ce moment-là fait perdre.']],
    sources: [['Règles du blackball, Decathlon', 'https://conseilsport.decathlon.fr/les-regles-du-blackball-billard-anglais']],
  },
  petanque: {
    but: 'Arriver à 13 points en plaçant ses boules plus près du but.',
    regles: [
      ['Les équipes', 'À 1 ou 2 par équipe : 3 boules chacun. À 3 par équipe : 2 boules chacun.'],
      ['Le but', 'Lancé entre 6 et 10 mètres du cercle.'],
      ['Le cercle', '50 cm s’il est en plastique, de 35 à 50 cm s’il est tracé au sol. Les deux pieds restent dedans.'],
      ['Qui joue', 'L’équipe qui ne tient pas le point joue, jusqu’à le reprendre ou ne plus avoir de boules.'],
      ['La mène', 'Une seule équipe marque : un point par boule mieux placée que la meilleure boule adverse.'],
      ['Le temps', 'Une minute par boule.'],
    ],
    litiges: [
      ['Le but sort du terrain', 'S’il reste des boules aux deux équipes, ou à aucune : mène nulle. S’il en reste à une seule, elle marque autant de points que de boules en main.'],
      ['Deux boules à égalité', 'S’il ne reste de boules à personne : mène nulle. Si les deux équipes en ont, celle qui a joué en dernier rejoue, puis on alterne.'],
    ],
    sources: [['Règlement de la fédération internationale (FIPJP)', 'https://www.fipjp.org/images/pdf/reglementFIPJP.pdf']],
  },
  molkky: {
    but: 'Arriver à 50 points, pile.',
    regles: [
      ['La distance', 'Les quilles sont à 3,50 m environ de la ligne de lancer.'],
      ['Les points', 'Une seule quille tombée : son numéro. Plusieurs : le nombre de quilles tombées.'],
      ['Après le lancer', 'On relève les quilles à l’endroit où elles se sont arrêtées.'],
      ['Plus de 50', 'Tu retombes à 25.'],
      ['Trois ratés', 'Trois lancers de suite sans rien toucher et tu es éliminé.'],
    ],
    litiges: [['La quille est penchée', 'Appuyée sur une autre quille ou sur le bâton, elle ne compte pas. Il faut qu’elle soit au sol.']],
    sources: [['Règles officielles du Mölkky', 'https://molkky.world/download/regles-du-molkky']],
  },
  bowling: {
    but: 'Faire tomber le plus de quilles en 10 carreaux.',
    regles: [
      ['Un carreau', 'Deux boules pour faire tomber les 10 quilles.'],
      ['Strike', 'Tout du premier coup : 10, plus les quilles des deux boules suivantes.'],
      ['Spare', 'Tout en deux boules : 10, plus les quilles de la boule suivante.'],
      ['Le dixième', 'Un strike ou un spare au dernier carreau donne droit à trois boules en tout.'],
      ['Le maximum', '300 points, avec 12 strikes de suite.'],
    ],
    litiges: [['Le pied dépasse la ligne', 'C’est une faute : les quilles de cette boule ne comptent pas.']],
    sources: [['Règles de la fédération internationale (IBF)', 'https://singaporebowling.org.sg/wp-content/uploads/2022/03/IBF-Rules1.pdf']],
  },
  minigolf: {
    but: 'Finir toutes les pistes avec le moins de coups.',
    regles: [
      ['Le maximum', '6 essais par piste. Si la balle n’est toujours pas rentrée, on note 7.'],
      ['Sans ligne sur la piste', 'On rejoue depuis le départ à chaque essai raté.'],
      ['Avec une ligne', 'Si la balle la passe, on rejoue de l’endroit où elle s’est arrêtée. Sinon, du départ.'],
    ],
    litiges: [['La balle sort de la piste', 'Si elle avait bien passé l’obstacle, on la rejoue de l’endroit où elle est sortie.']],
    sources: [['Fiche minigolf, mobilesport.ch', 'https://www.mobilesport.ch/assets/lbwp-cdn/mobilesport/files/2017/09/Minigolf_Protocole_Jeu.pdf']],
  },
  pingpong: {
    but: 'Gagner des manches de 11 points.',
    regles: [
      ['La manche', '11 points, avec 2 points d’écart à partir de 10 partout.'],
      ['Le service', 'Il change tous les 2 points, puis à chaque point à partir de 10 partout.'],
      ['Servir', 'Balle posée sur la main ouverte, lancée d’au moins 16 cm. Elle rebondit chez toi, puis chez l’autre.'],
      ['Les côtés', 'On change à chaque manche, et à 5 points dans la dernière manche possible.'],
      ['En double', 'Chacun frappe à son tour, dans l’ordre.'],
    ],
    litiges: [
      ['Le service touche le filet', 'S’il retombe bien de l’autre côté, on le rejoue, autant de fois qu’il faut. Pendant l’échange, le filet ne change rien : on continue.'],
      ['Belle en 21 points ?', 'C’est l’ancienne règle : c’est 11 aujourd’hui.'],
    ],
    sources: [['Lois du tennis de table (ITTF)', 'https://swisstabletennis.ch/wp-content/uploads/2025/02/Lois-du-tennis-de-table.pdf']],
  },
  badminton: {
    but: 'Gagner deux sets.',
    regles: [
      ['Nouveau comptage', 'À partir du 4 janvier 2027, la fédération internationale passe aux sets de 15 points. Les 21 points restent possibles en club.'],
      ['En 15', '2 points d’écart à partir de 14 partout, 21 points au plus.'],
      ['En 21', '2 points d’écart à partir de 20 partout, 30 points au plus.'],
      ['Le service', 'Celui qui gagne l’échange marque et sert.'],
      ['Les côtés', 'On change à chaque set, et au troisième à 8 points (11 points en 21).'],
    ],
    litiges: [['Qui sert au set suivant ?', 'Celui qui vient de gagner le set.']],
    sources: [['Le passage à 3 sets de 15 (BWF)', 'https://bwfbadminton.com/news-single/2026/04/26/key-changes-under-the-3x15-scoring-system']],
  },
  tennis: {
    but: 'Gagner deux sets.',
    regles: [
      ['Un jeu', '15, 30, 40, jeu. À 40 partout, il faut deux points de suite.'],
      ['Un set', '6 jeux avec 2 d’écart. À 6 partout, jeu décisif : 7 points, 2 d’écart.'],
      ['Le service', 'En diagonale, deux essais. On commence à droite, puis on alterne.'],
      ['Les côtés', 'On change après chaque nombre impair de jeux, et tous les 6 points dans le jeu décisif.'],
      ['Point décisif', 'Variante : à 40 partout, un seul point. Celui qui reçoit choisit son côté.'],
    ],
    litiges: [
      ['La balle touche la ligne', 'Elle est bonne.'],
      ['Le service touche le filet', 'S’il retombe dans le bon carré, on le rejoue.'],
    ],
    sources: [['Règles du tennis 2026 (ITF)', 'https://www.world.tennis/media/7222/2026-rules-of-tennis-french.pdf']],
  },
  padel: {
    but: 'Gagner deux sets, à deux contre deux.',
    regles: [
      ['Les points', 'Comme au tennis : 15, 30, 40, jeu. Set à 6 jeux, jeu décisif à 6 partout.'],
      ['À 40 partout', 'Avantage, ou point décisif (« point en or ») : celles et ceux qui reçoivent choisissent le côté.'],
      ['Le service', 'On fait rebondir la balle, puis on frappe à hauteur de taille au plus, en diagonale. Deux essais.'],
      ['Les vitres', 'La balle doit rebondir au sol avant de toucher la vitre ou le grillage d’en face.'],
      ['On perd le point', 'Si la balle rebondit deux fois, si on touche le filet, ou si la balle nous touche.'],
    ],
    litiges: [
      ['Le service rebondit puis touche le grillage', 'C’est une faute. S’il touche la vitre, il est bon.'],
      ['Puis-je jouer avec ma propre vitre ?', 'La balle adverse peut y rebondir après le sol, et tu la reprends ensuite.'],
    ],
    sources: [['Règles du padel (FIP)', 'https://www.padelfip.com/wp-content/uploads/2025/12/FIP_Rules-of-Padel.pdf']],
  },
  belote: {
    but: 'À deux contre deux, arriver au total choisi, souvent 1000 points.',
    regles: [
      ['La donne', '5 cartes chacun, une carte retournée. Celui qui prend reçoit 2 cartes de plus, les autres 3.'],
      ['À l’atout', 'Valet 20, 9 : 14, as 11, 10 : 10, roi 4, dame 3.'],
      ['Sans atout', 'As 11, 10 : 10, roi 4, dame 3, valet 2.'],
      ['Le total', '162 points par donne, avec 10 pour le dernier pli (« dix de der »).'],
      ['Le contrat', 'L’équipe qui prend doit faire plus que l’autre, soit 82 points sans annonce. Sinon elle est dedans : 162 pour l’autre.'],
      ['Belote et rebelote', 'Roi et dame d’atout dans la même main : 20 points, qu’on garde même dedans.'],
      ['Jouer', 'On fournit la couleur, sinon on coupe. À l’atout, on monte si on peut.'],
    ],
    litiges: [
      ['Mon partenaire est maître, dois-je couper ?', 'Non, tu peux te défausser.'],
      ['81 partout', 'C’est un litige. L’usage le plus courant : la défense marque ses points, et ceux de l’attaque vont à qui gagne la donne suivante. Le compteur fait comme ça.'],
      ['Capot', 'Tous les plis : le compteur donne 252 points (certaines notices disent 250).'],
    ],
    sources: [['Notice de la belote, Cartamundi', 'https://cartamundi.fr/app/uploads/2018/06/729710_notice_belote-1.pdf']],
  },
  tarot: {
    but: 'Celui qui prend doit faire assez de points, seul contre les autres.',
    regles: [
      ['Les points à faire', 'Sans bout : 56. Un bout : 51. Deux bouts : 41. Trois bouts : 36.'],
      ['Les bouts', 'Le 1 d’atout (le petit), le 21 et l’excuse.'],
      ['Les cartes', 'Bout et roi 4,5, dame 3,5, cavalier 2,5, valet 1,5, les autres 0,5. Total : 91.'],
      ['La marque', '25, plus l’écart avec le contrat, multiplié : petite 1, garde 2, garde sans 4, garde contre 6.'],
      ['Petit au bout', '10 points, multipliés comme le contrat, pour le camp qui gagne le dernier pli avec le petit.'],
      ['Poignée à 4', '10 atouts : 20 points. 13 atouts : 30. 15 atouts : 40. À 3, il faut 13, 15 ou 18 atouts. À 5 : 8, 10 ou 13.'],
      ['Jouer', 'On fournit la couleur, sinon on coupe. À l’atout, on monte toujours si on peut.'],
    ],
    litiges: [
      ['Mon partenaire a mis un gros atout, dois-je monter ?', 'Oui, même sur un partenaire.'],
      ['L’excuse au dernier pli', 'Elle ne doit pas s’y jouer, sauf en cas de chelem.'],
      ['À 5, comment on partage ?', 'Deux tiers pour celui qui prend, un tiers pour la personne appelée.'],
    ],
    sources: [['Règlement de la Fédération Française de Tarot', FFT]],
  },
  uno: {
    but: 'Poser toutes ses cartes. En points : le premier à 500.',
    regles: [
      ['Au départ', '7 cartes chacun.'],
      ['Poser', 'Même couleur, même chiffre ou même symbole. Sinon on pioche une carte, qu’on peut poser tout de suite si elle va.'],
      ['Uno !', 'À dire quand il te reste une carte. Si quelqu’un te devance, tu pioches 2 cartes.'],
      ['Les points', 'Le gagnant de la manche prend les cartes des autres : chiffres à leur valeur, +2, inversion et passe 20, jokers 50.'],
    ],
    litiges: [
      ['Peut-on empiler les +2 ?', 'La règle de Mattel ne le prévoit pas : tu pioches et tu passes ton tour.'],
      ['Quand poser un +4 ?', 'Seulement si tu n’as pas la couleur demandée. En cas de contestation, si tu l’avais, c’est toi qui pioches 4. Sinon la personne qui conteste en pioche 6.'],
    ],
    sources: [['Notice Mattel', 'https://service.mattel.com//instruction_sheets/HPW21-FR.pdf']],
  },
  skyjo: {
    but: 'Avoir le moins de points quand quelqu’un arrive à 100.',
    regles: [
      ['Au départ', '12 cartes cachées, en 4 colonnes de 3. On en retourne deux. Le plus gros total commence.'],
      ['Ton tour', 'Prends la carte de la défausse et échange-la, ou pioche. Si tu ne gardes pas la carte piochée, retourne une des tiennes.'],
      ['Colonne', 'Trois cartes identiques dans une colonne : elles partent toutes les trois.'],
      ['Fin de manche', 'Quand quelqu’un a tout retourné, les autres jouent encore un tour.'],
    ],
    litiges: [['Celui qui ferme n’a pas le plus petit score', 'Ses points sont doublés, même en cas d’égalité. Pas de doublement si son total est négatif ou nul.']],
    sources: [['Règle du Skyjo, Magilano', 'https://cdn.shopify.com/s/files/1/0354/4137/7413/files/skyjo-regle-du-jeu.pdf']],
  },
  sixquiprend: {
    but: 'Avoir le moins de têtes de bœuf quand quelqu’un dépasse 66.',
    regles: [
      ['Au départ', '10 cartes chacun, 4 cartes au centre pour lancer 4 rangées.'],
      ['Jouer', 'Tout le monde choisit une carte cachée, puis on les pose de la plus petite à la plus grande.'],
      ['Où ça va', 'Au bout de la rangée dont la dernière carte est juste en dessous.'],
      ['La sixième', 'Elle ramasse les 5 autres et recommence la rangée.'],
      ['Les têtes', 'Carte simple 1, multiple de 5 : 2, multiple de 10 : 3, doublet (11, 22…) : 5, le 55 : 7.'],
    ],
    litiges: [['Ma carte est plus petite que toutes les rangées', 'Tu ramasses la rangée de ton choix, et ta carte prend sa place.']],
    sources: [['Règle du 6 qui prend, Gigamic', 'https://cdn.shopify.com/s/files/1/0354/4137/7413/files/6-qui-prend-regle-de-jeu.pdf']],
  },
  yams: {
    but: 'Remplir ses 13 cases avec le plus gros total.',
    regles: [
      ['Ton tour', '3 lancers au plus, en gardant les dés que tu veux. Puis tu remplis une case, même avec un zéro.'],
      ['En haut', 'La somme des dés du numéro. À partir de 63, 35 points de bonus.'],
      ['Brelan et carré', 'La somme des dés identiques, trois ou quatre.'],
      ['Les fixes', 'Full 25, petite suite (4 dés) 30, grande suite (5 dés) 40, yams 50.'],
      ['Chance', 'La somme des 5 dés, quels qu’ils soient.'],
    ],
    litiges: [
      ['Un deuxième yams', '100 points de plus si la case yams vaut déjà 50. On remplit aussi une autre case.'],
      ['Brelan : 3 dés ou les 5 ?', 'En yams français, les 3 dés. Le Yahtzee américain compte les 5 : à vous de choisir, et de l’écrire dans « Nos règles ».'],
    ],
    sources: [['Règles du yams', 'https://www.regles-du-jeu.net/regles-du-yams/']],
  },
  monopoly: {
    but: 'Être la dernière personne à ne pas avoir fait faillite.',
    regles: [
      ['Au départ', '1500 chacun, et 200 à chaque passage par la case Départ.'],
      ['Acheter', 'Tu tombes sur un terrain libre : tu l’achètes, ou la banque le vend aux enchères. Tout le monde peut enchérir.'],
      ['Le loyer', 'À réclamer avant que la personne suivante lance les dés, sinon c’est perdu.'],
      ['Construire', 'Il faut toute la couleur, et construire également sur chaque terrain.'],
      ['La prison', 'Tu sors en payant 50, avec une carte, ou avec un double en trois tours au plus.'],
      ['Faillite', 'Tout va à la personne à qui tu dois, ou à la banque qui vend aux enchères.'],
    ],
    litiges: [
      ['L’argent du parc gratuit', 'Il n’existe pas dans la règle : on s’y repose, c’est tout.'],
      ['Touche-t-on ses loyers en prison ?', 'Oui.'],
    ],
    sources: [['Règle d’une édition officielle, Winning Moves', 'https://winningmoves.de/media/fb/0a/a3/1777894032/FR(FR-NL)_Rules-431.8x254mm_WorldFootballStars_2025_MONOPOLY_2.pdf']],
  },
  mariokart: {
    but: 'Avoir le plus de points à la fin des courses.',
    regles: [['Les points à 12', '15, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2 et 1 point, du premier au douzième.'], ['Une coupe', '4 courses.']],
    litiges: [],
    sources: [['Barème de Mario Kart 8', 'https://www.mariowiki.com/MK8']],
  },
}
