import { reprendrePote } from '../noyau/base-groupes.js'
import { useAction } from '../noyau/useAction.js'
import { Card, Erreur } from '../ui/atomes.jsx'
import { Puces } from '../ui/joueur.jsx'

/** Nouveau venu : ses potes avaient peut-être déjà écrit son nom. Il le touche et récupère ses matchs. */
export function ReprendrePote({ app }) {
  const { agir, erreur, occupe } = useAction(app.recharger)
  return (
    <Card titre="Tu es déjà dans la liste ?">
      <p className="discret">Tes potes ont peut-être noté des matchs pour toi. Touche ton nom et tu les récupères. Sinon, joue : cette question disparaît.</p>
      <Puces joueurs={app.groupe.joueurs.filter((j) => j.actif && j.invite)} libelle="Joueurs sans compte"
        onChoix={(id) => { if (!occupe) agir(reprendrePote(id)) }} />
      <Erreur>{erreur}</Erreur>
    </Card>
  )
}
