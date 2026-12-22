import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CircularProgress from '@mui/material/CircularProgress'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { type TableauDeBord, euros, nomComplet, tableauDeBord } from '../api/caisse'
import { aLeDroit } from '../api/client'
import { Pastille } from '../composants/Pastille'
import { useTitre } from '../titre'

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

function Chiffre({ titre, valeur, detail }: { titre: string, valeur: string, detail?: string }) {
  return (
    <Card sx={{ flex: '1 1 140px' }}>
      <CardContent sx={{ '&:last-child': { pb: 2 } }}>
        <Typography variant="body2" color="text.secondary">{titre}</Typography>
        <Typography sx={{ fontSize: '1.5rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{valeur}</Typography>
        {detail && <Typography variant="caption" color="text.secondary">{detail}</Typography>}
      </CardContent>
    </Card>
  )
}

/** Récapitulatifs des caisses (administration) : global, par chapitre, et mois par mois (les recettes empilées par chapitre). */
export function TableauDeBordCaisse() {
  useTitre('Tableau de bord · Caisse')
  const [annee] = useState(() => new Date().getFullYear())
  const [choix, setChoix] = useState(String(annee))
  const [donnees, setDonnees] = useState<TableauDeBord | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  useEffect(() => {
    tableauDeBord(`${choix}-01-01`, `${choix}-12-31`).then(setDonnees).catch(() => setErreur('Impossible de charger le tableau de bord.'))
  }, [choix])

  const charge = donnees?.du.startsWith(choix) ?? false
  // Les 12 mois de l'année : la recette de chaque chapitre, empilées.
  const mois = useMemo(() => Array.from({ length: 12 }, (_, i) => {
    const cle = `${choix}-${String(i + 1).padStart(2, '0')}`
    const lignes = (donnees?.parMois ?? []).filter((m) => m.mois === cle)
    return { cle, libelle: MOIS[i], lignes, total: lignes.reduce((t, l) => t + l.recettes, 0) }
  }), [donnees, choix])
  // L'évolution de la dette des notes : fin de mois, empilée par chapitre.
  const detteMois = useMemo(() => mois.map((m) => {
    const lignes = (donnees?.notes.parMois ?? []).filter((x) => x.mois === m.cle && x.solde > 0)
    return { ...m, lignes, total: lignes.reduce((t, l) => t + l.solde, 0) }
  }), [donnees, mois])
  const maxiDette = Math.max(1, ...detteMois.map((m) => m.total))
  const maxi = Math.max(1, ...mois.map((m) => m.lignes.reduce((t, l) => t + Math.max(0, l.recettes), 0)))
  const couleurs = (id: string) => donnees?.chapitres.find((c) => c.id === id)?.couleurs[0] ?? '#888'

  if (!aLeDroit('caisse', 'admin')) return <Alert severity="warning">Le tableau de bord est réservé à l'administration de la caisse.</Alert>
  return (
    <Stack spacing={2.5} sx={{ maxWidth: 900, mx: 'auto' }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h1">Tableau de bord</Typography>
        <TextField select size="small" value={choix} onChange={(e) => setChoix(e.target.value)} sx={{ width: 110 }} aria-label="Année">
          {[annee, annee - 1, annee - 2, annee - 3].map((a) => <MenuItem key={a} value={String(a)}>{a}</MenuItem>)}
        </TextField>
      </Stack>
      <Button component={Link} to="/caisse" sx={{ alignSelf: 'flex-start' }}>← Retour à la caisse</Button>
      {erreur && <Alert severity="error">{erreur}</Alert>}
      {!charge && !erreur && <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '30vh' }}><CircularProgress /></Box>}

      {donnees && charge && (
        <>
          <Typography variant="body2" color="text.secondary">
            Recettes en espèces : fonds de fermeture moins fonds d'ouverture, sur les caisses fermées. Dépenses non déduites.
          </Typography>
          <Stack direction="row" useFlexGap spacing={1.5} sx={{ flexWrap: 'wrap' }}>
            <Chiffre titre="Recettes" valeur={euros(donnees.global.recettes)} detail={`${donnees.global.soirees} caisse${donnees.global.soirees > 1 ? 's' : ''} fermée${donnees.global.soirees > 1 ? 's' : ''}`} />
            <Chiffre titre="Moyenne par soirée" valeur={donnees.global.moyenne === null ? '—' : euros(donnees.global.moyenne)} />
            <Chiffre titre="Meilleure soirée" valeur={donnees.global.soirees ? euros(donnees.global.meilleure) : '—'} />
            <Chiffre titre="Caisses ouvertes" valeur={String(donnees.global.ouvertes)} detail={donnees.global.ouvertes ? 'à fermer' : 'aucune en cours'} />
          </Stack>

          <Typography variant="h2" sx={{ fontSize: '1.1rem' }}>Par chapitre</Typography>
          <Stack spacing={1.5}>
            {donnees.chapitres.map((c) => (
              <Card key={c.id}>
                <CardContent sx={{ '&:last-child': { pb: 2 } }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                    <Pastille couleurs={c.couleurs} taille={20} />
                    <Typography sx={{ fontWeight: 700, flex: 1 }}>{c.nom}</Typography>
                    <Typography sx={{ fontWeight: 700, fontSize: '1.25rem', fontVariantNumeric: 'tabular-nums' }}>{euros(c.recettes)}</Typography>
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {c.soirees} soirée{c.soirees > 1 ? 's' : ''}
                    {c.moyenne !== null && ` · moyenne ${euros(c.moyenne)} · meilleure ${euros(c.meilleure)}`}
                    {c.ouvertes > 0 && ` · ${c.ouvertes} caisse${c.ouvertes > 1 ? 's' : ''} ouverte${c.ouvertes > 1 ? 's' : ''}`}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Stack>

          <Typography variant="h2" sx={{ fontSize: '1.1rem' }}>Mois par mois</Typography>
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'flex-end', height: 180, pt: 1 }}>
            {mois.map((m) => (
              <Stack key={m.cle} sx={{ alignItems: 'center', justifyContent: 'flex-end', flex: 1, height: '100%', minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>{m.total ? Math.round(m.total / 100) : ''}</Typography>
                <Stack sx={{ width: '100%', justifyContent: 'flex-end', height: '78%' }} title={`${m.libelle} : ${euros(m.total)}`}>
                  {m.lignes.filter((l) => l.recettes > 0).map((l) => (
                    <Box key={l.chapitre} sx={{ width: '100%', height: `${(l.recettes / maxi) * 100}%`, bgcolor: couleurs(l.chapitre), minHeight: 2 }} />
                  ))}
                </Stack>
                <Typography variant="caption" sx={{ fontSize: '0.65rem' }}>{m.libelle}</Typography>
              </Stack>
            ))}
          </Stack>
          <Typography variant="caption" color="text.secondary">Montants en euros, empilés par chapitre (couleur du chapitre).</Typography>

          <Typography variant="h2" sx={{ fontSize: '1.1rem', pt: 1 }}>Notes à crédit</Typography>
          <Stack direction="row" useFlexGap spacing={1.5} sx={{ flexWrap: 'wrap' }}>
            <Chiffre titre="Dû aujourd'hui" valeur={euros(donnees.notes.global.enCours)} detail={`${donnees.notes.global.debiteurs} personne${donnees.notes.global.debiteurs > 1 ? 's' : ''}`} />
            <Chiffre titre="Consommé à crédit" valeur={euros(donnees.notes.global.consomme)} detail="sur la période" />
            <Chiffre titre="Réglé" valeur={euros(donnees.notes.global.regle)} detail="sur la période" />
          </Stack>
          <Stack spacing={0.5}>
            {donnees.chapitres.map((c) => {
              const n = donnees.notes.chapitres[c.id]
              return n && (n.enCours > 0 || n.consomme > 0) ? (
                <Stack key={c.id} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Pastille couleurs={c.couleurs} />
                  <Typography sx={{ flex: 1 }}>{c.nom}</Typography>
                  <Typography variant="body2" color="text.secondary">{n.debiteurs} pers.</Typography>
                  <Typography sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{euros(n.enCours)}</Typography>
                </Stack>
              ) : null
            })}
          </Stack>

          <Typography variant="body2" color="text.secondary">Dette fin de mois</Typography>
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'flex-end', height: 150, pt: 1 }}>
            {detteMois.map((m) => (
              <Stack key={m.cle} sx={{ alignItems: 'center', justifyContent: 'flex-end', flex: 1, height: '100%', minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>{m.total ? Math.round(m.total / 100) : ''}</Typography>
                <Stack sx={{ width: '100%', justifyContent: 'flex-end', height: '78%' }} title={`${m.libelle} : ${euros(m.total)}`}>
                  {m.lignes.map((l) => <Box key={l.chapitre} sx={{ width: '100%', height: `${(l.solde / maxiDette) * 100}%`, bgcolor: couleurs(l.chapitre), minHeight: 2 }} />)}
                </Stack>
                <Typography variant="caption" sx={{ fontSize: '0.65rem' }}>{m.libelle}</Typography>
              </Stack>
            ))}
          </Stack>

          <Typography variant="h2" sx={{ fontSize: '1.1rem', pt: 1 }}>Plus grosses notes</Typography>
          {donnees.notes.mauvaisPayeurs.length === 0 && <Typography color="text.secondary">Aucune note en cours.</Typography>}
          {donnees.notes.mauvaisPayeurs.map((d) => (
            <Stack key={`${d.chapitre}-${d.personne}`} direction="row" spacing={1} sx={{ alignItems: 'center', py: 0.75, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography noWrap sx={{ fontWeight: 600 }}>{nomComplet(d)}</Typography>
                <Typography variant="body2" color="text.secondary" noWrap>
                  {d.chapitreNom.replace('JaXaJ MC ', '')}{d.jours !== null && ` · depuis ${d.jours === 0 ? "aujourd'hui" : `${d.jours} jour${d.jours > 1 ? 's' : ''}`}`}
                </Typography>
              </Box>
              <Typography sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }} color={d.jours !== null && d.jours > 60 ? 'warning.main' : 'text.primary'}>{euros(d.solde)}</Typography>
            </Stack>
          ))}
        </>
      )}
    </Stack>
  )
}
