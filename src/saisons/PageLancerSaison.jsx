import { useState } from 'react'
import { AjoutRapide } from '../groupes/AjoutRapide.jsx'
import { joueursActifs, joueursAvec } from '../groupes/joueurs.js'
import { modeleDe, surUneSaison } from '../jeux/catalogue.js'
import { jeuEnBase } from '../jeux/jeuEnBase.js'
import { enregistrerSaisonJeu, supprimerSaisonJeu } from '../noyau/base-saisons.js'
import { useAction } from '../noyau/useAction.js'
import { useOublier, useSaisie } from '../noyau/useSaisie.js'
import { Btn, Choix, ConfirmDialog, Erreur, Field, PageTitle, Question } from '../ui/atomes.jsx'
import { Puces } from '../ui/joueur.jsx'
import { saisonAProposer } from './calcul.js'

const RAPPELS = [{ id: true, nom: 'Oui' }, { id: false, nom: 'Non' }]

/** Dire qu'un jeu est en cours, ou changer sa saison. params : { jeu, noms (années déjà notées), saison (à changer) }. */
export function PageLancerSaison({ app, params }) {
  const { groupe, moi, retour, recharger } = app
  const { jeu, saison: avant } = params
  const oublier = useOublier()
  const [s, setS] = useSaisie('s', () => (avant ? { nom: avant.nom, fin: avant.fin ?? '', joueurs: avant.joueurs, rappel: avant.rappel }
    : { ...saisonAProposer(params.noms, surUneSaison(jeu)), joueurs: joueursActifs(groupe, moi.id).map((j) => j.id), rappel: true }))
  const [ajout, setAjout] = useState(false)
  const [effacer, setEffacer] = useState(false)
  const { agir, erreur, setErreur, occupe } = useAction(() => { oublier(); recharger(); retour() })
  const maj = (champs) => { setErreur(null); setS((x) => ({ ...x, ...champs })) }

  async function envoyer() {
    const { id, message } = await jeuEnBase(groupe, { ...jeu, modele: modeleDe(jeu)?.cle })
    if (message) return { erreur: { message } }
    return enregistrerSaisonJeu(id, { ...s, id: avant?.id ?? null, nom: s.nom.trim(), fin: s.fin || null })
  }
  function enregistrer() {
    if (s.nom.trim().length < 2) return setErreur('Donne un nom à la saison, comme « 26/27 » ou « Euro 2028 ».')
    if (s.joueurs.length < 2) return setErreur('Il faut au moins deux joueurs.')
    agir(envoyer())
  }

  return (
    <div className="page page--saisie">
      <PageTitle action={<Btn onClick={retour}>Retour</Btn>}>{avant ? 'Modifier la saison' : 'Lancer une saison'}</PageTitle>
      <p className="discret">{jeu.nom}. Tout le groupe la voit dans « En cours », jusqu’au classement final.</p>
      <Field libelle="La saison" maxLength={20} value={s.nom} onChange={(e) => maj({ nom: e.target.value })} />
      <Question titre="Qui joue ?">
        <Puces joueurs={joueursAvec(groupe, moi.id, s.joueurs)} choisis={s.joueurs} libelle="Joueurs" onChoix={(id) => maj({ joueurs: s.joueurs.includes(id) ? s.joueurs.filter((x) => x !== id) : [...s.joueurs, id] })} />
        <Btn variante="lien" aria-expanded={ajout} onClick={() => setAjout(!ajout)}>Il manque quelqu’un</Btn>
        {ajout && <AjoutRapide groupe={groupe} onFini={() => { setAjout(false); recharger() }} />}
      </Question>
      <Field libelle="Ça finit quand ?" type="date" value={s.fin} aide="À peu près, ou laisse vide." onChange={(e) => maj({ fin: e.target.value })} />
      {s.fin && <Question titre="On vous prévient à la fin ?"><Choix libelle="Rappel" options={RAPPELS} valeur={s.rappel} onChange={(rappel) => maj({ rappel })} /></Question>}
      <Erreur>{erreur}</Erreur>
      <Btn variante="primaire" className="enregistrer" disabled={occupe} onClick={enregistrer}>{avant ? 'Enregistrer' : 'Lancer la saison'}</Btn>
      {avant && <Btn variante="danger" disabled={occupe} onClick={() => setEffacer(true)}>Supprimer cette saison</Btn>}
      <ConfirmDialog ouvert={effacer} titre={`Supprimer ${avant?.nom} ?`} texte="Elle disparaît de « En cours ». Les années passées et les matchs restent." libelleConfirmer="Supprimer" onAnnuler={() => setEffacer(false)} onConfirmer={() => { setEffacer(false); agir(supprimerSaisonJeu(avant.id)) }} />
    </div>
  )
}
