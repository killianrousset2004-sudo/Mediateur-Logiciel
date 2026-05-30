import { useState } from 'react'
import { createPortal } from 'react-dom'
import { FileText, Plus, Download, Search, FolderOpen, X, ChevronRight, FileCheck, FilePen, File, Bell, Trash2, LayoutGrid, List } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import DocumentModal from '../components/DocumentModal'
import ConfirmModal from '../components/ConfirmModal'

const TEMPLATE_META = {
  convocation: { label: 'Convocation', icon: FilePen, color: 'text-primary-400', cat: 'Convocations' },
  accord: { label: 'Accord', icon: FileCheck, color: 'text-emerald-400', cat: 'Accords' },
  tribunal: { label: 'Notification tribunal', icon: Bell, color: 'text-purple-400', cat: 'Notifications' },
  irrecevabilite: { label: 'Irrecevabilité', icon: FileText, color: 'text-red-400', cat: 'Notifications' },
  proposition: { label: 'Proposition', icon: File, color: 'text-amber-400', cat: 'Propositions' },
}

const CATEGORIES = ['Tous', 'Convocations', 'Accords', 'Notifications', 'Propositions']

function DossierPickerModal({ dossiers, onSelect, onClose }) {
  const [search, setSearch] = useState('')
  const filtered = dossiers.filter(d =>
    d.parties.toLowerCase().includes(search.toLowerCase()) ||
    d.id.toLowerCase().includes(search.toLowerCase())
  )

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800">
          <h2 className="text-sm font-semibold text-white">Sélectionner un dossier</h2>
          <button onClick={onClose} className="text-dark-500 hover:text-dark-200 transition-colors"><X size={18} /></button>
        </div>
        <div className="p-4">
          <div className="relative mb-3">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un dossier…"
              className="w-full input-field pl-9" autoFocus />
          </div>
          <div className="space-y-1 max-h-72 overflow-y-auto">
            {filtered.map(d => (
              <button key={d.id} onClick={() => onSelect(d)}
                className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-dark-800 transition-colors text-left">
                <div>
                  <p className="text-sm font-medium text-dark-100">{d.parties}</p>
                  <p className="text-xs font-ref text-dark-500">{d.id} · {d.type}</p>
                </div>
                <ChevronRight size={14} className="text-dark-600" />
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="text-center py-4 text-xs text-dark-600">Aucun dossier trouvé</p>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

export default function Documents() {
  const { state, dispatch } = useApp()
  const [cat, setCat] = useState('Tous')
  const [filterDossier, setFilterDossier] = useState('Tous')
  const [search, setSearch] = useState('')
  const [view, setView] = useState('table')
  const [showPicker, setShowPicker] = useState(false)
  const [selectedDossier, setSelectedDossier] = useState(null)
  const [confirmState, setConfirmState] = useState(null)

  const dossierIds = ['Tous', ...Array.from(new Set(state.documents.map(d => d.dossierId))).sort()]

  const filtered = state.documents.filter(doc => {
    const meta = TEMPLATE_META[doc.templateId]
    const matchCat = cat === 'Tous' || meta?.cat === cat
    const matchDossier = filterDossier === 'Tous' || doc.dossierId === filterDossier
    const matchSearch =
      doc.templateLabel.toLowerCase().includes(search.toLowerCase()) ||
      doc.dossierParties.toLowerCase().includes(search.toLowerCase()) ||
      doc.dossierId.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchDossier && matchSearch
  }).sort((a, b) => b.date.localeCompare(a.date))

  function handleSelectDossier(dossier) {
    setShowPicker(false)
    setSelectedDossier(dossier)
  }

  function handleDelete(id) {
    setConfirmState({ title: 'Supprimer ce document ?', warning: 'Cette action est irréversible.', confirmLabel: 'Supprimer', onConfirm: () => dispatch({ type: 'DELETE_DOCUMENT', id }) })
  }

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-52">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher un document…" className="w-full input-field pl-9" />
        </div>
        <select value={filterDossier} onChange={e => setFilterDossier(e.target.value)} className="input-field py-2 text-sm">
          {dossierIds.map(id => <option key={id}>{id}</option>)}
        </select>
        <div className="flex gap-1 p-1 bg-dark-800 border border-dark-700 rounded-lg">
          <button onClick={() => setView('table')}
            className={`p-1.5 rounded transition-colors ${view === 'table' ? 'bg-dark-700 text-white' : 'text-dark-500 hover:text-dark-300'}`}>
            <List size={15} />
          </button>
          <button onClick={() => setView('grid')}
            className={`p-1.5 rounded transition-colors ${view === 'grid' ? 'bg-dark-700 text-white' : 'text-dark-500 hover:text-dark-300'}`}>
            <LayoutGrid size={15} />
          </button>
        </div>
        <button onClick={() => setShowPicker(true)} className="btn-primary ml-auto">
          <Plus size={16} /> Nouveau document
        </button>
      </div>

      {/* Catégories */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map(c => (
          <button key={c} onClick={() => setCat(c)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
              cat === c
                ? 'bg-primary-500/20 text-primary-300 border-primary-500/30'
                : 'bg-dark-800 text-dark-400 border-dark-700 hover:text-dark-200'
            }`}>
            {c}
          </button>
        ))}
      </div>

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-16 text-dark-600">
          <FolderOpen size={32} />
          <p className="text-sm">Aucun document</p>
          <p className="text-xs text-center max-w-xs">
            Générez des documents depuis une fiche dossier ou avec le bouton "Nouveau document".
          </p>
        </div>
      ) : view === 'table' ? (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-dark-800 bg-dark-950/50">
                <tr>
                  <th className="table-header text-left py-3 px-4">Type</th>
                  <th className="table-header text-left py-3 px-4">Dossier</th>
                  <th className="table-header text-left py-3 px-4">Parties</th>
                  <th className="table-header text-left py-3 px-4">Date</th>
                  <th className="table-header py-3 px-4" />
                </tr>
              </thead>
              <tbody>
                {filtered.map(doc => {
                  const meta = TEMPLATE_META[doc.templateId] ?? { icon: FileText, color: 'text-dark-400', label: doc.templateLabel }
                  const dossier = state.dossiers.find(d => d.id === doc.dossierId)
                  return (
                    <tr key={doc.id} className="table-row group">
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <meta.icon size={14} className={meta.color} />
                          <span className="text-sm text-dark-100">{doc.templateLabel}</span>
                        </div>
                      </td>
                      <td className="table-cell font-ref">
                        <Link to={`/dossiers/${doc.dossierId}`}
                          className="text-primary-400 hover:text-primary-300 transition-colors text-xs">
                          {doc.dossierId}
                        </Link>
                      </td>
                      <td className="table-cell text-dark-400 text-xs">{doc.dossierParties}</td>
                      <td className="table-cell text-dark-400 font-ref text-xs">
                        {new Date(doc.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="table-cell text-center">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {dossier && (
                            <button onClick={() => setSelectedDossier(dossier)} title="Regénérer"
                              className="text-dark-600 hover:text-primary-400 transition-colors p-1">
                              <Download size={13} />
                            </button>
                          )}
                          <button onClick={() => handleDelete(doc.id)}
                            className="text-dark-700 hover:text-red-400 transition-colors p-1">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-dark-800 text-xs text-dark-500 font-ref">
            {filtered.length} document{filtered.length > 1 ? 's' : ''}
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filtered.map(doc => {
              const meta = TEMPLATE_META[doc.templateId] ?? { icon: FileText, color: 'text-dark-400' }
              const dossier = state.dossiers.find(d => d.id === doc.dossierId)
              return (
                <div key={doc.id} className="card flex items-start gap-4 hover:border-dark-600 transition-colors group">
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-dark-800 shrink-0">
                    <meta.icon size={18} className={meta.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-dark-100 group-hover:text-white transition-colors">{doc.templateLabel}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Link to={`/dossiers/${doc.dossierId}`} onClick={e => e.stopPropagation()}
                        className="text-xs font-ref text-primary-400 hover:text-primary-300 transition-colors">
                        {doc.dossierId}
                      </Link>
                      <span className="text-xs text-dark-600">·</span>
                      <span className="text-xs text-dark-500 truncate">{doc.dossierParties}</span>
                      <span className="text-xs text-dark-600">·</span>
                      <span className="text-xs text-dark-600 font-ref">
                        {new Date(doc.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    {dossier && (
                      <button onClick={() => setSelectedDossier(dossier)} title="Regénérer"
                        className="text-dark-600 hover:text-primary-400 transition-colors">
                        <Download size={15} />
                      </button>
                    )}
                    <button onClick={() => handleDelete(doc.id)}
                      className="text-dark-700 hover:text-red-400 transition-colors">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
          <p className="text-xs text-dark-600">{filtered.length} document{filtered.length > 1 ? 's' : ''}</p>
        </>
      )}

      {showPicker && (
        <DossierPickerModal
          dossiers={state.dossiers}
          onSelect={handleSelectDossier}
          onClose={() => setShowPicker(false)}
        />
      )}

      {selectedDossier && (
        <DocumentModal dossier={selectedDossier} onClose={() => setSelectedDossier(null)} />
      )}
      {confirmState && <ConfirmModal {...confirmState} onClose={() => setConfirmState(null)} />}
    </div>
  )
}
