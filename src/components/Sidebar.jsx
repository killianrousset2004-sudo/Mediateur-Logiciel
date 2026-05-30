import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, FolderOpen, Users, ShoppingCart,
  CalendarDays, Receipt, BarChart3,
  Scale, ChevronLeft, ChevronRight, ChevronDown, Settings, BookUser, Mail,
} from 'lucide-react'

const navSections = [
  {
    key: 'principal',
    label: 'Principal',
    items: [
      { to: '/tableau-de-bord', icon: LayoutDashboard, label: 'Tableau de bord' },
      { to: '/dossiers', icon: FolderOpen, label: 'Dossiers' },
      { to: '/contacts', icon: BookUser, label: 'Contacts' },
      { to: '/agenda', icon: CalendarDays, label: 'Agenda' },
      { to: '/emails', icon: Mail, label: 'Emails' },
    ],
  },
  {
    key: 'mediation',
    label: 'Médiation',
    items: [
      { to: '/mediation-familiale', icon: Users, label: 'Médiation Familiale' },
      { to: '/mediation-consommation', icon: ShoppingCart, label: 'Médiation Consommation' },
    ],
  },
  {
    key: 'gestion',
    label: 'Gestion',
    items: [
      { to: '/facturation', icon: Receipt, label: 'Facturation' },
      { to: '/statistiques', icon: BarChart3, label: 'Statistiques' },
    ],
  },
]

function loadSectionState() {
  try {
    const stored = localStorage.getItem('mediatool-sidebar-sections')
    if (stored) return JSON.parse(stored)
  } catch {}
  return { principal: true, mediation: true, gestion: true }
}

export default function Sidebar({ collapsed, onToggle }) {
  const [openSections, setOpenSections] = useState(loadSectionState)

  function toggleSection(key) {
    setOpenSections(prev => {
      const next = { ...prev, [key]: !prev[key] }
      try { localStorage.setItem('mediatool-sidebar-sections', JSON.stringify(next)) } catch {}
      return next
    })
  }

  return (
    <aside className={`fixed left-0 top-0 flex flex-col bg-dark-900 border-r border-dark-800 transition-all duration-200 ease-in-out z-40 h-screen ${collapsed ? 'w-16' : 'w-60'}`}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-14 border-b border-dark-800 shrink-0">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary-500 shrink-0">
          <Scale size={16} className="text-white" />
        </div>
        {!collapsed && <span className="text-white font-semibold text-base tracking-tight truncate">MédiaTool</span>}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-4">
        {navSections.map((section) => {
          const isOpen = openSections[section.key] !== false
          // In collapsed (icon-only) mode, always show all items
          const showItems = collapsed || isOpen

          return (
            <div key={section.key}>
              {!collapsed && (
                <button
                  onClick={() => toggleSection(section.key)}
                  className="w-full flex items-center justify-between px-2 mb-1.5 group"
                >
                  <p className="section-title">{section.label}</p>
                  <ChevronDown
                    size={11}
                    className={`text-dark-700 group-hover:text-dark-500 transition-transform duration-200 ${isOpen ? '' : '-rotate-90'}`}
                  />
                </button>
              )}
              <div className={`overflow-hidden transition-all duration-200 ease-in-out ${showItems ? 'max-h-96' : 'max-h-0'}`}>
                <ul className="space-y-0.5">
                  {section.items.map(({ to, icon: Icon, label }) => (
                    <li key={to}>
                      <NavLink
                        to={to}
                        end={to === '/dossiers'}
                        title={collapsed ? label : undefined}
                        className={({ isActive }) =>
                          `nav-item ${isActive ? 'nav-item-active' : 'nav-item-default'} ${collapsed ? 'justify-center px-2' : ''}`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon size={18} className={`nav-icon shrink-0 ${isActive ? 'text-primary-400' : ''}`} />
                            {!collapsed && <span className="truncate">{label}</span>}
                          </>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )
        })}
      </nav>

      {/* Admin link */}
      <div className="px-2 pb-2 shrink-0 border-t border-dark-800 pt-2">
        <NavLink
          to="/admin"
          title={collapsed ? 'Administration' : undefined}
          className={({ isActive }) =>
            `nav-item ${isActive ? 'nav-item-active' : 'nav-item-default'} ${collapsed ? 'justify-center px-2' : ''}`
          }
        >
          {({ isActive }) => (
            <>
              <Settings size={18} className={`nav-icon shrink-0 ${isActive ? 'text-primary-400' : ''}`} />
              {!collapsed && <span className="truncate text-xs">Administration</span>}
            </>
          )}
        </NavLink>
      </div>

      {/* Collapse toggle */}
      <div className="px-2 pb-4 shrink-0">
        <button
          onClick={onToggle}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-dark-500 hover:text-dark-300 hover:bg-dark-800 text-xs font-medium transition-colors ${collapsed ? 'justify-center' : ''}`}
        >
          {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /><span>Réduire</span></>}
        </button>
      </div>
    </aside>
  )
}
