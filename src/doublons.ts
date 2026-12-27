/** L'écran des doublons prévient le menu (la pastille du nombre de groupes) quand il vient de fusionner ou d'écarter. */
export const DOUBLONS_CHANGES = 'doublons-changes'
export const signalerDoublons = () => window.dispatchEvent(new Event(DOUBLONS_CHANGES))
