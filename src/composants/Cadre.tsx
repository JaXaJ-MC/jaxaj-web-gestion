import AccountCircle from '@mui/icons-material/AccountCircle'
import Apps from '@mui/icons-material/Apps'
import PersonAdd from '@mui/icons-material/PersonAdd'
import AppBar from '@mui/material/AppBar'
import Badge from '@mui/material/Badge'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import IconButton from '@mui/material/IconButton'
import Popover from '@mui/material/Popover'
import Typography from '@mui/material/Typography'
import ListItemText from '@mui/material/ListItemText'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Toolbar from '@mui/material/Toolbar'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { api, deconnexion } from '../api/client'
import { useSession } from '../api/session'
import { applicationDe, applicationsDe, racineDe } from '../applications'
import { DOUBLONS_CHANGES } from '../doublons'
import { CHARTE } from '../theme'
import { Logo } from './Embleme'

const lien = { color: 'rgba(255,255,255,.7)', '&.active': { color: '#fff', bgcolor: 'rgba(255,255,255,.10)' } }

export function Cadre() {
  const { utilisateur } = useSession()
  const naviguer = useNavigate()
  const chemin = useLocation().pathname
  const courante = applicationDe(chemin)
  // Les liens de l'application des membres n'ont de sens que dedans : pas sur l'accueil, pas dans les événements.
  const agenda = courante !== 'membres'
  const [menu, setMenu] = useState<HTMLElement | null>(null)
  const [menuApps, setMenuApps] = useState<HTMLElement | null>(null)
  const applications = applicationsDe(utilisateur?.droits ?? [])
  const admin = !agenda && (utilisateur?.droits.includes('membres:admin') ?? false)
  // La pastille des doublons : on recompte à chaque changement de page, et quand l'écran des doublons dit avoir fusionné ou écarté.
  const [doublons, setDoublons] = useState(0)
  useEffect(() => {
    if (!admin) return
    const compter = () => { api<{ nombre: number }>('membres', '/api/doublons/nombre').then((r) => setDoublons(r.nombre)).catch(() => {}) }
    compter()
    window.addEventListener(DOUBLONS_CHANGES, compter)
    return () => window.removeEventListener(DOUBLONS_CHANGES, compter)
  }, [admin, chemin])
  // Créer une fiche : inscription (ou gestion), ou accueil.
  const creer = !agenda && (utilisateur?.droits ?? []).some((d) => /^membres:(admin|gestion|inscription|accueil)(:|$)/.test(d))
  return (
    <>
      <AppBar position="sticky" elevation={0}>
        <Toolbar sx={{ gap: 1, minHeight: { xs: 56, sm: 64 } }}>
          <Box component={Link} to={racineDe(chemin)} aria-label="Accueil de l'application" sx={{ display: 'flex', alignItems: 'center', mr: 2 }}><Logo hauteur={{ xs: 52, sm: 60 }} /></Box>
          {!agenda && <Button component={NavLink} to="/membres" end sx={lien}>Liste</Button>}
          {creer && <Button component={NavLink} to="/membres/personnes/nouvelle" sx={{ ...lien, display: { xs: 'none', sm: 'inline-flex' } }}>Nouvelle fiche</Button>}
          {creer && <IconButton component={NavLink} to="/membres/personnes/nouvelle" aria-label="Nouvelle fiche" sx={{ ...lien, display: { xs: 'inline-flex', sm: 'none' } }}>
            <PersonAdd />
          </IconButton>}
          {admin && <Button component={NavLink} to="/membres/tarifs" sx={{ ...lien, display: { xs: 'none', sm: 'inline-flex' } }}>Tarifs</Button>}
          {admin && <Button component={NavLink} to="/membres/groupes" sx={{ ...lien, display: { xs: 'none', md: 'inline-flex' } }}>Groupes</Button>}
          {admin && <Button component={NavLink} to="/membres/doublons" sx={{ ...lien, display: { xs: 'none', md: 'inline-flex' } }}>
            <Badge badgeContent={doublons} color="secondary" max={99} sx={{ '& .MuiBadge-badge': { right: -14, top: 2 } }}>Doublons</Badge>
          </Button>}
          <Box sx={{ flex: 1 }} />
          <IconButton color="inherit" aria-label="Applications" aria-haspopup="true" onClick={(e) => setMenuApps(e.currentTarget)}>
            <Apps />
          </IconButton>
          <Popover anchorEl={menuApps} open={!!menuApps} onClose={() => setMenuApps(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }} slotProps={{ paper: { sx: { borderRadius: '14px', p: 1, mt: 0.5, maxWidth: 'calc(100vw - 16px)' } } }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, maxWidth: 360 }}>
              {applications.map((a) => (
                <ButtonBase key={a.cle} onClick={() => { setMenuApps(null); naviguer(a.chemin) }}
                  sx={{ flexDirection: 'column', gap: 0.75, px: 1.75, py: 1.25, minWidth: 80, borderRadius: '10px', bgcolor: a.cle === courante ? 'action.selected' : 'transparent', '&:hover': { bgcolor: 'action.hover' } }}>
                  <Box sx={{ width: 48, height: 48, borderRadius: '50%', display: 'grid', placeItems: 'center', color: '#fff', bgcolor: a.couleur }}>{a.icone}</Box>
                  <Typography variant="body2" sx={{ textAlign: 'center', lineHeight: 1.2, fontWeight: a.cle === courante ? 700 : 400 }}>{a.nom}</Typography>
                </ButtonBase>
              ))}
            </Box>
          </Popover>
          <IconButton color="inherit" aria-label="Mon compte" onClick={(e) => setMenu(e.currentTarget)}>
            <AccountCircle />
          </IconButton>
          <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
            <MenuItem disabled><ListItemText primary={utilisateur?.username} secondary="connecté" /></MenuItem>
            {admin && <MenuItem onClick={() => { setMenu(null); naviguer('/membres/tarifs') }}>Tarifs</MenuItem>}
            {admin && <MenuItem onClick={() => { setMenu(null); naviguer('/membres/organisations') }}>Organisations</MenuItem>}
            {admin && <MenuItem onClick={() => { setMenu(null); naviguer('/membres/groupes') }}>Groupes</MenuItem>}
            {admin && <MenuItem onClick={() => { setMenu(null); naviguer('/membres/doublons') }}>Doublons</MenuItem>}
            <MenuItem onClick={async () => { setMenu(null); await deconnexion(); naviguer('/connexion') }}>Déconnexion</MenuItem>
          </Menu>
        </Toolbar>
        {/* liseré aux couleurs du Joker */}
        <Box sx={{ height: 3, background: `linear-gradient(90deg, ${CHARTE.jokerVert} 50%, ${CHARTE.jokerViolet} 50%)` }} />
      </AppBar>
      <Container maxWidth={chemin.startsWith('/caisse') ? 'lg' : 'md'} sx={{ py: { xs: 3, md: 2 }, pb: 6 }}>
        <Outlet />
      </Container>
    </>
  )
}
