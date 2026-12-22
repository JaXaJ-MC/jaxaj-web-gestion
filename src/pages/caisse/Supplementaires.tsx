import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { type Caisse, type ChapitreCaisse, type Coupure, coupures as chargerCoupures, euros, fermerCaisse, ouvrirCaisse } from '../../api/caisse'
import { DialogueComptage } from '../../composants/DialogueComptage'

type Action = { type: 'ouvrir' } | { type: 'fermer', caisse: Caisse }

const quand = (iso: string) => new Date(iso).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/**
 * Caisses supplémentaires d'un chapitre (bar, entrée, merch d'un événement) : celles qui sont ouvertes, avec leur fermeture,
 * et pour l'administration le bouton d'ouverture d'une nouvelle. Les notes d'une soirée se rattachent à la caisse choisie sur l'écran de la soirée.
 */
export function Supplementaires({ chapitre, onChange }: { chapitre: ChapitreCaisse, onChange: () => void }) {
  const [billets, setBillets] = useState<Coupure[]>([])
  const [action, setAction] = useState<Action | null>(null)
  const [nom, setNom] = useState('')
  const [libelle, setLibelle] = useState('')
  useEffect(() => { chargerCoupures().then(setBillets).catch(() => setBillets([])) }, [])

  const speciales = chapitre.ouvertes.filter((o) => o.speciale)
  if (speciales.length === 0 && !chapitre.peutOuvrirSpeciale) return null
  const fini = () => { setAction(null); onChange() }

  return (
    <Stack spacing={1.5}>
      <Typography variant="h2" sx={{ fontSize: '1.1rem' }}>Caisses supplémentaires</Typography>
      {speciales.map((o) => (
        <Stack key={o.id} spacing={1} sx={{ p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
          <Box>
            <Typography sx={{ fontWeight: 600 }}>{o.nom}{o.libelle ? ` · ${o.libelle}` : ''}</Typography>
            <Typography variant="body2" color="text.secondary">Ouverte {quand(o.ouverteLe)} par {o.ouverture?.par} · fonds {euros(o.ouverture?.total ?? 0)}</Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button component={Link} to={`/caisse/${chapitre.id}/soiree`} variant="outlined" sx={{ flex: 1, minHeight: 48 }}>Notes</Button>
            <Button variant="contained" color="secondary" onClick={() => { setNom(''); setLibelle(''); setAction({ type: 'fermer', caisse: o }) }} sx={{ flex: 1, minHeight: 48 }}>Fermer « {o.nom} »</Button>
          </Stack>
        </Stack>
      ))}
      {chapitre.peutOuvrirSpeciale && (
        <Button variant="outlined" onClick={() => { setNom(''); setLibelle(''); setAction({ type: 'ouvrir' }) }} sx={{ minHeight: 48 }}>
          Caisse supplémentaire (bar, entrée, merch…)
        </Button>
      )}

      {action && (
        <DialogueComptage
          titre={action.type === 'ouvrir' ? 'Nouvelle caisse' : `Fermeture · ${action.caisse.nom}`}
          intro={<Typography color="text.secondary">{action.type === 'ouvrir' ? `${chapitre.nom} : comptez le fonds de cette caisse avant de commencer.` : `Comptez tout ce qu'il y a dans « ${action.caisse.nom} ».`}</Typography>}
          coupures={billets}
          habituels={chapitre.dernierDetail}
          initial={action.type === 'fermer' ? action.caisse.ouverture?.detail : undefined}
          fondsOuverture={action.type === 'fermer' ? action.caisse.ouverture?.total ?? 0 : undefined}
          notes={action.type === 'fermer' ? { consomme: action.caisse.consommeCredit, reglements: action.caisse.reglements, enCours: chapitre.notesEnCours.total } : undefined}
          champs={action.type === 'ouvrir' && (
            <>
              <TextField label="Nom de la caisse" placeholder="Bar, entrée, merch…" value={nom} onChange={(e) => setNom(e.target.value)} required fullWidth slotProps={{ htmlInput: { maxLength: 60 } }} />
              <TextField label="Soirée (facultatif)" placeholder="Concert, fête…" value={libelle} onChange={(e) => setLibelle(e.target.value)} fullWidth slotProps={{ htmlInput: { maxLength: 120 } }} />
            </>
          )}
          validation={action.type === 'ouvrir' ? 'Ouvrir' : 'Fermer'}
          onValider={async (detail, commentaire) => {
            if (action.type === 'ouvrir') {
              if (!nom.trim()) throw new Error('Donnez un nom à cette caisse (bar, entrée, merch…).')
              await ouvrirCaisse({ chapitre: chapitre.id, detail, commentaire, libelle, speciale: true, nom })
            } else {
              await fermerCaisse(action.caisse.id, { detail, commentaire })
            }
            fini()
          }}
          onFermer={() => setAction(null)}
        />
      )}
    </Stack>
  )
}
