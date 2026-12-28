import Add from '@mui/icons-material/Add'
import Close from '@mui/icons-material/Close'
import Remove from '@mui/icons-material/Remove'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { type ReactNode, useState } from 'react'
import { type Coupure, euros, eurosSignes } from '../api/caisse'
import { ErreurApi } from '../api/client'

interface Props {
  titre: string
  /** Ce qu'on dit au-dessus du comptage : de quelle caisse il s'agit, ce qui a été compté à l'ouverture… */
  intro?: ReactNode
  coupures: Coupure[]
  /** Fonds compté à l'ouverture : à la fermeture, on montre en direct ce que la soirée a rapporté. */
  fondsOuverture?: number
  /** Comptage de départ (à la fermeture : celui de l'ouverture, qu'on n'a plus qu'à ajuster). */
  /** Les notes de la soirée (à la fermeture) : leur poids sur la recette. */
  /** Ce que la dernière fermeture a laissé (à l'ouverture) : l'écart avec le comptage s'affiche en direct. */
  attendu?: number
  notes?: { consomme: number, reglements: number, enCours: number }
  initial?: Record<string, number>
  /** Billets et pièces vus lors du dernier comptage du chapitre : ceux hors de la plage usuelle sont proposés d'emblée. */
  habituels?: Record<string, number> | null
  /** Champs propres à l'écran (libellé de la soirée, nom d'une caisse supplémentaire…). */
  champs?: ReactNode
  validation: string
  /** Appelé avec le détail { "2000": 3 } et le commentaire ; une erreur lancée est affichée. */
  onValider: (detail: Record<string, number>, commentaire: string) => Promise<void>
  onFermer: () => void
}

/**
 * Comptage des espèces, pensé pour le téléphone : plein écran, une ligne par billet ou pièce avec de grandes
 * touches − et +, le total toujours visible en bas avec le bouton de validation. Montée seulement quand on compte :
 * chaque ouverture repart d'un comptage vide.
 */
/** Plage affichée d'emblée : de 50 € à 10 centimes. Le reste s'ajoute au-dessus ou en dessous. */
const USUELLES = (v: number) => v >= 10 && v <= 5000

export function DialogueComptage({ attendu, notes, initial, habituels, titre, intro, coupures, fondsOuverture, champs, validation, onValider, onFermer }: Props) {
  const [nombres, setNombres] = useState<Record<number, number>>(() => Object.fromEntries(Object.entries(initial ?? {}).map(([v, n]) => [Number(v), n])))
  const [etendues, setEtendues] = useState<Set<number>>(() => new Set(
    [...Object.entries(initial ?? {}), ...Object.entries(habituels ?? {})].filter(([, n]) => n > 0).map(([v]) => Number(v)).filter((v) => !USUELLES(v))))
  const [commentaire, setCommentaire] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [aConfirmer, setAConfirmer] = useState(false)

  const affichees = coupures.filter((c) => USUELLES(c.valeur) || etendues.has(c.valeur))
  const auDessus = coupures.filter((c) => c.valeur > 5000 && !etendues.has(c.valeur)).at(-1)  // la plus proche de la plage
  const enDessous = coupures.find((c) => c.valeur < 10 && !etendues.has(c.valeur))
  /** En paysage, les coupures sont sur deux colonnes : le bouton « ajouter » du bas est la dernière case, à la suite des plus petites pièces. */
  const lignes = Math.ceil((affichees.length + (enDessous ? 1 : 0)) / 2)
  const ajouter = (c: Coupure) => setEtendues((s) => new Set(s).add(c.valeur))
  const total = coupures.reduce((t, c) => t + c.valeur * (nombres[c.valeur] ?? 0), 0)
  const regler = (valeur: number, n: number) => setNombres((x) => ({ ...x, [valeur]: Math.max(0, Math.min(10000, n)) }))

  const valider = async () => {
    setAConfirmer(false)
    setEnvoi(true)
    setErreur(null)
    const detail = Object.fromEntries(Object.entries(nombres).filter(([, n]) => n > 0).map(([v, n]) => [v, n]))
    try {
      await onValider(detail, commentaire)
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e.message : 'Enregistrement impossible : réessayez.')
      setEnvoi(false)
    }
  }

  return (
    <Dialog open onClose={envoi ? undefined : onFermer} fullScreen slotProps={{ paper: { sx: { maxWidth: { xs: 560, md: 1000 }, mx: 'auto', width: '100%', height: '100%' } } }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <Stack direction="row" sx={{ alignItems: 'center', px: 2, py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="h2" sx={{ flex: 1, fontSize: '1.2rem' }}>{titre}</Typography>
          <IconButton aria-label="Annuler" onClick={onFermer} disabled={envoi}><Close /></IconButton>
        </Stack>

        <Box sx={{ flex: 1, overflowY: 'auto', px: 2, py: 1.5, display: { md: 'grid' }, gap: 3, gridTemplateColumns: { md: 'minmax(200px, 1fr) minmax(0, 2.3fr)' }, alignContent: { md: 'start' }, alignItems: { md: 'start' } }}>
          <Box>
          {intro && <Box sx={{ mb: 1.5 }}>{intro}</Box>}
          {notes && (
            <Stack spacing={0.25} sx={{ mb: 2, p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
              <Typography sx={{ fontWeight: 600 }}>Notes à crédit</Typography>
              <Typography variant="body2">Consommé à crédit ce soir (pas dans la caisse) : <b>{euros(notes.consomme)}</b></Typography>
              <Typography variant="body2">Règlements de notes encaissés (dans la caisse) : <b>{euros(notes.reglements)}</b></Typography>
              <Typography variant="body2">Encore dû au chapitre, au total : <b>{euros(notes.enCours)}</b></Typography>
            </Stack>
          )}
          {champs && <Stack spacing={1.5} sx={{ mb: 2 }}>{champs}</Stack>}
          <TextField label="Remarque (facultatif)" value={commentaire} onChange={(e) => setCommentaire(e.target.value)} fullWidth multiline minRows={2}
            sx={{ mb: 2, display: { xs: 'none', md: 'flex' } }} disabled={envoi} slotProps={{ htmlInput: { maxLength: 500 } }} />
          </Box>
          <Box>
          {auDessus && <Button onClick={() => ajouter(auDessus)} sx={{ mb: 0.5 }}>+ Ajouter les {auDessus.libelle}</Button>}
          <Box sx={{ display: { xs: 'flex', md: 'grid' }, flexDirection: 'column', columnGap: 3, gridTemplateColumns: { md: 'repeat(2, minmax(0, 1fr))' }, gridAutoFlow: { md: 'column' }, gridTemplateRows: { md: `repeat(${lignes}, auto)` } }}>
            {affichees.map((c, i) => {
              const n = nombres[c.valeur] ?? 0
              return (
                <Stack key={c.valeur} direction="row" spacing={{ xs: 1, md: 0.5 }} sx={{ alignItems: 'center', py: 0.75, borderTop: { xs: i === 0 ? 0 : '1px solid', md: i % lignes === 0 ? 0 : '1px solid' }, borderColor: 'divider' }}>
                  <Typography sx={{ width: { xs: 64, md: 48 }, fontWeight: 600 }}>{c.libelle}</Typography>
                  <IconButton aria-label={`Un ${c.libelle} de moins`} onClick={() => regler(c.valeur, n - 1)} disabled={n === 0 || envoi}
                    sx={{ width: { xs: 48, md: 44 }, height: { xs: 48, md: 44 }, bgcolor: 'action.hover' }}><Remove /></IconButton>
                  <TextField value={n === 0 ? '' : n} placeholder="0" size="small" disabled={envoi}
                    onChange={(e) => regler(c.valeur, parseInt(e.target.value.replace(/\D/g, ''), 10) || 0)}
                    onFocus={(e) => e.target.select()}
                    slotProps={{ htmlInput: { inputMode: 'numeric', pattern: '[0-9]*', 'aria-label': `Nombre de ${c.libelle}`, style: { textAlign: 'center', fontSize: '1.15rem', fontWeight: 600 } } }}
                    sx={{ width: { xs: 84, md: 64 } }} />
                  <IconButton aria-label={`Un ${c.libelle} de plus`} onClick={() => regler(c.valeur, n + 1)} disabled={envoi}
                    sx={{ width: { xs: 48, md: 44 }, height: { xs: 48, md: 44 }, bgcolor: 'action.hover' }}><Add /></IconButton>
                  <Typography sx={{ flex: 1, textAlign: 'right', color: n ? 'text.primary' : 'text.disabled', fontVariantNumeric: 'tabular-nums' }}>
                    {euros(c.valeur * n)}
                  </Typography>
                </Stack>
              )
            })}
            {enDessous && <Box sx={{ pt: 0.5 }}><Button onClick={() => ajouter(enDessous)}>+ Ajouter les {enDessous.libelle}</Button></Box>}
          </Box>
          <TextField label="Remarque (facultatif)" value={commentaire} onChange={(e) => setCommentaire(e.target.value)} fullWidth multiline minRows={2}
            sx={{ mt: 2, display: { md: 'none' } }} disabled={envoi} slotProps={{ htmlInput: { maxLength: 500 } }} />
          </Box>
        </Box>

        <Box sx={{ borderTop: '1px solid', borderColor: 'divider', px: 2, py: 1.5, pb: 'max(12px, env(safe-area-inset-bottom))', bgcolor: 'background.paper' }}>
          {erreur && <Alert severity="error" sx={{ mb: 1 }}>{erreur}</Alert>}
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="caption" color="text.secondary">Total compté</Typography>
              <Typography sx={{ fontSize: '1.7rem', fontWeight: 700, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>{euros(total)}</Typography>
              {fondsOuverture !== undefined && (
                <Typography variant="body2" color={total - fondsOuverture >= 0 ? 'success.main' : 'warning.main'}>
                  Soirée : {eurosSignes(total - fondsOuverture)} en espèces (ouverture {euros(fondsOuverture)})
                </Typography>
              )}
              {attendu !== undefined && (
                <Typography variant="body2" color={total === attendu ? 'success.main' : 'warning.main'}>
                  {total === attendu ? `Conforme à la dernière fermeture (${euros(attendu)})` : `Dernière fermeture : ${euros(attendu)} · écart ${eurosSignes(total - attendu)}`}
                </Typography>
              )}
              {fondsOuverture !== undefined && notes && (notes.consomme > 0 || notes.reglements > 0) && (
                <Typography variant="body2" color="text.secondary">
                  Avec les notes : {eurosSignes(total - fondsOuverture - notes.reglements + notes.consomme)} de ventes
                </Typography>
              )}
            </Box>
            <Button variant="contained" size="large" onClick={() => (fondsOuverture !== undefined && total === fondsOuverture ? setAConfirmer(true) : valider())} disabled={envoi} sx={{ minHeight: 56, px: 3 }}>{envoi ? 'Enregistrement…' : validation}</Button>
          </Stack>
        </Box>
      </Box>
      <Dialog open={aConfirmer} onClose={() => setAConfirmer(false)}>
        <DialogTitle>Aucune recette ?</DialogTitle>
        <DialogContent>
          <Typography>Le total compté ({euros(total)}) est exactement le fonds d'ouverture : la soirée n'a rien rapporté. Est-ce bien le cas, et avez-vous recompté ?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAConfirmer(false)}>Recompter</Button>
          <Button variant="contained" onClick={valider}>Oui, fermer</Button>
        </DialogActions>
      </Dialog>
    </Dialog>
  )
}
