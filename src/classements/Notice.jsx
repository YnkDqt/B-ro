import { Btn, Modal } from '../ui/atomes.jsx'

/** « Comment on compte les points ? » */
export function Notice({ ouvert, duree, onFermer }) {
  return (
    <Modal ouvert={ouvert} titre="Comment on compte les points ?" onFermer={onFermer} actions={<Btn variante="primaire" onClick={onFermer}>Compris</Btn>}>
      <div className="pile">
        <b>Un match</b>
        <p>À niveau égal, le gagnant prend 16 points au perdant. Battre plus fort que toi rapporte plus (jusqu’à 32), battre moins fort rapporte moins. Une égalité donne quelques points au moins bien classé.</p>
        <b>En équipe, ou chacun pour soi</b>
        <p>En équipe, on compare les niveaux moyens et tout le monde gagne ou perd pareil. Chacun pour soi, c’est comme un petit match contre chacun des autres, divisé par leur nombre.</p>
        <b>Par jeu</b>
        <p>Chacun démarre à 1000 dans chaque jeu. Ce niveau ne repart jamais à zéro.</p>
        <b>{duree.titre}</b>
        <p>On additionne tous les points gagnés et perdus, tous jeux confondus, plus vos objectifs réussis. {duree.aide} Il faut 3 matchs ou objectifs pour y entrer.</p>
        <b>Objectifs à points</b>
        <p>Vous décidez ensemble : « 10 km en 50:00 ou moins, 30 points ». Chacun gagne ces points une fois {duree.mois === 12 ? 'par an' : duree.mois ? 'par saison' : 'pour toutes'}, avec une photo. S’il y a plusieurs paliers sur le même record, seul le meilleur compte.</p>
        <b>Les records</b>
        <p>Battre un record ne rapporte pas de points, juste la gloire et une place sur le mur.</p>
      </div>
    </Modal>
  )
}
