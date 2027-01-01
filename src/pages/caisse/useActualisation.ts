import { useEffect } from 'react'

/**
 * Relance `actualiser` toutes les `delai` millisecondes tant que l'écran est visible, et dès qu'il le redevient
 * (application rouverte, tablette réveillée). Les applications installées en plein écran n'ont ni bouton ni geste
 * pour recharger la page : sans cela, ce qu'un autre appareil a saisi n'apparaît jamais.
 */
export function useActualisation(actualiser: () => void, delai = 15000) {
  useEffect(() => {
    const visible = () => document.visibilityState === 'visible'
    const minuterie = setInterval(() => { if (visible()) actualiser() }, delai)
    const retour = () => { if (visible()) actualiser() }
    document.addEventListener('visibilitychange', retour)
    window.addEventListener('focus', retour)
    return () => {
      clearInterval(minuterie)
      document.removeEventListener('visibilitychange', retour)
      window.removeEventListener('focus', retour)
    }
  }, [actualiser, delai])
}
