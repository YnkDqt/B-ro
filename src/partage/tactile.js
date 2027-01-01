// Sur ordinateur, la fenêtre de partage du système peut geler le navigateur (vu dans Vivaldi) : réservé aux écrans tactiles.
export const PARTAGE = Boolean(navigator.share) && window.matchMedia('(pointer: coarse)').matches
