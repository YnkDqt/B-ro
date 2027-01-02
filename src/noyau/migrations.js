// Liste des fichiers SQL attendus, dans l'ordre. À compléter à chaque nouveau fichier
// de supabase/sql/. Chaque fichier se termine par son enregistrement dans
// public.migrations_appliquees : l'écran « Contrôle de la base » compare les deux.
export const MIGRATIONS_ATTENDUES = ['01_controle_base.sql', '02_profils.sql', '03_groupes.sql', '04_resultats.sql', '05_elo.sql', '06_records.sql', '07_soirees_compte.sql', '08_paris_defis.sql', '09_actions_export.sql', '10_push.sql', '11_corrections.sql', '12_potes_records.sql', '13_objectifs.sql', '14_parties.sql', '15_groupes.sql', '16_objectifs_perso.sql', '17_bande.sql', '18_trail.sql', '19_profils_surs.sql', '20_ambiance.sql', '21_tournois.sql', '22_solo_paris.sql', '23_saison.sql', '24_dates_et_auteurs.sql', '25_garder_pour_soi.sql', '26_paris_entre.sql', '27_olympiades.sql', '28_concours.sql', '29_pronos.sql', '30_annees_passees.sql', '31_saisons_jeu.sql', '32_chambrage.sql']

/**
 * Compare les fichiers attendus et ceux enregistrés en base.
 * @param {string[]} attendues
 * @param {string[] | null} appliquees null si la table elle-même est absente
 */
export function etatMigrations(attendues, appliquees) {
  const faites = new Set(appliquees ?? [])
  const lignes = attendues.map((fichier) => ({ fichier, appliquee: faites.has(fichier) }))
  const manquantes = lignes.filter((l) => !l.appliquee).map((l) => l.fichier)
  const inconnues = [...faites].filter((f) => !attendues.includes(f)).sort()
  return { lignes, manquantes, inconnues, aJour: manquantes.length === 0 }
}
