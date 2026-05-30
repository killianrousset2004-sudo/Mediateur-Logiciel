import { useState, useRef, useEffect } from 'react'
import { TrendingUp, TrendingDown, Minus, MoreHorizontal } from 'lucide-react'
import { useApp } from '../context/AppContext'

// ─── Donut chart ──────────────────────────────────────────────────────────────

function DonutChart({ segments, size = 180 }) {
  const cx = size / 2, cy = size / 2, r = size * 0.40, inner = size * 0.31
  const total = segments.reduce((s, d) => s + d.value, 0)
  const [hovered, setHovered] = useState(null)

  if (total === 0) return (
    <div style={{ width: size, height: size }} className="flex items-center justify-center text-dark-600 text-xs">Aucune donnée</div>
  )

  const activeSegments = segments.filter(s => s.value > 0)
  if (activeSegments.length === 1) {
    const seg = activeSegments[0]
    const mid = (r + inner) / 2
    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={cx} cy={cy} r={mid} fill="none" stroke={seg.color} strokeWidth={r - inner} opacity={0.9} />
        <text x={cx} y={cy - 5} textAnchor="middle" fill="white" fontSize={size * 0.098} fontWeight="bold">
          {total.toLocaleString('fr-FR')}
        </text>
        <text x={cx} y={cy + 12} textAnchor="middle" fill="#64748b" fontSize={size * 0.067}>€ total</text>
      </svg>
    )
  }

  let angle = -Math.PI / 2
  const paths = activeSegments.map((seg, i) => {
    const a = (seg.value / total) * 2 * Math.PI
    const start = angle
    const end = angle + a
    angle = end
    const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start)
    const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end)
    const ix1 = cx + inner * Math.cos(end), iy1 = cy + inner * Math.sin(end)
    const ix2 = cx + inner * Math.cos(start), iy2 = cy + inner * Math.sin(start)
    const large = a > Math.PI ? 1 : 0
    return { ...seg, i, d: `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${inner} ${inner} 0 ${large} 0 ${ix2} ${iy2} Z` }
  })

  const displayPct = hovered !== null ? Math.round((activeSegments[hovered].value / total) * 100) : null

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {paths.map(p => (
        <path key={p.i} d={p.d} fill={p.color}
          opacity={hovered === null || hovered === p.i ? 0.9 : 0.35}
          className="cursor-pointer transition-opacity"
          onMouseEnter={() => setHovered(p.i)}
          onMouseLeave={() => setHovered(null)} />
      ))}
      <text x={cx} y={cy - 5} textAnchor="middle" fill="white" fontSize={size * 0.098} fontWeight="bold">
        {displayPct !== null ? `${displayPct}%` : total.toLocaleString('fr-FR')}
      </text>
      <text x={cx} y={cy + 12} textAnchor="middle" fill="#64748b" fontSize={size * 0.067}>
        {displayPct !== null ? activeSegments[hovered].label : '€ total'}
      </text>
    </svg>
  )
}

// ─── Bar chart ────────────────────────────────────────────────────────────────

function BarChart({ data, height = 160 }) {
  const [tooltip, setTooltip] = useState(null)
  const maxCa = Math.max(...data.map(d => d.ca), 1)

  return (
    <div className="relative">
      <div className="flex items-end gap-1.5" style={{ height }}>
        {data.map((d, i) => {
          const barH = Math.max(4, Math.round((d.ca / maxCa) * (height - 24)))
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <div
                className="w-full rounded-t-sm transition-colors cursor-pointer"
                style={{ height: barH, backgroundColor: tooltip?.i === i ? '#3309ff' : '#3309ff60' }}
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect()
                  setTooltip({ i, x: rect.left + rect.width / 2, y: rect.top, data: d })
                }}
                onMouseLeave={() => setTooltip(null)}
              />
              <span className="text-xs text-dark-600 font-ref">{d.mois}</span>
            </div>
          )
        })}
      </div>

      {tooltip && (
        <div className="fixed z-50 bg-dark-800 border border-dark-700 rounded-xl p-3 shadow-2xl text-xs pointer-events-none"
          style={{ top: tooltip.y - 110, left: tooltip.x - 80, minWidth: 160 }}>
          <p className="font-semibold text-white mb-2">{tooltip.data.mois}</p>
          <div className="space-y-1">
            <div className="flex justify-between gap-4">
              <span className="text-dark-400">Dossiers ouverts</span>
              <span className="text-white font-ref">{tooltip.data.ouverts}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-dark-400">CA</span>
              <span className="text-emerald-400 font-ref">{tooltip.data.ca.toLocaleString('fr-FR')} €</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-dark-400">Taux accord</span>
              <span className="text-primary-300 font-ref">{tooltip.data.accord} %</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const PERIOD_DATA = {
  Semaine: [
    { mois: 'S-5', ouverts: 2, fermes: 1, ca: 900, accord: 50 },
    { mois: 'S-4', ouverts: 3, fermes: 2, ca: 1200, accord: 67 },
    { mois: 'S-3', ouverts: 1, fermes: 2, ca: 800, accord: 100 },
    { mois: 'S-2', ouverts: 4, fermes: 3, ca: 1600, accord: 75 },
    { mois: 'S-1', ouverts: 2, fermes: 1, ca: 950, accord: 50 },
    { mois: 'S0', ouverts: 3, fermes: 2, ca: 1400, accord: 67 },
    { mois: 'S+1', ouverts: 2, fermes: 0, ca: 0, accord: 0 },
  ],
  Mois: [
    { mois: 'Mai', ouverts: 6, fermes: 4, ca: 3800, accord: 68 },
    { mois: 'Juin', ouverts: 8, fermes: 5, ca: 4200, accord: 72 },
    { mois: 'Juil', ouverts: 5, fermes: 6, ca: 3100, accord: 80 },
    { mois: 'Août', ouverts: 4, fermes: 3, ca: 2400, accord: 65 },
    { mois: 'Sep', ouverts: 9, fermes: 7, ca: 5100, accord: 75 },
    { mois: 'Oct', ouverts: 11, fermes: 8, ca: 5800, accord: 78 },
    { mois: 'Nov', ouverts: 7, fermes: 9, ca: 4600, accord: 82 },
    { mois: 'Déc', ouverts: 6, fermes: 5, ca: 3900, accord: 70 },
    { mois: 'Jan', ouverts: 8, fermes: 6, ca: 4400, accord: 73 },
    { mois: 'Fév', ouverts: 10, fermes: 8, ca: 5200, accord: 76 },
    { mois: 'Mar', ouverts: 9, fermes: 7, ca: 4900, accord: 71 },
    { mois: 'Avr', ouverts: 4, fermes: 3, ca: 4820, accord: 69 },
  ],
  Année: [
    { mois: '2020', ouverts: 42, fermes: 38, ca: 28000, accord: 71 },
    { mois: '2021', ouverts: 55, fermes: 50, ca: 36000, accord: 74 },
    { mois: '2022', ouverts: 68, fermes: 62, ca: 44000, accord: 76 },
    { mois: '2023', ouverts: 79, fermes: 73, ca: 51000, accord: 78 },
    { mois: '2024', ouverts: 87, fermes: 76, ca: 52400, accord: 73 },
  ],
}

// ─── Pay filter panel ─────────────────────────────────────────────────────────

function PayFilterPanel({ filters, onChange, onClose }) {
  const ref = useRef(null)

  useEffect(() => {
    function onDown(e) { if (!ref.current?.contains(e.target)) onClose() }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [onClose])

  return (
    <div ref={ref} className="absolute top-9 right-0 z-30 bg-dark-800 border border-dark-700 rounded-xl shadow-2xl p-4 w-48 space-y-4">
      <div>
        <p className="text-xs font-semibold text-dark-400 mb-2 uppercase tracking-wide">Période</p>
        <div className="flex gap-1.5">
          {[['tout', 'Tout'], ['mois', 'Mois'], ['annee', 'Année']].map(([val, label]) => (
            <button key={val} onClick={() => onChange('periode', val)}
              className={`flex-1 py-1.5 rounded-lg text-xs border transition-all ${filters.periode === val ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'border-dark-600 text-dark-500 hover:text-dark-300'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-xs font-semibold text-dark-400 mb-2 uppercase tracking-wide">Montant</p>
        <div className="flex gap-1.5">
          {[['ht', 'HT'], ['ttc', 'TTC ×1.2']].map(([val, label]) => (
            <button key={val} onClick={() => onChange('montant', val)}
              className={`flex-1 py-1.5 rounded-lg text-xs border transition-all ${filters.montant === val ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'border-dark-600 text-dark-500 hover:text-dark-300'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Chart filter panel ───────────────────────────────────────────────────────

function ChartFilterPanel({ filters, onChange, onClose }) {
  const ref = useRef(null)

  useEffect(() => {
    function onDown(e) { if (!ref.current?.contains(e.target)) onClose() }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [onClose])

  return (
    <div ref={ref} className="absolute top-9 right-0 z-30 bg-dark-800 border border-dark-700 rounded-xl shadow-2xl p-4 w-56 space-y-4">
      <div>
        <p className="text-xs font-semibold text-dark-400 mb-2 uppercase tracking-wide">Période</p>
        <div className="flex gap-1.5">
          {[['tout', 'Tout'], ['mois', 'Mois'], ['annee', 'Année']].map(([val, label]) => (
            <button key={val} onClick={() => onChange('periode', val)}
              className={`flex-1 py-1.5 rounded-lg text-xs border transition-all ${filters.periode === val ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'border-dark-600 text-dark-500 hover:text-dark-300'}`}>
              {label}
            </button>
          ))}
        </div>
        {filters.periode !== 'tout' && (
          <p className="text-xs text-dark-600 mt-1 font-ref">
            {filters.periode === 'mois' ? new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : new Date().getFullYear()}
          </p>
        )}
      </div>

      <div>
        <p className="text-xs font-semibold text-dark-400 mb-2 uppercase tracking-wide">Montant</p>
        <div className="flex gap-1.5">
          {[['ht', 'HT'], ['ttc', 'TTC ×1.2']].map(([val, label]) => (
            <button key={val} onClick={() => onChange('montant', val)}
              className={`flex-1 py-1.5 rounded-lg text-xs border transition-all ${filters.montant === val ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'border-dark-600 text-dark-500 hover:text-dark-300'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-dark-400 mb-2 uppercase tracking-wide">Inclure</p>
        <div className="flex flex-col gap-1.5">
          {[['les_deux', 'À facturer + Facturé'], ['a_facturer', 'À facturer'], ['facturee', 'Facturé']].map(([val, label]) => (
            <button key={val} onClick={() => onChange('inclure', val)}
              className={`py-1.5 px-2 rounded-lg text-xs border text-left transition-all ${filters.inclure === val ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'border-dark-600 text-dark-500 hover:text-dark-300'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function Statistiques() {
  const { state } = useApp()
  const [period, setPeriod] = useState('Mois')
  const [chartOpen, setChartOpen] = useState(false)
  const [chartFilters, setChartFilters] = useState({ periode: 'tout', montant: 'ht', inclure: 'les_deux' })
  const [payOpen, setPayOpen] = useState(false)
  const [payFilters, setPayFilters] = useState({ periode: 'tout', montant: 'ht' })

  const currentMonth = new Date().toISOString().slice(0, 7)
  const currentYear = String(new Date().getFullYear())

  function filterItems(items) {
    return items.filter(i => {
      if (chartFilters.periode === 'mois' && !i.date?.startsWith(currentMonth)) return false
      if (chartFilters.periode === 'annee' && !i.date?.startsWith(currentYear)) return false
      if (chartFilters.inclure === 'a_facturer' && i.statut === 'facturee') return false
      if (chartFilters.inclure === 'facturee' && (!i.statut || i.statut === 'a_facturer')) return false
      return true
    })
  }

  function applyMontant(v) { return chartFilters.montant === 'ttc' ? v * 1.2 : v }

  function changeFilter(key, val) {
    setChartFilters(f => ({ ...f, [key]: val }))
  }

  function changePayFilter(key, val) {
    setPayFilters(f => ({ ...f, [key]: val }))
  }

  const totalDossiers = state.dossiers.length
  const activeDossiers = state.dossiers.filter(d => ['En cours', 'En attente'].includes(d.statut)).length
  const accordDossiers = state.dossiers.filter(d => d.statut === 'Accord').length
  const clotureDossiers = state.dossiers.filter(d => d.statut === 'Clôturé').length
  const sansAccordDossiers = state.dossiers.filter(d => d.statut === 'Sans accord').length
  const tauxReussite = totalDossiers ? Math.round(((accordDossiers + clotureDossiers) / totalDossiers) * 100) : 0

  const allItems = state.dossiers.flatMap(d => d.factureItems)
  const caAFacturer = allItems.filter(i => !i.statut || i.statut === 'a_facturer').reduce((s, i) => s + Number(i.montant), 0)
  const caFacture = allItems.filter(i => i.statut === 'facturee').reduce((s, i) => s + Number(i.montant), 0)

  const allFactures = state.dossiers.flatMap(d => d.factures ?? [])
  const applyPayMontant = v => payFilters.montant === 'ttc' ? v * 1.2 : v
  const filteredPayFactures = allFactures.filter(f => {
    if (payFilters.periode === 'mois' && !f.date?.startsWith(currentMonth)) return false
    if (payFilters.periode === 'annee' && !f.date?.startsWith(currentYear)) return false
    return true
  })
  const encaisse = filteredPayFactures.filter(f => f.statut === 'payee').reduce((s, f) => s + applyPayMontant(Number(f.montant)), 0)
  const restantDu = filteredPayFactures.filter(f => f.statut !== 'payee').reduce((s, f) => s + applyPayMontant(Number(f.montant)), 0)
  const activePayFilters = payFilters.periode !== 'tout' || payFilters.montant !== 'ht'

  const closedDossiers = state.dossiers.filter(d => ['Accord', 'Clôturé', 'Sans accord'].includes(d.statut) && d.ouverture)
  const delaisJours = closedDossiers.map(d => {
    const lastDone = [...(d.taches ?? [])].filter(t => t.statut === 'done' && t.echeance).sort((a, b) => b.echeance.localeCompare(a.echeance))[0]
    if (!lastDone) return null
    return Math.max(1, Math.ceil((new Date(lastDone.echeance) - new Date(d.ouverture)) / 86400000))
  }).filter(n => n !== null)
  const delaiMoyen = delaisJours.length > 0 ? Math.round(delaisJours.reduce((s, n) => s + n, 0) / delaisJours.length) : null

  const familialeConvCount = state.dossiers.filter(d => d.type === 'Familiale Conventionnelle').length
  const familialeJudCount = state.dossiers.filter(d => d.type === 'Familiale Judiciaire').length
  const consoCount = state.dossiers.filter(d => d.type === 'Consommation').length

  const familialeCA = filterItems(state.dossiers.filter(d => d.type !== 'Consommation').flatMap(d => d.factureItems))
    .reduce((s, i) => s + applyMontant(Number(i.montant)), 0)
  const consoCA = filterItems(state.dossiers.filter(d => d.type === 'Consommation').flatMap(d => d.factureItems))
    .reduce((s, i) => s + applyMontant(Number(i.montant)), 0)
  const totalCADonut = familialeCA + consoCA

  const kpis = [
    { label: 'Total dossiers', value: totalDossiers, sub: `${activeDossiers} actifs`, trend: 'neutral' },
    { label: 'Taux de réussite', value: `${tauxReussite} %`, sub: 'Accords + Clôturés', trend: tauxReussite >= 70 ? 'up' : tauxReussite >= 50 ? 'neutral' : 'down' },
    { label: 'CA à facturer', value: `${caAFacturer.toLocaleString('fr-FR')} €`, sub: 'Prestations en attente', trend: 'neutral' },
    { label: 'CA facturé', value: `${caFacture.toLocaleString('fr-FR')} €`, sub: 'Factures émises', trend: caFacture > 0 ? 'up' : 'neutral' },
    { label: 'Délai moyen', value: delaiMoyen !== null ? `${delaiMoyen}j` : '—', sub: 'Traitement dossiers clos', trend: delaiMoyen !== null && delaiMoyen <= 60 ? 'up' : 'neutral' },
  ]

  const donutSegments = [
    { label: 'Familiale', value: familialeCA, color: '#3309ff' },
    { label: 'Consommation', value: consoCA, color: '#a855f7' },
  ]

  const accordPct = totalDossiers ? Math.round((accordDossiers / totalDossiers) * 100) : 0
  const cloturePct = totalDossiers ? Math.round((clotureDossiers / totalDossiers) * 100) : 0
  const sansAccordPct = totalDossiers ? Math.round((sansAccordDossiers / totalDossiers) * 100) : 0
  const enCoursPct = Math.max(0, 100 - accordPct - cloturePct - sansAccordPct)

  const activeFilters = chartFilters.periode !== 'tout' || chartFilters.montant !== 'ht' || chartFilters.inclure !== 'les_deux'

  return (
    <div className="space-y-5 max-w-7xl">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map(k => (
          <div key={k.label} className="stat-card">
            <span className="text-xs text-dark-400 font-medium">{k.label}</span>
            <div>
              <p className="text-2xl font-bold text-white">{k.value}</p>
              <div className="flex items-center gap-1 mt-0.5">
                {k.trend === 'up' && <TrendingUp size={12} className="text-emerald-400" />}
                {k.trend === 'down' && <TrendingDown size={12} className="text-red-400" />}
                {k.trend === 'neutral' && <Minus size={12} className="text-dark-500" />}
                <span className={`text-xs font-ref ${k.trend === 'up' ? 'text-emerald-400' : k.trend === 'down' ? 'text-red-400' : 'text-dark-500'}`}>{k.sub}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bar chart */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Chiffre d'affaires</h2>
            <p className="text-xs text-dark-600 mt-0.5 font-ref">Données illustratives (historique non disponible)</p>
          </div>
          <div className="flex rounded-lg border border-dark-700 overflow-hidden">
            {(['Semaine', 'Mois', 'Année']).map(p => (
              <button key={p} onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${period === p ? 'bg-primary-500 text-white' : 'text-dark-400 hover:text-dark-200 bg-dark-800'}`}>
                {p}
              </button>
            ))}
          </div>
        </div>
        <BarChart data={PERIOD_DATA[period]} height={180} />
      </div>

      {/* Donuts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Donut CA par type */}
        <div className="card flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">CA par type de médiation</h2>
              {activeFilters && (
                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                  {chartFilters.periode !== 'tout' && (
                    <span className="text-xs px-1.5 py-0.5 rounded bg-primary-500/20 text-primary-300 border border-primary-500/30">
                      {chartFilters.periode === 'mois' ? 'Ce mois' : 'Cette année'}
                    </span>
                  )}
                  {chartFilters.montant !== 'ht' && (
                    <span className="text-xs px-1.5 py-0.5 rounded bg-primary-500/20 text-primary-300 border border-primary-500/30">TTC</span>
                  )}
                  {chartFilters.inclure !== 'les_deux' && (
                    <span className="text-xs px-1.5 py-0.5 rounded bg-primary-500/20 text-primary-300 border border-primary-500/30">
                      {chartFilters.inclure === 'a_facturer' ? 'À facturer' : 'Facturé'}
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="relative">
              <button
                onClick={() => setChartOpen(o => !o)}
                className={`p-1.5 rounded-lg border transition-all ${chartOpen || activeFilters ? 'bg-primary-500/20 text-primary-400 border-primary-500/30' : 'text-dark-500 hover:text-dark-300 border-dark-700 hover:bg-dark-800'}`}>
                <MoreHorizontal size={16} />
              </button>
              {chartOpen && (
                <ChartFilterPanel
                  filters={chartFilters}
                  onChange={changeFilter}
                  onClose={() => setChartOpen(false)}
                />
              )}
            </div>
          </div>
          <div className="flex items-center gap-6">
            <DonutChart segments={donutSegments} size={180} />
            <div className="flex-1 space-y-3">
              {donutSegments.map((s, i) => (
                <div key={i}>
                  <div className="flex justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
                      <span className="text-xs text-dark-300">{s.label}</span>
                    </div>
                    <span className="text-xs font-ref text-dark-400">
                      {totalCADonut ? Math.round((s.value / totalCADonut) * 100) : 0} %
                    </span>
                  </div>
                  <div className="h-1.5 bg-dark-800 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${totalCADonut ? (s.value / totalCADonut) * 100 : 0}%`, backgroundColor: s.color }} />
                  </div>
                  <p className="text-xs font-ref text-dark-500 mt-0.5">
                    {s.value.toLocaleString('fr-FR')} €{chartFilters.montant === 'ttc' ? ' TTC' : ' HT'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Donut CA payé */}
        <div className="card flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">CA payé</h2>
              {activePayFilters && (
                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                  {payFilters.periode !== 'tout' && (
                    <span className="text-xs px-1.5 py-0.5 rounded bg-primary-500/20 text-primary-300 border border-primary-500/30">
                      {payFilters.periode === 'mois' ? 'Ce mois' : 'Cette année'}
                    </span>
                  )}
                  {payFilters.montant !== 'ht' && (
                    <span className="text-xs px-1.5 py-0.5 rounded bg-primary-500/20 text-primary-300 border border-primary-500/30">TTC</span>
                  )}
                </div>
              )}
            </div>
            <div className="relative">
              <button
                onClick={() => setPayOpen(o => !o)}
                className={`p-1.5 rounded-lg border transition-all ${payOpen || activePayFilters ? 'bg-primary-500/20 text-primary-400 border-primary-500/30' : 'text-dark-500 hover:text-dark-300 border-dark-700 hover:bg-dark-800'}`}>
                <MoreHorizontal size={16} />
              </button>
              {payOpen && (
                <PayFilterPanel
                  filters={payFilters}
                  onChange={changePayFilter}
                  onClose={() => setPayOpen(false)}
                />
              )}
            </div>
          </div>
          {allFactures.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-dark-600 text-xs py-8">
              Aucune facture émise
            </div>
          ) : (
            <div className="flex items-center gap-6">
              <DonutChart
                segments={[
                  { label: 'Encaissé', value: encaisse, color: '#10b981' },
                  { label: 'Restant dû', value: restantDu, color: '#ef4444' },
                ]}
                size={180}
              />
              <div className="flex-1 space-y-3">
                {[
                  { label: 'Encaissé', value: encaisse, color: '#10b981', desc: 'Factures payées' },
                  { label: 'Restant dû', value: restantDu, color: '#ef4444', desc: 'En attente de règlement' },
                ].map(s => {
                  const total = encaisse + restantDu
                  return (
                    <div key={s.label}>
                      <div className="flex justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
                          <span className="text-xs text-dark-300">{s.label}</span>
                        </div>
                        <span className="text-xs font-ref text-dark-400">
                          {total ? Math.round((s.value / total) * 100) : 0} %
                        </span>
                      </div>
                      <div className="h-1.5 bg-dark-800 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${total ? (s.value / total) * 100 : 0}%`, backgroundColor: s.color }} />
                      </div>
                      <p className="text-xs font-ref text-dark-500 mt-0.5">{s.value.toLocaleString('fr-FR')} € · {s.desc}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Répartition dossiers */}
      <div className="card space-y-4">
        <h2 className="text-sm font-semibold text-white">Répartition des dossiers</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            {[
              { label: 'Familiale Conventionnelle', count: familialeConvCount, color: 'bg-primary-500' },
              { label: 'Familiale Judiciaire', count: familialeJudCount, color: 'bg-purple-500' },
              { label: 'Consommation', count: consoCount, color: 'bg-orange-500' },
            ].map(({ label, count, color }) => (
              <div key={label}>
                <div className="flex justify-between mb-1.5">
                  <span className="text-xs text-dark-300">{label}</span>
                  <span className="text-xs font-ref text-dark-400">{count}</span>
                </div>
                <div className="h-2 bg-dark-800 rounded-full overflow-hidden">
                  <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${(count / Math.max(totalDossiers, 1)) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-2">
            {[
              ['Accord', accordPct, 'bg-emerald-500'],
              ['Clôturé', cloturePct, 'bg-primary-500'],
              ['Sans accord', sansAccordPct, 'bg-red-500'],
              ['En cours / attente', enCoursPct, 'bg-dark-600'],
            ].map(([l, p, c]) => (
              <div key={l} className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-dark-800 rounded-full overflow-hidden">
                  <div className={`h-full ${c} rounded-full transition-all`} style={{ width: `${p}%` }} />
                </div>
                <span className="text-xs font-ref text-dark-500 w-8 text-right">{p} %</span>
                <span className="text-xs text-dark-400 w-24">{l}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
