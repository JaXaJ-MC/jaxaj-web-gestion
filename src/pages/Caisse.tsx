import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CircularProgress from '@mui/material/CircularProgress'
import Snackbar from '@mui/material/Snackbar'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import {
  type Caisse as CaisseT, type ChapitreCaisse, type Coupure, caisses, chapitres as chargerChapitres, coupures as chargerCoupures,
  euros, eurosSignes, fermerCaisse, ouvrirCaisse,
} from '../api/caisse'
import { aLeDroit } from '../api/client'
import { DialogueComptage } from '../composants/DialogueComptage'
import { Pastille } from '../composants/Pastille'
import { useTitre } from '../titre'

type Action = { type: 'ouvrir', chapitre: ChapitreCaisse, speciale: boolean } | { type: 'fermer', caisse: CaisseT }

const quand = (iso: string) => new Date(iso).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const jour = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })

/**
 * Application de la caisse, pensée pour le téléphone : pour chaque chapitre dont on tient la caisse, un gros bouton pour
 * l'ouvrir (comptage de début de soirée) ou la fermer (comptage de fin de soirée), puis les dernières soirées.
 */
export function Caisse() {
  useTitre('Caisse')
  const [liste, setListe] = useState<ChapitreCaisse[] | null>(null)
  const [recentes, setRecentes] = useState<CaisseT[]>([])
  const [billets, setBillets] = useState<Coupure[]>([])
  const [erreur, setErreur] = useState<string | null>(null)
  const [action, setAction] = useState<Action | null>(null)
  const [libelle, setLibelle] = useState('')
  const [nom, setNom] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  const charger = useCallback(() => {
    chargerChapitres().then(setListe).catch(() => setErreur('Impossible de charger les caisses : réessayez.'))
    caisses('?etat=fermee&limite=15').then(setRecentes).catch(() => setRecentes([]))
  }, [])
  useEffect(() => { charger(); chargerCoupures().then(setBillets).catch(() => setErreur('Impossible de charger les billets et pièces.')) }, [charger])

  const ouvrirDialogue = (a: Action) => { setLibelle(''); setNom(''); setAction(a) }
  const fini = (texte: string) => { setAction(null); setMessage(texte); charger() }

  const valider = async (detail: Record<string, number>, commentaire: string) => {
    if (action?.type === 'ouvrir') {
      if (action.speciale && !nom.trim()) throw new Error('Donnez un nom à cette caisse (bar, entrée, merch…).')
      await ouvrirCaisse({ chapitre: action.chapitre.id, detail, commentaire, libelle, speciale: action.speciale, ...(action.speciale ? { nom } : {}) })
      fini(`Caisse ouverte pour ${action.chapitre.nom}.`)
    } else if (action?.type === 'fermer') {
      const c = await fermerCaisse(action.caisse.id, { detail, commentaire })
      fini(`Caisse fermée : ${eurosSignes(c.recettes ?? 0)} sur la soirée.`)
    }
  }

  // Une personne qui ne tient que la caisse d'un chapitre n'a pas de choix à faire : elle va droit à son parcours.
  if (liste && liste.length === 1 && !aLeDroit('caisse', 'admin')) return <Navigate to={`/caisse/${liste[0].id}`} replace />
  if (erreur && !liste) return <Alert severity="error">{erreur}</Alert>
  if (!liste) return <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '40vh' }}><CircularProgress /></Box>

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 560, mx: 'auto' }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h1">Caisse</Typography>
        {aLeDroit('caisse', 'admin') && <Button component={Link} to="/caisse/tableau-de-bord" variant="outlined">Tableau de bord</Button>}
      </Stack>
      {erreur && <Alert severity="error" onClose={() => setErreur(null)}>{erreur}</Alert>}
      {liste.length === 0 && <Alert severity="info">Votre compte ne tient la caisse d'aucun chapitre.</Alert>}

      {liste.map((c) => {
        const normale = c.ouvertes.find((o) => !o.speciale)
        return (
          <Card key={c.id}>
            <CardContent>
              <Stack spacing={1.5}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Pastille couleurs={c.couleurs} taille={22} />
                  <Typography variant="h2" sx={{ fontSize: '1.25rem' }}>{c.nom}</Typography>
                </Stack>

                {c.ouvertes.filter((o) => o.speciale).map((o) => (
                  <Stack key={o.id} spacing={1} sx={{ p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
                    <Box>
                      <Typography sx={{ fontWeight: 600 }}>{o.speciale ? o.nom : 'Caisse ouverte'}{o.libelle ? ` · ${o.libelle}` : ''}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        Ouverte {quand(o.ouverteLe)} par {o.ouverture?.par} · fonds {euros(o.ouverture?.total ?? 0)}
                      </Typography>
                    </Box>
                    <Button variant="contained" color="secondary" size="large" onClick={() => ouvrirDialogue({ type: 'fermer', caisse: o })} sx={{ minHeight: 52 }}>
                      Fermer {o.speciale ? `« ${o.nom} »` : 'la caisse'}
                    </Button>
                  </Stack>
                ))}

                {normale && (
                  <Stack spacing={1} sx={{ p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
                    <Typography variant="body2" color="text.secondary">Caisse ouverte {quand(normale.ouverteLe)} par {normale.ouverture?.par} · fonds {euros(normale.ouverture?.total ?? 0)}</Typography>
                    <Button component={Link} to={`/caisse/${c.id}/soiree`} variant="contained" size="large" sx={{ minHeight: 52 }}>Reprendre la soirée</Button>
                  </Stack>
                )}
                <Button component={Link} to={`/caisse/${c.id}/soiree`} variant="outlined" sx={{ minHeight: 48, justifyContent: 'space-between' }}>
                  <span>Notes à crédit</span>
                  <span>{c.notesEnCours.total > 0 ? `${euros(c.notesEnCours.total)} dû · ${c.notesEnCours.personnes} pers.` : 'rien de dû'}</span>
                </Button>
                {!normale && (
                  <Button component={Link} to={`/caisse/${c.id}/ouverture`} variant="contained" size="large" sx={{ minHeight: 56 }}>
                    Ouvrir la caisse
                  </Button>
                )}
                {c.peutOuvrirSpeciale && (
                  <Button variant="outlined" onClick={() => ouvrirDialogue({ type: 'ouvrir', chapitre: c, speciale: true })} sx={{ minHeight: 44 }}>
                    Ouvrir une caisse supplémentaire (bar, entrée, merch…)
                  </Button>
                )}
              </Stack>
            </CardContent>
          </Card>
        )
      })}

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

      {action && <DialogueComptage
        titre={action.type === 'ouvrir' ? (action.speciale ? 'Nouvelle caisse' : 'Ouverture de la caisse') : 'Fermeture de la caisse'}
        intro={(
          <Typography color="text.secondary">
            {action.type === 'ouvrir'
              ? `${action.chapitre.nom} : comptez le fonds de caisse avant de commencer.`
              : `${action.caisse.chapitre}${action.caisse.speciale ? ` · ${action.caisse.nom}` : ''} : comptez tout ce qu'il y a dans la caisse.`}
          </Typography>
        )}
        coupures={billets}
        notes={action.type === 'fermer' ? { consomme: action.caisse.consommeCredit, reglements: action.caisse.reglements, enCours: liste.find((c) => c.id === action.caisse.chapitreId)?.notesEnCours.total ?? 0 } : undefined}
        initial={action.type === 'fermer' ? action.caisse.ouverture?.detail : undefined}
        habituels={(action.type === 'ouvrir' ? action.chapitre : liste.find((c) => c.id === action.caisse.chapitreId))?.dernierDetail}
        fondsOuverture={action.type === 'fermer' ? action.caisse.ouverture?.total ?? 0 : undefined}
        champs={action.type === 'ouvrir' && (
          <>
            {action.speciale && <TextField label="Nom de la caisse" placeholder="Bar, entrée, merch…" value={nom} onChange={(e) => setNom(e.target.value)} required fullWidth slotProps={{ htmlInput: { maxLength: 60 } }} />}
            <TextField label="Soirée (facultatif)" placeholder="Ouverture mensuelle, concert…" value={libelle} onChange={(e) => setLibelle(e.target.value)} fullWidth slotProps={{ htmlInput: { maxLength: 120 } }} />
          </>
        )}
        validation={action.type === 'ouvrir' ? 'Ouvrir' : 'Fermer'}
        onValider={valider}
        onFermer={() => setAction(null)} />}
      <Snackbar open={message !== null} autoHideDuration={6000} onClose={() => setMessage(null)} message={message} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
    </Stack>
  )
}
