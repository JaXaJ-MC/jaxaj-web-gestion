import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useCallback, useEffect, useState } from 'react'
import { chapitres, detailNote, euros, STATUTS_NOTE, type ChapitreCaisse, type DetailNote } from '../api/caisse'
import { aLeDroit } from '../api/client'
import { ParametresCredit } from './ParametresCredit'
import { Section } from './Section'

interface Ligne { chapitre: ChapitreCaisse, detail: DetailNote }

/**
 * Les réglages de caisse d'une personne, chapitre par chapitre (administrateurs de la caisse) : crédit ouvert ou non, note en cours,
 * et les mêmes réglages que l'écran de la soirée (autoriser, refuser, seuil de rappel). Absent si la fiche n'a rien à faire avec la caisse.
 */
export function BlocCaisse({ personne }: { personne: string }) {
  const [lignes, setLignes] = useState<Ligne[] | null>(null)
  const admin = aLeDroit('caisse', 'admin')

  const charger = useCallback(() => {
    chapitres()
      .then((cs) => Promise.all(cs.filter((c) => c.peutOuvrirSpeciale).map((c) => detailNote(c.id, personne).then((detail) => ({ chapitre: c, detail })).catch(() => null))))
      .then((ls) => setLignes(ls.filter((l): l is Ligne => l !== null)))
      .catch(() => setLignes([]))
  }, [personne])
  useEffect(() => { if (admin) charger() }, [admin, charger])

  if (!admin || !lignes || lignes.length === 0) return null
  return (
    <Section titre="Caisse">
      <Stack spacing={2.5}>
        {lignes.map(({ chapitre, detail }) => {
          const statut = STATUTS_NOTE[detail.statut]
          return (
            <Stack key={chapitre.id} spacing={1}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
                <Typography sx={{ fontWeight: 700 }}>{chapitre.nom}</Typography>
                <Chip size="small" variant="outlined" label={statut.libelle} color={statut.couleur} />
                {detail.parDefaut && <Chip size="small" variant="outlined" label="règle par défaut" />}
                {detail.derogation && <Chip size="small" color="warning" label="Crédit temporaire (caisse ouverte)" />}
                {detail.derogationAttente && <Chip size="small" color="warning" label="Crédit à la prochaine ouverture" />}
              </Stack>
              <Typography variant="body2" color="text.secondary">
                Note en cours : <b>{euros(detail.solde)}</b> · rappel au-dessus de {euros(detail.seuil)}{detail.seuilRappel ? ' (personnalisé)' : ' (par défaut)'}
                {!detail.complete && ` · fiche incomplète, manque : ${detail.manquants.join(', ')}`}
              </Typography>
              <ParametresCredit key={`${detail.statut}-${detail.seuilRappel}-${detail.derogation}-${detail.derogationAttente}`} chapitre={chapitre.id} personne={personne} detail={detail} onChange={charger} />
            </Stack>
          )
        })}
      </Stack>
    </Section>
  )
}
