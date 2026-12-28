import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { type Caisse as CaisseT, type ChapitreCaisse, caisses, chapitres as chargerChapitres, euros, eurosSignes } from '../api/caisse'
import { aLeDroit } from '../api/client'
import { Pastille } from '../composants/Pastille'
import { useTitre } from '../titre'

const jour = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })

/**
 * Entrée de la caisse. Qui n'a qu'un chapitre (administrateur ou non) va droit à l'accueil de ce chapitre ; qui en a plusieurs
 * choisit le sien ici, avec les dernières soirées et le tableau de bord.
 */
export function Caisse() {
  useTitre('Caisse')
  const [liste, setListe] = useState<ChapitreCaisse[] | null>(null)
  const [recentes, setRecentes] = useState<CaisseT[]>([])
  const [erreur, setErreur] = useState<string | null>(null)
  useEffect(() => {
    chargerChapitres().then(setListe).catch(() => setErreur('Impossible de charger les caisses : réessayez.'))
    caisses('?etat=fermee&limite=15').then(setRecentes).catch(() => setRecentes([]))
  }, [])

  if (liste && liste.length === 1) return <Navigate to={`/caisse/${liste[0].id}`} replace />
  if (erreur) return <Alert severity="error">{erreur}</Alert>
  if (!liste) return <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '40vh' }}><CircularProgress /></Box>

  return (
    <Stack spacing={2.5} sx={{ maxWidth: { xs: 560, md: 'none' }, mx: 'auto' }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h1">Caisse</Typography>
        {aLeDroit('caisse', 'admin') && <Button component={Link} to="/caisse/tableau-de-bord" variant="outlined">Tableau de bord</Button>}
      </Stack>
      {liste.length === 0 && <Alert severity="info">Votre compte ne tient la caisse d'aucun chapitre.</Alert>}

      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
      {liste.map((c) => {
        const normale = c.ouvertes.find((o) => !o.speciale)
        return (
          <Card key={c.id}>
            <CardActionArea component={Link} to={`/caisse/${c.id}`}>
              <CardContent>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
                  <Pastille couleurs={c.couleurs} taille={22} />
                  <Typography variant="h2" sx={{ fontSize: '1.25rem', flex: 1 }}>{c.nom}</Typography>
                </Stack>
                <Typography color={normale ? 'success.main' : 'text.secondary'} sx={{ fontWeight: normale ? 600 : 400 }}>
                  {normale ? 'Caisse ouverte' : 'Caisse fermée'}{c.ouvertes.length > (normale ? 1 : 0) ? ` · ${c.ouvertes.length - (normale ? 1 : 0)} supplémentaire${c.ouvertes.length - (normale ? 1 : 0) > 1 ? 's' : ''}` : ''}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {c.notesEnCours.total > 0 ? `${euros(c.notesEnCours.total)} de notes en cours (${c.notesEnCours.personnes} pers.)` : 'aucune note en cours'}
                </Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        )
      })}
      </Box>

      {recentes.length > 0 && (
        <Stack spacing={1}>
          <Typography variant="h2" sx={{ fontSize: '1.1rem' }}>Dernières soirées</Typography>
          {recentes.map((r) => (
            <Stack key={r.id} direction="row" spacing={1} sx={{ alignItems: 'center', py: 0.75, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography noWrap>{jour(r.soiree)} · {r.chapitre.replace('JaXaJ MC ', '')}{r.speciale ? ` · ${r.nom}` : ''}</Typography>
                {r.libelle && <Typography variant="body2" color="text.secondary" noWrap>{r.libelle}</Typography>}
              </Box>
              <Typography sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }} color={(r.recettes ?? 0) < 0 ? 'warning.main' : 'text.primary'}>
                {eurosSignes(r.recettes ?? 0)}
              </Typography>
            </Stack>
          ))}
        </Stack>
      )}
    </Stack>
  )
}
