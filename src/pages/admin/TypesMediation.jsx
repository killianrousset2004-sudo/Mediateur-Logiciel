import { useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Plus, Pencil, Trash2, Check, X, Tag, ChevronDown, ChevronUp,
  GripVertical, Diamond, CheckSquare, Users, Wand2, AlertTriangle, Euro, Info,
  Bell, FileText, MessageCircle, Star,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import ConfirmModal from '../../components/ConfirmModal'
import NumberInput from '../../components/NumberInput'
import AlertPills, { alertPillClass } from '../../components/AlertPills'

// ─── Workflow editor (inline) ─────────────────────────────────────────────────

const WORKFLOW_STEP_TYPES = [
  { id: 'tâche',  label: 'Tâche',  icon: CheckSquare, color: 'text-primary-400',  bg: 'bg-primary-500/10 border-primary-500/20' },
  { id: 'jalon',  label: 'Jalon',  icon: Diamond,     color: 'text-purple-400',   bg: 'bg-purple-500/10 border-purple-500/20' },
  { id: 'séance', label: 'Séance', icon: Users,        color: 'text-emerald-400',  bg: 'bg-emerald-500/10 border-emerald-500/20' },
  { id: 'autre',  label: 'Autre',  icon: Wand2,        color: 'text-sky-400',      bg: 'bg-sky-500/10 border-sky-500/20' },
]

function wfTypeCfg(typeId) {
  return WORKFLOW_STEP_TYPES.find(t => t.id === typeId) ?? WORKFLOW_STEP_TYPES[0]
}


const CUSTOM_ICONS = [
  { id: 'Bell', icon: Bell, label: 'Cloche' },
  { id: 'FileText', icon: FileText, label: 'Document' },
  { id: 'MessageCircle', icon: MessageCircle, label: 'Message' },
  { id: 'Star', icon: Star, label: 'Étoile' },
]

const DOCUMENT_TEMPLATES = ['Accord de médiation', 'Procès-verbal de séance', 'Lettre de recevabilité', 'Notification d\'irrecevabilité', 'Proposition de solution', 'Rapport de médiation', 'Convention de médiation']

function WfStepForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial ?? {
    titre: '', description: '', type: 'tâche', obligatoire: false,
    facturable: false, delaiAuto: '', echeanceLegale: '', alertJours: [],
    documentTemplate: '', customIcon: null, customLabel: '',
  })
  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }

  const isJalonOrAutre = form.type === 'jalon' || form.type === 'autre'
  const showAll = form.type === 'autre'

  function handleSave() {
    if (!form.titre.trim()) return
    onSave({
      ...form,
      delaiAuto: form.delaiAuto !== '' && form.delaiAuto !== null && form.delaiAuto !== undefined ? Number(form.delaiAuto) : null,
      echeanceLegale: form.echeanceLegale !== '' && form.echeanceLegale !== null && form.echeanceLegale !== undefined ? Number(form.echeanceLegale) : null,
      documentTemplate: form.documentTemplate || null,
      customIcon: form.type === 'autre' ? (form.customIcon || null) : null,
      customLabel: form.type === 'autre' ? (form.customLabel || '') : '',
    })
  }

  return (
    <div className="p-4 bg-dark-800 rounded-xl border border-primary-500/30 space-y-4">
      <div>
        <label className="block text-xs text-dark-400 mb-1">Intitulé *</label>
        <input value={form.titre} onChange={e => setF('titre', e.target.value)} className="w-full input-field" placeholder="Ex : Entretien individuel" autoFocus />
      </div>
      <div>
        <label className="block text-xs text-dark-400 mb-1">Description</label>
        <input value={form.description} onChange={e => setF('description', e.target.value)} className="w-full input-field" placeholder="Informations complémentaires…" />
      </div>
      <div>
        <label className="block text-xs text-dark-400 mb-2">Type</label>
        <div className="grid grid-cols-4 gap-1.5">
          {WORKFLOW_STEP_TYPES.map(t => (
            <button key={t.id} type="button" onClick={() => setF('type', t.id)}
              className={`flex flex-col items-center gap-1 p-2 rounded-lg border text-xs font-medium transition-all ${form.type === t.id ? `${t.bg} ${t.color}` : 'border-dark-600 bg-dark-900 text-dark-500 hover:border-dark-500'}`}>
              <t.icon size={14} />{t.label}
            </button>
          ))}
        </div>
      </div>

      {showAll && (
        <div className="space-y-3 p-3 bg-dark-900/60 rounded-lg border border-dark-700">
          <div>
            <label className="block text-xs text-dark-400 mb-2">Icône personnalisée</label>
            <div className="flex gap-2">
              {CUSTOM_ICONS.map(ci => (
                <button key={ci.id} type="button" onClick={() => setF('customIcon', form.customIcon === ci.id ? null : ci.id)}
                  className={`flex flex-col items-center gap-1 p-2 rounded-lg border text-xs transition-all ${form.customIcon === ci.id ? 'bg-sky-500/20 text-sky-300 border-sky-500/30' : 'border-dark-600 bg-dark-800 text-dark-500 hover:border-dark-500'}`}>
                  <ci.icon size={14} />{ci.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Libellé personnalisé</label>
            <input value={form.customLabel} onChange={e => setF('customLabel', e.target.value)} className="w-full input-field text-xs" placeholder="Ex : Recevabilité, Proposition…" />
          </div>
        </div>
      )}

      {isJalonOrAutre ? (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-dark-400 mb-1">Délai légal max (jours)</label>
            <NumberInput value={form.echeanceLegale} onChange={v => setF('echeanceLegale', v)} className="w-full" placeholder="—" />
            <p className="text-xs text-dark-600 mt-1">Depuis l'ouverture du dossier</p>
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Délai auto après étape précédente</label>
            <NumberInput value={form.delaiAuto} onChange={v => setF('delaiAuto', v)} className="w-full" placeholder="—" />
            <p className="text-xs text-dark-600 mt-1">Calculé à la validation de l'étape précédente</p>
          </div>
        </div>
      ) : (
        <div>
          <label className="block text-xs text-dark-400 mb-1">Délai auto après étape précédente</label>
          <NumberInput value={form.delaiAuto} onChange={v => setF('delaiAuto', v)} className="w-full" placeholder="—" />
        </div>
      )}

      <div>
        <label className="block text-xs text-dark-400 mb-2">Alertes</label>
        <AlertPills value={form.alertJours} onChange={v => setF('alertJours', v)} />
      </div>

      <div>
        <label className="block text-xs text-dark-400 mb-1">Document à générer <span className="text-dark-600">(optionnel)</span></label>
        <select value={form.documentTemplate || ''} onChange={e => setF('documentTemplate', e.target.value)}
          className="w-full input-field text-sm">
          <option value="">— Aucun —</option>
          {DOCUMENT_TEMPLATES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={form.obligatoire} onChange={e => setF('obligatoire', e.target.checked)} className="rounded" />
          <span className="text-xs text-dark-300">Obligatoire</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={form.facturable} onChange={e => setF('facturable', e.target.checked)} className="rounded" />
          <span className="text-xs text-dark-300">Facturable</span>
        </label>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="btn-secondary py-1.5 text-xs">Annuler</button>
        <button type="button" onClick={handleSave} className="btn-primary py-1.5 text-xs">
          <Check size={14} /> Enregistrer
        </button>
      </div>
    </div>
  )
}

function WfStepRow({ step, index, isDragging, isDragOver, onEdit, onDelete, onDragStart, onDragOver, onDrop, onDragEnd }) {
  const CUSTOM_ICON_MAP_ADMIN = { Bell, FileText, MessageCircle, Star, Wand2 }
  const baseCfg = wfTypeCfg(step.type)
  const cfg = (step.type === 'autre' && (step.customIcon || step.customLabel))
    ? { ...baseCfg, icon: CUSTOM_ICON_MAP_ADMIN[step.customIcon] ?? Wand2, label: step.customLabel || baseCfg.label }
    : baseCfg
  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={e => { e.preventDefault(); onDragOver() }}
      onDrop={e => { e.preventDefault(); onDrop() }}
      onDragEnd={onDragEnd}
      className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all group cursor-default ${isDragging ? 'opacity-40' : ''} ${isDragOver && !isDragging ? 'border-t-2 border-t-primary-500 border-dark-700 bg-dark-800' : 'border-dark-700 bg-dark-800 hover:border-dark-600'}`}
    >
      <div className="flex items-center gap-2 shrink-0 pt-0.5">
        <GripVertical size={14} className="text-dark-600 cursor-grab" />
        <span className="text-xs font-ref text-dark-600 w-4 text-center">{index + 1}</span>
      </div>
      <div className={`p-1.5 rounded-lg border shrink-0 ${cfg.bg}`}>
        <cfg.icon size={13} className={cfg.color} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-dark-100">{step.titre}</span>
          <span className={`text-xs px-1.5 py-0.5 rounded border ${cfg.bg} ${cfg.color}`}>{cfg.label}</span>
          {step.obligatoire && <span className="badge-gray text-xs">Obligatoire</span>}
          {step.facturable && <span className="badge-green text-xs">Facturable</span>}
          {step.echeanceLegale && <span className="badge-red text-xs font-ref">{step.echeanceLegale}j légal</span>}
          {step.delaiAuto && <span className="badge-gray text-xs font-ref">+{step.delaiAuto}j auto</span>}
          {step.alertJours?.map(j => (
            <span key={j} className={`text-xs px-1.5 py-0.5 rounded border inline-flex items-center gap-0.5 ${alertPillClass(j)}`}>
              <AlertTriangle size={9} />J-{j}
            </span>
          ))}
          {step.documentTemplate && <span className="badge-gray text-xs"><FileText size={9} className="mr-0.5 inline" />{step.documentTemplate}</span>}
        </div>
        {step.description && <p className="text-xs text-dark-500 mt-0.5">{step.description}</p>}
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button onClick={onEdit} className="p-1.5 rounded-lg text-dark-500 hover:text-dark-200 hover:bg-dark-700 transition-colors"><Pencil size={13} /></button>
        <button onClick={onDelete} className="p-1.5 rounded-lg text-dark-500 hover:text-red-400 hover:bg-dark-700 transition-colors"><Trash2 size={13} /></button>
      </div>
    </div>
  )
}

function WorkflowTab({ typeName }) {
  const { state, dispatch } = useApp()
  const [addingStep, setAddingStep] = useState(false)
  const [editingStepId, setEditingStepId] = useState(null)
  const [dragIdx, setDragIdx] = useState(null)
  const [dragOverIdx, setDragOverIdx] = useState(null)
  const steps = state.workflows[typeName] ?? []

  function handleReorder(from, to) {
    if (from === to) return
    const s = [...steps]; const [r] = s.splice(from, 1); s.splice(to, 0, r)
    dispatch({ type: 'UPDATE_WORKFLOW', typeName, steps: s })
  }

  function handleAddStep(data) {
    dispatch({ type: 'ADD_WORKFLOW_STEP', typeName, step: { id: `step-${Date.now()}`, ...data } })
    setAddingStep(false)
  }

  function handleEditStep(stepId, data) {
    dispatch({ type: 'UPDATE_WORKFLOW_STEP', typeName, stepId, changes: data })
    setEditingStepId(null)
  }

  return (
    <div className="space-y-2 pt-1">
      <p className="text-xs text-dark-500">Workflow modèle — appliqué automatiquement à l'ouverture d'un dossier de ce type.</p>
      {steps.map((step, i) => (
        editingStepId === step.id ? (
          <WfStepForm key={step.id} initial={step}
            onSave={d => handleEditStep(step.id, d)}
            onCancel={() => setEditingStepId(null)} />
        ) : (
          <WfStepRow key={step.id} step={step} index={i}
            isDragging={dragIdx === i} isDragOver={dragOverIdx === i}
            onEdit={() => setEditingStepId(step.id)}
            onDelete={() => dispatch({ type: 'REMOVE_WORKFLOW_STEP', typeName, stepId: step.id })}
            onDragStart={() => setDragIdx(i)}
            onDragOver={() => setDragOverIdx(i)}
            onDrop={() => { handleReorder(dragIdx, i); setDragIdx(null); setDragOverIdx(null) }}
            onDragEnd={() => { setDragIdx(null); setDragOverIdx(null) }}
          />
        )
      ))}
      {addingStep ? (
        <WfStepForm onSave={handleAddStep} onCancel={() => setAddingStep(false)} />
      ) : (
        <button onClick={() => setAddingStep(true)}
          className="w-full flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-dark-600 text-dark-500 hover:border-primary-500/40 hover:text-primary-400 transition-all text-sm">
          <Plus size={16} /> Ajouter une étape
        </button>
      )}
      {steps.length === 0 && !addingStep && (
        <p className="text-center py-4 text-dark-600 text-xs">Aucune étape configurée.</p>
      )}
    </div>
  )
}

// ─── Tarifs tab ───────────────────────────────────────────────────────────────

function TarifsTab({ typeName }) {
  const { state, dispatch } = useApp()
  const [form, setForm] = useState({ ...state.tarifs })
  const [dirty, setDirty] = useState(false)
  const [saved, setSaved] = useState(false)

  function setF(k, v) { setForm(f => ({ ...f, [k]: v })); setDirty(true); setSaved(false) }

  function handleSave() {
    dispatch({ type: 'UPDATE_TARIFS', changes: {
      ...form,
      familialeNiveau1: Number(form.familialeNiveau1),
      familialeNiveau2: Number(form.familialeNiveau2),
      nbPersonnesDefaut: Number(form.nbPersonnesDefaut),
      consommationHonoraires: Number(form.consommationHonoraires),
      tauxHoraire: Number(form.tauxHoraire),
    }})
    setDirty(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const isFamiliale = typeName.toLowerCase().includes('familiale')
  const isConsommation = typeName.toLowerCase().includes('consommation')

  return (
    <div className="space-y-4 pt-1">
      {isFamiliale && (
        <div className="space-y-4">
          <div className="flex items-start gap-2 p-3 bg-dark-800 rounded-lg border border-dark-700 text-xs text-dark-400">
            <Info size={14} className="text-primary-400 shrink-0 mt-0.5" />
            <p>Tarif par personne par séance. Deux niveaux selon les ressources des parties.</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-dark-300 mb-1">Niveau 1 — Revenus modestes (€/personne/séance)</label>
              <div className="relative">
                <Euro size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
                <input type="number" min="0" value={form.familialeNiveau1} onChange={e => setF('familialeNiveau1', e.target.value)} className="w-full input-field pl-8 font-ref" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-dark-300 mb-1">Niveau 2 — Revenus standards (€/personne/séance)</label>
              <div className="relative">
                <Euro size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
                <input type="number" min="0" value={form.familialeNiveau2} onChange={e => setF('familialeNiveau2', e.target.value)} className="w-full input-field pl-8 font-ref" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-dark-300 mb-1">Nb personnes par défaut</label>
              <input type="number" min="1" max="10" value={form.nbPersonnesDefaut} onChange={e => setF('nbPersonnesDefaut', e.target.value)} className="w-full input-field font-ref" />
            </div>
          </div>
          <div className="p-3 bg-dark-950 rounded-lg border border-dark-800">
            <p className="text-xs text-dark-500 mb-2 font-semibold">Simulation ({form.nbPersonnesDefaut} personnes, 3 séances)</p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex justify-between">
                <span className="text-dark-400">Niveau 1</span>
                <span className="font-ref text-emerald-400">{(form.familialeNiveau1 * form.nbPersonnesDefaut * 3).toLocaleString('fr-FR')} €</span>
              </div>
              <div className="flex justify-between">
                <span className="text-dark-400">Niveau 2</span>
                <span className="font-ref text-emerald-400">{(form.familialeNiveau2 * form.nbPersonnesDefaut * 3).toLocaleString('fr-FR')} €</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {isConsommation && (
        <div className="space-y-4">
          <div className="flex items-start gap-2 p-3 bg-dark-800 rounded-lg border border-dark-700 text-xs text-dark-400">
            <Info size={14} className="text-orange-400 shrink-0 mt-0.5" />
            <p>La médiation consommation est <strong className="text-dark-200">gratuite pour le consommateur</strong>. Les honoraires sont pris en charge par le professionnel.</p>
          </div>
          <div>
            <label className="block text-xs font-medium text-dark-300 mb-1">Honoraires au professionnel (€, montant libre)</label>
            <div className="relative">
              <Euro size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
              <input type="number" min="0" value={form.consommationHonoraires} onChange={e => setF('consommationHonoraires', e.target.value)} className="w-full input-field pl-8 font-ref" />
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-dark-300 mb-1">Taux horaire (€/heure)</label>
          <div className="relative max-w-48">
            <Euro size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
            <input type="number" min="0" value={form.tauxHoraire ?? 120} onChange={e => setF('tauxHoraire', e.target.value)} className="w-full input-field pl-8 font-ref" />
          </div>
        </div>
      </div>

      {dirty && (
        <div className="flex justify-end pt-1">
          <button onClick={handleSave}
            className={`btn-primary transition-all ${saved ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-600' : ''}`}>
            {saved ? <><Check size={15} /> Enregistré ✓</> : 'Enregistrer les tarifs'}
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Sous-types ───────────────────────────────────────────────────────────────

function SousTypesSection({ typeName, sousTypes, dispatch }) {
  const [adding, setAdding] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [editingIdx, setEditingIdx] = useState(null)
  const [editLabel, setEditLabel] = useState('')
  const list = sousTypes ?? []

  function handleAdd() {
    if (!newLabel.trim()) return
    dispatch({ type: 'UPDATE_SOUS_TYPES', changes: { [typeName]: [...list, newLabel.trim()] } })
    setNewLabel(''); setAdding(false)
  }

  function handleDelete(idx) {
    dispatch({ type: 'UPDATE_SOUS_TYPES', changes: { [typeName]: list.filter((_, i) => i !== idx) } })
  }

  function handleSaveEdit(idx) {
    if (!editLabel.trim()) return
    dispatch({ type: 'UPDATE_SOUS_TYPES', changes: { [typeName]: list.map((v, i) => i === idx ? editLabel.trim() : v) } })
    setEditingIdx(null)
  }

  return (
    <div className="mt-3 space-y-1.5">
      <p className="text-xs font-medium text-dark-400 flex items-center gap-1.5"><Tag size={11} /> Sous-types</p>
      {list.map((label, idx) => (
        editingIdx === idx ? (
          <div key={idx} className="flex items-center gap-1.5 p-1.5 bg-dark-700 rounded-lg border border-primary-500/30">
            <input value={editLabel} onChange={e => setEditLabel(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSaveEdit(idx); if (e.key === 'Escape') setEditingIdx(null) }}
              className="flex-1 bg-transparent text-xs text-dark-100 outline-none" autoFocus />
            <button onClick={() => handleSaveEdit(idx)} className="text-emerald-400 hover:text-emerald-300 p-0.5"><Check size={12} /></button>
            <button onClick={() => setEditingIdx(null)} className="text-dark-500 hover:text-dark-300 p-0.5"><X size={12} /></button>
          </div>
        ) : (
          <div key={idx} className="flex items-center gap-2 px-2 py-1 rounded-lg bg-dark-900/50 group hover:bg-dark-700/50 transition-colors">
            <span className="w-1 h-1 rounded-full bg-dark-600 shrink-0" />
            <span className="flex-1 text-xs text-dark-400">{label}</span>
            <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => { setEditingIdx(idx); setEditLabel(label) }} className="p-0.5 text-dark-600 hover:text-primary-400"><Pencil size={11} /></button>
              <button onClick={() => handleDelete(idx)} className="p-0.5 text-dark-600 hover:text-red-400"><Trash2 size={11} /></button>
            </div>
          </div>
        )
      ))}
      {adding ? (
        <div className="flex items-center gap-1.5 p-1.5 bg-dark-700 rounded-lg border border-primary-500/30">
          <input value={newLabel} onChange={e => setNewLabel(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') setAdding(false) }}
            placeholder="Nouveau sous-type…" className="flex-1 bg-transparent text-xs text-dark-100 outline-none placeholder-dark-600" autoFocus />
          <button onClick={handleAdd} className="text-emerald-400 hover:text-emerald-300 p-0.5"><Check size={12} /></button>
          <button onClick={() => setAdding(false)} className="text-dark-500 hover:text-dark-300 p-0.5"><X size={12} /></button>
        </div>
      ) : (
        <button onClick={() => setAdding(true)} className="flex items-center gap-1.5 text-xs text-dark-600 hover:text-primary-400 transition-colors px-2 py-1">
          <Plus size={11} /> Ajouter un sous-type
        </button>
      )}
    </div>
  )
}

// ─── Type card ────────────────────────────────────────────────────────────────

const TYPE_TABS = ['Sous-types', 'Workflow', 'Tarifs']

const BADGE_OPTIONS = [
  { badge: 'badge-blue',   color: '#3309ff', label: 'Bleu' },
  { badge: 'badge-purple', color: '#a855f7', label: 'Violet' },
  { badge: 'badge-orange', color: '#f59e0b', label: 'Orange' },
  { badge: 'badge-green',  color: '#10b981', label: 'Vert' },
  { badge: 'badge-red',    color: '#ef4444', label: 'Rouge' },
  { badge: 'badge-gray',   color: '#64748b', label: 'Gris' },
]

function TypeCard({ type, sousTypes, onEdit, onDelete, dispatch }) {
  const [expanded, setExpanded] = useState(false)
  const [activeTab, setActiveTab] = useState('Infos')

  return (
    <div className="bg-dark-800 rounded-xl border border-dark-700 overflow-hidden group hover:border-dark-600 transition-colors">
      {/* Header row */}
      <div className="flex items-center gap-4 p-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-white">{type.name}</span>
            <span className="badge-gray text-xs">{type.name}</span>
          </div>
          {type.description && <p className="text-xs text-dark-500 mt-0.5">{type.description}</p>}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => onEdit(type)} className="p-1.5 rounded-lg text-dark-500 hover:text-dark-200 hover:bg-dark-700 opacity-0 group-hover:opacity-100 transition-all">
            <Pencil size={14} />
          </button>
          <button onClick={() => onDelete(type.id)} className="p-1.5 rounded-lg text-dark-500 hover:text-red-400 hover:bg-dark-700 opacity-0 group-hover:opacity-100 transition-all">
            <Trash2 size={14} />
          </button>
          <button onClick={() => setExpanded(e => !e)}
            className="p-1.5 rounded-lg text-dark-500 hover:text-dark-200 hover:bg-dark-700 transition-colors ml-1">
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* Expanded tabs */}
      {expanded && (
        <div className="border-t border-dark-700">
          <div className="flex gap-0 border-b border-dark-700 px-4">
            {TYPE_TABS.map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors -mb-px ${activeTab === tab ? 'border-primary-500 text-primary-300' : 'border-transparent text-dark-500 hover:text-dark-300'}`}>
                {tab}
              </button>
            ))}
          </div>
          <div className="p-4">
            {activeTab === 'Sous-types' && (
              <div className="space-y-3">
                {type.description ? (
                  <p className="text-xs text-dark-400">{type.description}</p>
                ) : (
                  <p className="text-xs text-dark-600 italic">Aucune description.</p>
                )}
                <SousTypesSection typeName={type.name} sousTypes={sousTypes} dispatch={dispatch} />
              </div>
            )}
            {activeTab === 'Workflow' && <WorkflowTab typeName={type.name} />}
            {activeTab === 'Tarifs' && <TarifsTab typeName={type.name} />}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── New Type Modal ───────────────────────────────────────────────────────────

function NewTypeModal({ onClose, dispatch }) {
  const [tab, setTab] = useState('Sous-types')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [badge, setBadge] = useState('badge-blue')
  const [sousTypesList, setSousTypesList] = useState([])
  const [stDraft, setStDraft] = useState('')
  const [steps, setSteps] = useState([])
  const [addingStep, setAddingStep] = useState(false)
  const [editingStepIdx, setEditingStepIdx] = useState(null)
  const [nameError, setNameError] = useState(false)

  function addSousType() {
    if (!stDraft.trim()) return
    setSousTypesList(p => [...p, stDraft.trim()])
    setStDraft('')
  }

  function handleCreate() {
    if (!name.trim()) { setNameError(true); setTab('Sous-types'); return }
    const typeName = name.trim()
    const selectedBadge = BADGE_OPTIONS.find(b => b.badge === badge)
    dispatch({ type: 'ADD_MEDIATION_TYPE', mediationType: { id: `type-${Date.now()}`, name: typeName, description, color: selectedBadge?.color ?? '#3309ff', badge } })
    if (steps.length > 0) dispatch({ type: 'UPDATE_WORKFLOW', typeName, steps })
    if (sousTypesList.length > 0) dispatch({ type: 'UPDATE_SOUS_TYPES', changes: { [typeName]: sousTypesList } })
    onClose()
  }

  const MODAL_TABS = ['Sous-types', 'Workflow', 'Tarifs']

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl w-full max-w-2xl mx-4 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-800 shrink-0">
          <h2 className="text-sm font-semibold text-white">Nouveau type de médiation</h2>
          <button onClick={onClose} className="text-dark-500 hover:text-dark-200"><X size={18} /></button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-dark-800 px-6 shrink-0">
          {MODAL_TABS.map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2.5 text-xs font-medium border-b-2 -mb-px transition-colors ${tab === t ? 'border-primary-500 text-primary-300' : 'border-transparent text-dark-500 hover:text-dark-300'}`}>
              {t}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {tab === 'Sous-types' && (
            <>
              <div>
                <label className="block text-xs text-dark-400 mb-1">Nom du type *</label>
                <input value={name} onChange={e => { setName(e.target.value); setNameError(false) }}
                  className={`w-full input-field ${nameError ? 'border-red-500/50' : ''}`}
                  placeholder="Ex : Médiation commerciale" autoFocus />
                {nameError && <p className="text-xs text-red-400 mt-1">Le nom est requis</p>}
              </div>
              <div>
                <label className="block text-xs text-dark-400 mb-1">Description</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)}
                  rows={2} className="w-full input-field resize-none"
                  placeholder="Description courte du type de médiation…" />
              </div>
              <div>
                <label className="block text-xs text-dark-400 mb-2">Couleur du badge</label>
                <div className="flex gap-2 flex-wrap">
                  {BADGE_OPTIONS.map(b => (
                    <button key={b.badge} type="button" onClick={() => setBadge(b.badge)}
                      className={`px-3 py-1 rounded-full text-xs border transition-all ${b.badge} ${badge === b.badge ? 'ring-2 ring-white/30' : 'opacity-60 hover:opacity-100'}`}>
                      {b.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-dark-600 mt-1">Aperçu : <span className={badge}>{name || 'Mon type'}</span></p>
              </div>
              <div>
                <label className="block text-xs text-dark-400 mb-2">Sous-types</label>
                <div className="space-y-1 mb-2">
                  {sousTypesList.map((st, i) => (
                    <div key={i} className="flex items-center gap-2 px-2.5 py-1.5 bg-dark-800 rounded-lg border border-dark-700">
                      <span className="flex-1 text-xs text-dark-300">{st}</span>
                      <button type="button" onClick={() => setSousTypesList(p => p.filter((_, j) => j !== i))}
                        className="text-dark-600 hover:text-red-400 transition-colors"><X size={11} /></button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input value={stDraft} onChange={e => setStDraft(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSousType() } }}
                    placeholder="Ajouter un sous-type…" className="flex-1 input-field text-xs" />
                  <button type="button" onClick={addSousType}
                    className="px-3 py-1.5 bg-dark-700 border border-dark-600 rounded-lg text-dark-400 hover:text-white transition-colors text-xs">
                    <Plus size={13} />
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === 'Workflow' && (
            <div className="space-y-2">
              <p className="text-xs text-dark-500">Workflow modèle — appliqué automatiquement à l'ouverture d'un dossier de ce type.</p>
              {steps.map((step, i) => (
                editingStepIdx === i ? (
                  <WfStepForm key={i} initial={step}
                    onSave={d => { setSteps(p => p.map((s, j) => j === i ? { ...s, ...d } : s)); setEditingStepIdx(null) }}
                    onCancel={() => setEditingStepIdx(null)} />
                ) : (
                  <WfStepRow key={i} step={step} index={i} isDragging={false} isDragOver={false}
                    onEdit={() => setEditingStepIdx(i)}
                    onDelete={() => setSteps(p => p.filter((_, j) => j !== i))}
                    onDragStart={() => {}} onDragOver={() => {}} onDrop={() => {}} onDragEnd={() => {}} />
                )
              ))}
              {addingStep ? (
                <WfStepForm
                  onSave={d => { setSteps(p => [...p, { id: `step-new-${Date.now()}`, ...d }]); setAddingStep(false) }}
                  onCancel={() => setAddingStep(false)} />
              ) : (
                <button type="button" onClick={() => setAddingStep(true)}
                  className="w-full flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-dark-600 text-dark-500 hover:border-primary-500/40 hover:text-primary-400 transition-all text-sm">
                  <Plus size={16} /> Ajouter une étape
                </button>
              )}
              {steps.length === 0 && !addingStep && (
                <p className="text-center py-4 text-dark-600 text-xs">Aucune étape. Vous pourrez en ajouter après la création.</p>
              )}
            </div>
          )}

          {tab === 'Tarifs' && (
            <div className="space-y-3">
              <div className="flex items-start gap-2 p-3 bg-dark-800 rounded-lg border border-dark-700 text-xs text-dark-400">
                <Info size={14} className="text-primary-400 shrink-0 mt-0.5" />
                <p>Les tarifs sont partagés entre tous les types. Vous pourrez les configurer dans l'onglet Tarifs une fois le type créé.</p>
              </div>
              <TarifsTab typeName={name || '(nouveau)'} />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-dark-800 shrink-0">
          <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
          <button type="button" onClick={handleCreate} className="btn-primary">
            <Check size={15} /> Créer le type
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const emptyForm = { name: '', description: '' }

export default function TypesMediation() {
  const { state, dispatch } = useApp()
  const [showNewModal, setShowNewModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState(emptyForm)
  const [showEditForm, setShowEditForm] = useState(false)
  const [confirmState, setConfirmState] = useState(null)

  function handleEdit(type) {
    setEditingId(type.id)
    setEditForm({ name: type.name, description: type.description ?? '' })
    setShowEditForm(true)
  }

  function handleDelete(id) {
    setConfirmState({
      title: 'Supprimer ce type de médiation ?',
      warning: 'Cette action est irréversible. Les dossiers de ce type ne seront plus associés à un type valide.',
      confirmLabel: 'Supprimer',
      onConfirm: () => dispatch({ type: 'DELETE_MEDIATION_TYPE', id }),
    })
  }

  function handleSaveEdit() {
    if (!editForm.name.trim()) return
    dispatch({ type: 'UPDATE_MEDIATION_TYPE', id: editingId, changes: editForm })
    setEditForm(emptyForm); setEditingId(null); setShowEditForm(false)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Types de médiation</h2>
          <p className="text-xs text-dark-500 mt-0.5">Chaque type possède ses propres sous-types, workflow modèle et tarifs.</p>
        </div>
        <button onClick={() => setShowNewModal(true)} className="btn-primary">
          <Plus size={16} /> Ajouter un type
        </button>
      </div>

      {showEditForm && (
        <div className="card space-y-4">
          <h3 className="text-sm font-semibold text-white">Modifier le type</h3>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Nom du type</label>
            <input value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} className="w-full input-field" autoFocus />
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Description</label>
            <textarea value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} rows={2} className="w-full input-field resize-none" placeholder="Description courte…" />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => { setShowEditForm(false); setEditingId(null) }} className="btn-secondary">Annuler</button>
            <button type="button" onClick={handleSaveEdit} className="btn-primary">
              <Check size={15} /> Enregistrer
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {state.mediationTypes.map(type => (
          <TypeCard
            key={type.id}
            type={type}
            sousTypes={state.sousTypes?.[type.name]}
            onEdit={handleEdit}
            onDelete={handleDelete}
            dispatch={dispatch}
          />
        ))}
        {state.mediationTypes.length === 0 && (
          <div className="text-center py-12 text-dark-600">
            <p className="text-sm">Aucun type de médiation configuré.</p>
          </div>
        )}
      </div>

      {showNewModal && <NewTypeModal onClose={() => setShowNewModal(false)} dispatch={dispatch} />}
      {confirmState && <ConfirmModal {...confirmState} onClose={() => setConfirmState(null)} />}
    </div>
  )
}
