export const CONTEXTS = [
  { id: 'camping', label: 'Camping' },
  { id: 'hotel', label: 'Hôtel' },
  { id: 'residence', label: 'Résidence de tourisme' },
];

export const CLIENTS = [
  { id: 'famille', label: 'Famille', short: 'Famille', role: 'client' },
  { id: 'couple', label: 'Couple', short: 'Couple', role: 'client' },
  { id: 'retraites', label: 'Retraités', short: 'Retraités', role: 'client' },
  { id: 'amis', label: 'Groupe d’amis', short: 'Amis', role: 'client' },
  { id: 'pmr', label: 'Client PMR', short: 'PMR', role: 'client' },
];

export const STAFF = [
  { id: 'tech', label: 'Technicien', short: 'Tech.' },
  { id: 'resp', label: 'Responsable technique', short: 'Resp. tech.' },
  { id: 'menage', label: 'Employé ménage', short: 'Ménage' },
  { id: 'gouvernante', label: 'Gouvernante', short: 'Gouv.' },
  { id: 'extra', label: 'Extra ménage', short: 'Extra' },
];

export const PROFILES = [...CLIENTS, ...STAFF];

export function isClient(id) {
  return CLIENTS.some(c => c.id === id);
}

export function profileKind(id) {
  return isClient(id) ? 'client' : id;
}

export const UNIT_COUNT = 10;
export const UNIT_WORD = { hotel: 'Chambre', camping: 'Mobil-home', residence: 'Logement' };

export function unitNo(id) {
  const m = /^u(\d+)$/.exec(id || '');
  return m ? Number(m[1]) : null;
}

export function placeKind(id) {
  return unitNo(id) ? 'lodging' : id;
}

export function unitName(context, n) {
  return `${UNIT_WORD[context] || 'Logement'} ${n}`;
}

export function emptyUnit() {
  return {
    status: 'libre',
    prev: null,
    recouche: false,
    blanc: false,
    linen: 'ok',
    needsControl: false,
    inspected: false,
    guest: null,
  };
}

export function emptyGuest() {
  return {
    unit: null,
    flags: {
      arrived: false,
      checkedIn: false,
      keys: false,
      paid: false,
      present: false,
      parked: false,
      atRestaurant: false,
      atPool: false,
      atSanitaires: false,
      atJeux: false,
      request: false,
      claim: false,
      breakdown: false,
      checkedOut: false,
      keysReturned: false,
    },
  };
}

const SERVICES = [
  {
    id: 'entree',
    kind: 'gate',
    labels: { hotel: 'Entrée', camping: 'Entrée / barrière', residence: 'Entrée' },
    short: { hotel: 'Entrée', camping: 'Barrière', residence: 'Entrée' },
  },
  {
    id: 'parking',
    kind: 'parking',
    labels: { hotel: 'Parking visiteurs', camping: 'Parking visiteurs', residence: 'Parking visiteurs' },
    short: { hotel: 'Parking', camping: 'Parking', residence: 'Parking' },
  },
  {
    id: 'reception',
    kind: 'reception',
    labels: { hotel: 'Réception', camping: 'Réception', residence: 'Accueil' },
    short: { hotel: 'Réc.', camping: 'Réception', residence: 'Accueil' },
  },
  {
    id: 'restaurant',
    kind: 'bar',
    labels: { hotel: 'Restaurant', camping: 'Bar / snack', residence: 'Restaurant' },
    short: { hotel: 'Restau.', camping: 'Bar', residence: 'Restau.' },
  },
  {
    id: 'sanitaires',
    kind: 'sanitaires',
    labels: { hotel: 'Sanitaires', camping: 'Sanitaires', residence: 'Sanitaires' },
    short: { hotel: 'Sanit.', camping: 'Sanit.', residence: 'Sanit.' },
  },
  {
    id: 'piscine',
    kind: 'pool',
    labels: { hotel: 'Piscine', camping: 'Piscine / espace aquatique', residence: 'Piscine' },
    short: { hotel: 'Piscine', camping: 'Piscine', residence: 'Piscine' },
  },
  {
    id: 'jeux',
    kind: 'jeux',
    labels: { hotel: 'Aire de jeux', camping: 'Aire de jeux', residence: 'Aire de jeux' },
    short: { hotel: 'Jeux', camping: 'Jeux', residence: 'Jeux' },
  },
  {
    id: 'technique',
    kind: 'shed',
    labels: { hotel: 'Local technique', camping: 'Local technique', residence: 'Local technique' },
    short: { hotel: 'Technique', camping: 'Technique', residence: 'Technique' },
  },
  {
    id: 'lingerie',
    kind: 'shed',
    labels: { hotel: 'Lingerie', camping: 'Lingerie', residence: 'Lingerie' },
    short: { hotel: 'Lingerie', camping: 'Lingerie', residence: 'Lingerie' },
  },
  {
    id: 'poubelles',
    kind: 'bins',
    labels: { hotel: 'Poubelles', camping: 'Poubelles', residence: 'Poubelles' },
    short: { hotel: 'Poubelles', camping: 'Poubelles', residence: 'Poubelles' },
  },
];

export const PLACES = [
  ...SERVICES,
  ...Array.from({ length: UNIT_COUNT }, (_, i) => {
    const n = i + 1;
    return {
      id: `u${n}`,
      n,
      kind: 'mh',
      labels: {
        hotel: `Chambre ${n}`,
        camping: `Mobil-home ${n}`,
        residence: `Logement ${n}`,
      },
      short: { hotel: String(n), camping: String(n), residence: String(n) },
    };
  }),
];

export const PLAN = {
  arrivee: ['entree', 'parking', 'reception'],
  rowA: ['u1', 'u2', 'u3', 'u4', 'u5'],
  rowB: ['u6', 'u7', 'u8', 'u9', 'u10'],
  vie: ['piscine', 'restaurant', 'sanitaires', 'jeux'],
  service: ['lingerie', 'technique', 'poubelles'],
};

export const STATUS = {
  libre: 'Libre',
  occupe: 'Occupé',
  a_nettoyer: 'À nettoyer',
  a_controler: 'À contrôler',
  bloque: 'Bloqué',
};

export const STATUS_SHORT = {
  libre: 'Libre',
  occupe: 'Occ.',
  a_nettoyer: 'Nett.',
  a_controler: 'Contr.',
  bloque: 'Bloc.',
};

export const LINEN = {
  ok: 'Linge en place',
  a_changer: 'Linge à changer',
  sorti: 'Linge déposé',
  pret: 'Linge prêt',
};

export const WORK_KIND = {
  demande: 'Demande',
  reclamation: 'Réclamation',
  panne: 'Panne',
  intervention: 'Intervention',
};

export const WORK_STATUS = {
  ouverte: 'ouverte',
  attribuee: 'attribuée',
  prise: 'prise en charge',
  closee: 'clôturée',
};

export const INITIAL = {
  context: 'camping',
  guests: {},
  units: {},
  tickets: [],
  answers: {},
  bubbles: {},
  log: [],
};

const report = (flag, kind, yes, no) => ({
  true: [
    { set: flag, value: true },
    { ticket: 'open', kind },
    { log: yes },
  ],
  false: [
    { set: flag, value: false },
    { ticket: 'cancel', kind },
    { log: no },
  ],
});

const clean = [
  {
    id: 'recouche',
    label: 'Recouche faite ?',
    effects: {
      true: [
        { set: 'lodging.recouche', value: true },
        { set: 'lodging.needsControl', value: true },
        { set: 'lodging.inspected', value: false },
        { set: 'lodging.linen', value: 'a_changer', if: { 'lodging.linen': 'ok' } },
        { log: 'Recouche effectuée au {logement}. Contrôle de la gouvernante en attente.' },
      ],
      false: [
        { set: 'lodging.recouche', value: false },
        { log: 'Recouche annulée au {logement}.' },
      ],
    },
  },
  {
    id: 'blanc',
    label: 'Ménage à blanc fait ?',
    effects: {
      true: [
        { set: 'lodging.blanc', value: true },
        { set: 'lodging.status', value: 'a_controler', if: { 'lodging.status': ['a_nettoyer', 'occupe'] } },
        { set: 'lodging.needsControl', value: true },
        { set: 'lodging.inspected', value: false },
        { set: 'lodging.linen', value: 'a_changer', if: { 'lodging.linen': 'ok' } },
        { log: 'Ménage à blanc terminé. Le {logement} est à contrôler.' },
      ],
      false: [
        { set: 'lodging.blanc', value: false },
        { log: 'Ménage à blanc annulé au {logement}.' },
      ],
    },
  },
  {
    id: 'linge',
    label: 'Linge changé ?',
    effects: {
      true: [
        { set: 'lodging.linen', value: 'ok' },
        { log: 'Le linge du {logement} a été changé.' },
      ],
      false: [
        { set: 'lodging.linen', value: 'a_changer' },
        { log: 'Le linge du {logement} est à changer.' },
      ],
    },
  },
];

const linenShop = [
  {
    id: 'depose',
    label: 'Linge déposé ?',
    effects: {
      true: [
        { set: 'lodging.linen', value: 'sorti' },
        { log: 'Le linge usagé du {logement} a été déposé à la lingerie.' },
      ],
      false: [
        { set: 'lodging.linen', value: 'a_changer' },
        { log: 'Le linge du {logement} n’a pas été déposé.' },
      ],
    },
  },
  {
    id: 'pret',
    label: 'Linge prêt ?',
    effects: {
      true: [
        { set: 'lodging.linen', value: 'pret' },
        { log: 'Le linge propre du {logement} est prêt en lingerie.' },
      ],
      false: [
        { set: 'lodging.linen', value: 'sorti' },
        { log: 'Le linge du {logement} n’est plus indiqué comme prêt.' },
      ],
    },
  },
];

const takeClose = (who) => [
  {
    id: 'prise',
    label: 'Intervention prise en charge ?',
    effects: {
      true: [
        { ticket: 'take', assignee: who, kind: 'intervention' },
        { log: 'L’intervention est prise en charge.' },
      ],
      false: [
        { ticket: 'reopen' },
        { log: 'La prise en charge est annulée.' },
      ],
    },
  },
  {
    id: 'cloture',
    label: 'Intervention clôturée ?',
    effects: {
      true: [
        { ticket: 'close' },
        { log: 'L’intervention est clôturée.' },
      ],
      false: [
        { ticket: 'reopen' },
        { log: 'L’intervention est rouverte.' },
      ],
    },
  },
];

const presence = (flag, yes, no) => ({
  true: [
    { set: flag, value: true },
    { set: 'flags.arrived', value: true },
    { log: yes },
  ],
  false: [
    { set: flag, value: false },
    { log: no },
  ],
});

export const RULES = [
  {
    profile: 'client',
    place: 'entree',
    actions: [
      {
        id: 'barriere',
        label: 'Passage de la barrière ?',
        effects: presence('flags.arrived', '{client} passe la barrière d’entrée.', '{client} n’est pas encore passé à la barrière.'),
      },
    ],
  },
  {
    profile: 'client',
    place: 'reception',
    actions: [
      {
        id: 'arrivee',
        label: 'Arrivée à la réception ?',
        effects: {
          true: [
            { set: 'flags.arrived', value: true },
            { log: '{client} est arrivé à la réception.' },
          ],
          false: [
            { set: 'flags.arrived', value: false },
            { log: '{client} n’est pas encore arrivé à la réception.' },
          ],
        },
      },
      {
        id: 'checkin',
        label: 'Check-in fait ?',
        effects: {
          true: [
            { set: 'flags.checkedIn', value: true },
            { set: 'flags.arrived', value: true },
            { set: 'flags.checkedOut', value: false },
            { log: 'Check-in de {client} effectué.' },
          ],
          false: [
            { set: 'flags.checkedIn', value: false },
            { log: 'Check-in de {client} annulé.' },
          ],
        },
      },
      {
        id: 'cles',
        label: 'Clés ou badge remis ?',
        effects: {
          true: [
            { set: 'flags.keys', value: true },
            { set: 'flags.keysReturned', value: false },
            { set: 'flags.arrived', value: true },
            { log: 'Les clés ont été remises à {client}.' },
          ],
          false: [
            { set: 'flags.keys', value: false },
            { log: 'Les clés n’ont pas été remises à {client}.' },
          ],
        },
      },
      {
        id: 'paiement',
        label: 'Paiement ou caution versé ?',
        effects: {
          true: [
            { set: 'flags.paid', value: true },
            { log: 'Paiement ou caution reçu pour {client}.' },
          ],
          false: [
            { set: 'flags.paid', value: false },
            { log: 'Paiement ou caution non reçu pour {client}.' },
          ],
        },
      },
      {
        id: 'demande',
        label: 'Demande formulée ?',
        effects: report('flags.request', 'demande',
          '{client} formule une demande. Elle apparaît chez le technicien.',
          'La demande de {client} est annulée.'),
      },
      {
        id: 'reclamation',
        label: 'Réclamation déposée ?',
        effects: report('flags.claim', 'reclamation',
          '{client} dépose une réclamation. Elle apparaît chez le technicien.',
          'La réclamation de {client} est annulée.'),
      },
      {
        id: 'panne',
        label: 'Panne signalée ?',
        effects: report('flags.breakdown', 'panne',
          '{client} signale une panne. Une intervention apparaît chez le technicien.',
          'La panne signalée par {client} est annulée.'),
      },
      {
        id: 'checkout',
        label: 'Check-out fait ?',
        effects: {
          true: [
            { set: 'flags.checkedOut', value: true },
            { set: 'flags.present', value: false },
            { set: 'flags.atRestaurant', value: false },
            { set: 'flags.atPool', value: false },
            { set: 'flags.atSanitaires', value: false },
            { set: 'flags.atJeux', value: false },
            { set: 'lodging.blanc', value: false },
            { set: 'lodging.status', value: 'a_nettoyer', if: { 'lodging.status': ['occupe', 'a_controler'] } },
            { set: 'lodging.linen', value: 'a_changer', if: { 'lodging.linen': 'ok' } },
            { log: 'Check-out de {client} effectué. Le {logement} reste bloqué.', if: { 'lodging.status': 'bloque' } },
            { log: 'Check-out de {client} effectué. Le {logement} est à nettoyer pour le ménage.', unless: { 'lodging.status': 'bloque' } },
          ],
          false: [
            { set: 'flags.checkedOut', value: false },
            { set: 'lodging.status', value: 'occupe', if: { 'lodging.status': ['a_nettoyer', 'a_controler'], 'flags.checkedIn': true } },
            { log: 'Check-out de {client} annulé.' },
          ],
        },
      },
      {
        id: 'restitution',
        label: 'Clés restituées ?',
        effects: {
          true: [
            { set: 'flags.keysReturned', value: true },
            { set: 'flags.keys', value: false },
            { log: '{client} a restitué les clés.' },
          ],
          false: [
            { set: 'flags.keysReturned', value: false },
            { log: '{client} n’a pas restitué les clés.' },
          ],
        },
      },
    ],
  },
  {
    profile: 'client',
    place: 'lodging',
    actions: [
      {
        id: 'present',
        label: 'Présent dans ce logement ?',
        effects: {
          true: [
            { assign: true },
            { set: 'flags.present', value: true, if: { 'guest.here': true } },
            { set: 'flags.arrived', value: true, if: { 'guest.here': true } },
            { log: 'Le {logement} est bloqué, {client} ne peut pas s’y installer.', if: { 'lodging.status': 'bloque' } },
            { set: 'lodging.status', value: 'occupe', if: { 'guest.here': true }, unless: { 'lodging.status': 'bloque' } },
            { log: '{client} est présent dans le {logement}. Le {logement} est occupé.', if: { 'guest.here': true, 'lodging.status': 'occupe' } },
            { log: 'Le {logement} est déjà occupé.', unless: { 'guest.here': true }, if: { 'lodging.status': 'occupe' } },
          ],
          false: [
            { log: '{client} n’est plus dans le {logement}.', if: { 'guest.here': true } },
            { set: 'flags.present', value: false, if: { 'guest.here': true } },
            { set: 'lodging.status', value: 'libre', if: { 'guest.here': true, 'lodging.status': 'occupe' } },
            { unassign: true },
          ],
        },
      },
      {
        id: 'demande',
        label: 'Demande formulée ?',
        effects: report('flags.request', 'demande',
          '{client} formule une demande depuis le {logement}. Elle apparaît chez le technicien.',
          'La demande de {client} est annulée.'),
      },
      {
        id: 'reclamation',
        label: 'Réclamation déposée ?',
        effects: report('flags.claim', 'reclamation',
          '{client} dépose une réclamation depuis le {logement}. Elle apparaît chez le technicien.',
          'La réclamation de {client} est annulée.'),
      },
      {
        id: 'panne',
        label: 'Panne signalée ?',
        effects: report('flags.breakdown', 'panne',
          '{client} signale une panne dans le {logement}. Une intervention apparaît chez le technicien.',
          'La panne signalée par {client} est annulée.'),
      },
    ],
  },
  {
    profile: 'client',
    place: 'parking',
    actions: [
      {
        id: 'parked',
        label: 'Véhicule au parking visiteurs ?',
        effects: presence('flags.parked', 'Le véhicule de {client} est au parking visiteurs.', 'Le véhicule de {client} n’est pas au parking visiteurs.'),
      },
    ],
  },
  {
    profile: 'client',
    place: 'restaurant',
    actions: [
      {
        id: 'restaurant',
        labels: {
          hotel: 'Présent au restaurant ?',
          camping: 'Présent au bar / snack ?',
          residence: 'Présent au restaurant ?',
        },
        effects: presence('flags.atRestaurant', '{client} est au bar ou au restaurant.', '{client} n’est plus au bar ou au restaurant.'),
      },
    ],
  },
  {
    profile: 'client',
    place: 'piscine',
    actions: [
      {
        id: 'piscine',
        label: 'Présent à la piscine ?',
        effects: presence('flags.atPool', '{client} est à la piscine.', '{client} n’est plus à la piscine.'),
      },
    ],
  },
  {
    profile: 'client',
    place: 'sanitaires',
    actions: [
      {
        id: 'sanitaires',
        label: 'Présent aux sanitaires ?',
        effects: presence('flags.atSanitaires', '{client} est aux sanitaires.', '{client} n’est plus aux sanitaires.'),
      },
    ],
  },
  {
    profile: 'client',
    place: 'jeux',
    actions: [
      {
        id: 'jeux',
        label: 'Présent à l’aire de jeux ?',
        effects: presence('flags.atJeux', '{client} est à l’aire de jeux.', '{client} n’est plus à l’aire de jeux.'),
      },
    ],
  },
  { profile: 'menage', place: 'lodging', actions: clean },
  { profile: 'extra', place: 'lodging', actions: clean },
  { profile: 'menage', place: 'lingerie', actions: linenShop },
  { profile: 'extra', place: 'lingerie', actions: linenShop },
  {
    profile: 'gouvernante',
    place: 'lodging',
    actions: [
      {
        id: 'controle',
        label: 'Contrôle effectué ?',
        effects: {
          true: [
            { set: 'lodging.inspected', value: true },
            { set: 'lodging.needsControl', value: false },
            { set: 'lodging.status', value: 'libre', if: { 'lodging.status': 'a_controler' } },
            { log: 'Contrôle effectué. Le {logement} est libre.', if: { 'lodging.status': 'libre' } },
            { log: 'Contrôle effectué par la gouvernante au {logement}.', unless: { 'lodging.status': 'libre' } },
          ],
          false: [
            { set: 'lodging.inspected', value: false },
            { set: 'lodging.needsControl', value: true },
            { log: 'Le contrôle n’est pas validé. Le {logement} reste à contrôler.' },
          ],
        },
      },
      {
        id: 'linge',
        label: 'Linge contrôlé et en place ?',
        effects: {
          true: [
            { set: 'lodging.linen', value: 'ok' },
            { log: 'La gouvernante valide le linge du {logement}.' },
          ],
          false: [
            { set: 'lodging.linen', value: 'a_changer' },
            { log: 'La gouvernante signale un linge à changer au {logement}.' },
          ],
        },
      },
    ],
  },
  {
    profile: 'gouvernante',
    place: 'lingerie',
    actions: [
      {
        id: 'pret',
        label: 'Linge contrôlé et prêt ?',
        effects: {
          true: [
            { set: 'lodging.linen', value: 'pret' },
            { log: 'La gouvernante valide le linge prêt en lingerie pour le {logement}.' },
          ],
          false: [
            { set: 'lodging.linen', value: 'sorti' },
            { log: 'Le linge du {logement} n’est pas validé en lingerie.' },
          ],
        },
      },
    ],
  },
  { profile: 'tech', place: 'lodging', actions: takeClose('tech') },
  { profile: 'tech', place: 'technique', actions: takeClose('tech') },
  { profile: 'tech', place: 'reception', actions: takeClose('tech') },
  {
    profile: 'resp',
    place: 'lodging',
    actions: [
      {
        id: 'attribution',
        label: 'Intervention attribuée au technicien ?',
        effects: {
          true: [
            { ticket: 'assign', assignee: 'tech', kind: 'intervention' },
            { log: 'L’intervention est attribuée au technicien.' },
          ],
          false: [
            { ticket: 'assign', assignee: null },
            { log: 'L’attribution au technicien est annulée.' },
          ],
        },
      },
      ...takeClose('tech'),
      {
        id: 'blocage',
        label: 'Hébergement bloqué ?',
        effects: {
          true: [
            { copy: 'lodging.status', to: 'lodging.prev', unless: { 'lodging.status': 'bloque' } },
            { set: 'lodging.status', value: 'bloque' },
            { log: 'Le {logement} est bloqué par le responsable technique.' },
          ],
          false: [
            { set: 'lodging.status', from: 'lodging.prev', fallback: 'libre', if: { 'lodging.status': 'bloque' } },
            { set: 'lodging.prev', value: null },
            { log: 'Le {logement} n’est plus bloqué.' },
          ],
        },
      },
    ],
  },
  {
    profile: 'resp',
    place: 'technique',
    actions: [
      {
        id: 'attribution',
        label: 'Intervention attribuée au technicien ?',
        effects: {
          true: [
            { ticket: 'assign', assignee: 'tech', kind: 'intervention' },
            { log: 'L’intervention est attribuée au technicien.' },
          ],
          false: [
            { ticket: 'assign', assignee: null },
            { log: 'L’attribution au technicien est annulée.' },
          ],
        },
      },
      ...takeClose('tech'),
    ],
  },
];
