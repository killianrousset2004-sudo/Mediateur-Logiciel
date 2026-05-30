import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown } from 'lucide-react'

export const STATUS_OPTIONS = ['En cours', 'En attente', 'Accord', 'Clôturé', 'Sans accord']
export const TYPE_OPTIONS = ['Familiale Conventionnelle', 'Familiale Judiciaire', 'Consommation']

export const STATUS_BADGE = {
  'En cours':    'badge-blue',
  'En attente':  'badge-orange',
  'Accord':      'badge-green',
  'Clôturé':     'badge-gray',
  'Sans accord': 'badge-red',
}

export const TYPE_BADGE = {
  'Familiale Conventionnelle': 'badge-gray',
  'Familiale Judiciaire':      'badge-gray',
  'Consommation':              'badge-gray',
}

export default function EditableBadge({ value, options, colorMap, onChange }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const btnRef = useRef(null)
  const dropRef = useRef(null)

  function handleClick(e) {
    e.stopPropagation()
    const rect = btnRef.current.getBoundingClientRect()
    setPos({ top: rect.bottom + 4, left: rect.left })
    setOpen(o => !o)
  }

  useEffect(() => {
    if (!open) return
    function onDown(e) {
      if (!dropRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const badgeClass = colorMap[value] ?? 'badge-gray'

  return (
    <>
      <button
        ref={btnRef}
        onClick={handleClick}
        className={`${badgeClass} inline-flex items-center gap-1 cursor-pointer hover:opacity-80 transition-opacity`}
      >
        {value}
        <ChevronDown size={9} />
      </button>

      {open && createPortal(
        <div
          ref={dropRef}
          style={{ position: 'fixed', top: pos.top, left: pos.left, zIndex: 9999 }}
          className="bg-dark-800 border border-dark-700 rounded-lg shadow-2xl py-1 min-w-max"
        >
          {options.map(opt => (
            <button
              key={opt}
              onClick={(e) => { e.stopPropagation(); onChange(opt); setOpen(false) }}
              className={`w-full text-left px-3 py-1.5 flex items-center gap-2 hover:bg-dark-700 transition-colors ${opt === value ? 'bg-dark-700/50' : ''}`}
            >
              <span className={colorMap[opt] ?? 'badge-gray'}>{opt}</span>
            </button>
          ))}
        </div>,
        document.body
      )}
    </>
  )
}
