import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'
import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { type Coupure, coupures as chargerCoupures, ouvrirCaisse } from '../../api/caisse'
import { DialogueComptage } from '../../composants/DialogueComptage'
import { useTitre } from '../../titre'
import { caisseNormale, nomCourt, useChapitre } from './useChapitre'

/** Écran 2 : comptage du fonds de caisse. Part de ce que la dernière fermeture a laissé, et dit l'écart en direct. */
export function OuvertureCaisse() {
  const { chapitre: id = '' } = useParams()
  const naviguer = useNavigate()
  const { chapitre, erreur } = useChapitre(id)
  const [billets, setBillets] = useState<Coupure[] | null>(null)
  const [libelle, setLibelle] = useState('')
  useTitre('Ouverture · Caisse')
  useEffect(() => { chargerCoupures().then(setBillets).catch(() => setBillets([])) }, [])

  if (erreur) return <Alert severity="error">{erreur}</Alert>
  if (chapitre === undefined || billets === null) return <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '40vh' }}><CircularProgress /></Box>
  if (chapitre === null) return <Navigate to="/caisse" replace />
  if (caisseNormale(chapitre)) return <Navigate to={`/caisse/${id}/soiree`} replace />

  const f = chapitre.derniereFermeture
  return (
    <DialogueComptage
      titre="Ouverture de la caisse"
      intro={<Typography color="text.secondary">{nomCourt(chapitre.nom)} : comptez le fonds de caisse avant de commencer.{f ? ' Les billets et pièces de la dernière fermeture sont déjà là : corrigez ce qui a changé.' : ''}</Typography>}
      coupures={billets}
      initial={f?.detail}
      habituels={chapitre.dernierDetail}
      attendu={f?.total}
      champs={<TextField label="Soirée (facultatif)" placeholder="Ouverture mensuelle, concert…" value={libelle} onChange={(e) => setLibelle(e.target.value)} fullWidth slotProps={{ htmlInput: { maxLength: 120 } }} />}
      validation="Ouvrir"
      onValider={async (detail, commentaire) => {
        await ouvrirCaisse({ chapitre: id, detail, commentaire, libelle })
        naviguer(`/caisse/${id}/soiree`, { replace: true })
      }}
      onFermer={() => naviguer(`/caisse/${id}`)}
    />
  )
}
