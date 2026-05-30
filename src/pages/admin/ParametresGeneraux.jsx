import { useState } from 'react'
import { Check } from 'lucide-react'
import { useApp } from '../../context/AppContext'

export default function ParametresGeneraux() {
  const { state, dispatch } = useApp()
  const [form, setForm] = useState({ ...state.parametres })
  const [saved, setSaved] = useState(false)

  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function handleSave() {
    dispatch({ type: 'UPDATE_PARAMETRES', changes: form })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-white">Paramètres généraux</h2>
        <p className="text-xs text-dark-500 mt-0.5">Ces informations apparaissent dans les documents générés.</p>
      </div>

      <div className="card space-y-5">
        <h3 className="text-sm font-semibold text-dark-300">Organisation</h3>

        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-xs text-dark-400 mb-1">Nom de l'organisation</label>
            <input value={form.nomOrganisation} onChange={e => setF('nomOrganisation', e.target.value)} className="w-full input-field" />
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Numéro d'agrément</label>
            <input value={form.numeroAgrement} onChange={e => setF('numeroAgrement', e.target.value)} className="w-full input-field font-ref" placeholder="MEDXXXXXX" />
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Email</label>
            <input type="email" value={form.email} onChange={e => setF('email', e.target.value)} className="w-full input-field font-ref" />
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Téléphone</label>
            <input value={form.telephone} onChange={e => setF('telephone', e.target.value)} className="w-full input-field font-ref" />
          </div>
          <div>
            <label className="block text-xs text-dark-400 mb-1">Médiateur (affiché dans les documents)</label>
            <input value={form.mediateur} onChange={e => setF('mediateur', e.target.value)} className="w-full input-field" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-dark-400 mb-1">Adresse</label>
            <input value={form.adresse} onChange={e => setF('adresse', e.target.value)} className="w-full input-field" />
          </div>
        </div>

        {/* Preview */}
        <div className="p-4 bg-dark-950 rounded-xl border border-dark-800 space-y-1">
          <p className="text-xs text-dark-500 mb-2 font-semibold uppercase tracking-wider">Aperçu en-tête document</p>
          <p className="text-lg font-bold text-white" style={{ color: '#3309ff' }}>{form.nomOrganisation || 'MédiaTool'}</p>
          <p className="text-xs text-dark-400">Service de Médiation Professionnelle</p>
          {form.mediateur && <p className="text-xs text-dark-500 font-ref">{form.mediateur}</p>}
          {form.email && <p className="text-xs text-dark-600 font-ref">{form.email}</p>}
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={handleSave} className="btn-primary">
          {saved ? <><Check size={15} /> Enregistré</> : 'Enregistrer'}
        </button>
      </div>
    </div>
  )
}
