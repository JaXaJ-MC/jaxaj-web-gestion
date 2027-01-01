import { api } from './client'
import type { Activite } from './types'

export interface Coupure { valeur: number, libelle: string }
export interface Comptage { total: number, detail: Record<string, number>, par: string, le: string, commentaire: string | null }
export interface Caisse {
  id: string, chapitreId: string, chapitre: string, nom: string, speciale: boolean, libelle: string | null, commentaire: string | null
  ouverteLe: string, fermeeLe: string | null, soiree: string, etat: 'ouverte' | 'fermee'
  ouverture: Comptage | null, fermeture: Comptage | null, recettes: number | null, consommeCredit: number, reglements: number
}
export interface DerniereFermeture { total: number, detail: Record<string, number>, le: string, caisseId: string }
export interface ChapitreCaisse {
  id: string, nom: string, couleurs: string[], couleurTexte: string | null, ouvertes: Caisse[], derniereFermeture: DerniereFermeture | null, notesEnCours: { total: number, personnes: number }, dernierDetail: Record<string, number> | null, peutOuvrirSpeciale: boolean
}
export interface LigneTableau {
  id: string, nom: string, couleurs: string[], couleurTexte: string | null
  soirees: number, ouvertes: number, recettes: number, meilleure: number, moyenne: number | null, derniereOuverture: string | null
}
export interface TableauDeBord {
  du: string, au: string
  global: { soirees: number, ouvertes: number, recettes: number, meilleure: number, moyenne: number | null }
  chapitres: LigneTableau[]
  parMois: { mois: string, chapitre: string, soirees: number, recettes: number }[]
  notes: NotesTableau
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

// ------------------------------------------------------------------ notes à crédit

export type StatutNote = 'autorise' | 'fiche_incomplete' | 'a_valider' | 'demande' | 'refuse'
export const STATUTS_NOTE: Record<StatutNote, { libelle: string, couleur: 'success' | 'warning' | 'error' | 'default' }> = {
  autorise: { libelle: 'Crédit ouvert', couleur: 'success' },
  fiche_incomplete: { libelle: 'Fiche incomplète', couleur: 'warning' },
  a_valider: { libelle: 'À valider', couleur: 'default' },
  demande: { libelle: 'Validation demandée', couleur: 'warning' },
  refuse: { libelle: 'Refusé', couleur: 'error' },
}
export interface PersonneNote {
  id: string, nom: string, prenom: string | null, surnom: string | null, complete: boolean, manquants: string[]
  categorie: string | null, seuilRappel: number | null, seuil: number, solde: number, statut: StatutNote, parDefaut: boolean
  /** Décision de l'administration (`defaut` sans décision) ; `derogation` : crédit ouvert exceptionnellement pour la caisse ouverte ; `derogationAttente` : accordé d'avance, pour la prochaine ouverture. */
  decision: 'defaut' | 'demande' | 'autorise' | 'refuse', derogation: boolean, derogationAttente: boolean
}
export interface LigneNote { id: string, type: 'consommation' | 'reglement', montant: number, par: string, le: string, caisseId: string, annulable: boolean, annulee: boolean, annuleeLe: string | null, annuleePar: string | null }
export interface DetailNote extends PersonneNote { lignes: LigneNote[], plafond: number }
export interface ReponseConsommation { solde: number, seuil: number, alerte: boolean, depassePlafond: boolean }

/** Le nom de route s'il y en a un, sinon « prénom nom ». */
export const nomComplet = (p: Pick<PersonneNote, 'nom' | 'prenom' | 'surnom'>) => p.surnom?.trim() || [p.prenom, p.nom].filter(Boolean).join(' ')

export const notes = (chapitre: string, q = '') =>
  api<{ seuilDefaut: number, plafond: number, personnes: PersonneNote[] }>('caisse', `/api/notes?chapitre=${chapitre}&q=${encodeURIComponent(q)}`)
export const detailNote = (chapitre: string, personne: string) => api<DetailNote>('caisse', `/api/notes/personnes/${personne}?chapitre=${chapitre}`)
export const consommer = (caisse: string, personne: string, montant: number) =>
  api<ReponseConsommation>('caisse', '/api/notes/consommation', { methode: 'POST', corps: { caisse, personne, montant } })
export const regler = (caisse: string, personne: string, montant: number | 'tout') =>
  api<{ solde: number, regle: number }>('caisse', '/api/notes/reglement', { methode: 'POST', corps: montant === 'tout' ? { caisse, personne, tout: true } : { caisse, personne, montant } })
export const annulerLigne = (id: string) => api<{ solde: number }>('caisse', `/api/notes/lignes/${id}`, { methode: 'DELETE' })
export const demanderValidation = (chapitre: string, personne: string) =>
  api<PersonneNote>('caisse', '/api/notes/demande', { methode: 'POST', corps: { chapitre, personne } })
export const decider = (corps: { chapitre: string, personne: string, decision: 'defaut' | 'autorise' | 'refuse', seuilRappel?: number | null, commentaire?: string, derogation?: boolean }) =>
  api<PersonneNote>('caisse', '/api/notes/autorisations', { methode: 'PUT', corps })
export const autorisations = (chapitre: string) =>
  api<(PersonneNote & { decision: string, commentaire: string | null })[]>('caisse', `/api/notes/autorisations?chapitre=${chapitre}`)

/** « 12,5 » ou « 12.50 » → 1250 centimes ; null si ce n'est pas un montant. */
export function enCentimes(saisie: string): number | null {
  const v = Number(saisie.trim().replace(',', '.'))
  return Number.isFinite(v) && v > 0 ? Math.round(v * 100) : null
}

export interface NotesTableau {
  global: { enCours: number, debiteurs: number, consomme: number, regle: number }
  chapitres: Record<string, { enCours: number, debiteurs: number, consomme: number, regle: number }>
  parMois: { mois: string, chapitre: string, solde: number }[]
  mauvaisPayeurs: { chapitre: string, chapitreNom: string, personne: string, nom: string, prenom: string | null, surnom: string | null, solde: number, depuis: string | null, jours: number | null }[]
}

export const activiteCaisse = (personne: string, limite: number | null) =>
  api<Activite>('caisse', `/api/personnes/${personne}/activite${limite === null ? '' : `?limite=${limite}`}`)
