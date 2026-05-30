import { createPortal } from 'react-dom'
import { AlertTriangle, X } from 'lucide-react'

export default function ConfirmModal({ title, warning, items, confirmLabel = 'Confirmer', onConfirm, onClose }) {
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl w-full max-w-sm mx-4">
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-800">
          <h2 className="text-sm font-semibold text-white">{title}</h2>
          <button onClick={onClose} className="text-dark-500 hover:text-dark-200 transition-colors"><X size={16} /></button>
        </div>
        <div className="px-5 py-4 space-y-3">
          {warning && (
            <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
              <AlertTriangle size={14} className="text-red-400 shrink-0" />
              <p className="text-sm text-red-300 font-medium">{warning}</p>
            </div>
          )}
          {items?.length > 0 && (
            <ul className="space-y-1 pl-4">
              {items.map((item, i) => (
                <li key={i} className="text-xs text-dark-400 list-disc">{item}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex justify-end gap-3 px-5 py-4 border-t border-dark-800">
          <button onClick={onClose} className="btn-secondary">Annuler</button>
          <button
            onClick={() => { onConfirm(); onClose() }}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
