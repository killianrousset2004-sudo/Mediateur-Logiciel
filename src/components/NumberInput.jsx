export default function NumberInput({ value, onChange, min, max, step = 1, className = '', placeholder = '' }) {
  const num = value === '' || value === null || value === undefined ? null : Number(value)

  function decrement() {
    if (num === null) return
    if (num <= 0) { onChange(''); return }
    onChange(Math.max(0, num - step))
  }

  function increment() {
    const current = num ?? 0
    if (max !== undefined && current >= max) return
    onChange(current + step)
  }

  function handleChange(e) {
    const v = e.target.value
    if (v === '') { onChange(''); return }
    const n = parseInt(v, 10)
    if (isNaN(n)) return
    if (max !== undefined && n > max) return
    onChange(n)
  }

  return (
    <div className={`flex items-center rounded-lg border border-dark-600 bg-dark-900 overflow-hidden ${className}`}>
      <button
        type="button"
        onClick={decrement}
        className="px-3 py-2 text-dark-400 hover:text-white hover:bg-dark-700 transition-colors text-sm font-medium select-none"
      >
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        value={value === null || value === undefined ? '' : String(value)}
        onChange={handleChange}
        placeholder={placeholder || '—'}
        className="flex-1 text-center text-sm bg-transparent text-dark-100 outline-none py-2 min-w-0 font-ref placeholder-dark-600"
      />
      <button
        type="button"
        onClick={increment}
        className="px-3 py-2 text-dark-400 hover:text-white hover:bg-dark-700 transition-colors text-sm font-medium select-none"
      >
        +
      </button>
    </div>
  )
}
