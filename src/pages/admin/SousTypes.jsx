import { useState } from 'react'
import { Plus, Pencil, Trash2, Check, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'

export default function SousTypes() {
  const { state, dispatch } = useApp()
  const [selectedType, setSelectedType] = useState(state.mediationTypes[0]?.name ?? '')
  const [adding, setAdding] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [editingIdx, setEditingIdx] = useState(null)
  const [editLabel, setEditLabel] = useState('')

  const list = state.sousTypes?.[selectedType] ?? []

  function handleAdd() {
    if (!newLabel.trim()) return
    const updated = [...list, newLabel.trim()]
    dispatch({ type: 'UPDATE_SOUS_TYPES', changes: { [selectedType]: updated } })
    setNewLabel('')
    setAdding(false)
  }

  function handleDelete(idx) {
    const updated = list.filter((_, i) => i !== idx)
    dispatch({ type: 'UPDATE_SOUS_TYPES', changes: { [selectedType]: updated } })
  }

  function handleEdit(idx) {
    setEditingIdx(idx)
    setEditLabel(list[idx])
  }

  function handleSaveEdit(idx) {
    if (!editLabel.trim()) return
    const updated = list.map((v, i) => i === idx ? editLabel.trim() : v)
    dispatch({ type: 'UPDATE_SOUS_TYPES', changes: { [selectedType]: updated } })
    setEditingIdx(null)
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-white">Sous-types de dossier</h2>
        <p className="text-xs text-dark-500 mt-0.5">Catégories additionnelles par type de médiation. Apparaissent dans la fiche dossier et la liste.</p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {state.mediationTypes.map(t => (
          <button key={t.id} onClick={() => { setSelectedType(t.name); setAdding(false); setEditingIdx(null) }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all border ${selectedType === t.name ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'bg-dark-800 text-dark-400 border-dark-700 hover:text-dark-200'}`}>
            {t.name}
            <span className="ml-2 text-xs font-ref text-dark-600">{(state.sousTypes?.[t.name] ?? []).length}</span>
          </button>
        ))}
      </div>

      {selectedType && (
        <div className="card space-y-2">
          {list.length === 0 && !adding && (
            <p className="text-sm text-dark-600 text-center py-4">Aucun sous-type défini pour ce type.</p>
          )}

          {list.map((label, idx) => (
            editingIdx === idx ? (
              <div key={idx} className="flex items-center gap-2 p-2.5 bg-dark-800 rounded-lg border border-primary-500/30">
                <input
                  value={editLabel}
                  onChange={e => setEditLabel(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleSaveEdit(idx); if (e.key === 'Escape') setEditingIdx(null) }}
                  className="flex-1 input-field py-1 text-sm"
                  autoFocus
                />
                <button onClick={() => handleSaveEdit(idx)} className="text-emerald-400 hover:text-emerald-300 p-1"><Check size={15} /></button>
                <button onClick={() => setEditingIdx(null)} className="text-dark-500 hover:text-dark-300 p-1"><X size={15} /></button>
              </div>
            ) : (
              <div key={idx} className="flex items-center gap-3 p-2.5 rounded-lg border border-dark-700 bg-dark-800 group hover:border-dark-600 transition-colors">
                <div className="w-1.5 h-1.5 rounded-full bg-primary-500/60 shrink-0" />
                <span className="flex-1 text-sm text-dark-200">{label}</span>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleEdit(idx)} className="p-1 text-dark-500 hover:text-primary-400 transition-colors"><Pencil size={13} /></button>
                  <button onClick={() => handleDelete(idx)} className="p-1 text-dark-600 hover:text-red-400 transition-colors"><Trash2 size={13} /></button>
                </div>
              </div>
            )
          ))}

          {adding ? (
            <div className="flex items-center gap-2 p-2.5 bg-dark-800 rounded-lg border border-primary-500/30">
              <input
                value={newLabel}
                onChange={e => setNewLabel(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') setAdding(false) }}
                placeholder="Nom du sous-type…"
                className="flex-1 input-field py-1 text-sm"
                autoFocus
              />
              <button onClick={handleAdd} className="text-emerald-400 hover:text-emerald-300 p-1"><Check size={15} /></button>
              <button onClick={() => setAdding(false)} className="text-dark-500 hover:text-dark-300 p-1"><X size={15} /></button>
            </div>
          ) : (
            <button
              onClick={() => setAdding(true)}
              className="w-full flex items-center justify-center gap-2 p-2.5 rounded-lg border border-dashed border-dark-600 text-dark-500 hover:border-primary-500/40 hover:text-primary-400 transition-all text-sm">
              <Plus size={14} /> Ajouter un sous-type
            </button>
          )}
        </div>
      )}
    </div>
  )
}
