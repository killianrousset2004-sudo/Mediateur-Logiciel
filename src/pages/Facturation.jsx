import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Download, Euro, Clock, CheckCircle2, AlertCircle } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { generateInvoiceDocx } from '../utils/docx'

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function Facturation() {
  const { state } = useApp()
  const navigate = useNavigate()
  const [tab, setTab] = useState('Toutes')
  const [downloading, setDownloading] = useState(null)

  // Aggregate all facture items across dossiers
  const allItems = state.dossiers.flatMap(d =>
    d.factureItems.map(item => ({ ...item, dossier: d }))
  ).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))

  const totalCA = allItems.reduce((s, i) => s + Number(i.montant), 0)

  const stats = [
    { label: 'CA total', value: `${totalCA.toLocaleString('fr-FR')} €`, icon: Euro, color: 'text-emerald-400' },
    { label: 'Prestations', value: allItems.length, icon: CheckCircle2, color: 'text-primary-400' },
    { label: 'Dossiers facturés', value: new Set(allItems.map(i => i.dossier.id)).size, icon: Clock, color: 'text-orange-400' },
    { label: 'Dossiers sans facturation', value: state.dossiers.filter(d => d.factureItems.length === 0).length, icon: AlertCircle, color: 'text-dark-400' },
  ]

  async function handleDownload(item) {
    setDownloading(item.id)
    try {
      await generateInvoiceDocx(item.dossier, [item])
    } catch (err) {
      console.error(err)
    }
    setDownloading(null)
  }

  const tabs = ['Toutes', 'Familiale', 'Consommation']
  const filtered = allItems.filter(i => {
    if (tab === 'Toutes') return true
    if (tab === 'Familiale') return i.dossier.type !== 'Consommation'
    return i.dossier.type === 'Consommation'
  })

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

      <div className="card p-0 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800">
          <div className="flex gap-1">
            {tabs.map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${tab === t ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30' : 'text-dark-400 hover:text-dark-200 hover:bg-dark-800'}`}
              >
                {t}
              </button>
            ))}
          </div>
          <p className="text-xs text-dark-500 font-ref">
            Gérez les factures depuis chaque fiche dossier
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-dark-800 bg-dark-950/50">
              <tr>
                <th className="table-header text-left py-3 px-4">Dossier</th>
                <th className="table-header text-left py-3 px-4">Parties</th>
                <th className="table-header text-left py-3 px-4">Description</th>
                <th className="table-header text-left py-3 px-4">Date</th>
                <th className="table-header text-right py-3 px-4">Montant</th>
                <th className="table-header text-center py-3 px-4">.docx</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => (
                <tr
                  key={item.id}
                  className="table-row cursor-pointer"
                  onClick={() => navigate(`/dossiers/${item.dossier.id}?tab=facturation`)}
                >
                  <td className="table-cell font-ref text-primary-400">{item.dossier.id}</td>
                  <td className="table-cell text-dark-300">{item.dossier.parties}</td>
                  <td className="table-cell text-dark-400">{item.description}</td>
                  <td className="table-cell font-ref text-dark-400">{formatDate(item.date)}</td>
                  <td className="table-cell text-right font-semibold font-ref text-emerald-400">{Number(item.montant).toLocaleString('fr-FR')} €</td>
                  <td className="table-cell text-center" onClick={e => e.stopPropagation()}>
                    <button
                      onClick={() => handleDownload(item)}
                      disabled={downloading === item.id}
                      className="text-dark-500 hover:text-primary-400 transition-colors disabled:opacity-50"
                    >
                      <Download size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-12 text-dark-600">
              <p className="text-sm">Aucune prestation facturée</p>
              <p className="text-xs mt-1">Ajoutez des prestations depuis les fiches dossiers</p>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t border-dark-800">
          <span className="text-xs text-dark-500 font-ref">{filtered.length} prestation{filtered.length > 1 ? 's' : ''}</span>
          <span className="text-sm font-semibold font-ref text-white">
            Total : {filtered.reduce((s, i) => s + Number(i.montant), 0).toLocaleString('fr-FR')} €
          </span>
        </div>
      </div>
    </div>
  )
}
