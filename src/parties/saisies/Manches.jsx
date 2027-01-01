import { useState } from 'react'
import { Btn, Erreur } from '../../ui/atomes.jsx'
import { Puces } from '../../ui/joueur.jsx'
import { Compteurs } from './Compteurs.jsx'
import { FormulaireBelote } from './Belote.jsx'
import { FormulaireTarot } from './Tarot.jsx'

const nombre = (t) => (/^-?\d{1,4}$/.test(t) ? Number(t) : null)

/** Un champ par camp ; vide = 0. Le bouton ± remplace le signe moins, absent des claviers de téléphone. */
function FormulairePoints({ camps, calcul, jouer, ligne }) {
  const [textes, setTextes] = useState(() => camps.map(() => ''))
  const [ferme, setFerme] = useState(null)
  const [erreur, setErreur] = useState(null)
  const demandeFin = calcul === 'skyjo' || calcul === 'uno'
  const maj = (i, v) => { setErreur(null); setTextes(textes.map((t, k) => (k === i ? v : t))) }

  function valider(e) {
    e.preventDefault()
    const pts = textes.map((t) => (t === '' ? 0 : nombre(t)))
    if (pts.includes(null)) return setErreur('Écris des nombres entiers.')
    if (demandeFin && ferme === null) return setErreur(calcul === 'uno' ? 'Touche qui a posé sa dernière carte.' : 'Touche qui a fermé la manche.')
    if (textes.every((t) => t === '')) return setErreur('Écris au moins un score.')
    setTextes(camps.map(() => ''))
    setFerme(null)
    jouer(demandeFin ? { pts, ferme } : { pts })
  }
  const joueurs = camps.map((c, i) => ({ ...c.joueur, id: i, nom: c.nom }))
  return (
    <form className="pile" noValidate onSubmit={valider}>
      {demandeFin && <><b>{calcul === 'uno' ? 'Qui a posé toutes ses cartes ?' : 'Qui a fermé ?'}</b><Puces joueurs={joueurs} choisis={[ferme]} libelle="Qui a fini" onChoix={(i) => { setErreur(null); setFerme(i) }} /></>}
      {calcul === 'uno' && <p className="discret petit">Écris les points qui restent en main aux autres : le gagnant les prend.</p>}
      {camps.map((c, i) => (calcul === 'uno' && ferme === i ? null : (
        <label key={c.nom} className="ligne-points">
          <b>{c.nom}</b>
          {calcul !== 'uno' && <button type="button" className="touche" aria-label={`Changer le signe pour ${c.nom}`} onClick={() => maj(i, textes[i].startsWith('-') ? textes[i].slice(1) : `-${textes[i]}`)}>±</button>}
          <input inputMode="numeric" autoComplete="off" value={textes[i]} placeholder="0" onChange={(e) => maj(i, e.target.value.replace(/[^\d-]/g, '').slice(0, 5))} />
        </label>
      )))}
      <Erreur>{erreur}</Erreur>
      <Btn type="submit" variante="primaire">{ligne ? 'Valider' : 'Ajouter la manche'}</Btn>
    </form>
  )
}

const FORMULAIRES = { belote: FormulaireBelote, tarot: FormulaireTarot }

/** Feuille de score : les totaux, la saisie de la manche, puis l'historique. */
export function SaisieManches({ partie, etat, camps, jouer }) {
  const { calcul, tours, cible, sens, lignes } = partie.options
  const Formulaire = FORMULAIRES[calcul] ?? FormulairePoints
  const n = etat.lignes.length
  return (
    <>
      <Compteurs camps={camps} valeurs={etat.totaux} />
      <p className="discret">{[
        lignes ? `Étape ${Math.min(n + 1, tours)} sur ${tours}` : tours > 0 ? `Manche ${Math.min(n + 1, tours)} sur ${tours}` : `Manche ${n + 1}`,
        cible > 0 && `jusqu’à ${cible}`, sens === 'min' && 'le plus petit total gagne', etat.enJeu > 0 && `${etat.enJeu} points en jeu`,
      ].filter(Boolean).join(', ')}.</p>
      {!etat.fini && lignes && <h2>{lignes[n]}</h2>}
      {!etat.fini && <Formulaire key={n} camps={camps} calcul={calcul} jouer={jouer} ligne={lignes?.[n]} />}
      {n > 0 && (
        <div className="defile">
          <table className="tableau">
            <thead><tr><th scope="col">{lignes ? 'Étape' : 'Manche'}</th>{camps.map((c) => <th key={c.nom} scope="col">{c.nom}</th>)}</tr></thead>
            <tbody>
              {etat.lignes.map((l, i) => <tr key={i}><th scope="row">{lignes?.[i] ?? i + 1}{l.mot && <small>{l.mot}</small>}</th>{l.pts.map((x, k) => <td key={camps[k].nom}>{x}</td>)}</tr>).reverse()}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
