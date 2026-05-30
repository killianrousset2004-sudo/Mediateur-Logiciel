import { useState } from 'react'
import JSZip from 'jszip'
import { Document, Paragraph, TextRun, HeadingLevel, Packer } from 'docx'
import { Download, FileText, FileSpreadsheet, Archive, CheckCircle2, CalendarDays } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { generateInvoiceDocx } from '../../utils/docx'

function generateICS(events) {
  const pad = n => String(n).padStart(2, '0')
  function toICSDate(dateStr, timeStr) {
    const [y, m, d] = dateStr.split('-')
    const [h, min] = (timeStr || '00:00').split(':')
    return `${y}${m}${d}T${pad(h)}${pad(min)}00`
  }
  const now = new Date()
  const stamp = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}T${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MédiaTool//FR', 'CALSCALE:GREGORIAN']
  for (const ev of events) {
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${ev.id}@mediatool`)
    lines.push(`DTSTAMP:${stamp}`)
    lines.push(`DTSTART:${toICSDate(ev.date, ev.heure)}`)
    if (ev.heureEnd) lines.push(`DTEND:${toICSDate(ev.date, ev.heureEnd)}`)
    lines.push(`SUMMARY:${String(ev.titre).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,')}`)
    if (ev.description) lines.push(`DESCRIPTION:${String(ev.description).replace(/\n/g, '\\n')}`)
    if (ev.dossierId) lines.push(`COMMENT:Dossier ${ev.dossierId}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function exportCSV(dossiers) {
  const header = ['Référence', 'Parties', 'Type', 'Médiateur', 'Statut', 'Ouverture', 'Séances', 'Total facturé (€)']
  const rows = dossiers.map(d => [
    d.id,
    d.parties,
    d.type,
    d.mediateur,
    d.statut,
    d.ouverture,
    d.seances,
    d.factureItems.reduce((s, i) => s + Number(i.montant), 0),
  ])
  const csv = [header, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n')
  downloadBlob(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }), `dossiers-${new Date().getFullYear()}.csv`)
}

export default function Exports() {
  const { state } = useApp()
  const [loading, setLoading] = useState(null)
  const [done, setDone] = useState(null)

  const year = new Date().getFullYear()

  async function handleZip() {
    setLoading('zip')
    try {
      const zip = new JSZip()
      const dossiers = state.dossiers.filter(d => d.factureItems.length > 0)
      for (const d of dossiers) {
        const doc = await generateInvoiceDocx(d, d.factureItems, { returnDoc: true })
        const buf = await Packer.toBuffer(doc)
        zip.file(`Facture_${d.id}.docx`, buf)
      }
      const blob = await zip.generateAsync({ type: 'blob' })
      downloadBlob(blob, `factures-${year}.zip`)
      setDone('zip')
    } catch (err) {
      console.error(err)
    }
    setLoading(null)
  }

  function handleCSV() {
    setLoading('csv')
    exportCSV(state.dossiers)
    setLoading(null)
    setDone('csv')
  }

  const consoDossiers = state.dossiers.filter(d => d.type === 'Consommation')
  const totalConso = consoDossiers.reduce((s, d) => s + d.factureItems.reduce((ss, i) => ss + Number(i.montant), 0), 0)
  const accordConso = consoDossiers.filter(d => d.statut === 'Accord').length
  const tauxReussiteConso = consoDossiers.length ? Math.round((accordConso / consoDossiers.length) * 100) : 0

  async function handleRapport() {
    setLoading('rapport')
    try {
      const doc = new Document({
        sections: [{
          children: [
            new Paragraph({ text: `Rapport annuel ${year} — Médiation Consommation`, heading: HeadingLevel.HEADING_1 }),
            new Paragraph({ text: `Centre de Médiation — ${state.parametres.nomOrganisation}`, style: 'Normal' }),
            new Paragraph({ text: '' }),
            new Paragraph({ text: 'Statistiques', heading: HeadingLevel.HEADING_2 }),
            new Paragraph({ children: [new TextRun({ text: `Dossiers consommation : ${consoDossiers.length}` })] }),
            new Paragraph({ children: [new TextRun({ text: `Accords obtenus : ${accordConso} (${tauxReussiteConso} %)` })] }),
            new Paragraph({ children: [new TextRun({ text: `Total honoraires professionnels : ${totalConso.toLocaleString('fr-FR')} €` })] }),
            new Paragraph({ text: '' }),
            new Paragraph({ text: 'Dossiers', heading: HeadingLevel.HEADING_2 }),
            ...consoDossiers.map(d => new Paragraph({
              children: [new TextRun({ text: `${d.id} — ${d.parties} — ${d.statut}` })],
            })),
          ],
        }],
      })
      const blob = await Packer.toBlob(doc)
      downloadBlob(blob, `rapport-consommation-${year}.docx`)
      setDone('rapport')
    } catch (err) {
      console.error(err)
    }
    setLoading(null)
  }

  function handleIcal() {
    setLoading('ical')
    const ics = generateICS(state.events)
    downloadBlob(new Blob([ics], { type: 'text/calendar;charset=utf-8' }), `agenda-mediatool-${year}.ics`)
    setLoading(null)
    setDone('ical')
  }

  const actions = [
    {
      id: 'csv',
      icon: FileSpreadsheet,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      title: 'Liste des dossiers (CSV)',
      desc: `Exporte les ${state.dossiers.length} dossiers avec leurs informations principales. Compatible Excel et LibreOffice.`,
      btn: 'Exporter CSV',
      onClick: handleCSV,
    },
    {
      id: 'zip',
      icon: Archive,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
      title: 'Factures groupées (ZIP)',
      desc: `Archive ZIP contenant les factures .docx des ${state.dossiers.filter(d => d.factureItems.length > 0).length} dossiers facturés.`,
      btn: loading === 'zip' ? 'Génération…' : 'Exporter ZIP',
      onClick: handleZip,
    },
    {
      id: 'ical',
      icon: CalendarDays,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10',
      title: 'Agenda (iCal / .ics)',
      desc: `Exporte les ${state.events.length} événements au format iCal (.ics). Compatible Google Agenda, Apple Agenda et Outlook.`,
      btn: 'Exporter iCal',
      onClick: handleIcal,
    },
    {
      id: 'rapport',
      icon: FileText,
      color: 'text-primary-400',
      bg: 'bg-primary-500/10',
      title: `Rapport annuel consommation ${year}`,
      desc: `Rapport récapitulatif des ${consoDossiers.length} dossiers consommation : statistiques, taux de réussite, liste des dossiers.`,
      btn: loading === 'rapport' ? 'Génération…' : 'Générer le rapport',
      onClick: handleRapport,
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-white">Exports</h2>
        <p className="text-xs text-dark-500 mt-0.5">Exportez vos données dans différents formats.</p>
      </div>

      <div className="space-y-4">
        {actions.map(a => (
          <div key={a.id} className="card flex items-start gap-4">
            <div className={`w-10 h-10 rounded-xl ${a.bg} flex items-center justify-center shrink-0`}>
              <a.icon size={20} className={a.color} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white mb-0.5">{a.title}</p>
              <p className="text-xs text-dark-500">{a.desc}</p>
            </div>
            <button
              onClick={a.onClick}
              disabled={loading === a.id}
              className="btn-primary shrink-0 py-1.5 text-xs disabled:opacity-50"
            >
              {done === a.id ? <><CheckCircle2 size={13} /> Téléchargé</> : <><Download size={13} /> {a.btn}</>}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
