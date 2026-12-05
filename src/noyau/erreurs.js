// Messages lisibles pour les erreurs renvoyées par les fonctions SQL (raise exception 'cle').
const MESSAGES = {
  non_connecte: 'Tu n’es plus connecté. Reconnecte-toi.',
  pas_membre: 'Tu ne fais pas (ou plus) partie de ce groupe.',
  pas_proprietaire: 'Seul le propriétaire du groupe peut faire ça.',
  proprietaire_reste: 'Le propriétaire ne peut pas quitter son groupe.',
  invitation_inconnue: 'Code d’invitation inconnu. Vérifie-le.',
  invitation_expiree: 'Cette invitation a expiré. Demande un nouveau lien.',
  membre_retire: 'Tu as été retiré de ce groupe : il faut voir avec son propriétaire.',
  discipline_invalide: 'Discipline introuvable ou archivée.',
  nombre_de_camps: 'Il faut entre 2 et 8 équipes.',
  camp_vide_ou_trop_grand: 'Chaque équipe compte de 1 à 6 joueurs.',
  joueur_en_double: 'Un même joueur est dans deux équipes.',
  joueur_hors_groupe: 'Un joueur ne fait pas partie du groupe.',
  rang_invalide: 'Indique qui a gagné.',
  confirmation_refusee: 'Seul un adversaire peut confirmer ce résultat.',
  contestation_refusee: 'Seul un adversaire peut contester ce résultat.',
  pas_en_attente: 'Ce résultat n’est plus en attente : actualise.',
  correction_refusee: 'Seuls les joueurs du match peuvent le corriger.',
  resultat_annule: 'Ce résultat a été annulé.',
  annulation_refusee: 'Seul l’auteur d’un résultat non confirmé peut l’annuler.',
  valeur_invalide: 'Valeur illisible.',
  preuve_invalide: 'La photo n’a pas été trouvée. Renvoie-la.',
  preuve_refusee: 'Seul l’auteur de la photo peut la retirer, et seuls l’auteur ou le joueur peuvent en ajouter une.',
  preuve_deja_la: 'Il y a déjà une preuve.',
  soiree_introuvable: 'Cette soirée est déjà terminée.',
  '23505': 'Ce nom existe déjà dans le groupe.',
  '23514': 'Valeur refusée : vérifie la longueur du nom.',
}

export function messageErreur(erreur) {
  if (!erreur) return null
  return MESSAGES[erreur.message] ?? MESSAGES[erreur.code] ?? 'Ça n’a pas marché. Vérifie ta connexion et réessaie.'
}
