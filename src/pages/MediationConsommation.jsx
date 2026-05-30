import { useNavigate } from 'react-router-dom'
import { ShoppingCart, Building2, Clock, CheckCircle2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import EditableBadge, { STATUS_OPTIONS, STATUS_BADGE } from '../components/EditableBadge'

export default function MediationConsommation() {
  const { state, dispatch } = useApp()
  const navigate = useNavigate()

  const dossiers = state.dossiers.filter(d => d.type === 'Consommation')

  const entreprisesMap = {}
  dossiers.forEach(d => {
    const name = d.parties.split(' / ')[1] ?? d.parties
    entreprisesMap[name] = (entreprisesMap[name] ?? 0) + 1
  })
  const entreprises = Object.entries(entreprisesMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)

  const stats = [
    { label: 'Dossiers actifs', value: dossiers.filter(d => !['Clôturé', 'Sans accord'].includes(d.statut)).length, icon: ShoppingCart, color: 'text-primary-400' },
    { label: 'Entreprises', value: entreprises.length, icon: Building2, color: 'text-purple-400' },
    { label: 'Délai moyen', value: '32 j', icon: Clock, color: 'text-orange-400' },
    { label: 'Taux résolution', value: dossiers.length ? `${Math.round((dossiers.filter(d => d.statut === 'Accord' || d.statut === 'Clôturé').length / dossiers.length) * 100)} %` : '—', icon: CheckCircle2, color: 'text-emerald-400' },
  ]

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
          <div className="px-5 py-4 border-b border-dark-800">
            <h2 className="text-sm font-semibold text-white">Dossiers consommation</h2>
          </div>
          <table className="w-full">
            <thead className="border-b border-dark-800 bg-dark-950/50">
              <tr>
                <th className="table-header text-left py-3 px-4">Réf.</th>
                <th className="table-header text-left py-3 px-4">Parties</th>
                <th className="table-header text-center py-3 px-4">Séances</th>
                <th className="table-header text-left py-3 px-4">Statut</th>
              </tr>
            </thead>
            <tbody>
              {dossiers.map(d => (
                <tr key={d.id} className="table-row cursor-pointer" onClick={() => navigate(`/dossiers/${d.id}`)}>
                  <td className="table-cell font-ref text-primary-400 text-xs">{d.id}</td>
                  <td className="table-cell font-medium text-dark-100">{d.parties}</td>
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

        <div className="card">
          <h2 className="text-sm font-semibold text-white mb-4">Entreprises impliquées</h2>
          <div className="space-y-2">
            {entreprises.map(([nom, count]) => (
              <div key={nom} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-dark-800 transition-colors">
                <span className="text-sm text-dark-200">{nom}</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold font-ref text-dark-300">{count}</span>
                  <span className="text-xs text-dark-500">dossier{count > 1 ? 's' : ''}</span>
                </div>
              </div>
            ))}
            {entreprises.length === 0 && (
              <p className="text-sm text-dark-600 text-center py-6">Aucune donnée</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
