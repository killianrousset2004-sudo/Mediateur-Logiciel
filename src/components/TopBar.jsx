import { useState, useRef, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { Menu, Bell, Search, CircleUser, User, Settings, LogOut, ChevronDown, AlertTriangle, Clock, CalendarDays, Receipt } from 'lucide-react'
import { useApp } from '../context/AppContext'

const pageTitles = {
  '/tableau-de-bord':        'Tableau de bord',
  '/dossiers':               'Dossiers',
  '/contacts':               'Contacts',
  '/emails':                 'Emails',
  '/mediation-familiale':    'Médiation Familiale',
  '/mediation-consommation': 'Médiation Consommation',
  '/agenda':                 'Agenda',
  '/facturation':            'Facturation',
  '/documents':              'Documents',
  '/statistiques':           'Statistiques',
  '/admin':                  'Administration',
}

const NOTIF_GROUP_CFG = {
  late:    { label: 'Étapes en retard',    Icon: AlertTriangle, color: 'text-red-400',    bg: 'bg-red-500/15' },
  soon:    { label: '3 prochains jours',   Icon: Clock,         color: 'text-amber-400',  bg: 'bg-amber-500/15' },
  event:   { label: 'Événements proches',  Icon: CalendarDays,  color: 'text-blue-400',   bg: 'bg-blue-500/15' },
  invoice: { label: 'Factures impayées',   Icon: Receipt,       color: 'text-emerald-400',bg: 'bg-emerald-500/15' },
}

function isoToday(offsetDays = 0) {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + offsetDays)
  return d.toISOString().slice(0, 10)
}

function NotificationPanel() {
  const { state, dispatch } = useApp()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const panelRef = useRef(null)
  const btnRef = useRef(null)

  useEffect(() => {
    if (!open) return
    function onDown(e) {
      if (!panelRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const todayStr    = isoToday(0)
  const tomorrowStr = isoToday(1)
  const in3DaysStr  = isoToday(3)
  const ago30Str    = isoToday(-30)

  const notifs = []

  for (const d of state.dossiers) {
    if (d.archived) continue
    for (const t of (d.taches ?? [])) {
      if (!t.visible || t.statut === 'done') continue
      if (t.echeance && t.echeance < todayStr)
        notifs.push({ key: `late-${d.id}-${t.id}`, type: 'late', label: t.titre, sub: `${d.id} · ${d.parties}`, dossierId: d.id })
      else if (t.echeance && t.echeance >= todayStr && t.echeance <= in3DaysStr)
        notifs.push({ key: `soon-${d.id}-${t.id}`, type: 'soon', label: t.titre, sub: `${d.id} · ${d.parties}`, dossierId: d.id })
    }
    for (const f of (d.factures ?? [])) {
      if (f.statut !== 'payee' && f.date && f.date < ago30Str)
        notifs.push({ key: `inv-${d.id}-${f.id}`, type: 'invoice', label: 'Facture impayée', sub: `${d.id} · ${d.parties}`, dossierId: d.id })
    }
  }

  for (const ev of state.events) {
    if (ev.date === todayStr)
      notifs.push({ key: `evt-${ev.id}`, type: 'event', label: ev.titre, sub: `Aujourd'hui ${ev.heure}`, dossierId: ev.dossierId })
    else if (ev.date === tomorrowStr)
      notifs.push({ key: `evt-${ev.id}`, type: 'event', label: ev.titre, sub: `Demain ${ev.heure}`, dossierId: ev.dossierId })
  }

  const unreadCount = notifs.filter(n => !state.readNotifs.includes(n.key)).length

  function markRead(key) { dispatch({ type: 'MARK_NOTIF_READ', key }) }
  function markAllRead() { dispatch({ type: 'MARK_ALL_NOTIFS_READ', keys: notifs.map(n => n.key) }) }

  function handleNotifClick(n) {
    markRead(n.key)
    if (n.dossierId) navigate(`/dossiers/${n.dossierId}`)
    setOpen(false)
  }

  const groups = Object.keys(NOTIF_GROUP_CFG)
    .map(k => ({ key: k, ...NOTIF_GROUP_CFG[k], items: notifs.filter(n => n.type === k) }))
    .filter(g => g.items.length > 0)

  return (
    <>
      <button
        ref={btnRef}
        onClick={() => setOpen(o => !o)}
        className="relative text-dark-400 hover:text-dark-100 transition-colors"
        aria-label="Notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center px-0.5 font-bold leading-none">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && createPortal(
        <div
          ref={panelRef}
          style={{ position: 'fixed', top: 60, right: 16, width: 344, zIndex: 9999, maxHeight: 520 }}
          className="bg-dark-800 border border-dark-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700 shrink-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-white">Notifications</p>
              {unreadCount > 0 && (
                <span className="text-[10px] bg-red-500 text-white rounded-full px-1.5 py-0.5 font-bold">{unreadCount}</span>
              )}
            </div>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="text-xs text-dark-500 hover:text-dark-200 transition-colors">
                Tout marquer lu
              </button>
            )}
          </div>

          <div className="overflow-y-auto flex-1">
            {groups.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-12 text-dark-600">
                <Bell size={28} />
                <p className="text-sm">Aucune notification</p>
              </div>
            ) : (
              groups.map(g => (
                <div key={g.key}>
                  <div className={`flex items-center gap-2 px-4 py-2 border-b border-dark-700 ${g.bg}`}>
                    <g.Icon size={12} className={g.color} />
                    <p className={`text-xs font-semibold uppercase tracking-wide ${g.color}`}>{g.label}</p>
                  </div>
                  {g.items.map(n => {
                    const isRead = state.readNotifs.includes(n.key)
                    return (
                      <button key={n.key} onClick={() => handleNotifClick(n)}
                        className={`w-full text-left px-4 py-3 flex items-start gap-2.5 hover:bg-dark-700/60 transition-colors border-b border-dark-800/60 ${isRead ? 'opacity-50' : ''}`}
                      >
                        {!isRead && <div className="w-1.5 h-1.5 rounded-full bg-primary-400 shrink-0 mt-1.5" />}
                        <div className={!isRead ? '' : 'pl-4'}>
                          <p className="text-xs font-medium text-dark-200 truncate max-w-56">{n.label}</p>
                          <p className="text-xs text-dark-500 font-ref mt-0.5">{n.sub}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              ))
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  )
}

function UserMenu() {
  const navigate = useNavigate()
  const { state } = useApp()
  const mediateur = state.parametres.mediateur || 'Médiateur'
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const btnRef = useRef(null)
  const dropRef = useRef(null)

  function handleClick() {
    const rect = btnRef.current.getBoundingClientRect()
    setPos({ top: rect.bottom + 6, left: rect.right - 180 })
    setOpen(o => !o)
  }

  useEffect(() => {
    if (!open) return
    function onDown(e) {
      if (!dropRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  function go(path) { navigate(path); setOpen(false) }

  return (
    <>
      <button ref={btnRef} onClick={handleClick}
        className="flex items-center gap-2 text-dark-400 hover:text-dark-100 transition-colors">
        <div className="w-8 h-8 rounded-full bg-primary-500/20 border border-primary-500/30 flex items-center justify-center">
          <CircleUser size={18} className="text-primary-400" />
        </div>
        <span className="text-sm font-medium text-dark-300 hidden md:block">{mediateur}</span>
        <ChevronDown size={14} className="text-dark-500 hidden md:block" />
      </button>

      {open && createPortal(
        <div ref={dropRef}
          style={{ position: 'fixed', top: pos.top, left: pos.left, zIndex: 9999, width: 180 }}
          className="bg-dark-800 border border-dark-700 rounded-xl shadow-2xl overflow-hidden py-1">
          <div className="px-3 py-2 border-b border-dark-700 mb-1">
            <p className="text-xs font-semibold text-white">{mediateur}</p>
            <p className="text-xs text-dark-500 font-ref">Médiateur</p>
          </div>
          <button onClick={() => go('/admin/parametres')} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-dark-300 hover:text-white hover:bg-dark-700 transition-colors">
            <User size={14} className="text-dark-400" /> Mon profil
          </button>
          <button onClick={() => go('/admin')} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-dark-300 hover:text-white hover:bg-dark-700 transition-colors">
            <Settings size={14} className="text-dark-400" /> Administration
          </button>
          <div className="border-t border-dark-700 my-1" />
          <button onClick={() => setOpen(false)} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-dark-700 transition-colors">
            <LogOut size={14} /> Déconnexion
          </button>
        </div>,
        document.body
      )}
    </>
  )
}

function GlobalSearch() {
  const navigate = useNavigate()
  const { state } = useApp()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const inputRef = useRef(null)
  const dropRef = useRef(null)

  const results = q.trim().length >= 1
    ? state.dossiers.filter(d =>
        d.parties.toLowerCase().includes(q.toLowerCase()) ||
        d.id.toLowerCase().includes(q.toLowerCase())
      ).slice(0, 6)
    : []

  useEffect(() => {
    if (!open) return
    function onDown(e) {
      if (!dropRef.current?.contains(e.target) && !inputRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  function go(id) { navigate(`/dossiers/${id}`); setQ(''); setOpen(false) }

  return (
    <div className="relative hidden sm:block">
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500 pointer-events-none" />
      <input ref={inputRef} type="text" value={q}
        onChange={e => { setQ(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        placeholder="Rechercher un dossier…"
        className="bg-dark-800 border border-dark-700 rounded-lg pl-9 pr-4 py-1.5 text-sm text-dark-200 placeholder-dark-500 focus:outline-none focus:border-primary-500 transition-colors w-52" />
      {open && results.length > 0 && createPortal(
        <div ref={dropRef}
          style={{ position: 'fixed', top: inputRef.current ? inputRef.current.getBoundingClientRect().bottom + 4 : 0, left: inputRef.current ? inputRef.current.getBoundingClientRect().left : 0, width: 280, zIndex: 9999 }}
          className="bg-dark-800 border border-dark-700 rounded-xl shadow-2xl overflow-hidden py-1">
          {results.map(d => (
            <button key={d.id} onClick={() => go(d.id)}
              className="w-full flex items-center justify-between px-3 py-2 hover:bg-dark-700 transition-colors text-left">
              <div>
                <p className="text-sm font-medium text-dark-100">{d.parties}</p>
                <p className="text-xs font-ref text-dark-500">{d.id} · {d.type}</p>
              </div>
              <span className={`text-xs px-1.5 py-0.5 rounded font-ref ${d.statut === 'En cours' ? 'text-blue-300 bg-blue-500/10' : d.statut === 'Accord' ? 'text-emerald-300 bg-emerald-500/10' : 'text-dark-400 bg-dark-700'}`}>
                {d.statut}
              </span>
            </button>
          ))}
        </div>,
        document.body
      )}
    </div>
  )
}

export default function TopBar({ onMenuClick }) {
  const { pathname } = useLocation()
  const base = '/' + pathname.split('/')[1]
  const isDossierDetail = pathname.startsWith('/dossiers/') && pathname.length > '/dossiers/'.length
  const isAdmin = pathname.startsWith('/admin')
  const title = isDossierDetail ? 'Dossiers' : (isAdmin ? 'Administration' : (pageTitles[base] ?? 'MédiaTool'))

  return (
    <header className="flex items-center justify-between h-14 px-6 bg-dark-900 border-b border-dark-800 shrink-0">
      <div className="flex items-center gap-4">
        <button onClick={onMenuClick} className="text-dark-400 hover:text-dark-100 transition-colors" aria-label="Menu">
          <Menu size={20} />
        </button>
        <h1 className="page-title">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
        <GlobalSearch />
        <NotificationPanel />
        <UserMenu />
      </div>
    </header>
  )
}
