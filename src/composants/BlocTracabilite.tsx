import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { Link as LienRouteur } from 'react-router'
import { activiteCaisse } from '../api/caisse'
import { aLeDroit, api } from '../api/client'
import type { Activite, AppActivite, Evenement } from '../api/types'
import { Section } from './Section'

const PAS = 20
const APPLICATIONS: Record<AppActivite, string> = { membres: 'Membres', caisse: 'Caisse' }
const quand = (iso: string) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })

/** Chaque application garde la trace de ce qu'elle a fait : on lui demande les `limite` plus récents, on fusionne, on garde les plus récents. */
const sources: Record<AppActivite, { droit: () => boolean, charger: (personne: string, limite: number | null) => Promise<Activite> }> = {
  membres: {
    droit: () => aLeDroit('membres', 'admin'),
    charger: (personne, limite) => api<Activite>('membres', `/api/personnes/${personne}/activite${limite === null ? '' : `?limite=${limite}`}`),
  },
  caisse: { droit: () => aLeDroit('caisse', 'admin'), charger: activiteCaisse },
}

function Ligne({ e }: { e: Evenement }) {
  const autre = e.autre && <Link component={LienRouteur} to={`/membres/personnes/${e.autre.id}`} color="secondary">{e.autre.nom}</Link>
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', flexWrap: 'wrap', rowGap: 0.3, py: 0.7, '& + &': { borderTop: '1px solid', borderTopColor: 'divider' } }}>
      <Typography variant="body2" color="text.secondary" sx={{ minWidth: 112, fontVariantNumeric: 'tabular-nums' }}>{quand(e.le)}</Typography>
      <Chip size="small" variant="outlined" label={APPLICATIONS[e.app]} />
      <Typography variant="body2" component="span" sx={{ flex: 1, minWidth: 200 }}>
        {e.libelle}
        {e.sens === 'par' && e.autre && <> · pour {autre}</>}
        {e.sens === 'sur' && <> · par {autre ?? <Typography component="span" variant="body2" color="text.secondary">auteur inconnu</Typography>}</>}
      </Typography>
      <Typography variant="caption" color="text.secondary">{e.sens === 'par' ? 'son action' : 'la concerne'}</Typography>
    </Stack>
  )
}

/**
 * Ce que la personne a fait dans les applications (ouvrir une caisse, noter une consommation, saisir une adhésion…) et ce qui la concerne
 * (qui a créé sa fiche, qui lui a noté quelque chose…), du plus récent au plus ancien. Administration des applications concernées seulement.
 */
export function BlocTracabilite({ personne }: { personne: string }) {
  const disponibles = (Object.keys(sources) as AppActivite[]).filter((a) => sources[a].droit())
  const [filtre, setFiltre] = useState<'toutes' | AppActivite>('toutes')
  const [n, setN] = useState<number | null>(PAS)   // null : tout
  const [evenements, setEvenements] = useState<Evenement[] | null>(null)
  const [encore, setEncore] = useState(false)
  const cle = disponibles.join(',')

  useEffect(() => {
    const apps = (cle ? (cle.split(',') as AppActivite[]) : []).filter((a) => filtre === 'toutes' || a === filtre)
    let courant = true
    Promise.all(apps.map((a) => sources[a].charger(personne, n).catch(() => ({ evenements: [], reste: false }))))
      .then((rs) => {
        if (!courant) return
        const tous = rs.flatMap((r) => r.evenements).sort((a, b) => b.le.localeCompare(a.le))
        const gardes = n === null ? tous : tous.slice(0, n)
        setEvenements(gardes)
        setEncore(n !== null && (tous.length > n || rs.some((r) => r.reste)))
      })
    return () => { courant = false }
  }, [personne, filtre, n, cle])

  if (disponibles.length === 0 || evenements === null) return null
  return (
    <Section titre="Traçabilité" action={disponibles.length > 1 && (
      <ToggleButtonGroup size="small" exclusive value={filtre} onChange={(_, v) => { if (v) { setFiltre(v); setN(PAS) } }} aria-label="Application">
        <ToggleButton value="toutes">Toutes</ToggleButton>
        {disponibles.map((a) => <ToggleButton key={a} value={a}>{APPLICATIONS[a]}</ToggleButton>)}
      </ToggleButtonGroup>
    )}>
      <Stack>
        {evenements.length === 0 && <Typography color="text.secondary">Rien à signaler.</Typography>}
        {evenements.map((e, i) => <Ligne key={`${e.app}-${e.le}-${i}`} e={e} />)}
      </Stack>
      {(encore || (n !== null && n > PAS)) && (
        <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
          {encore && <Button size="small" onClick={() => setN((v) => (v ?? 0) + PAS)}>Afficher plus</Button>}
          {encore && <Button size="small" onClick={() => setN(null)}>Afficher tout</Button>}
          {!encore && n !== null && n > PAS && <Button size="small" onClick={() => setN(PAS)}>Réduire</Button>}
        </Stack>
      )}
      <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
        Les lignes saisies avant la mise en place de la traçabilité, ou par la reprise de données, n'ont pas d'auteur connu. Pour les fiches, adhésions et paiements, seule la dernière modification est conservée.
      </Typography>
    </Section>
  )
}
