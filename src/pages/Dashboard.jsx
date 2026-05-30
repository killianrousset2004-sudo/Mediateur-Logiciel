import { FolderOpen, CalendarDays, Clock, TrendingUp, AlertTriangle, ArrowRight, Diamond, Bell, CheckSquare, Users, MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import EditableBadge, { STATUS_OPTIONS, STATUS_BADGE } from '../components/EditableBadge'
import { useTypeConfig } from '../context/AppContext'

function daysUntil(iso) {
  if (!iso) return null
  return Math.ceil((new Date(iso) - Date.now()) / 86400000)
}

const TYPE_CFG = {
  jalon: { icon: Diamond, color: 'text-purple-400' },
  notification: { icon: Bell, color: 'text-amber-400' },
  'tâche': { icon: CheckSquare, color: 'text-primary-400' },
  'séance': { icon: Users, color: 'text-teal-400' },
  entretien: { icon: MessageCircle, color: 'text-blue-400' },
}

function buildCritiques(dossiers) {
  const items = []
  for (const d of dossiers) {
    if (['Clôturé', 'Accord', 'Sans accord'].includes(d.statut)) continue
    for (const t of (d.taches ?? [])) {
      if (t.statut === 'done' || !t.echeance) continue
      if (t.type === 'jalon' || t.type === 'notification') {
        items.push({ dossier: d, tache: t, days: daysUntil(t.echeance) })
      }
    }
  }
  return items.sort((a, b) => {
    // Urgency tiers: overdue/J-1 → J-2 → J-7 range → further, then date
    function tier(d) { return d <= 1 ? 0 : d <= 2 ? 1 : d <= 7 ? 2 : 3 }
    const ta = tier(a.days), tb = tier(b.days)
    if (ta !== tb) return ta - tb
    return a.days - b.days
  })
}

function buildActions(dossiers) {
  const items = []
  for (const d of dossiers) {
    if (['Clôturé', 'Accord', 'Sans accord'].includes(d.statut)) continue
    const next = (d.taches ?? []).find(t =>
      t.statut !== 'done' && t.visible !== false && ['tâche', 'séance', 'entretien'].includes(t.type)
    )
    if (next) items.push({ dossier: d, tache: next })
  }
  return items.sort((a, b) => {
    const da = a.tache.echeance || '9999-99-99'
    const db = b.tache.echeance || '9999-99-99'
    if (da !== db) return da < db ? -1 : 1
    return a.dossier.id.localeCompare(b.dossier.id)
  })
}

function ActionRow({ action }) {
  const { dossier, tache } = action
  const cfg = TYPE_CFG[tache.type] ?? TYPE_CFG['tâche']
  const TypeIcon = cfg.icon
  const days = tache.echeance ? daysUntil(tache.echeance) : null

  return (
    <div className="flex items-center gap-3 p-2.5 rounded-lg bg-dark-800/50 border border-dark-700/50 hover:border-dark-600 transition-colors">
      <TypeIcon size={12} className={`${cfg.color} shrink-0`} />
      <div className="flex-1 min-w-0">
        <p className="text-xs text-dark-100 truncate">{tache.titre}</p>
        <div className="flex items-center gap-1.5 mt-0.5">
          <Link to={`/dossiers/${dossier.id}`} className="text-xs font-ref text-primary-400 hover:text-primary-300">{dossier.id}</Link>
          <span className="text-xs text-dark-600">·</span>
          <span className="text-xs text-dark-500 truncate">{dossier.parties}</span>
        </div>
      </div>
      {days !== null && (
        <span className={`shrink-0 text-xs font-ref ${days < 0 ? 'text-red-400' : days <= 7 ? 'text-orange-400' : 'text-dark-600'}`}>
          {days < 0 ? 'En retard' : days === 0 ? 'Auj.' : `J-${days}`}
        </span>
      )}
    </div>
  )
}

const URGENCY_GROUPS = [
  { key: 'overdue',    label: '⛔ En retard',     test: d => d < 0 },
  { key: 'urgent',     label: '🔴 Urgent',         test: d => d >= 0 && d <= 2 },
  { key: 'proche',     label: '🟠 Proche',         test: d => d >= 3 && d <= 5 },
  { key: 'surveiller', label: '🟡 À surveiller',   test: d => d >= 6 && d <= 9 },
  { key: 'avenir',     label: '📅 À venir',        test: d => d >= 10 },
]

function alertCardColors(days) {
  if (days < 0 || days <= 2) return { bg: 'bg-red-500/10 border-red-500/20', icon: 'text-red-400', badge: 'bg-red-500/20 text-red-300 border-red-500/30' }
  if (days <= 5)             return { bg: 'bg-orange-500/10 border-orange-500/20', icon: 'text-orange-400', badge: 'bg-orange-500/20 text-orange-300 border-orange-500/30' }
  if (days <= 9)             return { bg: 'bg-orange-300/5 border-orange-200/20', icon: 'text-orange-300', badge: 'bg-orange-200/15 text-orange-200 border-orange-200/25' }
  return                            { bg: 'bg-amber-500/5 border-amber-500/10', icon: 'text-amber-400', badge: 'bg-amber-500/10 text-amber-300 border-amber-500/20' }
}

function AlertCard({ alert }) {
  const { dossier, tache, days } = alert
  const { bg, icon, badge } = alertCardColors(days)
  const label = days < 0 ? 'En retard' : days === 0 ? 'Aujourd\'hui' : `J-${days}`

  return (
    <div className={`flex items-start gap-3 p-3 rounded-xl border ${bg}`}>
      <AlertTriangle size={15} className={`${icon} shrink-0 mt-0.5`} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <Link to={`/dossiers/${dossier.id}`} className="text-xs font-ref text-primary-400 hover:text-primary-300">{dossier.id}</Link>
          <span className="text-xs text-dark-400">{dossier.parties}</span>
        </div>
        <p className="text-xs text-dark-200 truncate">{tache.titre}</p>
      </div>
      <div className="text-right shrink-0">
        <span className={`text-xs px-1.5 py-0.5 rounded border font-medium ${badge}`}>{label}</span>
        <p className="text-xs font-ref text-dark-600 mt-0.5">{new Date(tache.echeance).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</p>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { state, dispatch } = useApp()
  const { typeOptions, typeBadge } = useTypeConfig()

  const today = new Date().toISOString().slice(0, 10)
  const liveDossiers = state.dossiers.filter(d => !d.inTrash)
  const activeDossiers = liveDossiers.filter(d => ['En cours', 'En attente'].includes(d.statut))
  const todayEvents = state.events.filter(e => e.date === today).sort((a, b) => a.heure.localeCompare(b.heure))
  const pendingDossiers = liveDossiers.filter(d => d.statut === 'En attente')
  const successDossiers = liveDossiers.filter(d => d.statut === 'Accord' || d.statut === 'Clôturé')
  const tauxReussite = liveDossiers.length ? Math.round((successDossiers.length / liveDossiers.length) * 100) : 0
  const critiques = buildCritiques(liveDossiers)
  const actions = buildActions(liveDossiers)
  const urgentCritiques = critiques.filter(a => a.days <= 2)

  const statsData = [
    { label: 'Dossiers actifs', value: activeDossiers.length, delta: `${liveDossiers.length} au total`, icon: FolderOpen, color: 'text-primary-400' },
    { label: 'Séances aujourd\'hui', value: todayEvents.length, delta: 'Planifiées', icon: CalendarDays, color: 'text-emerald-400' },
    { label: 'En attente', value: pendingDossiers.length, delta: 'Réponses clients', icon: Clock, color: 'text-orange-400' },
    { label: 'Taux de réussite', value: `${tauxReussite} %`, delta: 'Accords + Clôturés', icon: TrendingUp, color: 'text-purple-400' },
  ]

  function getEventColor(colorId) {
    return state.eventColors.find(c => c.id === colorId)?.hex ?? '#3309ff'
  }

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statsData.map(s => (
          <div key={s.label} className="stat-card">
            <div className="flex items-center justify-between">
              <span className="text-xs text-dark-400 font-medium">{s.label}</span>
              <s.icon size={18} className={s.color} />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{s.value}</p>
              <p className="text-xs text-dark-500 mt-0.5 font-ref">{s.delta}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Urgences — deux blocs */}
      {(critiques.length > 0 || actions.length > 0) && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* Échéances critiques */}
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-white">Échéances critiques</h2>
                {urgentCritiques.length > 0 && <span className="badge-red">{urgentCritiques.length}</span>}
              </div>
              <span className="text-xs text-dark-500 font-ref">{critiques.length} jalons/notif.</span>
            </div>
            {critiques.length === 0 ? (
              <p className="text-xs text-dark-600 text-center py-6">Aucune échéance critique</p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {URGENCY_GROUPS.map((g, gi) => {
                  const items = critiques.filter(c => g.test(c.days))
                  if (items.length === 0) return null
                  return (
                    <div key={g.key}>
                      {gi > 0 && <div className="border-t border-dark-800 mb-3" />}
                      <div className="space-y-2">
                        {items.map((a, i) => <AlertCard key={i} alert={a} />)}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Prochaines actions */}
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-white">Prochaines actions</h2>
              <span className="text-xs text-dark-500 font-ref">{actions.length} dossier{actions.length > 1 ? 's' : ''}</span>
            </div>
            {actions.length === 0 ? (
              <p className="text-xs text-dark-600 text-center py-6">Aucune action en attente</p>
            ) : (
              <div className="space-y-1.5 max-h-80 overflow-y-auto">
                {actions.map((a, i) => <ActionRow key={i} action={a} />)}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Dossiers récents */}
        <div className="xl:col-span-2 card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">Dossiers récents</h2>
            <Link to="/dossiers" className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1">
              Voir tout <ArrowRight size={12} />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-800">
                  <th className="table-header text-left pb-2 px-2">Réf.</th>
                  <th className="table-header text-left pb-2 px-2">Parties</th>
                  <th className="table-header text-left pb-2 px-2">Type</th>
                  <th className="table-header text-left pb-2 px-2">Statut</th>
                </tr>
              </thead>
              <tbody>
                {liveDossiers.slice(0, 5).map(d => (
                  <tr key={d.id} className="table-row">
                    <td className="table-cell font-ref text-primary-400 text-xs">{d.id}</td>
                    <td className="table-cell font-medium text-dark-100">
                      <Link to={`/dossiers/${d.id}`} className="hover:text-primary-300 transition-colors">{d.parties}</Link>
                    </td>
                    <td className="table-cell" onClick={e => e.stopPropagation()}>
                      <EditableBadge value={d.type} options={typeOptions} colorMap={typeBadge}
                        onChange={v => dispatch({ type: 'UPDATE_DOSSIER', id: d.id, changes: { type: v } })} />
                    </td>
                    <td className="table-cell" onClick={e => e.stopPropagation()}>
                      <EditableBadge value={d.statut} options={STATUS_OPTIONS} colorMap={STATUS_BADGE}
                        onChange={v => dispatch({ type: 'UPDATE_DOSSIER', id: d.id, changes: { statut: v } })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Agenda du jour */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">Aujourd'hui</h2>
            <Link to="/agenda" className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1">
              Agenda <ArrowRight size={12} />
            </Link>
          </div>
          {todayEvents.length === 0 ? (
            <p className="text-sm text-dark-600 text-center py-8">Aucun événement</p>
          ) : (
            <div className="space-y-2">
              {todayEvents.map(ev => {
                const color = getEventColor(ev.colorId)
                return (
                  <div key={ev.id} className="flex gap-3 p-2.5 rounded-lg hover:bg-dark-800 transition-colors">
                    <div className="w-1 self-stretch rounded-full shrink-0" style={{ backgroundColor: color }} />
                    <div>
                      <p className="text-xs font-mono text-primary-400">{ev.heure}{ev.heureEnd ? `–${ev.heureEnd}` : ''}</p>
                      <p className="text-sm font-medium text-dark-100">{ev.titre}</p>
                      {ev.lieu && <p className="text-xs text-dark-500 font-ref mt-0.5">{ev.lieu}</p>}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
