import { Btn } from '../ui/atomes.jsx'

/** Couper ou remettre la voix. voix : useVoix(). */
export const BoutonVoix = ({ voix }) => voix.possible && <Btn onClick={voix.basculer}>Voix : {voix.active ? 'oui' : 'non'}</Btn>
