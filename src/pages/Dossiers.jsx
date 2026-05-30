import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Plus, Filter, FolderOpen, Trash2, Archive, ArchiveRestore, RotateCcw, AlertTriangle } from 'lucide-react'
import { useApp } from '../context/AppContext'
import EditableBadge, { STATUS_OPTIONS, STATUS_BADGE } from '../components/EditableBadge'
import { useTypeConfig } from '../context/AppContext'
import NewDossierModal from '../components/NewDossierModal'
import ConfirmModal from '../components/ConfirmModal'

const TRASH_DAYS = 45

function daysLeft(deletedAt) {
  if (!deletedAt) return TRASH_DAYS
  const elapsed = Math.floor((Date.now() - new Date(deletedAt).getTime()) / 86400000)
  return Math.max(0, TRASH_DAYS - elapsed)
}

export default function Dossiers() {
  const { state, dispatch } = useApp()
  const { typeOptions, typeBadge } = useTypeConfig()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [showFilterPanel, setShowFilterPanel] = useState(false)
  const [filterTypes, setFilterTypes] = useState(new Set())
  const [filterStatuts, setFilterStatuts] = useState(new Set())
  const [filterMediateur, setFilterMediateur] = useState('')
  const [view, setView] = useState('actifs') // 'actifs' | 'archives' | 'corbeille'
  const [showNewModal, setShowNewModal] = useState(false)
  const [confirmState, setConfirmState] = useState(null)
  const filterRef = useRef(null)

  useEffect(() => {
    if (!showFilterPanel) return
    function onDown(e) { if (!filterRef.current?.contains(e.target)) setShowFilterPanel(false) }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [showFilterPanel])

  const mediateurs = [...new Set(state.dossiers.map(d => d.mediateur).filter(Boolean))]
  const activeFilterCount = filterTypes.size + filterStatuts.size + (filterMediateur ? 1 : 0)

  const filtered = state.dossiers.filter(d => {
    if (d.inTrash) return view === 'corbeille'
    if (view === 'corbeille') return false
    if (view === 'archives') return !!d.archived
    if (view === 'actifs') {
      if (d.archived) return false
      const matchSearch = d.parties.toLowerCase().includes(search.toLowerCase()) || d.id.toLowerCase().includes(search.toLowerCase())
      const matchType = filterTypes.size === 0 || filterTypes.has(d.type)
      const matchStatut = filterStatuts.size === 0 || filterStatuts.has(d.statut)
      const matchMediateur = !filterMediateur || d.mediateur === filterMediateur
      return matchSearch && matchType && matchStatut && matchMediateur
    }
    return false
  })

  const archivedCount = state.dossiers.filter(d => d.archived && !d.inTrash).length
  const trashCount = state.dossiers.filter(d => d.inTrash).length

  function formatDate(iso) {
    if (!iso) return '—'
    const d = new Date(iso)
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  return (
    <div className="space-y-5 max-w-7xl">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-52">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher un dossier…" className="w-full input-field pl-9" />
        </div>

        {/* Archive + Trash icons */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setView(v => v === 'archives' ? 'actifs' : 'archives')}
            title="Dossiers archivés"
            className={`relative flex items-center justify-center w-9 h-9 rounded-lg border transition-colors ${view === 'archives' ? 'border-amber-500/50 bg-amber-500/10 text-amber-300' : 'border-dark-700 bg-dark-800 text-dark-400 hover:text-amber-400 hover:border-dark-600'}`}
          >
            <Archive size={15} />
            {archivedCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-ref leading-none">{archivedCount}</span>
            )}
          </button>
          <button
            onClick={() => setView(v => v === 'corbeille' ? 'actifs' : 'corbeille')}
            title="Corbeille"
            className={`relative flex items-center justify-center w-9 h-9 rounded-lg border transition-colors ${view === 'corbeille' ? 'border-red-500/50 bg-red-500/10 text-red-300' : 'border-dark-700 bg-dark-800 text-dark-400 hover:text-red-400 hover:border-dark-600'}`}
          >
            <Trash2 size={15} />
            {trashCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-ref leading-none">{trashCount}</span>
            )}
          </button>
        </div>

        {/* Filter panel */}
        {view === 'actifs' && (
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => setShowFilterPanel(o => !o)}
              className={`flex items-center gap-2 input-field py-2 transition-colors ${activeFilterCount > 0 ? 'border-primary-500/50 text-primary-300' : ''}`}
            >
              <Filter size={14} className={activeFilterCount > 0 ? 'text-primary-400' : 'text-dark-500'} />
              Filtres
              {activeFilterCount > 0 && (
                <span className="bg-primary-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-ref">
                  {activeFilterCount}
                </span>
              )}
            </button>
            {showFilterPanel && (
              <div className="absolute top-11 left-0 z-30 bg-dark-800 border border-dark-700 rounded-xl shadow-2xl p-4 w-64 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-dark-400 mb-2 uppercase tracking-wide">Type</p>
                  <div className="flex flex-wrap gap-1.5">
                    {typeOptions.map(t => (
                      <button key={t} onClick={() => setFilterTypes(s => { const ns = new Set(s); ns.has(t) ? ns.delete(t) : ns.add(t); return ns })}
                        className={`px-2.5 py-1 rounded-full text-xs border transition-all ${filterTypes.has(t) ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'border-dark-700 text-dark-500 hover:text-dark-300 hover:border-dark-600'}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-dark-400 mb-2 uppercase tracking-wide">Statut</p>
                  <div className="flex flex-wrap gap-1.5">
                    {STATUS_OPTIONS.map(s => (
                      <button key={s} onClick={() => setFilterStatuts(ss => { const ns = new Set(ss); ns.has(s) ? ns.delete(s) : ns.add(s); return ns })}
                        className={`px-2.5 py-1 rounded-full text-xs border transition-all ${filterStatuts.has(s) ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'border-dark-700 text-dark-500 hover:text-dark-300 hover:border-dark-600'}`}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                {mediateurs.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-dark-400 mb-2 uppercase tracking-wide">Médiateur</p>
                    <select value={filterMediateur} onChange={e => setFilterMediateur(e.target.value)} className="w-full input-field py-1.5 text-xs">
                      <option value="">Tous</option>
                      {mediateurs.map(m => <option key={m}>{m}</option>)}
                    </select>
                  </div>
                )}
                {activeFilterCount > 0 && (
                  <button onClick={() => { setFilterTypes(new Set()); setFilterStatuts(new Set()); setFilterMediateur('') }}
                    className="w-full py-1.5 text-xs text-dark-500 hover:text-red-400 transition-colors border border-dark-700 rounded-lg">
                    Réinitialiser
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {view === 'actifs' && (
          <button onClick={() => setShowNewModal(true)} className="btn-primary ml-auto">
            <Plus size={16} /> Nouveau dossier
          </button>
        )}
      </div>

      {/* Table — only show for actifs and archives views */}
      {view !== 'corbeille' && <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-dark-800 bg-dark-950/50">
              <tr>
                <th className="table-header text-left py-3 px-4">Référence</th>
                <th className="table-header text-left py-3 px-4">Parties</th>
                <th className="table-header text-left py-3 px-4">Type</th>
                <th className="table-header text-left py-3 px-4">Sous-type</th>
                <th className="table-header text-left py-3 px-4">Médiateur</th>
                <th className="table-header text-left py-3 px-4">Statut</th>
                <th className="table-header text-left py-3 px-4">Ouverture</th>
                <th className="table-header py-3 px-4" />
              </tr>
            </thead>
            <tbody>
              {filtered.map(d => (
                <tr key={d.id} className="table-row cursor-pointer group" onClick={() => navigate(`/dossiers/${d.id}`)}>
                  <td className="table-cell font-ref text-primary-400">{d.id}</td>
                  <td className="table-cell font-medium text-dark-100">
                    <span>{d.parties}</span>
                    {d.archived && <span className="ml-2 text-xs font-ref text-amber-600 bg-amber-500/10 px-1.5 py-0.5 rounded">archivé</span>}
                  </td>
                  <td className="table-cell" onClick={e => e.stopPropagation()}>
                    {d.archived ? (
                      <span className="text-xs text-dark-500 font-ref">{d.type}</span>
                    ) : (
                      <EditableBadge value={d.type} options={typeOptions} colorMap={typeBadge}
                        onChange={v => dispatch({ type: 'UPDATE_DOSSIER', id: d.id, changes: { type: v } })} />
                    )}
                  </td>
                  <td className="table-cell text-dark-500 text-xs font-ref">{d.sousType || '—'}</td>
                  <td className="table-cell text-dark-400 font-ref">{d.mediateur}</td>
                  <td className="table-cell" onClick={e => e.stopPropagation()}>
                    {d.archived ? (
                      <span className="text-xs text-dark-500 font-ref">{d.statut}</span>
                    ) : (
                      <EditableBadge value={d.statut} options={STATUS_OPTIONS} colorMap={STATUS_BADGE}
                        onChange={v => dispatch({ type: 'UPDATE_DOSSIER', id: d.id, changes: { statut: v } })} />
                    )}
                  </td>
                  <td className="table-cell text-dark-400 font-ref">{formatDate(d.ouverture)}</td>
                  <td className="table-cell text-center" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center justify-center gap-1">
                      {/* Archive / Unarchive */}
                      {d.archived ? (
                        <button
                          onClick={() => dispatch({ type: 'UPDATE_DOSSIER', id: d.id, changes: { archived: false } })}
                          title="Désarchiver"
                          className="text-amber-600 hover:text-amber-300 transition-colors opacity-0 group-hover:opacity-100 p-0.5"
                        >
                          <ArchiveRestore size={13} />
                        </button>
                      ) : (
                        <button
                          onClick={() => dispatch({ type: 'UPDATE_DOSSIER', id: d.id, changes: { archived: true } })}
                          title="Archiver"
                          className="text-dark-600 hover:text-amber-400 transition-colors opacity-0 group-hover:opacity-100 p-0.5"
                        >
                          <Archive size={13} />
                        </button>
                      )}
                      {/* Delete → corbeille (with confirmation) */}
                      <button
                        onClick={() => setConfirmState({
                          title: 'Supprimer ce dossier ?',
                          warning: `Le dossier "${d.parties}" sera conservé 45 jours dans la corbeille avant suppression définitive.`,
                          confirmLabel: 'Supprimer',
                          onConfirm: () => dispatch({ type: 'TRASH_DOSSIER', id: d.id }),
                        })}
                        title="Mettre à la corbeille"
                        className="text-dark-700 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 p-0.5"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-16 text-dark-500">
              <FolderOpen size={32} />
              <p className="text-sm">
                {view === 'archives' ? 'Aucun dossier archivé' : view === 'corbeille' ? 'La corbeille est vide' : 'Aucun dossier trouvé'}
              </p>
            </div>
          )}
        </div>
        <div className="px-4 py-3 border-t border-dark-800 text-xs text-dark-500 font-ref">
          {filtered.length} dossier{filtered.length > 1 ? 's' : ''}
          {view === 'archives' && ' archivé' + (filtered.length > 1 ? 's' : '')}
        </div>
      </div>}

      {/* Corbeille info banner */}
      {view === 'corbeille' && filtered.length > 0 && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-300">
          <AlertTriangle size={13} className="shrink-0" />
          Les dossiers en corbeille sont supprimés définitivement après {TRASH_DAYS} jours.
        </div>
      )}

      {/* Corbeille — restore/purge actions */}
      {view === 'corbeille' && filtered.length > 0 && (
        <div className="card p-0 overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-dark-800 bg-dark-950/50">
              <tr>
                <th className="table-header text-left py-3 px-4">Dossier</th>
                <th className="table-header text-left py-3 px-4">Type</th>
                <th className="table-header text-left py-3 px-4">Supprimé le</th>
                <th className="table-header text-left py-3 px-4">Suppression définitive</th>
                <th className="table-header py-3 px-4" />
              </tr>
            </thead>
            <tbody>
              {filtered.map(d => {
                const remaining = daysLeft(d.deletedAt)
                return (
                  <tr key={d.id} className="table-row group">
                    <td className="table-cell">
                      <div>
                        <span className="font-ref text-dark-400 text-xs">{d.id}</span>
                        <p className="font-medium text-dark-100">{d.parties}</p>
                      </div>
                    </td>
                    <td className="table-cell text-dark-500 text-xs font-ref">{d.type}</td>
                    <td className="table-cell text-dark-500 text-xs font-ref">
                      {d.deletedAt ? formatDate(d.deletedAt) : '—'}
                    </td>
                    <td className="table-cell">
                      <span className={`text-xs font-ref font-medium ${remaining <= 7 ? 'text-red-400' : remaining <= 15 ? 'text-orange-400' : 'text-dark-400'}`}>
                        {remaining === 0 ? 'Aujourd\'hui' : `Dans ${remaining} jour${remaining > 1 ? 's' : ''}`}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => dispatch({ type: 'RESTORE_DOSSIER', id: d.id })}
                          title="Restaurer"
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary-500/10 border border-primary-500/20 text-primary-300 text-xs hover:bg-primary-500/20 transition-colors"
                        >
                          <RotateCcw size={11} /> Restaurer
                        </button>
                        <button
                          onClick={() => setConfirmState({
                            title: 'Suppression définitive',
                            warning: 'Cette action est irréversible. Toutes les données de ce dossier seront perdues.',
                            items: ['Notes et annotations', 'Étapes de la procédure', 'Parties prenantes', 'Factures', 'Documents liés'],
                            confirmLabel: 'Supprimer définitivement',
                            onConfirm: () => dispatch({ type: 'REMOVE_DOSSIER', id: d.id }),
                          })}
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 text-xs hover:bg-red-500/20 transition-colors"
                        >
                          <Trash2 size={11} /> Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showNewModal && <NewDossierModal onClose={() => setShowNewModal(false)} />}
      {confirmState && <ConfirmModal {...confirmState} onClose={() => setConfirmState(null)} />}
    </div>
  )
}
