import { createContext, useContext, useReducer } from 'react'
import { generateTasksFromWorkflow } from '../utils/tasks'

// ─── Workflow step builder ─────────────────────────────────────────────────────

function step(id, titre, type, opts = {}) {
  return { id, titre, type, description: '', obligatoire: false, facturable: false, delaiAuto: null, alertJours: [], echeanceLegale: null, checklist: null, notes: '', resultatOptions: null, branches: null, ...opts }
}

// ─── Initial workflow templates ───────────────────────────────────────────────

export const INITIAL_WORKFLOWS = {
  'Familiale Conventionnelle': [
    step('fc-1', 'Entretien individuel Partie A', 'entretien', { obligatoire: true }),
    step('fc-2', 'Entretien individuel Partie B', 'entretien', { obligatoire: true }),
    step('fc-3', 'Accord des parties pour entrer en médiation', 'jalon', { obligatoire: true }),
    step('fc-4', 'Séance commune 1', 'séance', { obligatoire: true, facturable: true }),
    step('fc-5', 'Séance commune 2', 'séance', { obligatoire: true, facturable: true }),
    step('fc-6', 'Séance commune 3', 'séance', { obligatoire: true, facturable: true }),
    step('fc-7', 'Séance commune 4', 'séance', { obligatoire: false, facturable: true }),
    step('fc-8', 'Séance commune 5', 'séance', { obligatoire: false, facturable: true }),
    step('fc-9', 'Émission facture récapitulative', 'tâche', { obligatoire: true }),
  ],
  'Familiale Judiciaire': [
    step('fj-1', 'Réception dossier tribunal', 'jalon', { obligatoire: true }),
    step('fj-2', 'Contact des parties', 'tâche', { description: 'Délai à définir à l\'ouverture du dossier' }),
    step('fj-3', 'Jalon 1 — Notification tribunal : parties contactées', 'notification', { obligatoire: true }),
    step('fj-4', 'RDV d\'information avec les parties — GRATUIT', 'entretien', { obligatoire: true, facturable: false }),
    step('fj-5', 'Jalon 2 — Notification tribunal : RDV information effectué', 'notification', { obligatoire: true }),
    step('fj-6', 'Entretien individuel Partie A', 'entretien', { obligatoire: true }),
    step('fj-7', 'Entretien individuel Partie B', 'entretien', { obligatoire: true }),
    step('fj-8', 'Jalon 3 — Notification tribunal : entretiens individuels effectués', 'notification', { obligatoire: true }),
    step('fj-9', 'Séances communes', 'séance', { facturable: true }),
    step('fj-10', 'Jalon 4 — Notification tribunal : issue finale (accord ou non)', 'notification', { obligatoire: true }),
  ],
  'Consommation': [
    step('co-1', 'Réception de la saisine', 'jalon', { obligatoire: true, echeanceLegale: 21, alertJours: [14, 7, 1], description: 'Délai légal : 3 semaines pour statuer' }),
    step('co-2', 'Vérification des exclusions légales', 'tâche', { obligatoire: true }),
    step('co-3', 'Vérification recevabilité — 5 critères', 'tâche', { obligatoire: true, checklist: ['Le litige oppose un consommateur à un professionnel', 'Une tentative de résolution directe a été faite préalablement', 'La demande ne dépasse pas le délai de prescription légal (2 ans)', 'Le litige n\'a pas déjà été examiné par un autre médiateur ou tribunal', 'La demande entre dans le champ de compétence du médiateur'], resultatOptions: ['Recevable', 'Irrecevable'], branches: { 'Recevable': [4], 'Irrecevable': [3] } }),
    step('co-3b', 'Si IRRECEVABLE — Notification consommateur', 'notification', { obligatoire: false, description: 'Délai légal 3 semaines max depuis la saisine', branches: { '*': [10] } }),
    step('co-4', 'Notification recevabilité aux 2 parties', 'notification', { obligatoire: true, description: 'Démarre le compteur de 90 jours' }),
    step('co-5', 'Réponse du professionnel', 'jalon', { obligatoire: true, echeanceLegale: 8, delaiAuto: 8, alertJours: [1], description: 'Délai légal : 8 jours', resultatOptions: ['Acceptation', 'Refus'], branches: { 'Acceptation': [7], 'Refus': [6] } }),
    step('co-5b', 'Si REFUS professionnel — Clôture dossier', 'jalon', { obligatoire: false, branches: { '*': [10] } }),
    step('co-6', 'Instruction du dossier', 'tâche', {}),
    step('co-7', 'Proposition de solution rédigée et envoyée', 'tâche', { obligatoire: true, alertJours: [7, 2, 1] }),
    step('co-8', 'Réponse des parties à la proposition', 'jalon', { obligatoire: true, echeanceLegale: 15, delaiAuto: 15, description: 'Délai légal 15 jours — silence = refus', resultatOptions: ['Accord', 'Refus', 'Silence'], branches: { 'Accord': [10], 'Refus': [10], 'Silence': [10] } }),
    step('co-9', 'Clôture du dossier', 'jalon', { obligatoire: true, description: 'Motifs : accord / refus / retrait / tribunal / exécution volontaire' }),
  ],
}

// ─── Initial state ─────────────────────────────────────────────────────────────

function withProgress(tasks, numDone) {
  return tasks.map((t, i) => ({
    ...t,
    statut: i < numDone ? 'done' : 'pending',
    visible: i <= numDone,
  }))
}

const INITIAL_DOSSIERS = [
  {
    id: 'DOS-2024-041',
    parties: 'Dupont / Martin',
    type: 'Familiale Conventionnelle',
    mediateur: 'M. Rousset',
    statut: 'En cours',
    ouverture: '2024-04-15',
    seances: 3,
    notes: 'Divorce en cours. Deux enfants mineurs concernés.',
    notesList: [{ id: 'note-001', groupe: 'Observations', contenu: 'Divorce en cours. Deux enfants mineurs concernés.', date: '2024-04-15' }],
    partiesPrenantes: [
      { id: 'p-001', nom: 'Dupont', prenom: 'Jean', email: 'jean.dupont@email.fr', tel: '06 12 34 56 78', adresse: '10 rue de la Paix, 75001 Paris', role: 'Partie A' },
      { id: 'p-002', nom: 'Martin', prenom: 'Sophie', email: 'sophie.martin@email.fr', tel: '06 98 76 54 32', adresse: '5 avenue Victor Hugo, 69001 Lyon', role: 'Partie B' },
    ],
    taches: withProgress(generateTasksFromWorkflow(INITIAL_WORKFLOWS['Familiale Conventionnelle'], '2024-04-15'), 4),
    factureItems: [],
    factures: [],
  },
  {
    id: 'DOS-2024-040',
    parties: 'Leclerc / Orange SA',
    type: 'Consommation',
    mediateur: 'M. Rousset',
    statut: 'Accord',
    ouverture: '2024-04-10',
    seances: 2,
    notes: 'Litige facturation. Accord trouvé à la 2e séance.',
    notesList: [{ id: 'note-002', groupe: 'Points importants', contenu: 'Litige facturation. Accord trouvé à la 2e séance.', date: '2024-04-10' }],
    partiesPrenantes: [
      { id: 'p-003', nom: 'Leclerc', prenom: 'Jean', email: 'jean.leclerc@email.fr', tel: '06 22 33 44 55', adresse: '3 bd Haussmann, 75009 Paris', role: 'Consommateur' },
      { id: 'p-004', nom: 'Service Client', prenom: 'Orange SA', email: 'mediation@orange.fr', tel: '3900', adresse: '78 rue Olivier de Serres, 75015 Paris', role: 'Professionnel' },
    ],
    taches: withProgress(generateTasksFromWorkflow(INITIAL_WORKFLOWS['Consommation'], '2024-04-10'), 11),
    factureItems: [{ id: 'fi-001', description: 'Médiation consommation — 2 séances', montant: 450, date: '2024-04-27', billingType: 'forfait', statut: 'a_facturer' }],
    factures: [],
  },
  {
    id: 'DOS-2024-039',
    parties: 'Moreau / Moreau',
    type: 'Familiale Conventionnelle',
    mediateur: 'Mme Dupuis',
    statut: 'En attente',
    ouverture: '2024-04-08',
    seances: 1,
    notes: '',
    notesList: [],
    partiesPrenantes: [],
    taches: withProgress(generateTasksFromWorkflow(INITIAL_WORKFLOWS['Familiale Conventionnelle'], '2024-04-08'), 1),
    factureItems: [],
    factures: [],
  },
  {
    id: 'DOS-2024-038',
    parties: 'Nguyen / SFR',
    type: 'Consommation',
    mediateur: 'M. Rousset',
    statut: 'En cours',
    ouverture: '2024-04-05',
    seances: 4,
    notes: '',
    notesList: [],
    partiesPrenantes: [],
    taches: withProgress(generateTasksFromWorkflow(INITIAL_WORKFLOWS['Consommation'], '2024-04-05'), 5),
    factureItems: [],
    factures: [],
  },
  {
    id: 'DOS-2024-037',
    parties: 'Bernard / Bernard',
    type: 'Familiale Judiciaire',
    mediateur: 'Mme Dupuis',
    statut: 'Clôturé',
    ouverture: '2024-04-01',
    seances: 5,
    notes: '',
    notesList: [],
    partiesPrenantes: [],
    taches: withProgress(generateTasksFromWorkflow(INITIAL_WORKFLOWS['Familiale Judiciaire'], '2024-04-01'), 10),
    factureItems: [{ id: 'fi-002', description: 'Médiation familiale judiciaire — 5 séances', montant: 560, date: '2024-04-20', billingType: 'forfait', statut: 'a_facturer' }],
    factures: [],
  },
  {
    id: 'DOS-2024-036',
    parties: 'Robert / Fnac',
    type: 'Consommation',
    mediateur: 'M. Rousset',
    statut: 'Clôturé',
    ouverture: '2024-03-28',
    seances: 2,
    notes: '',
    notesList: [],
    partiesPrenantes: [],
    taches: withProgress(generateTasksFromWorkflow(INITIAL_WORKFLOWS['Consommation'], '2024-03-28'), 11),
    factureItems: [{ id: 'fi-003', description: 'Médiation consommation', montant: 250, date: '2024-04-18', billingType: 'forfait', statut: 'a_facturer' }],
    factures: [],
  },
  {
    id: 'DOS-2024-035',
    parties: 'Lambert / Lambert',
    type: 'Familiale Conventionnelle',
    mediateur: 'Mme Dupuis',
    statut: 'En attente',
    ouverture: '2024-03-20',
    seances: 2,
    notes: '',
    notesList: [],
    partiesPrenantes: [],
    taches: withProgress(generateTasksFromWorkflow(INITIAL_WORKFLOWS['Familiale Conventionnelle'], '2024-03-20'), 2),
    factureItems: [{ id: 'fi-004', description: 'Médiation familiale — 2 séances', montant: 420, date: '2024-04-15', billingType: 'forfait', statut: 'a_facturer' }],
    factures: [],
  },
  {
    id: 'DOS-2024-034',
    parties: 'Petit / Bouygues',
    type: 'Consommation',
    mediateur: 'M. Rousset',
    statut: 'En cours',
    ouverture: '2024-03-15',
    seances: 6,
    notes: '',
    notesList: [],
    partiesPrenantes: [],
    taches: withProgress(generateTasksFromWorkflow(INITIAL_WORKFLOWS['Consommation'], '2024-03-15'), 6),
    factureItems: [],
    factures: [],
  },
]

const INITIAL_MEDIATION_TYPES = [
  { id: 'familiale-conv', name: 'Familiale Conventionnelle', color: '#3309ff', badge: 'badge-blue', description: 'Médiation familiale à l\'initiative des parties, sans intervention judiciaire.' },
  { id: 'familiale-jud', name: 'Familiale Judiciaire', color: '#a855f7', badge: 'badge-purple', description: 'Médiation ordonnée ou recommandée par un juge dans le cadre d\'une procédure judiciaire.' },
  { id: 'consommation', name: 'Consommation', color: '#f59e0b', badge: 'badge-orange', description: 'Médiation entre un consommateur et un professionnel, encadrée par le Code de la consommation.' },
]

const INITIAL_CONTACTS = [
  { id: 'c-001', nom: 'Dupont', prenom: 'Jean', email: 'jean.dupont@email.fr', tel: '06 12 34 56 78', adresse: '10 rue de la Paix, 75001 Paris', role: 'Partie A', dossierIds: ['DOS-2024-041'] },
  { id: 'c-002', nom: 'Martin', prenom: 'Sophie', email: 'sophie.martin@email.fr', tel: '06 98 76 54 32', adresse: '5 avenue Victor Hugo, 69001 Lyon', role: 'Partie B', dossierIds: ['DOS-2024-041'] },
  { id: 'c-003', nom: 'Leclerc', prenom: 'Jean', email: 'jean.leclerc@email.fr', tel: '06 22 33 44 55', adresse: '3 bd Haussmann, 75009 Paris', role: 'Consommateur', dossierIds: ['DOS-2024-040'] },
  { id: 'c-004', nom: 'Service Client', prenom: 'Orange SA', email: 'mediation@orange.fr', tel: '3900', adresse: '78 rue Olivier de Serres, 75015 Paris', role: 'Professionnel', dossierIds: ['DOS-2024-040'] },
]

const INITIAL_EMAILS = [
  { id: 'email-001', dossierId: 'DOS-2024-041', dossierParties: 'Dupont / Martin', destinataire: 'jean.dupont@email.fr', destinataireNom: 'Jean Dupont', objet: 'Convocation à entretien de médiation — DOS-2024-041', corps: 'Madame, Monsieur,\n\nNous vous convoquons à un entretien individuel de médiation dans le cadre du dossier DOS-2024-041 (Dupont / Martin).\n\nMerci de nous contacter pour confirmer votre disponibilité.\n\nCordialement,\nM. Rousset', templateId: 'convocation', date: '2024-04-15', statut: 'envoyé' },
  { id: 'email-002', dossierId: 'DOS-2024-040', dossierParties: 'Leclerc / Orange SA', destinataire: 'jean.leclerc@email.fr', destinataireNom: 'Jean Leclerc', objet: 'Notification de recevabilité — DOS-2024-040', corps: 'Madame, Monsieur,\n\nNous avons bien reçu votre saisine relative au dossier DOS-2024-040.\n\nAprès examen, nous vous informons que votre demande est recevable.\n\nCordialement,\nM. Rousset', templateId: 'recevabilite', date: '2024-04-11', statut: 'envoyé' },
]

const INITIAL_DOCUMENTS = [
  { id: 'doc-001', dossierId: 'DOS-2024-041', dossierParties: 'Dupont / Martin', templateId: 'convocation', templateLabel: 'Convocation à entretien', date: '2024-04-16' },
  { id: 'doc-002', dossierId: 'DOS-2024-040', dossierParties: 'Leclerc / Orange SA', templateId: 'accord', templateLabel: 'Accord de médiation', date: '2024-04-27' },
  { id: 'doc-003', dossierId: 'DOS-2024-037', dossierParties: 'Bernard / Bernard', templateId: 'tribunal', templateLabel: 'Notification tribunal', date: '2024-04-10' },
  { id: 'doc-004', dossierId: 'DOS-2024-038', dossierParties: 'Nguyen / SFR', templateId: 'proposition', templateLabel: 'Proposition de solution', date: '2024-04-25' },
]

const INITIAL_EVENTS = [
  { id: 'evt-001', titre: 'Séance Dupont / Martin', date: '2024-05-01', heure: '09:00', heureEnd: '10:30', lieu: 'Salle A', dossierId: 'DOS-2024-041', colorId: 1 },
  { id: 'evt-002', titre: 'Appel Leclerc — suivi accord', date: '2024-05-01', heure: '11:30', heureEnd: '12:00', lieu: 'Téléphone', dossierId: 'DOS-2024-040', colorId: 3 },
  { id: 'evt-003', titre: 'Séance Moreau / Moreau', date: '2024-05-01', heure: '14:00', heureEnd: '15:30', lieu: 'Salle B', dossierId: 'DOS-2024-039', colorId: 1 },
  { id: 'evt-004', titre: 'Entretien pré-médiation', date: '2024-05-01', heure: '16:30', heureEnd: '17:30', lieu: 'Salle A', dossierId: 'DOS-2024-034', colorId: 3 },
  { id: 'evt-005', titre: 'Séance Nguyen / SFR', date: '2024-05-03', heure: '09:30', heureEnd: '11:00', lieu: 'Salle A', dossierId: 'DOS-2024-038', colorId: 1 },
]

const INITIAL_EVENT_COLORS = [
  { id: 1, hex: '#3309ff', name: 'Séance' },
  { id: 2, hex: '#10b981', name: 'Accord' },
  { id: 3, hex: '#f59e0b', name: 'Entretien' },
  { id: 4, hex: '#a855f7', name: 'Jalon' },
  { id: 5, hex: '#ef4444', name: 'Urgence' },
]

const INITIAL_TARIFS = {
  familialeNiveau1: 80,
  familialeNiveau2: 120,
  nbPersonnesDefaut: 2,
  consommationHonoraires: 300,
  tauxHoraire: 120,
}

const INITIAL_PARAMETRES = {
  nomOrganisation: 'Centre de Médiation',
  adresse: '',
  telephone: '',
  email: '',
  numeroAgrement: '',
  mediateur: 'K. Rousset',
}

const INITIAL_SOUS_TYPES = {
  'Familiale Conventionnelle': ['Divorce', "Garde d'enfants", 'Pension alimentaire', 'Succession/Héritage', 'Conflit parental', 'Autre'],
  'Familiale Judiciaire': ['Divorce', "Garde d'enfants", 'Pension alimentaire', 'Succession/Héritage', 'Conflit parental', 'Autre'],
  'Consommation': ['Facturation litigieuse', 'Résiliation abusive', 'Produit non conforme', 'Remboursement', 'Livraison', 'Autre'],
}

const INITIAL_USERS = [
  { id: 'u-1', prenom: 'K.', nom: 'Rousset', email: 'killianrousset2004@gmail.com', role: 'admin', statut: 'actif', initiales: 'KR', color: '#3309ff' },
  { id: 'u-2', prenom: 'Mme', nom: 'Dupuis', email: 'dupuis@mediation.fr', role: 'mediateur', statut: 'actif', initiales: 'MD', color: '#10b981' },
]

const initialState = {
  dossiers: INITIAL_DOSSIERS,
  events: INITIAL_EVENTS,
  eventColors: INITIAL_EVENT_COLORS,
  mediationTypes: INITIAL_MEDIATION_TYPES,
  workflows: INITIAL_WORKFLOWS,
  tarifs: INITIAL_TARIFS,
  parametres: INITIAL_PARAMETRES,
  documents: INITIAL_DOCUMENTS,
  contacts: INITIAL_CONTACTS,
  emails: INITIAL_EMAILS,
  sousTypes: INITIAL_SOUS_TYPES,
  users: INITIAL_USERS,
  readNotifs: [],
  activityLog: [],
  contactRoles: ['Partie A', 'Partie B', 'Avocat', 'Tribunal', 'Généalogiste', 'Consommateur', 'Professionnel', 'Autre'],
}

// ─── Reducer ──────────────────────────────────────────────────────────────────

function reducer(state, action) {
  switch (action.type) {

    // ── Dossiers ──
    case 'ADD_DOSSIER': {
      const workflow = state.workflows[action.dossier.type] ?? []
      const taches = generateTasksFromWorkflow(workflow, action.dossier.ouverture)
      const newParties = action.dossier.partiesPrenantes ?? []
      const newContacts = newParties.filter(p => p.nom || p.prenom).map(p => ({
        id: `c-${Date.now()}-${p.id}`,
        nom: p.nom, prenom: p.prenom, email: p.email, tel: p.tel,
        adresse: p.adresse || '', role: p.role,
        dossierIds: [action.dossier.id],
      }))
      return {
        ...state,
        dossiers: [{
          ...action.dossier,
          taches,
          partiesPrenantes: newParties,
          factureItems: [],
          factures: [],
          notesList: [],
          historique: [{ id: `hist-${Date.now()}`, type: 'dossier_ouvert', date: new Date().toISOString(), texte: 'Dossier ouvert' }],
        }, ...state.dossiers],
        contacts: [...newContacts, ...state.contacts],
      }
    }

    case 'REMOVE_DOSSIER':
      return { ...state, dossiers: state.dossiers.filter(d => d.id !== action.id) }

    case 'TRASH_DOSSIER':
      return {
        ...state,
        dossiers: state.dossiers.map(d => d.id === action.id
          ? { ...d, inTrash: true, deletedAt: new Date().toISOString() }
          : d
        ),
      }

    case 'RESTORE_DOSSIER':
      return {
        ...state,
        dossiers: state.dossiers.map(d => d.id === action.id
          ? { ...d, inTrash: false, deletedAt: null }
          : d
        ),
      }

    case 'UPDATE_DOSSIER':
      return {
        ...state,
        dossiers: state.dossiers.map(d => d.id === action.id ? { ...d, ...action.changes } : d),
      }

    case 'ADD_PARTIE': {
      const nc = {
        id: `c-${Date.now()}`,
        nom: action.partie.nom, prenom: action.partie.prenom,
        email: action.partie.email, tel: action.partie.tel,
        adresse: action.partie.adresse || '', role: action.partie.role,
        dossierIds: [action.dossierId],
      }
      const histEntry = { id: `hist-${Date.now()}`, type: 'partie_ajoutee', date: new Date().toISOString(), texte: `Partie ajoutée : ${action.partie.prenom} ${action.partie.nom}`.trim() }
      return {
        ...state,
        dossiers: state.dossiers.map(d =>
          d.id === action.dossierId ? {
            ...d,
            partiesPrenantes: [...d.partiesPrenantes, action.partie],
            historique: [histEntry, ...(d.historique ?? [])],
          } : d
        ),
        contacts: [nc, ...state.contacts],
      }
    }

    case 'UPDATE_PARTIE':
      return {
        ...state,
        dossiers: state.dossiers.map(d =>
          d.id === action.dossierId
            ? { ...d, partiesPrenantes: d.partiesPrenantes.map(p => p.id === action.partieId ? { ...p, ...action.changes } : p) }
            : d
        ),
      }

    case 'REMOVE_PARTIE':
      return {
        ...state,
        dossiers: state.dossiers.map(d =>
          d.id === action.dossierId ? { ...d, partiesPrenantes: d.partiesPrenantes.filter(p => p.id !== action.partieId) } : d
        ),
      }

    case 'UPDATE_TACHE':
      return {
        ...state,
        dossiers: state.dossiers.map(d =>
          d.id === action.dossierId
            ? { ...d, taches: d.taches.map(t => t.id === action.tacheId ? { ...t, ...action.changes } : t) }
            : d
        ),
      }

    case 'UPDATE_TACHE_CHECKLIST':
      return {
        ...state,
        dossiers: state.dossiers.map(d =>
          d.id === action.dossierId
            ? {
                ...d,
                taches: d.taches.map(t =>
                  t.id === action.tacheId
                    ? { ...t, checklist: t.checklist.map((c, i) => i === action.checkIndex ? { ...c, done: action.done } : c) }
                    : t
                ),
              }
            : d
        ),
      }

    case 'ADD_DOSSIER_TACHE':
      return {
        ...state,
        dossiers: state.dossiers.map(d =>
          d.id === action.dossierId ? { ...d, taches: [...d.taches, action.tache] } : d
        ),
      }

    case 'REMOVE_DOSSIER_TACHE':
      return {
        ...state,
        dossiers: state.dossiers.map(d =>
          d.id === action.dossierId ? { ...d, taches: d.taches.filter(t => t.id !== action.tacheId) } : d
        ),
      }

    case 'REORDER_TACHES': {
      const targetDossier = state.dossiers.find(d => d.id === action.dossierId)
      if (!targetDossier) return state
      const taches = [...targetDossier.taches]
      const [moved] = taches.splice(action.from, 1)
      taches.splice(action.to, 0, moved)
      return {
        ...state,
        dossiers: state.dossiers.map(d => d.id === action.dossierId ? { ...d, taches } : d),
      }
    }

    case 'ADD_FACTURE_ITEM':
      return {
        ...state,
        dossiers: state.dossiers.map(d =>
          d.id === action.dossierId ? { ...d, factureItems: [...d.factureItems, action.item] } : d
        ),
      }

    case 'REMOVE_FACTURE_ITEM':
      return {
        ...state,
        dossiers: state.dossiers.map(d =>
          d.id === action.dossierId ? { ...d, factureItems: d.factureItems.filter(i => i.id !== action.itemId) } : d
        ),
      }

    // ── Events ──
    case 'ADD_EVENT':
      return { ...state, events: [...state.events, action.event] }

    case 'UPDATE_EVENT':
      return {
        ...state,
        events: state.events.map(e => e.id === action.id ? { ...e, ...action.changes } : e),
      }

    case 'DELETE_EVENT':
      return { ...state, events: state.events.filter(e => e.id !== action.id) }

    case 'RENAME_EVENT_COLOR':
      return {
        ...state,
        eventColors: state.eventColors.map(c => c.id === action.id ? { ...c, name: action.name } : c),
      }

    // ── Mediation types ──
    case 'ADD_MEDIATION_TYPE':
      return { ...state, mediationTypes: [...state.mediationTypes, action.mediationType] }

    case 'UPDATE_MEDIATION_TYPE':
      return {
        ...state,
        mediationTypes: state.mediationTypes.map(t => t.id === action.id ? { ...t, ...action.changes } : t),
      }

    case 'DELETE_MEDIATION_TYPE':
      return {
        ...state,
        mediationTypes: state.mediationTypes.filter(t => t.id !== action.id),
      }

    // ── Workflows ──
    case 'UPDATE_WORKFLOW':
      return {
        ...state,
        workflows: { ...state.workflows, [action.typeName]: action.steps },
      }

    case 'ADD_WORKFLOW_STEP': {
      const current = state.workflows[action.typeName] ?? []
      return {
        ...state,
        workflows: { ...state.workflows, [action.typeName]: [...current, action.step] },
      }
    }

    case 'UPDATE_WORKFLOW_STEP':
      return {
        ...state,
        workflows: {
          ...state.workflows,
          [action.typeName]: state.workflows[action.typeName].map(s =>
            s.id === action.stepId ? { ...s, ...action.changes } : s
          ),
        },
      }

    case 'REMOVE_WORKFLOW_STEP':
      return {
        ...state,
        workflows: {
          ...state.workflows,
          [action.typeName]: state.workflows[action.typeName].filter(s => s.id !== action.stepId),
        },
      }

    // ── Tarifs ──
    case 'UPDATE_TARIFS':
      return { ...state, tarifs: { ...state.tarifs, ...action.changes } }

    // ── Paramètres ──
    case 'UPDATE_PARAMETRES':
      return { ...state, parametres: { ...state.parametres, ...action.changes } }

    // ── Documents ──
    case 'ADD_DOCUMENT':
      return { ...state, documents: [action.doc, ...state.documents] }

    case 'DELETE_DOCUMENT':
      return { ...state, documents: state.documents.filter(d => d.id !== action.id) }

    // ── Contacts ──
    case 'ADD_CONTACT':
      return { ...state, contacts: [action.contact, ...state.contacts] }

    case 'UPDATE_CONTACT':
      return { ...state, contacts: state.contacts.map(c => c.id === action.id ? { ...c, ...action.changes } : c) }

    case 'REMOVE_CONTACT':
      return { ...state, contacts: state.contacts.filter(c => c.id !== action.id) }

    // ── Emails ──
    case 'ADD_EMAIL':
      return { ...state, emails: [action.email, ...state.emails] }

    case 'DELETE_EMAIL':
      return { ...state, emails: state.emails.filter(e => e.id !== action.id) }

    // ── Factures ──
    case 'ADD_FACTURE': {
      const { dossierId, facture } = action
      return {
        ...state,
        dossiers: state.dossiers.map(d => {
          if (d.id !== dossierId) return d
          return {
            ...d,
            factures: [...(d.factures ?? []), facture],
            factureItems: d.factureItems.map(item =>
              facture.itemIds.includes(item.id)
                ? { ...item, statut: 'facturee', factureId: facture.id }
                : item
            ),
          }
        }),
      }
    }

    case 'UPDATE_FACTURE':
      return {
        ...state,
        dossiers: state.dossiers.map(d =>
          d.id === action.dossierId
            ? { ...d, factures: (d.factures ?? []).map(f => f.id === action.factureId ? { ...f, ...action.changes } : f) }
            : d
        ),
      }

    case 'REMOVE_FACTURE': {
      return {
        ...state,
        dossiers: state.dossiers.map(d => {
          if (d.id !== action.dossierId) return d
          const facture = (d.factures ?? []).find(f => f.id === action.factureId)
          return {
            ...d,
            factures: (d.factures ?? []).filter(f => f.id !== action.factureId),
            factureItems: d.factureItems.map(item =>
              facture?.itemIds.includes(item.id)
                ? { ...item, statut: 'a_facturer', factureId: null }
                : item
            ),
          }
        }),
      }
    }

    case 'UPDATE_SOUS_TYPES':
      return { ...state, sousTypes: { ...state.sousTypes, ...action.changes } }

    // ── Users ──
    case 'ADD_USER':
      return { ...state, users: [...state.users, action.user] }
    case 'UPDATE_USER':
      return { ...state, users: state.users.map(u => u.id === action.id ? { ...u, ...action.changes } : u) }
    case 'REMOVE_USER':
      return { ...state, users: state.users.filter(u => u.id !== action.id) }

    // ── Contact roles ──
    case 'ADD_CONTACT_ROLE':
      if (state.contactRoles.includes(action.role)) return state
      return { ...state, contactRoles: [...state.contactRoles, action.role] }
    case 'REMOVE_CONTACT_ROLE':
      return { ...state, contactRoles: state.contactRoles.filter(r => r !== action.role) }
    case 'UPDATE_CONTACT_ROLE':
      return { ...state, contactRoles: state.contactRoles.map(r => r === action.old ? action.new : r) }

    // ── Event colors ──
    case 'UPDATE_EVENT_COLOR':
      return { ...state, eventColors: state.eventColors.map(c => c.id === action.id ? { ...c, ...action.changes } : c) }
    case 'ADD_EVENT_COLOR':
      return { ...state, eventColors: [...state.eventColors, action.color] }
    case 'REMOVE_EVENT_COLOR':
      return { ...state, eventColors: state.eventColors.filter(c => c.id !== action.id) }

    // ── Notifications ──
    case 'MARK_NOTIF_READ':
      if (state.readNotifs.includes(action.key)) return state
      return { ...state, readNotifs: [...state.readNotifs, action.key] }
    case 'MARK_ALL_NOTIFS_READ':
      return { ...state, readNotifs: action.keys }

    // ── Activity log ──
    case 'ADD_ACTIVITY':
      return { ...state, activityLog: [action.entry, ...state.activityLog].slice(0, 1000) }

    case 'UPDATE_FACTURE_ITEM':
      return {
        ...state,
        dossiers: state.dossiers.map(d =>
          d.id === action.dossierId
            ? { ...d, factureItems: d.factureItems.map(i => i.id === action.itemId ? { ...i, ...action.changes } : i) }
            : d
        ),
      }

    case 'REVEAL_TACHES':
      return {
        ...state,
        dossiers: state.dossiers.map(d =>
          d.id === action.dossierId ? {
            ...d,
            taches: d.taches.map((t, i) => action.indices.includes(i) ? { ...t, visible: true } : t),
          } : d
        ),
      }

    case 'ADD_HISTORIQUE':
      return {
        ...state,
        dossiers: state.dossiers.map(d =>
          d.id === action.dossierId ? {
            ...d,
            historique: [action.entry, ...(d.historique ?? [])],
          } : d
        ),
      }

    case 'CASCADE_TACHE_DATES': {
      const dossier = state.dossiers.find(d => d.id === action.dossierId)
      if (!dossier) return state
      const startIdx = dossier.taches.findIndex(t => t.id === action.tacheId)
      if (startIdx < 0) return state
      let lastDate = action.newDate
      const newTaches = dossier.taches.map((t, i) => {
        if (i <= startIdx) return t
        if (!t.delaiAuto) { lastDate = t.echeance || lastDate; return t }
        if (!lastDate) return t
        const d = new Date(lastDate + 'T00:00:00')
        d.setDate(d.getDate() + t.delaiAuto)
        const autoDate = d.toISOString().slice(0, 10)
        lastDate = autoDate
        return { ...t, echeance: autoDate }
      })
      return {
        ...state,
        dossiers: state.dossiers.map(d =>
          d.id === action.dossierId ? { ...d, taches: newTaches } : d
        ),
      }
    }

    case 'ADD_ENCAISSEMENT': {
      return {
        ...state,
        dossiers: state.dossiers.map(d => {
          if (d.id !== action.dossierId) return d
          return {
            ...d,
            factures: (d.factures ?? []).map(f => {
              if (f.id !== action.factureId) return f
              const newEnc = [...(f.encaissements ?? []), action.encaissement]
              const total = Number(f.montant)
              const encaisse = newEnc.reduce((s, e) => s + Number(e.montant), 0)
              const statut = encaisse <= 0 ? 'en_attente' : encaisse >= total ? 'payee' : 'partielle'
              return { ...f, encaissements: newEnc, statut }
            }),
          }
        }),
      }
    }
    case 'REMOVE_ENCAISSEMENT': {
      return {
        ...state,
        dossiers: state.dossiers.map(d => {
          if (d.id !== action.dossierId) return d
          return {
            ...d,
            factures: (d.factures ?? []).map(f => {
              if (f.id !== action.factureId) return f
              const newEnc = (f.encaissements ?? []).filter(e => e.id !== action.encaissementId)
              const total = Number(f.montant)
              const encaisse = newEnc.reduce((s, e) => s + Number(e.montant), 0)
              const statut = encaisse <= 0 ? 'en_attente' : encaisse >= total ? 'payee' : 'partielle'
              return { ...f, encaissements: newEnc, statut }
            }),
          }
        }),
      }
    }
    default:
      return state
  }
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}

export function useTypeConfig() {
  const { state } = useApp()
  return {
    typeOptions: state.mediationTypes.map(t => t.name),
    typeBadge: Object.fromEntries(state.mediationTypes.map(t => [t.name, t.badge ?? 'badge-gray'])),
  }
}
