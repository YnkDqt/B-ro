function Chiffre({ valeur, nom }) {
  return <div className="chiffre"><span className="gros">{valeur}</span><span>{nom}</span></div>
}

const MOTS = { moi: ['Ton jeu', 'Ta victime préférée', 'Ta bête noire'], pote: ['Son jeu', 'Sa victime préférée', 'Sa bête noire'] }

/** Matchs, victoires, série, jeu et rivaux d'une personne. bilan : chiffres() ; qui : 'moi' ou 'pote'. */
export function Chiffres({ bilan, qui = 'moi' }) {
  const [jeu, victime, beteNoire] = MOTS[qui]
  if (bilan.matchs === 0) return <p className="discret">Aucun match compté pour l’instant.</p>
  return (
    <>
      <div className="chiffres">
        <Chiffre valeur={bilan.matchs} nom={bilan.matchs > 1 ? 'matchs' : 'match'} />
        <Chiffre valeur={`${Math.round((bilan.victoires / bilan.matchs) * 100)}\u00a0%`} nom={`de victoires (${bilan.victoires})`} />
        <Chiffre valeur={bilan.serie} nom={bilan.serie > 1 ? 'victoires d’affilée' : 'victoire d’affilée'} />
      </div>
      <div>
        {bilan.jeu && <div className="ligne"><span className="ligne__libelle discret">{jeu}</span><b>{bilan.jeu.nom}, {bilan.jeu.nb} {bilan.jeu.nb > 1 ? 'matchs' : 'match'}</b></div>}
        {bilan.victime && <div className="ligne"><span className="ligne__libelle discret">{victime}</span><b>{bilan.victime.nom}, {bilan.victime.gagnes} à {bilan.victime.perdus}</b></div>}
        {bilan.beteNoire && <div className="ligne"><span className="ligne__libelle discret">{beteNoire}</span><b>{bilan.beteNoire.nom}, {bilan.beteNoire.gagnes} à {bilan.beteNoire.perdus}</b></div>}
      </div>
    </>
  )
}
