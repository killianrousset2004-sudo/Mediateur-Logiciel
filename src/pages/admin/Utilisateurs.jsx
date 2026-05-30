import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Pencil, Trash2, X, Check, UserCheck, UserX } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import ConfirmModal from '../../components/ConfirmModal'

const ROLES = [
  { id: 'admin',      label: 'Administrateur', color: 'text-primary-400', bg: 'bg-primary-500/15 border-primary-500/25' },
  { id: 'mediateur',  label: 'Médiateur',      color: 'text-emerald-400', bg: 'bg-emerald-500/15 border-emerald-500/25' },
  { id: 'assistant',  label: 'Assistant',      color: 'text-amber-400',   bg: 'bg-amber-500/15 border-amber-500/25' },
]

function roleBadge(roleId) {
  const r = ROLES.find(r => r.id === roleId)
  return r ? { label: r.label, color: r.color, bg: r.bg } : { label: roleId, color: 'text-dark-400', bg: 'bg-dark-700' }
}

function UserModal({ user, onClose, onSave }) {
  const [form, setForm] = useState(user
    ? { prenom: user.prenom, nom: user.nom, email: user.email, role: user.role }
    : { prenom: '', nom: '', email: '', role: 'mediateur' }
  )
  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function handleSubmit(e) {
    e.preventDefault()
    const initiales = (form.prenom[0] || '') + (form.nom[0] || '')
    onSave({ ...form, initiales: initiales.toUpperCase() })
    onClose()
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800">
          <h2 className="text-sm font-semibold text-white">{user ? 'Modifier l\'utilisateur' : 'Nouvel utilisateur'}</h2>
          <button onClick={onClose} className="text-dark-500 hover:text-dark-200"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-dark-400 mb-1">Prénom</label>
              <input value={form.prenom} onChange={e => setF('prenom', e.target.value)} className="w-full input-field" autoFocus />
            </div>
            <div>
              <label className="block text-xs text-dark-400 mb-1">Nom</label>
              <input value={form.nom} onChange={e => setF('nom', e.target.value)} className="w-full input-field" required />
            </div>
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Email</label>
            <input type="email" value={form.email} onChange={e => setF('email', e.target.value)} className="w-full input-field" required />
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-2">Rôle</label>
            <div className="flex gap-2">
              {ROLES.map(r => (
                <button key={r.id} type="button" onClick={() => setF('role', r.id)}
                  className={`flex-1 py-2 rounded-lg border text-xs font-medium transition-all ${form.role === r.id ? `${r.bg} ${r.color}` : 'border-dark-700 text-dark-500 hover:border-dark-600 hover:text-dark-300'}`}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
            <button type="submit" className="btn-primary"><Check size={15} /> {user ? 'Enregistrer' : 'Créer'}</button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}

export default function Utilisateurs() {
  const { state, dispatch } = useApp()
  const [showNew, setShowNew] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [confirmState, setConfirmState] = useState(null)

  const users = state.users ?? []

  function handleSaveNew(form) {
    dispatch({
      type: 'ADD_USER',
      user: { id: `u-${Date.now()}`, statut: 'actif', color: '#3309ff', ...form },
    })
  }

  function handleSaveEdit(form) {
    dispatch({ type: 'UPDATE_USER', id: editUser.id, changes: form })
    setEditUser(null)
  }

  function toggleStatut(user) {
    dispatch({ type: 'UPDATE_USER', id: user.id, changes: { statut: user.statut === 'actif' ? 'inactif' : 'actif' } })
  }

  function handleDelete(user) {
    setConfirmState({
      title: 'Supprimer cet utilisateur ?',
      warning: 'Cette action est irréversible.',
      confirmLabel: 'Supprimer',
      onConfirm: () => dispatch({ type: 'REMOVE_USER', id: user.id }),
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Utilisateurs & Rôles</h2>
          <p className="text-xs text-dark-500 mt-0.5">Gérez les comptes et les permissions d'accès.</p>
        </div>
        <button onClick={() => setShowNew(true)} className="btn-primary">
          <Plus size={16} /> Nouvel utilisateur
        </button>
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full">
          <thead className="border-b border-dark-800 bg-dark-950/50">
            <tr>
              <th className="table-header text-left py-3 px-5">Utilisateur</th>
              <th className="table-header text-left py-3 px-5">Email</th>
              <th className="table-header text-left py-3 px-5">Rôle</th>
              <th className="table-header text-left py-3 px-5">Statut</th>
              <th className="table-header py-3 px-5" />
            </tr>
          </thead>
          <tbody>
            {users.map(user => {
              const badge = roleBadge(user.role)
              return (
                <tr key={user.id} className="table-row group">
                  <td className="table-cell">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold text-white"
                        style={{ backgroundColor: user.color + '33', border: `1px solid ${user.color}55` }}>
                        <span style={{ color: user.color }}>{user.initiales}</span>
                      </div>
                      <span className="text-sm font-medium text-dark-100">{user.prenom} {user.nom}</span>
                    </div>
                  </td>
                  <td className="table-cell text-dark-400 font-ref text-xs">{user.email}</td>
                  <td className="table-cell">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${badge.bg} ${badge.color}`}>
                      {badge.label}
                    </span>
                  </td>
                  <td className="table-cell">
                    <button onClick={() => toggleStatut(user)}
                      className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${user.statut === 'actif' ? 'text-emerald-400 hover:text-emerald-300' : 'text-dark-500 hover:text-dark-300'}`}>
                      {user.statut === 'actif' ? <UserCheck size={13} /> : <UserX size={13} />}
                      {user.statut === 'actif' ? 'Actif' : 'Inactif'}
                    </button>
                  </td>
                  <td className="table-cell">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setEditUser(user)}
                        className="text-dark-600 hover:text-primary-400 transition-colors p-1">
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => handleDelete(user)}
                        className="text-dark-700 hover:text-red-400 transition-colors p-1">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {users.length === 0 && (
          <div className="text-center py-12 text-dark-600">
            <p className="text-sm">Aucun utilisateur</p>
          </div>
        )}
        <div className="px-5 py-3 border-t border-dark-800 text-xs text-dark-500 font-ref">
          {users.length} utilisateur{users.length !== 1 ? 's' : ''}
        </div>
      </div>

      <div className="card">
        <h3 className="text-sm font-semibold text-white mb-3">Permissions par rôle</h3>
        <div className="space-y-2">
          {[
            { role: 'Administrateur', perms: ['Accès complet', 'Gestion des utilisateurs', 'Configuration système', 'Export de données'] },
            { role: 'Médiateur', perms: ['Gestion des dossiers', 'Agenda & événements', 'Emails & documents', 'Facturation'] },
            { role: 'Assistant', perms: ['Consultation des dossiers', 'Agenda & événements', 'Gestion des contacts'] },
          ].map(({ role, perms }) => {
            const r = ROLES.find(r => r.label === role)
            return (
              <div key={role} className="flex items-start gap-3 p-3 bg-dark-800 rounded-lg border border-dark-700">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full border shrink-0 ${r?.bg} ${r?.color}`}>{role}</span>
                <div className="flex flex-wrap gap-1.5">
                  {perms.map(p => (
                    <span key={p} className="text-xs text-dark-400 bg-dark-700 px-2 py-0.5 rounded">{p}</span>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {showNew && <UserModal onClose={() => setShowNew(false)} onSave={handleSaveNew} />}
      {editUser && <UserModal user={editUser} onClose={() => setEditUser(null)} onSave={handleSaveEdit} />}
      {confirmState && <ConfirmModal {...confirmState} onClose={() => setConfirmState(null)} />}
    </div>
  )
}
