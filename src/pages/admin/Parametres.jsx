import { useState } from 'react'
import { createPortal } from 'react-dom'
import { SlidersHorizontal, Users, Shield, Plus, Pencil, Trash2, X, Check, UserCheck, UserX } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import ConfirmModal from '../../components/ConfirmModal'

const SUB_TABS = [
  { id: 'general', icon: SlidersHorizontal, label: 'Général' },
  { id: 'utilisateurs', icon: Users, label: 'Utilisateurs & Rôles' },
]

// ─── Général ──────────────────────────────────────────────────────────────────

function GeneralSection() {
  const { state, dispatch } = useApp()
  const [form, setForm] = useState({ ...state.parametres })
  const [dirty, setDirty] = useState(false)
  const [saved, setSaved] = useState(false)

  function setF(k, v) {
    setForm(f => ({ ...f, [k]: v }))
    setDirty(true)
    setSaved(false)
  }

  function handleSave() {
    dispatch({ type: 'UPDATE_PARAMETRES', changes: form })
    setDirty(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="space-y-6">
      <div className="card space-y-5">
        <h3 className="text-sm font-semibold text-dark-300">Organisation</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-xs text-dark-400 mb-1">Nom de l'organisation</label>
            <input value={form.nomOrganisation} onChange={e => setF('nomOrganisation', e.target.value)} className="w-full input-field" />
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Numéro d'agrément</label>
            <input value={form.numeroAgrement} onChange={e => setF('numeroAgrement', e.target.value)} className="w-full input-field font-ref" placeholder="MEDXXXXXX" />
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Email</label>
            <input type="email" value={form.email} onChange={e => setF('email', e.target.value)} className="w-full input-field font-ref" />
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Téléphone</label>
            <input value={form.telephone} onChange={e => setF('telephone', e.target.value)} className="w-full input-field font-ref" />
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Médiateur (affiché dans les documents)</label>
            <input value={form.mediateur} onChange={e => setF('mediateur', e.target.value)} className="w-full input-field" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-dark-400 mb-1">Adresse</label>
            <input value={form.adresse} onChange={e => setF('adresse', e.target.value)} className="w-full input-field" />
          </div>
        </div>

        <div className="p-4 bg-dark-950 rounded-xl border border-dark-800 space-y-1">
          <p className="text-xs text-dark-500 mb-2 font-semibold uppercase tracking-wider">Aperçu en-tête document</p>
          <p className="text-lg font-bold" style={{ color: '#3309ff' }}>{form.nomOrganisation || 'MédiaTool'}</p>
          <p className="text-xs text-dark-400">Service de Médiation Professionnelle</p>
          {form.mediateur && <p className="text-xs text-dark-500 font-ref">{form.mediateur}</p>}
          {form.email && <p className="text-xs text-dark-600 font-ref">{form.email}</p>}
        </div>
      </div>

      {dirty && (
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            className={`btn-primary transition-all ${saved ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-600' : ''}`}
          >
            {saved ? <><Check size={15} /> Modifications enregistrées ✓</> : 'Enregistrer'}
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Utilisateurs ─────────────────────────────────────────────────────────────

const USER_ROLES = [
  { id: 'admin',      label: 'Administrateur', color: 'text-primary-400', bg: 'bg-primary-500/15 border-primary-500/25' },
  { id: 'mediateur',  label: 'Médiateur',      color: 'text-emerald-400', bg: 'bg-emerald-500/15 border-emerald-500/25' },
  { id: 'assistant',  label: 'Assistant',      color: 'text-amber-400',   bg: 'bg-amber-500/15 border-amber-500/25' },
]

function roleBadge(roleId) {
  const r = USER_ROLES.find(r => r.id === roleId)
  return r ?? { label: roleId, color: 'text-dark-400', bg: 'bg-dark-700' }
}

function UserModal({ user, onClose, onSave }) {
  const [form, setForm] = useState(user
    ? { prenom: user.prenom, nom: user.nom, email: user.email, role: user.role }
    : { prenom: '', nom: '', email: '', role: 'mediateur' }
  )
  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function handleSubmit(e) {
    e.preventDefault()
    const initiales = ((form.prenom[0] || '') + (form.nom[0] || '')).toUpperCase()
    onSave({ ...form, initiales })
    onClose()
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800">
          <h2 className="text-sm font-semibold text-white">{user ? "Modifier l'utilisateur" : 'Nouvel utilisateur'}</h2>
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
              {USER_ROLES.map(r => (
                <button key={r.id} type="button" onClick={() => setF('role', r.id)}
                  className={`flex-1 py-2 rounded-lg border text-xs font-medium transition-all ${form.role === r.id ? `${r.bg} ${r.color}` : 'border-dark-700 text-dark-500 hover:border-dark-600'}`}>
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

function UtilisateursSection() {
  const { state, dispatch } = useApp()
  const [showNew, setShowNew] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [confirmState, setConfirmState] = useState(null)
  const users = state.users ?? []

  function handleSaveNew(form) {
    dispatch({ type: 'ADD_USER', user: { id: `u-${Date.now()}`, statut: 'actif', color: '#3309ff', ...form } })
  }

  function handleSaveEdit(form) {
    dispatch({ type: 'UPDATE_USER', id: editUser.id, changes: form })
    setEditUser(null)
  }

  function toggleStatut(user) {
    dispatch({ type: 'UPDATE_USER', id: user.id, changes: { statut: user.statut === 'actif' ? 'inactif' : 'actif' } })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-dark-500">Gérez les comptes et les accès.</p>
        <button onClick={() => setShowNew(true)} className="btn-primary py-1.5 text-xs">
          <Plus size={14} /> Nouvel utilisateur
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
                      <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold"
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
                      <button onClick={() => setEditUser(user)} className="text-dark-600 hover:text-primary-400 transition-colors p-1">
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => setConfirmState({ title: 'Supprimer cet utilisateur ?', warning: 'Irréversible.', confirmLabel: 'Supprimer', onConfirm: () => dispatch({ type: 'REMOVE_USER', id: user.id }) })}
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
        {users.length === 0 && <div className="text-center py-10 text-dark-600 text-sm">Aucun utilisateur</div>}
        <div className="px-5 py-3 border-t border-dark-800 text-xs text-dark-500 font-ref">
          {users.length} utilisateur{users.length !== 1 ? 's' : ''}
        </div>
      </div>

      {showNew && <UserModal onClose={() => setShowNew(false)} onSave={handleSaveNew} />}
      {editUser && <UserModal user={editUser} onClose={() => setEditUser(null)} onSave={handleSaveEdit} />}
      {confirmState && <ConfirmModal {...confirmState} onClose={() => setConfirmState(null)} />}
    </div>
  )
}

// ─── Rôles ────────────────────────────────────────────────────────────────────

function RolesSection() {
  return (
    <div className="space-y-3">
      <p className="text-xs text-dark-500">Permissions accordées par rôle.</p>
      {[
        { role: 'Administrateur', id: 'admin', perms: ['Accès complet', 'Gestion des utilisateurs', 'Configuration système', 'Export de données'] },
        { role: 'Médiateur', id: 'mediateur', perms: ['Gestion des dossiers', 'Agenda & événements', 'Emails & documents', 'Facturation'] },
        { role: 'Assistant', id: 'assistant', perms: ['Consultation des dossiers', 'Agenda & événements', 'Gestion des contacts'] },
      ].map(({ role, id, perms }) => {
        const r = USER_ROLES.find(r => r.id === id)
        return (
          <div key={id} className="flex items-start gap-3 p-3 bg-dark-800 rounded-xl border border-dark-700">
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
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function Parametres() {
  const [activeTab, setActiveTab] = useState('general')

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-white">Paramètres</h2>
        <p className="text-xs text-dark-500 mt-0.5">Configuration générale, utilisateurs et permissions.</p>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-1 p-1 bg-dark-800 border border-dark-700 rounded-xl w-fit">
        {SUB_TABS.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === id
                ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                : 'text-dark-500 hover:text-dark-200'
            }`}
          >
            <Icon size={13} />
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'general' && <GeneralSection />}
      {activeTab === 'utilisateurs' && (
        <div className="space-y-6">
          <UtilisateursSection />
          <div className="card">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <Shield size={14} className="text-dark-400" />
              Permissions par rôle
            </h3>
            <RolesSection />
          </div>
        </div>
      )}
    </div>
  )
}
