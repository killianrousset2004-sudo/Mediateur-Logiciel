import { useState } from 'react'
import { Mail, Trash2, Search, Plus, FolderOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import ConfirmModal from '../components/ConfirmModal'

const STATUT_BADGE = {
  envoyé: 'badge-green',
  brouillon: 'badge-gray',
}

export default function Emails() {
  const { state, dispatch } = useApp()
  const [search, setSearch] = useState('')
  const [filterDossier, setFilterDossier] = useState('Tous')
  const [confirmState, setConfirmState] = useState(null)

  const dossierIds = ['Tous', ...Array.from(new Set(state.emails.map(e => e.dossierId)))]

  const filtered = state.emails.filter(e => {
    const q = search.toLowerCase()
    const matchSearch =
      e.objet.toLowerCase().includes(q) ||
      e.destinataireNom.toLowerCase().includes(q) ||
      e.dossierId.toLowerCase().includes(q)
    const matchDossier = filterDossier === 'Tous' || e.dossierId === filterDossier
    return matchSearch && matchDossier
  })

  function handleDelete(id) {
    setConfirmState({ title: 'Supprimer cet email ?', warning: 'Cette action est irréversible.', confirmLabel: 'Supprimer', onConfirm: () => dispatch({ type: 'DELETE_EMAIL', id }) })
  }

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-52">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher un email…" className="w-full input-field pl-9" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {dossierIds.map(id => (
            <button key={id} onClick={() => setFilterDossier(id)}
              className={`px-2.5 py-1 rounded-full text-xs border transition-all font-ref ${filterDossier === id ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'border-dark-700 text-dark-500 hover:text-dark-300 hover:border-dark-600'}`}>
              {id}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="card p-0 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-dark-500">
            <FolderOpen size={32} />
            <p className="text-sm">Aucun email trouvé</p>
            <p className="text-xs text-dark-600 text-center max-w-xs">
              Envoyez des emails depuis les fiches dossier (onglet Emails).
            </p>
          </div>
        ) : (
          <div>
            {filtered.map((email, i) => (
              <div key={email.id}
                className={`flex items-start gap-4 px-5 py-4 group hover:bg-dark-800/50 transition-colors ${i < filtered.length - 1 ? 'border-b border-dark-800' : ''}`}>
                <div className="w-9 h-9 rounded-full bg-primary-500/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Mail size={15} className="text-primary-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3 mb-1">
                    <p className="text-sm font-medium text-dark-100 truncate">{email.objet}</p>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={STATUT_BADGE[email.statut] ?? 'badge-gray'}>{email.statut}</span>
                      <span className="text-xs font-ref text-dark-600">
                        {new Date(email.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-xs text-dark-400">À : {email.destinataireNom}</span>
                    <span className="text-xs text-dark-600">·</span>
                    <Link to={`/dossiers/${email.dossierId}`}
                      className="text-xs font-ref text-primary-400 hover:text-primary-300 transition-colors">
                      {email.dossierId}
                    </Link>
                    <span className="text-xs text-dark-600">{email.dossierParties}</span>
                  </div>
                  {email.corps && (
                    <p className="text-xs text-dark-600 mt-1 truncate">{email.corps.split('\n')[0]}</p>
                  )}
                </div>
                <button onClick={() => handleDelete(email.id)}
                  className="text-dark-700 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 shrink-0 mt-1">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="px-5 py-3 border-t border-dark-800 text-xs text-dark-500 font-ref">
          {filtered.length} email{filtered.length > 1 ? 's' : ''}
        </div>
      </div>
      {confirmState && <ConfirmModal {...confirmState} onClose={() => setConfirmState(null)} />}
    </div>
  )
}
