import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { FournisseurSession, useSession } from './api/session'
import { Cadre } from './composants/Cadre'
import { Accueil } from './pages/Accueil'
import { Connexion } from './pages/Connexion'
import { Recherche } from './pages/Recherche'

// Fiche et formulaires (avec le calendrier, lourd) chargés à la demande : la liste reste légère.
const Fiche = lazy(() => import('./pages/Fiche').then((m) => ({ default: m.Fiche })))
const FormulairePersonne = lazy(() => import('./pages/FormulairePersonne').then((m) => ({ default: m.FormulairePersonne })))
const Organisations = lazy(() => import('./pages/Organisations').then((m) => ({ default: m.Organisations })))
const Caisse = lazy(() => import('./pages/Caisse').then((m) => ({ default: m.Caisse })))
const AccueilCaisse = lazy(() => import('./pages/caisse/Accueil').then((m) => ({ default: m.AccueilCaisse })))
const OuvertureCaisse = lazy(() => import('./pages/caisse/Ouverture').then((m) => ({ default: m.OuvertureCaisse })))
const Soiree = lazy(() => import('./pages/caisse/Soiree').then((m) => ({ default: m.Soiree })))
const ClotureCaisse = lazy(() => import('./pages/caisse/Cloture').then((m) => ({ default: m.ClotureCaisse })))
const TableauDeBordCaisse = lazy(() => import('./pages/TableauDeBordCaisse').then((m) => ({ default: m.TableauDeBordCaisse })))
const Groupes = lazy(() => import('./pages/Groupes').then((m) => ({ default: m.Groupes })))
const Doublons = lazy(() => import('./pages/Doublons').then((m) => ({ default: m.Doublons })))
const Agenda = lazy(() => import('./pages/Agenda').then((m) => ({ default: m.Agenda })))
const Tarifs = lazy(() => import('./pages/Tarifs').then((m) => ({ default: m.Tarifs })))
const FormulaireAdhesion = lazy(() => import('./pages/FormulaireAdhesion').then((m) => ({ default: m.FormulaireAdhesion })))

/** Une ancienne adresse redirigée vers la nouvelle, en gardant ce qui suit. */
function Ancienne({ vers }: { vers: (lieu: ReturnType<typeof useLocation>) => string }) {
  return <Navigate to={vers(useLocation())} replace />
}

const attente = <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '40vh' }}><CircularProgress /></Box>

/** Pages réservées aux personnes connectées. */
function Protege() {
  const { utilisateur, pret } = useSession()
  const lieu = useLocation()
  if (!pret) return <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}><CircularProgress /></Box>
  if (!utilisateur) return <Navigate to="/connexion" replace state={{ depuis: lieu.pathname }} />
  if (!utilisateur.droits.some((d) => /^(membres|evenements|caisse):/.test(d))) {
    return <Alert severity="warning" sx={{ m: 3 }}>Votre compte n'a aucun droit sur les membres, les événements ni la caisse.</Alert>
  }
  return <Suspense fallback={attente}><Outlet /></Suspense>
}

export default function App() {
  return (
    <FournisseurSession>
      <BrowserRouter>
        <Routes>
          <Route path="/connexion" element={<Connexion />} />
          <Route element={<Protege />}>
            <Route element={<Cadre />}>
              <Route index element={<Accueil />} />
              <Route path="membres" element={<Recherche />} />
              <Route path="membres/personnes/nouvelle" element={<FormulairePersonne />} />
              <Route path="membres/personnes/:id" element={<Fiche />} />
              <Route path="membres/personnes/:id/modifier" element={<FormulairePersonne />} />
              <Route path="membres/personnes/:id/adhesion" element={<FormulaireAdhesion />} />
              <Route path="membres/tarifs" element={<Tarifs />} />
              <Route path="membres/doublons" element={<Doublons />} />
              <Route path="membres/groupes" element={<Groupes />} />
              <Route path="evenements" element={<Agenda />} />
              <Route path="caisse" element={<Caisse />} />
              <Route path="caisse/:chapitre" element={<AccueilCaisse />} />
              <Route path="caisse/:chapitre/ouverture" element={<OuvertureCaisse />} />
              <Route path="caisse/:chapitre/soiree" element={<Soiree />} />
              <Route path="caisse/:chapitre/cloture" element={<ClotureCaisse />} />
              <Route path="caisse/tableau-de-bord" element={<TableauDeBordCaisse />} />
              <Route path="membres/organisations" element={<Organisations />} />
              {/* Anciennes adresses (favoris) : elles suivent. */}
              <Route path="liste" element={<Ancienne vers={() => '/membres'} />} />
              <Route path="agenda" element={<Ancienne vers={(l) => `/evenements${l.search}`} />} />
              {['personnes/*', 'tarifs', 'groupes', 'doublons', 'organisations'].map((r) => (
                <Route key={r} path={r} element={<Ancienne vers={(l) => `/membres${l.pathname}${l.search}`} />} />
              ))}
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </FournisseurSession>
  )
}
