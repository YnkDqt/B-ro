import { useEffect, useState } from 'react'
import { lireMigrationsAppliquees } from '../noyau/base.js'
import { MIGRATIONS_ATTENDUES, etatMigrations } from '../noyau/migrations.js'
import { Card } from '../ui/atomes.jsx'

/** Signale tout fichier SQL de supabase/sql/ pas encore exécuté dans Supabase. Ne montre rien quand tout est en ordre. */
export function ControleBase() {
  const [etat, setEtat] = useState(null)

  useEffect(() => {
    let actif = true
    lireMigrationsAppliquees().then(({ fichiers, erreur }) => { if (actif && !erreur) setEtat(etatMigrations(MIGRATIONS_ATTENDUES, fichiers)) })
    return () => { actif = false }
  }, [])

  if (!etat || (etat.aJour && etat.inconnues.length === 0)) return null
  return (
    <Card titre="Contrôle de la base">
      {etat.manquantes.length > 0 && <p className="ko">À exécuter dans Supabase, dans l’ordre : {etat.manquantes.join(', ')}.</p>}
      {etat.inconnues.length > 0 && <p className="discret">Cette version de l’app est plus ancienne que la base ({etat.inconnues.join(', ')}) : recharge la page.</p>}
    </Card>
  )
}
