# groupes
Groupes, membres, joueurs, invitations par lien (`?invitation=CODE`, 7 jours, 20 personnes), page du groupe (inviter, membres, disciplines, changer de groupe, quitter).
Droits en base (03_groupes.sql) : lecture réservée aux membres actifs ; écritures par fonctions SQL vérifiées.
`invitation.js` : lien et code, pur et testé. `useGroupes.js` : mes groupes et le groupe courant (`profils.groupe_courant`).
À venir : invités sans compte (écran après la V1), réintégrer un membre retiré.
