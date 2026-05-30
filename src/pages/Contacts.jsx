import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Search, Plus, Trash2, Pencil, BookUser, Mail, Phone, Home, X, Check, Link as LinkIcon, Building2, User, ChevronLeft, Filter } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import ConfirmModal from '../components/ConfirmModal'
import DateInput from '../components/DateInput'

const ROLES_CONTACT = ['Partie A', 'Partie B', 'Autre']
const FORMES = ['Particulier', 'Entreprise']

// ─── Contact Modal (2-step) ───────────────────────────────────────────────────

function ContactModal({ contact, onClose, onSave }) {
  const isEdit = !!contact

  const [step, setStep] = useState(isEdit ? 2 : 0)
  const [role, setRole] = useState(contact?.role ?? 'Partie A')
  const [forme, setForme] = useState(contact?.forme ?? 'Particulier')

  const [form, setForm] = useState(contact
    ? {
        nom: contact.nom ?? '', prenom: contact.prenom ?? '', email: contact.email ?? '',
        tel: contact.tel ?? '', adresse: contact.adresse ?? '', profession: contact.profession ?? '',
        dateNaissance: contact.dateNaissance ?? '', lieuNaissance: contact.lieuNaissance ?? '',
        denominationSociale: contact.denominationSociale ?? '', siret: contact.siret ?? '',
        siren: contact.siren ?? '', siegeSocial: contact.siegeSocial ?? '',
        numeroTVA: contact.numeroTVA ?? '', numeroRCS: contact.numeroRCS ?? '',
        villeRCS: contact.villeRCS ?? '', gerant: contact.gerant ?? '',
        capitalSocial: contact.capitalSocial ?? '',
      }
    : {
        nom: '', prenom: '', email: '', tel: '', adresse: '', profession: '',
        dateNaissance: '', lieuNaissance: '', denominationSociale: '',
        siret: '', siren: '', siegeSocial: '', numeroTVA: '', numeroRCS: '',
        villeRCS: '', gerant: '', capitalSocial: '',
      }
  )
  const [errors, setErrors] = useState({})

  function setF(k, v) { setForm(f => ({ ...f, [k]: v })); setErrors(e => ({ ...e, [k]: undefined })) }

  function validate() {
    const errs = {}
    if (forme === 'Particulier') {
      if (!form.nom.trim()) errs.nom = 'Requis'
      if (!form.prenom.trim()) errs.prenom = 'Requis'
      if (!form.adresse.trim()) errs.adresse = 'Requis'
    } else {
      if (!form.denominationSociale.trim()) errs.denominationSociale = 'Requis'
      if (!form.adresse.trim()) errs.adresse = 'Requis'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!validate()) return
    onSave({ ...form, role, forme })
    onClose()
  }

  const isParticulier = forme === 'Particulier'

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl w-full max-w-md mx-4 flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800 shrink-0">
          <div className="flex items-center gap-2">
            {!isEdit && step > 0 && (
              <button onClick={() => setStep(s => s - 1)} className="text-dark-500 hover:text-dark-200 p-1 -ml-1">
                <ChevronLeft size={16} />
              </button>
            )}
            <h2 className="text-sm font-semibold text-white">
              {isEdit ? 'Modifier le contact' : step === 0 ? 'Nouveau contact — Rôle' : step === 1 ? 'Nouveau contact — Forme' : 'Nouveau contact — Informations'}
            </h2>
          </div>
          <button onClick={onClose} className="text-dark-500 hover:text-dark-200"><X size={18} /></button>
        </div>

        {/* Step 0 — Rôle */}
        {!isEdit && step === 0 && (
          <div className="p-5 space-y-3">
            <p className="text-xs text-dark-500">Quel est le rôle principal de ce contact ?</p>
            {ROLES_CONTACT.map(r => (
              <button key={r} type="button" onClick={() => { setRole(r); setStep(1) }}
                className={`w-full flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${role === r ? 'border-primary-500/50 bg-primary-500/10' : 'border-dark-700 bg-dark-800 hover:border-dark-600'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${role === r ? 'bg-primary-500/30' : 'bg-dark-700'}`}>
                  <User size={14} className={role === r ? 'text-primary-300' : 'text-dark-400'} />
                </div>
                <span className={`text-sm font-medium ${role === r ? 'text-primary-200' : 'text-dark-200'}`}>{r}</span>
              </button>
            ))}
          </div>
        )}

        {/* Step 1 — Forme */}
        {!isEdit && step === 1 && (
          <div className="p-5 space-y-3">
            <p className="text-xs text-dark-500">Quelle est la forme juridique de ce contact ?</p>
            {FORMES.map(f => (
              <button key={f} type="button" onClick={() => { setForme(f); setStep(2) }}
                className={`w-full flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${forme === f ? 'border-primary-500/50 bg-primary-500/10' : 'border-dark-700 bg-dark-800 hover:border-dark-600'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${forme === f ? 'bg-primary-500/30' : 'bg-dark-700'}`}>
                  {f === 'Particulier' ? <User size={14} className={forme === f ? 'text-primary-300' : 'text-dark-400'} /> : <Building2 size={14} className={forme === f ? 'text-primary-300' : 'text-dark-400'} />}
                </div>
                <div>
                  <span className={`text-sm font-medium ${forme === f ? 'text-primary-200' : 'text-dark-200'}`}>{f}</span>
                  <p className="text-xs text-dark-500 mt-0.5">
                    {f === 'Particulier' ? 'Personne physique — nom, prénom, adresse…' : 'Personne morale — dénomination, SIRET, RCS…'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Step 2 — Formulaire */}
        {step === 2 && (
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-3">
            {/* Recap badges for new contact */}
            {!isEdit && (
              <div className="flex gap-2 mb-1">
                <span className="badge-gray">{role}</span>
                <span className="badge-gray flex items-center gap-1">
                  {forme === 'Particulier' ? <User size={10} /> : <Building2 size={10} />}
                  {forme}
                </span>
              </div>
            )}

            {isParticulier ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Prénom <span className="text-red-400">*</span></label>
                    <input value={form.prenom} onChange={e => setF('prenom', e.target.value)}
                      className={`w-full input-field ${errors.prenom ? 'border-red-500/50' : ''}`} />
                    {errors.prenom && <p className="text-xs text-red-400 mt-0.5">{errors.prenom}</p>}
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Nom <span className="text-red-400">*</span></label>
                    <input value={form.nom} onChange={e => setF('nom', e.target.value)}
                      className={`w-full input-field ${errors.nom ? 'border-red-500/50' : ''}`} />
                    {errors.nom && <p className="text-xs text-red-400 mt-0.5">{errors.nom}</p>}
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-dark-400 mb-1">Adresse <span className="text-red-400">*</span></label>
                  <input value={form.adresse} onChange={e => setF('adresse', e.target.value)}
                    className={`w-full input-field ${errors.adresse ? 'border-red-500/50' : ''}`} />
                  {errors.adresse && <p className="text-xs text-red-400 mt-0.5">{errors.adresse}</p>}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Date de naissance</label>
                    <DateInput value={form.dateNaissance} onChange={v => setF('dateNaissance', v)} className="w-full" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Lieu de naissance</label>
                    <input value={form.lieuNaissance} onChange={e => setF('lieuNaissance', e.target.value)} className="w-full input-field" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-dark-400 mb-1">Profession</label>
                  <input value={form.profession} onChange={e => setF('profession', e.target.value)} className="w-full input-field" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Email</label>
                    <input type="email" value={form.email} onChange={e => setF('email', e.target.value)} className="w-full input-field" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Téléphone</label>
                    <input value={form.tel} onChange={e => setF('tel', e.target.value)} className="w-full input-field font-ref" />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs text-dark-400 mb-1">Dénomination sociale <span className="text-red-400">*</span></label>
                  <input value={form.denominationSociale} onChange={e => setF('denominationSociale', e.target.value)}
                    className={`w-full input-field ${errors.denominationSociale ? 'border-red-500/50' : ''}`} />
                  {errors.denominationSociale && <p className="text-xs text-red-400 mt-0.5">{errors.denominationSociale}</p>}
                </div>
                <div>
                  <label className="block text-xs text-dark-400 mb-1">Adresse <span className="text-red-400">*</span></label>
                  <input value={form.adresse} onChange={e => setF('adresse', e.target.value)}
                    className={`w-full input-field ${errors.adresse ? 'border-red-500/50' : ''}`} />
                  {errors.adresse && <p className="text-xs text-red-400 mt-0.5">{errors.adresse}</p>}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">SIRET</label>
                    <input value={form.siret} onChange={e => setF('siret', e.target.value)} className="w-full input-field font-ref" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">SIREN</label>
                    <input value={form.siren} onChange={e => setF('siren', e.target.value)} className="w-full input-field font-ref" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Siège social</label>
                    <input value={form.siegeSocial} onChange={e => setF('siegeSocial', e.target.value)} className="w-full input-field" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">N° TVA</label>
                    <input value={form.numeroTVA} onChange={e => setF('numeroTVA', e.target.value)} className="w-full input-field font-ref" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">N° RCS</label>
                    <input value={form.numeroRCS} onChange={e => setF('numeroRCS', e.target.value)} className="w-full input-field font-ref" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Ville RCS</label>
                    <input value={form.villeRCS} onChange={e => setF('villeRCS', e.target.value)} className="w-full input-field" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Gérant</label>
                    <input value={form.gerant} onChange={e => setF('gerant', e.target.value)} className="w-full input-field" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Capital social</label>
                    <input value={form.capitalSocial} onChange={e => setF('capitalSocial', e.target.value)} className="w-full input-field font-ref" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Email</label>
                    <input type="email" value={form.email} onChange={e => setF('email', e.target.value)} className="w-full input-field" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Téléphone</label>
                    <input value={form.tel} onChange={e => setF('tel', e.target.value)} className="w-full input-field font-ref" />
                  </div>
                </div>
              </>
            )}

            {isEdit && (
              <div>
                <label className="block text-xs text-dark-400 mb-1">Rôle</label>
                <select value={role} onChange={e => setRole(e.target.value)} className="w-full input-field">
                  {ROLES_CONTACT.map(r => <option key={r}>{r}</option>)}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
              <button type="submit" className="btn-primary"><Check size={15} /> {isEdit ? 'Enregistrer' : 'Créer le contact'}</button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function Contacts() {
  const { state, dispatch } = useApp()
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('nom')
  const [filterRoles, setFilterRoles] = useState(new Set())
  const [filterTypes, setFilterTypes] = useState(new Set())
  const [showFilterPanel, setShowFilterPanel] = useState(false)
  const [editContact, setEditContact] = useState(null)
  const [showNew, setShowNew] = useState(false)
  const [confirmState, setConfirmState] = useState(null)
  const filterRef = useRef(null)

  const usedRoles = [...new Set(state.contacts.map(c => c.role).filter(Boolean))].sort()
  const activeFilterCount = filterRoles.size + filterTypes.size

  useEffect(() => {
    if (!showFilterPanel) return
    function handler(e) { if (filterRef.current && !filterRef.current.contains(e.target)) setShowFilterPanel(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [showFilterPanel])

  const filtered = state.contacts.filter(c => {
    const q = search.toLowerCase()
    const name = c.forme === 'Entreprise' ? (c.denominationSociale ?? '') : `${c.nom ?? ''} ${c.prenom ?? ''}`
    const matchSearch = name.toLowerCase().includes(q) || (c.email ?? '').toLowerCase().includes(q) || (c.role ?? '').toLowerCase().includes(q)
    const matchRole = filterRoles.size === 0 || filterRoles.has(c.role)
    const matchType = filterTypes.size === 0 || filterTypes.has(c.forme)
    return matchSearch && matchRole && matchType
  }).sort((a, b) => {
    const nameA = a.forme === 'Entreprise' ? (a.denominationSociale ?? '') : `${a.nom}${a.prenom}`
    const nameB = b.forme === 'Entreprise' ? (b.denominationSociale ?? '') : `${b.nom}${b.prenom}`
    if (sortBy === 'nom') return nameA.localeCompare(nameB)
    if (sortBy === 'role') return (a.role || '').localeCompare(b.role || '')
    return 0
  })

  function displayName(c) {
    if (c.forme === 'Entreprise') return c.denominationSociale || c.nom || '—'
    return `${c.prenom ?? ''} ${c.nom ?? ''}`.trim() || '—'
  }

  function handleSaveNew(form) {
    dispatch({ type: 'ADD_CONTACT', contact: { id: `c-${Date.now()}`, ...form, dossierIds: [] } })
  }

  function handleSaveEdit(form) {
    dispatch({ type: 'UPDATE_CONTACT', id: editContact.id, changes: form })
    setEditContact(null)
  }

  function handleDelete(id) {
    setConfirmState({ title: 'Supprimer ce contact ?', warning: 'Cette action est irréversible.', confirmLabel: 'Supprimer', onConfirm: () => dispatch({ type: 'REMOVE_CONTACT', id }) })
  }

  function toggleRole(r) { setFilterRoles(s => { const ns = new Set(s); ns.has(r) ? ns.delete(r) : ns.add(r); return ns }) }
  function toggleType(t) { setFilterTypes(s => { const ns = new Set(s); ns.has(t) ? ns.delete(t) : ns.add(t); return ns }) }

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-52">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un contact…" className="w-full input-field pl-9" />
        </div>

        {/* Filter panel */}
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
            <div className="absolute top-11 left-0 z-30 bg-dark-800 border border-dark-700 rounded-xl shadow-2xl p-4 w-56 space-y-4">
              {usedRoles.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-dark-400 mb-2 uppercase tracking-wide">Rôle</p>
                  <div className="flex flex-wrap gap-1.5">
                    {usedRoles.map(r => (
                      <button key={r} onClick={() => toggleRole(r)}
                        className={`px-2.5 py-1 rounded-full text-xs border transition-all ${filterRoles.has(r) ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'border-dark-700 text-dark-500 hover:text-dark-300 hover:border-dark-600'}`}>
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <p className="text-xs font-semibold text-dark-400 mb-2 uppercase tracking-wide">Type</p>
                <div className="flex flex-wrap gap-1.5">
                  {['Particulier', 'Entreprise'].map(t => (
                    <button key={t} onClick={() => toggleType(t)}
                      className={`px-2.5 py-1 rounded-full text-xs border transition-all ${filterTypes.has(t) ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'border-dark-700 text-dark-500 hover:text-dark-300 hover:border-dark-600'}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              {activeFilterCount > 0 && (
                <button onClick={() => { setFilterRoles(new Set()); setFilterTypes(new Set()) }}
                  className="w-full py-1.5 text-xs text-dark-500 hover:text-red-400 transition-colors border border-dark-700 rounded-lg">
                  Réinitialiser
                </button>
              )}
            </div>
          )}
        </div>

        <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="input-field py-2">
          <option value="nom">Trier par nom</option>
          <option value="role">Trier par rôle</option>
        </select>
        <button onClick={() => setShowNew(true)} className="btn-primary ml-auto">
          <Plus size={16} /> Nouveau contact
        </button>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-dark-800 bg-dark-950/50">
              <tr>
                <th className="table-header text-left py-3 px-4">Nom</th>
                <th className="table-header text-left py-3 px-4">Rôle</th>
                <th className="table-header text-left py-3 px-4">Email</th>
                <th className="table-header text-left py-3 px-4">Téléphone</th>
                <th className="table-header text-left py-3 px-4">Dossiers</th>
                <th className="table-header py-3 px-4" />
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => (
                <tr key={c.id} className="table-row group">
                  <td className="table-cell">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-primary-500/20 flex items-center justify-center shrink-0">
                        {c.forme === 'Entreprise'
                          ? <Building2 size={13} className="text-primary-400" />
                          : <BookUser size={13} className="text-primary-400" />}
                      </div>
                      <span className="font-medium text-dark-100">{displayName(c)}</span>
                    </div>
                  </td>
                  <td className="table-cell">
                    <span className="badge-gray">{c.role || '—'}</span>
                  </td>
                  <td className="table-cell text-dark-400 font-ref">
                    {c.email ? (
                      <div className="flex items-center gap-1.5">
                        <Mail size={11} className="text-dark-600 shrink-0" />{c.email}
                      </div>
                    ) : '—'}
                  </td>
                  <td className="table-cell text-dark-400 font-ref">
                    {c.tel ? (
                      <div className="flex items-center gap-1.5">
                        <Phone size={11} className="text-dark-600 shrink-0" />{c.tel}
                      </div>
                    ) : '—'}
                  </td>
                  <td className="table-cell">
                    <div className="flex gap-1 flex-wrap">
                      {(c.dossierIds ?? []).slice(0, 2).map(id => (
                        <Link key={id} to={`/dossiers/${id}`}
                          className="text-xs font-ref text-primary-400 hover:text-primary-300 bg-primary-500/10 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                          <LinkIcon size={9} />{id}
                        </Link>
                      ))}
                      {(c.dossierIds ?? []).length > 2 && (
                        <span className="text-xs text-dark-500 font-ref">+{c.dossierIds.length - 2}</span>
                      )}
                      {(c.dossierIds ?? []).length === 0 && <span className="text-xs text-dark-600">—</span>}
                    </div>
                  </td>
                  <td className="table-cell text-center">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setEditContact(c)} className="text-dark-600 hover:text-primary-400 transition-colors p-1">
                        <Pencil size={13} />
                      </button>
                      <button onClick={() => handleDelete(c.id)} className="text-dark-700 hover:text-red-400 transition-colors p-1">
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
              <BookUser size={32} />
              <p className="text-sm">Aucun contact trouvé</p>
            </div>
          )}
        </div>
        <div className="px-4 py-3 border-t border-dark-800 text-xs text-dark-500 font-ref">
          {filtered.length} contact{filtered.length > 1 ? 's' : ''}
        </div>
      </div>

      {showNew && <ContactModal onClose={() => setShowNew(false)} onSave={handleSaveNew} />}
      {editContact && <ContactModal contact={editContact} onClose={() => setEditContact(null)} onSave={handleSaveEdit} />}
      {confirmState && <ConfirmModal {...confirmState} onClose={() => setConfirmState(null)} />}
    </div>
  )
}
