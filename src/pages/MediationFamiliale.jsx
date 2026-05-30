import { useNavigate } from 'react-router-dom'
import { Users, Plus, Clock, CheckCircle2, XCircle, AlertCircle } from 'lucide-react'
import { useApp } from '../context/AppContext'
import EditableBadge, { STATUS_OPTIONS, STATUS_BADGE } from '../components/EditableBadge'

export default function MediationFamiliale() {
  const { state, dispatch } = useApp()
  const navigate = useNavigate()

  const dossiers = state.dossiers.filter(d => d.type !== 'Consommation')

  const stats = [
    { label: 'Dossiers actifs', value: dossiers.filter(d => !['Clôturé', 'Sans accord'].includes(d.statut)).length, icon: Users, color: 'text-primary-400' },
    { label: 'En cours', value: dossiers.filter(d => d.statut === 'En cours').length, icon: Clock, color: 'text-blue-400' },
    { label: 'Accords conclus', value: dossiers.filter(d => d.statut === 'Accord').length, icon: CheckCircle2, color: 'text-emerald-400' },
    { label: 'Sans accord', value: dossiers.filter(d => d.statut === 'Sans accord').length, icon: XCircle, color: 'text-red-400' },
  ]

  const typologies = [
    { label: 'Divorce / Séparation', count: dossiers.filter(d => d.type === 'Familiale Conventionnelle').length },
    { label: 'Médiation judiciaire', count: dossiers.filter(d => d.type === 'Familiale Judiciaire').length },
  ]
  const maxCount = Math.max(...typologies.map(t => t.count), 1)

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(s => (
          <div key={s.label} className="stat-card">
            <div className="flex items-center justify-between">
              <span className="text-xs text-dark-400 font-medium">{s.label}</span>
              <s.icon size={18} className={s.color} />
            </div>
            <p className="text-2xl font-bold text-white">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 card p-0 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800">
            <h2 className="text-sm font-semibold text-white">Dossiers familiaux</h2>
          </div>
          <table className="w-full">
            <thead className="border-b border-dark-800 bg-dark-950/50">
              <tr>
                <th className="table-header text-left py-3 px-4">Réf.</th>
                <th className="table-header text-left py-3 px-4">Parties</th>
                <th className="table-header text-left py-3 px-4">Type</th>
                <th className="table-header text-center py-3 px-4">Séances</th>
                <th className="table-header text-left py-3 px-4">Statut</th>
              </tr>
            </thead>
            <tbody>
              {dossiers.map(d => (
                <tr key={d.id} className="table-row cursor-pointer" onClick={() => navigate(`/dossiers/${d.id}`)}>
                  <td className="table-cell font-ref text-primary-400 text-xs">{d.id}</td>
                  <td className="table-cell font-medium text-dark-100">{d.parties}</td>
                  <td className="table-cell">
                    <span className={d.type === 'Familiale Judiciaire' ? 'badge-purple' : 'badge-blue'}>
                      {d.type === 'Familiale Judiciaire' ? 'Judiciaire' : 'Conventionnelle'}
                    </span>
                  </td>
                  <td className="table-cell text-center">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-dark-800 text-xs text-dark-300">{d.seances}</span>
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

        <div className="space-y-4">
          <div className="card">
            <h2 className="text-sm font-semibold text-white mb-4">Répartition</h2>
            <div className="space-y-4">
              {typologies.map(t => (
                <div key={t.label}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-dark-300">{t.label}</span>
                    <span className="text-xs font-ref text-dark-500">{t.count}</span>
                  </div>
                  <div className="h-1.5 bg-dark-800 rounded-full overflow-hidden">
                    <div className="h-full bg-primary-500 rounded-full" style={{ width: `${(t.count / maxCount) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="flex items-start gap-2">
              <AlertCircle size={14} className="text-orange-400 shrink-0 mt-0.5" />
              <p className="text-xs text-dark-400">
                <span className="text-orange-300 font-medium">{dossiers.filter(d => d.statut === 'En attente').length} dossier(s)</span> en attente de réponse des parties.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
