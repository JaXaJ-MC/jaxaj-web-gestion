import Groups from '@mui/icons-material/Groups'
import Event from '@mui/icons-material/Event'
import PointOfSale from '@mui/icons-material/PointOfSale'
import type { ReactNode } from 'react'
import { CHARTE } from './theme'

/** Les applications de l'outil de gestion : ce que propose le menu de la barre du haut et la page d'accueil. */
export interface Application { cle: string, nom: string, description: string, chemin: string, icone: ReactNode, couleur: string }

export const APPLICATIONS: Application[] = [
  { cle: 'membres', nom: 'Membres', description: 'Fiches, adhésions, cotisations, clubs et groupes', chemin: '/membres', icone: <Groups fontSize="large" />, couleur: CHARTE.jokerVert },
  { cle: 'caisse', nom: 'Caisse', description: 'Ouverture et fermeture de la caisse, tableaux de bord', chemin: '/caisse', icone: <PointOfSale fontSize="large" />, couleur: CHARTE.euskadiRouge },
  { cle: 'evenements', nom: 'Événements', description: 'Calendrier, séries, lieux et calendriers publics', chemin: '/evenements', icone: <Event fontSize="large" />, couleur: CHARTE.jokerViolet },
]

/** Celles qu'un compte peut ouvrir : il lui faut au moins un droit sur l'application. */
export const applicationsDe = (droits: string[]) => APPLICATIONS.filter((a) => droits.some((d) => d.startsWith(`${a.cle}:`)))

/** L'application d'une adresse (/membres/…, /evenements/…), null sur l'accueil et partout ailleurs. */
export const applicationDe = (chemin: string): string | null =>
  APPLICATIONS.find((a) => chemin === a.chemin || chemin.startsWith(`${a.chemin}/`))?.cle ?? null

/** La racine de l'application où l'on se trouve, ou l'accueil : là où mène le logo. */
export const racineDe = (chemin: string): string => APPLICATIONS.find((a) => a.cle === applicationDe(chemin))?.chemin ?? '/'
