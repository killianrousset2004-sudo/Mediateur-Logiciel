import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, Check, CheckSquare, CalendarDays, Diamond, Search, ChevronDown, Users, Wand2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import DateInput from './DateInput'

const EVENT_TYPES = [
  { id: 'séance',    label: 'Séance',    icon: Users,        color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
  { id: 'événement', label: 'Événement', icon: CalendarDays, color: 'text-blue-400',    bg: 'bg-blue-500/10 border-blue-500/20' },
  { id: 'autre',     label: 'Autre',     icon: Wand2,         color: 'text-sky-400',     bg: 'bg-sky-500/10 border-sky-500/20' },
]

const TASK_TYPES = [
  { id: 'jalon',  label: 'Jalon',  icon: Diamond,     color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
  { id: 'tâche',  label: 'Tâche',  icon: CheckSquare, color: 'text-dark-300',   bg: 'bg-dark-700/50 border-dark-600' },
  { id: 'autre',  label: 'Autre',  icon: Wand2,        color: 'text-sky-400',    bg: 'bg-sky-500/10 border-sky-500/20' },
]

const TIME_SLOTS = Array.from({ length: 96 }, (_, i) => {
  const h = Math.floor(i / 4).toString().padStart(2, '0')
  const m = ((i % 4) * 15).toString().padStart(2, '0')
  return `${h}:${m}`
})

function TimeSelect({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const listRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const idx = TIME_SLOTS.indexOf(value)
    if (idx >= 0 && listRef.current) {
      listRef.current.scrollTop = Math.max(0, idx * 28 - 80)
    }
    function onDown(e) { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open, value])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full input-field flex items-center justify-between gap-1"
      >
        <span className="font-ref text-sm">{value}</span>
        <ChevronDown size={11} className="text-dark-500 shrink-0" />
      </button>
      {open && (
        <div
          ref={listRef}
          className="absolute top-full mt-1 left-0 z-50 w-28 bg-dark-800 border border-dark-700 rounded-xl shadow-2xl overflow-y-auto"
          style={{ maxHeight: 200 }}
        >
          {TIME_SLOTS.map(slot => (
            <button
              key={slot}
              type="button"
              onClick={() => { onChange(slot); setOpen(false) }}
              className={`w-full text-left px-3 py-1.5 text-xs font-ref transition-colors ${
                slot === value
                  ? 'bg-primary-500/20 text-primary-300'
                  : 'text-dark-400 hover:bg-dark-700 hover:text-dark-200'
              }`}
            >
              {slot}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function DossierSelect({ value, onChange, dossiers, placeholder = '— Aucun —', warning }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const ref = useRef(null)
  const searchRef = useRef(null)

  useEffect(() => {
    if (!open) { setSearch(''); return }
    const t = setTimeout(() => searchRef.current?.focus(), 50)
    function onDown(e) { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onDown)
    return () => { clearTimeout(t); document.removeEventListener('mousedown', onDown) }
  }, [open])

  const filtered = dossiers.filter(d =>
    !search ||
    d.id.toLowerCase().includes(search.toLowerCase()) ||
    d.parties.toLowerCase().includes(search.toLowerCase())
  )

  const selected = dossiers.find(d => d.id === value)

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`w-full input-field flex items-center justify-between gap-2 text-left ${warning ? 'border-red-500/60' : ''}`}
      >
        <span className={`text-sm truncate ${selected ? 'text-dark-200' : 'text-dark-500'}`}>
          {selected ? `${selected.id} — ${selected.parties}` : placeholder}
        </span>
        <ChevronDown size={12} className="text-dark-500 shrink-0" />
      </button>
      {open && (
        <div className="absolute top-full mt-1 left-0 right-0 z-50 bg-dark-800 border border-dark-700 rounded-xl shadow-2xl overflow-hidden">
          <div className="p-2 border-b border-dark-700">
            <div className="relative">
              <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-dark-500" />
              <input
                ref={searchRef}
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Rechercher…"
                className="w-full bg-dark-900 border border-dark-700 rounded-lg pl-7 pr-3 py-1.5 text-xs text-dark-200 outline-none focus:border-dark-600"
              />
            </div>
          </div>
          <div className="overflow-y-auto" style={{ maxHeight: 180 }}>
            <button
              type="button"
              onClick={() => { onChange(''); setOpen(false) }}
              className={`w-full text-left px-3 py-2 text-xs transition-colors ${
                value === '' ? 'bg-primary-500/20 text-primary-300' : 'text-dark-500 hover:bg-dark-700 hover:text-dark-300'
              }`}
            >
              {placeholder}
            </button>
            {filtered.map(d => (
              <button
                key={d.id}
                type="button"
                onClick={() => { onChange(d.id); setOpen(false) }}
                className={`w-full text-left px-3 py-2 text-xs transition-colors ${
                  d.id === value
                    ? 'bg-primary-500/20 text-primary-300'
                    : 'text-dark-400 hover:bg-dark-700 hover:text-dark-200'
                }`}
              >
                <span className="font-ref text-primary-400/80">{d.id}</span>
                <span className="ml-2">{d.parties}</span>
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="px-3 py-3 text-xs text-dark-600 text-center">Aucun dossier trouvé</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function addHour(hm) {
  const [h, m] = hm.split(':').map(Number)
  return `${String((h + 1) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export default function NewEventModal({ defaultDossierId, defaultDate, defaultTime, onClose }) {
  const { state, dispatch } = useApp()

  const [mode, setMode] = useState('event')
  const [eventType, setEventType] = useState('séance')
  const [taskType, setTaskType] = useState('tâche')

  const [form, setForm] = useState({
    titre: '',
    date: defaultDate ?? new Date().toISOString().slice(0, 10),
    heure: defaultTime ?? '09:00',
    heureEnd: defaultTime ? addHour(defaultTime) : '10:00',
    lieu: '',
    dossierId: defaultDossierId ?? '',
    workflowStepId: '',
    colorId: 1,
  })

  const [editingColorId, setEditingColorId] = useState(null)
  const [colorName, setColorName] = useState('')
  const [dossierWarning, setDossierWarning] = useState(false)

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function handleSubmit(e) {
    e.preventDefault()

    if (mode === 'tache') {
      if (!form.dossierId && !defaultDossierId) {
        setDossierWarning(true)
        return
      }
      const dossierId = form.dossierId || defaultDossierId
      dispatch({
        type: 'ADD_DOSSIER_TACHE',
        dossierId,
        tache: {
          id: `t-${Date.now()}`,
          titre: form.titre,
          type: 'tâche',
          statut: 'pending',
          visible: true,
          echeance: form.date || null,
          alertDays: null,
          alertJours: [],
          notes: '',
          description: '',
          checklist: null,
          obligatoire: false,
          facturable: false,
          heure: null,
          lieu: null,
          resultat: null,
          resultatOptions: null,
          branches: null,
          linkedEventId: null,
          linkedStepId: form.workflowStepId || null,
          colorId: form.colorId,
          sousEtapes: [],
          partiesLiees: [],
          customIcon: null,
          customLabel: null,
          documentTemplate: null,
          documentGenere: false,
        },
      })
      onClose()
      return
    }

    dispatch({
      type: 'ADD_EVENT',
      event: { id: `evt-${Date.now()}`, ...form, eventType },
    })
    onClose()
  }

  function startRename(c) {
    setEditingColorId(c.id)
    setColorName(c.name)
  }

  function saveRename() {
    if (editingColorId && colorName.trim()) {
      dispatch({ type: 'RENAME_EVENT_COLOR', id: editingColorId, name: colorName.trim() })
    }
    setEditingColorId(null)
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl w-full max-w-md mx-4">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-800">
          <div className="flex rounded-lg overflow-hidden border border-dark-700">
            <button
              type="button"
              onClick={() => setMode('event')}
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === 'event'
                  ? 'bg-primary-500/20 text-primary-300 border-r border-primary-500/30'
                  : 'bg-dark-800 text-dark-500 border-r border-dark-700 hover:text-dark-300'
              }`}
            >
              Événement
            </button>
            <button
              type="button"
              onClick={() => { setMode('tache'); setDossierWarning(false) }}
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === 'tache'
                  ? 'bg-primary-500/20 text-primary-300'
                  : 'bg-dark-800 text-dark-500 hover:text-dark-300'
              }`}
            >
              Tâche
            </button>
          </div>

          <button onClick={onClose} className="text-dark-500 hover:text-dark-200 transition-colors">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">

          {/* ── SHARED: Titre ── */}
          <div>
            <label className="block text-xs font-medium text-dark-400 mb-1">Titre</label>
            <input
              value={form.titre}
              onChange={e => set('titre', e.target.value)}
              placeholder={mode === 'event' ? 'Ex : Séance Dupont / Martin' : 'Ex : Préparer conclusions'}
              className="w-full input-field"
              required
            />
          </div>

          {/* ── EVENT MODE ── */}
          {mode === 'event' && (
            <>
              {/* Date + time — 4-col grid: date takes 2, start/end each 1 */}
              <div className="grid grid-cols-4 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-dark-400 mb-1">Date</label>
                  <DateInput value={form.date} onChange={v => set('date', v)} className="w-full" required />
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-medium text-dark-400 mb-1">Début</label>
                  <TimeSelect value={form.heure} onChange={v => set('heure', v)} />
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-medium text-dark-400 mb-1">Fin</label>
                  <TimeSelect value={form.heureEnd} onChange={v => set('heureEnd', v)} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-dark-400 mb-1">Lieu</label>
                <input
                  value={form.lieu}
                  onChange={e => set('lieu', e.target.value)}
                  placeholder="Salle A, Téléphone…"
                  className="w-full input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-dark-400 mb-1">Dossier associé</label>
                <DossierSelect
                  value={form.dossierId}
                  onChange={v => { set('dossierId', v); set('workflowStepId', '') }}
                  dossiers={state.dossiers}
                />
              </div>

              {form.dossierId && (() => {
                const dossier = state.dossiers.find(d => d.id === form.dossierId)
                if (!dossier?.taches?.length) return null
                return (
                  <div>
                    <label className="block text-xs font-medium text-dark-400 mb-1">Étape de procédure liée</label>
                    <select value={form.workflowStepId} onChange={e => set('workflowStepId', e.target.value)} className="w-full input-field">
                      <option value="">— Aucune —</option>
                      {dossier.taches.map(t => (
                        <option key={t.id} value={t.id}>{t.titre}</option>
                      ))}
                    </select>
                  </div>
                )
              })()}

              {/* Color picker — horizontal pills */}
              <div>
                <label className="block text-xs font-medium text-dark-400 mb-2">Catégorie couleur</label>
                <div className="flex flex-wrap gap-1.5">
                  {state.eventColors.map(c => (
                    <div key={c.id}>
                      {editingColorId === c.id ? (
                        <div
                          className="flex items-center gap-1 px-2 py-1 rounded-full border"
                          style={{ borderColor: c.hex + '60', backgroundColor: c.hex + '20' }}
                        >
                          <input
                            value={colorName}
                            onChange={e => setColorName(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && saveRename()}
                            className="w-20 text-xs bg-transparent outline-none"
                            style={{ color: c.hex }}
                            autoFocus
                          />
                          <button type="button" onClick={saveRename}>
                            <Check size={10} style={{ color: c.hex }} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => set('colorId', c.id)}
                          onDoubleClick={() => startRename(c)}
                          className="px-2.5 py-1 rounded-full text-xs font-medium transition-all border"
                          style={{
                            backgroundColor: form.colorId === c.id ? c.hex + '35' : c.hex + '18',
                            color: c.hex,
                            borderColor: form.colorId === c.id ? c.hex + '80' : c.hex + '40',
                            outline: form.colorId === c.id ? `2px solid ${c.hex}40` : 'none',
                            outlineOffset: '1px',
                          }}
                        >
                          {c.name}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <p className="text-xs text-dark-700 mt-1">Double-cliquer pour renommer</p>
              </div>
            </>
          )}

          {/* ── TÂCHE MODE ── */}
          {mode === 'tache' && (
            <>
              <div>
                <label className="block text-xs font-medium text-dark-400 mb-1">Date limite</label>
                <DateInput value={form.date} onChange={v => set('date', v)} className="w-full" />
              </div>

              <div>
                <label className="block text-xs font-medium text-dark-400 mb-1">
                  Dossier <span className="text-red-500">*</span>
                </label>
                {defaultDossierId ? (
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1.5 rounded-lg bg-dark-800 border border-dark-700 text-xs text-dark-300">
                      {(() => {
                        const d = state.dossiers.find(d => d.id === defaultDossierId)
                        return d ? `${d.id} — ${d.parties}` : defaultDossierId
                      })()}
                    </span>
                  </div>
                ) : (
                  <>
                    <DossierSelect
                      value={form.dossierId}
                      onChange={v => { set('dossierId', v); setDossierWarning(false); set('workflowStepId', '') }}
                      dossiers={state.dossiers}
                      placeholder="— Sélectionner un dossier —"
                      warning={dossierWarning}
                    />
                    {dossierWarning && (
                      <p className="text-xs text-red-400 mt-1">Veuillez sélectionner un dossier.</p>
                    )}
                  </>
                )}
              </div>

              {/* Étape de procédure liée (Point 11b) — excluding done steps */}
              {(form.dossierId || defaultDossierId) && (() => {
                const dossier = state.dossiers.find(d => d.id === (form.dossierId || defaultDossierId))
                const pendingTaches = (dossier?.taches ?? []).filter(t => t.statut !== 'done')
                if (!pendingTaches.length) return null
                return (
                  <div>
                    <label className="block text-xs font-medium text-dark-400 mb-1">Étape de procédure liée <span className="text-dark-600">(optionnel)</span></label>
                    <select value={form.workflowStepId} onChange={e => set('workflowStepId', e.target.value)} className="w-full input-field">
                      <option value="">— Aucune —</option>
                      {pendingTaches.map(t => (
                        <option key={t.id} value={t.id}>{t.titre}</option>
                      ))}
                    </select>
                  </div>
                )
              })()}

              {/* Catégorie couleur in tache mode (Point 11e) */}
              <div>
                <label className="block text-xs font-medium text-dark-400 mb-2">Catégorie couleur</label>
                <div className="flex flex-wrap gap-1.5">
                  {state.eventColors.map(c => (
                    <button key={c.id} type="button" onClick={() => set('colorId', c.id)}
                      className="px-2.5 py-1 rounded-full text-xs font-medium transition-all border"
                      style={{
                        backgroundColor: form.colorId === c.id ? c.hex + '35' : c.hex + '18',
                        color: c.hex,
                        borderColor: form.colorId === c.id ? c.hex + '80' : c.hex + '40',
                      }}>
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
            <button type="submit" className="btn-primary">Créer</button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}
