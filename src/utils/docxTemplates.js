import {
  Document, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, Packer, HeadingLevel,
} from 'docx'

// ─── Shared helpers ───────────────────────────────────────────────────────────

function bdr() {
  return { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' }
}

function cell(text, opts = {}) {
  return new TableCell({
    children: [new Paragraph({
      children: [new TextRun({ text: String(text ?? ''), size: 22, ...opts })],
      alignment: opts.alignment ?? AlignmentType.LEFT,
    })],
    borders: { top: bdr(), bottom: bdr(), left: bdr(), right: bdr() },
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    width: opts.width,
  })
}

function header(organisation = 'MédiaTool') {
  return [
    new Paragraph({
      children: [new TextRun({ text: organisation, bold: true, size: 52, color: '3309ff' })],
      alignment: AlignmentType.CENTER,
    }),
    new Paragraph({
      children: [new TextRun({ text: 'Service de Médiation Professionnelle', size: 22, color: '888888' })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 480 },
    }),
  ]
}

function divider() {
  return new Paragraph({
    children: [new TextRun({ text: '─'.repeat(60), color: 'CCCCCC', size: 16 })],
    spacing: { before: 200, after: 200 },
  })
}

function field(label, value) {
  return new Paragraph({
    children: [
      new TextRun({ text: `${label} : `, bold: true, size: 22 }),
      new TextRun({ text: String(value ?? '—'), size: 22 }),
    ],
    spacing: { after: 80 },
  })
}

function sectionTitle(text) {
  return new Paragraph({
    children: [new TextRun({ text, bold: true, size: 26, color: '3309ff' })],
    spacing: { before: 300, after: 120 },
  })
}

async function downloadDoc(doc, filename) {
  const blob = await Packer.toBlob(doc)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

const today = () => new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })

// ─── Template 1 : Convocation à entretien ─────────────────────────────────────

export async function genConvocationEntretien({ dossier, partie, date, heure, lieu, mediateur, organisation }) {
  const doc = new Document({
    sections: [{
      properties: { page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      children: [
        ...header(organisation),
        new Paragraph({
          children: [new TextRun({ text: 'CONVOCATION À ENTRETIEN DE MÉDIATION', bold: true, size: 36 })],
          spacing: { after: 400 },
        }),

        sectionTitle('Destinataire'),
        field('Nom / Raison sociale', partie),
        new Paragraph({ children: [], spacing: { after: 200 } }),

        sectionTitle('Objet de la convocation'),
        new Paragraph({
          children: [new TextRun({
            text: 'Nous vous prions de bien vouloir vous présenter à un entretien individuel de médiation dans le cadre du dossier mentionné ci-dessous.',
            size: 22,
          })],
          spacing: { after: 200 },
        }),

        sectionTitle('Informations pratiques'),
        field('Référence dossier', dossier.id),
        field('Parties', dossier.parties),
        field('Date', date),
        field('Heure', heure),
        field('Lieu', lieu),
        field('Médiateur', mediateur),

        divider(),

        new Paragraph({
          children: [new TextRun({ text: 'Cet entretien est confidentiel et gratuit. Votre participation est libre et volontaire.', size: 22, italics: true, color: '666666' })],
          spacing: { after: 400 },
        }),

        field('Fait le', today()),
        new Paragraph({ children: [], spacing: { before: 600 } }),
        new Paragraph({ children: [new TextRun({ text: 'Signature du médiateur', size: 22, color: '888888' })] }),
        new Paragraph({ children: [new TextRun({ text: '___________________________', size: 22, color: 'BBBBBB' })] }),
      ],
    }],
  })
  await downloadDoc(doc, `convocation-${dossier.id}-${partie.split(' ')[0]}.docx`)
}

// ─── Template 2 : Notification tribunal ──────────────────────────────────────

export async function genNotificationTribunal({ dossier, jalon, dateNotification, mediateur, organisation, tribunal }) {
  const doc = new Document({
    sections: [{
      properties: { page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      children: [
        ...header(organisation),
        new Paragraph({
          children: [new TextRun({ text: 'NOTIFICATION AU TRIBUNAL', bold: true, size: 36 })],
          spacing: { after: 400 },
        }),

        sectionTitle('Destinataire'),
        field('Juridiction', tribunal || 'Tribunal judiciaire'),
        new Paragraph({ children: [], spacing: { after: 200 } }),

        sectionTitle('Dossier concerné'),
        field('Référence', dossier.id),
        field('Parties', dossier.parties),
        field('Type', dossier.type),
        field('Date d\'ouverture', dossier.ouverture ? new Date(dossier.ouverture).toLocaleDateString('fr-FR') : '—'),

        sectionTitle('Jalon notifié'),
        new Paragraph({
          children: [new TextRun({ text: jalon, bold: true, size: 24 })],
          spacing: { after: 200 },
        }),
        field('Date de notification', dateNotification || today()),
        field('Médiateur désigné', mediateur),

        divider(),

        new Paragraph({
          children: [new TextRun({ text: 'Document établi conformément aux dispositions de l\'article 131-1 et suivants du Code de procédure civile.', size: 20, italics: true, color: '666666' })],
          spacing: { after: 400 },
        }),

        new Paragraph({ children: [], spacing: { before: 600 } }),
        new Paragraph({ children: [new TextRun({ text: `${mediateur}, Médiateur judiciaire`, size: 22, color: '888888' })] }),
        new Paragraph({ children: [new TextRun({ text: '___________________________', size: 22, color: 'BBBBBB' })] }),
      ],
    }],
  })
  await downloadDoc(doc, `notification-tribunal-${dossier.id}.docx`)
}

// ─── Template 3 : Accord de médiation ────────────────────────────────────────

export async function genAccordMediation({ dossier, partieA, partieB, objet, termes, lieu, mediateur, organisation }) {
  const doc = new Document({
    sections: [{
      properties: { page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      children: [
        ...header(organisation),
        new Paragraph({
          children: [new TextRun({ text: 'ACCORD DE MÉDIATION', bold: true, size: 40 })],
          alignment: AlignmentType.CENTER,
          spacing: { after: 60 },
        }),
        new Paragraph({
          children: [new TextRun({ text: `Dossier ${dossier.id}`, size: 22, color: '888888' })],
          alignment: AlignmentType.CENTER,
          spacing: { after: 400 },
        }),

        sectionTitle('Entre les parties'),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({ children: [cell('Partie A', { bold: true }), cell(partieA)] }),
            new TableRow({ children: [cell('Partie B', { bold: true }), cell(partieB)] }),
          ],
        }),

        sectionTitle('Objet du litige'),
        new Paragraph({ children: [new TextRun({ text: objet || '—', size: 22 })], spacing: { after: 200 } }),

        sectionTitle('Termes de l\'accord'),
        new Paragraph({ children: [new TextRun({ text: termes || '—', size: 22 })], spacing: { after: 400 } }),

        divider(),

        new Paragraph({
          children: [new TextRun({ text: 'Les parties déclarent avoir trouvé un accord amiable dans le cadre de la présente médiation et s\'engagent à respecter les termes ci-dessus.', size: 22, italics: true })],
          spacing: { after: 400 },
        }),

        field('Fait à', lieu || ''),
        field('Le', today()),
        new Paragraph({ children: [], spacing: { before: 500 } }),

        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                cell('Signature Partie A', { bold: true }),
                cell('Signature Partie B', { bold: true }),
                cell('Signature Médiateur', { bold: true }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph({ children: [], spacing: { after: 600 } })], borders: { top: bdr(), bottom: bdr(), left: bdr(), right: bdr() } }),
                new TableCell({ children: [new Paragraph({ children: [], spacing: { after: 600 } })], borders: { top: bdr(), bottom: bdr(), left: bdr(), right: bdr() } }),
                new TableCell({ children: [new Paragraph({ children: [], spacing: { after: 600 } })], borders: { top: bdr(), bottom: bdr(), left: bdr(), right: bdr() } }),
              ],
            }),
          ],
        }),
      ],
    }],
  })
  await downloadDoc(doc, `accord-mediation-${dossier.id}.docx`)
}

// ─── Template 4 : Notification irrecevabilité ─────────────────────────────────

const MOTIFS = [
  'Le litige n\'oppose pas un consommateur à un professionnel',
  'Aucune tentative de résolution directe n\'a été effectuée préalablement',
  'Le délai de prescription légal (2 ans) est dépassé',
  'Le litige a déjà été examiné par un autre médiateur ou tribunal',
  'Le litige ne relève pas du champ de compétence du médiateur',
]

export { MOTIFS as MOTIFS_IRRECEVABILITE }

export async function genNotificationIrrecevabilite({ dossier, consommateur, motif, organisation, mediateur }) {
  const doc = new Document({
    sections: [{
      properties: { page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      children: [
        ...header(organisation),
        new Paragraph({
          children: [new TextRun({ text: 'NOTIFICATION D\'IRRECEVABILITÉ', bold: true, size: 36 })],
          spacing: { after: 400 },
        }),

        sectionTitle('Destinataire'),
        field('Consommateur', consommateur),
        new Paragraph({ children: [], spacing: { after: 200 } }),

        sectionTitle('Dossier concerné'),
        field('Référence', dossier.id),
        field('Parties', dossier.parties),

        sectionTitle('Décision'),
        new Paragraph({
          children: [new TextRun({ text: 'Après examen de votre demande de médiation, nous vous informons que celle-ci a été déclarée IRRECEVABLE pour le motif suivant :', size: 22 })],
          spacing: { after: 200 },
        }),
        new Paragraph({
          children: [new TextRun({ text: motif || '—', bold: true, size: 22, color: 'cc0000' })],
          spacing: { after: 200 },
        }),

        divider(),

        new Paragraph({
          children: [new TextRun({ text: 'Conformément à l\'article R.612-2 du Code de la consommation, cette notification est effectuée dans un délai de 3 semaines à compter de la réception de votre dossier.', size: 20, italics: true, color: '666666' })],
          spacing: { after: 400 },
        }),

        field('Fait le', today()),
        new Paragraph({ children: [], spacing: { before: 500 } }),
        new Paragraph({ children: [new TextRun({ text: `${mediateur}, Médiateur`, size: 22, color: '888888' })] }),
        new Paragraph({ children: [new TextRun({ text: '___________________________', size: 22, color: 'BBBBBB' })] }),
      ],
    }],
  })
  await downloadDoc(doc, `irrecevabilite-${dossier.id}.docx`)
}

// ─── Template 5 : Proposition de solution ────────────────────────────────────

export async function genPropositionSolution({ dossier, partieA, partieB, resumeLitige, proposition, delaiReponse, mediateur, organisation }) {
  const doc = new Document({
    sections: [{
      properties: { page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      children: [
        ...header(organisation),
        new Paragraph({
          children: [new TextRun({ text: 'PROPOSITION DE SOLUTION', bold: true, size: 36 })],
          spacing: { after: 400 },
        }),

        sectionTitle('Dossier'),
        field('Référence', dossier.id),
        field('Partie A', partieA),
        field('Partie B / Professionnel', partieB),

        sectionTitle('Résumé du litige'),
        new Paragraph({ children: [new TextRun({ text: resumeLitige || '—', size: 22 })], spacing: { after: 200 } }),

        sectionTitle('Proposition du médiateur'),
        new Paragraph({
          children: [new TextRun({ text: proposition || '—', size: 22 })],
          spacing: { after: 200 },
        }),

        sectionTitle('Délai de réponse'),
        new Paragraph({
          children: [new TextRun({
            text: `Les parties disposent d'un délai de ${delaiReponse || 15} jours à compter de la réception du présent document pour accepter ou refuser cette proposition. L'absence de réponse dans ce délai vaut refus.`,
            size: 22,
          })],
          spacing: { after: 200 },
        }),

        divider(),

        field('Proposition émise le', today()),
        field('Médiateur', mediateur),
        new Paragraph({ children: [], spacing: { before: 500 } }),
        new Paragraph({ children: [new TextRun({ text: '___________________________', size: 22, color: 'BBBBBB' })] }),
      ],
    }],
  })
  await downloadDoc(doc, `proposition-solution-${dossier.id}.docx`)
}
