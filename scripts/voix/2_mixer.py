"""Met l'ambiance : intonation plus vive, voix poussée sur les gros scores, compression, salle, public. Usage : python3 2_mixer.py BRUT SORTIE [voix…]"""
import os
import random
import subprocess
import sys
from multiprocessing import Pool

import numpy as np
import parselmouth
from parselmouth.praat import call
from scipy.signal import butter, fftconvolve, sosfilt

SR = 24000


def lire(chemin):
    x = parselmouth.Sound(chemin).values[0]
    fort = np.flatnonzero(np.abs(x) > 0.02 * np.abs(x).max())
    return x[max(0, fort[0] - 240): fort[-1] + 1200]


def filtre(x, bas, haut):
    return sosfilt(butter(2, [bas, haut], 'band', fs=SR, output='sos'), x)


def intonation(x, relief=1.0, haut=1.0, fin=1.0, depuis=0.6):
    """relief : écarts de hauteur grossis ; haut : voix montée ; fin : durée de la fin de phrase, étirée à partir de `depuis`."""
    son = parselmouth.Sound(x, SR)
    m = call(son, 'To Manipulation', 0.01, 75, 500)
    hauteur = call(m, 'Extract pitch tier')
    if call(hauteur, 'Get number of points') > 2:
        milieu = call(son.to_pitch(None, 75, 500), 'Get quantile', 0, 0, 0.5, 'Hertz')
        call(hauteur, 'Formula', f'min(480, {milieu * haut} * (self / {milieu}) ^ {relief})')
        call([m, hauteur], 'Replace pitch tier')
    if fin != 1.0:
        t, duree = son.duration, call('Create DurationTier', 'd', 0, son.duration)
        for quand, combien in ((0, 1), (t * depuis - 0.03, 1), (t * depuis + 0.03, fin), (t * 0.9, fin), (t, 1.2)):
            call(duree, 'Add point', quand, combien)
        call([m, duree], 'Replace duration tier')
    return call(m, 'Get resynthesis (overlap-add)').values[0]


def etirer_180(x):
    """« Eighty! » crié : les deux voyelles s'allongent, le « t » reste net."""
    e = np.sqrt(fftconvolve(x ** 2, np.ones(480) / 480, 'same'))
    a, b = int(len(x) * 0.25), int(len(x) * 0.7)
    creux = (a + int(np.argmin(e[a:b]))) / SR
    t = len(x) / SR
    son = parselmouth.Sound(x, SR)
    m, duree = call(son, 'To Manipulation', 0.01, 75, 500), call('Create DurationTier', 'd', 0, t)
    for quand, combien in ((0, 1), (0.05, 3.2), (creux - 0.09, 3.2), (creux - 0.05, 1), (creux + 0.07, 1), (creux + 0.1, 2.6), (t - 0.06, 2.6), (t, 1)):
        call(duree, 'Add point', quand, combien)
    call([m, duree], 'Replace duration tier')
    return call(m, 'Get resynthesis (overlap-add)').values[0]


def salle(duree, graine):
    n = int(duree * SR)
    r = np.random.default_rng(graine).standard_normal(n) * np.exp(-6 * np.arange(n) / n)
    r = filtre(r, 200, 5000)
    return r / np.sqrt((r ** 2).sum())


def compresser(x, seuil=0.12, taux=3.5):
    enveloppe = np.sqrt(np.maximum(1e-9, fftconvolve(x ** 2, np.ones(480) / 480, 'same')))
    return x * np.where(enveloppe > seuil, (enveloppe / seuil) ** (1 / taux - 1), 1)


def finir(x, force=0.2, mouille=0.14, duree=0.45):
    x = filtre(x, 90, 11000)
    x = x + 0.5 * filtre(x, 2200, 4800)
    x = compresser(x / np.abs(x).max())
    x = np.concatenate([x, np.zeros(int(duree * SR * 0.7))])
    x = x + mouille * fftconvolve(x, salle(duree, 1))[: len(x)]
    actif = np.abs(x) > 0.05 * np.abs(x).max()
    x = np.tanh(x * force / np.sqrt((x[actif] ** 2).mean()) * 1.1)
    x[-1200:] *= np.linspace(1, 0, 1200)
    return x * 0.95 / max(0.95, np.abs(x).max())


def ecrire(x, chemin):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '40k', chemin],
                   input=x.astype(np.float32).tobytes(), check=True)


def phrase(tache):
    brut, sortie, voix, id_ = tache
    x, relief = lire(f'{brut}/{voix}/{id_}.wav'), 1.35 if voix == 'homme' else 1.7
    genre, _, n = id_.partition('-')
    n = int(n or 0)
    if id_ == 's-180' and voix == 'homme':
        eighty = int(len(x) * 0.58)
        x = intonation(x, 1.2, 1.1)
        x = np.concatenate([x[:eighty], etirer_180(x[eighty:])])
    elif id_ == 's-180':
        x = np.concatenate([intonation(x, 1.2, 1.2, 1.2), etirer_180(intonation(lire(f'{brut}/{voix}/s-180b.wav'), 1.2, 1.26))])
    elif genre == 's':
        niveau = 3 if n >= 140 else 2 if n >= 100 else 1 if n >= 60 else 0
        x = intonation(x, relief, (1.02, 1.07, 1.13, 1.22)[niveau], (1, 1.05, 1.2, 1.45)[niveau])
    elif genre == 'r':
        x = intonation(x, 1.1)
    elif genre in ('match', 'manche', 'debut', 'bravo'):
        x = intonation(x, relief, 1.15, 1.35)
    else:
        x = intonation(x, relief, 1.06)
    ecrire(finir(x, 0.24 if genre in ('match', 'manche', 'bravo') or n >= 100 and genre == 's' else 0.2), f'{sortie}/{voix}/{id_}.mp3')


def foule(brut, sortie):
    """Un public fabriqué : les mêmes cris dits par huit voix, décalés et transposés, plus des applaudissements."""
    hasard, bruit = random.Random(7), np.random.default_rng(7)
    fichiers = sorted(os.listdir(f'{brut}/foule'))
    for nom, cri, duree, monde, claques, etire in (('ouais', 'ouais', 2.0, 45, 160, 1.4), ('folie', 'ouais', 3.8, 130, 900, 1.8), ('oh', 'oh', 2.0, 45, 0, 1.6)):
        x = np.zeros(int((duree + 1.5) * SR))
        choix = [f for f in fichiers if f.startswith(cri + '_')]
        for _ in range(monde):
            s = intonation(lire(f'{brut}/foule/{hasard.choice(choix)}'), 1.2, hasard.uniform(0.85, 1.3), etire * hasard.uniform(0.7, 1.3), 0.2)
            d = int(hasard.betavariate(1, 3) * duree * 0.7 * SR)
            s = s[: len(x) - d]
            x[d: d + len(s)] += s / np.abs(s).max() * hasard.uniform(0.3, 1)
        x /= np.abs(x).max()
        for _ in range(claques):
            d = int(hasard.uniform(0.15, duree) * SR)
            c = filtre(bruit.standard_normal(500) * np.exp(-np.arange(500) / 70), hasard.uniform(700, 1100), hasard.uniform(2000, 3500))
            x[d: d + 500] += c * hasard.uniform(0.05, 0.22)
        fondu = np.clip((duree - np.arange(len(x)) / SR) / (duree * 0.45), 0, 1)
        ecrire(finir(x * fondu, 0.16, 0.5, 0.9)[: int((duree + 0.5) * SR)], f'{sortie}/foule/{nom}.mp3')


if __name__ == '__main__':
    brut, sortie, *voix = sys.argv[1:]
    for v in voix or ['homme', 'femme', 'foule']:
        os.makedirs(f'{sortie}/{v}', exist_ok=True)
        if v == 'foule':
            foule(brut, sortie)
        else:
            ids = [f[:-4] for f in sorted(os.listdir(f'{brut}/{v}')) if f != 's-180b.wav']
            with Pool(4) as p:
                p.map(phrase, [(brut, sortie, v, i) for i in ids], chunksize=8)
