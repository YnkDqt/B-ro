# B/ro : état actuel

_Mis à jour : 01/01/2027, revue globale, lots A, B et C (SQL 21), solo et paris longs (SQL 22), durée de saison (SQL 23), dates et auteurs (SQL 24), garder pour soi (SQL 25), paris entre quelques-uns et jeux en ligne (SQL 26), courses, concours et olympiades (SQL 27), concours avec un animateur (SQL 28), pronos foot (SQL 29)._

## Fait
- V1 du 05/12 : comptes, groupes, matchs confirmés, Elo en base, records avec preuve privée, soirées, défis, paris, gages, notifications push (vérifiées sur Android), export et suppression de compte.
- **Refonte du 30/12** (Ynk trouvait l'app peu utilisable), Maquette en vigueur depuis le 01/01/2027 : https://claude.ai/artifact/G3a9BM2WbK6B7gNgN46RZQ
  - Navigation : Accueil, Journal, **+** (central), Records, Jeux. Classement par l'accueil ou le rail. La bande s'ouvre par le nom du groupe, toujours visible à côté ou sous le logo.
  - Potes sans compte : on écrit leurs noms, ils jouent tout de suite. Un lien à leur nom (ou « c'est moi » après un lien général) leur rend leur historique.
  - Records libres : nom, catégorie, unité, sens (le plus petit ou le plus grand gagne) ; idées toutes prêtes (course, muscles, jeux, bêtises).
  - Une couleur par personne. Notice « Comment on compte les points ? ».
  - Objectifs à points : bonus ajouté à la saison, une fois par saison, avec photo.
- **Une appli pour jouer à tout (30/12)** : 20 jeux avec règles résumées et sourcées, « Nos règles » par groupe, et compteurs en direct (501, 301, cricket, sets, mènes, belote, tarot, Uno, Skyjo, yams, mölkky, bowling, points libres). La partie est en base : on la reprend, ou on la suit depuis un autre téléphone. Page « Réglages » unique (jeux, records et catégories, objectifs, groupe). Retrait d'un pote en un geste, avec « Annuler ».
- **Retours du 30/12, 17 h** : fléchettes saisies une par une et suivies en direct ; accueil refait autour de « On joue à quoi ? » et du journal du groupe ; le duel n'apparaît qu'après un vrai match ; groupes archivables (lecture seule) et « Refaire une édition » (mêmes potes, scores à zéro) ; un jeu ou un record retiré sans avoir servi est vraiment supprimé.
- **Espace « Moi » (30/12)** : meilleure marque et progression par record, écart avec le groupe, matchs, série, victime et bête noire, tous groupes réunis. Dans un groupe rejoint depuis moins de 14 jours, l'accueil propose d'y apporter ses records (photo copiée si on l'a prise soi-même). Aucun SQL.
- **Objectifs de l'année (31/12)** : `src/annee`, SQL 16. Marque (suivie depuis les performances de tous ses groupes), total ou une fois ; partage par groupe, barre et rythme, présents sur l'accueil, « Moi », la fiche d'un pote et le journal. Dès décembre, on prépare l'année suivante.
- **Le lot du 31/12**, SQL 17 : revanche en un geste ; fléchettes en solo (`src/entrainement`) ; défi à toute la bande (un défi par personne, même auteur et même instant) ; courbes (`ui/Courbe`) sur la saison, chaque record perso et chaque objectif de l'année ; barres sur les objectifs à points ; mots laissés sur l'objectif d'un pote ; rappel le 1er du mois (notification) et sur l'accueil après 30 jours sans ajout ; bilan de l'année (`src/bilan`) ; journal de tous ses groupes ; espace d'un pote limité au groupe commun ; « Remettre » un inscrit retiré ; nouvelle édition avec ou sans les objectifs à points ; « Inviter » ouvre une fenêtre avec le lien, WhatsApp et copie.
- **Revoir un match (31/12)**, sans SQL : le détail d'un match compté dans l'app donne un résumé par camp (moyenne, meilleur tour, ce qui restait) et le tour par tour, anciens matchs compris.
- **Voix aux fléchettes (31/12)**, sans SQL : arbitre enregistré, homme ou femme (Kokoro, voix de synthèse libre, fabriquée par `scripts/voix`), « Game on », scores, « You require », fin de manche et de match, pique au hasard sur un raté, public. Choix par compte, dans la partie ou les Réglages. Sons validés par Ynk.
- **Historique aux fléchettes (31/12)**, sans SQL : moyenne par match (courbe), meilleur tour, 180, plus haute fin, dans « Moi » (tous groupes) et chez un pote (groupe commun).
- **Trail (31/12)**, SQL 18 : un record dont l'unité est « km-effort » se note en distance et dénivelé ; classement au km-effort (distance + 1 km par 100 m de montée), calculé en base ; les deux chiffres restent affichés. Temps facultatif : à effort égal, le plus rapide prend le record ; sans temps, on passe derrière.
- **Revue globale, lot A (01/01/2027)**, SQL 19 : accueil en trois blocs ; bouton + (partie ou record) ; un record va dans mes records et dans les groupes cochés ; records rangés par distance, idées repliées ; recherche dans les records et tout le journal ; ordre d'arrivée complet ; date d'une partie passée ; « toi contre lui » ; bibliothèque de jeux par thèmes ; un seul profil repris par compte, avec aperçu, et séparation par qui a créé le groupe.
- **Lot B (01/01/2027)**, SQL 20 : « Je vais le battre » annoncé au groupe, avec une date limite ; image à partager d'un match ou d'une marque ; photo d'une partie ; « Il y a un an » ; équipes au hasard ou équilibrées, et qui commence ; enjeu annoncé avant de compter (chambres, addition, gage surprise tiré dans la liste du groupe) ; champion du monde de chaque jeu, façon ceinture, co-champions compris.
- **Lot C (01/01/2027)**, SQL 21 : bibliothèque de jeux (joueurs, durée, trois étapes, « Affiner », « Choisis pour nous ») ; tournois seul ou en équipes, en tableau, championnat, ou les deux, tirage au hasard ou selon le classement (`src/tournois`) ; longues parties en pause avec mots et photos du plateau ; export JSON complété.
- **Solo et paris longs (01/01/2027)**, SQL 22 : 17 jeux à travailler seul (`src/entrainement/exercices.js`) ; paris jusqu'à 50 ans, réponses scellées après un mois, rappels annuels ou mensuels (tâche `bro-paris`, 10 h UTC).
- **Durée de la saison (01/01/2027)**, SQL 23 : `groupes.saison` (un an par défaut, trois mois, sans fin), réglée par qui a créé le groupe ; tout est recompté à chaque changement. Le bilan dit qui a gagné quoi et qui tenait quel record.
- **Dates et auteurs (01/01/2027)**, SQL 24 : la date d'un match se change en le corrigeant (donc à confirmer à nouveau), celle d'une marque depuis sa fiche, sans confirmation ; « à revoir » et « refusé » disent qui (`conteste_par`, posé par un déclencheur).
- **Garder pour soi (01/01/2027)**, SQL 25 : une marque refusée quitte l'accueil et le groupe (`performances.perso`, cachée aux autres par la RLS), et reste dans les records perso.
- **Paris entre quelques-uns (01/01/2027)**, SQL 26 : « Avec qui ? » (`paris.entre`, vide = tout le groupe) ; visible du groupe, joué et tranché par les concernés ; l'auteur note la réponse d'un pote sans compte. « Il a déjà commencé » : date de début (`paris.debut`) et barre d'avancement sur les paris longs.
- **Jeux en ligne (01/01/2027)**, sans SQL : thème « En ligne », 12 jeux (Championnat des Étoiles, Mon Petit Prono…). Ceux qui durent une saison : on note le classement final.
- **Courses et concours (01/01/2027)**, sans SQL : course, relais, vélo, natation, orientation et jeu de piste au chrono (départ et arrivées en direct, ou temps des montres), parcours avec distance et D+, allure et écarts ; temps saisissables aussi en notant ou corrigeant à la main ; thème « Concours » (Kahoot, quiz, blind test, goûts et odeurs, cuisine, karaoké). 94 jeux en tout.
- **Olympiades (01/01/2027)**, SQL 27 : `src/olympiades`. Nom, dates, participants, équipes fixes au choix ; programme modifiable à tout moment par tous (ajouter, changer, déplacer, enlever) ; épreuves seul, en équipes fixes ou du moment, simples ou doubles. Un jeu de l'app est un match ordinaire et compte aussi au classement ; une épreuve inventée ne compte que dans l'olympiade. 10, 6, 4, 3, 2 puis 1 point ; classement individuel et par équipe ; Coupe de l'année (somme des olympiades) dans Classement et le bilan. Un match accepte désormais 20 camps (8 avant).
- **Concours avec un animateur (01/01/2027)**, SQL 28 : `src/concours`. Liste de questions collée d'un coup, ouvertes une par une ou toutes ensemble, réponses écrites (ou à voix haute), correction aidée, tout révélé à la fin. Questions et réponses illisibles en direct : tout passe par `lire_concours`. Activité seule, match, ou épreuve d'olympiade (`epreuves.animateur` : il y gagne sa moyenne). Un animateur hors du groupe doit le rejoindre.
- **Pronos foot (01/01/2027)**, SQL 29 : `src/pronos`. Une saison par an : chacun remplit en secret (8 premiers, 4 derniers, 3 positifs, 3 négatifs, 4 cracks par championnat), tout se révèle à la date limite. Le vrai classement se saisit quand on veut, les points suivent ; visions et cracks se jugent à la main. Gagne qui remporte le plus de championnats, puis le plus de points. Années passées : palmarès saisi à la main. Pronos illisibles en direct (`lire_pronos`). Rappels : tâche `bro-pronos`, 10 h UTC.
- SQL 01 à 29 + `99_tests_rls.sql` verts sur Postgres 16 local. App parcourue avec plusieurs comptes d'essai contre cette base (390 et 1200 px, sombre et clair).
- Vercel : https://b-ro-psi.vercel.app (`dev` = production tant que `main` n'existe pas).

## En attente côté Ynk
- SQL 01 à 29 et 99 collés, « tout est vert », tout est en ligne jusqu'à la PR 23.
- À essayer en vrai : l'envoi de l'image sur WhatsApp depuis un téléphone, et la photo prise avec l'appareil.

## Points d'attention
- Une marque perso est une performance notée dans un groupe. Sans photo elle ne prend pas le record du groupe ; refusée par le groupe elle reste un record perso (mais n'avance pas un objectif de l'année, calculé en base) ; effacée du groupe elle disparaît de « Moi » (confirmation demandée). La ligne reste en base (`statut = 'annule'`).
- Dépôt public ; docs 01 à 04 absents.
- Inscriptions ouvertes sans captcha : un inconnu ne voit rien sans lien d'invitation. Un membre retiré ne revient que si le propriétaire le remet ; qui est parti seul revient par un lien.
- Un match, un record ou un pari sans autre inscrit concerné compte d'office (colonne `auto`) ; son auteur peut l'effacer.
- Compteurs : 2 à 20 camps ; coinche en points libres (pas de contrats calculés) ; règles à relire si une fédération les change (`src/jeux/regles.js`).
- Tout est par groupe (accueil, journal, records, classement). Seuls « Moi » et « Tous tes groupes » dans le journal les réunissent ; un groupe quitté n'y apparaît plus.
- Le partage du système (`navigator.share`) gèle Vivaldi sur ordinateur : réservé aux écrans tactiles.
- Une séance de fléchettes en solo n'est en base qu'à la fin. Courbe de saison : 1000 dernières variations. Preuves supprimées par l'API Storage seulement.
- Les règles courtes des jeux sans source (`fiches.js`) sont écrites de mémoire : à corriger si un pote tique.
- Abandonner une partie efface ses propres photos ; celles des autres restent dans le bucket jusqu'à la suppression de leur compte.
- iPhone pas testé. Toute table lue par une Edge Function doit avoir son `grant … to service_role`. Vérification JWT désactivée sur `notifier` (elle n'envoie que la file).

## Prochaine étape
- Essai iPhone par un membre, puis fusion vers `main` sur demande.
