import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Link, useLocation, useParams } from 'react-router'
import { euros, eurosSignes } from '../../api/caisse'
import { aLeDroit } from '../../api/client'
import { Pastille } from '../../composants/Pastille'
import { useTitre } from '../../titre'
import { Supplementaires } from './Supplementaires'
import { caisseNormale, nomCourt, useChapitre } from './useChapitre'

const quand = (iso: string) => new Date(iso).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

interface Cloture { recettes: number, consomme: number, reglements: number }

/** Écran 1 : où en est la caisse du chapitre : dernière fermeture, notes en cours, et le bouton d'ouverture (ou de reprise de la soirée). */
export function AccueilCaisse() {
  const { chapitre: id = '' } = useParams()
  const { chapitre, erreur, recharger, nombre } = useChapitre(id)
  const cloture = (useLocation().state as { cloture?: Cloture } | null)?.cloture
  useTitre('Caisse')

  if (erreur) return <Alert severity="error">{erreur}</Alert>
  if (chapitre === undefined) return <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '40vh' }}><CircularProgress /></Box>
  if (chapitre === null) return <Alert severity="warning">Vous ne tenez pas la caisse de ce chapitre.</Alert>

  const ouverte = caisseNormale(chapitre)
  const f = chapitre.derniereFermeture
  return (
    <Stack spacing={2.5} sx={{ maxWidth: { xs: 560, md: 'none' }, mx: 'auto' }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', minHeight: 36 }}>
        {nombre > 1 ? <Button component={Link} to="/caisse" sx={{ ml: -1 }}>← Tous les chapitres</Button> : <span />}
        {aLeDroit('caisse', 'admin') && <Button component={Link} to="/caisse/tableau-de-bord" variant="outlined" size="small">Tableau de bord</Button>}
      </Stack>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Pastille couleurs={chapitre.couleurs} taille={26} />
        <Typography variant="h1">{nomCourt(chapitre.nom)}</Typography>
      </Stack>

      {cloture && (
        <Alert severity="success">
          Caisse fermée : <b>{eurosSignes(cloture.recettes)}</b> en espèces sur la soirée
          {(cloture.consomme > 0 || cloture.reglements > 0) && ` (dont ${euros(cloture.reglements)} de règlements de notes, et ${euros(cloture.consomme)} consommés à crédit)`}.
        </Alert>
      )}

      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, alignItems: 'start' }}>
      <Stack spacing={2.5}>
      <Card>
        <CardContent sx={{ '&:last-child': { pb: 2 } }}>
          <Typography variant="body2" color="text.secondary">Dernière fermeture de caisse</Typography>
          {f
            ? <><Typography sx={{ fontSize: '2rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{euros(f.total)}</Typography>
              <Typography variant="body2" color="text.secondary">{quand(f.le)} · c'est ce qu'il doit y avoir en caisse</Typography></>
            : <Typography color="text.secondary">Aucune fermeture enregistrée pour l'instant.</Typography>}
        </CardContent>
      </Card>

      <Card>
        <CardContent sx={{ '&:last-child': { pb: 2 } }}>
          <Typography variant="body2" color="text.secondary">Notes en cours</Typography>
          <Typography sx={{ fontSize: '2rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{euros(chapitre.notesEnCours.total)}</Typography>
          <Typography variant="body2" color="text.secondary">
            {chapitre.notesEnCours.personnes > 0 ? `dû par ${chapitre.notesEnCours.personnes} personne${chapitre.notesEnCours.personnes > 1 ? 's' : ''}` : 'personne ne doit rien'}
          </Typography>
          <Button component={Link} to={`/caisse/${id}/soiree`} sx={{ mt: 1, ml: -1 }}>Voir les notes</Button>
        </CardContent>
      </Card>
      </Stack>
      <Stack spacing={2.5}>

      {ouverte
        ? (
          <Stack spacing={1}>
            <Alert severity="info">Une caisse est ouverte depuis {quand(ouverte.ouverteLe)} (fonds {euros(ouverte.ouverture?.total ?? 0)}).</Alert>
            <Button component={Link} to={`/caisse/${id}/soiree`} variant="contained" size="large" sx={{ minHeight: 64, fontSize: '1.15rem' }}>Reprendre la soirée</Button>
          </Stack>
        )
        : <Button component={Link} to={`/caisse/${id}/ouverture`} variant="contained" size="large" sx={{ minHeight: 64, fontSize: '1.15rem' }}>Ouvrir la caisse</Button>}

      <Supplementaires chapitre={chapitre} onChange={recharger} />
      </Stack>
      </Box>
    </Stack>
  )
}
