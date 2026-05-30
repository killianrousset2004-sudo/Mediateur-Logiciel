import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { X, Plus, Trash2, Search, BookUser } from 'lucide-react'
import { useApp } from '../context/AppContext'
import DateInput from './DateInput'

const ROLES = ['Partie A', 'Partie B', 'Avocat', 'Tribunal', 'Généalogiste', 'Consommateur', 'Professionnel']

function nextRef(dossiers) {
  const year = new Date().getFullYear()
  const nums = dossiers
    .filter(d => d.id.startsWith(`DOS-${year}`))
    .map(d => parseInt(d.id.split('-')[2]))
    .filter(n => !isNaN(n))
  const max = nums.length ? Math.max(...nums) : 0
  return `DOS-${year}-${String(max + 1).padStart(3, '0')}`
}

const STEPS = ['Informations', 'Parties']

export default function NewDossierModal({ onClose }) {
  const { state, dispatch } = useApp()
  const navigate = useNavigate()
  const defaultMediateur = state.parametres.mediateur || 'M. Rousset'
  const mediateurs = [defaultMediateur, 'Mme Dupuis', 'M. Lambert'].filter((m, i, a) => a.indexOf(m) === i)
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    id: nextRef(state.dossiers),
    type: state.mediationTypes[0]?.name ?? 'Familiale Conventionnelle',
    sousType: '',
    mediateur: defaultMediateur,
    statut: 'En cours',
    ouverture: new Date().toISOString().slice(0, 10),
    notes: '',
  })
  const [parties, setParties] = useState([
    { id: 'new-p1', nom: '', prenom: '', email: '', tel: '', adresse: '', role: 'Partie A' },
    { id: 'new-p2', nom: '', prenom: '', email: '', tel: '', adresse: '', role: 'Partie B' },
  ])
  const [importingForPartyId, setImportingForPartyId] = useState(null)
  const [contactSearch, setContactSearch] = useState('')

  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }
  function setParty(id, k, v) {
    setParties(ps => ps.map(p => p.id === id ? { ...p, [k]: v } : p))
  }

  function addParty() {
    setParties(ps => [...ps, { id: `new-p${Date.now()}`, nom: '', prenom: '', email: '', tel: '', adresse: '', role: 'Partie A' }])
  }

  function removeParty(id) {
    setParties(ps => ps.filter(p => p.id !== id))
  }

  function fillFromContact(contact) {
    if (importingForPartyId) {
      setParties(ps => ps.map(p => p.id === importingForPartyId
        ? { ...p, nom: contact.nom, prenom: contact.prenom, email: contact.email || '', tel: contact.tel || '', adresse: contact.adresse || '' }
        : p
      ))
    }
    setImportingForPartyId(null)
    setContactSearch('')
  }

  function partiesLabel() {
    const filled = parties.filter(p => p.nom || p.prenom)
    if (!filled.length) return ''
    return filled.map(p => `${p.prenom} ${p.nom}`.trim()).filter(Boolean).join(' / ')
  }

  function handleSubmit(e) {
    if (e) e.preventDefault()
    const dossierId = form.id
    dispatch({
      type: 'ADD_DOSSIER',
      dossier: {
        ...form,
        parties: partiesLabel() || form.id,
        partiesPrenantes: parties.filter(p => p.nom || p.prenom),
        seances: 0,
      },
    })
    onClose()
    navigate(`/dossiers/${dossierId}`)
  }

  const typeObj = state.mediationTypes.find(t => t.name === form.type)

  const filteredContacts = state.contacts.filter(c => {
    if (!contactSearch) return true
    const q = contactSearch.toLowerCase()
    return `${c.nom} ${c.prenom}`.toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q)
  }).slice(0, 6)

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl w-full max-w-lg mx-4 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-800 shrink-0">
          <h2 className="text-sm font-semibold text-white">Nouveau dossier</h2>
          <button onClick={onClose} className="text-dark-500 hover:text-dark-200 transition-colors"><X size={18} /></button>
        </div>

        {/* Step tabs */}
        <div className="flex gap-0 px-6 pt-4 shrink-0">
          {STEPS.map((s, i) => (
            <button
              key={s}
              onClick={() => i < step || i === step ? null : null}
              className={`flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-lg mr-1 ${step === i ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30' : step > i ? 'text-emerald-400' : 'text-dark-500'}`}
            >
              <span className={`w-4 h-4 rounded-full flex items-center justify-center text-xs ${step === i ? 'bg-primary-500 text-white' : step > i ? 'bg-emerald-500 text-white' : 'bg-dark-700 text-dark-500'}`}>
                {step > i ? '✓' : i + 1}
              </span>
              {s}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Step 0 — Informations */}
          {step === 0 && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-dark-400 mb-1">Référence</label>
                  <input value={form.id} onChange={e => setF('id', e.target.value)} className="w-full input-field font-ref" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-dark-400 mb-1">Date d'ouverture</label>
                  <DateInput value={form.ouverture} onChange={v => setF('ouverture', v)} className="w-full" required />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-dark-400 mb-1">Type de médiation</label>
                <div className="grid grid-cols-1 gap-2">
                  {state.mediationTypes.map(t => (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => { setF('type', t.name); setF('sousType', '') }}
                      className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-all ${form.type === t.name ? 'border-primary-500/50 bg-primary-500/10' : 'border-dark-700 bg-dark-800 hover:border-dark-600'}`}
                    >
                      <span className="w-3 h-3 rounded-full shrink-0 mt-0.5" style={{ backgroundColor: t.color }} />
                      <div>
                        <p className={`text-xs font-semibold ${form.type === t.name ? 'text-primary-300' : 'text-dark-200'}`}>{t.name}</p>
                        {t.description && <p className="text-xs text-dark-500 mt-0.5">{t.description}</p>}
                      </div>
                    </button>
                  ))}
                </div>

              {(state.sousTypes?.[form.type] ?? []).length > 0 && (
                <div className="mt-4 pt-4 border-t border-dark-800">
                  <label className="block text-xs font-medium text-dark-400 mb-1.5">Sous-type</label>
                  <div className="flex flex-wrap gap-1.5">
                    {(state.sousTypes[form.type] ?? []).map(st => (
                      <button key={st} type="button"
                        onClick={() => setF('sousType', form.sousType === st ? '' : st)}
                        className={`px-2.5 py-1 rounded-full text-xs border transition-all ${form.sousType === st ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'border-dark-700 text-dark-600 hover:text-dark-300 hover:border-dark-600'}`}>
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-dark-400 mb-1">Médiateur assigné</label>
                  <select value={form.mediateur} onChange={e => setF('mediateur', e.target.value)} className="w-full input-field">
                    {mediateurs.map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-dark-400 mb-1">Statut initial</label>
                  <select value={form.statut} onChange={e => setF('statut', e.target.value)} className="w-full input-field">
                    {['En cours', 'En attente'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              {state.workflows[form.type]?.length > 0 && (
                <div className="p-3 bg-dark-800 rounded-lg border border-dark-700">
                  <p className="text-xs font-semibold text-dark-300 mb-2">
                    Workflow généré automatiquement — {state.workflows[form.type].length} étapes
                  </p>
                  <div className="space-y-1 max-h-28 overflow-y-auto">
                    {state.workflows[form.type].slice(0, 5).map((s, i) => (
                      <div key={s.id} className="flex items-center gap-2 text-xs text-dark-500">
                        <span className="w-4 h-4 rounded-full bg-dark-700 flex items-center justify-center text-dark-400 text-xs shrink-0">{i + 1}</span>
                        {s.titre}
                      </div>
                    ))}
                    {state.workflows[form.type].length > 5 && (
                      <p className="text-xs text-dark-600">+{state.workflows[form.type].length - 5} autres étapes</p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Step 1 — Parties */}
          {step === 1 && (
            <div className="space-y-3">
              {importingForPartyId && (
                <div className="p-3 bg-dark-800 rounded-xl border border-primary-500/30">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-semibold text-dark-300 flex items-center gap-1.5">
                      <BookUser size={12} /> Choisir un contact
                    </p>
                    <button type="button" onClick={() => { setImportingForPartyId(null); setContactSearch('') }}
                      className="text-dark-500 hover:text-dark-200"><X size={14} /></button>
                  </div>
                  <div className="relative mb-2">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
                    <input value={contactSearch} onChange={e => setContactSearch(e.target.value)}
                      placeholder="Rechercher un contact…" className="w-full input-field pl-8 py-1.5 text-xs" autoFocus />
                  </div>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {filteredContacts.length > 0 ? filteredContacts.map(c => (
                      <button key={c.id} type="button" onClick={() => fillFromContact(c)}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-dark-700 text-left transition-colors">
                        <div>
                          <span className="text-xs font-medium text-dark-100">{c.prenom} {c.nom}</span>
                          {c.email && <span className="text-xs text-dark-500 ml-2">{c.email}</span>}
                        </div>
                      </button>
                    )) : (
                      <p className="text-center py-2 text-xs text-dark-600">Aucun contact trouvé</p>
                    )}
                  </div>
                </div>
              )}

              {parties.map((p, i) => (
                <div key={p.id} className="p-4 bg-dark-800 rounded-xl border border-dark-700 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-dark-300">Partie {i + 1}</p>
                    <div className="flex items-center gap-2">
                      {state.contacts.length > 0 && (
                        <button type="button" onClick={() => { setImportingForPartyId(p.id); setContactSearch('') }}
                          className="flex items-center gap-1 text-xs text-dark-500 hover:text-primary-400 transition-colors px-2 py-1 rounded border border-dark-600 hover:border-primary-500/40">
                          <BookUser size={11} /> Importer
                        </button>
                      )}
                      {parties.length > 2 && (
                        <button type="button" onClick={() => removeParty(p.id)} className="text-dark-600 hover:text-red-400 transition-colors">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-dark-500 mb-1">Prénom</label>
                      <input value={p.prenom} onChange={e => setParty(p.id, 'prenom', e.target.value)} className="w-full input-field" />
                    </div>
                    <div>
                      <label className="block text-xs text-dark-500 mb-1">Nom</label>
                      <input value={p.nom} onChange={e => setParty(p.id, 'nom', e.target.value)} className="w-full input-field" />
                    </div>
                    <div>
                      <label className="block text-xs text-dark-500 mb-1">Email</label>
                      <input type="email" value={p.email} onChange={e => setParty(p.id, 'email', e.target.value)} className="w-full input-field" />
                    </div>
                    <div>
                      <label className="block text-xs text-dark-500 mb-1">Téléphone</label>
                      <input value={p.tel} onChange={e => setParty(p.id, 'tel', e.target.value)} className="w-full input-field font-ref" />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs text-dark-500 mb-1">Adresse</label>
                      <input value={p.adresse || ''} onChange={e => setParty(p.id, 'adresse', e.target.value)} className="w-full input-field" />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs text-dark-500 mb-1">Rôle</label>
                      <select value={p.role} onChange={e => setParty(p.id, 'role', e.target.value)} className="w-full input-field">
                        {ROLES.map(r => <option key={r}>{r}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
              <button type="button" onClick={addParty} className="btn-ghost w-full justify-center border border-dashed border-dark-600 hover:border-primary-500/50">
                <Plus size={14} /> Ajouter une partie
              </button>
            </div>
          )}

        </form>

        {/* Footer */}
        <div className="flex justify-between gap-3 px-6 py-4 border-t border-dark-800 shrink-0">
          <button type="button" onClick={() => step > 0 ? setStep(s => s - 1) : onClose()} className="btn-secondary">
            {step === 0 ? 'Annuler' : '← Précédent'}
          </button>
          {step < STEPS.length - 1 ? (
            <button type="button" onClick={() => setStep(s => s + 1)} className="btn-primary">
              Suivant →
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="btn-primary"
            >
              Créer le dossier
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
