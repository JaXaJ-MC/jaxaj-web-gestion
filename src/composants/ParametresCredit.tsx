import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { decider, enCentimes, type PersonneNote } from '../api/caisse'
import { ErreurApi } from '../api/client'

/**
 * Les réglages du crédit d'une personne dans un chapitre (administration de la caisse) : autoriser, refuser, revenir à la règle par défaut,
 * et le seuil de rappel de sa note. À remonter avec une `key` qui change quand la personne change, pour repartir de ses valeurs.
 */
export function ParametresCredit({ chapitre, personne, detail, onChange }: {
  chapitre: string, personne: string, detail: PersonneNote, onChange: () => void,
}) {
  const [seuil, setSeuil] = useState(detail.seuilRappel ? String(detail.seuilRappel / 100).replace('.', ',') : '')
  const [occupe, setOccupe] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  const agir = async (f: () => Promise<unknown>) => {
    setOccupe(true)
    setErreur(null)
    try { await f(); onChange() } catch (e) { setErreur(e instanceof ErreurApi ? e.message : e instanceof Error ? e.message : 'Une erreur est survenue : réessayez.') } finally { setOccupe(false) }
  }
  const decision = (d: 'defaut' | 'autorise' | 'refuse') => agir(() => decider({ chapitre, personne, decision: d, seuilRappel: detail.seuilRappel }))
  const derogation = (oui: boolean) => agir(() => decider({ chapitre, personne, decision: detail.decision === 'demande' ? 'defaut' : detail.decision, seuilRappel: detail.seuilRappel, derogation: oui }))
  const enregistrerSeuil = () => agir(async () => {
    const c = seuil.trim() === '' ? null : enCentimes(seuil)
    if (seuil.trim() !== '' && c === null) throw new Error('Montant invalide.')
    await decider({ chapitre, personne, decision: detail.decision === 'demande' ? 'defaut' : detail.decision, seuilRappel: c })
  })

  return (
    <Stack spacing={1} sx={{ p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
      <Typography sx={{ fontWeight: 600 }}>Administration</Typography>
      {erreur && <Alert severity="error" onClose={() => setErreur(null)}>{erreur}</Alert>}
      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
        {/* Une fiche incomplète n'ouvre aucun crédit, même autorisé : il ne reste que la dérogation, limitée à une ouverture de caisse. */}
        {detail.complete || detail.statut === 'refuse'
          ? <Button size="small" variant="outlined" disabled={occupe} onClick={() => decision('autorise')}>Autoriser le crédit</Button>
          : detail.derogation || detail.derogationAttente
            ? <Button size="small" variant="outlined" color="warning" disabled={occupe} onClick={() => derogation(false)}>Retirer l'autorisation temporaire</Button>
            : <Button size="small" variant="outlined" color="warning" disabled={occupe} onClick={() => derogation(true)}>Autoriser le crédit temporairement</Button>}
        <Button size="small" variant="outlined" color="error" disabled={occupe} onClick={() => decision('refuse')}>Refuser</Button>
        <Button size="small" disabled={occupe} onClick={() => decision('defaut')}>Règle par défaut</Button>
      </Stack>
      {(detail.derogation || detail.derogationAttente) && (
        <Typography variant="caption" color="text.secondary">
          {detail.derogation
            ? 'Crédit ouvert pour la caisse actuellement ouverte, malgré la fiche incomplète. Il se referme tout seul à sa fermeture.'
            : "Crédit accordé pour la prochaine ouverture de caisse de ce chapitre, malgré la fiche incomplète. Il se refermera à la fermeture de cette caisse."}
        </Typography>
      )}
      {!detail.complete && !detail.derogation && !detail.derogationAttente && detail.statut !== 'refuse' && (
        <Typography variant="caption" color="text.secondary">
          La fiche est incomplète : le crédit ne peut s'ouvrir que temporairement, pour une seule ouverture de caisse (la caisse ouverte, sinon la prochaine).
        </Typography>
      )}
      <Stack direction="row" spacing={1}>
        <TextField size="small" label="Seuil de rappel (€)" placeholder="45" value={seuil} onChange={(e) => setSeuil(e.target.value)} slotProps={{ htmlInput: { inputMode: 'decimal' } }} sx={{ flex: 1 }} />
        <Button disabled={occupe} onClick={enregistrerSeuil}>Enregistrer</Button>
      </Stack>
    </Stack>
  )
}
