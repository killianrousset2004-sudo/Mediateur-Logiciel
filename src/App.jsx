import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Dossiers from './pages/Dossiers'
import DossierDetail from './pages/DossierDetail'
import Contacts from './pages/Contacts'
import Emails from './pages/Emails'
import MediationFamiliale from './pages/MediationFamiliale'
import MediationConsommation from './pages/MediationConsommation'
import Agenda from './pages/Agenda'
import Facturation from './pages/Facturation'
import Statistiques from './pages/Statistiques'
import Admin from './pages/Admin'
import TypesMediation from './pages/admin/TypesMediation'
import Parametres from './pages/admin/Parametres'
import Exports from './pages/admin/Exports'
import Journal from './pages/admin/Journal'
import Parametrage from './pages/admin/Parametrage'

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/tableau-de-bord" replace />} />
            <Route path="tableau-de-bord" element={<Dashboard />} />
            <Route path="dossiers" element={<Dossiers />} />
            <Route path="dossiers/:id" element={<DossierDetail />} />
            <Route path="contacts" element={<Contacts />} />
            <Route path="emails" element={<Emails />} />
            <Route path="mediation-familiale" element={<MediationFamiliale />} />
            <Route path="mediation-consommation" element={<MediationConsommation />} />
            <Route path="agenda" element={<Agenda />} />
            <Route path="facturation" element={<Facturation />} />
            <Route path="statistiques" element={<Statistiques />} />
            <Route path="admin" element={<Admin />}>
              <Route path="types" element={<TypesMediation />} />
              <Route path="parametres" element={<Parametres />} />
              <Route path="exports" element={<Exports />} />
              <Route path="journal" element={<Journal />} />
              <Route path="parametrage" element={<Parametrage />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  )
}
