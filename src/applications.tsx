import Groups from '@mui/icons-material/Groups'
import Event from '@mui/icons-material/Event'
import type { ReactNode } from 'react'
import { CHARTE } from './theme'

/** Les applications de l'outil de gestion : ce que propose le menu de la barre du haut et la page d'accueil. */
export interface Application { cle: string, nom: string, description: string, chemin: string, icone: ReactNode, couleur: string }

export const APPLICATIONS: Application[] = [
  { cle: 'membres', nom: 'Membres', description: 'Fiches, adhésions, cotisations, clubs et groupes', chemin: '/liste', icone: <Groups fontSize="large" />, couleur: CHARTE.jokerVert },
  { cle: 'evenements', nom: 'Événements', description: 'Calendrier, séries, lieux et calendriers publics', chemin: '/agenda', icone: <Event fontSize="large" />, couleur: CHARTE.jokerViolet },
]

/** Celles qu'un compte peut ouvrir : il lui faut au moins un droit sur l'application. */
export const applicationsDe = (droits: string[]) => APPLICATIONS.filter((a) => droits.some((d) => d.startsWith(`${a.cle}:`)))

/** L'application d'une adresse, null sur l'accueil. */
export const applicationDe = (chemin: string): string | null => (chemin === '/' ? null : chemin.startsWith('/agenda') ? 'evenements' : 'membres')
