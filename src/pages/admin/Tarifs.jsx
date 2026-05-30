import { useState } from 'react'
import { Check, Euro, Info } from 'lucide-react'
import { useApp } from '../../context/AppContext'

export default function Tarifs() {
  const { state, dispatch } = useApp()
  const [form, setForm] = useState({ ...state.tarifs })
  const [saved, setSaved] = useState(false)

  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function handleSave() {
    dispatch({ type: 'UPDATE_TARIFS', changes: { ...form, familialeNiveau1: Number(form.familialeNiveau1), familialeNiveau2: Number(form.familialeNiveau2), nbPersonnesDefaut: Number(form.nbPersonnesDefaut), consommationHonoraires: Number(form.consommationHonoraires), tauxHoraire: Number(form.tauxHoraire) } })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-white">Grille tarifaire</h2>
        <p className="text-xs text-dark-500 mt-0.5">Ces tarifs sont proposés par défaut dans les fiches de facturation des dossiers.</p>
      </div>

      {/* Familiale */}
      <div className="card space-y-5">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-primary-500" />
          <h3 className="text-sm font-semibold text-white">Médiation Familiale</h3>
        </div>

        <div className="flex items-start gap-2 p-3 bg-dark-800 rounded-lg border border-dark-700 text-xs text-dark-400">
          <Info size={14} className="text-primary-400 shrink-0 mt-0.5" />
          <p>Tarif par personne par séance. Deux niveaux selon les ressources des parties (barème CNAF ou revenus déclarés).</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-dark-300 mb-1">Niveau 1 — Revenus modestes (€/personne/séance)</label>
            <div className="relative">
              <Euro size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
              <input type="number" min="0" value={form.familialeNiveau1} onChange={e => setF('familialeNiveau1', e.target.value)} className="w-full input-field pl-8 font-ref" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-dark-300 mb-1">Niveau 2 — Revenus standards (€/personne/séance)</label>
            <div className="relative">
              <Euro size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
              <input type="number" min="0" value={form.familialeNiveau2} onChange={e => setF('familialeNiveau2', e.target.value)} className="w-full input-field pl-8 font-ref" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-dark-300 mb-1">Nombre de personnes par défaut</label>
            <input type="number" min="1" max="10" value={form.nbPersonnesDefaut} onChange={e => setF('nbPersonnesDefaut', e.target.value)} className="w-full input-field font-ref" />
          </div>
        </div>

        <div className="p-3 bg-dark-950 rounded-lg border border-dark-800">
          <p className="text-xs text-dark-500 mb-2 font-semibold">Simulation ({form.nbPersonnesDefaut} personnes, 3 séances)</p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex justify-between">
              <span className="text-dark-400">Niveau 1</span>
              <span className="font-ref text-emerald-400">{(form.familialeNiveau1 * form.nbPersonnesDefaut * 3).toLocaleString('fr-FR')} €</span>
            </div>
            <div className="flex justify-between">
              <span className="text-dark-400">Niveau 2</span>
              <span className="font-ref text-emerald-400">{(form.familialeNiveau2 * form.nbPersonnesDefaut * 3).toLocaleString('fr-FR')} €</span>
            </div>
          </div>
        </div>
      </div>

      {/* Consommation */}
      <div className="card space-y-5">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-orange-500" />
          <h3 className="text-sm font-semibold text-white">Médiation Consommation</h3>
        </div>

        <div className="flex items-start gap-2 p-3 bg-dark-800 rounded-lg border border-dark-700 text-xs text-dark-400">
          <Info size={14} className="text-orange-400 shrink-0 mt-0.5" />
          <p>La médiation consommation est <strong className="text-dark-200">gratuite pour le consommateur</strong> (article L.611-3 du Code de la consommation). Les honoraires sont pris en charge par le professionnel.</p>
        </div>

        <div>
          <label className="block text-xs font-medium text-dark-300 mb-1">Honoraires au professionnel (€, montant libre)</label>
          <div className="relative">
            <Euro size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
            <input type="number" min="0" value={form.consommationHonoraires} onChange={e => setF('consommationHonoraires', e.target.value)} className="w-full input-field pl-8 font-ref" />
          </div>
          <p className="text-xs text-dark-600 mt-1">Cette valeur est proposée par défaut et reste modifiable dossier par dossier.</p>
        </div>
      </div>

      {/* Taux horaire */}
      <div className="card space-y-5">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-purple-500" />
          <h3 className="text-sm font-semibold text-white">Taux horaire</h3>
        </div>

        <div className="flex items-start gap-2 p-3 bg-dark-800 rounded-lg border border-dark-700 text-xs text-dark-400">
          <Info size={14} className="text-purple-400 shrink-0 mt-0.5" />
          <p>Utilisé pour la facturation à l'heure dans les dossiers. Le montant est calculé automatiquement (durée × taux).</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-dark-300 mb-1">Taux horaire (€/heure)</label>
            <div className="relative">
              <Euro size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-500" />
              <input type="number" min="0" value={form.tauxHoraire ?? 120} onChange={e => setF('tauxHoraire', e.target.value)} className="w-full input-field pl-8 font-ref" />
            </div>
          </div>
          <div className="flex items-end pb-1">
            <p className="text-xs text-dark-600">Ex : 2h30 × {form.tauxHoraire ?? 120} € = <span className="text-emerald-400 font-ref">{((form.tauxHoraire ?? 120) * 2.5).toLocaleString('fr-FR')} €</span></p>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={handleSave} className="btn-primary">
          {saved ? <><Check size={15} /> Enregistré</> : 'Enregistrer les tarifs'}
        </button>
      </div>
    </div>
  )
}
