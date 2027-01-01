// Les cinq grands championnats et leurs équipes (saison 26/27) : un point de départ, à corriger chaque été avec les montées et les descentes.
const liste = (texte) => texte.split(', ')

export const CHAMPIONNATS = [
  { nom: 'Ligue 1', equipes: liste('Angers, Auxerre, Brest, Le Havre, Le Mans, Lens, Lille, Lorient, Lyon, Marseille, Monaco, Nice, Paris-SG, Paris FC, Rennes, Strasbourg, Toulouse, Troyes') },
  { nom: 'Premier League', equipes: liste('Arsenal, Aston Villa, Bournemouth, Brentford, Brighton, Chelsea, Coventry, Crystal Palace, Everton, Fulham, Hull City, Ipswich, Leeds United, Liverpool, Manchester City, Manchester United, Newcastle, Nottingham Forest, Sunderland, Tottenham') },
  { nom: 'Liga', equipes: liste('Alavés, Athletic Bilbao, Atlético Madrid, Barcelone, Betis, Celta Vigo, Elche, Espanyol, Getafe, La Corogne, Levante, Malaga, Osasuna, Racing Santander, Rayo Vallecano, Real Madrid, Real Sociedad, Séville, Valence, Villarreal') },
  { nom: 'Serie A', equipes: liste('AC Milan, Atalanta, Bologne, Cagliari, Côme, Fiorentina, Frosinone, Genoa, Inter, Juventus, Lazio, Lecce, Monza, Naples, Parme, Roma, Sassuolo, Torino, Udinese, Venise') },
  { nom: 'Bundesliga', equipes: liste('Augsbourg, Bayern Munich, Cologne, Dortmund, Elversberg, Francfort, Fribourg, Hambourg, Hoffenheim, Leipzig, Leverkusen, Mayence, Mönchengladbach, Paderborn, Schalke 04, Stuttgart, Union Berlin, Werder Brême') },
]
