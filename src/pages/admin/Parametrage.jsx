import { useState } from 'react'
import { ListChecks, Calendar, Users, Plus, Pencil, Trash2, Check, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { STATUS_OPTIONS, STATUS_BADGE } from '../../components/EditableBadge'

// ─── Statuts ──────────────────────────────────────────────────────────────────

const BADGE_CLASSES = {
  'badge-blue':   { bg: 'bg-blue-500/15', text: 'text-blue-300', border: 'border-blue-500/25', dot: 'bg-blue-400' },
  'badge-orange': { bg: 'bg-orange-500/15', text: 'text-orange-300', border: 'border-orange-500/25', dot: 'bg-orange-400' },
  'badge-green':  { bg: 'bg-emerald-500/15', text: 'text-emerald-300', border: 'border-emerald-500/25', dot: 'bg-emerald-400' },
  'badge-gray':   { bg: 'bg-dark-700/50', text: 'text-dark-400', border: 'border-dark-600/50', dot: 'bg-dark-500' },
  'badge-red':    { bg: 'bg-red-500/15', text: 'text-red-300', border: 'border-red-500/25', dot: 'bg-red-400' },
}

function StatutsSection() {
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <ListChecks size={15} className="text-primary-400" />
        <h3 className="text-sm font-semibold text-white">Statuts des dossiers</h3>
      </div>
      <div className="space-y-2">
        {STATUS_OPTIONS.map(s => {
          const badgeKey = STATUS_BADGE[s] ?? 'badge-gray'
          const cls = BADGE_CLASSES[badgeKey] ?? BADGE_CLASSES['badge-gray']
          return (
            <div key={s} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border ${cls.bg} ${cls.border}`}>
              <span className={`w-2 h-2 rounded-full shrink-0 ${cls.dot}`} />
              <span className={`text-xs font-medium ${cls.text}`}>{s}</span>
            </div>
          )
        })}
      </div>
      <p className="text-xs text-dark-600 mt-3">Les statuts sont fixes et ne peuvent pas être modifiés.</p>
    </div>
  )
}

// ─── Codes couleur Agenda ─────────────────────────────────────────────────────

function ColorRow({ color, onUpdate, onRemove }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(color.name)
  const [hex, setHex] = useState(color.hex)

  function handleSave() {
    onUpdate({ name, hex })
    setEditing(false)
  }

  function handleCancel() {
    setName(color.name)
    setHex(color.hex)
    setEditing(false)
  }

  if (editing) {
    return (
      <div className="flex items-center gap-2 p-2 rounded-lg bg-dark-800/60 border border-dark-700">
        <input
          type="color"
          value={hex}
          onChange={e => setHex(e.target.value)}
          className="w-8 h-8 rounded cursor-pointer bg-transparent border-0 p-0"
        />
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          className="flex-1 input-field text-xs py-1.5"
          placeholder="Nom de la couleur"
          onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') handleCancel() }}
          autoFocus
        />
        <button onClick={handleSave} className="p-1.5 rounded text-emerald-400 hover:bg-emerald-500/10">
          <Check size={13} />
        </button>
        <button onClick={handleCancel} className="p-1.5 rounded text-dark-500 hover:bg-dark-700">
          <X size={13} />
        </button>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3 p-2.5 rounded-lg bg-dark-800/50 border border-dark-700/50 group hover:border-dark-600 transition-colors">
      <span className="w-5 h-5 rounded-full shrink-0 border border-white/10" style={{ backgroundColor: color.hex }} />
      <span className="flex-1 text-xs text-dark-200">{color.name}</span>
      <span className="text-xs font-ref text-dark-600 uppercase">{color.hex}</span>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => setEditing(true)} className="p-1.5 rounded text-dark-500 hover:text-primary-400 hover:bg-primary-500/10">
          <Pencil size={11} />
        </button>
        <button onClick={onRemove} className="p-1.5 rounded text-dark-500 hover:text-red-400 hover:bg-red-500/10">
          <Trash2 size={11} />
        </button>
      </div>
    </div>
  )
}

function CouleursSection() {
  const { state, dispatch } = useApp()
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [newHex, setNewHex] = useState('#3309ff')

  function handleAdd() {
    if (!newName.trim()) return
    const id = Date.now()
    dispatch({ type: 'ADD_EVENT_COLOR', color: { id, hex: newHex, name: newName.trim() } })
    setNewName('')
    setNewHex('#3309ff')
    setAdding(false)
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar size={15} className="text-primary-400" />
          <h3 className="text-sm font-semibold text-white">Codes couleur Agenda</h3>
        </div>
        {!adding && (
          <button onClick={() => setAdding(true)} className="flex items-center gap-1.5 text-xs text-primary-400 hover:text-primary-300">
            <Plus size={12} /> Ajouter
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        {state.eventColors.map(c => (
          <ColorRow
            key={c.id}
            color={c}
            onUpdate={changes => dispatch({ type: 'UPDATE_EVENT_COLOR', id: c.id, changes })}
            onRemove={() => dispatch({ type: 'REMOVE_EVENT_COLOR', id: c.id })}
          />
        ))}

        {adding && (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-dark-800/60 border border-primary-500/25 mt-2">
            <input
              type="color"
              value={newHex}
              onChange={e => setNewHex(e.target.value)}
              className="w-8 h-8 rounded cursor-pointer bg-transparent border-0 p-0"
            />
            <input
              value={newName}
              onChange={e => setNewName(e.target.value)}
              className="flex-1 input-field text-xs py-1.5"
              placeholder="Nom de la couleur"
              onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') setAdding(false) }}
              autoFocus
            />
            <button onClick={handleAdd} className="p-1.5 rounded text-emerald-400 hover:bg-emerald-500/10">
              <Check size={13} />
            </button>
            <button onClick={() => setAdding(false)} className="p-1.5 rounded text-dark-500 hover:bg-dark-700">
              <X size={13} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Rôles contacts ───────────────────────────────────────────────────────────

function RoleRow({ role, onUpdate, onRemove }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(role)

  function handleSave() {
    if (!value.trim() || value.trim() === role) { setEditing(false); setValue(role); return }
    onUpdate(value.trim())
    setEditing(false)
  }

  function handleCancel() {
    setValue(role)
    setEditing(false)
  }

  if (editing) {
    return (
      <div className="flex items-center gap-2 p-2 rounded-lg bg-dark-800/60 border border-dark-700">
        <input
          value={value}
          onChange={e => setValue(e.target.value)}
          className="flex-1 input-field text-xs py-1.5"
          onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') handleCancel() }}
          autoFocus
        />
        <button onClick={handleSave} className="p-1.5 rounded text-emerald-400 hover:bg-emerald-500/10">
          <Check size={13} />
        </button>
        <button onClick={handleCancel} className="p-1.5 rounded text-dark-500 hover:bg-dark-700">
          <X size={13} />
        </button>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-dark-800/50 border border-dark-700/50 group hover:border-dark-600 transition-colors">
      <span className="flex-1 text-xs text-dark-200">{role}</span>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => setEditing(true)} className="p-1.5 rounded text-dark-500 hover:text-primary-400 hover:bg-primary-500/10">
          <Pencil size={11} />
        </button>
        <button onClick={onRemove} className="p-1.5 rounded text-dark-500 hover:text-red-400 hover:bg-red-500/10">
          <Trash2 size={11} />
        </button>
      </div>
    </div>
  )
}

function RolesSection() {
  const { state, dispatch } = useApp()
  const [adding, setAdding] = useState(false)
  const [newRole, setNewRole] = useState('')

  function handleAdd() {
    if (!newRole.trim()) return
    dispatch({ type: 'ADD_CONTACT_ROLE', role: newRole.trim() })
    setNewRole('')
    setAdding(false)
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Users size={15} className="text-primary-400" />
          <h3 className="text-sm font-semibold text-white">Rôles des contacts</h3>
        </div>
        {!adding && (
          <button onClick={() => setAdding(true)} className="flex items-center gap-1.5 text-xs text-primary-400 hover:text-primary-300">
            <Plus size={12} /> Ajouter
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        {state.contactRoles.map(r => (
          <RoleRow
            key={r}
            role={r}
            onUpdate={next => dispatch({ type: 'UPDATE_CONTACT_ROLE', old: r, new: next })}
            onRemove={() => dispatch({ type: 'REMOVE_CONTACT_ROLE', role: r })}
          />
        ))}

        {adding && (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-dark-800/60 border border-primary-500/25 mt-2">
            <input
              value={newRole}
              onChange={e => setNewRole(e.target.value)}
              className="flex-1 input-field text-xs py-1.5"
              placeholder="Nom du rôle"
              onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') setAdding(false) }}
              autoFocus
            />
            <button onClick={handleAdd} className="p-1.5 rounded text-emerald-400 hover:bg-emerald-500/10">
              <Check size={13} />
            </button>
            <button onClick={() => setAdding(false)} className="p-1.5 rounded text-dark-500 hover:bg-dark-700">
              <X size={13} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Parametrage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-white">Paramétrage</h1>
        <p className="text-xs text-dark-500 mt-0.5">Statuts, couleurs agenda, rôles des contacts</p>
      </div>
      <div className="space-y-4">
        <StatutsSection />
        <CouleursSection />
        <RolesSection />
      </div>
    </div>
  )
}
