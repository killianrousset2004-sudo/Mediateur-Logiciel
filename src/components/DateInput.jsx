import { useState, useEffect } from 'react'

function isoToDisplay(iso) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return ''
  return `${d}/${m}/${y}`
}

export default function DateInput({ value, onChange, className = '', required, placeholder }) {
  const [display, setDisplay] = useState(isoToDisplay(value))

  useEffect(() => {
    setDisplay(isoToDisplay(value))
  }, [value])

  function handleChange(e) {
    let digits = e.target.value.replace(/\D/g, '')
    if (digits.length > 8) digits = digits.slice(0, 8)

    let formatted = digits
    if (digits.length > 4) {
      formatted = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4)
    } else if (digits.length > 2) {
      formatted = digits.slice(0, 2) + '/' + digits.slice(2)
    }

    setDisplay(formatted)

    if (digits.length === 0) {
      onChange('')
    } else if (digits.length === 8) {
      const iso = `${digits.slice(4)}-${digits.slice(2, 4)}-${digits.slice(0, 2)}`
      const d = new Date(iso + 'T00:00:00')
      if (!isNaN(d.getTime())) onChange(iso)
    }
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      value={display}
      onChange={handleChange}
      placeholder={placeholder ?? 'jj/mm/aaaa'}
      className={`input-field font-ref ${className}`}
      required={required}
    />
  )
}
