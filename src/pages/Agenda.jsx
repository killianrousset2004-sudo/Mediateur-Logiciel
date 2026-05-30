import { useState, useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import NewEventModal from '../components/NewEventModal'

export const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
const DAYS_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

const HOUR_START = 0
const HOUR_END = 24
const HOUR_H = 60

const TYPE_COLORS = {
  jalon: '#a855f7',
  notification: '#f59e0b',
  'séance': '#14b8a6',
  entretien: '#3b82f6',
  'tâche': '#64748b',
  'événement': '#3b82f6',
}

export function isoDate(d) {
  return d.toISOString().slice(0, 10)
}

export function getWeekStart(date) {
  const d = new Date(date)
  const dow = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - dow)
  d.setHours(0, 0, 0, 0)
  return d
}

function buildMonthCells(year, month) {
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const offset = (firstDay + 6) % 7
  const cells = []
  for (let i = 0; i < offset; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

export function buildTacheItems(dossiers, filterDossierId) {
  const items = []
  for (const d of dossiers) {
    if (filterDossierId && d.id !== filterDossierId) continue
    for (const t of (d.taches ?? [])) {
      if (!t.echeance) continue
      items.push({
        id: `tache-${d.id}-${t.id}`,
        titre: t.titre,
        date: t.echeance,
        dossierId: d.id,
        dossierParties: d.parties,
        tacheType: t.type,
        statut: t.statut,
      })
    }
  }
  return items
}

// ─── Month view ───────────────────────────────────────────────────────────────

export function MonthView({ year, month, events, tacheItems, eventColors, onDayClick }) {
  const cells = buildMonthCells(year, month)
  const today = isoDate(new Date())

  function eventsForDay(day) {
    if (!day) return []
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    return events.filter(e => e.date === dateStr)
  }

  function tacheItemsForDay(day) {
    if (!day) return []
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    return tacheItems.filter(t => t.date === dateStr)
  }

  function getColor(colorId) {
    return eventColors.find(c => c.id === colorId)?.hex ?? '#3309ff'
  }

  return (
    <div>
      <div className="grid grid-cols-7 mb-1">
        {DAYS_SHORT.map(d => (
          <div key={d} className="text-center text-xs font-semibold text-dark-500 py-2">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-px bg-dark-800 rounded-xl overflow-hidden border border-dark-800">
        {cells.map((day, i) => {
          if (!day) return <div key={i} className="bg-dark-950 min-h-24" />
          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
          const isToday = dateStr === today
          const evs = eventsForDay(day)
          const taches = tacheItemsForDay(day)
          const allItems = [
            ...evs.map(e => ({ key: e.id, color: getColor(e.colorId), label: `${e.heure} ${e.titre}`, shape: 'round', done: false })),
            ...taches.map(t => ({ key: t.id, color: TYPE_COLORS[t.tacheType] ?? '#64748b', label: t.dossierParties ? `${t.dossierParties} · ${t.titre}` : t.titre, shape: t.tacheType, done: t.statut === 'done' })),
          ]
          return (
            <div
              key={i}
              className="bg-dark-900 min-h-24 p-1.5 cursor-pointer hover:bg-dark-800 transition-colors"
              onClick={() => onDayClick(dateStr)}
            >
              <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs mb-1 ${isToday ? 'bg-primary-500 text-white font-bold' : 'text-dark-400'}`}>
                {day}
              </span>
              <div className="space-y-0.5">
                {allItems.slice(0, 3).map(item => (
                  <div
                    key={item.key}
                    className={`rounded px-1.5 py-0.5 text-xs truncate flex items-center gap-1 ${item.done ? 'opacity-40' : ''}`}
                    style={{ backgroundColor: item.color + '30', color: item.color, border: `1px solid ${item.color}40`, textDecoration: item.done ? 'line-through' : 'none' }}
                  >
                    {item.shape === 'jalon' && <span className="inline-block w-2 h-2 rotate-45 shrink-0" style={{ backgroundColor: item.color }} />}
                    <span className="truncate">{item.label}</span>
                  </div>
                ))}
                {allItems.length > 3 && (
                  <div className="text-xs text-dark-500 px-1.5">+{allItems.length - 3}</div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Week view ────────────────────────────────────────────────────────────────

function layoutDayEvents(evs) {
  if (evs.length === 0) return []
  function toMins(t) {
    if (!t) return 0
    const [h, m] = t.split(':').map(Number)
    return h * 60 + m
  }
  const items = evs.map(ev => ({
    ev,
    start: toMins(ev.heure),
    end: toMins(ev.heureEnd) || toMins(ev.heure) + 60,
  })).sort((a, b) => a.start - b.start)
  const colEnds = []
  const assigned = items.map(item => {
    let col = colEnds.findIndex(end => end <= item.start)
    if (col === -1) { col = colEnds.length; colEnds.push(0) }
    colEnds[col] = item.end
    return { ...item, col }
  })
  return assigned.map(item => {
    const overlapping = assigned.filter(o => o.start < item.end && o.end > item.start)
    const colTotal = Math.max(...overlapping.map(o => o.col)) + 1
    return { ev: item.ev, colIdx: item.col, colTotal }
  })
}

export function WeekView({ weekStart, events, tacheItems, eventColors, dispatch, onNewEvent }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart)
    d.setDate(d.getDate() + i)
    return d
  })
  const today = isoDate(new Date())
  const hours = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i)
  const dragRef = useRef(null)

  function handleDragStart(e, ev) {
    const rect = e.currentTarget.getBoundingClientRect()
    dragRef.current = { eventId: ev.id, offsetY: e.clientY - rect.top, heure: ev.heure, heureEnd: ev.heureEnd }
    e.dataTransfer.effectAllowed = 'move'
  }

  function handleDragOver(e) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  function handleDrop(e, dateStr) {
    e.preventDefault()
    if (!dragRef.current) return
    const { eventId, offsetY, heure, heureEnd } = dragRef.current
    dragRef.current = null
    const rect = e.currentTarget.getBoundingClientRect()
    const y = e.clientY - rect.top - offsetY
    const rawMin = (y / HOUR_H) * 60
    const snapped = Math.round(rawMin / 15) * 15
    const clampedMin = Math.max(0, Math.min((HOUR_END - HOUR_START) * 60 - 15, snapped))
    const h = HOUR_START + Math.floor(clampedMin / 60)
    const m = clampedMin % 60
    const newHeure = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    let newHeureEnd = null
    if (heureEnd) {
      const [h1, m1] = heure.split(':').map(Number)
      const [h2, m2] = heureEnd.split(':').map(Number)
      const durMin = (h2 * 60 + m2) - (h1 * 60 + m1)
      const endMin = clampedMin + durMin
      const endH = Math.min(HOUR_END, HOUR_START + Math.floor(endMin / 60))
      const endM = endMin % 60
      newHeureEnd = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`
    }
    dispatch({ type: 'UPDATE_EVENT', id: eventId, changes: { date: dateStr, heure: newHeure, heureEnd: newHeureEnd } })
  }

  const [nowLine, setNowLine] = useState(() => {
    const now = new Date()
    return { todayStr: isoDate(now), top: (now.getHours() - HOUR_START) * HOUR_H + (now.getMinutes() / 60) * HOUR_H }
  })
  useEffect(() => {
    const id = setInterval(() => {
      const now = new Date()
      setNowLine({ todayStr: isoDate(now), top: (now.getHours() - HOUR_START) * HOUR_H + (now.getMinutes() / 60) * HOUR_H })
    }, 60000)
    return () => clearInterval(id)
  }, [])

  function getColor(colorId) {
    return eventColors.find(c => c.id === colorId)?.hex ?? '#3309ff'
  }

  function eventsForDay(date) {
    return events.filter(e => e.date === date)
  }

  function tachesForDay(date) {
    return tacheItems.filter(t => t.date === date)
  }

  function timeToTop(heure) {
    const [h, m] = heure.split(':').map(Number)
    return (h - HOUR_START) * HOUR_H + (m / 60) * HOUR_H
  }

  function duration(heure, heureEnd) {
    if (!heureEnd) return HOUR_H
    const [h1, m1] = heure.split(':').map(Number)
    const [h2, m2] = heureEnd.split(':').map(Number)
    const mins = (h2 * 60 + m2) - (h1 * 60 + m1)
    return Math.max(HOUR_H * 0.5, (mins / 60) * HOUR_H)
  }

  function handleGridClick(e, dateStr) {
    const rect = e.currentTarget.getBoundingClientRect()
    const y = e.clientY - rect.top
    const totalMinutes = (y / HOUR_H) * 60
    const rounded = Math.round(totalMinutes / 15) * 15
    const h = Math.min(HOUR_END - 1, HOUR_START + Math.floor(rounded / 60))
    const m = rounded % 60
    onNewEvent(dateStr, `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)
  }

  return (
    <div>
      {/* Day headers + all-day band — sticky */}
      <div className="sticky top-0 z-10 bg-dark-900 border-b border-dark-800">
        <div className="flex">
          <div className="shrink-0 w-14" />
          <div className="flex-1 grid grid-cols-7">
            {days.map((day, di) => {
              const dateStr = isoDate(day)
              const isToday = dateStr === today
              const allDayTaches = tachesForDay(dateStr)
              return (
                <div key={di} className="border-l border-dark-800 first:border-l-0">
                  <div
                    className={`h-12 flex flex-col items-center justify-center border-b border-dark-800 cursor-pointer hover:bg-dark-800 transition-colors ${isToday ? 'bg-primary-500/10' : ''}`}
                    onClick={() => onNewEvent(dateStr)}
                  >
                    <span className="text-xs text-dark-500">{DAYS_SHORT[di]}</span>
                    <span className={`text-sm font-semibold ${isToday ? 'text-primary-400' : 'text-dark-300'}`}>
                      {day.getDate()}
                    </span>
                  </div>
                  {/* All-day band for task deadlines */}
                  <div className="min-h-6 p-0.5 space-y-0.5">
                    {allDayTaches.slice(0, 2).map(ti => {
                      const color = TYPE_COLORS[ti.tacheType] ?? '#64748b'
                      const done = ti.statut === 'done'
                      const label = ti.dossierParties ? `${ti.dossierParties} · ${ti.titre}` : ti.titre
                      return (
                        <div key={ti.id} className={`rounded px-1 py-0.5 text-xs truncate ${done ? 'opacity-40' : ''}`}
                          style={{ backgroundColor: color + '25', color, border: `1px solid ${color}40`, textDecoration: done ? 'line-through' : 'none' }}>
                          {label}
                        </div>
                      )
                    })}
                    {allDayTaches.length > 2 && (
                      <div className="text-xs text-dark-600 px-1">+{allDayTaches.length - 2}</div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Time grid — pt-2 so the 00:00 label isn't clipped */}
      <div className="flex overflow-x-auto pt-2">
        <div className="shrink-0 w-14">
          {hours.map(h => (
            <div key={h} className="flex items-start justify-end pr-3" style={{ height: HOUR_H }}>
              <span className="text-xs font-ref text-dark-600 -translate-y-2">{String(h).padStart(2, '0')}:00</span>
            </div>
          ))}
        </div>

        <div className="flex-1 grid grid-cols-7">
          {days.map((day, di) => {
            const dateStr = isoDate(day)
            const dayEvs = eventsForDay(dateStr)
            return (
              <div key={di} className={`border-l border-dark-800 first:border-l-0 ${di % 2 === 0 ? '' : 'bg-dark-950/30'}`}>
                <div
                  className="relative cursor-pointer"
                  style={{ height: (HOUR_END - HOUR_START) * HOUR_H }}
                  onClick={e => handleGridClick(e, dateStr)}
                  onDragOver={handleDragOver}
                  onDrop={e => handleDrop(e, dateStr)}
                >
                  {hours.map(h => (
                    <div key={h} className="absolute w-full border-t border-dark-700/50" style={{ top: (h - HOUR_START) * HOUR_H }} />
                  ))}
                  {dateStr === nowLine.todayStr && nowLine.top >= 0 && nowLine.top < (HOUR_END - HOUR_START) * HOUR_H && (
                    <div className="absolute left-0 right-0 z-10 pointer-events-none flex items-center" style={{ top: nowLine.top }}>
                      <div className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0 -ml-1" />
                      <div className="flex-1 h-0.5 bg-red-500/80" />
                    </div>
                  )}
                  {layoutDayEvents(dayEvs).map(({ ev, colIdx, colTotal }) => {
                    const top = timeToTop(ev.heure)
                    const height = duration(ev.heure, ev.heureEnd)
                    const color = getColor(ev.colorId)
                    const widthPct = 100 / colTotal
                    const leftPct = colIdx * widthPct
                    return (
                      <div
                        key={ev.id}
                        draggable
                        onDragStart={e => { e.stopPropagation(); handleDragStart(e, ev) }}
                        className="absolute rounded-md px-1.5 py-1 text-xs overflow-hidden cursor-grab active:cursor-grabbing group"
                        style={{ top, height, backgroundColor: color + '25', border: `1px solid ${color}50`, color, left: `calc(${leftPct}% + 2px)`, width: `calc(${widthPct}% - 4px)` }}
                        onClick={e => e.stopPropagation()}
                      >
                        <div className="font-medium truncate flex items-center gap-1">
                          {ev.titre}
                          {ev.fromWorkflow && <span className="shrink-0 text-[9px] font-bold opacity-80 bg-white/20 rounded px-0.5">WF</span>}
                        </div>
                        {height > 36 && <div className="truncate opacity-70 font-ref">{ev.heure}{ev.lieu ? ` · ${ev.lieu}` : ''}</div>}
                        <button
                          onClick={e => { e.stopPropagation(); dispatch({ type: 'DELETE_EVENT', id: ev.id }) }}
                          className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 hover:text-red-300 transition-all"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function Agenda() {
  const { state, dispatch } = useApp()
  const today = new Date()

  const [view, setView] = useState('month')
  const [currentDate, setCurrentDate] = useState(today)
  const [showModal, setShowModal] = useState(false)
  const [defaultDate, setDefaultDate] = useState(null)
  const [defaultTime, setDefaultTime] = useState(null)
  const [filterDossierId, setFilterDossierId] = useState('')

  const month = currentDate.getMonth()
  const year = currentDate.getFullYear()
  const weekStart = getWeekStart(currentDate)

  const filteredEvents = filterDossierId
    ? state.events.filter(e => e.dossierId === filterDossierId)
    : state.events

  const tacheItems = buildTacheItems(state.dossiers, filterDossierId)

  function prev() {
    setCurrentDate(d => {
      const n = new Date(d)
      if (view === 'month') n.setMonth(n.getMonth() - 1)
      else n.setDate(n.getDate() - 7)
      return n
    })
  }

  function next() {
    setCurrentDate(d => {
      const n = new Date(d)
      if (view === 'month') n.setMonth(n.getMonth() + 1)
      else n.setDate(n.getDate() + 7)
      return n
    })
  }

  function weekRangeLabel() {
    const end = new Date(weekStart)
    end.setDate(end.getDate() + 6)
    const fmt = (d) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
    return `${fmt(weekStart)} – ${fmt(end)} ${end.getFullYear()}`
  }

  function handleDayClick(dateStr, time = null) {
    setDefaultDate(dateStr)
    setDefaultTime(time)
    setShowModal(true)
  }

  return (
    <div className="space-y-4 max-w-6xl">
      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* Week / Month toggle */}
        <div className="flex rounded-lg border border-dark-700 overflow-hidden">
          {(['month', 'week']).map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-4 py-1.5 text-xs font-medium transition-colors ${view === v ? 'bg-primary-500 text-white' : 'text-dark-400 hover:text-dark-200 bg-dark-800'}`}
            >
              {v === 'month' ? 'Mois' : 'Semaine'}
            </button>
          ))}
        </div>

        {/* Navigation */}
        <div className="flex items-center gap-2">
          <button onClick={prev} className="p-1.5 rounded-lg text-dark-400 hover:text-dark-100 hover:bg-dark-800 transition-colors">
            <ChevronLeft size={18} />
          </button>
          <span className="text-sm font-semibold text-white min-w-40 text-center">
            {view === 'month' ? `${MONTHS[month]} ${year}` : weekRangeLabel()}
          </span>
          <button onClick={next} className="p-1.5 rounded-lg text-dark-400 hover:text-dark-100 hover:bg-dark-800 transition-colors">
            <ChevronRight size={18} />
          </button>
        </div>

        <button
          onClick={() => setCurrentDate(new Date())}
          className="px-3 py-1.5 rounded-lg border border-dark-700 text-xs text-dark-400 hover:text-dark-200 hover:bg-dark-800 transition-colors"
        >
          Aujourd'hui
        </button>

        {/* Dossier filter */}
        <select
          value={filterDossierId}
          onChange={e => setFilterDossierId(e.target.value)}
          className="input-field py-1.5 text-sm"
        >
          <option value="">Tous les dossiers</option>
          {state.dossiers.map(d => (
            <option key={d.id} value={d.id}>{d.id} — {d.parties}</option>
          ))}
        </select>

        <button
          onClick={() => { setDefaultDate(null); setShowModal(true) }}
          className="btn-primary ml-auto"
        >
          <Plus size={16} /> Créer événement ou tâche
        </button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-xs text-dark-500">
        {Object.entries(TYPE_COLORS).map(([type, color]) => (
          <span key={type} className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: color }} />
            {type.charAt(0).toUpperCase() + type.slice(1)}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full shrink-0 bg-dark-400" />
          Séance agenda
        </span>
      </div>

      {/* Calendar */}
      <div className="card p-4">
        {view === 'month' ? (
          <div className="overflow-x-auto">
            <MonthView
              year={year}
              month={month}
              events={filteredEvents}
              tacheItems={tacheItems}
              eventColors={state.eventColors}
              onDayClick={handleDayClick}
            />
          </div>
        ) : (
          <WeekView
            weekStart={weekStart}
            events={filteredEvents}
            tacheItems={tacheItems}
            eventColors={state.eventColors}
            dispatch={dispatch}
            onNewEvent={handleDayClick}
          />
        )}
      </div>

      {showModal && (
        <NewEventModal
          defaultDate={defaultDate}
          defaultTime={defaultTime}
          onClose={() => { setShowModal(false); setDefaultTime(null) }}
        />
      )}
    </div>
  )
}
