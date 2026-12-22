import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Link, Navigate } from 'react-router'
import { useSession } from '../api/session'
import { applicationsDe } from '../applications'
import { useTitre } from '../titre'

/**
 * La racine du site : une seule application ouverte au compte, on y va directement ; plusieurs, on propose le choix ;
 * aucune, on le dit.
 */
export function Accueil() {
  const { utilisateur } = useSession()
  useTitre('Applications')
  const apps = applicationsDe(utilisateur?.droits ?? [])
  if (apps.length === 1) return <Navigate to={apps[0].chemin} replace />
  if (!apps.length) return <Alert severity="warning">Votre compte n'ouvre aucune application pour l'instant.</Alert>
  return (
    <Stack spacing={2}>
      <Typography variant="h1">Applications</Typography>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
        {apps.map((a) => (
          <Card key={a.cle}>
            <CardActionArea component={Link} to={a.chemin} sx={{ p: 1 }}>
              <CardContent>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  <Box sx={{ width: 64, height: 64, borderRadius: '50%', display: 'grid', placeItems: 'center', color: '#fff', bgcolor: a.couleur, flex: 'none' }}>{a.icone}</Box>
                  <Box>
                    <Typography variant="h2">{a.nom}</Typography>
                    <Typography variant="body2" color="text.secondary">{a.description}</Typography>
                  </Box>
                </Stack>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Box>
    </Stack>
  )
}
