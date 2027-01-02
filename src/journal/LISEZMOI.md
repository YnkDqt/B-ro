# journal
Ce qui se passe dans le groupe, jour par jour. `evenements.js` (pur, testé) réunit matchs, records, objectifs réussis, défis, paris, soirée et arrivées, et choisit le titre d'un match (série, revanche, score serré…).
`Fil` affiche une liste d'événements (Accueil : les derniers ; `PageJournal` : tout, avec filtres). Toucher un match ou une marque ouvre son détail.
`chargerResultats` ne charge que les 50 derniers matchs ; `useToutLeJournal` lit tout l'historique dès qu'on cherche. `correspond` (pur) cherche chaque mot dans le jeu, les potes et le titre.
« Tous tes groupes » (`useAutresGroupes`, `reunir`) lit les autres groupes actifs à la demande ; toucher une nouvelle passe dans son groupe.
`Chambrer` : un mot sur un match ou une marque (32_chambrage.sql), depuis son détail ou l'écran de réussite ; `FilMots` (la liste, le champ, les phrases) sert aussi aux objectifs de l'année ; `chambrage.js` (pur, testé) : les phrases prêtes, et les miennes à réutiliser. Le mot apparaît dans le journal et ouvre ce dont il parle (`voir`).
`souvenir.js` (pur, testé) : « Il y a un an » sur l'accueil, une partie ou une marque à trois jours près, celle avec photo d'abord.
