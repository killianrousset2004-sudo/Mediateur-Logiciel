import {
  Document, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, Packer, HeadingLevel,
} from 'docx'

function border() {
  return { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' }
}

function cell(text, opts = {}) {
  return new TableCell({
    children: [new Paragraph({
      children: [new TextRun({ text: String(text), ...opts })],
      alignment: opts.alignment ?? AlignmentType.LEFT,
    })],
    borders: { top: border(), bottom: border(), left: border(), right: border() },
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
  })
}

export async function generateInvoiceDocx(dossier, factureItems, opts = {}) {
  const today = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
  const refFacture = `FAC-${dossier.id.replace('DOS-', '')}-${Date.now().toString().slice(-4)}`
  const total = factureItems.reduce((s, i) => s + Number(i.montant), 0)

  const doc = new Document({
    sections: [{
      properties: { page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      children: [
        // En-tête MédiaTool
        new Paragraph({
          children: [new TextRun({ text: 'MédiaTool', bold: true, size: 52, color: '3309ff' })],
          alignment: AlignmentType.CENTER,
        }),
        new Paragraph({
          children: [new TextRun({ text: 'Service de Médiation Professionnelle', size: 22, color: '888888' })],
          alignment: AlignmentType.CENTER,
          spacing: { after: 480 },
        }),

        // Titre facture
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          children: [new TextRun({ text: 'FACTURE', bold: true, size: 44, color: '111111' })],
          spacing: { after: 200 },
        }),

        // Métadonnées
        new Paragraph({ children: [new TextRun({ text: `Référence : `, bold: true, size: 22 }), new TextRun({ text: refFacture, size: 22, font: 'Arial' })], spacing: { after: 100 } }),
        new Paragraph({ children: [new TextRun({ text: `Date d'émission : `, bold: true, size: 22 }), new TextRun({ text: today, size: 22 })], spacing: { after: 400 } }),

        // Dossier
        new Paragraph({ children: [new TextRun({ text: 'Dossier', bold: true, size: 26, color: '3309ff' })], spacing: { after: 120 } }),
        new Paragraph({ children: [new TextRun({ text: `Référence : ${dossier.id}`, size: 22 })], spacing: { after: 80 } }),
        new Paragraph({ children: [new TextRun({ text: `Type : ${dossier.type}`, size: 22 })], spacing: { after: 80 } }),
        new Paragraph({ children: [new TextRun({ text: `Parties : ${dossier.parties}`, size: 22 })], spacing: { after: 80 } }),
        new Paragraph({ children: [new TextRun({ text: `Médiateur : ${dossier.mediateur}`, size: 22 })], spacing: { after: 400 } }),

        // Parties prenantes
        ...(dossier.partiesPrenantes.length > 0 ? [
          new Paragraph({ children: [new TextRun({ text: 'Parties prenantes', bold: true, size: 26, color: '3309ff' })], spacing: { after: 120 } }),
          ...dossier.partiesPrenantes.map(p =>
            new Paragraph({ children: [new TextRun({ text: `${p.role} : ${p.prenom} ${p.nom}${p.email ? ` — ${p.email}` : ''}`, size: 22 })], spacing: { after: 60 } })
          ),
          new Paragraph({ children: [], spacing: { after: 300 } }),
        ] : []),

        // Tableau des prestations
        new Paragraph({ children: [new TextRun({ text: 'Prestations', bold: true, size: 26, color: '3309ff' })], spacing: { after: 160 } }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              tableHeader: true,
              children: [
                cell('Description', { bold: true }),
                cell('Montant (€)', { bold: true, alignment: AlignmentType.RIGHT }),
              ],
            }),
            ...factureItems.map(item =>
              new TableRow({
                children: [
                  cell(item.description),
                  cell(`${Number(item.montant).toLocaleString('fr-FR')} €`, { alignment: AlignmentType.RIGHT }),
                ],
              })
            ),
            new TableRow({
              children: [
                cell('Total TTC', { bold: true }),
                cell(`${total.toLocaleString('fr-FR')} €`, { bold: true, alignment: AlignmentType.RIGHT }),
              ],
            }),
          ],
        }),

        // Pied de page
        new Paragraph({ children: [], spacing: { before: 600 } }),
        new Paragraph({
          children: [new TextRun({ text: 'Signature du médiateur', size: 22, color: '888888' })],
          spacing: { after: 400 },
        }),
        new Paragraph({
          children: [new TextRun({ text: '___________________________', size: 22, color: 'BBBBBB' })],
        }),
      ],
    }],
  })

  if (opts.returnDoc) return doc

  const blob = await Packer.toBlob(doc)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${refFacture}.docx`
  a.click()
  URL.revokeObjectURL(url)
}
