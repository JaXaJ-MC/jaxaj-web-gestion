import { useCallback, useEffect, useState } from 'react'
import { type Caisse, type ChapitreCaisse, chapitres as chargerChapitres } from '../../api/caisse'

/** Un chapitre dont on tient la caisse, avec son état (caisses ouvertes, dernière fermeture, notes) et le nombre de chapitres qu'on tient. undefined = chargement, null = pas à vous. */
export function useChapitre(id: string) {
  const [chapitre, setChapitre] = useState<ChapitreCaisse | null | undefined>(undefined)
  const [nombre, setNombre] = useState(0)
  const [erreur, setErreur] = useState<string | null>(null)
  const recharger = useCallback(() => {
    chargerChapitres().then((l) => { setNombre(l.length); setChapitre(l.find((c) => c.id === id) ?? null); setErreur(null) }).catch(() => setErreur('Impossible de charger la caisse : réessayez.'))
  }, [id])
  useEffect(() => { recharger() }, [recharger])
  return { chapitre, erreur, recharger, nombre }
}

/** La caisse normale ouverte du chapitre, s'il y en a une (les caisses supplémentaires ont leur propre gestion). */
export const caisseNormale = (c: ChapitreCaisse | null | undefined): Caisse | null => c?.ouvertes.find((o) => !o.speciale) ?? null

export const nomCourt = (nom: string) => nom.replace('JaXaJ MC ', '')
