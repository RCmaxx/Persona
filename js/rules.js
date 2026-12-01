export const CONTEXTS = [
  { id: 'hotel', label: 'Hôtel' },
  { id: 'camping', label: 'Camping' },
  { id: 'residence', label: 'Résidence de tourisme' },
];

export const PROFILES = [
  { id: 'client', label: 'Client', short: 'Client' },
  { id: 'tech', label: 'Technicien', short: 'Tech.' },
  { id: 'resp', label: 'Responsable technique', short: 'Resp. tech.' },
  { id: 'menage', label: 'Employé ménage', short: 'Ménage' },
  { id: 'gouvernante', label: 'Gouvernante', short: 'Gouv.' },
  { id: 'extra', label: 'Extra ménage', short: 'Extra' },
];

export const PLACES = [
  { id: 'reception', labels: { hotel: 'Réception', camping: 'Accueil', residence: 'Accueil' } },
  { id: 'lodging', labels: { hotel: 'Chambre', camping: 'Mobil-home', residence: 'Appartement' } },
  { id: 'parking', labels: { hotel: 'Parking', camping: 'Emplacement', residence: 'Parking' } },
  { id: 'technique', labels: { hotel: 'Local technique', camping: 'Local technique', residence: 'Local technique' } },
  { id: 'lingerie', labels: { hotel: 'Lingerie', camping: 'Lingerie', residence: 'Lingerie' } },
  { id: 'common', labels: { hotel: 'Restaurant', camping: 'Espace commun', residence: 'Espace commun' } },
];

export const STATUS = {
  libre: 'Libre',
  occupe: 'Occupé',
  a_nettoyer: 'À nettoyer',
  a_controler: 'À contrôler',
  bloque: 'Bloqué',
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
  context: 'hotel',
  flags: {
    arrived: false,
    checkedIn: false,
    keys: false,
    paid: false,
    present: false,
    parked: false,
    atCommon: false,
    request: false,
    claim: false,
    breakdown: false,
    checkedOut: false,
    keysReturned: false,
  },
  lodging: {
    status: 'libre',
    prev: null,
    recouche: false,
    blanc: false,
    linen: 'ok',
    needsControl: false,
    inspected: false,
  },
  work: { kind: null, status: null, assignee: null },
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
        { log: 'Recouche effectuée. Contrôle de la gouvernante en attente.' },
      ],
      false: [
        { set: 'lodging.recouche', value: false },
        { log: 'Recouche annulée.' },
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
        { log: 'Ménage à blanc annulé.' },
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
        { log: 'Le linge usagé a été déposé à la lingerie.' },
      ],
      false: [
        { set: 'lodging.linen', value: 'a_changer' },
        { log: 'Le linge n’a pas été déposé.' },
      ],
    },
  },
  {
    id: 'pret',
    label: 'Linge prêt ?',
    effects: {
      true: [
        { set: 'lodging.linen', value: 'pret' },
        { log: 'Le linge propre est prêt en lingerie.' },
      ],
      false: [
        { set: 'lodging.linen', value: 'sorti' },
        { log: 'Le linge n’est plus indiqué comme prêt.' },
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
        { set: 'flags.breakdown', value: false },
        { set: 'flags.request', value: false },
        { set: 'flags.claim', value: false },
        { log: 'L’intervention est clôturée.' },
      ],
      false: [
        { ticket: 'reopen' },
        { log: 'L’intervention est rouverte.' },
      ],
    },
  },
];

export const RULES = [
  {
    profile: 'client',
    place: 'reception',
    actions: [
      {
        id: 'arrivee',
        labels: {
          hotel: 'Arrivée à la réception ?',
          camping: 'Arrivée à l’accueil ?',
          residence: 'Arrivée à l’accueil ?',
        },
        effects: {
          true: [
            { set: 'flags.arrived', value: true },
            { log: 'Le client est arrivé.' },
          ],
          false: [
            { set: 'flags.arrived', value: false },
            { log: 'Le client n’est pas encore arrivé.' },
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
            { log: 'Check-in enregistré, mais le {logement} est bloqué.', if: { 'lodging.status': 'bloque' } },
            { log: 'Check-in effectué. Le {logement} est occupé.', unless: { 'lodging.status': 'bloque' } },
            { set: 'lodging.status', value: 'occupe', unless: { 'lodging.status': 'bloque' } },
          ],
          false: [
            { set: 'flags.checkedIn', value: false },
            { set: 'lodging.status', value: 'libre', if: { 'lodging.status': 'occupe' } },
            { log: 'Check-in annulé.' },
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
            { log: 'Les clés ont été remises au client.' },
          ],
          false: [
            { set: 'flags.keys', value: false },
            { log: 'Les clés n’ont pas été remises.' },
          ],
        },
      },
      {
        id: 'paiement',
        label: 'Paiement ou caution versé ?',
        effects: {
          true: [
            { set: 'flags.paid', value: true },
            { log: 'Paiement ou caution reçu.' },
          ],
          false: [
            { set: 'flags.paid', value: false },
            { log: 'Paiement ou caution non reçu.' },
          ],
        },
      },
      {
        id: 'demande',
        label: 'Demande formulée ?',
        effects: report('flags.request', 'demande',
          'Le client formule une demande. Elle apparaît chez le technicien.',
          'La demande du client est annulée.'),
      },
      {
        id: 'reclamation',
        label: 'Réclamation déposée ?',
        effects: report('flags.claim', 'reclamation',
          'Le client dépose une réclamation. Elle apparaît chez le technicien.',
          'La réclamation est annulée.'),
      },
      {
        id: 'panne',
        label: 'Panne signalée ?',
        effects: report('flags.breakdown', 'panne',
          'Le client signale une panne. Une intervention apparaît chez le technicien.',
          'La panne signalée est annulée.'),
      },
      {
        id: 'checkout',
        label: 'Check-out fait ?',
        effects: {
          true: [
            { set: 'flags.checkedOut', value: true },
            { set: 'flags.present', value: false },
            { set: 'flags.atCommon', value: false },
            { set: 'lodging.blanc', value: false },
            { set: 'lodging.status', value: 'a_nettoyer', if: { 'lodging.status': ['occupe', 'a_controler'] } },
            { set: 'lodging.linen', value: 'a_changer', if: { 'lodging.linen': 'ok' } },
            { log: 'Check-out effectué. Le {logement} reste bloqué.', if: { 'lodging.status': 'bloque' } },
            { log: 'Check-out effectué. Le {logement} est à nettoyer pour le ménage.', unless: { 'lodging.status': 'bloque' } },
          ],
          false: [
            { set: 'flags.checkedOut', value: false },
            { set: 'lodging.status', value: 'occupe', if: { 'lodging.status': ['a_nettoyer', 'a_controler'], 'flags.checkedIn': true } },
            { log: 'Check-out annulé.' },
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
            { log: 'Les clés ont été restituées.' },
          ],
          false: [
            { set: 'flags.keysReturned', value: false },
            { log: 'Les clés n’ont pas été restituées.' },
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
        label: 'Présent dans l’hébergement ?',
        effects: {
          true: [
            { set: 'flags.present', value: true },
            { set: 'flags.arrived', value: true },
            { log: 'Le client est présent dans le {logement}.' },
          ],
          false: [
            { set: 'flags.present', value: false },
            { log: 'Le client n’est pas dans le {logement}.' },
          ],
        },
      },
      {
        id: 'demande',
        label: 'Demande formulée ?',
        effects: report('flags.request', 'demande',
          'Le client formule une demande depuis le {logement}. Elle apparaît chez le technicien.',
          'La demande du client est annulée.'),
      },
      {
        id: 'reclamation',
        label: 'Réclamation déposée ?',
        effects: report('flags.claim', 'reclamation',
          'Le client dépose une réclamation depuis le {logement}. Elle apparaît chez le technicien.',
          'La réclamation est annulée.'),
      },
      {
        id: 'panne',
        label: 'Panne signalée ?',
        effects: report('flags.breakdown', 'panne',
          'Le client signale une panne dans le {logement}. Une intervention apparaît chez le technicien.',
          'La panne signalée est annulée.'),
      },
    ],
  },
  {
    profile: 'client',
    place: 'parking',
    actions: [
      {
        id: 'parked',
        labels: {
          hotel: 'Véhicule au parking ?',
          camping: 'Véhicule sur l’emplacement ?',
          residence: 'Véhicule au parking ?',
        },
        effects: {
          true: [
            { set: 'flags.parked', value: true },
            { set: 'flags.arrived', value: true },
            { log: 'Le véhicule du client est présent.' },
          ],
          false: [
            { set: 'flags.parked', value: false },
            { log: 'Le véhicule du client n’est pas présent.' },
          ],
        },
      },
    ],
  },
  {
    profile: 'client',
    place: 'common',
    actions: [
      {
        id: 'common',
        labels: {
          hotel: 'Présent au restaurant ?',
          camping: 'Présent dans l’espace commun ?',
          residence: 'Présent dans l’espace commun ?',
        },
        effects: {
          true: [
            { set: 'flags.atCommon', value: true },
            { log: 'Le client est dans l’espace commun.' },
          ],
          false: [
            { set: 'flags.atCommon', value: false },
            { log: 'Le client n’est plus dans l’espace commun.' },
          ],
        },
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
            { log: 'Contrôle effectué par la gouvernante.', unless: { 'lodging.status': 'libre' } },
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
            { log: 'La gouvernante signale un linge à changer.' },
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
            { log: 'La gouvernante valide le linge prêt en lingerie.' },
          ],
          false: [
            { set: 'lodging.linen', value: 'sorti' },
            { log: 'Le linge n’est pas validé en lingerie.' },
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
