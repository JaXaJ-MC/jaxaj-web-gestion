import Close from '@mui/icons-material/Close'
import Undo from '@mui/icons-material/Undo'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useCallback, useEffect, useState } from 'react'
import { alpha } from '@mui/material/styles'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import {
  type Caisse, type DetailNote, type PersonneNote, type StatutNote, annulerLigne, consommer, decider,
  demanderValidation, detailNote, enCentimes, euros, nomComplet, notes, regler,
} from '../../api/caisse'
import { ErreurApi, aLeDroit } from '../../api/client'
import { useTitre } from '../../titre'
import { nomCourt, useChapitre } from './useChapitre'

const STATUTS: Record<StatutNote, { libelle: string, couleur: 'success' | 'warning' | 'error' | 'default' }> = {
  autorise: { libelle: 'Crédit ouvert', couleur: 'success' },
  fiche_incomplete: { libelle: 'Fiche incomplète', couleur: 'warning' },
  a_valider: { libelle: 'À valider', couleur: 'default' },
  demande: { libelle: 'Validation demandée', couleur: 'warning' },
  refuse: { libelle: 'Refusé', couleur: 'error' },
}
const message = (e: unknown) => (e instanceof ErreurApi ? e.message : 'Une erreur est survenue : réessayez.')
const heure = (iso: string) => new Date(iso).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Fiche d'une note : les deux gros boutons de consommation, le règlement, l'historique, et les décisions de l'administration. */
function FicheNote({ chapitre, personne, caisse, onFermer, onChange }: {
  chapitre: string, personne: string, caisse: Caisse | null, onFermer: () => void, onChange: () => void
}) {
  const [detail, setDetail] = useState<DetailNote | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [alerte, setAlerte] = useState<string | null>(null)
  const [partie, setPartie] = useState<string | null>(null)
  const [seuil, setSeuil] = useState('')
  const [occupe, setOccupe] = useState(false)
  const admin = aLeDroit('caisse', 'admin')

  const charger = useCallback(() => {
    detailNote(chapitre, personne).then((d) => { setDetail(d); setSeuil(d.seuilRappel ? String(d.seuilRappel / 100) : '') }).catch((e) => setErreur(message(e)))
  }, [chapitre, personne])
  useEffect(() => { charger() }, [charger])

  const agir = async (f: () => Promise<void>) => {
    setOccupe(true)
    setErreur(null)
    try { await f(); charger(); onChange() } catch (e) { setErreur(message(e)) } finally { setOccupe(false) }
  }
  const ajouter = (centimes: number) => agir(async () => {
    const r = await consommer(caisse!.id, personne, centimes)
    if (r.alerte) {
      setAlerte(`La note est à ${euros(r.solde)}${r.depassePlafond ? ', au-dessus du plafond de 50 €' : `, au-dessus de ${euros(r.seuil)}`}. Demandez-lui de régler avant de lui servir la suite.`)
    }
  })
  const payer = (montant: number | 'tout') => agir(async () => { await regler(caisse!.id, personne, montant); setPartie(null) })
  const montantPartie = partie === null ? null : enCentimes(partie)

  if (!detail) return <Dialog open fullWidth maxWidth="sm" onClose={onFermer}><DialogContent sx={{ display: 'grid', placeItems: 'center', minHeight: 200 }}>{erreur ? <Alert severity="error">{erreur}</Alert> : <CircularProgress />}</DialogContent></Dialog>
  const ouvert = detail.statut === 'autorise'
  return (
    <Dialog open fullScreen onClose={onFermer} slotProps={{ paper: { sx: { maxWidth: 560, mx: 'auto', width: '100%' } } }}>
      <Stack direction="row" sx={{ alignItems: 'center', px: 2, py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="h2" sx={{ flex: 1, fontSize: '1.2rem' }}>{nomComplet(detail)}</Typography>
        <IconButton aria-label="Fermer" onClick={onFermer}><Close /></IconButton>
      </Stack>
      <Box sx={{ flex: 1, overflowY: 'auto', p: 2 }}>
        <Stack spacing={2}>
          <Box sx={{ textAlign: 'center', py: 1 }}>
            <Typography variant="body2" color="text.secondary">Note en cours</Typography>
            <Typography sx={{ fontSize: '2.6rem', fontWeight: 700, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }} color={detail.solde > detail.seuil ? 'warning.main' : 'text.primary'}>
              {euros(detail.solde)}
            </Typography>
            <Typography variant="caption" color="text.secondary">Rappel au-dessus de {euros(detail.seuil)} · plafond conseillé {euros(detail.plafond)}</Typography>
          </Box>
          {erreur && <Alert severity="error" onClose={() => setErreur(null)}>{erreur}</Alert>}
          {!caisse && <Alert severity="info">Aucune caisse ouverte : on ne peut ni ajouter ni régler. Ouvrez d'abord la caisse.</Alert>}

          {!ouvert && (
            <Alert severity={detail.statut === 'refuse' ? 'error' : 'warning'} action={
              detail.statut === 'a_valider' && !admin ? <Button color="inherit" size="small" disabled={occupe} onClick={() => agir(async () => { await demanderValidation(chapitre, personne) })}>Demander</Button> : undefined}>
              {detail.statut === 'fiche_incomplete' && `La fiche n'est pas complète (manque : ${detail.manquants.join(', ')}). Le crédit est impossible tant qu'elle ne l'est pas.`}
              {detail.statut === 'a_valider' && "Le crédit n'est ouvert qu'aux membres du chapitre (de suiveur à full patch). Pour cette personne, l'administration doit le valider."}
              {detail.statut === 'demande' && "Validation demandée : en attente de l'administration."}
              {detail.statut === 'refuse' && "L'administration a refusé le crédit à cette personne."}
            </Alert>
          )}

          {ouvert && caisse && (
            <Stack direction="row" spacing={1.5}>
              {[250, 500].map((c) => (
                <Button key={c} variant="contained" size="large" disabled={occupe} onClick={() => ajouter(c)} sx={{ flex: 1, minHeight: 84, fontSize: '1.6rem', fontWeight: 700 }}>
                  + {c === 250 ? '2,50' : '5'} €
                </Button>
              ))}
            </Stack>
          )}

          {detail.solde > 0 && caisse && (
            <Stack spacing={1}>
              <Button variant="contained" color="secondary" size="large" disabled={occupe} onClick={() => payer('tout')} sx={{ minHeight: 56 }}>Payer la totalité ({euros(detail.solde)})</Button>
              {partie === null
                ? <Button variant="outlined" disabled={occupe} onClick={() => setPartie('')} sx={{ minHeight: 48 }}>Payer une partie</Button>
                : (
                  <Stack direction="row" spacing={1}>
                    <TextField autoFocus label="Montant payé (€)" value={partie} onChange={(e) => setPartie(e.target.value)} slotProps={{ htmlInput: { inputMode: 'decimal' } }} sx={{ flex: 1 }}
                      error={montantPartie !== null && montantPartie > detail.solde} helperText={montantPartie !== null && montantPartie > detail.solde ? 'Plus que la note' : ' '} />
                    <Button variant="contained" disabled={occupe || montantPartie === null || montantPartie > detail.solde} onClick={() => payer(montantPartie!)} sx={{ minHeight: 56 }}>Encaisser</Button>
                  </Stack>
                )}
            </Stack>
          )}

          {admin && (
            <Stack spacing={1} sx={{ p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
              <Typography sx={{ fontWeight: 600 }}>Administration</Typography>
              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
                <Button size="small" variant="outlined" disabled={occupe} onClick={() => agir(async () => { await decider({ chapitre, personne, decision: 'autorise', seuilRappel: detail.seuilRappel }) })}>Autoriser le crédit</Button>
                <Button size="small" variant="outlined" color="error" disabled={occupe} onClick={() => agir(async () => { await decider({ chapitre, personne, decision: 'refuse', seuilRappel: detail.seuilRappel }) })}>Refuser</Button>
                <Button size="small" disabled={occupe} onClick={() => agir(async () => { await decider({ chapitre, personne, decision: 'defaut', seuilRappel: detail.seuilRappel }) })}>Règle par défaut</Button>
              </Stack>
              <Stack direction="row" spacing={1}>
                <TextField size="small" label="Seuil de rappel (€)" placeholder="45" value={seuil} onChange={(e) => setSeuil(e.target.value)} slotProps={{ htmlInput: { inputMode: 'decimal' } }} sx={{ flex: 1 }} />
                <Button disabled={occupe} onClick={() => agir(async () => {
                  const c = seuil.trim() === '' ? null : enCentimes(seuil)
                  if (seuil.trim() !== '' && c === null) throw new Error('Montant invalide.')
                  await decider({ chapitre, personne, decision: detail.statut === 'refuse' ? 'refuse' : detail.parDefaut ? 'defaut' : 'autorise', seuilRappel: c })
                })}>Enregistrer</Button>
              </Stack>
            </Stack>
          )}

          <Typography variant="h2" sx={{ fontSize: '1.05rem' }}>Historique</Typography>
          {detail.lignes.length === 0 && <Typography color="text.secondary">Aucune ligne.</Typography>}
          {detail.lignes.map((l) => (
            <Stack key={l.id} direction="row" spacing={1} sx={{ alignItems: 'center', py: 0.5, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography>{l.type === 'consommation' ? 'Consommation' : 'Règlement'}</Typography>
                <Typography variant="caption" color="text.secondary" noWrap>{heure(l.le)} · {l.par}</Typography>
              </Box>
              <Typography sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }} color={l.type === 'reglement' ? 'success.main' : 'text.primary'}>
                {l.type === 'reglement' ? '−' : '+'}{euros(l.montant)}
              </Typography>
              {l.annulable && <IconButton aria-label="Annuler cette ligne" disabled={occupe} onClick={() => agir(async () => { await annulerLigne(l.id) })}><Undo /></IconButton>}
            </Stack>
          ))}
        </Stack>
      </Box>

      <Dialog open={alerte !== null} onClose={() => setAlerte(null)}>
        <DialogTitle>Note élevée</DialogTitle>
        <DialogContent><Typography>{alerte}</Typography></DialogContent>
        <DialogActions><Button variant="contained" onClick={() => setAlerte(null)}>Compris</Button></DialogActions>
      </Dialog>
    </Dialog>
  )
}

type Niveau = 'rouge' | 'jaune' | null
/** Rouge : au-dessus du seuil de rappel de la personne. Jaune : à partir de 80 % de ce seuil. */
const niveau = (p: PersonneNote): Niveau => (p.solde > p.seuil ? 'rouge' : p.solde > 0 && p.solde >= 0.8 * p.seuil ? 'jaune' : null)

/** Payer une note : la totalité d'un bouton, ou une partie. */
function Paiement({ personne, onPayer, onFermer }: { personne: PersonneNote, onPayer: (montant: number | 'tout') => Promise<void>, onFermer: () => void }) {
  const [partie, setPartie] = useState('')
  const [occupe, setOccupe] = useState(false)
  const montant = enCentimes(partie)
  const trop = montant !== null && montant > personne.solde
  const payer = async (m: number | 'tout') => { setOccupe(true); await onPayer(m); setOccupe(false) }
  return (
    <Dialog open onClose={onFermer} fullWidth maxWidth="xs">
      <DialogTitle>{nomComplet(personne)}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Typography>Note en cours : <b>{euros(personne.solde)}</b></Typography>
          <Button variant="contained" color="secondary" size="large" disabled={occupe} onClick={() => payer('tout')} sx={{ minHeight: 56 }}>Payer la totalité ({euros(personne.solde)})</Button>
          <Stack direction="row" spacing={1}>
            <TextField label="Ou une partie (€)" value={partie} onChange={(e) => setPartie(e.target.value)} slotProps={{ htmlInput: { inputMode: 'decimal' } }} sx={{ flex: 1 }}
              error={trop} helperText={trop ? 'Plus que la note' : ' '} />
            <Button variant="outlined" disabled={occupe || montant === null || trop} onClick={() => payer(montant!)} sx={{ minHeight: 56 }}>Encaisser</Button>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions><Button onClick={onFermer}>Annuler</Button></DialogActions>
    </Dialog>
  )
}

/**
 * Écran 3, celui de la soirée : les notes du chapitre, avec en rouge ceux qui ont dépassé leur seuil et en jaune ceux qui s'en approchent,
 * et sur chaque ligne les boutons +2,50 €, +5 € et Payer. Le bouton « Clôturer » mène au comptage de fin.
 * Sans caisse ouverte, l'écran ne fait que montrer les notes.
 */
export function Soiree() {
  const { chapitre: id = '' } = useParams()
  const naviguer = useNavigate()
  useTitre('Soirée · Caisse')
  const { chapitre: info, erreur: erreurChapitre, recharger } = useChapitre(id)
  const [personnes, setPersonnes] = useState<PersonneNote[] | null>(null)
  const [q, setQ] = useState('')
  const [choix, setChoix] = useState<string | null>(null)
  const [paiement, setPaiement] = useState<PersonneNote | null>(null)
  const [caisseId, setCaisseId] = useState('')
  const [alerte, setAlerte] = useState<string | null>(null)
  const [cloture, setCloture] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)

  const chargerListe = useCallback((recherche: string) => {
    notes(id, recherche).then((r) => setPersonnes(r.personnes)).catch((e) => setErreur(message(e)))
  }, [id])
  useEffect(() => {
    const t = setTimeout(() => chargerListe(q), q ? 250 : 0)
    return () => clearTimeout(t)
  }, [q, chargerListe])
  if (info === null) return <Navigate to="/caisse" replace />
  // La caisse choisie, sinon la caisse normale (ou la seule) ouverte.
  const caisse: Caisse | null = info?.ouvertes.find((o) => o.id === caisseId) ?? info?.ouvertes.find((o) => !o.speciale) ?? info?.ouvertes[0] ?? null
  const apres = () => { chargerListe(q); recharger() }
  const agir = async (f: () => Promise<void>) => {
    setOccupe(true)
    setErreur(null)
    try { await f(); apres() } catch (e) { setErreur(message(e)) } finally { setOccupe(false) }
  }
  const ajouter = (p: PersonneNote, centimes: number) => agir(async () => {
    const r = await consommer(caisse!.id, p.id, centimes)
    if (r.alerte) setAlerte(`${nomComplet(p)} : la note est à ${euros(r.solde)}${r.depassePlafond ? ', au-dessus du plafond de 50 €' : `, au-dessus de ${euros(r.seuil)}`}. Demandez-lui de régler avant de lui servir la suite.`)
  })
  const consomme = info?.ouvertes.reduce((t, o) => t + o.consommeCredit, 0) ?? 0

  return (
    <Stack spacing={1.5} sx={{ maxWidth: 560, mx: 'auto' }}>
      {erreurChapitre && <Alert severity="error">{erreurChapitre}</Alert>}
      <Box sx={{ position: 'sticky', top: { xs: 59, sm: 67 }, zIndex: 5, bgcolor: 'background.default', pt: 0.5, pb: 1, mx: -0.5, px: 0.5 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h1" noWrap sx={{ fontSize: '1.5rem' }}>{info ? nomCourt(info.nom) : 'Notes'}</Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {caisse
                ? `Ouverte à ${new Date(caisse.ouverteLe).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · à crédit ce soir : ${euros(consomme)}`
                : 'Aucune caisse ouverte : consultation seulement'}
            </Typography>
          </Box>
          {caisse
            ? <Button variant="outlined" color="warning" onClick={() => setCloture(true)} sx={{ minHeight: 44, flex: 'none' }}>Clôturer</Button>
            : <Button component={Link} to={`/caisse/${id}`} sx={{ flex: 'none' }}>Accueil</Button>}
        </Stack>
      </Box>

      {erreur && <Alert severity="error" onClose={() => setErreur(null)}>{erreur}</Alert>}
      {info && info.ouvertes.length > 1 && (
        <TextField select size="small" label="Caisse concernée" value={caisse?.id ?? ''} onChange={(e) => setCaisseId(e.target.value)}>
          {info.ouvertes.map((o) => <MenuItem key={o.id} value={o.id}>{o.speciale ? o.nom : 'Caisse principale'}</MenuItem>)}
        </TextField>
      )}
      {info && info.notesEnCours.total > 0 && (
        <Typography variant="body2" color="text.secondary">Dû à ce chapitre : <b>{euros(info.notesEnCours.total)}</b> par {info.notesEnCours.personnes} personne{info.notesEnCours.personnes > 1 ? 's' : ''}.</Typography>
      )}
      <TextField label="Chercher une personne" placeholder="Nom, prénom, surnom" value={q} onChange={(e) => setQ(e.target.value)} fullWidth type="search" />
      {!personnes && <Box sx={{ display: 'grid', placeItems: 'center', minHeight: 120 }}><CircularProgress /></Box>}
      {personnes && personnes.length === 0 && <Typography color="text.secondary">{q ? 'Aucune fiche ne correspond.' : 'Personne pour le moment : cherchez un nom.'}</Typography>}

      <Stack spacing={0.75}>
        {personnes?.map((p) => {
          const n = niveau(p)
          const actions = caisse && p.statut === 'autorise'
          return (
            <Box key={p.id} sx={(t) => ({
              p: 1.25, borderRadius: 2, borderLeft: '5px solid', borderLeftColor: n === 'rouge' ? 'error.main' : n === 'jaune' ? 'warning.main' : 'transparent',
              bgcolor: n === 'rouge' ? alpha(t.palette.error.main, 0.16) : n === 'jaune' ? alpha(t.palette.warning.main, 0.14) : 'action.hover',
            })}>
              <Stack direction="row" spacing={1} onClick={() => setChoix(p.id)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') setChoix(p.id) }}
                sx={{ alignItems: 'center', cursor: 'pointer', minHeight: 40 }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography noWrap sx={{ fontWeight: 600 }}>{nomComplet(p)}</Typography>
                  {p.statut !== 'autorise' && <Chip size="small" label={STATUTS[p.statut].libelle} color={STATUTS[p.statut].couleur} variant="outlined" />}
                </Box>
                <Typography sx={{ fontWeight: 700, fontSize: '1.15rem', fontVariantNumeric: 'tabular-nums' }} color={p.solde > 0 ? 'text.primary' : 'text.disabled'}>{euros(p.solde)}</Typography>
              </Stack>
              {actions && (
                <Stack direction="row" spacing={0.75} sx={{ mt: 0.75 }}>
                  <Button variant="contained" disabled={occupe} onClick={() => ajouter(p, 250)} sx={{ flex: 1, minHeight: 46, fontWeight: 700 }}>+2,50 €</Button>
                  <Button variant="contained" disabled={occupe} onClick={() => ajouter(p, 500)} sx={{ flex: 1, minHeight: 46, fontWeight: 700 }}>+5 €</Button>
                  <Button variant="outlined" color="secondary" disabled={occupe || p.solde <= 0} onClick={() => setPaiement(p)} sx={{ flex: 1, minHeight: 46, fontWeight: 700 }}>Payer</Button>
                </Stack>
              )}
            </Box>
          )
        })}
      </Stack>

      {choix && <FicheNote chapitre={id} personne={choix} caisse={caisse} onFermer={() => setChoix(null)} onChange={apres} />}
      {paiement && caisse && (
        <Paiement personne={paiement} onFermer={() => setPaiement(null)}
          onPayer={async (m) => { await agir(async () => { await regler(caisse.id, paiement.id, m); setPaiement(null) }) }} />
      )}
      <Dialog open={alerte !== null} onClose={() => setAlerte(null)}>
        <DialogTitle>Note élevée</DialogTitle>
        <DialogContent><Typography>{alerte}</Typography></DialogContent>
        <DialogActions><Button variant="contained" onClick={() => setAlerte(null)}>Compris</Button></DialogActions>
      </Dialog>
      <Dialog open={cloture} onClose={() => setCloture(false)}>
        <DialogTitle>Clôturer la caisse ?</DialogTitle>
        <DialogContent><Typography>On passe au comptage de fin de soirée. Les notes ne pourront plus être saisies tant qu'une caisse n'est pas ouverte.</Typography></DialogContent>
        <DialogActions>
          <Button onClick={() => setCloture(false)}>Pas encore</Button>
          <Button variant="contained" color="warning" onClick={() => naviguer(`/caisse/${id}/cloture${caisse && caisse.speciale ? `?caisse=${caisse.id}` : ''}`)}>Clôturer</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
