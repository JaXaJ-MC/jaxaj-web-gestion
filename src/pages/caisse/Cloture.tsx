import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { type Coupure, coupures as chargerCoupures, fermerCaisse } from '../../api/caisse'
import { DialogueComptage } from '../../composants/DialogueComptage'
import { useTitre } from '../../titre'
import { caisseNormale, nomCourt, useChapitre } from './useChapitre'

/** Écran 4 : comptage de fin de soirée, avec le poids des notes ; puis retour à l'accueil avec le résultat de la soirée. */
export function ClotureCaisse() {
  const { chapitre: id = '' } = useParams()
  const [params] = useSearchParams()
  const naviguer = useNavigate()
  const { chapitre, erreur } = useChapitre(id)
  const [billets, setBillets] = useState<Coupure[] | null>(null)
  useTitre('Fermeture · Caisse')
  useEffect(() => { chargerCoupures().then(setBillets).catch(() => setBillets([])) }, [])

  if (erreur) return <Alert severity="error">{erreur}</Alert>
  if (chapitre === undefined || billets === null) return <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '40vh' }}><CircularProgress /></Box>
  const caisse = chapitre?.ouvertes.find((o) => o.id === params.get('caisse')) ?? caisseNormale(chapitre)
  if (!chapitre || !caisse) return <Navigate to={chapitre ? `/caisse/${id}` : '/caisse'} replace />

  return (
    <DialogueComptage
      titre="Fermeture de la caisse"
      intro={<Typography color="text.secondary">{nomCourt(chapitre.nom)}{caisse.speciale ? ` · ${caisse.nom}` : ''} : comptez tout ce qu'il y a dans la caisse. Le fonds d'ouverture est déjà saisi : ajustez avec + et −.</Typography>}
      coupures={billets}
      initial={caisse.ouverture?.detail}
      habituels={chapitre.dernierDetail}
      fondsOuverture={caisse.ouverture?.total ?? 0}
      notes={{ consomme: caisse.consommeCredit, reglements: caisse.reglements, enCours: chapitre.notesEnCours.total }}
      validation="Fermer"
      onValider={async (detail, commentaire) => {
        const c = await fermerCaisse(caisse.id, { detail, commentaire })
        naviguer(`/caisse/${id}`, { replace: true, state: { cloture: { recettes: c.recettes ?? 0, consomme: c.consommeCredit, reglements: c.reglements } } })
      }}
      onFermer={() => naviguer(`/caisse/${id}/soiree`)}
    />
  )
}
