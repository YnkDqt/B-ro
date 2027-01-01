// La fiche courte de chaque jeu : combien de joueurs, combien de temps, trois étapes avec nos mots. Pur et testé.
// Les jeux qui ont aussi des règles détaillées et sourcées (regles.js) y gardent leur but ; les autres le disent ici.
const f = (min, max, minutes, etapes, but) => ({ min, max, minutes, etapes, ...(but && { but }) })

/** minutes : durée habituelle, null si c'est libre, 'saison' pour un jeu qui suit une compétition. */
export const FICHES = {
  // Cartes et société
  belote: f(4, 4, 45, ['Huit cartes chacun, en équipes de deux. On choisit un atout.', 'Fournis la couleur demandée, sinon coupe à l’atout.', 'L’équipe qui a pris doit faire plus de points que l’autre.']),
  tarot: f(3, 5, 60, ['On annonce : le plus gourmand joue seul contre les autres.', 'Il prend le chien, puis met des cartes de côté.', 'Moins il a de bouts, plus il lui faut de points.']),
  uno: f(2, 10, 20, ['Pose une carte de la même couleur ou du même symbole.', 'Rien à poser : tu pioches.', 'Une seule carte en main : dis « Uno » avant les autres.']),
  skyjo: f(2, 8, 40, ['Douze cartes devant toi, face cachée. Tu en retournes deux.', 'À ton tour, prends une carte et échange-la, ou retournes-en une.', 'Trois cartes pareilles en colonne disparaissent. Le moins de points gagne.']),
  sixquiprend: f(2, 10, 45, ['Chacun choisit une carte en secret, tout le monde révèle.', 'On range les cartes de la plus petite à la plus grande.', 'La sixième carte d’une ligne ramasse tout.']),
  septwonders: f(3, 7, 30, ['Choisis une carte de ta main, puis passe le reste à ton voisin.', 'Construis la carte, une étape de ta merveille, ou vends-la pour 3 pièces.', 'Après chaque âge, compare ton armée à celles de tes deux voisins.']),
  citadelles: f(2, 7, 60, ['Chaque manche, choisis un personnage en secret. Son pouvoir est à toi.', 'À l’appel de ton personnage : deux pièces d’or ou une carte, puis construis.', 'Une ville est complète : on finit la manche et on compte.']),
  pilipili: f(2, 8, 20, ['Regarde tes cartes et annonce combien de plis tu vas faire.', 'Chacun pose une carte, la plus forte prend le pli.', 'Un pili par pli d’écart avec ton annonce.']),
  ttmc: f(2, 16, 60, ['On t’annonce un sujet : tu te mets combien, de 1 à 10 ?', 'Plus tu te mets haut, plus la question est dure.', 'Bonne réponse : tu avances d’autant de cases. Sinon, tu restes là.']),
  timebomb: f(4, 8, 20, ['Chacun a un rôle secret, et des câbles posés face cachée devant lui.', 'Parle, bluffe, puis coupe un câble chez quelqu’un d’autre.', 'Celui chez qui on vient de couper coupe le suivant.']),
  hit: f(2, 5, 15, ['Retourne des cartes une par une, et arrête-toi quand tu veux.', 'Une valeur déjà visible chez un autre : tu lui voles ses cartes.', 'Une valeur que tu as déjà devant toi peut te faire tout perdre.']),
  yams: f(1, 8, 30, ['Trois lancers par tour, tu gardes les dés que tu veux.', 'Inscris le résultat dans une case, ou barre-en une.', 'Feuille remplie : le plus gros total gagne.']),
  monopoly: f(2, 8, 120, ['Lance les dés, avance, achète la rue si elle est libre.', 'Qui tombe chez toi te paie un loyer. Toute une couleur : tu construis.', 'Plus d’argent : tu sors. Vous pouvez aussi vous arrêter à plusieurs vainqueurs.']),
  poker: f(2, 9, 120, ['Deux cartes cachées chacun, cinq cartes communes au milieu.', 'À chaque étape : tu suis, tu relances ou tu te couches.', 'La meilleure main de cinq cartes prend les jetons.'], 'Rafler tous les jetons de la table. Sans argent, évidemment.'),
  president: f(3, 8, 15, ['Pose une carte, ou plusieurs pareilles, toujours plus fortes.', 'Tu ne peux pas ou tu ne veux pas : tu passes.', 'Le premier devient président, le dernier lui donne ses meilleures cartes.'], 'Se débarrasser de ses cartes avant les autres.'),
  rami: f(2, 6, 45, ['Pioche une carte, jettes-en une.', 'Pose des suites d’une même couleur ou des cartes de même valeur.', 'Quelqu’un a tout posé : les autres comptent ce qui leur reste en main.'], 'Poser toutes ses cartes en combinaisons.'),
  loupgarou: f(8, 18, 40, ['La nuit, les loups choisissent une victime.', 'Le jour, le village vote pour éliminer un suspect.', 'Le dernier camp en vie gagne.'], 'Le village cherche les loups. Les loups mangent le village.'),
  timesup: f(4, 12, 45, ['Première manche : tu parles librement.', 'Deuxième manche : un seul mot.', 'Troisième manche : tu mimes.'], 'Faire deviner les mêmes noms trois fois, avec de moins en moins de mots.'),
  perudo: f(2, 6, 30, ['Chacun lance ses dés et les regarde en cachette.', 'Annonce combien de dés d’une valeur il y a sur toute la table, toujours plus.', 'Tu n’y crois pas ? On soulève. Qui a tort perd un dé.'], 'Bluffer sur les dés des autres, et rester le dernier à en avoir.'),
  cluedo: f(2, 6, 60, ['Déplace-toi de pièce en pièce.', 'Propose un suspect, une arme et la pièce où tu es : on te montre une carte pour te contredire.', 'Sûr de toi ? Accuse. Si tu te trompes, c’est fini pour toi.'], 'Trouver qui, avec quoi et dans quelle pièce.'),
  risk: f(2, 6, 180, ['Place tes renforts selon tes territoires.', 'Attaque un voisin aux dés : à égalité, le défenseur gagne.', 'Déplace tes troupes, puis passe la main.'], 'Conquérir le monde, ou remplir sa mission secrète.'),
  catan: f(3, 4, 90, ['Les dés disent quels terrains rapportent.', 'Échange tes ressources avec les autres.', 'Construis routes, colonies et villes. Premier à 10 points.'], 'Être le premier à développer son île.'),
  dixit: f(3, 6, 30, ['Le conteur pose une carte cachée et dit une phrase.', 'Les autres posent la carte qui colle le mieux, puis tout le monde vote.', 'Si tous trouvent, ou personne, le conteur ne marque rien.'], 'Faire deviner son image, mais pas à tout le monde.'),
  codenames: f(4, 8, 20, ['Deux équipes, un maître-espion chacune.', 'Il donne un mot et un nombre : son équipe cherche les mots liés.', 'Toucher l’assassin fait perdre tout de suite.'], 'Retrouver tous les mots de son équipe avant l’autre.'),
  trivial: f(2, 6, 90, ['Lance le dé, avance, réponds à la question.', 'Bonne réponse : tu rejoues. Sur une case spéciale, tu gagnes un camembert.', 'Les six couleurs réunies, file au centre pour la dernière question.'], 'Réunir les six camemberts, puis répondre à la dernière question.'),
  scrabble: f(2, 4, 90, ['Sept lettres chacun. Pose un mot relié aux autres.', 'Compte les lettres et les cases bonus, puis repioche.', 'Tes sept lettres d’un coup : 50 points de plus.'], 'Marquer le plus de points avec ses mots.'),
  echecs: f(2, 2, null, ['Les blancs commencent, un coup chacun.', 'Ton roi est attaqué : tu dois le mettre à l’abri.', 'Plus aucun coup possible sans être en échec : c’est nul.'], 'Mettre le roi adverse échec et mat.'),
  dames: f(2, 2, 30, ['Les pions avancent en diagonale, d’une case.', 'Prendre est obligatoire, et on prend le plus possible.', 'Au bout du plateau, ton pion devient une dame.'], 'Prendre ou bloquer tous les pions adverses.'),
  millebornes: f(2, 8, 45, ['Pioche une carte, joues-en une.', 'Il te faut un feu vert pour rouler. Freine les autres : panne, crevaison, accident.', 'Une botte te protège pour toute la manche.'], 'Parcourir 1000 km pile avant les autres.'),
  aventuriers: f(2, 5, 60, ['À ton tour : pioche des wagons, prends une route ou des objectifs.', 'Une route demande autant de cartes de la même couleur que de cases.', 'Un objectif raté retire ses points.'], 'Relier ses villes avant que les routes soient prises.'),
  dobble: f(2, 8, 10, ['Deux cartes ont toujours un seul symbole en commun.', 'Trouve-le et crie son nom avant les autres.', 'Selon la variante, tu gagnes la carte ou tu t’en débarrasses.'], 'Être le plus rapide à voir le symbole commun.'),
  junglespeed: f(2, 10, 15, ['Chacun retourne une carte à son tour.', 'Même dessin qu’un autre : attrapez le totem, d’une seule main.', 'Le perdant ramasse les cartes. Totem tombé : c’est pour toi.'], 'Se débarrasser de ses cartes en attrapant le totem.'),
  // Au bar
  flechettes: f(1, 8, 20, ['Trois fléchettes par tour, on soustrait le total.', 'Pour finir, il faut un double.', 'Si tu dépasses, ton tour ne compte pas.']),
  babyfoot: f(2, 4, 10, ['À un ou deux par équipe.', 'Pas de roulette : la barre ne fait pas un tour complet.', 'Qui encaisse remet la balle en jeu.']),
  billard: f(2, 4, 20, ['La première bille rentrée après la casse donne ta couleur.', 'Tant que tu en rentres, tu rejoues.', 'La noire en dernier. Trop tôt, tu perds.']),
  bowling: f(1, 8, 60, ['Dix tours, deux lancers chacun.', 'Tout au premier lancer : strike. Au deuxième : spare.', 'Ils rapportent en plus les quilles des lancers suivants.']),
  flipper: f(1, 4, 10, ['Chacun son tour, une balle à la fois.', 'Secouer un peu, oui. Trop, c’est « tilt » et la balle est perdue.', 'Toutes les balles jouées, le plus gros score gagne.'], 'Faire le plus gros score.'),
  palet: f(2, 4, 20, ['Le premier lance le maître, le petit palet, sur la planche.', 'L’équipe la plus loin du maître joue.', 'Un point par palet mieux placé. On joue souvent en 12.'], 'Poser ses palets plus près du maître que les autres.'),
  quatrevingtun: f(2, 8, 15, ['Trois dés, trois lancers au plus, tu gardes ceux que tu veux.', 'Le premier fixe le nombre de lancers pour les autres.', 'La plus faible combinaison prend des jetons. Rien ne bat 4, 2 et 1.'], 'Se débarrasser de ses jetons grâce aux bonnes combinaisons.'),
  beerpong: f(2, 4, 15, ['Dix gobelets en triangle de chaque côté de la table.', 'Lance la balle : dedans, le gobelet sort du jeu.', 'L’équipe qui n’a plus de gobelets perd. L’eau marche très bien aussi.'], 'Vider la table d’en face avant la sienne.'),
  airhockey: f(2, 2, 5, ['Chacun son camp, on ne passe pas la ligne du milieu.', 'Qui encaisse récupère le palet.', 'On joue souvent en 7.'], 'Mettre le palet dans le but d’en face.'),
  brasdefer: f(2, 2, 2, ['Coudes sur la table, mains serrées, épaules droites.', 'Au signal, on pousse. Le coude ne décolle pas.', 'En deux manches gagnantes, puis l’autre bras pour la revanche.'], 'Coucher la main de l’autre.'),
  // Dehors
  course: f(2, 20, null, ['Choisissez un parcours, et vérifiez que tout le monde le connaît.', 'Tout le monde part en même temps, ou chacun note sa montre.', 'Le temps le plus court gagne.'], 'Arriver avant les autres.'),
  relais: f(4, 12, null, ['Deux équipes, et un ordre de passage dans chacune.', 'Le suivant part quand il a le témoin, ou qu’on lui tape dans la main.', 'Le temps s’arrête au dernier relayeur.'], 'Faire passer le témoin jusqu’au bout avant l’autre équipe.'),
  velo: f(2, 20, null, ['Choisissez un parcours, et respectez le code de la route.', 'Partez ensemble, ou l’un après l’autre avec sa montre.', 'Le temps le plus court gagne. Le casque est obligatoire entre nous.'], 'Boucler le parcours avant les autres.'),
  natation: f(2, 20, null, ['Fixez la distance et la nage.', 'Départ au même signal. On touche le bord à chaque longueur.', 'Le temps le plus court gagne. Jamais seul en eau libre.'], 'Nager la distance le plus vite.'),
  orientation: f(2, 16, null, ['Cachez des balises et donnez la même carte à tous.', 'Retrouve-les dans l’ordre, et garde une preuve de chacune : une photo suffit.', 'Une balise oubliée : ton temps ne compte pas.'], 'Trouver toutes les balises et revenir le premier.'),
  petanque: f(2, 6, 45, ['Lance le cochonnet entre 6 et 10 m.', 'L’équipe la plus loin rejoue.', 'Un point par boule mieux placée. Premier à 13.']),
  molkky: f(2, 8, 30, ['Une seule quille tombée : son numéro. Plusieurs : leur nombre.', 'Il faut 50 pile. Au-dessus, tu redescends à 25.', 'Trois lancers ratés de suite : tu sors.']),
  minigolf: f(1, 6, 60, ['Chacun joue sa balle jusqu’au trou.', 'On note le nombre de coups, piste par piste.', 'Le plus petit total gagne.']),
  frisbee: f(2, 14, null, ['Avec le disque en main, on ne court pas : on passe.', 'Disque au sol ou intercepté : il change d’équipe.', 'Une passe attrapée dans la zone adverse : un point.'], 'Attraper une passe dans la zone d’en face.'),
  basket: f(2, 10, 30, ['Un point dans la zone, deux derrière l’arc, si vous jouez à 3 contre 3.', 'Le ballon récupéré ressort derrière l’arc avant d’attaquer.', 'Premier à 21, sur un seul panier.'], 'Marquer plus de paniers que les autres.'),
  foot5: f(4, 22, 60, ['Partagez les équipes, posez les buts.', 'Pas de mains, sauf pour le gardien dans sa zone.', 'Fixez la fin avant de commencer : un temps ou un nombre de buts.'], 'Marquer plus de buts que l’équipe d’en face.'),
  volley: f(4, 12, 45, ['Trois touches au plus avant de renvoyer.', 'Personne ne touche le ballon deux fois de suite, sauf après un contre.', 'Le set se gagne en 25 points, avec deux d’écart.'], 'Faire tomber le ballon dans le camp d’en face.'),
  kubb: f(2, 12, 45, ['Lance les bâtons pour renverser les kubbs d’en face.', 'Les kubbs tombés sont relancés dans l’autre camp, et il faut les renverser d’abord.', 'Le roi en dernier. Trop tôt, tu perds.'], 'Renverser tous les kubbs adverses, puis le roi.'),
  cornhole: f(2, 4, 20, ['Quatre sacs par équipe à chaque manche.', 'Dans le trou : 3 points. Sur la planche : 1 point.', 'Seule la différence compte. Premier à 21.'], 'Lancer ses sacs dans le trou de la planche.'),
  croquet: f(2, 6, 45, ['Un coup de maillet par tour.', 'Passer un arceau te donne un coup de plus.', 'Tous les arceaux dans l’ordre, puis le piquet.'], 'Finir le parcours d’arceaux avant les autres.'),
  tiralacorde: f(4, 16, 5, ['Deux équipes de poids proches, un repère au milieu de la corde.', 'Au signal, tout le monde tire. On ne s’enroule pas la corde autour des mains.', 'En deux manches gagnantes.'], 'Tirer l’équipe d’en face de l’autre côté de la ligne.'),
  // Concours
  kahoot: f(2, 100, 15, ['L’un de vous lance le quiz sur Kahoot, les autres entrent le code.', 'Réponds juste, et vite : la vitesse compte aussi.', 'À la fin, recopie ici les points de chacun.'], 'Avoir le plus de points à la fin du quiz.'),
  quiz: f(2, 30, 30, ['L’un de vous pose les questions, et ne joue pas.', 'Écrivez vos réponses, ou levez la main : choisissez avant de commencer.', 'On note les points à chaque manche.'], 'Répondre juste plus souvent que les autres.'),
  blindtest: f(2, 30, 30, ['L’un de vous lance les morceaux, et ne joue pas.', 'Un point pour le titre, un point pour l’artiste.', 'Le premier à crier répond. Faux : la main passe aux autres.'], 'Reconnaître les morceaux avant les autres.'),
  gouts: f(2, 20, 20, ['Les yeux bandés, chacun goûte ou sent la même chose.', 'Écris ta réponse sans rien dire. Demandez d’abord s’il y a des allergies.', 'Un point par bonne réponse.'], 'Reconnaître le plus de goûts et d’odeurs.'),
  jeudepiste: f(2, 30, 90, ['Quelqu’un prépare les énigmes et les cache, sans jouer.', 'Chaque énigme résolue donne le lieu de la suivante.', 'Le premier arrivé au trésor gagne.'], 'Suivre les indices jusqu’au trésor avant les autres.'),
  cuisine: f(2, 12, 120, ['Même plat ou même ingrédient pour tous, et une heure de fin.', 'On goûte sans savoir qui a fait quoi.', 'Chacun note le goût, la présentation et l’originalité. On additionne.'], 'Cuisiner le plat que la table préfère.'),
  karaoke: f(2, 20, 60, ['Chacun choisit sa chanson, ou la tire au sort.', 'Les autres donnent une note sur 10.', 'Le plus gros total gagne. Chanter faux avec panache, ça compte.'], 'Mettre la salle dans sa poche.'),
  // Raquettes
  pingpong: f(2, 4, 15, ['Le service change tous les deux points.', 'Au service, la balle rebondit d’abord de ton côté.', 'Une manche se gagne en 11 points, avec deux d’écart.']),
  badminton: f(2, 4, 30, ['Le volant ne doit pas toucher le sol.', 'Le service part sous la taille, en diagonale.', 'Qui gagne le point sert.']),
  tennis: f(2, 4, 60, ['15, 30, 40, jeu.', 'Six jeux pour un set, avec deux d’écart.', 'Deux essais pour servir, en diagonale.']),
  padel: f(4, 4, 60, ['On compte comme au tennis, à deux contre deux.', 'Le service part sous la taille, après un rebond.', 'La balle peut toucher les vitres après son rebond.']),
  squash: f(2, 2, 40, ['La balle touche le mur d’en face avant le sol.', 'Un seul rebond avant de la reprendre. Les murs de côté comptent.', 'Un jeu se gagne en 11 points, avec deux d’écart.'], 'Renvoyer la balle sur le mur une fois de plus que l’autre.'),
  pickleball: f(2, 4, 30, ['Service par en dessous, en diagonale.', 'La balle rebondit une fois de chaque côté avant les volées, et jamais de volée dans la zone près du filet.', 'En 11 points, avec deux d’écart. Seul le serveur marque.'], 'Gagner l’échange, entre tennis et ping-pong.'),
  plage: f(2, 4, null, ['Tracez deux camps dans le sable.', 'La balle tombe chez toi : un point pour en face.', 'Fixez le total avant de commencer.'], 'Ne pas laisser tomber la balle de son côté.'),
  // Console
  mariokart: f(2, 4, 20, ['Quatre courses font une coupe.', 'Plus tu arrives devant, plus tu marques.', 'Le plus gros total gagne.'], 'Avoir le plus de points à la fin des courses.'),
  foot: f(2, 4, 15, ['Choisissez des équipes de même niveau.', 'Même durée de mi-temps pour tout le monde.', 'À égalité : prolongation, tirs au but, ou match nul.'], 'Marquer plus de buts que l’autre.'),
  smash: f(2, 8, 10, ['Plus tu prends de coups, plus tu voles loin.', 'Expulsé de l’écran : tu perds une vie.', 'Le dernier en vie gagne.'], 'Éjecter les autres du terrain.'),
  marioparty: f(2, 4, 60, ['Lance le dé, avance sur le plateau.', 'Un mini-jeu à chaque tour pour gagner des pièces.', 'Les pièces achètent des étoiles.'], 'Avoir le plus d’étoiles à la fin.'),
  streetfighter: f(2, 2, 5, ['Chacun son combattant.', 'Vide la barre de vie d’en face, ou finis le temps avec plus de vie.', 'En deux manches gagnantes.'], 'Mettre l’autre K.-O.'),
  rocketleague: f(2, 8, 10, ['Deux équipes de voitures, un ballon.', 'Les turbos se ramassent sur le terrain.', 'À égalité à la fin du temps, le prochain but gagne.'], 'Marquer plus de buts, en voiture.'),
  justdance: f(1, 6, null, ['Choisissez une chanson.', 'Imite le danseur comme dans un miroir.', 'Le plus de points gagne.'], 'Danser mieux que les autres, ou au moins y croire.'),
  wiisports: f(1, 4, 15, ['Choisissez un sport.', 'Attache la dragonne. Vraiment.', 'Le meilleur score gagne.'], 'Battre les autres au tennis, au bowling ou à la boxe.'),
  tetris: f(1, 4, 10, ['Fais tomber les pièces pour remplir des lignes.', 'Une ligne pleine disparaît. Plusieurs d’un coup rapportent plus.', 'La pile touche le haut : c’est fini.'], 'Tenir plus longtemps, ou marquer plus que les autres.'),
  overcooked: f(2, 4, 30, ['En mode versus, deux équipes face à face.', 'Coupe, cuis, sers les commandes dans l’ordre.', 'Le plus de points à la fin du temps gagne.'], 'Servir plus de plats que l’équipe d’en face.'),
  // En ligne
  cde: f(2, 100, 'saison', ['Compose ton équipe de Ligue 1 avec ton budget en étoiles.', 'À chaque journée : onze titulaires, des remplaçants, un capitaine qui compte double.', 'Leurs vrais matchs te donnent tes points.']),
  mpp: f(2, 100, 'saison', ['Avant chaque match, donne ton score.', 'Bon résultat : tu prends les points de la cote.', 'Score exact : un bonus, plus gros si peu de gens l’ont trouvé.']),
  mpg: f(2, 10, 'saison', ['Achetez vos joueurs aux enchères secrètes.', 'À chaque journée, ton équipe affronte celle d’un pote.', 'Les vrais buts comptent, et les bonnes notes en donnent d’autres.']),
  fantasyligue1: f(2, 100, 'saison', ['Chaque journée, recompose ton équipe avec 200 millions.', 'Onze titulaires, et un remplaçant au plus par ligne.', 'Ton score : la somme des notes de tes titulaires.']),
  fpl: f(2, 100, 'saison', ['Quinze joueurs de Premier League pour 100 millions.', 'À chaque journée, choisis ton onze et ton capitaine, qui compte double.', 'Un transfert gratuit par journée, les autres coûtent des points.']),
  geoguessr: f(2, 100, 15, ['L’image te pose quelque part dans le monde.', 'Regarde les panneaux, les routes, les plantes.', 'Pose ton point sur la carte : plus c’est près, plus ça rapporte.'], 'Deviner où vous êtes, mieux que les autres.'),
  garticphone: f(4, 30, 20, ['Écris une phrase.', 'Le suivant la dessine, celui d’après décrit le dessin, et ainsi de suite.', 'À la fin, on regarde ce que c’est devenu.'], 'Le téléphone arabe, en dessins. Votez pour le meilleur.'),
  skribbl: f(2, 20, 15, ['À ton tour, choisis un mot et dessine-le.', 'Les autres l’écrivent dès qu’ils ont trouvé.', 'Plus tu trouves vite, plus tu marques.'], 'Deviner les dessins avant les autres.'),
  amongus: f(4, 15, 15, ['Les équipiers finissent leurs tâches, les imposteurs les éliminent.', 'Un corps trouvé : on discute.', 'Puis on vote pour éjecter quelqu’un.'], 'Démasquer les imposteurs, ou ne pas se faire prendre.'),
  clashroyale: f(2, 4, 5, ['Prépare un paquet de huit cartes.', 'Pose tes troupes quand tu as assez d’élixir.', 'Détruis les tours d’en face, protège les tiennes.'], 'Faire tomber plus de tours que l’autre.'),
  brawlstars: f(2, 10, 5, ['Chacun son brawler, en équipes ou chacun pour soi.', 'Le but change selon le mode : gemmes, ballon, survie…', 'Créez un salon privé pour jouer entre vous.'], 'Gagner la manche, selon le mode choisi.'),
  fortnite: f(2, 100, 25, ['Saute du bus et trouve de quoi te battre.', 'Reste dans la zone, elle rétrécit.', 'Pas tous dans la même équipe ? Le mieux classé gagne.'], 'Rester en vie le plus longtemps.'),
}

const DUREES = { 60: '1 h', 90: '1 h 30', 120: '2 h', 180: '3 h', saison: 'toute la saison' }
const duree = (minutes) => (minutes === null ? null : DUREES[minutes] ?? `${minutes} min`)
const combien = ({ min, max }, court) => (min === max ? `${court ? 'à ' : ''}${min}` : `${min} à ${max}`) + (court ? '' : ' joueurs')

/** « 2 à 6 joueurs, 45 min » ; court, pour une case : « 2 à 6, 45 min ». */
export const enBref = (fiche, court = false) => [combien(fiche, court), duree(fiche.minutes)].filter(Boolean).join(', ')

/** Les durées proposées pour affiner. La soirée : tout ce qui dépasse une heure. Une durée libre ne remplit pas une soirée. */
export const DUREES_CHOIX = [{ id: null, nom: 'Peu importe' }, { id: 'court', nom: 'Moins de 30 min' }, { id: 'moyen', nom: 'Une heure au plus' }, { id: 'long', nom: 'La soirée' }]
const TIENT = { court: (m) => m < 30, moyen: (m) => m <= 60, long: (m) => m > 60 }

// Une saison ne rentre dans aucune durée : comparer 'saison' à un nombre est toujours faux.
/** Le jeu va-t-il pour ce nombre de joueurs et cette durée ? Sans fiche (jeu du groupe) : seulement si l'on ne précise rien. */
export function convient(fiche, { nombre = null, duree: d = null }) {
  if (nombre === null && d === null) return true
  if (!fiche) return false
  return (nombre === null || (fiche.min <= nombre && nombre <= fiche.max)) && (d === null || TIENT[d](fiche.minutes ?? 0))
}
