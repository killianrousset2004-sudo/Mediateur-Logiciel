import { useState } from 'react'
import { Plus, X } from 'lucide-react'

const QUICK = [7, 2, 1]

export function alertPillClass(n) {
  if (n <= 2) return 'bg-red-500/20 text-red-300 border-red-500/30'
  if (n <= 5) return 'bg-orange-500/20 text-orange-300 border-orange-500/30'
  if (n <= 9) return 'bg-orange-300/15 text-orange-200 border-orange-200/30'
  return 'bg-amber-500/15 text-amber-300 border-amber-500/25'
}

export default function AlertPills({ value = [], onChange }) {
  const [custom, setCustom] = useState('')

  function add(n) {
    const num = parseInt(n, 10)
    if (!num || num < 1 || num > 365 || value.includes(num)) return
    onChange([...value, num].sort((a, b) => b - a))
    setCustom('')
  }

  function remove(n) {
    onChange(value.filter(x => x !== n))
  }

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {[...value].sort((a, b) => b - a).map(n => (
            <span key={n} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-medium ${alertPillClass(n)}`}>
              J-{n}
              <button type="button" onClick={() => remove(n)} className="opacity-70 hover:opacity-100 transition-opacity -mr-0.5">
                <X size={9} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex items-center gap-1.5 flex-wrap">
        {QUICK.map(n => (
          <button key={n} type="button"
            onClick={() => value.includes(n) ? remove(n) : add(n)}
            className={`px-2.5 py-1 rounded border text-xs font-medium transition-all ${value.includes(n) ? alertPillClass(n) : 'bg-dark-900 text-dark-500 border-dark-700 hover:border-dark-500 hover:text-dark-300'}`}>
            J-{n}
          </button>
        ))}
        <div className="flex items-center gap-1 ml-1">
          <input
            type="number" min="1" max="365"
            value={custom}
            onChange={e => setCustom(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(custom) } }}
            placeholder="14…"
            className="w-14 input-field py-1 text-xs text-center"
          />
          <button type="button" onClick={() => add(custom)}
            className="p-1.5 rounded border border-dark-700 text-dark-500 hover:text-dark-200 hover:border-dark-500 transition-colors">
            <Plus size={11} />
          </button>
        </div>
      </div>
    </div>
  )
}
