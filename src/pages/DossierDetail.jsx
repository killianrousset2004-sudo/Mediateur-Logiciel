import { useState, useRef, useEffect } from 'react'
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom'
import { createPortal } from 'react-dom'
import {
  ChevronLeft, ChevronRight, Plus, X, Check, MapPin, Clock, Archive, ArchiveRestore,
  User, Mail, Phone, Home, AlertTriangle, FileText, Trash2,
  CheckSquare, Diamond, Bell, Users, MessageCircle, ChevronDown, ChevronUp,
  Minus, Pencil, Send, Download, MessageSquare, StickyNote, RotateCcw,
  BookUser, Search, CalendarDays, Copy, Calendar, Wand2, Star, GripVertical,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import EditableBadge, { STATUS_OPTIONS, STATUS_BADGE } from '../components/EditableBadge'
import { useTypeConfig } from '../context/AppContext'
import { generateInvoiceDocx } from '../utils/docx'
import { generateTasksFromWorkflow } from '../utils/tasks'
import DocumentModal from '../components/DocumentModal'
import AlertPills from '../components/AlertPills'
import ConfirmModal from '../components/ConfirmModal'
import NewEventModal from '../components/NewEventModal'
import DateInput from '../components/DateInput'
import NumberInput from '../components/NumberInput'
import { MonthView, WeekView, getWeekStart, MONTHS as AGENDA_MONTHS } from '../pages/Agenda'

const ROLES = ['Partie A', 'Partie B', 'Avocat', 'Tribunal', 'Généalogiste', 'Consommateur', 'Professionnel']

// ─── Donut chart (mini) ───────────────────────────────────────────────────────

function MiniDonut({ segments, size = 120 }) {
  const cx = size / 2, cy = size / 2, r = size * 0.40, inner = size * 0.28
  const total = segments.reduce((s, d) => s + d.value, 0)

  if (total === 0) return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      <circle cx={cx} cy={cy} r={(r + inner) / 2} fill="none" stroke="#334155" strokeWidth={r - inner} />
      <text x={cx} y={cy - 4} textAnchor="middle" fill="#475569" fontSize={11} fontWeight="600">0</text>
      <text x={cx} y={cy + 9} textAnchor="middle" fill="#475569" fontSize={8.5}>€ total</text>
    </svg>
  )

  const nonZero = segments.filter(s => s.value > 0)

  let paths = []
  if (nonZero.length > 1) {
    let angle = -Math.PI / 2
    paths = nonZero.map((seg, i) => {
      const a = (seg.value / total) * 2 * Math.PI
      const start = angle, end = angle + a
      angle = end
      const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start)
      const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end)
      const ix1 = cx + inner * Math.cos(end), iy1 = cy + inner * Math.sin(end)
      const ix2 = cx + inner * Math.cos(start), iy2 = cy + inner * Math.sin(start)
      const large = a > Math.PI ? 1 : 0
      return { ...seg, i, d: `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${inner} ${inner} 0 ${large} 0 ${ix2} ${iy2} Z` }
    })
  }

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      {nonZero.length === 1 ? (
        <circle cx={cx} cy={cy} r={(r + inner) / 2} fill="none" stroke={nonZero[0].color} strokeWidth={r - inner} opacity={0.9} />
      ) : (
        paths.map(p => <path key={p.i} d={p.d} fill={p.color} opacity={0.9} />)
      )}
      <text x={cx} y={cy - 4} textAnchor="middle" fill="white" fontSize={11} fontWeight="600">
        {total.toLocaleString('fr-FR')}
      </text>
      <text x={cx} y={cy + 9} textAnchor="middle" fill="#64748b" fontSize={8.5}>€ total</text>
    </svg>
  )
}

const STEP_TYPES = [
  { id: 'tâche',      label: 'Tâche',      icon: CheckSquare,  color: 'text-dark-300',    bg: 'bg-dark-700/50 border-dark-600' },
  { id: 'événement',  label: 'Événement',  icon: CalendarDays, color: 'text-blue-400',    bg: 'bg-blue-500/10 border-blue-500/20' },
  { id: 'jalon',      label: 'Jalon',      icon: Diamond,      color: 'text-purple-400',  bg: 'bg-purple-500/10 border-purple-500/20' },
  { id: 'séance',     label: 'Séance',     icon: Users,         color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
  { id: 'notification', label: 'Notification', icon: Bell,     color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/20' },
  { id: 'entretien',  label: 'Entretien',  icon: MessageCircle, color: 'text-teal-400',   bg: 'bg-teal-500/10 border-teal-500/20' },
  { id: 'autre',      label: 'Autre',      icon: Wand2,         color: 'text-sky-400',    bg: 'bg-sky-500/10 border-sky-500/20' },
]

const ADD_STEP_TYPES = [
  { id: 'tâche',  label: 'Tâche',  icon: CheckSquare, color: 'text-dark-300',   bg: 'bg-dark-700/50 border-dark-600' },
  { id: 'jalon',  label: 'Jalon',  icon: Diamond,     color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
  { id: 'séance', label: 'Séance', icon: Users,        color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
  { id: 'autre',  label: 'Autre',  icon: Wand2,        color: 'text-sky-400',    bg: 'bg-sky-500/10 border-sky-500/20' },
]

const NOTE_GROUPS = ['Observations séance', 'Points importants', 'À suivre']

const EMAIL_TEMPLATES = {
  convocation: {
    label: 'Convocation à entretien',
    objet: (d) => `Convocation à entretien de médiation — ${d.id}`,
    corps: (d) => `Madame, Monsieur,\n\nNous vous convoquons à un entretien individuel de médiation dans le cadre du dossier ${d.id} (${d.parties}).\n\nMerci de nous contacter pour confirmer votre disponibilité.\n\nCordialement,\n${d.mediateur}`,
  },
  recevabilite: {
    label: 'Notification de recevabilité',
    objet: (d) => `Notification de recevabilité — ${d.id}`,
    corps: (d) => `Madame, Monsieur,\n\nNous avons bien reçu votre saisine relative au dossier ${d.id}.\n\nAprès examen, nous vous informons que votre demande est recevable. La procédure de médiation peut débuter.\n\nCordialement,\n${d.mediateur}`,
  },
  proposition: {
    label: 'Proposition de solution',
    objet: (d) => `Proposition de solution — ${d.id}`,
    corps: (d) => `Madame, Monsieur,\n\nSuite à l'instruction du dossier ${d.id}, nous vous adressons notre proposition de solution.\n\nVous disposez de 15 jours pour accepter ou refuser cette proposition. Le silence vaut refus.\n\nCordialement,\n${d.mediateur}`,
  },
  irrecevabilite: {
    label: "Notification d'irrecevabilité",
    objet: (d) => `Notification d'irrecevabilité — ${d.id}`,
    corps: (d) => `Madame, Monsieur,\n\nNous avons bien reçu votre saisine relative au dossier ${d.id}.\n\nAprès examen, nous sommes dans l'obligation de vous informer que votre demande ne peut être instruite par notre service de médiation.\n\nCordialement,\n${d.mediateur}`,
  },
  tribunal: {
    label: 'Notification tribunal',
    objet: (d) => `Notification tribunal — ${d.id}`,
    corps: (d) => `Madame, Monsieur le Juge,\n\nNous vous informons de l'avancement de la procédure de médiation dans le dossier ${d.id} (${d.parties}).\n\nCordialement,\n${d.mediateur}`,
  },
}

function typeConfig(typeId) {
  return STEP_TYPES.find(t => t.id === typeId) ?? STEP_TYPES[0]
}

const TYPE_COLOR_IDS = { 'tâche': 1, 'événement': 3, 'jalon': 4, 'notification': 3, 'séance': 2, 'entretien': 3 }

function computeDateConstraints(tache, allTaches) {
  const myIndex = allTaches.findIndex(t => t.id === tache.id)
  let minDate = null
  for (let i = myIndex - 1; i >= 0; i--) {
    if (allTaches[i].echeance) { minDate = allTaches[i].echeance; break }
  }
  let maxDate = null
  for (let i = myIndex + 1; i < allTaches.length; i++) {
    if (allTaches[i].echeance) { maxDate = allTaches[i].echeance; break }
  }
  return { minDate, maxDate }
}

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatDateLong(iso) {
  if (!iso) return null
  return new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
}

// ─── Mini calendar picker ─────────────────────────────────────────────────────

const MONTHS_FR_LONG = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre']
const DAYS_FR_SHORT = ['L','M','M','J','V','S','D']

function MiniCalendarPicker({ anchorRect, value, min, max, onChange, onClose }) {
  const initDate = value ? new Date(value + 'T12:00:00') : new Date()
  const [viewYear, setViewYear] = useState(initDate.getFullYear())
  const [viewMonth, setViewMonth] = useState(initDate.getMonth())
  const today = new Date().toISOString().slice(0, 10)

  const firstDow = new Date(viewYear, viewMonth, 1).getDay()
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  const offset = (firstDow + 6) % 7
  const cells = []
  for (let i = 0; i < offset; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)

  function ds(d) {
    return `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  }
  function isDisabled(d) {
    const s = ds(d)
    if (min && s < min) return true
    if (max && s > max) return true
    return false
  }
  function prevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1) }
    else setViewMonth(m => m - 1)
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1) }
    else setViewMonth(m => m + 1)
  }

  const top = anchorRect ? Math.min(anchorRect.bottom + 6, window.innerHeight - 280) : 200
  const left = anchorRect ? Math.min(anchorRect.left, window.innerWidth - 252) : 100

  return createPortal(
    <div className="fixed inset-0 z-[80]" onMouseDown={onClose}>
      <div
        className="absolute bg-dark-900 border border-dark-700 rounded-xl shadow-2xl p-3 w-60"
        style={{ top, left }}
        onMouseDown={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-2">
          <button onClick={prevMonth} className="p-1 rounded hover:bg-dark-800 text-dark-400 hover:text-dark-100 transition-colors">
            <ChevronLeft size={14} />
          </button>
          <span className="text-xs font-semibold text-dark-200">{MONTHS_FR_LONG[viewMonth]} {viewYear}</span>
          <button onClick={nextMonth} className="p-1 rounded hover:bg-dark-800 text-dark-400 hover:text-dark-100 transition-colors">
            <ChevronRight size={14} />
          </button>
        </div>
        <div className="grid grid-cols-7 mb-1">
          {DAYS_FR_SHORT.map((d, i) => (
            <div key={i} className="text-center text-xs text-dark-600 py-0.5">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-px">
          {cells.map((day, i) => {
            if (!day) return <div key={i} className="w-8 h-8" />
            const dateStr = ds(day)
            const isSelected = value === dateStr
            const isTdy = dateStr === today
            const disabled = isDisabled(day)
            return (
              <button key={i} onClick={() => !disabled && (onChange(dateStr), onClose())} disabled={disabled}
                className={`w-8 h-8 rounded-lg text-xs font-medium transition-all ${
                  isSelected ? 'bg-primary-500 text-white' :
                  isTdy ? 'bg-dark-700 text-primary-300 font-bold' :
                  disabled ? 'text-dark-800 cursor-not-allowed' :
                  'text-dark-300 hover:bg-dark-700 hover:text-white'
                }`}>
                {day}
              </button>
            )
          })}
        </div>
        {value && (
          <button onClick={() => { onChange(null); onClose() }}
            className="mt-2 w-full text-center text-xs text-dark-600 hover:text-red-400 transition-colors py-1 border-t border-dark-800">
            Effacer la date
          </button>
        )}
      </div>
    </div>,
    document.body
  )
}

function daysUntil(iso) {
  if (!iso) return null
  return Math.ceil((new Date(iso) - Date.now()) / 86400000)
}

function urgencyClass(days) {
  if (days === null) return 'badge-gray'
  if (days < 0) return 'badge-red'
  if (days < 7) return 'badge-red'
  if (days < 30) return 'badge-orange'
  return 'badge-green'
}

function alertBadgeClass(days) {
  if (days <= 2) return 'badge-red'
  if (days <= 5) return 'badge-orange'
  if (days <= 9) return 'text-orange-200 bg-orange-300/10 border-orange-200/25 text-xs px-1.5 py-0.5 rounded border inline-flex items-center gap-0.5'
  return 'text-amber-300 bg-amber-500/15 border-amber-500/25 text-xs px-1.5 py-0.5 rounded border inline-flex items-center gap-0.5'
}

function dateColorClass(iso) {
  if (!iso) return 'text-dark-600'
  const today = new Date().toISOString().slice(0, 10)
  if (iso < today) return 'text-dark-300'
  if (iso === today) return 'text-orange-400'
  return 'text-dark-400'
}

function getCurrentAlert(tache) {
  if (!tache.echeance || !tache.alertJours?.length || tache.statut === 'done') return null
  const days = daysUntil(tache.echeance)
  if (days === null || days < 0) return null
  if (tache.alertJours.includes(days)) return days
  return null
}

const CUSTOM_ICON_MAP = { Bell, FileText, MessageCircle, Star, Wand2 }

function typeConfigWithCustom(tache) {
  const base = STEP_TYPES.find(t => t.id === tache.type) ?? STEP_TYPES[0]
  if (tache.type === 'autre' && (tache.customIcon || tache.customLabel)) {
    return {
      ...base,
      icon: CUSTOM_ICON_MAP[tache.customIcon] ?? Wand2,
      label: tache.customLabel || 'Autre',
    }
  }
  return base
}

// ─── Tache detail panel ───────────────────────────────────────────────────────

function TacheDetailPanel({ tache, dossier, allTaches, dispatch, onClose }) {
  const { state } = useApp()
  const [panelTab, setPanelTab] = useState('detail')
  const initialEcheance = useRef(tache.echeance)
  const initialLinkedEventId = useRef(tache.linkedEventId)
  const [form, setForm] = useState({
    statut: tache.statut,
    echeance: tache.echeance || '',
    heure: tache.heure || '',
    lieu: tache.lieu || '',
    resultat: tache.resultat || '',
    notes: tache.notes || '',
  })
  const [dateError, setDateError] = useState(null)
  const [showDocModal, setShowDocModal] = useState(false)
  const cfg = typeConfigWithCustom(tache)
  const { minDate, maxDate } = computeDateConstraints(tache, allTaches)
  const isReadOnly = form.statut === 'done'
  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function handleDateChange(v) {
    if (!v) { setDateError(null); setF('echeance', ''); return }
    if (minDate && maxDate && (v < minDate || v > maxDate)) {
      setDateError(`La date doit être entre ${formatDate(minDate)} et ${formatDate(maxDate)}`); setF('echeance', v); return
    }
    if (minDate && !maxDate && v < minDate) { setDateError(`La date doit être après le ${formatDate(minDate)}`); setF('echeance', v); return }
    if (maxDate && !minDate && v > maxDate) { setDateError(`La date doit être avant le ${formatDate(maxDate)}`); setF('echeance', v); return }
    setDateError(null)
    setF('echeance', v)
  }

  function handleSave() {
    const wasNotDone = tache.statut !== 'done'
    const isNowDone = form.statut === 'done'
    const myIndex = allTaches.findIndex(t => t.id === tache.id)
    const newDate = form.echeance || null
    const oldDate = initialEcheance.current || null
    const today = new Date().toISOString().slice(0, 10)

    const nextTache = allTaches[myIndex + 1]

    // On validation: use min(planned date, today) — keep past dates, clamp future dates to today
    const actualDate = (isNowDone && wasNotDone)
      ? (newDate && newDate < today ? newDate : today)
      : newDate

    dispatch({ type: 'UPDATE_TACHE', dossierId: dossier.id, tacheId: tache.id, changes: {
      statut: form.statut,
      echeance: actualDate,
      heure: form.heure || null,
      lieu: form.lieu || null,
      resultat: form.resultat || null,
      notes: form.notes,
    }})

    // Cascade date recalculation for subsequent steps with delaiAuto
    if (actualDate && actualDate !== oldDate) {
      dispatch({ type: 'CASCADE_TACHE_DATES', dossierId: dossier.id, tacheId: tache.id, newDate: actualDate })
    }

    // Agenda sync — use actualDate; force sync for séance on validation
    const linkedId = initialLinkedEventId.current
    const isSeanceValidation = isNowDone && wasNotDone && tache.type === 'séance'
    const shouldSync = actualDate !== oldDate
      || (actualDate && (form.heure !== (tache.heure || '') || form.lieu !== (tache.lieu || '')))
      || isSeanceValidation
    if (shouldSync) {
      if (actualDate) {
        if (linkedId) {
          dispatch({ type: 'UPDATE_EVENT', id: linkedId, changes: {
            date: actualDate, heure: form.heure || '09:00', heureEnd: form.heure || '10:00',
            lieu: form.lieu || '', titre: tache.titre,
            ...(isSeanceValidation ? { fromWorkflow: true } : {}),
          }})
        } else {
          const evtId = `evt-t-${tache.id}`
          dispatch({ type: 'ADD_EVENT', event: {
            id: evtId, titre: tache.titre, date: actualDate, heure: form.heure || '09:00',
            heureEnd: form.heure || '10:00', lieu: form.lieu || '', dossierId: dossier.id,
            tacheId: tache.id, colorId: TYPE_COLOR_IDS[tache.type] ?? 1,
            ...(isSeanceValidation ? { fromWorkflow: true } : {}),
          }})
          dispatch({ type: 'UPDATE_TACHE', dossierId: dossier.id, tacheId: tache.id, changes: { linkedEventId: evtId } })
        }
      } else if (linkedId) {
        dispatch({ type: 'DELETE_EVENT', id: linkedId })
        dispatch({ type: 'UPDATE_TACHE', dossierId: dossier.id, tacheId: tache.id, changes: { linkedEventId: null } })
      }
    }

    // Dynamic workflow reveal when marking done
    if (wasNotDone && isNowDone) {
      if (nextTache && nextTache.delaiAuto && !nextTache.echeance) {
        const autoDate = new Date()
        autoDate.setDate(autoDate.getDate() + nextTache.delaiAuto)
        dispatch({ type: 'UPDATE_TACHE', dossierId: dossier.id, tacheId: nextTache.id, changes: { echeance: autoDate.toISOString().slice(0, 10) } })
        dispatch({ type: 'ADD_HISTORIQUE', dossierId: dossier.id, entry: {
          id: `hist-${Date.now()}-dl`, type: 'deadline_calculee', date: new Date().toISOString(),
          texte: `Délai calculé pour : ${nextTache.titre}`,
        }})
      }

      let indicesToReveal = []
      if (tache.branches) {
        const r = form.resultat
        const key = r && tache.branches[r] !== undefined ? r : (tache.branches['*'] !== undefined ? '*' : null)
        if (key !== null) indicesToReveal = tache.branches[key]
      } else {
        if (myIndex + 1 < allTaches.length) indicesToReveal = [myIndex + 1]
      }

      if (indicesToReveal.length > 0) {
        dispatch({ type: 'REVEAL_TACHES', dossierId: dossier.id, indices: indicesToReveal })
        indicesToReveal.forEach((idx, ii) => {
          if (allTaches[idx]) {
            dispatch({ type: 'ADD_HISTORIQUE', dossierId: dossier.id, entry: {
              id: `hist-${Date.now()}-r${ii}`, type: 'etape_declenchee', date: new Date().toISOString(),
              texte: `Étape déclenchée : ${allTaches[idx].titre}`,
            }})
          }
        })
      }

      dispatch({ type: 'ADD_HISTORIQUE', dossierId: dossier.id, entry: {
        id: `hist-${Date.now()}`, type: 'etape_validee', date: new Date().toISOString(),
        texte: `Étape terminée : ${tache.titre}${form.resultat ? ` — ${form.resultat}` : ''}`,
        tacheId: tache.id,
      }})
    }

    onClose()
  }

  return createPortal(
    <>
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-dark-900 border-l border-dark-700 h-full flex flex-col shadow-2xl">
        <div className="flex items-start justify-between px-5 py-4 border-b border-dark-800 shrink-0">
          <div className="flex-1 pr-3">
            <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-xs font-medium mb-2 ${cfg.bg} ${cfg.color}`}>
              <cfg.icon size={11} />{cfg.label}
            </div>
            <h2 className="text-sm font-semibold text-white leading-snug">{tache.titre}</h2>
            {tache.description && <p className="text-xs text-dark-500 mt-1">{tache.description}</p>}
          </div>
          <button onClick={onClose} className="text-dark-500 hover:text-dark-200 transition-colors shrink-0 mt-0.5"><X size={18} /></button>
        </div>

        {/* Tab bar */}
        <div className="flex border-b border-dark-800 shrink-0 px-5">
          {[
            { id: 'detail', label: 'Détail' },
            { id: 'lies', label: 'Liés' },
          ].map(t => (
            <button key={t.id} onClick={() => setPanelTab(t.id)}
              className={`text-xs font-medium py-2.5 mr-5 border-b-2 transition-colors ${panelTab === t.id ? 'border-primary-500 text-primary-400' : 'border-transparent text-dark-500 hover:text-dark-300'}`}>
              {t.label}
            </button>
          ))}
        </div>

        {panelTab === 'lies' && (() => {
          const linkedTaches = dossier.taches.filter(t => t.linkedStepId === tache.id && t.id !== tache.id)
          const linkedEvents = state.events.filter(e => e.tacheId === tache.id)
          const hasItems = linkedTaches.length > 0 || linkedEvents.length > 0
          return (
            <div className="flex-1 px-5 py-4 overflow-y-auto">
              {!hasItems && (
                <p className="text-xs text-dark-600 text-center py-10">Aucun élément lié à cette étape</p>
              )}
              {linkedEvents.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs font-medium text-dark-400 mb-2">Événements agenda</p>
                  <div className="space-y-1.5">
                    {linkedEvents.map(ev => (
                      <div key={ev.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-dark-800/50 border border-dark-700/50">
                        <CalendarDays size={12} className="text-primary-400 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-dark-200 truncate">{ev.titre}</p>
                          <p className="text-xs text-dark-600 font-ref">{ev.date} {ev.heure && `· ${ev.heure}`}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {linkedTaches.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-dark-400 mb-2">Tâches liées</p>
                  <div className="space-y-1.5">
                    {linkedTaches.map(t => {
                      const tcfg = typeConfigWithCustom(t)
                      const tDone = t.statut === 'done'
                      return (
                        <div key={t.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-dark-800/50 border border-dark-700/50">
                          <tcfg.icon size={12} className={`${tcfg.color} shrink-0`} />
                          <div className="flex-1 min-w-0">
                            <p className={`text-xs truncate ${tDone ? 'line-through text-dark-600' : 'text-dark-200'}`}>{t.titre}</p>
                            {t.echeance && <p className="text-xs text-dark-600 font-ref">{formatDate(t.echeance)}</p>}
                          </div>
                          {!tDone && (
                            <button
                              onClick={() => dispatch({ type: 'UPDATE_TACHE', dossierId: dossier.id, tacheId: t.id, changes: { statut: 'done' } })}
                              className="shrink-0 p-1.5 rounded-lg text-dark-600 hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                              title="Marquer comme fait"
                            >
                              <Check size={12} />
                            </button>
                          )}
                          {tDone && <Check size={12} className="text-emerald-500 shrink-0" />}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )
        })()}

        {panelTab === 'detail' && <div className="flex-1 px-5 py-4 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs text-dark-400 mb-1.5">Statut</label>
            <div className="flex gap-2">
              {[
                { v: 'pending', label: 'À faire', active: 'bg-dark-700 border-dark-500 text-dark-200' },
                { v: 'en_cours', label: 'En cours', active: 'bg-amber-500/15 border-amber-500/40 text-amber-300' },
                { v: 'done', label: 'Terminé', active: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' },
              ].map(({ v, label, active }) => (
                <button key={v} type="button" onClick={() => setF('statut', v)}
                  className={`flex-1 py-2 rounded-lg border text-xs font-medium transition-all ${form.statut === v ? active : 'bg-dark-900 border-dark-700 text-dark-600 hover:border-dark-500'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {tache.resultatOptions?.length > 0 && (
            <div>
              <label className="block text-xs text-dark-400 mb-1">Résultat</label>
              <select value={form.resultat} onChange={e => setF('resultat', e.target.value)} className="w-full input-field">
                <option value="">— Non défini —</option>
                {tache.resultatOptions.map(opt => <option key={opt}>{opt}</option>)}
              </select>
              {form.statut === 'done' && form.resultat && tache.branches && (
                <p className="text-xs text-primary-400 mt-1 flex items-center gap-1">
                  <ChevronRight size={11} />Déclenchera la branche "{form.resultat}" à l'enregistrement.
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-dark-400 mb-1">Date prévue</label>
              {tache.delaiAuto ? (
                <p className="input-field bg-dark-950 text-dark-500 cursor-not-allowed text-sm flex items-center gap-1.5">
                  <span className={form.echeance ? dateColorClass(form.echeance) : ''}>
                    {form.echeance ? formatDateLong(form.echeance) : '—'}
                  </span>
                  {tache.delaiAuto && <span className="text-dark-700 text-xs ml-auto">calculé auto</span>}
                </p>
              ) : (
                <>
                  <DateInput value={form.echeance}
                    onChange={v => handleDateChange(v)}
                    className={`w-full ${dateError ? 'border-red-500/50' : ''}`} />
                  {dateError && (
                    <p className="text-xs text-red-400 mt-1 flex items-center gap-1"><AlertTriangle size={10} />{dateError}</p>
                  )}
                  {!dateError && (minDate || maxDate) && (
                    <p className="text-xs text-dark-600 mt-1">
                      {minDate && maxDate ? `Plage : ${formatDate(minDate)} → ${formatDate(maxDate)}` : minDate ? `Après le ${formatDate(minDate)}` : `Avant le ${formatDate(maxDate)}`}
                    </p>
                  )}
                </>
              )}
            </div>
            <div>
              <label className="block text-xs text-dark-400 mb-1">Heure {isReadOnly ? <span className="text-dark-700">(l.s.)</span> : <span className="text-dark-600">(opt.)</span>}</label>
              {isReadOnly ? (
                <p className="input-field bg-dark-950 text-dark-500 cursor-not-allowed text-sm">{form.heure || '—'}</p>
              ) : (
                <input type="time" value={form.heure} onChange={e => setF('heure', e.target.value)} className="w-full input-field" />
              )}
            </div>
          </div>
          {form.echeance && !dateError && !isReadOnly && (
            <p className="text-xs text-dark-500 -mt-2 flex items-center gap-1.5">
              <Bell size={11} />Apparaîtra dans l'agenda de ce dossier.
            </p>
          )}

          <div>
            <label className="block text-xs text-dark-400 mb-1">Lieu {isReadOnly ? <span className="text-dark-700">(l.s.)</span> : <span className="text-dark-600">(opt.)</span>}</label>
            {isReadOnly ? (
              <p className="input-field bg-dark-950 text-dark-500 cursor-not-allowed text-sm">{form.lieu || '—'}</p>
            ) : (
              <input value={form.lieu} onChange={e => setF('lieu', e.target.value)}
                placeholder="Salle A, Téléphone, Visioconférence…" className="w-full input-field" />
            )}
          </div>

          <div>
            <label className="block text-xs text-dark-400 mb-1">Note</label>
            <textarea value={form.notes} onChange={e => setF('notes', e.target.value)}
              rows={4} placeholder="Observations, compte-rendu, points importants…"
              className="w-full input-field resize-none" />
          </div>

          {!isReadOnly && (
            <div>
              <label className="block text-xs text-dark-400 mb-2">Rappels</label>
              <AlertPills
                value={tache.alertJours ?? []}
                onChange={v => dispatch({ type: 'UPDATE_TACHE', dossierId: dossier.id, tacheId: tache.id, changes: { alertJours: v } })}
              />
            </div>
          )}

          {tache.checklist?.length > 0 && (
            <div>
              <label className="block text-xs text-dark-400 mb-2">
                Checklist ({tache.checklist.filter(c => c.done).length}/{tache.checklist.length})
              </label>
              <div className="space-y-1.5">
                {tache.checklist.map((item, idx) => (
                  <label key={idx} className="flex items-start gap-2 cursor-pointer">
                    <input type="checkbox" checked={item.done}
                      onChange={e => dispatch({ type: 'UPDATE_TACHE_CHECKLIST', dossierId: dossier.id, tacheId: tache.id, checkIndex: idx, done: e.target.checked })}
                      className="rounded mt-0.5 shrink-0 accent-primary-500" />
                    <span className={`text-xs leading-relaxed ${item.done ? 'line-through text-dark-600' : 'text-dark-300'}`}>{item.item}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Sub-steps (Point 1) */}
          <SubEtapesPanel tache={tache} dossier={dossier} dispatch={dispatch} isReadOnly={isReadOnly} />

          {/* Party attachment (Point 10) */}
          {dossier.partiesPrenantes?.length > 0 && (
            <div>
              <label className="block text-xs text-dark-400 mb-1.5">Parties concernées</label>
              <div className="flex flex-wrap gap-2">
                {dossier.partiesPrenantes.map(p => {
                  const isLinked = (tache.partiesLiees ?? []).includes(p.id)
                  return (
                    <button key={p.id} type="button"
                      onClick={() => {
                        if (isReadOnly) return
                        const current = tache.partiesLiees ?? []
                        const next = isLinked ? current.filter(id => id !== p.id) : [...current, p.id]
                        dispatch({ type: 'UPDATE_TACHE', dossierId: dossier.id, tacheId: tache.id, changes: { partiesLiees: next } })
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-all ${isLinked ? 'bg-primary-500/20 border-primary-500/30 text-primary-300' : 'bg-dark-900 border-dark-600 text-dark-500 hover:border-dark-500'}`}>
                      {p.prenom} {p.nom} <span className="text-dark-600">({p.role})</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Document generation (Point 2) */}
          {tache.documentTemplate && (
            <div className="p-3 bg-dark-800 rounded-lg border border-dark-700">
              {tache.documentGenere ? (
                <p className="text-xs text-emerald-400 flex items-center gap-1.5"><Check size={12} />Document généré ✓</p>
              ) : (
                <button onClick={() => setShowDocModal(true)}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-primary-500/15 border border-primary-500/30 text-primary-300 text-xs hover:bg-primary-500/25 transition-all">
                  <FileText size={13} />Générer : {tache.documentTemplate}
                </button>
              )}
            </div>
          )}
        </div>}

        {panelTab === 'detail' && (
        <div className="px-5 py-4 border-t border-dark-800 shrink-0">
          <button onClick={() => { if (!dateError) handleSave() }} disabled={!!dateError}
            className="w-full btn-primary justify-center disabled:opacity-40 disabled:cursor-not-allowed">
            <Check size={15} /> Enregistrer
          </button>
        </div>
        )}
      </div>
    </div>
    {showDocModal && (
      <DocumentModal
        dossier={dossier}
        onClose={() => {
          dispatch({ type: 'UPDATE_TACHE', dossierId: dossier.id, tacheId: tache.id, changes: { documentGenere: true } })
          setShowDocModal(false)
        }}
      />
    )}
    </>,
    document.body
  )
}

function SubEtapesPanel({ tache, dossier, dispatch, isReadOnly }) {
  const [draft, setDraft] = useState('')
  const ses = tache.sousEtapes ?? []

  function addSe() {
    if (!draft.trim()) return
    const newSes = [...ses, { id: `se-${Date.now()}`, titre: draft.trim(), done: false }]
    dispatch({ type: 'UPDATE_TACHE', dossierId: dossier.id, tacheId: tache.id, changes: { sousEtapes: newSes } })
    setDraft('')
  }

  function toggleSe(id) {
    const newSes = ses.map(s => s.id === id ? { ...s, done: !s.done } : s)
    const allDone = newSes.length > 0 && newSes.every(s => s.done)
    dispatch({ type: 'UPDATE_TACHE', dossierId: dossier.id, tacheId: tache.id, changes: {
      sousEtapes: newSes,
      ...(allDone && tache.statut !== 'done' ? { statut: 'done' } : {}),
    }})
  }

  function removeSe(id) {
    dispatch({ type: 'UPDATE_TACHE', dossierId: dossier.id, tacheId: tache.id, changes: { sousEtapes: ses.filter(s => s.id !== id) } })
  }

  return (
    <div>
      <label className="block text-xs text-dark-400 mb-1.5">
        Sous-étapes {ses.length > 0 && <span className="font-ref">({ses.filter(s => s.done).length}/{ses.length})</span>}
      </label>
      {ses.length > 0 && (
        <div className="space-y-1 mb-2">
          {ses.map(se => (
            <div key={se.id} className="flex items-center gap-2">
              <input type="checkbox" checked={!!se.done} onChange={() => !isReadOnly && toggleSe(se.id)}
                disabled={isReadOnly}
                className="accent-primary-500 shrink-0" />
              <span className={`text-xs flex-1 ${se.done ? 'line-through text-dark-600' : 'text-dark-300'}`}>{se.titre}</span>
              {!isReadOnly && (
                <button type="button" onClick={() => removeSe(se.id)} className="text-dark-700 hover:text-red-400 transition-colors shrink-0">
                  <X size={10} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {!isReadOnly && (
        <div className="flex gap-1.5">
          <input value={draft} onChange={e => setDraft(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSe())}
            placeholder="Ajouter une sous-étape…" className="flex-1 input-field text-xs" />
          <button type="button" onClick={addSe}
            className="px-2 py-1 bg-dark-700 border border-dark-600 rounded-lg text-dark-400 hover:text-white transition-colors shrink-0">
            <Plus size={12} />
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Task row ─────────────────────────────────────────────────────────────────

const STATUT_BADGE = {
  done: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300',
  en_cours: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
  pending: 'bg-dark-800 border-dark-700 text-dark-500',
}
const STATUT_LABEL = { done: 'Terminé', en_cours: 'En cours', pending: 'À faire' }

function TaskRow({ tache, dossierId, dispatch, allTaches, onOpenDetail, ouverture, isActive,
  isDraggable = false, isDragging = false, isDragOver = false,
  onDragStart, onDragOver: onDragOverProp, onDrop, onDragEnd }) {
  const [blockedBy, setBlockedBy] = useState(null)
  const [pickerAnchor, setPickerAnchor] = useState(null)
  const [showSousEtapes, setShowSousEtapes] = useState(true)
  const dateButtonRef = useRef(null)
  const isDone = tache.statut === 'done'
  const isJalon = tache.type === 'jalon'
  const cfg = typeConfigWithCustom(tache)
  const hasChecklist = Array.isArray(tache.checklist) && tache.checklist.length > 0
  const checklistDone = hasChecklist ? tache.checklist.filter(c => c.done).length : 0
  const { minDate, maxDate } = computeDateConstraints(tache, allTaches)
  const days = daysUntil(tache.echeance)

  function handleToggle(e) {
    e.stopPropagation()
    const myIndex = allTaches.findIndex(t => t.id === tache.id)
    if (isDone) {
      const laterDone = allTaches.slice(myIndex + 1).find(t => t.statut === 'done')
      if (laterDone) { setBlockedBy(`Impossible : "${laterDone.titre}" est déjà validée`); return }
      setBlockedBy(null)

      let indicesToHide = []
      if (tache.branches) {
        const allIdx = Object.values(tache.branches).flat()
        indicesToHide = allIdx.filter(idx => Number.isInteger(idx) && allTaches[idx] && allTaches[idx].statut !== 'done')
      } else if (myIndex + 1 < allTaches.length && allTaches[myIndex + 1].statut !== 'done') {
        indicesToHide = [myIndex + 1]
      }

      const updatedTaches = allTaches.map((t, i) => {
        if (t.id === tache.id) return { ...t, statut: 'pending' }
        if (indicesToHide.includes(i)) return { ...t, visible: false }
        return t
      })
      dispatch({ type: 'UPDATE_DOSSIER', id: dossierId, changes: { taches: updatedTaches } })
      dispatch({ type: 'ADD_HISTORIQUE', dossierId, entry: {
        id: `hist-${Date.now()}`, type: 'etape_annulee', date: new Date().toISOString(),
        texte: `Étape annulée : ${tache.titre}`, tacheId: tache.id,
      }})
    } else {
      const prevObligatoire = [...allTaches.slice(0, myIndex)].reverse().find(t => t.obligatoire)
      if (prevObligatoire && prevObligatoire.statut !== 'done') { setBlockedBy(`Complétez d'abord : "${prevObligatoire.titre}"`); return }
      const today = new Date().toISOString().slice(0, 10)
      const nextTache = allTaches[myIndex + 1]
      setBlockedBy(null)
      // On validation: use min(planned date, today) — keep past dates, clamp future to today
      const validDate = tache.echeance && tache.echeance < today ? tache.echeance : today
      if (nextTache?.delaiAuto && !nextTache.echeance) {
        const autoDate = new Date(validDate + 'T00:00:00'); autoDate.setDate(autoDate.getDate() + nextTache.delaiAuto)
        dispatch({ type: 'UPDATE_TACHE', dossierId, tacheId: nextTache.id, changes: { echeance: autoDate.toISOString().slice(0, 10) } })
      }
      dispatch({ type: 'UPDATE_TACHE', dossierId, tacheId: tache.id, changes: { statut: 'done', echeance: validDate } })
      // Séance validation: create/update agenda event
      if (tache.type === 'séance') {
        if (tache.linkedEventId) {
          dispatch({ type: 'UPDATE_EVENT', id: tache.linkedEventId, changes: { date: validDate, fromWorkflow: true, titre: tache.titre } })
        } else {
          const evtId = `evt-t-${tache.id}`
          dispatch({ type: 'ADD_EVENT', event: {
            id: evtId, titre: tache.titre, date: validDate, heure: tache.heure || '09:00',
            heureEnd: tache.heure || '10:00', lieu: tache.lieu || '', dossierId,
            tacheId: tache.id, colorId: TYPE_COLOR_IDS['séance'], fromWorkflow: true,
          }})
          dispatch({ type: 'UPDATE_TACHE', dossierId, tacheId: tache.id, changes: { linkedEventId: evtId } })
        }
      }
      if (myIndex + 1 < allTaches.length) dispatch({ type: 'REVEAL_TACHES', dossierId, indices: [myIndex + 1] })
      dispatch({ type: 'ADD_HISTORIQUE', dossierId, entry: {
        id: `hist-${Date.now()}`, type: 'etape_validee', date: new Date().toISOString(),
        texte: `Étape terminée : ${tache.titre}`, tacheId: tache.id,
      }})
    }
  }

  function handleDateChange(val) {
    if (val === null) { dispatch({ type: 'UPDATE_TACHE', dossierId, tacheId: tache.id, changes: { echeance: null } }); return }
    if (minDate && val < minDate) return
    if (maxDate && val > maxDate) return
    dispatch({ type: 'UPDATE_TACHE', dossierId, tacheId: tache.id, changes: { echeance: val } })
    if (isDone) dispatch({ type: 'CASCADE_TACHE_DATES', dossierId, tacheId: tache.id, newDate: val })
  }

  function openDatePicker(e) {
    e.stopPropagation()
    if (dateButtonRef.current) setPickerAnchor(dateButtonRef.current.getBoundingClientRect())
  }

  if (!tache.visible) {
    return (
      <div className="relative group opacity-75">
        <div className="flex items-center gap-3 pl-9 pr-2 py-2 rounded-lg hover:bg-dark-800/30 transition-colors">
          <div className={`absolute ${isJalon ? 'left-1.5 top-3 w-4 h-4 rotate-45 border-2 border-dark-700' : 'left-1 top-2 w-5 h-5 rounded-full border-2 border-dark-700 border-dashed'}`} />
          <cfg.icon size={12} className="text-dark-600 shrink-0" />
          <span className="text-sm text-dark-500 flex-1 truncate">{tache.titre}</span>
          {tache.delaiAuto ? (
            <span className="flex items-center gap-1 text-xs text-dark-700 italic px-1.5 py-1">
              <Wand2 size={9} className="shrink-0" />
              {tache.echeance ? formatDateLong(tache.echeance) : 'Auto'}
            </span>
          ) : (
            <button ref={dateButtonRef} onClick={e => { e.stopPropagation(); if (dateButtonRef.current) setPickerAnchor(dateButtonRef.current.getBoundingClientRect()) }}
              className={`flex items-center gap-1.5 text-xs transition-colors px-1.5 py-1 rounded-lg hover:bg-dark-800 ${tache.echeance ? dateColorClass(tache.echeance) + ' hover:text-dark-200' : 'text-dark-600 hover:text-dark-400'}`}
            >
              <Calendar size={11} className="shrink-0" />
              {tache.echeance
                ? <span className="font-ref">{formatDateLong(tache.echeance)}</span>
                : <span className="italic">—</span>
              }
            </button>
          )}
        </div>
        {pickerAnchor && (
          <MiniCalendarPicker
            anchorRect={pickerAnchor}
            value={tache.echeance || null}
            min={minDate || undefined}
            onChange={val => { dispatch({ type: 'UPDATE_TACHE', dossierId, tacheId: tache.id, changes: { echeance: val } }); setPickerAnchor(null) }}
            onClose={() => setPickerAnchor(null)}
          />
        )}
      </div>
    )
  }

  return (
    <div
      draggable={isDraggable}
      onDragStart={isDraggable ? onDragStart : undefined}
      onDragOver={isDraggable ? (e => { e.preventDefault(); onDragOverProp?.() }) : undefined}
      onDrop={isDraggable ? (e => { e.preventDefault(); onDrop?.() }) : undefined}
      onDragEnd={isDraggable ? onDragEnd : undefined}
      className={`relative group ${isDone ? 'opacity-60' : ''} ${isDragging ? 'opacity-30' : ''} ${isDragOver && !isDragging ? 'border-t-2 border-primary-500' : ''}`}>
      {isDraggable && (
        <GripVertical size={12} className="absolute left-0.5 top-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-dark-500 cursor-grab active:cursor-grabbing" />
      )}
      <div className="flex items-center gap-2 pl-12 pr-2 py-2.5 rounded-lg hover:bg-dark-800/70 transition-colors">
        {isJalon ? (
          <button onClick={handleToggle}
            className={`absolute left-5 top-3.5 w-4 h-4 rotate-45 border-2 transition-colors hover:opacity-80 ${isDone ? 'bg-purple-500 border-purple-500' : 'bg-dark-900 border-purple-400 hover:bg-purple-500/20'}`} />
        ) : (
          <button onClick={handleToggle}
            className={`absolute left-5 top-2.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${isDone ? 'bg-emerald-500 border-emerald-500' : 'bg-dark-900 border-dark-600 hover:border-primary-400'}`}>
            {isDone && <Check size={11} className="text-white" />}
          </button>
        )}

        <div className="flex-1 min-w-0 overflow-hidden">
          <div className="flex items-center gap-1.5 flex-wrap">
            <cfg.icon size={12} className={`${cfg.color} shrink-0`} />
            <span
              className={`text-sm cursor-pointer hover:underline transition-colors ${isDone ? 'line-through text-dark-500' : isJalon ? 'font-semibold text-purple-300 hover:text-purple-200' : 'text-dark-100 hover:text-white'}`}
              onClick={onOpenDetail}
            >
              {tache.titre}
            </span>
            {hasChecklist && <span className="text-xs text-dark-600 font-ref">{checklistDone}/{tache.checklist.length}</span>}
            {tache.sousEtapes?.length > 0 && isActive && !isDone && (
              <button onClick={e => { e.stopPropagation(); setShowSousEtapes(v => !v) }}
                className="p-0.5 text-dark-600 hover:text-dark-400 transition-colors">
                {showSousEtapes ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
              </button>
            )}
            {tache.alertDays && !isDone && <span className="badge-orange text-xs"><AlertTriangle size={9} />J-{tache.alertDays}</span>}
            {tache.resultatOptions?.length > 0 && !isDone && <span className="text-xs text-dark-700 italic">résultat requis</span>}
          </div>
          {blockedBy && (
            <div className="flex items-center gap-1.5 mt-0.5">
              <AlertTriangle size={10} className="text-amber-400 shrink-0" />
              <p className="text-xs text-amber-400 flex-1">{blockedBy}</p>
              <button onClick={e => { e.stopPropagation(); setBlockedBy(null) }}
                className="text-xs text-amber-600 hover:text-amber-300 shrink-0 transition-colors font-medium">
                OK
              </button>
            </div>
          )}
          {tache.description && !isDone && <p className="text-xs text-dark-600 mt-0.5 truncate">{tache.description}</p>}
        </div>

        {/* Right: alert badge + date + status badge */}
        <div className="flex items-center gap-2 shrink-0" onClick={e => e.stopPropagation()}>
          {(() => {
            const alertDay = getCurrentAlert(tache)
            if (alertDay === null || isDone) return null
            return <span className={alertBadgeClass(alertDay)}><AlertTriangle size={9} />J-{alertDay}</span>
          })()}

          {tache.delaiAuto && !isDone ? (
            <span className={`flex items-center gap-1 text-xs px-1.5 py-1 ${tache.echeance ? dateColorClass(tache.echeance) : 'text-dark-700'}`}>
              <Calendar size={11} className="shrink-0" />
              {tache.echeance
                ? <span className="font-ref">{formatDateLong(tache.echeance)}</span>
                : <span className="italic text-dark-700">auto</span>
              }
              <span className="text-dark-800 text-xs ml-0.5">⟳</span>
            </span>
          ) : (
            <button ref={dateButtonRef} onClick={openDatePicker}
              className={`flex items-center gap-1.5 text-xs transition-colors px-1.5 py-1 rounded-lg hover:bg-dark-800 ${
                tache.echeance ? dateColorClass(tache.echeance) + ' hover:text-dark-200' : 'text-dark-500 hover:text-dark-200'
              }`}
            >
              <Calendar size={11} className="shrink-0" />
              {tache.echeance
                ? <span className="font-ref">{formatDateLong(tache.echeance)}</span>
                : <span className="italic text-dark-500">Non renseigné</span>
              }
            </button>
          )}

          <span className={`text-xs px-1.5 py-0.5 rounded border font-medium ${STATUT_BADGE[tache.statut] ?? STATUT_BADGE.pending}`}>
            {STATUT_LABEL[tache.statut] ?? 'À faire'}
          </span>
        </div>

        <button
          onClick={e => { e.stopPropagation(); dispatch({ type: 'REMOVE_DOSSIER_TACHE', dossierId, tacheId: tache.id }) }}
          className="opacity-0 group-hover:opacity-100 transition-opacity text-dark-500 hover:text-red-400 p-1 shrink-0"
        >
          <Trash2 size={12} />
        </button>
      </div>

      {pickerAnchor && (
        <MiniCalendarPicker
          anchorRect={pickerAnchor}
          value={tache.echeance || null}
          min={minDate || undefined}
          max={maxDate || undefined}
          onChange={handleDateChange}
          onClose={() => setPickerAnchor(null)}
        />
      )}

      {/* Sub-steps — shown when active (not done, visible) */}
      {tache.visible && !isDone && tache.sousEtapes?.length > 0 && isActive && showSousEtapes && (
        <div className="pl-14 pr-3 pb-2 space-y-1" onClick={e => e.stopPropagation()}>
          {tache.sousEtapes.map(se => (
            <div key={se.id} className="flex items-center gap-2 group/se">
              <button
                onClick={() => {
                  const newSousEtapes = tache.sousEtapes.map(s => s.id === se.id ? { ...s, done: !s.done } : s)
                  const allDone = newSousEtapes.every(s => s.done)
                  dispatch({ type: 'UPDATE_TACHE', dossierId, tacheId: tache.id, changes: { sousEtapes: newSousEtapes, ...(allDone ? { statut: 'done' } : {}) } })
                }}
                className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 transition-colors ${se.done ? 'bg-primary-500 border-primary-500' : 'bg-dark-800 border-dark-600 hover:border-primary-400'}`}
              >
                {se.done && <Check size={8} className="text-white" />}
              </button>
              <span className={`text-xs cursor-default ${se.done ? 'line-through text-dark-600' : 'text-dark-400 group-hover/se:text-dark-200'}`}>{se.titre}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Add task form ─────────────────────────────────────────────────────────────

function AddTaskForm({ dossierId, dispatch, onClose, partiesPrenantes = [] }) {
  const [form, setForm] = useState({ titre: '', type: 'tâche', echeance: '', customIcon: null, customLabel: '' })
  const [sousEtapes, setSousEtapes] = useState([])
  const [sousEtapeDraft, setSousEtapeDraft] = useState('')
  const [partiesLiees, setPartiesLiees] = useState([])
  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function addSousEtape() {
    if (!sousEtapeDraft.trim()) return
    setSousEtapes(prev => [...prev, { id: `se-${Date.now()}`, titre: sousEtapeDraft.trim(), done: false }])
    setSousEtapeDraft('')
  }

  function togglePartie(id) {
    setPartiesLiees(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id])
  }

  function handleSave(e) {
    e.preventDefault()
    if (!form.titre.trim()) return
    dispatch({
      type: 'ADD_DOSSIER_TACHE',
      dossierId,
      tache: {
        id: `t-${Date.now()}`,
        titre: form.titre,
        type: form.type,
        statut: 'pending',
        visible: true,
        echeance: form.echeance || null,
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
        sousEtapes,
        partiesLiees,
        customIcon: form.type === 'autre' ? form.customIcon : null,
        customLabel: form.type === 'autre' ? form.customLabel : null,
        linkedStepId: null,
        documentTemplate: null,
        documentGenere: false,
        manuallyAdded: true,
      },
    })
    onClose()
  }

  const ICON_OPTS = [
    { key: 'Bell', icon: Bell, label: 'Notification' },
    { key: 'FileText', icon: FileText, label: 'Document' },
    { key: 'MessageCircle', icon: MessageCircle, label: 'Message' },
    { key: 'Star', icon: Star, label: 'Événement spécial' },
  ]

  return (
    <form onSubmit={handleSave} className="pl-9 pr-2 py-1">
      <div className="p-3 bg-dark-800 rounded-xl border border-primary-500/30 space-y-3">
        <input value={form.titre} onChange={e => setF('titre', e.target.value)} placeholder="Intitulé de l'étape…" className="w-full input-field" autoFocus required />
        <div className="flex gap-1.5 flex-wrap">
          {ADD_STEP_TYPES.map(t => (
            <button key={t.id} type="button" onClick={() => setF('type', t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${form.type === t.id ? `${t.bg} ${t.color}` : 'border-dark-600 bg-dark-900 text-dark-500 hover:border-dark-500'}`}>
              <t.icon size={12} /> {t.label}
            </button>
          ))}
        </div>

        {form.type === 'autre' && (
          <div className="space-y-2 p-2.5 bg-dark-900 rounded-lg border border-dark-700">
            <input value={form.customLabel} onChange={e => setF('customLabel', e.target.value)}
              placeholder="Nom du type personnalisé…" className="w-full input-field text-xs" />
            <div className="flex gap-2">
              {ICON_OPTS.map(opt => (
                <button key={opt.key} type="button" onClick={() => setF('customIcon', opt.key)}
                  title={opt.label}
                  className={`p-1.5 rounded-lg border transition-all ${form.customIcon === opt.key ? 'bg-sky-500/20 border-sky-500/40 text-sky-300' : 'border-dark-600 text-dark-500 hover:border-dark-500'}`}>
                  <opt.icon size={13} />
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs text-dark-400 mb-1">Date <span className="text-dark-600">(optionnel)</span></label>
          <DateInput value={form.echeance} onChange={v => setF('echeance', v)} className="w-full" />
        </div>

        {/* Sub-steps */}
        <div>
          <label className="block text-xs text-dark-400 mb-1.5">Sous-étapes <span className="text-dark-600">(optionnel)</span></label>
          {sousEtapes.map(se => (
            <div key={se.id} className="flex items-center gap-2 mb-1">
              <span className="text-xs text-dark-400 flex-1">{se.titre}</span>
              <button type="button" onClick={() => setSousEtapes(p => p.filter(s => s.id !== se.id))}
                className="text-dark-700 hover:text-red-400 transition-colors shrink-0"><X size={11} /></button>
            </div>
          ))}
          <div className="flex gap-1.5">
            <input value={sousEtapeDraft} onChange={e => setSousEtapeDraft(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSousEtape())}
              placeholder="Ajouter une sous-étape…" className="flex-1 input-field text-xs" />
            <button type="button" onClick={addSousEtape}
              className="px-2 py-1 bg-dark-700 border border-dark-600 rounded-lg text-dark-400 hover:text-white transition-colors shrink-0">
              <Plus size={12} />
            </button>
          </div>
        </div>

        {/* Party attachment */}
        {partiesPrenantes.length > 0 && (
          <div>
            <label className="block text-xs text-dark-400 mb-1.5">Parties prenantes concernées <span className="text-dark-600">(optionnel)</span></label>
            <div className="flex flex-wrap gap-1.5">
              {partiesPrenantes.map(p => (
                <label key={p.id} className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={partiesLiees.includes(p.id)} onChange={() => togglePartie(p.id)}
                    className="accent-primary-500" />
                  <span className="text-xs text-dark-300">{p.prenom} {p.nom} <span className="text-dark-600">({p.role})</span></span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary py-1.5 text-xs">Annuler</button>
          <button type="submit" className="btn-primary py-1.5 text-xs"><Check size={14} /> Ajouter</button>
        </div>
      </div>
    </form>
  )
}

// ─── Edit Party Modal ─────────────────────────────────────────────────────────

function EditPartyModal({ partie, dossierId, dispatch, onClose }) {
  const [form, setForm] = useState({ ...partie })
  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function handleSave(e) {
    e.preventDefault()
    dispatch({ type: 'UPDATE_PARTIE', dossierId, partieId: partie.id, changes: form })
    onClose()
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800">
          <h2 className="text-sm font-semibold text-white">Modifier la partie</h2>
          <button onClick={onClose} className="text-dark-500 hover:text-dark-200"><X size={18} /></button>
        </div>
        <form onSubmit={handleSave} className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-dark-400 mb-1">Prénom</label>
              <input value={form.prenom} onChange={e => setF('prenom', e.target.value)} className="w-full input-field" />
            </div>
            <div>
              <label className="block text-xs text-dark-400 mb-1">Nom</label>
              <input value={form.nom} onChange={e => setF('nom', e.target.value)} className="w-full input-field" required />
            </div>
            <div>
              <label className="block text-xs text-dark-400 mb-1">Email</label>
              <input type="email" value={form.email || ''} onChange={e => setF('email', e.target.value)} className="w-full input-field" />
            </div>
            <div>
              <label className="block text-xs text-dark-400 mb-1">Téléphone</label>
              <input value={form.tel || ''} onChange={e => setF('tel', e.target.value)} className="w-full input-field font-ref" />
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-dark-400 mb-1">Adresse</label>
              <input value={form.adresse || ''} onChange={e => setF('adresse', e.target.value)} className="w-full input-field" />
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-dark-400 mb-1">Rôle</label>
              <select value={form.role} onChange={e => setF('role', e.target.value)} className="w-full input-field">
                {ROLES.map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
            <button type="submit" className="btn-primary"><Check size={15} /> Enregistrer</button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}

// ─── Note Modal ───────────────────────────────────────────────────────────────

function NoteModal({ dossier, dispatch, onClose, existing = null }) {
  const [form, setForm] = useState({ groupe: existing?.groupe ?? NOTE_GROUPS[0], contenu: existing?.contenu ?? '' })
  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.contenu.trim()) return
    if (existing) {
      dispatch({ type: 'UPDATE_DOSSIER', id: dossier.id, changes: {
        notesList: (dossier.notesList ?? []).map(n => n.id === existing.id ? { ...n, groupe: form.groupe, contenu: form.contenu } : n),
      }})
    } else {
      const note = { id: `note-${Date.now()}`, groupe: form.groupe, contenu: form.contenu, date: new Date().toISOString().slice(0, 10) }
      dispatch({ type: 'UPDATE_DOSSIER', id: dossier.id, changes: { notesList: [...(dossier.notesList ?? []), note] } })
    }
    onClose()
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800">
          <h2 className="text-sm font-semibold text-white">{existing ? 'Modifier la note' : 'Ajouter une note'}</h2>
          <button onClick={onClose} className="text-dark-500 hover:text-dark-200"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          <div>
            <label className="block text-xs text-dark-400 mb-1">Groupe</label>
            <select value={form.groupe} onChange={e => setF('groupe', e.target.value)} className="w-full input-field">
              {NOTE_GROUPS.map(g => <option key={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Contenu</label>
            <textarea
              value={form.contenu} onChange={e => setF('contenu', e.target.value)}
              rows={5} placeholder="Saisir la note…" className="w-full input-field resize-none" autoFocus required
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
            <button type="submit" className="btn-primary"><Check size={15} /> {existing ? 'Enregistrer' : 'Ajouter'}</button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}

// ─── Send Email Modal ─────────────────────────────────────────────────────────

function SendEmailModal({ dossier, dispatch, onClose }) {
  const parties = (dossier.partiesPrenantes ?? []).filter(p => p.email)
  const [form, setForm] = useState({
    destinataireId: parties[0]?.id ?? '',
    templateId: 'convocation',
    objet: EMAIL_TEMPLATES.convocation.objet(dossier),
    corps: EMAIL_TEMPLATES.convocation.corps(dossier),
  })

  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function handleTemplateChange(tid) {
    const tpl = EMAIL_TEMPLATES[tid]
    setForm(f => ({ ...f, templateId: tid, objet: tpl.objet(dossier), corps: tpl.corps(dossier) }))
  }

  function handleSend(e) {
    e.preventDefault()
    const destinataire = parties.find(p => p.id === form.destinataireId)
    dispatch({
      type: 'ADD_EMAIL',
      email: {
        id: `email-${Date.now()}`,
        dossierId: dossier.id,
        dossierParties: dossier.parties,
        destinataire: destinataire?.email ?? '',
        destinataireNom: destinataire ? `${destinataire.prenom} ${destinataire.nom}`.trim() : '',
        objet: form.objet,
        corps: form.corps,
        templateId: form.templateId,
        date: new Date().toISOString().slice(0, 10),
        statut: 'envoyé',
      },
    })
    onClose()
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl w-full max-w-lg mx-4 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800 shrink-0">
          <h2 className="text-sm font-semibold text-white">Nouvel email</h2>
          <button onClick={onClose} className="text-dark-500 hover:text-dark-200"><X size={18} /></button>
        </div>
        <form onSubmit={handleSend} className="flex-1 overflow-y-auto p-5 space-y-4">
          <div>
            <label className="block text-xs text-dark-400 mb-1">Modèle</label>
            <div className="flex gap-2 flex-wrap">
              {Object.entries(EMAIL_TEMPLATES).map(([id, tpl]) => (
                <button key={id} type="button" onClick={() => handleTemplateChange(id)}
                  className={`px-2.5 py-1 rounded-lg text-xs border transition-all ${form.templateId === id ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'border-dark-700 bg-dark-800 text-dark-400 hover:text-dark-200'}`}>
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {parties.length > 0 ? (
            <div>
              <label className="block text-xs text-dark-400 mb-1">Destinataire</label>
              <select value={form.destinataireId} onChange={e => setF('destinataireId', e.target.value)} className="w-full input-field">
                {parties.map(p => (
                  <option key={p.id} value={p.id}>{p.prenom} {p.nom} — {p.email}</option>
                ))}
              </select>
            </div>
          ) : (
            <p className="text-xs text-amber-400 p-2.5 bg-amber-500/10 rounded-lg border border-amber-500/20">
              Aucune partie avec adresse email. Ajoutez d'abord un email dans la fiche des parties.
            </p>
          )}

          <div>
            <label className="block text-xs text-dark-400 mb-1">Objet</label>
            <input value={form.objet} onChange={e => setF('objet', e.target.value)} className="w-full input-field" required />
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Corps</label>
            <textarea value={form.corps} onChange={e => setF('corps', e.target.value)}
              rows={8} className="w-full input-field resize-none font-ref text-xs" />
          </div>
        </form>
        <div className="flex justify-end gap-2 px-5 py-4 border-t border-dark-800 shrink-0">
          <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
          <button type="button" onClick={handleSend} className="btn-primary" disabled={parties.length === 0}>
            <Send size={14} /> Envoyer
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}

// ─── Créer Facture Modal ──────────────────────────────────────────────────────

function CreerFactureModal({ dossier, dispatch, onClose }) {
  const items = dossier.factureItems.filter(i => !i.statut || i.statut === 'a_facturer')
  const [selected, setSelected] = useState(new Set(items.map(i => i.id)))
  const [loading, setLoading] = useState(false)

  const selectedItems = items.filter(i => selected.has(i.id))
  const total = selectedItems.reduce((s, i) => s + Number(i.montant), 0)

  function toggle(id) {
    setSelected(s => { const ns = new Set(s); ns.has(id) ? ns.delete(id) : ns.add(id); return ns })
  }

  async function handleGenerate() {
    if (selectedItems.length === 0) return
    setLoading(true)
    const factureId = `fac-${Date.now()}`
    const existing = dossier.factures ?? []
    const numero = `FAC-${new Date().getFullYear()}-${String(existing.length + 1).padStart(3, '0')}`
    const facture = {
      id: factureId,
      numero,
      date: new Date().toISOString().slice(0, 10),
      montant: total,
      itemIds: selectedItems.map(i => i.id),
      statut: 'en_attente',
    }
    try {
      await generateInvoiceDocx(dossier, selectedItems)
      dispatch({ type: 'ADD_FACTURE', dossierId: dossier.id, facture })
    } catch (err) { console.error(err) }
    setLoading(false)
    onClose()
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl w-full max-w-md mx-4 flex flex-col max-h-[80vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800 shrink-0">
          <h2 className="text-sm font-semibold text-white">Créer une facture</h2>
          <button onClick={onClose} className="text-dark-500 hover:text-dark-200"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-1">
          {items.length === 0 ? (
            <p className="text-xs text-dark-600 text-center py-6">Aucune prestation à facturer</p>
          ) : (
            items.map(item => (
              <label key={item.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-dark-800 cursor-pointer transition-colors">
                <input type="checkbox" checked={selected.has(item.id)} onChange={() => toggle(item.id)} className="accent-primary-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-dark-100">{item.description}</p>
                  <p className="text-xs text-dark-500 font-ref">{formatDate(item.date)}{item.billingType === 'horaire' ? ` · ${item.heures}h × ${item.tauxHoraire}€/h` : ''}</p>
                </div>
                <span className="text-xs font-ref text-emerald-400 shrink-0">{Number(item.montant).toLocaleString('fr-FR')} €</span>
              </label>
            ))
          )}
        </div>
        <div className="flex items-center justify-between px-5 py-4 border-t border-dark-800 shrink-0">
          <span className="text-sm font-ref font-semibold text-white">Total : {total.toLocaleString('fr-FR')} €</span>
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-secondary">Annuler</button>
            <button onClick={handleGenerate} disabled={loading || selectedItems.length === 0} className="btn-primary disabled:opacity-50">
              <FileText size={14} />{loading ? 'Génération…' : 'Générer .docx'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

// ─── Add Partie Modal ─────────────────────────────────────────────────────────

function AddPartieModal({ dossier, dispatch, contacts, onClose }) {
  const [mode, setMode] = useState(null)
  const [importStep, setImportStep] = useState('search')
  const [selectedContact, setSelectedContact] = useState(null)
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ nom: '', prenom: '', email: '', tel: '', adresse: '', role: 'Partie A' })
  const [dupError, setDupError] = useState(null)

  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function handleSelectContact(contact) {
    const already = dossier.partiesPrenantes.some(p =>
      (p.email && p.email === contact.email) || (p.nom === contact.nom && p.prenom === contact.prenom)
    )
    if (already) { setDupError(`${contact.prenom} ${contact.nom} est déjà une partie prenante de ce dossier.`); return }
    setDupError(null)
    setSelectedContact(contact)
    setForm({ nom: contact.nom, prenom: contact.prenom, email: contact.email || '', tel: contact.tel || '', adresse: contact.adresse || '', role: 'Partie A' })
    setImportStep('role')
  }

  function handleAdd(e) {
    e.preventDefault()
    if (!form.nom && !form.prenom) return
    dispatch({ type: 'ADD_PARTIE', dossierId: dossier.id, partie: { id: `p-${Date.now()}`, ...form } })
    onClose()
  }

  const filteredContacts = search.length >= 1
    ? contacts.filter(c => `${c.nom} ${c.prenom} ${c.email || ''}`.toLowerCase().includes(search.toLowerCase()))
    : contacts.slice(0, 12)

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl w-full max-w-md mx-4 flex flex-col max-h-[80vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800 shrink-0">
          <div className="flex items-center gap-2">
            {mode !== null && (
              <button onClick={() => { setMode(null); setImportStep('search') }} className="text-dark-500 hover:text-dark-200 p-1 -ml-1">
                <ChevronLeft size={16} />
              </button>
            )}
            <h2 className="text-sm font-semibold text-white">
              {mode === null ? 'Ajouter une partie' : mode === 'import' ? (importStep === 'role' ? 'Choisir le rôle' : 'Importer un contact') : 'Nouveau contact'}
            </h2>
          </div>
          <button onClick={onClose} className="text-dark-500 hover:text-dark-200"><X size={18} /></button>
        </div>

        {mode === null && (
          <div className="p-5 space-y-3">
            <button onClick={() => setMode('nouveau')}
              className="w-full flex items-center gap-3 p-4 rounded-xl border border-dark-700 bg-dark-800 hover:border-dark-600 transition-all text-left">
              <Plus size={18} className="text-primary-400 shrink-0" />
              <div>
                <p className="text-sm font-medium text-dark-100">Nouveau contact</p>
                <p className="text-xs text-dark-500">Saisir les informations manuellement</p>
              </div>
            </button>
            <button onClick={() => setMode('import')}
              className="w-full flex items-center gap-3 p-4 rounded-xl border border-dark-700 bg-dark-800 hover:border-dark-600 transition-all text-left">
              <BookUser size={18} className="text-emerald-400 shrink-0" />
              <div>
                <p className="text-sm font-medium text-dark-100">Importer depuis les contacts</p>
                <p className="text-xs text-dark-500">{contacts.length} contact{contacts.length !== 1 ? 's' : ''} disponible{contacts.length !== 1 ? 's' : ''}</p>
              </div>
            </button>
          </div>
        )}

        {mode === 'import' && importStep === 'search' && (
          <div className="flex-1 overflow-y-auto p-4">
            <div className="relative mb-3">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Rechercher un contact…" className="w-full input-field pl-8" autoFocus />
            </div>
            {dupError && (
              <div className="mb-3 flex items-center gap-2 p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-300">
                <AlertTriangle size={12} className="shrink-0" />{dupError}
              </div>
            )}
            <div className="space-y-1">
              {filteredContacts.map(c => (
                <button key={c.id} onClick={() => handleSelectContact(c)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-dark-800 text-left transition-colors">
                  <div className="w-8 h-8 rounded-full bg-dark-700 flex items-center justify-center shrink-0">
                    <User size={14} className="text-dark-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-dark-100">{c.prenom} {c.nom}</p>
                    {c.email && <p className="text-xs text-dark-500 font-ref truncate">{c.email}</p>}
                  </div>
                </button>
              ))}
              {filteredContacts.length === 0 && (
                <p className="text-center py-6 text-xs text-dark-600">Aucun contact trouvé</p>
              )}
            </div>
          </div>
        )}

        {mode === 'import' && importStep === 'role' && selectedContact && (
          <form onSubmit={handleAdd} className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="flex items-center gap-3 p-3 bg-dark-800 rounded-lg border border-dark-700">
              <div className="w-9 h-9 rounded-full bg-primary-500/20 flex items-center justify-center shrink-0">
                <User size={16} className="text-primary-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-dark-100">{selectedContact.prenom} {selectedContact.nom}</p>
                {selectedContact.email && <p className="text-xs text-dark-500 font-ref">{selectedContact.email}</p>}
              </div>
            </div>
            <div>
              <label className="block text-xs text-dark-400 mb-1">Rôle dans ce dossier</label>
              <select value={form.role} onChange={e => setF('role', e.target.value)} className="w-full input-field">
                {ROLES.map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="btn-primary"><Check size={15} /> Confirmer l'ajout</button>
            </div>
          </form>
        )}

        {mode === 'nouveau' && (
          <form onSubmit={handleAdd} className="flex-1 overflow-y-auto p-5 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-dark-400 mb-1">Prénom</label>
                <input value={form.prenom} onChange={e => setF('prenom', e.target.value)} className="w-full input-field" autoFocus />
              </div>
              <div>
                <label className="block text-xs text-dark-400 mb-1">Nom</label>
                <input value={form.nom} onChange={e => setF('nom', e.target.value)} className="w-full input-field" required />
              </div>
              <div>
                <label className="block text-xs text-dark-400 mb-1">Email</label>
                <input type="email" value={form.email} onChange={e => setF('email', e.target.value)} className="w-full input-field" />
              </div>
              <div>
                <label className="block text-xs text-dark-400 mb-1">Téléphone</label>
                <input value={form.tel} onChange={e => setF('tel', e.target.value)} className="w-full input-field font-ref" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-dark-400 mb-1">Adresse</label>
                <input value={form.adresse} onChange={e => setF('adresse', e.target.value)} className="w-full input-field" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-dark-400 mb-1">Rôle</label>
                <select value={form.role} onChange={e => setF('role', e.target.value)} className="w-full input-field">
                  {ROLES.map(r => <option key={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <button type="submit" className="btn-primary"><Check size={15} /> Ajouter</button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  )
}

// ─── History section ──────────────────────────────────────────────────────────

const HIST_CFG = {
  etape_validee: { Icon: Check, color: 'text-emerald-400', bg: 'bg-emerald-500/15' },
  etape_annulee: { Icon: X, color: 'text-red-400', bg: 'bg-red-500/15' },
  etape_declenchee: { Icon: ChevronRight, color: 'text-blue-400', bg: 'bg-blue-500/15' },
}
const HIST_TYPES = new Set(['etape_validee', 'etape_annulee', 'etape_declenchee'])

function HistorySection({ dossier, allTaches, onOpenDetail }) {
  const { state } = useApp()
  const historique = [...(dossier.historique ?? [])]
    .filter(e => HIST_TYPES.has(e.type))
    .sort((a, b) => b.date.localeCompare(a.date))

  function getUserInitiales(userId) {
    if (!userId) return null
    const u = state.users?.find(u => u.id === userId)
    return u?.initiales ?? null
  }

  return (
    <div className="card">
      <h2 className="text-sm font-semibold text-white mb-3">Historique des étapes</h2>
      {historique.length === 0 ? (
        <p className="text-xs text-dark-600 text-center py-4">Aucune étape enregistrée</p>
      ) : (
        <div className="max-h-72 overflow-y-auto space-y-0 pr-1">
          {historique.map((entry, i) => {
            const cfg = HIST_CFG[entry.type] ?? HIST_CFG.etape_validee
            const { Icon } = cfg
            const canOpen = !!entry.tacheId && allTaches?.some(t => t.id === entry.tacheId)
            const initiales = getUserInitiales(entry.userId) ?? (state.users?.[0]?.initiales)
            return (
              <div
                key={entry.id}
                onClick={() => canOpen && onOpenDetail(entry.tacheId)}
                className={`flex items-start gap-3 py-2.5 rounded-lg transition-colors ${i < historique.length - 1 ? 'border-b border-dark-800' : ''} ${canOpen ? 'cursor-pointer hover:bg-dark-800/50 px-2 -mx-2' : ''}`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${cfg.bg}`}>
                  <Icon size={11} className={cfg.color} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-dark-200">{entry.texte}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-xs text-dark-600 font-ref">
                      {new Date(entry.date).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                    {initiales && (
                      <span className="text-xs font-ref font-semibold text-dark-600 bg-dark-800 px-1.5 py-0.5 rounded">{initiales}</span>
                    )}
                  </div>
                </div>
                {canOpen && <ChevronRight size={12} className="text-dark-700 shrink-0 mt-1.5" />}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── Synthèse Tab ─────────────────────────────────────────────────────────────

function SyntheseTab({ dossier, dispatch, isReadOnly = false }) {
  const { typeOptions, typeBadge } = useTypeConfig()
  const { state } = useApp()
  const [showAddPartieModal, setShowAddPartieModal] = useState(false)
  const [editParty, setEditParty] = useState(null)
  const [addingTask, setAddingTask] = useState(false)
  const [showDocModal, setShowDocModal] = useState(false)
  const [dragIdx, setDragIdx] = useState(null)
  const [dragOverIdx, setDragOverIdx] = useState(null)
  const [showNoteModal, setShowNoteModal] = useState(false)
  const [expandedNote, setExpandedNote] = useState(null)
  const [editNoteObj, setEditNoteObj] = useState(null)
  const [showAllNotes, setShowAllNotes] = useState(false)
  const [selectedTacheId, setSelectedTacheId] = useState(null)
  const [confirmState, setConfirmState] = useState(null)
  const [editingRef, setEditingRef] = useState(false)
  const [refDraft, setRefDraft] = useState('')
  const [copiedRef, setCopiedRef] = useState(false)
  const [sousTypeOpen, setSousTypeOpen] = useState(false)
  const sousTypeRef = useRef(null)

  useEffect(() => {
    if (!sousTypeOpen) return
    function onDown(e) { if (!sousTypeRef.current?.contains(e.target)) setSousTypeOpen(false) }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [sousTypeOpen])

  function saveEditRef() {
    if (refDraft.trim() && refDraft.trim() !== dossier.id) dispatch({ type: 'UPDATE_DOSSIER', id: dossier.id, changes: { id: refDraft.trim() } })
    setEditingRef(false)
  }
  function copyRef() {
    navigator.clipboard.writeText(dossier.id).catch(() => {})
    setCopiedRef(true)
    setTimeout(() => setCopiedRef(false), 1500)
  }

  function deleteNote(noteId) {
    dispatch({ type: 'UPDATE_DOSSIER', id: dossier.id, changes: { notesList: (dossier.notesList ?? []).filter(n => n.id !== noteId) } })
  }

  function handleReset() {
    setConfirmState({
      title: 'Réinitialiser la procédure',
      warning: 'Toutes les étapes repasseront à "À faire" et les branches conditionnelles seront masquées.',
      confirmLabel: 'Réinitialiser',
      onConfirm: () => dispatch({ type: 'UPDATE_DOSSIER', id: dossier.id, changes: {
        taches: dossier.taches.map((t, i) => ({ ...t, statut: 'pending', visible: i === 0 })),
      }}),
    })
  }

  const selectedTache = selectedTacheId ? dossier.taches.find(t => t.id === selectedTacheId) ?? null : null

  const done = dossier.taches.filter(t => t.statut === 'done').length
  const pct = dossier.taches.length ? Math.round((done / dossier.taches.length) * 100) : 0
  const notesList = [...(dossier.notesList ?? [])].sort((a, b) => b.date.localeCompare(a.date))
  const visibleNotes = showAllNotes ? notesList : notesList.slice(0, 3)

  return (
    <div className="space-y-5">
      {/* 1. Infos générales */}
      <div className="card grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="group/ref">
          <p className="text-xs text-dark-500 mb-1">Référence</p>
          {editingRef ? (
            <input value={refDraft} onChange={e => setRefDraft(e.target.value)}
              onBlur={saveEditRef}
              onKeyDown={e => { if (e.key === 'Enter') saveEditRef(); if (e.key === 'Escape') setEditingRef(false) }}
              className="font-ref text-primary-400 bg-transparent border-b border-primary-500 outline-none text-sm px-0.5 w-full" autoFocus />
          ) : (
            <div className="flex items-center gap-1">
              <span className="text-sm font-ref text-primary-400">{dossier.id}</span>
              {!isReadOnly && <button onClick={() => { setRefDraft(dossier.id); setEditingRef(true) }}
                className="opacity-0 group-hover/ref:opacity-100 text-dark-700 hover:text-dark-300 transition-all p-0.5">
                <Pencil size={10} />
              </button>}
              <button onClick={copyRef}
                className="opacity-0 group-hover/ref:opacity-100 text-dark-700 hover:text-dark-300 transition-all p-0.5">
                {copiedRef ? <span className="text-xs text-emerald-400 font-sans">Copié !</span> : <Copy size={10} />}
              </button>
            </div>
          )}
        </div>
        <div>
          <p className="text-xs text-dark-500 mb-1">Type</p>
          {(() => {
            const hasValidated = dossier.taches.some(t => t.statut === 'done')
            if (isReadOnly || hasValidated) return (
              <div className="relative group/typelocked">
                <span className="text-sm font-ref text-dark-300">{dossier.type}</span>
                {hasValidated && (
                  <div className="absolute left-0 top-full mt-1 z-20 pointer-events-none hidden group-hover/typelocked:block bg-dark-800 border border-dark-700 rounded-lg px-3 py-2 text-xs text-amber-400 w-56 shadow-lg">
                    Impossible de modifier le type après validation d'une étape.
                  </div>
                )}
              </div>
            )
            return (
              <EditableBadge value={dossier.type} options={typeOptions} colorMap={typeBadge}
                onChange={v => {
                  setConfirmState({
                    title: 'Changer le type ?',
                    warning: 'Changer le type réinitialisera le workflow. Les étapes en cours seront perdues.',
                    confirmLabel: 'Confirmer',
                    onConfirm: () => {
                      const newTaches = generateTasksFromWorkflow(state.workflows[v] ?? [], dossier.ouverture)
                      dispatch({ type: 'UPDATE_DOSSIER', id: dossier.id, changes: { type: v, taches: newTaches } })
                    },
                  })
                }} />
            )
          })()}
        </div>
        <div>
          <p className="text-xs text-dark-500 mb-1">Statut</p>
          {isReadOnly
            ? <span className="text-sm font-ref text-dark-300">{dossier.statut}</span>
            : <EditableBadge value={dossier.statut} options={STATUS_OPTIONS} colorMap={STATUS_BADGE}
                onChange={v => dispatch({ type: 'UPDATE_DOSSIER', id: dossier.id, changes: { statut: v } })} />
          }
        </div>
        <div>
          <p className="text-xs text-dark-500 mb-1">Médiateur</p>
          <p className="text-sm font-ref text-dark-200">{dossier.mediateur}</p>
        </div>
        <div>
          <p className="text-xs text-dark-500 mb-1">Ouverture</p>
          <p className="text-sm font-ref text-dark-300">{formatDate(dossier.ouverture)}</p>
        </div>
        <div>
          <p className="text-xs text-dark-500 mb-1">Sous-type</p>
          {isReadOnly ? (
            <p className="text-sm font-ref text-dark-300">{dossier.sousType || '—'}</p>
          ) : (state.sousTypes?.[dossier.type] ?? []).length > 0 ? (
            <div className="relative" ref={sousTypeRef}>
              <button type="button" onClick={() => setSousTypeOpen(o => !o)}
                className="flex items-center gap-1.5 text-sm text-dark-200 hover:text-white transition-colors group">
                <span className="font-ref">{dossier.sousType || <span className="text-dark-500 text-sm">—</span>}</span>
                <ChevronDown size={12} className="text-dark-600 group-hover:text-dark-400 transition-colors" />
              </button>
              {sousTypeOpen && (
                <div className="absolute top-full mt-1 left-0 z-30 bg-dark-800 border border-dark-700 rounded-xl shadow-2xl min-w-40 overflow-hidden">
                  {(state.sousTypes[dossier.type] ?? []).map(st => (
                    <button key={st} type="button"
                      onClick={() => {
                        const next = dossier.sousType === st ? '' : st
                        dispatch({ type: 'UPDATE_DOSSIER', id: dossier.id, changes: { sousType: next } })
                        setSousTypeOpen(false)
                      }}
                      className={`w-full px-3 py-2 text-xs text-left transition-colors flex items-center gap-2 ${dossier.sousType === st ? 'text-primary-300 bg-primary-500/10' : 'text-dark-300 hover:bg-dark-700'}`}>
                      {dossier.sousType === st && <Check size={10} className="shrink-0" />}
                      {st}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm font-ref text-dark-500">—</p>
          )}
        </div>
        <div>
          <p className="text-xs text-dark-500 mb-1">Prochaine action</p>
          {(() => {
            if (!dossier.taches.length) return <p className="text-sm text-dark-600">—</p>
            const next = dossier.taches.find(t => t.visible && t.statut !== 'done')
            if (!next) return <p className="text-sm font-medium text-emerald-400">Dossier complété</p>
            return <p className="text-sm text-dark-200 truncate" title={next.titre}>{next.titre}</p>
          })()}
        </div>
        <div className="col-span-2">
          <p className="text-xs text-dark-500 mb-1">Progression</p>
          <div className="flex items-center gap-3">
            <div className="flex-1 h-1.5 bg-dark-800 rounded-full overflow-hidden">
              <div className="h-full bg-primary-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-xs font-ref text-dark-400">{done}/{dossier.taches.length}</span>
          </div>
        </div>
      </div>

      {/* 2. Notes */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white">Notes</h2>
          {!isReadOnly && <button onClick={() => setShowNoteModal(true)} className="btn-primary py-1.5 text-xs">
            <Plus size={13} /> Ajouter
          </button>}
        </div>
        {notesList.length === 0 ? (
          <p className="text-xs text-dark-600 text-center py-4">Aucune note — cliquez sur Ajouter</p>
        ) : (
          <>
            <div className={`space-y-2 ${showAllNotes && notesList.length > 3 ? 'max-h-80 overflow-y-auto pr-1' : ''}`}>
              {visibleNotes.map(n => (
                <div key={n.id} className="group flex items-start gap-3 p-3 bg-dark-800 rounded-lg border border-dark-700">
                  <StickyNote size={13} className="text-amber-400 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-semibold text-dark-300">{n.groupe}</span>
                      <span className="text-xs text-dark-600 font-ref">{formatDate(n.date)}</span>
                    </div>
                    {expandedNote === n.id ? (
                      <p className="text-xs text-dark-200 whitespace-pre-wrap">{n.contenu}</p>
                    ) : (
                      <p className="text-xs text-dark-400">
                        {n.contenu.slice(0, 50)}
                        {n.contenu.length > 50 && (
                          <>
                            <span className="text-dark-600">… </span>
                            <button
                              onClick={() => setExpandedNote(n.id)}
                              className="text-primary-400 hover:text-primary-300 transition-colors">
                              Lire la suite
                            </button>
                          </>
                        )}
                      </p>
                    )}
                    {expandedNote === n.id && n.contenu.length > 50 && (
                      <button onClick={() => setExpandedNote(null)} className="text-xs text-dark-500 hover:text-dark-300 mt-1 transition-colors">
                        Réduire
                      </button>
                    )}
                  </div>
                  {!isReadOnly && (
                    <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-all shrink-0">
                      <button onClick={() => setEditNoteObj(n)} className="text-dark-600 hover:text-primary-400 transition-colors p-1">
                        <Pencil size={11} />
                      </button>
                      <button onClick={() => deleteNote(n.id)} className="text-dark-700 hover:text-red-400 transition-all p-1">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            {notesList.length > 3 && (
              <button onClick={() => setShowAllNotes(s => !s)} className="mt-2 text-xs text-dark-500 hover:text-dark-300 transition-colors">
                {showAllNotes ? 'Réduire' : `Voir tout (${notesList.length})`}
              </button>
            )}
          </>
        )}
      </div>

      {/* 3. Procédure */}
      {(() => {
        const allTasksDone = dossier.taches.length > 0 && dossier.taches.every(t => t.statut === 'done')
        return (
      <div className={`card transition-colors ${allTasksDone ? 'border-green-500' : ''}`}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-white">
            Procédure — {dossier.type}
            {allTasksDone && <span className="ml-2 text-xs font-normal text-green-400">✓ Terminé</span>}
          </h2>
          <div className="flex items-center gap-2">
            {!isReadOnly && <button onClick={handleReset}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-dark-500 hover:text-red-400 hover:bg-dark-800 border border-dark-700 transition-all">
              <RotateCcw size={12} /> Réinitialiser
            </button>}
            {!isReadOnly && <button onClick={() => setShowDocModal(true)} className="btn-secondary py-1.5 text-xs">
              <FileText size={13} /> Générer un document
            </button>}
          </div>
        </div>

        <div className="relative">
          <div className="absolute left-3.5 top-0 bottom-0 w-px bg-dark-700" />
          <div className="space-y-0.5">
            {(() => {
              const activeTacheId = dossier.taches.find(t => t.visible && t.statut !== 'done')?.id
              return dossier.taches.map((t, i) => {
                const draggable = t.manuallyAdded || t.type !== 'jalon'
                return (
                  <TaskRow key={t.id} tache={t} dossierId={dossier.id} dispatch={dispatch} allTaches={dossier.taches}
                    onOpenDetail={() => setSelectedTacheId(t.id)} ouverture={dossier.ouverture}
                    isActive={t.id === activeTacheId}
                    isDraggable={draggable && !isReadOnly}
                    isDragging={dragIdx === i}
                    isDragOver={dragOverIdx === i}
                    onDragStart={() => setDragIdx(i)}
                    onDragOver={() => setDragOverIdx(i)}
                    onDrop={() => {
                      if (dragIdx !== null && dragIdx !== i) {
                        dispatch({ type: 'REORDER_TACHES', dossierId: dossier.id, from: dragIdx, to: i })
                      }
                      setDragIdx(null); setDragOverIdx(null)
                    }}
                    onDragEnd={() => { setDragIdx(null); setDragOverIdx(null) }}
                  />
                )
              })
            })()}

            {!isReadOnly && (addingTask ? (
              <AddTaskForm dossierId={dossier.id} dispatch={dispatch} onClose={() => setAddingTask(false)} partiesPrenantes={dossier.partiesPrenantes} />
            ) : (
              <button onClick={() => setAddingTask(true)}
                className="relative w-full pl-9 pr-2 py-2 flex items-center gap-2 text-xs text-dark-600 hover:text-primary-400 transition-colors group">
                <div className="absolute left-1 w-5 h-5 rounded-full border-2 border-dashed border-dark-700 group-hover:border-primary-500/40 flex items-center justify-center">
                  <Plus size={10} />
                </div>
                Ajouter une étape
              </button>
            ))}
          </div>
        </div>
      </div>
        )
      })()}

      {/* 4. Parties prenantes */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-white">Parties prenantes</h2>
          {!isReadOnly && <button onClick={() => setShowAddPartieModal(true)} className="btn-primary py-1.5 text-xs">
            <Plus size={14} /> Ajouter
          </button>}
        </div>

        {dossier.partiesPrenantes.length === 0 ? (
          <p className="text-sm text-dark-600 text-center py-6">Aucune partie enregistrée</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {dossier.partiesPrenantes.map(p => (
              <div key={p.id} className="flex items-start gap-3 p-3 bg-dark-800 rounded-lg border border-dark-700 group">
                <div className="w-9 h-9 rounded-full bg-primary-500/20 flex items-center justify-center shrink-0">
                  <User size={16} className="text-primary-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-white">{p.prenom} {p.nom}</span>
                    <span className="badge-gray">{p.role}</span>
                  </div>
                  <div className={`flex items-center gap-1.5 text-xs font-ref ${p.email ? 'text-dark-400' : 'text-dark-700'}`}>
                    <Mail size={11} className="shrink-0" />{p.email || <span className="italic">—</span>}
                  </div>
                  <div className={`flex items-center gap-1.5 text-xs font-ref mt-0.5 ${p.tel ? 'text-dark-400' : 'text-dark-700'}`}>
                    <Phone size={11} className="shrink-0" />{p.tel || <span className="italic">—</span>}
                  </div>
                  <div className={`flex items-center gap-1.5 text-xs mt-0.5 ${p.adresse ? 'text-dark-500' : 'text-dark-700'}`}>
                    <Home size={11} className="shrink-0" />{p.adresse || <span className="italic">—</span>}
                  </div>
                </div>
                {!isReadOnly && (
                  <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-all shrink-0">
                    <button onClick={() => setEditParty(p)}
                      className="text-dark-600 hover:text-primary-400 transition-colors p-1">
                      <Pencil size={12} />
                    </button>
                    <button onClick={() => dispatch({ type: 'REMOVE_PARTIE', dossierId: dossier.id, partieId: p.id })}
                      className="text-dark-700 hover:text-red-400 transition-colors p-1">
                      <X size={14} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>


      {showDocModal && <DocumentModal dossier={dossier} onClose={() => setShowDocModal(false)} />}
      {showNoteModal && <NoteModal dossier={dossier} dispatch={dispatch} onClose={() => setShowNoteModal(false)} />}
      {editNoteObj && <NoteModal dossier={dossier} dispatch={dispatch} onClose={() => setEditNoteObj(null)} existing={editNoteObj} />}
      {editParty && <EditPartyModal partie={editParty} dossierId={dossier.id} dispatch={dispatch} onClose={() => setEditParty(null)} />}
      {showAddPartieModal && <AddPartieModal dossier={dossier} dispatch={dispatch} contacts={state.contacts} onClose={() => setShowAddPartieModal(false)} />}
      {selectedTache && <TacheDetailPanel key={selectedTache.id} tache={selectedTache} dossier={dossier} allTaches={dossier.taches} dispatch={dispatch} onClose={() => setSelectedTacheId(null)} />}
      {confirmState && <ConfirmModal {...confirmState} onClose={() => setConfirmState(null)} />}
    </div>
  )
}

// ─── Agenda Tab ───────────────────────────────────────────────────────────────

function AgendaTab({ dossier, events, eventColors, dispatch }) {
  const [showNewEvent, setShowNewEvent] = useState(false)
  const [calMode, setCalMode] = useState('list')
  const [calView, setCalView] = useState('month')
  const [currentDate, setCurrentDate] = useState(new Date())
  const [newEventDate, setNewEventDate] = useState(null)
  const [newEventTime, setNewEventTime] = useState(null)

  const dosEvents = events.filter(e => e.dossierId === dossier.id)
    .sort((a, b) => `${a.date}${a.heure}` < `${b.date}${b.heure}` ? -1 : 1)

  const workflowSeances = dossier.taches
    .filter(t => t.type === 'séance' && t.echeance && t.statut !== 'done')
    .map(t => ({ id: `wf-${t.id}`, titre: t.titre, date: t.echeance, heure: t.heure || '', heureEnd: '', lieu: t.lieu || '', isWorkflow: true }))
    .sort((a, b) => a.date < b.date ? -1 : 1)

  const allEvents = [
    ...workflowSeances,
    ...dosEvents.filter(e => e.fromWorkflow || !e.tacheId || !dossier.taches.find(t => t.id === e.tacheId && t.type === 'séance')),
  ].sort((a, b) => `${a.date}${a.heure}` < `${b.date}${b.heure}` ? -1 : 1)

  const obligations = dossier.taches
    .filter(t => t.echeance && t.statut !== 'done')
    .sort((a, b) => a.echeance < b.echeance ? -1 : 1)

  const tacheItems = (dossier.taches ?? [])
    .filter(t => t.echeance)
    .map(t => ({
      id: `tache-${dossier.id}-${t.id}`,
      titre: t.titre,
      date: t.echeance,
      dossierId: dossier.id,
      dossierParties: dossier.parties,
      tacheType: t.type,
      statut: t.statut,
    }))

  function getColor(colorId) {
    return eventColors.find(c => c.id === colorId)?.hex ?? '#3309ff'
  }

  const month = currentDate.getMonth()
  const year = currentDate.getFullYear()
  const weekStart = getWeekStart(currentDate)

  function prev() {
    setCurrentDate(d => {
      const n = new Date(d)
      if (calView === 'month') n.setMonth(n.getMonth() - 1)
      else n.setDate(n.getDate() - 7)
      return n
    })
  }
  function next() {
    setCurrentDate(d => {
      const n = new Date(d)
      if (calView === 'month') n.setMonth(n.getMonth() + 1)
      else n.setDate(n.getDate() + 7)
      return n
    })
  }
  function weekRangeLabel() {
    const end = new Date(weekStart); end.setDate(end.getDate() + 6)
    const fmt = d => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
    return `${fmt(weekStart)} – ${fmt(end)} ${end.getFullYear()}`
  }
  function handleCalNewEvent(dateStr, time = null) {
    setNewEventDate(dateStr); setNewEventTime(time); setShowNewEvent(true)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 card">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-white">Événements du dossier ({allEvents.length})</h2>
            <div className="flex rounded-lg border border-dark-700 overflow-hidden">
              <button onClick={() => setCalMode('list')}
                className={`px-3 py-1 text-xs font-medium transition-colors ${calMode === 'list' ? 'bg-primary-500 text-white' : 'text-dark-400 hover:text-dark-200 bg-dark-800'}`}>
                Liste
              </button>
              <button onClick={() => setCalMode('calendar')}
                className={`px-3 py-1 text-xs font-medium transition-colors ${calMode === 'calendar' ? 'bg-primary-500 text-white' : 'text-dark-400 hover:text-dark-200 bg-dark-800'}`}>
                Calendrier
              </button>
            </div>
          </div>
          <button onClick={() => { setNewEventDate(null); setNewEventTime(null); setShowNewEvent(true) }} className="btn-primary py-1.5 text-xs">
            <Plus size={13} /> Créer événement ou tâche
          </button>
        </div>

        {calMode === 'list' ? (
          allEvents.length === 0 ? (
            <p className="text-sm text-dark-600 text-center py-8">Aucun événement associé</p>
          ) : (
            <div className="space-y-2">
              {allEvents.map(ev => {
                const isWorkflow = !!(ev.isWorkflow || ev.fromWorkflow)
                const color = isWorkflow ? '#10b981' : getColor(ev.colorId)
                const isUpcoming = ev.date >= new Date().toISOString().slice(0, 10)
                return (
                  <div key={ev.id} className="flex items-start gap-3 p-3 rounded-lg border"
                    style={{ borderColor: color + '40', backgroundColor: color + '10' }}>
                    <div className="w-1.5 self-stretch rounded-full shrink-0" style={{ backgroundColor: color }} />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <span className="text-sm font-medium text-dark-100">{ev.titre}</span>
                        {isWorkflow && <span className="text-xs px-1.5 py-0.5 rounded border bg-emerald-500/15 border-emerald-500/30 text-emerald-300">Workflow</span>}
                        {isUpcoming && <span className="badge-blue">À venir</span>}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-dark-400 font-ref">
                        <span>{formatDate(ev.date)}</span>
                        {ev.heure && <span>{ev.heure}{ev.heureEnd ? `–${ev.heureEnd}` : ''}</span>}
                        {ev.lieu && <span className="flex items-center gap-1"><MapPin size={11} />{ev.lieu}</span>}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        ) : (
          <div>
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <div className="flex rounded-lg border border-dark-700 overflow-hidden">
                {(['month', 'week']).map(v => (
                  <button key={v} onClick={() => setCalView(v)}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${calView === v ? 'bg-dark-700 text-white' : 'text-dark-500 hover:text-dark-300 bg-dark-800'}`}>
                    {v === 'month' ? 'Mois' : 'Semaine'}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                <button onClick={prev} className="p-1.5 rounded text-dark-400 hover:text-dark-100 hover:bg-dark-800 transition-colors">
                  <ChevronLeft size={15} />
                </button>
                <span className="text-xs font-semibold text-white min-w-32 text-center">
                  {calView === 'month' ? `${AGENDA_MONTHS[month]} ${year}` : weekRangeLabel()}
                </span>
                <button onClick={next} className="p-1.5 rounded text-dark-400 hover:text-dark-100 hover:bg-dark-800 transition-colors">
                  <ChevronRight size={15} />
                </button>
              </div>
              <button onClick={() => setCurrentDate(new Date())}
                className="px-2.5 py-1 rounded border border-dark-700 text-xs text-dark-400 hover:text-dark-200 hover:bg-dark-800 transition-colors">
                Aujourd'hui
              </button>
            </div>
            {calView === 'month' ? (
              <MonthView year={year} month={month} events={allEvents} tacheItems={tacheItems} eventColors={eventColors} onDayClick={handleCalNewEvent} />
            ) : (
              <WeekView weekStart={weekStart} events={allEvents} tacheItems={tacheItems} eventColors={eventColors} dispatch={dispatch} onNewEvent={handleCalNewEvent} />
            )}
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="text-sm font-semibold text-white mb-4">Échéances à venir</h2>
        {obligations.length === 0 ? (
          <p className="text-xs text-dark-600 text-center py-6">Aucune échéance planifiée</p>
        ) : (
          <div className="space-y-2">
            {obligations.map(t => {
              const days = daysUntil(t.echeance)
              const cls = urgencyClass(days)
              return (
                <div key={t.id} className="p-2.5 rounded-lg bg-dark-800 border border-dark-700">
                  <p className="text-xs font-medium text-dark-100 mb-1">{t.titre}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-ref text-dark-500">{formatDate(t.echeance)}</span>
                    <span className={cls}>{days !== null ? (days < 0 ? 'En retard' : `${days}j`) : '—'}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
      {showNewEvent && <NewEventModal defaultDossierId={dossier.id} defaultDate={newEventDate} defaultTime={newEventTime} onClose={() => { setShowNewEvent(false); setNewEventDate(null); setNewEventTime(null) }} />}
    </div>
  )
}

// ─── Facturation Tab ──────────────────────────────────────────────────────────

function FacturationTab({ dossier, dispatch, tarifs }) {
  const [viewPill, setViewPill] = useState('a_facturer')
  const [billingType, setBillingType] = useState('forfait')
  const [form, setForm] = useState({ description: '', montant: '' })
  const [hourlyForm, setHourlyForm] = useState({ description: '', heures: '', minutes: 0, tauxHoraire: tarifs.tauxHoraire ?? 120 })
  const [showCreerModal, setShowCreerModal] = useState(false)
  const [editingDateItemId, setEditingDateItemId] = useState(null)
  const [editingDateValue, setEditingDateValue] = useState('')
  const [encaissModalId, setEncaissModalId] = useState(null) // factureId
  const [encaissForm, setEncaissForm] = useState({ montant: '', date: new Date().toISOString().slice(0, 10), mode: 'Virement', note: '' })
  const [confirmEncaissRemove, setConfirmEncaissRemove] = useState(null) // { factureId, encaissementId }

  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }
  function setH(k, v) { setHourlyForm(f => ({ ...f, [k]: v })) }

  function handleAdd(e) {
    e.preventDefault()
    dispatch({
      type: 'ADD_FACTURE_ITEM',
      dossierId: dossier.id,
      item: { id: `fi-${Date.now()}`, ...form, date: new Date().toISOString().slice(0, 10), billingType: 'forfait', statut: 'a_facturer' },
    })
    setForm({ description: '', montant: '' })
  }

  function handleAddHourly(e) {
    e.preventDefault()
    const totalHeures = parseFloat(hourlyForm.heures || 0) + (hourlyForm.minutes / 60)
    const montant = totalHeures * parseFloat(hourlyForm.tauxHoraire)
    dispatch({
      type: 'ADD_FACTURE_ITEM',
      dossierId: dossier.id,
      item: {
        id: `fi-${Date.now()}`,
        description: hourlyForm.description,
        montant,
        heures: parseFloat(hourlyForm.heures || 0),
        minutes: hourlyForm.minutes,
        tauxHoraire: parseFloat(hourlyForm.tauxHoraire),
        date: new Date().toISOString().slice(0, 10),
        billingType: 'horaire',
        statut: 'a_facturer',
      },
    })
    setHourlyForm({ description: '', heures: '', minutes: 0, tauxHoraire: tarifs.tauxHoraire ?? 120 })
  }

  function quickAdd(description, montant) {
    dispatch({
      type: 'ADD_FACTURE_ITEM',
      dossierId: dossier.id,
      item: { id: `fi-${Date.now()}`, description, montant, date: new Date().toISOString().slice(0, 10), billingType: 'forfait', statut: 'a_facturer' },
    })
  }

  const itemsAFacturer = dossier.factureItems.filter(i => !i.statut || i.statut === 'a_facturer')
  const itemsFacturees = dossier.factureItems.filter(i => i.statut === 'facturee')
  const factures = dossier.factures ?? []

  const totalAFacturer = itemsAFacturer.reduce((s, i) => s + Number(i.montant), 0)
  const totalFacture = itemsFacturees.reduce((s, i) => s + Number(i.montant), 0)
  const totalAll = dossier.factureItems.reduce((s, i) => s + Number(i.montant), 0)

  const totalForfait = dossier.factureItems.filter(i => i.billingType !== 'horaire').reduce((s, i) => s + Number(i.montant), 0)
  const totalHoraire = dossier.factureItems.filter(i => i.billingType === 'horaire').reduce((s, i) => s + Number(i.montant), 0)

  const isFamiliale = dossier.type !== 'Consommation'
  const hourlyMontant = (parseFloat(hourlyForm.heures || 0) + (hourlyForm.minutes || 0) / 60) * parseFloat(hourlyForm.tauxHoraire || 0)

  const displayItems = viewPill === 'a_facturer' ? itemsAFacturer : itemsFacturees
  const displayTotal = viewPill === 'a_facturer' ? totalAFacturer : totalFacture

  const donutBillingType = [
    { label: 'Forfait', value: totalForfait, color: '#3309ff' },
    { label: 'Horaire', value: totalHoraire, color: '#a855f7' },
  ]
  const totalEncaisse = factures.reduce((s, fac) => s + (fac.encaissements ?? []).reduce((si, e) => si + Number(e.montant), 0), 0)
  const totalRestant = factures.reduce((s, fac) => {
    const enc = (fac.encaissements ?? []).reduce((si, e) => si + Number(e.montant), 0)
    return s + Math.max(0, Number(fac.montant) - enc)
  }, 0)
  const donutFacturation = [
    { label: 'À facturer', value: totalAFacturer, color: '#f59e0b' },
    { label: 'Encaissé', value: totalEncaisse, color: '#10b981' },
    { label: 'Restant dû', value: totalRestant, color: '#3b82f6' },
  ]

  return (
    <div className="space-y-5">
      {/* Prestations */}
      <div className="card p-0 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800 flex-wrap gap-2">
          <h2 className="text-sm font-semibold text-white">Prestations</h2>
          <div className="flex items-center gap-2">
            {viewPill === 'a_facturer' && (
              <button onClick={() => setShowCreerModal(true)} disabled={itemsAFacturer.length === 0}
                className="btn-primary py-1.5 text-xs disabled:opacity-40 disabled:cursor-not-allowed">
                <FileText size={13} /> Créer une facture
              </button>
            )}
            <div className="flex gap-0.5 p-1 bg-dark-800 border border-dark-700 rounded-lg">
              <button onClick={() => setViewPill('a_facturer')}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${viewPill === 'a_facturer' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'text-dark-500 hover:text-dark-300'}`}>
                À facturer ({itemsAFacturer.length})
              </button>
              <button onClick={() => setViewPill('facturees')}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${viewPill === 'facturees' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'text-dark-500 hover:text-dark-300'}`}>
                Facturées ({itemsFacturees.length})
              </button>
            </div>
          </div>
        </div>

        {displayItems.length === 0 ? (
          <div className="text-center py-10 text-dark-600">
            <FileText size={24} className="mx-auto mb-2" />
            <p className="text-sm">{viewPill === 'a_facturer' ? 'Aucune prestation à facturer' : 'Aucune prestation facturée'}</p>
          </div>
        ) : (
          <>
            <table className="w-full">
              <thead className="border-b border-dark-800 bg-dark-950/50">
                <tr>
                  <th className="table-header text-left py-3 px-5">Description</th>
                  <th className="table-header text-left py-3 px-5">Date</th>
                  <th className="table-header text-right py-3 px-5">Montant</th>
                  <th className="table-header py-3 px-5" />
                </tr>
              </thead>
              <tbody>
                {displayItems.map(item => (
                  <tr key={item.id} className="table-row">
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        {item.billingType === 'horaire' && (
                          <span className="badge-purple py-0.5">{item.heures}h{item.minutes ? `${item.minutes}min` : ''} × {item.tauxHoraire}€</span>
                        )}
                        {item.description}
                      </div>
                    </td>
                    <td className="table-cell font-ref text-dark-400">
                      {editingDateItemId === item.id ? (
                        <DateInput
                          value={editingDateValue}
                          onChange={v => {
                            setEditingDateValue(v)
                            if (v) dispatch({ type: 'UPDATE_FACTURE_ITEM', dossierId: dossier.id, itemId: item.id, changes: { date: v } })
                          }}
                          className="py-0.5 text-xs w-32"
                        />
                      ) : (
                        <button onClick={() => { setEditingDateItemId(item.id); setEditingDateValue(item.date ?? '') }}
                          className="hover:text-primary-300 transition-colors text-left">
                          {formatDate(item.date)}
                        </button>
                      )}
                    </td>
                    <td className="table-cell text-right font-semibold text-emerald-400 font-ref">{Number(item.montant).toLocaleString('fr-FR')} €</td>
                    <td className="table-cell text-center">
                      {viewPill === 'a_facturer' && (
                        <button onClick={() => dispatch({ type: 'REMOVE_FACTURE_ITEM', dossierId: dossier.id, itemId: item.id })}
                          className="text-dark-600 hover:text-red-400 transition-colors">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-end px-5 py-3 border-t border-dark-800">
              <span className="text-sm font-semibold text-white font-ref">Total : {displayTotal.toLocaleString('fr-FR')} €</span>
            </div>
          </>
        )}
      </div>

      {/* Ajouter une prestation */}
      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Ajouter une prestation</h2>
          <div className="flex gap-1 p-1 bg-dark-800 border border-dark-700 rounded-lg">
            <button onClick={() => setBillingType('forfait')}
              className={`px-3 py-1 rounded text-xs font-medium transition-colors ${billingType === 'forfait' ? 'bg-dark-700 text-white' : 'text-dark-500 hover:text-dark-300'}`}>
              Forfait
            </button>
            <button onClick={() => setBillingType('horaire')}
              className={`px-3 py-1 rounded text-xs font-medium transition-colors ${billingType === 'horaire' ? 'bg-dark-700 text-white' : 'text-dark-500 hover:text-dark-300'}`}>
              Horaire
            </button>
          </div>
        </div>

        {billingType === 'forfait' ? (
          <>
            <div>
              <p className="text-xs text-dark-500 mb-2">Suggestions tarifaires</p>
              <div className="flex flex-wrap gap-2">
                {isFamiliale ? (
                  <>
                    <button
                      onClick={() => quickAdd(`Séance — Niveau 1 (${tarifs.nbPersonnesDefaut} pers.)`, tarifs.familialeNiveau1 * tarifs.nbPersonnesDefaut)}
                      className="px-3 py-1.5 rounded-lg border border-dark-700 bg-dark-800 hover:border-primary-500/40 hover:text-primary-300 text-xs text-dark-300 transition-all">
                      Niveau 1 — {(tarifs.familialeNiveau1 * tarifs.nbPersonnesDefaut).toLocaleString('fr-FR')} €
                    </button>
                    <button
                      onClick={() => quickAdd(`Séance — Niveau 2 (${tarifs.nbPersonnesDefaut} pers.)`, tarifs.familialeNiveau2 * tarifs.nbPersonnesDefaut)}
                      className="px-3 py-1.5 rounded-lg border border-dark-700 bg-dark-800 hover:border-primary-500/40 hover:text-primary-300 text-xs text-dark-300 transition-all">
                      Niveau 2 — {(tarifs.familialeNiveau2 * tarifs.nbPersonnesDefaut).toLocaleString('fr-FR')} €
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => quickAdd('Honoraires professionnel — Médiation consommation', tarifs.consommationHonoraires)}
                    className="px-3 py-1.5 rounded-lg border border-dark-700 bg-dark-800 hover:border-primary-500/40 hover:text-primary-300 text-xs text-dark-300 transition-all">
                    Honoraires prof. — {tarifs.consommationHonoraires.toLocaleString('fr-FR')} €
                  </button>
                )}
              </div>
            </div>
            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label className="block text-xs text-dark-400 mb-1">Description</label>
                <input value={form.description} onChange={e => setF('description', e.target.value)}
                  placeholder="Ex : Médiation familiale — séance 4" className="w-full input-field" required />
              </div>
              <div className="flex items-end gap-3">
                <div className="w-44">
                  <label className="block text-xs text-dark-400 mb-1">Montant (€)</label>
                  <NumberInput value={form.montant} onChange={v => setF('montant', v)} step={50} className="w-full" placeholder="350" />
                </div>
                <button type="submit" className="btn-primary shrink-0"><Plus size={16} /> Ajouter</button>
              </div>
            </form>
          </>
        ) : (
          <form onSubmit={handleAddHourly} className="space-y-3">
            <div>
              <label className="block text-xs text-dark-400 mb-1">Description</label>
              <input value={hourlyForm.description} onChange={e => setH('description', e.target.value)}
                placeholder="Ex : Consultation — étude du dossier" className="w-full input-field" required />
            </div>
            <div className="grid grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-dark-400 mb-1">H</label>
                <NumberInput value={hourlyForm.heures} onChange={v => setH('heures', v)} className="w-full" placeholder="0" />
              </div>
              <div>
                <label className="block text-xs text-dark-400 mb-1">min</label>
                <select value={hourlyForm.minutes} onChange={e => setH('minutes', Number(e.target.value))} className="w-full input-field font-ref">
                  {[0, 15, 30, 45].map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-dark-400 mb-1">Taux (€/h)</label>
                <input type="number" min="0" value={hourlyForm.tauxHoraire}
                  onChange={e => setH('tauxHoraire', e.target.value)} className="w-full input-field font-ref" required />
              </div>
              <div>
                <label className="block text-xs text-dark-400 mb-1">Montant calculé</label>
                <div className="input-field font-ref text-emerald-400 bg-dark-950">
                  {hourlyMontant.toLocaleString('fr-FR')} €
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="btn-primary"><Plus size={16} /> Ajouter</button>
            </div>
          </form>
        )}
      </div>

      {/* Deux donuts côte à côte */}
      {dossier.factureItems.length > 0 && (
        <div className="card">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="flex items-center gap-4">
              <MiniDonut segments={donutBillingType} size={120} />
              <div className="flex-1 space-y-3 min-w-0">
                <p className="text-xs font-semibold text-dark-500 uppercase tracking-wide">Type</p>
                {donutBillingType.map(s => (
                  <div key={s.label} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: s.color }} />
                      <span className="text-xs text-dark-300 truncate">{s.label}</span>
                    </div>
                    <span className="text-xs font-ref text-dark-500 shrink-0">{s.value.toLocaleString('fr-FR')} €</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-4 md:border-l md:border-dark-800 md:pl-5 pt-5 md:pt-0 border-t border-dark-800">
              <MiniDonut segments={donutFacturation} size={120} />
              <div className="flex-1 space-y-3 min-w-0">
                <p className="text-xs font-semibold text-dark-500 uppercase tracking-wide">État</p>
                {donutFacturation.map(s => (
                  <div key={s.label} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: s.color }} />
                      <span className="text-xs text-dark-300 truncate">{s.label}</span>
                    </div>
                    <span className="text-xs font-ref text-dark-500 shrink-0">{s.value.toLocaleString('fr-FR')} €</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Factures émises */}
      {factures.length > 0 && (
        <div className="card p-0 overflow-hidden">
          <div className="px-5 py-4 border-b border-dark-800">
            <h2 className="text-sm font-semibold text-white">Factures émises</h2>
          </div>
          <div>
            {factures.map((fac, i) => {
              const encaissements = fac.encaissements ?? []
              const totalEnc = encaissements.reduce((s, e) => s + Number(e.montant), 0)
              const restant = Number(fac.montant) - totalEnc
              return (
                <div key={fac.id} className={i < factures.length - 1 ? 'border-b border-dark-800' : ''}>
                  <div className="flex items-center gap-4 px-5 py-3.5 group hover:bg-dark-800/50 transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-ref font-medium text-primary-400">{fac.numero}</span>
                        <span className={fac.statut === 'payee' ? 'badge-green' : fac.statut === 'partielle' ? 'badge-blue' : 'badge-orange'}>
                          {fac.statut === 'payee' ? 'Payée' : fac.statut === 'partielle' ? 'Partielle' : 'En attente'}
                        </span>
                      </div>
                      <p className="text-xs text-dark-500 font-ref mt-0.5">
                        {formatDate(fac.date)} · {fac.itemIds.length} prestation{fac.itemIds.length > 1 ? 's' : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-ref font-semibold text-emerald-400">{Number(fac.montant).toLocaleString('fr-FR')} €</span>
                      {encaissements.length > 0 && restant > 0 && (
                        <p className="text-xs text-dark-500 font-ref">Restant : {restant.toLocaleString('fr-FR')} €</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {fac.statut !== 'payee' && (
                        <button
                          onClick={() => { setEncaissForm({ montant: String(Math.max(0, restant)), date: new Date().toISOString().slice(0,10), mode: 'Virement', note: '' }); setEncaissModalId(fac.id) }}
                          className="text-xs text-emerald-400 hover:text-emerald-300 border border-emerald-500/30 hover:border-emerald-500/60 rounded px-2 py-1 transition-all opacity-0 group-hover:opacity-100">
                          + Encaisser
                        </button>
                      )}
                      <button
                        onClick={() => dispatch({ type: 'REMOVE_FACTURE', dossierId: dossier.id, factureId: fac.id })}
                        className="text-dark-700 hover:text-red-400 transition-colors p-1 opacity-0 group-hover:opacity-100">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  {encaissements.length > 0 && (
                    <div className="px-5 pb-3 space-y-1">
                      {encaissements.map(enc => (
                        <div key={enc.id} className="flex items-center gap-3 px-3 py-1.5 rounded-lg bg-dark-800/60 border border-dark-700/50 text-xs">
                          <span className="font-ref text-emerald-400 shrink-0">{Number(enc.montant).toLocaleString('fr-FR')} €</span>
                          <span className="text-dark-400 font-ref shrink-0">{formatDate(enc.date)}</span>
                          <span className="badge-gray">{enc.mode}</span>
                          {enc.note && <span className="text-dark-500 truncate flex-1">{enc.note}</span>}
                          <button onClick={() => setConfirmEncaissRemove({ factureId: fac.id, encaissementId: enc.id })}
                            className="text-dark-700 hover:text-red-400 transition-colors shrink-0 ml-auto">
                            <X size={11} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {encaissModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onMouseDown={() => setEncaissModalId(null)}>
          <div className="bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl p-6 w-full max-w-sm space-y-4" onMouseDown={e => e.stopPropagation()}>
            <h2 className="text-base font-semibold text-white">Encaisser un paiement</h2>
            <div>
              <label className="block text-xs text-dark-400 mb-1">Montant (€)</label>
              <input type="number" min="0.01" step="0.01" value={encaissForm.montant}
                onChange={e => setEncaissForm(f => ({ ...f, montant: e.target.value }))}
                className="w-full input-field font-ref" autoFocus />
            </div>
            <div>
              <label className="block text-xs text-dark-400 mb-1">Date</label>
              <DateInput value={encaissForm.date} onChange={v => setEncaissForm(f => ({ ...f, date: v }))} className="w-full" />
            </div>
            <div>
              <label className="block text-xs text-dark-400 mb-1">Mode de paiement</label>
              <select value={encaissForm.mode} onChange={e => setEncaissForm(f => ({ ...f, mode: e.target.value }))} className="w-full input-field">
                {['Virement', 'Chèque', 'Espèces', 'Carte', 'Autre'].map(m => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-dark-400 mb-1">Note <span className="text-dark-600">(optionnel)</span></label>
              <input value={encaissForm.note} onChange={e => setEncaissForm(f => ({ ...f, note: e.target.value }))}
                placeholder="Ex : Virement reçu le…" className="w-full input-field" />
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => setEncaissModalId(null)}
                className="flex-1 px-4 py-2 rounded-xl border border-dark-700 text-sm text-dark-400 hover:text-dark-200 hover:bg-dark-800 transition-colors">
                Annuler
              </button>
              <button
                onClick={() => {
                  if (!encaissForm.montant || Number(encaissForm.montant) <= 0) return
                  dispatch({ type: 'ADD_ENCAISSEMENT', dossierId: dossier.id, factureId: encaissModalId, encaissement: { id: `enc-${Date.now()}`, montant: Number(encaissForm.montant), date: encaissForm.date, mode: encaissForm.mode, note: encaissForm.note } })
                  setEncaissModalId(null)
                }}
                className="flex-1 btn-primary">
                Confirmer l'encaissement
              </button>
            </div>
          </div>
        </div>
      )}
      {confirmEncaissRemove && (
        <ConfirmModal
          title="Annuler cet encaissement ?"
          warning="Le montant restant dû sera recalculé."
          confirmLabel="Annuler l'encaissement"
          onConfirm={() => { dispatch({ type: 'REMOVE_ENCAISSEMENT', dossierId: dossier.id, factureId: confirmEncaissRemove.factureId, encaissementId: confirmEncaissRemove.encaissementId }); setConfirmEncaissRemove(null) }}
          onClose={() => setConfirmEncaissRemove(null)}
        />
      )}
      {showCreerModal && <CreerFactureModal dossier={dossier} dispatch={dispatch} onClose={() => setShowCreerModal(false)} />}
    </div>
  )
}

// ─── Documents Tab ────────────────────────────────────────────────────────────

function DocumentsTab({ dossier, dispatch, documents }) {
  const [showDocModal, setShowDocModal] = useState(false)
  const [confirmState, setConfirmState] = useState(null)
  const dossDocs = documents.filter(d => d.dossierId === dossier.id).sort((a, b) => b.date.localeCompare(a.date))

  function handleDelete(id) {
    setConfirmState({ title: 'Supprimer ce document ?', warning: 'Cette action est irréversible.', confirmLabel: 'Supprimer', onConfirm: () => dispatch({ type: 'DELETE_DOCUMENT', id }) })
  }

  return (
    <div className="space-y-4">
      <div className="card p-0 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800">
          <h2 className="text-sm font-semibold text-white">Documents générés ({dossDocs.length})</h2>
          <button onClick={() => setShowDocModal(true)} className="btn-primary py-1.5 text-xs">
            <Plus size={14} /> Générer
          </button>
        </div>
        {dossDocs.length === 0 ? (
          <div className="text-center py-12 text-dark-600">
            <FileText size={28} className="mx-auto mb-2" />
            <p className="text-sm">Aucun document pour ce dossier</p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="border-b border-dark-800 bg-dark-950/50">
              <tr>
                <th className="table-header text-left py-3 px-5">Type</th>
                <th className="table-header text-left py-3 px-5">Date</th>
                <th className="table-header py-3 px-5" />
              </tr>
            </thead>
            <tbody>
              {dossDocs.map(doc => (
                <tr key={doc.id} className="table-row group">
                  <td className="table-cell">
                    <div className="flex items-center gap-2">
                      <FileText size={13} className="text-primary-400" />
                      <span className="text-sm text-dark-100">{doc.templateLabel}</span>
                    </div>
                  </td>
                  <td className="table-cell font-ref text-dark-400 text-xs">
                    {new Date(doc.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="table-cell text-center">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setShowDocModal(true)} title="Regénérer"
                        className="text-dark-600 hover:text-primary-400 transition-colors p-1">
                        <Download size={13} />
                      </button>
                      <button onClick={() => handleDelete(doc.id)}
                        className="text-dark-700 hover:text-red-400 transition-colors p-1">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showDocModal && <DocumentModal dossier={dossier} onClose={() => setShowDocModal(false)} />}
      {confirmState && <ConfirmModal {...confirmState} onClose={() => setConfirmState(null)} />}
    </div>
  )
}

// ─── Emails Tab ───────────────────────────────────────────────────────────────

function EmailsTab({ dossier, dispatch, emails }) {
  const [showModal, setShowModal] = useState(false)
  const [confirmState, setConfirmState] = useState(null)
  const dossEmails = emails.filter(e => e.dossierId === dossier.id).sort((a, b) => b.date.localeCompare(a.date))

  function handleDelete(id) {
    setConfirmState({ title: 'Supprimer cet email ?', warning: 'Cette action est irréversible.', confirmLabel: 'Supprimer', onConfirm: () => dispatch({ type: 'DELETE_EMAIL', id }) })
  }

  return (
    <div className="space-y-4">
      <div className="card p-0 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800">
          <h2 className="text-sm font-semibold text-white">Emails ({dossEmails.length})</h2>
          <button onClick={() => setShowModal(true)} className="btn-primary py-1.5 text-xs">
            <Send size={13} /> Nouvel email
          </button>
        </div>
        {dossEmails.length === 0 ? (
          <div className="text-center py-12 text-dark-600">
            <MessageSquare size={28} className="mx-auto mb-2" />
            <p className="text-sm">Aucun email pour ce dossier</p>
          </div>
        ) : (
          <div>
            {dossEmails.map((email, i) => (
              <div key={email.id}
                className={`flex items-start gap-3 px-5 py-4 group hover:bg-dark-800/50 transition-colors ${i < dossEmails.length - 1 ? 'border-b border-dark-800' : ''}`}>
                <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Mail size={13} className="text-primary-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="text-sm font-medium text-dark-100 truncate">{email.objet}</p>
                    <span className="badge-green shrink-0">{email.statut}</span>
                    <span className="text-xs font-ref text-dark-600 shrink-0">
                      {new Date(email.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                    </span>
                  </div>
                  <p className="text-xs text-dark-500">À : {email.destinataireNom} {email.destinataire ? `<${email.destinataire}>` : ''}</p>
                </div>
                <button onClick={() => handleDelete(email.id)}
                  className="text-dark-700 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 shrink-0 p-1">
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      {showModal && <SendEmailModal dossier={dossier} dispatch={dispatch} onClose={() => setShowModal(false)} />}
      {confirmState && <ConfirmModal {...confirmState} onClose={() => setConfirmState(null)} />}
    </div>
  )
}

// ─── Historique Tab ───────────────────────────────────────────────────────────

const ALL_HIST_CFG = {
  etape_validee:    { Icon: Check,        color: 'text-emerald-400', bg: 'bg-emerald-500/15', label: 'Étape validée' },
  etape_annulee:    { Icon: X,            color: 'text-red-400',     bg: 'bg-red-500/15',     label: 'Étape annulée' },
  etape_declenchee: { Icon: ChevronRight, color: 'text-blue-400',    bg: 'bg-blue-500/15',    label: 'Étape déclenchée' },
}

function getInitials(name) {
  if (!name) return '?'
  return name.split(' ').filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

function HistoriqueTab({ dossier, mediateur }) {
  const historique = [...(dossier.historique ?? [])].sort((a, b) => b.date.localeCompare(a.date))

  return (
    <div className="space-y-4">
      <div className="card p-0 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800">
          <h2 className="text-sm font-semibold text-white">Historique des actions</h2>
          <span className="text-xs font-ref text-dark-500">{historique.length} action{historique.length !== 1 ? 's' : ''}</span>
        </div>
        {historique.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-dark-600">
            <RotateCcw size={28} />
            <p className="text-sm">Aucune action enregistrée</p>
          </div>
        ) : (
          <div>
            {historique.map((entry, i) => {
              const cfg = ALL_HIST_CFG[entry.type] ?? ALL_HIST_CFG.etape_validee
              const { Icon } = cfg
              return (
                <div key={entry.id}
                  className={`flex items-start gap-4 px-5 py-4 ${i < historique.length - 1 ? 'border-b border-dark-800' : ''}`}>
                  <div className="w-8 h-8 rounded-full bg-primary-500/20 border border-primary-500/30 flex items-center justify-center shrink-0 text-xs font-semibold text-primary-300 mt-0.5">
                    {getInitials(mediateur)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${cfg.bg}`}>
                        <Icon size={10} className={cfg.color} />
                      </div>
                      <p className="text-sm text-dark-100">{entry.texte}</p>
                    </div>
                    <div className="flex items-center gap-2 ml-7">
                      <span className="text-xs text-dark-500 font-ref">
                        {new Date(entry.date).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {mediateur && <>
                        <span className="text-xs text-dark-700">·</span>
                        <span className="text-xs text-dark-500">{mediateur}</span>
                      </>}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function DossierDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { state, dispatch } = useApp()
  const [tab, setTab] = useState(searchParams.get('tab') || 'synthese')
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [copied, setCopied] = useState(null)

  function saveEditName() {
    if (nameDraft.trim()) dispatch({ type: 'UPDATE_DOSSIER', id, changes: { parties: nameDraft.trim() } })
    setEditingName(false)
  }
  function copyText(text, key) {
    navigator.clipboard.writeText(text).catch(() => {})
    setCopied(key)
    setTimeout(() => setCopied(null), 1500)
  }

  const dossier = state.dossiers.find(d => d.id === id)

  if (!dossier) {
    return (
      <div className="flex flex-col items-center gap-4 py-24">
        <p className="text-dark-400">Dossier introuvable : <span className="font-ref text-primary-400">{id}</span></p>
        <button onClick={() => navigate('/dossiers')} className="btn-secondary">
          <ChevronLeft size={16} /> Retour aux dossiers
        </button>
      </div>
    )
  }

  const tabs = [
    { id: 'synthese', label: 'Synthèse' },
    { id: 'agenda', label: 'Agenda' },
    { id: 'documents', label: 'Documents' },
    { id: 'emails', label: 'Emails' },
    { id: 'facturation', label: 'Facturation' },
    { id: 'historique', label: 'Historique' },
  ]

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center gap-2 text-sm text-dark-500">
        <Link to="/dossiers" className="hover:text-dark-200 transition-colors">Dossiers</Link>
        <span>/</span>
        <span className="font-ref text-primary-400">{dossier.id}</span>
      </div>

      {dossier.archived && (
        <div className="flex items-center justify-between px-4 py-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
          <div className="flex items-center gap-2">
            <Archive size={14} className="text-amber-400" />
            <span className="text-sm text-amber-300 font-medium">Dossier archivé — lecture seule</span>
          </div>
          <button
            onClick={() => dispatch({ type: 'UPDATE_DOSSIER', id: dossier.id, changes: { archived: false } })}
            className="flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-200 border border-amber-500/30 hover:border-amber-500/60 rounded-lg px-3 py-1.5 transition-all">
            <ArchiveRestore size={12} /> Désarchiver
          </button>
        </div>
      )}

      <div className="flex items-start justify-between">
        <div>
          {editingName ? (
            <input value={nameDraft} onChange={e => setNameDraft(e.target.value)}
              onBlur={saveEditName}
              onKeyDown={e => { if (e.key === 'Enter') saveEditName(); if (e.key === 'Escape') setEditingName(false) }}
              className="text-lg font-semibold text-white bg-transparent border-b border-primary-500 outline-none px-0.5 w-full min-w-64" autoFocus />
          ) : (
            <div className="flex items-center gap-1.5 group/name">
              <h1 className="text-lg font-semibold text-white">{dossier.parties}</h1>
              <button onClick={() => { setNameDraft(dossier.parties); setEditingName(true) }}
                className="opacity-0 group-hover/name:opacity-100 text-dark-600 hover:text-dark-300 transition-all p-0.5">
                <Pencil size={13} />
              </button>
              <button onClick={() => copyText(dossier.parties, 'name')}
                className="opacity-0 group-hover/name:opacity-100 text-dark-600 hover:text-dark-300 transition-all p-0.5">
                {copied === 'name' ? <span className="text-xs text-emerald-400 font-sans">Copié !</span> : <Copy size={13} />}
              </button>
            </div>
          )}
          <p className="text-sm text-dark-400 mt-0.5 font-ref">
            Ouvert le {formatDate(dossier.ouverture)}
            {dossier.ouverture && (
              <span className="text-dark-600 ml-2">— {Math.ceil((Date.now() - new Date(dossier.ouverture)) / 86400000)} jours</span>
            )}
          </p>
        </div>
        <button onClick={() => navigate('/dossiers')} className="btn-ghost">
          <ChevronLeft size={16} /> Retour
        </button>
      </div>

      <div className="flex gap-1 border-b border-dark-800 overflow-x-auto">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`tab-btn shrink-0 ${tab === t.id ? 'tab-btn-active' : 'tab-btn-inactive'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'synthese' && <SyntheseTab dossier={dossier} dispatch={dispatch} isReadOnly={dossier.archived} />}
      {tab === 'agenda' && <AgendaTab dossier={dossier} events={state.events} eventColors={state.eventColors} dispatch={dispatch} />}
      {tab === 'documents' && <DocumentsTab dossier={dossier} dispatch={dispatch} documents={state.documents} />}
      {tab === 'emails' && <EmailsTab dossier={dossier} dispatch={dispatch} emails={state.emails} />}
      {tab === 'facturation' && <FacturationTab dossier={dossier} dispatch={dispatch} tarifs={state.tarifs} />}
      {tab === 'historique' && <HistoriqueTab dossier={dossier} mediateur={state.parametres.mediateur} />}
    </div>
  )
}
