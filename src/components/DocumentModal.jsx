import { useState } from 'react'
import { createPortal } from 'react-dom'
import { X, FileText, ChevronLeft, Download } from 'lucide-react'
import { useApp } from '../context/AppContext'
import DateInput from './DateInput'
import {
  genConvocationEntretien,
  genNotificationTribunal,
  genAccordMediation,
  genNotificationIrrecevabilite,
  genPropositionSolution,
  MOTIFS_IRRECEVABILITE,
} from '../utils/docxTemplates'

const TEMPLATES = [
  { id: 'convocation', label: 'Convocation à entretien', icon: '📋', description: 'Convocation d\'une partie à un entretien individuel de médiation.' },
  { id: 'tribunal', label: 'Notification tribunal', icon: '⚖️', description: 'Notification d\'un jalon au tribunal dans le cadre d\'une médiation judiciaire.' },
  { id: 'accord', label: 'Accord de médiation', icon: '🤝', description: 'Document formalisant l\'accord trouvé entre les parties.' },
  { id: 'irrecevabilite', label: 'Notification irrecevabilité', icon: '🚫', description: 'Notification au consommateur de l\'irrecevabilité de sa demande.' },
  { id: 'proposition', label: 'Proposition de solution', icon: '💡', description: 'Proposition de solution rédigée par le médiateur.' },
]

function getPartyNames(dossier) {
  const ps = dossier.partiesPrenantes
  if (ps.length >= 2) return { a: `${ps[0].prenom} ${ps[0].nom}`.trim(), b: `${ps[1].prenom} ${ps[1].nom}`.trim() }
  const parts = dossier.parties.split(' / ')
  return { a: parts[0] ?? '', b: parts[1] ?? '' }
}

export default function DocumentModal({ dossier, onClose }) {
  const { state, dispatch } = useApp()
  const [selected, setSelected] = useState(null)
  const [form, setForm] = useState({})
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const org = state.parametres.nomOrganisation
  const mediateur = state.parametres.mediateur
  const { a: partieA, b: partieB } = getPartyNames(dossier)

  function setF(k, v) { setForm(f => ({ ...f, [k]: v })) }

  async function handleGenerate() {
    setLoading(true)
    try {
      const base = { dossier, organisation: org, mediateur }
      switch (selected) {
        case 'convocation':
          await genConvocationEntretien({ ...base, partie: form.partie || partieA, date: form.date || '', heure: form.heure || '', lieu: form.lieu || '' })
          break
        case 'tribunal':
          await genNotificationTribunal({ ...base, jalon: form.jalon || '', dateNotification: form.dateNotification || '', tribunal: form.tribunal || '' })
          break
        case 'accord':
          await genAccordMediation({ ...base, partieA: form.partieA || partieA, partieB: form.partieB || partieB, objet: form.objet || dossier.notes, termes: form.termes || '', lieu: form.lieu || '' })
          break
        case 'irrecevabilite':
          await genNotificationIrrecevabilite({ ...base, consommateur: form.consommateur || partieA, motif: form.motif || MOTIFS_IRRECEVABILITE[0] })
          break
        case 'proposition':
          await genPropositionSolution({ ...base, partieA: form.partieA || partieA, partieB: form.partieB || partieB, resumeLitige: form.resumeLitige || '', proposition: form.proposition || '', delaiReponse: form.delaiReponse || 15 })
          break
      }
      dispatch({
        type: 'ADD_DOCUMENT',
        doc: {
          id: `doc-${Date.now()}`,
          dossierId: dossier.id,
          dossierParties: dossier.parties,
          templateId: selected,
          templateLabel: TEMPLATES.find(t => t.id === selected)?.label ?? selected,
          date: new Date().toISOString().slice(0, 10),
        },
      })
      setDone(true)
    } catch (err) {
      console.error(err)
    }
    setLoading(false)
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl w-full max-w-lg mx-4 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-800 shrink-0">
          <div className="flex items-center gap-2">
            {selected && !done && (
              <button onClick={() => setSelected(null)} className="text-dark-400 hover:text-dark-100 transition-colors mr-1">
                <ChevronLeft size={18} />
              </button>
            )}
            <h2 className="text-sm font-semibold text-white">
              {done ? 'Document généré' : selected ? TEMPLATES.find(t => t.id === selected)?.label : 'Générer un document'}
            </h2>
          </div>
          <button onClick={onClose} className="text-dark-500 hover:text-dark-200 transition-colors"><X size={18} /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {/* Step 1 — template choice */}
          {!selected && (
            <div className="space-y-2">
              <p className="text-xs text-dark-500 mb-3 font-ref">Dossier {dossier.id} — {dossier.parties}</p>
              {TEMPLATES.map(t => (
                <button
                  key={t.id}
                  onClick={() => { setSelected(t.id); setForm({}); setDone(false) }}
                  className="w-full flex items-start gap-3 p-3.5 rounded-xl border border-dark-700 bg-dark-800 hover:border-primary-500/40 hover:bg-primary-500/5 transition-all text-left group"
                >
                  <span className="text-xl shrink-0">{t.icon}</span>
                  <div>
                    <p className="text-sm font-medium text-dark-100 group-hover:text-white">{t.label}</p>
                    <p className="text-xs text-dark-500 mt-0.5">{t.description}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Step 2 — variables form */}
          {selected && !done && (
            <div className="space-y-4">
              {selected === 'convocation' && (
                <>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Destinataire (nom complet)</label>
                    <input value={form.partie ?? partieA} onChange={e => setF('partie', e.target.value)} className="w-full input-field" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-dark-400 mb-1">Date de l'entretien</label>
                      <DateInput value={form.date ?? ''} onChange={v => setF('date', v)} className="w-full" />
                    </div>
                    <div>
                      <label className="block text-xs text-dark-400 mb-1">Heure</label>
                      <input type="time" value={form.heure ?? ''} onChange={e => setF('heure', e.target.value)} className="w-full input-field" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Lieu</label>
                    <input value={form.lieu ?? ''} onChange={e => setF('lieu', e.target.value)} placeholder="Salle A, visio…" className="w-full input-field" />
                  </div>
                </>
              )}

              {selected === 'tribunal' && (
                <>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Jalon / étape notifiée</label>
                    <select value={form.jalon ?? ''} onChange={e => setF('jalon', e.target.value)} className="w-full input-field">
                      <option value="">— Sélectionner —</option>
                      {dossier.taches.filter(t => t.type === 'notification').map(t => (
                        <option key={t.id} value={t.titre}>{t.titre}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Juridiction</label>
                    <input value={form.tribunal ?? ''} onChange={e => setF('tribunal', e.target.value)} placeholder="Tribunal judiciaire de Paris" className="w-full input-field" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Date de notification</label>
                    <DateInput value={form.dateNotification ?? new Date().toISOString().slice(0, 10)} onChange={v => setF('dateNotification', v)} className="w-full" />
                  </div>
                </>
              )}

              {selected === 'accord' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-dark-400 mb-1">Partie A</label>
                      <input value={form.partieA ?? partieA} onChange={e => setF('partieA', e.target.value)} className="w-full input-field" />
                    </div>
                    <div>
                      <label className="block text-xs text-dark-400 mb-1">Partie B</label>
                      <input value={form.partieB ?? partieB} onChange={e => setF('partieB', e.target.value)} className="w-full input-field" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Objet du litige</label>
                    <input value={form.objet ?? dossier.notes} onChange={e => setF('objet', e.target.value)} className="w-full input-field" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Termes de l'accord</label>
                    <textarea value={form.termes ?? ''} onChange={e => setF('termes', e.target.value)} rows={4} className="w-full input-field resize-none" placeholder="Détaillez ici les termes de l'accord conclu…" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Lieu de signature</label>
                    <input value={form.lieu ?? ''} onChange={e => setF('lieu', e.target.value)} className="w-full input-field" />
                  </div>
                </>
              )}

              {selected === 'irrecevabilite' && (
                <>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Consommateur</label>
                    <input value={form.consommateur ?? partieA} onChange={e => setF('consommateur', e.target.value)} className="w-full input-field" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Motif d'irrecevabilité</label>
                    <select value={form.motif ?? MOTIFS_IRRECEVABILITE[0]} onChange={e => setF('motif', e.target.value)} className="w-full input-field">
                      {MOTIFS_IRRECEVABILITE.map(m => <option key={m}>{m}</option>)}
                    </select>
                  </div>
                </>
              )}

              {selected === 'proposition' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-dark-400 mb-1">Partie A</label>
                      <input value={form.partieA ?? partieA} onChange={e => setF('partieA', e.target.value)} className="w-full input-field" />
                    </div>
                    <div>
                      <label className="block text-xs text-dark-400 mb-1">Partie B / Professionnel</label>
                      <input value={form.partieB ?? partieB} onChange={e => setF('partieB', e.target.value)} className="w-full input-field" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Résumé du litige</label>
                    <textarea value={form.resumeLitige ?? ''} onChange={e => setF('resumeLitige', e.target.value)} rows={2} className="w-full input-field resize-none" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Proposition du médiateur</label>
                    <textarea value={form.proposition ?? ''} onChange={e => setF('proposition', e.target.value)} rows={4} className="w-full input-field resize-none" placeholder="Rédigez ici votre proposition de solution…" />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1">Délai de réponse (jours)</label>
                    <input type="number" value={form.delaiReponse ?? 15} onChange={e => setF('delaiReponse', e.target.value)} min={1} className="w-full input-field font-ref" />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Done state */}
          {done && (
            <div className="flex flex-col items-center gap-4 py-8">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <Download size={24} className="text-emerald-400" />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-white">Document téléchargé</p>
                <p className="text-xs text-dark-400 mt-1">Le fichier .docx a été enregistré dans vos téléchargements.</p>
              </div>
              <button onClick={() => { setSelected(null); setDone(false) }} className="btn-secondary">
                Générer un autre document
              </button>
            </div>
          )}
        </div>

        {selected && !done && (
          <div className="flex justify-end gap-3 px-6 py-4 border-t border-dark-800 shrink-0">
            <button type="button" onClick={() => setSelected(null)} className="btn-secondary">Retour</button>
            <button onClick={handleGenerate} disabled={loading} className="btn-primary">
              <FileText size={15} />
              {loading ? 'Génération…' : 'Générer .docx'}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}
