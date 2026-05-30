import { useState } from 'react'
import {
  GripVertical, Plus, Pencil, Trash2, Check, AlertTriangle,
  CheckSquare, Diamond, Users, Wand2, Bell, FileText, MessageCircle, Star,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import NumberInput from '../../components/NumberInput'
import AlertPills, { alertPillClass } from '../../components/AlertPills'

// ─── Config ───────────────────────────────────────────────────────────────────

const STEP_TYPES = [
  { id: 'tâche',  label: 'Tâche',  icon: CheckSquare, color: 'text-primary-400', bg: 'bg-primary-500/10 border-primary-500/20' },
  { id: 'jalon',  label: 'Jalon',  icon: Diamond,     color: 'text-purple-400',  bg: 'bg-purple-500/10 border-purple-500/20' },
  { id: 'séance', label: 'Séance', icon: Users,        color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
  { id: 'autre',  label: 'Autre',  icon: Wand2,        color: 'text-sky-400',     bg: 'bg-sky-500/10 border-sky-500/20' },
]


const CUSTOM_ICONS = [
  { id: 'Bell', icon: Bell, label: 'Cloche' },
  { id: 'FileText', icon: FileText, label: 'Document' },
  { id: 'MessageCircle', icon: MessageCircle, label: 'Message' },
  { id: 'Star', icon: Star, label: 'Étoile' },
]

const DOCUMENT_TEMPLATES = ['Accord de médiation', 'Procès-verbal de séance', 'Lettre de recevabilité', 'Notification d\'irrecevabilité', 'Proposition de solution', 'Rapport de médiation', 'Convention de médiation']

const CUSTOM_ICON_MAP = { Bell, FileText, MessageCircle, Star, Wand2 }

function typeConfig(typeId) {
  return STEP_TYPES.find(t => t.id === typeId) ?? STEP_TYPES[0]
}

// ─── Step form ────────────────────────────────────────────────────────────────

function StepForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial ?? {
    titre: '', description: '', type: 'tâche', obligatoire: false,
    facturable: false, delaiAuto: '', echeanceLegale: '', alertJours: [],
    documentTemplate: '', customIcon: null, customLabel: '',
  })
  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function handleSave() {
    if (!form.titre.trim()) return
    onSave({
      ...form,
      delaiAuto: form.delaiAuto !== '' && form.delaiAuto !== null && form.delaiAuto !== undefined
        ? Number(form.delaiAuto) : null,
      echeanceLegale: form.echeanceLegale !== '' && form.echeanceLegale !== null && form.echeanceLegale !== undefined
        ? Number(form.echeanceLegale) : null,
      documentTemplate: form.documentTemplate || null,
      customIcon: form.type === 'autre' ? (form.customIcon || null) : null,
      customLabel: form.type === 'autre' ? (form.customLabel || '') : '',
    })
  }

  const isJalon = form.type === 'jalon'
  const isAutre = form.type === 'autre'

  return (
    <div className="p-4 bg-dark-800 rounded-xl border border-primary-500/30 space-y-4">
      <div>
        <label className="block text-xs text-dark-400 mb-1">Intitulé de l'étape *</label>
        <input value={form.titre} onChange={e => setF('titre', e.target.value)} className="w-full input-field" placeholder="Ex : Entretien individuel Partie A" autoFocus />
      </div>

      <div>
        <label className="block text-xs text-dark-400 mb-1">Description / note</label>
        <input value={form.description} onChange={e => setF('description', e.target.value)} className="w-full input-field" placeholder="Informations complémentaires…" />
      </div>

      <div>
        <label className="block text-xs text-dark-400 mb-2">Type d'étape</label>
        <div className="grid grid-cols-4 gap-1.5">
          {STEP_TYPES.map(t => (
            <button key={t.id} type="button" onClick={() => setF('type', t.id)}
              className={`flex flex-col items-center gap-1 p-2 rounded-lg border text-xs font-medium transition-all ${form.type === t.id ? `${t.bg} ${t.color}` : 'border-dark-600 bg-dark-900 text-dark-500 hover:border-dark-500'}`}>
              <t.icon size={14} />{t.label}
            </button>
          ))}
        </div>
        </div>

      {isAutre && (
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

      {(isJalon || isAutre) ? (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-dark-400 mb-1">Délai légal max (jours)</label>
            <NumberInput value={form.echeanceLegale} onChange={v => setF('echeanceLegale', v)} className="w-full" placeholder="—" />
            <p className="text-xs text-dark-600 mt-1">Depuis la date d'ouverture du dossier</p>
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Délai auto après étape précédente</label>
            <NumberInput value={form.delaiAuto} onChange={v => setF('delaiAuto', v)} className="w-full" placeholder="—" />
            <p className="text-xs text-dark-600 mt-1">Calculé quand l'étape précédente est validée</p>
          </div>
        </div>
      ) : (
        <div>
          <label className="block text-xs text-dark-400 mb-1">Délai auto après étape précédente</label>
          <NumberInput value={form.delaiAuto} onChange={v => setF('delaiAuto', v)} className="w-full" placeholder="—" />
          <p className="text-xs text-dark-600 mt-1">Calculé quand l'étape précédente est validée</p>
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

// ─── Step row ─────────────────────────────────────────────────────────────────

function StepRow({ step, index, isDragging, isDragOver, onEdit, onDelete, onDragStart, onDragOver, onDrop, onDragEnd }) {
  const baseCfg = typeConfig(step.type)
  const cfg = (step.type === 'autre' && (step.customIcon || step.customLabel))
    ? { ...baseCfg, icon: CUSTOM_ICON_MAP[step.customIcon] ?? Wand2, label: step.customLabel || baseCfg.label }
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
        <GripVertical size={14} className="text-dark-600 cursor-grab active:cursor-grabbing" />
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
          {step.alertJours?.map(j => (
            <span key={j} className={`text-xs px-1.5 py-0.5 rounded border inline-flex items-center gap-0.5 ${alertPillClass(j)}`}>
              <AlertTriangle size={9} />J-{j}
            </span>
          ))}
          {step.echeanceLegale && (
            <span className="badge-red text-xs font-ref">{step.echeanceLegale}j légal</span>
          )}
          {step.delaiAuto && (
            <span className="badge-gray text-xs font-ref">+{step.delaiAuto}j auto</span>
          )}
          {step.documentTemplate && <span className="badge-gray text-xs"><FileText size={9} className="mr-0.5 inline" />{step.documentTemplate}</span>}
        </div>
        {step.description && <p className="text-xs text-dark-500 mt-0.5">{step.description}</p>}
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button onClick={onEdit} className="p-1.5 rounded-lg text-dark-500 hover:text-dark-200 hover:bg-dark-700 transition-colors">
          <Pencil size={13} />
        </button>
        <button onClick={onDelete} className="p-1.5 rounded-lg text-dark-500 hover:text-red-400 hover:bg-dark-700 transition-colors">
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function Workflows() {
  const { state, dispatch } = useApp()
  const [selectedType, setSelectedType] = useState(state.mediationTypes[0]?.name ?? '')
  const [addingStep, setAddingStep] = useState(false)
  const [editingStepId, setEditingStepId] = useState(null)
  const [dragIdx, setDragIdx] = useState(null)
  const [dragOverIdx, setDragOverIdx] = useState(null)

  const steps = state.workflows[selectedType] ?? []

  function handleReorder(from, to) {
    if (from === to) return
    const newSteps = [...steps]
    const [removed] = newSteps.splice(from, 1)
    newSteps.splice(to, 0, removed)
    dispatch({ type: 'UPDATE_WORKFLOW', typeName: selectedType, steps: newSteps })
  }

  function handleAddStep(stepData) {
    dispatch({ type: 'ADD_WORKFLOW_STEP', typeName: selectedType, step: { id: `step-${Date.now()}`, ...stepData } })
    setAddingStep(false)
  }

  function handleEditStep(stepId, stepData) {
    dispatch({ type: 'UPDATE_WORKFLOW_STEP', typeName: selectedType, stepId, changes: stepData })
    setEditingStepId(null)
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-white">Workflows</h2>
        <p className="text-xs text-dark-500 mt-0.5">Procédures modèles — appliquées automatiquement à la création d'un dossier.</p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {state.mediationTypes.map(t => (
          <button key={t.id} onClick={() => setSelectedType(t.name)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all border ${selectedType === t.name ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'bg-dark-800 text-dark-400 border-dark-700 hover:text-dark-200'}`}>
            {t.name}
            <span className="ml-2 text-xs font-ref text-dark-600">{(state.workflows[t.name] ?? []).length} étapes</span>
          </button>
        ))}
      </div>

      {selectedType ? (
        <div className="space-y-2">
          {steps.map((step, i) => (
            editingStepId === step.id ? (
              <StepForm key={step.id} initial={step} onSave={d => handleEditStep(step.id, d)} onCancel={() => setEditingStepId(null)} />
            ) : (
              <StepRow key={step.id} step={step} index={i}
                isDragging={dragIdx === i} isDragOver={dragOverIdx === i}
                onEdit={() => setEditingStepId(step.id)}
                onDelete={() => dispatch({ type: 'REMOVE_WORKFLOW_STEP', typeName: selectedType, stepId: step.id })}
                onDragStart={() => setDragIdx(i)}
                onDragOver={() => setDragOverIdx(i)}
                onDrop={() => { handleReorder(dragIdx, i); setDragIdx(null); setDragOverIdx(null) }}
                onDragEnd={() => { setDragIdx(null); setDragOverIdx(null) }}
              />
            )
          ))}

          {addingStep ? (
            <StepForm onSave={handleAddStep} onCancel={() => setAddingStep(false)} />
          ) : (
            <button onClick={() => setAddingStep(true)}
              className="w-full flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-dark-600 text-dark-500 hover:border-primary-500/40 hover:text-primary-400 transition-all text-sm">
              <Plus size={16} /> Ajouter une étape
            </button>
          )}

          {steps.length === 0 && !addingStep && (
            <p className="text-center py-6 text-dark-600 text-sm">Aucune étape configurée pour ce workflow.</p>
          )}
        </div>
      ) : (
        <p className="text-dark-600 text-sm">Sélectionnez un type de médiation.</p>
      )}
    </div>
  )
}
