import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ScrollText, Download, Check, X, ChevronRight, Search } from 'lucide-react'
import { useApp } from '../../context/AppContext'

const HIST_CFG = {
  etape_validee:    { Icon: Check,        color: 'text-emerald-400', bg: 'bg-emerald-500/15', label: 'Étape validée' },
  etape_annulee:    { Icon: X,            color: 'text-red-400',     bg: 'bg-red-500/15',     label: 'Étape annulée' },
  etape_declenchee: { Icon: ChevronRight, color: 'text-blue-400',    bg: 'bg-blue-500/15',    label: 'Étape déclenchée' },
}

function getInitials(name) {
  if (!name) return '?'
  return name.split(' ').filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

function downloadCSV(entries, mediateur) {
  const header = ['Date', 'Auteur', 'Type', 'Description', 'Dossier']
  const rows = entries.map(e => [
    new Date(e.date).toLocaleString('fr-FR'),
    mediateur || '',
    HIST_CFG[e.type]?.label || e.type,
    e.texte,
    e.dossierId || '',
  ])
  const csv = [header, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `journal-activite-${new Date().getFullYear()}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function Journal() {
  const { state } = useApp()
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('')

  const mediateur = state.parametres.mediateur || 'Médiateur'

  const allEntries = state.dossiers.flatMap(d =>
    (d.historique ?? []).map(e => ({ ...e, dossierId: d.id, dossierParties: d.parties }))
  ).sort((a, b) => b.date.localeCompare(a.date))

  const filtered = allEntries.filter(e => {
    const q = search.toLowerCase()
    const matchSearch = !q || e.texte.toLowerCase().includes(q) || e.dossierId.toLowerCase().includes(q) || e.dossierParties.toLowerCase().includes(q)
    const matchType = !filterType || e.type === filterType
    return matchSearch && matchType
  })

  const typeKeys = [...new Set(allEntries.map(e => e.type))]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Journal d'activité</h2>
          <p className="text-xs text-dark-500 mt-0.5">{allEntries.length} action{allEntries.length !== 1 ? 's' : ''} enregistrée{allEntries.length !== 1 ? 's' : ''}</p>
        </div>
        {allEntries.length > 0 && (
          <button onClick={() => downloadCSV(filtered, mediateur)} className="btn-secondary py-1.5 text-xs">
            <Download size={13} /> Exporter CSV
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-52">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher…" className="w-full input-field pl-9" />
        </div>
        {typeKeys.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setFilterType('')}
              className={`px-2.5 py-1 rounded-full text-xs border transition-all ${!filterType ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'border-dark-700 text-dark-500 hover:text-dark-300 hover:border-dark-600'}`}>
              Tous
            </button>
            {typeKeys.map(k => {
              const cfg = HIST_CFG[k]
              return (
                <button key={k} onClick={() => setFilterType(k === filterType ? '' : k)}
                  className={`px-2.5 py-1 rounded-full text-xs border transition-all ${filterType === k ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'border-dark-700 text-dark-500 hover:text-dark-300 hover:border-dark-600'}`}>
                  {cfg?.label || k}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="card p-0 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-dark-600">
            <ScrollText size={32} />
            <p className="text-sm">{allEntries.length === 0 ? 'Aucune action enregistrée' : 'Aucun résultat'}</p>
          </div>
        ) : (
          <div>
            {filtered.map((entry, i) => {
              const cfg = HIST_CFG[entry.type] ?? HIST_CFG.etape_validee
              const { Icon } = cfg
              return (
                <div key={entry.id}
                  className={`flex items-start gap-4 px-5 py-4 hover:bg-dark-800/40 transition-colors ${i < filtered.length - 1 ? 'border-b border-dark-800' : ''}`}>
                  <div className="w-8 h-8 rounded-full bg-primary-500/20 border border-primary-500/30 flex items-center justify-center shrink-0 text-xs font-semibold text-primary-300 mt-0.5">
                    {getInitials(mediateur)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${cfg.bg}`}>
                        <Icon size={10} className={cfg.color} />
                      </div>
                      <p className="text-sm text-dark-100">{entry.texte}</p>
                    </div>
                    <div className="flex items-center gap-3 ml-7 flex-wrap">
                      <span className="text-xs text-dark-500 font-ref">
                        {new Date(entry.date).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="text-xs text-dark-700">·</span>
                      <span className="text-xs text-dark-500">{mediateur}</span>
                      <span className="text-xs text-dark-700">·</span>
                      <Link to={`/dossiers/${entry.dossierId}`}
                        className="text-xs font-ref text-primary-400 hover:text-primary-300 transition-colors">
                        {entry.dossierId} — {entry.dossierParties}
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
        {filtered.length > 0 && (
          <div className="px-5 py-3 border-t border-dark-800 text-xs text-dark-500 font-ref">
            {filtered.length} entrée{filtered.length !== 1 ? 's' : ''}
          </div>
        )}
      </div>
    </div>
  )
}
