# voix
Fabrique les sons de `public/voix` (arbitre des fléchettes). Rien d'ici ne part dans l'app ; à relancer seulement si `src/parties/phrases.js` change.
Voix de synthèse Kokoro-82M (licence Apache 2.0), voix `bm_george` et `bf_emma`. Le public est fabriqué avec les mêmes voix superposées : aucun enregistrement de personne réelle.

1. Un dossier à part, hors du dépôt : `npm i kokoro-js`, et le modèle `onnx-community/Kokoro-82M-v1.0-ONNX` (Hugging Face) dans `models/`.
2. `node scripts/voix/1_dire.mjs DOSSIER BRUT homme`, puis `femme`, puis `foule` : une phrase déjà faite n'est pas refaite.
3. `pip install numpy scipy praat-parselmouth`, ffmpeg, puis `python3 scripts/voix/2_mixer.py BRUT public/voix`.
4. Monter `VERSION` dans `src/parties/lecteurVoix.js` si un son existant a changé.
