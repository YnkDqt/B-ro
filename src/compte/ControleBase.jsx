import { useEffect, useState } from 'react'
import { lireMigrationsAppliquees } from '../noyau/base.js'
import { MIGRATIONS_ATTENDUES, etatMigrations } from '../noyau/migrations.js'
import { Btn, Card } from '../ui/atomes.jsx'

/** Signale tout fichier SQL de supabase/sql/ pas encore exécuté dans Supabase. */
export function ControleBase() {
  const [etat, setEtat] = useState(null)
  const [erreur, setErreur] = useState(null)
  const [tour, setTour] = useState(0)

  useEffect(() => {
    let actif = true
    lireMigrationsAppliquees().then(({ fichiers, erreur: err }) => {
      if (!actif) return
      setErreur(err)
      setEtat(err ? null : etatMigrations(MIGRATIONS_ATTENDUES, fichiers))
    })
    return () => { actif = false }
  }, [tour])

  return (
    <Card titre="Contrôle de la base" action={<Btn onClick={() => setTour((t) => t + 1)}>Revérifier</Btn>}>
      {erreur && <p className="ko">Lecture impossible : {erreur.message}</p>}
      {!etat && !erreur && <p className="discret">Vérification…</p>}
      {etat && (
        <>
          <p className={etat.aJour ? 'ok' : 'ko'}>
            {etat.aJour ? 'Base à jour.' : `${etat.manquantes.length} fichier(s) SQL à exécuter, dans l’ordre.`}
          </p>
          <div className="liste-lignes">
            {etat.lignes.map((l) => (
              <div key={l.fichier} className="ligne">
                <span className="chiffre ligne__libelle">{l.fichier}</span>
                <span className={l.appliquee ? 'ok' : 'ko'}>{l.appliquee ? 'Exécuté' : 'À exécuter'}</span>
              </div>
            ))}
          </div>
          {etat.inconnues.length > 0 && (
            <p className="discret">En base mais inconnus de cette version de l’app : {etat.inconnues.join(', ')}. Recharge la page.</p>
          )}
        </>
      )}
    </Card>
  )
}
