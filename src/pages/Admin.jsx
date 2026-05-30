import { NavLink, Outlet, Navigate, useLocation } from 'react-router-dom'
import { Layers, SlidersHorizontal, Download, ScrollText, Settings2 } from 'lucide-react'

const subNav = [
  { to: '/admin/types', icon: Layers, label: 'Types de médiation', desc: 'Types, sous-types, workflows, tarifs' },
  { to: '/admin/parametres', icon: SlidersHorizontal, label: 'Paramètres', desc: 'Général, utilisateurs, rôles' },
  { to: '/admin/parametrage', icon: Settings2, label: 'Paramétrage', desc: 'Statuts, couleurs, rôles contacts' },
  { to: '/admin/exports', icon: Download, label: 'Exports', desc: 'CSV, rapports, factures' },
  { to: '/admin/journal', icon: ScrollText, label: "Journal d'activité", desc: 'Historique des actions' },
]

export default function Admin() {
  const { pathname } = useLocation()
  if (pathname === '/admin') return <Navigate to="/admin/types" replace />

  return (
    <div className="flex gap-6 max-w-6xl">
      {/* Secondary sidebar */}
      <div className="w-56 shrink-0">
        <nav className="space-y-0.5">
          {subNav.map(({ to, icon: Icon, label, desc }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-start gap-3 px-3 py-3 rounded-xl transition-all cursor-pointer ${isActive ? 'bg-primary-500/15 border border-primary-500/25' : 'hover:bg-dark-800'}`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={16} className={`shrink-0 mt-0.5 ${isActive ? 'text-primary-400' : 'text-dark-500'}`} />
                  <div>
                    <p className={`text-xs font-semibold ${isActive ? 'text-primary-300' : 'text-dark-300'}`}>{label}</p>
                    <p className="text-xs text-dark-600 mt-0.5">{desc}</p>
                  </div>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <Outlet />
      </div>
    </div>
  )
}
