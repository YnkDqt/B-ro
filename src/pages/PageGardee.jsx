import { Component, useEffect, useMemo, useState } from 'react'
import { brouillonDe } from '../noyau/brouillon.js'
import { Brouillon } from '../noyau/useSaisie.js'
import { Btn, Empty } from '../ui/atomes.jsx'
import { avecCadre } from './navigation.js'

const AVEC_PHOTO = ['marque']

/** Une page qui plante sur une vieille saisie ne doit pas bloquer l'app à chaque ouverture. */
class Filet extends Component {
  state = { casse: false }
  static getDerivedStateFromError() { return { casse: true } }
  render() {
    if (!this.state.casse) return this.props.children
    return (
      <div className="page">
        <Empty titre="Cette page a un souci." texte="Le reste va bien. Ta saisie sur cette page est à refaire."
          action={<Btn variante="primaire" onClick={() => { this.props.onRepartir(); this.setState({ casse: false }) }}>Repartir de zéro</Btn>} />
      </div>
    )
  }
}

/** Entoure chaque page : ce qu'on y tape (useSaisie) survit à une app fermée. lieu : { groupeId, page, params }. */
export function PageGardee({ userId, groupeId, page, params, children }) {
  const [tour, setTour] = useState(0)
  const brouillon = useMemo(() => brouillonDe(userId, { groupeId, page, params }), [userId, groupeId, page, params])
  const [repris, setRepris] = useState(brouillon.repris && !avecCadre(page))
  useEffect(() => {
    brouillon.montrer(true)
    return () => brouillon.montrer(false)
  }, [brouillon])
  const repartir = () => { brouillon.oublier(); setRepris(false); setTour(tour + 1) }
  return (
    <Brouillon.Provider value={brouillon}>
      {repris && (
        <p className="bandeau" role="status">On a retrouvé ta saisie.{AVEC_PHOTO.includes(page) && ' La photo, elle, est à remettre.'} <Btn variante="lien" onClick={repartir}>Repartir de zéro</Btn></p>
      )}
      <Filet key={tour} onRepartir={repartir}>{children}</Filet>
    </Brouillon.Provider>
  )
}
