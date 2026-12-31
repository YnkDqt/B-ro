// Fait dire chaque phrase de src/parties/phrases.js par les deux voix. Usage : node 1_dire.mjs DOSSIER_KOKORO SORTIE voix morceau/total
// DOSSIER_KOKORO contient node_modules (kokoro-js) et models/ (voir LISEZMOI.md).
import { existsSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { texteDe, TOUS } from '../../src/parties/phrases.js'

const [, , kokoro, sortie, voix, part = '1/1'] = process.argv
const charger = createRequire(`${kokoro}/x.js`)
const importer = async (nom) => { const m = await import(pathToFileURL(charger.resolve(nom))); return m.default ?? m }
const { env } = await importer('@huggingface/transformers')
const { KokoroTTS } = await importer('kokoro-js')
env.localModelPath = `${kokoro}/models/`
env.allowRemoteModels = false
const VOIX = { homme: 'bm_george', femme: 'bf_emma' }
const FOULE = { ouais: ['Yeeeah!', 'Woooo!', 'Yes!', 'Yaaay!', 'Come on!', 'Heeey!'], oh: ['Ooooh!', 'Oh no!', 'Awww!', 'Booo!'] }

const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' })
const dire = async (texte, voice, speed, fichier) => { if (!existsSync(fichier)) await (await tts.generate(texte, { voice, speed })).save(fichier) }
mkdirSync(`${sortie}/${voix}`, { recursive: true })

if (voix === 'foule') {
  for (const v of ['am_fenrir', 'am_michael', 'am_puck', 'bm_george', 'bm_fable', 'bf_emma', 'af_bella', 'af_heart']) {
    for (const [genre, cris] of Object.entries(FOULE)) for (const [i, c] of cris.entries()) await dire(c, v, 0.85, `${sortie}/foule/${genre}_${v}_${i}.wav`)
  }
} else {
  const [n, total] = part.split('/').map(Number)
  for (const id of [...TOUS, ...(voix === 'femme' ? ['s-180b'] : [])].filter((_, i) => i % total === n - 1)) {
    const fichier = `${sortie}/${voix}/${id}.wav`
    if (id === 's-180b') await dire('Eighty!', VOIX.femme, 0.8, fichier) // la femme crie son 180 en deux morceaux, l'homme d'une traite : plus clair pour chacun
    else if (id === 's-180') await dire(...(voix === 'femme' ? ['One hundred and', VOIX.femme, 1] : [texteDe(id), VOIX.homme, 0.8]), fichier)
    else await dire(texteDe(id), VOIX[voix], id.startsWith('r-') ? 1.15 : id.startsWith('s-') ? 1.05 : 1.1, fichier)
  }
}
