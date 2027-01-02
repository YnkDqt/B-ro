// Edge Function « notifier » : envoie les notifications en file (table public.notifications) puis les efface.
// Appelée par la base (déclencheur sur notifications, via pg_net) et par l'app quand on active le push.
// Ne lit aucune donnée venant de l'appel : elle ne fait qu'envoyer ce qui attend déjà en base.
// Clés VAPID : créées au premier appel et gardées dans public.push_reglages (illisible par l'app).
// Rien n'est écrit dans les journaux à part des compteurs.
import { createClient } from 'npm:@supabase/supabase-js@2'
import * as webpush from 'jsr:@negrel/webpush@0.5.0'

const URL_PROJET = Deno.env.get('SUPABASE_URL')!
// Clé secrète du projet (nouveau format en priorité, sinon l'ancienne clé service_role).
const CLE = (() => {
  try {
    const nouvelles = Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}'))
    const cle = nouvelles.find((v) => typeof v === 'string' && v.startsWith('sb_secret_'))
    if (cle) return cle as string
  } catch { /* variable absente ou illisible */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
})()

const db = createClient(URL_PROJET, CLE, { auth: { persistSession: false } })
const enTetes = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }

function base64url(octets: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(octets))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Clés VAPID : lues en base, ou créées au premier appel. */
async function clesVapid(): Promise<CryptoKeyPair> {
  const { data, error } = await db.from('push_reglages').select('cles_vapid').eq('id', 1).single()
  if (error) throw new Error(`reglages_illisibles (${error.message})`)
  if (data.cles_vapid) return await webpush.importVapidKeys(data.cles_vapid)
  const cles = await webpush.generateVapidKeys({ extractable: true })
  const exportees = await webpush.exportVapidKeys(cles)
  const publique = base64url(await crypto.subtle.exportKey('raw', cles.publicKey))
  const ecrit = await db.from('push_reglages').update({ cles_vapid: exportees, cle_publique: publique }).eq('id', 1).is('cles_vapid', null)
  if (ecrit.error) throw new Error(`reglages_non_ecrits (${ecrit.error.message})`)
  const relu = await db.from('push_reglages').select('cles_vapid').eq('id', 1).single()
  if (relu.error || !relu.data?.cles_vapid) throw new Error('cles_absentes')
  return await webpush.importVapidKeys(relu.data.cles_vapid)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: enTetes })
  try {
    const serveur = await webpush.ApplicationServer.new({ contactInformation: URL_PROJET, vapidKeys: await clesVapid() })

    // Réserve la file (envoyee_le) pour qu'un appel simultané n'envoie pas deux fois.
    const { data: file, error } = await db.from('notifications').update({ envoyee_le: new Date().toISOString() })
      .is('envoyee_le', null).select('id, user_id, titre, texte, lien')
    if (error) throw new Error(`file_illisible (${error.message})`)

    let envoyees = 0
    let echecs = 0
    const users = [...new Set((file ?? []).map((n) => n.user_id))]
    const { data: abonnements } = users.length
      ? await db.from('abonnements_push').select('endpoint, user_id, p256dh, auth').in('user_id', users)
      : { data: [] }

    for (const n of file ?? []) {
      for (const a of (abonnements ?? []).filter((x) => x.user_id === n.user_id)) {
        try {
          await serveur.subscribe({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } })
            .pushTextMessage(JSON.stringify({ titre: n.titre, texte: n.texte, lien: n.lien }), { ttl: 86400 })
          envoyees += 1
        } catch (e) {
          echecs += 1
          if (e instanceof webpush.PushMessageError && e.isGone()) {
            await db.from('abonnements_push').delete().eq('endpoint', a.endpoint)
          }
        }
      }
    }
    if (file?.length) await db.from('notifications').delete().in('id', file.map((n) => n.id))
    console.log(`notifier : ${file?.length ?? 0} en file, ${envoyees} envoyées, ${echecs} échecs`)
    return new Response(JSON.stringify({ envoyees, echecs }), { headers: enTetes })
  } catch (e) {
    // Message technique seulement (jamais le contenu d'une notification).
    const message = `${CLE ? '' : 'cle_secrete_absente ; '}${e instanceof Error ? e.message : 'inconnue'}`
    console.log(`notifier : erreur ${message}`)
    return new Response(JSON.stringify({ erreur: message }), { status: 500, headers: enTetes })
  }
})
