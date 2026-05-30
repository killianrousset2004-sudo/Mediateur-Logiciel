let _counter = 0
function uid(prefix = 'task') { return `${prefix}-${Date.now()}-${++_counter}` }

export function addDaysToDate(isoDate, days) {
  const d = new Date(isoDate)
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export function generateTasksFromWorkflow(workflowSteps = [], ouverture = null) {
  return workflowSteps.map((step, i) => ({
    id: uid(),
    workflowStepId: step.id ?? null,
    titre: step.titre,
    description: step.description ?? '',
    type: step.type ?? 'tâche',
    obligatoire: step.obligatoire ?? false,
    facturable: step.facturable ?? false,
    statut: 'pending',
    visible: i === 0,
    echeance: step.echeanceLegale && ouverture
      ? addDaysToDate(ouverture, step.echeanceLegale)
      : (step.datePrevue ?? null),
    delaiAuto: step.delaiAuto ?? null,
    alertDays: step.alertJours?.[0] ?? null,
    alertJours: step.alertJours ?? [],
    isJalon: step.type === 'jalon',
    notes: '',
    heure: null,
    lieu: null,
    resultat: null,
    resultatOptions: step.resultatOptions ?? null,
    branches: step.branches ?? null,
    linkedEventId: null,
    documentTemplate: step.documentTemplate ?? null,
    documentGenere: false,
    customIcon: step.customIcon ?? null,
    customLabel: step.customLabel ?? null,
    sousEtapes: [],
    partiesLiees: [],
    linkedStepId: null,
    checklist: step.checklist
      ? step.checklist.map(item => ({ item, done: false }))
      : null,
  }))
}

export function generateTasks(type) {
  return []
}
