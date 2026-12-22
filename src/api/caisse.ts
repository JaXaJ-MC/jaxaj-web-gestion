import { api } from './client'

export interface Coupure { valeur: number, libelle: string }
export interface Comptage { total: number, detail: Record<string, number>, par: string, le: string, commentaire: string | null }
export interface Caisse {
  id: string, chapitreId: string, chapitre: string, nom: string, speciale: boolean, libelle: string | null, commentaire: string | null
  ouverteLe: string, fermeeLe: string | null, soiree: string, etat: 'ouverte' | 'fermee'
  ouverture: Comptage | null, fermeture: Comptage | null, recettes: number | null
}
export interface ChapitreCaisse { id: string, nom: string, couleurs: string[], couleurTexte: string | null, ouvertes: Caisse[], dernierDetail: Record<string, number> | null, peutOuvrirSpeciale: boolean }
export interface LigneTableau {
  id: string, nom: string, couleurs: string[], couleurTexte: string | null
  soirees: number, ouvertes: number, recettes: number, meilleure: number, moyenne: number | null, derniereOuverture: string | null
}
export interface TableauDeBord {
  du: string, au: string
  global: { soirees: number, ouvertes: number, recettes: number, meilleure: number, moyenne: number | null }
  chapitres: LigneTableau[]
  parMois: { mois: string, chapitre: string, soirees: number, recettes: number }[]
}

export const coupures = () => api<Coupure[]>('caisse', '/api/coupures')
export const chapitres = () => api<ChapitreCaisse[]>('caisse', '/api/chapitres')
export const caisses = (requete = '') => api<Caisse[]>('caisse', `/api/caisses${requete}`)
export const ouvrirCaisse = (corps: { chapitre: string, detail: Record<string, number>, libelle?: string, commentaire?: string, speciale?: boolean, nom?: string }) =>
  api<Caisse>('caisse', '/api/caisses', { methode: 'POST', corps })
export const fermerCaisse = (id: string, corps: { detail: Record<string, number>, commentaire?: string }) =>
  api<Caisse>('caisse', `/api/caisses/${id}/fermeture`, { methode: 'POST', corps })
export const tableauDeBord = (du: string, au: string) => api<TableauDeBord>('caisse', `/api/tableau-de-bord?du=${du}&au=${au}`)

const formatEuros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
/** Un montant en centimes, en euros : « 1 234,50 € ». */
export const euros = (centimes: number) => formatEuros.format(centimes / 100)
/** Avec son signe : « +175,00 € », « −3,00 € » (les recettes d'une soirée peuvent être négatives). */
export const eurosSignes = (centimes: number) => (centimes > 0 ? '+' : centimes < 0 ? '−' : '') + euros(Math.abs(centimes))
