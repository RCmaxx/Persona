import { INITIAL, RULES, PLACES, CONTEXTS, STATUS, WORK_KIND, WORK_STATUS, CLIENTS, STAFF, UNIT_COUNT, emptyUnit, emptyGuest, unitNo, placeKind, unitName, isClient, profileKind } from './rules.js';

const KEY = 'persona-v3';

export function get(obj, path) {
  return path.split('.').reduce((o, k) => o?.[k], obj);
}

export function set(obj, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  let cur = obj;
  for (const k of keys) {
    if (cur[k] == null || typeof cur[k] !== 'object') cur[k] = {};
    cur = cur[k];
  }
  cur[last] = value;
}

function targetUnit(state, place, profile) {
  const n = unitNo(place);
  if (n) return n;
  if (profile && isClient(profile)) return state.guests[profile]?.unit ?? null;
  return null;
}

function scopedPath(path, state, place, profile) {
  if (path.startsWith('flags.')) {
    if (!profile || !isClient(profile)) return null;
    return `guests.${profile}.${path}`;
  }
  if (path.startsWith('lodging.')) {
    const n = targetUnit(state, place, profile);
    return n ? `units.${n}.${path.slice(8)}` : null;
  }
  if (path === 'guest.unit') {
    if (!profile || !isClient(profile)) return null;
    return `guests.${profile}.unit`;
  }
  return path;
}

export function match(state, cond, place, profile) {
  if (!cond) return true;
  return Object.entries(cond).every(([path, expected]) => {
    if (path === 'guest.here') {
      const n = unitNo(place);
      return (state.guests[profile]?.unit === n) === expected;
    }
    const resolved = scopedPath(path, state, place, profile);
    if (!resolved) return false;
    const val = get(state, resolved);
    return Array.isArray(expected) ? expected.includes(val) : val === expected;
  });
}

export function placeName(state, id) {
  const n = unitNo(id);
  if (n) return unitName(state.context, n);
  return PLACES.find(p => p.id === id)?.labels[state.context] || id;
}

export function contextName(id) {
  return CONTEXTS.find(c => c.id === id)?.label || id;
}

export function guestName(id) {
  return CLIENTS.find(c => c.id === id)?.label || 'Client';
}

function interpolate(text, state, place, profile) {
  const n = targetUnit(state, place, profile);
  const logement = n ? unitName(state.context, n) : 'logement';
  const client = profile && isClient(profile) ? guestName(profile) : (n && state.units[n]?.guest ? guestName(state.units[n].guest) : 'Client');
  return text
    .replaceAll('{logement}', logement)
    .replaceAll('{client}', client)
    .replaceAll('{contexte}', contextName(state.context));
}

export function actionLabel(action, context) {
  return action.labels?.[context] || action.label;
}

export function actionsFor(state, profile, place) {
  const kind = placeKind(place);
  const role = profileKind(profile);
  return RULES
    .filter(r => r.profile === role && r.place === kind)
    .flatMap(r => r.actions)
    .filter(a => match(state, a.show, place, profile));
}

function openTickets(state) {
  return (state.tickets || []).filter(t => t.status && t.status !== 'closee');
}

function pickTicket(state, place, profile) {
  const n = targetUnit(state, place, profile);
  const guest = isClient(profile) ? profile : null;
  const open = openTickets(state);
  return open.find(t => (n && t.unit === n) || (guest && t.guest === guest)) || open[0] || null;
}

function applyTicket(state, effect, place, profile) {
  const n = targetUnit(state, place, profile);
  const guest = isClient(profile) ? profile : null;
  let t = pickTicket(state, place, profile);
  const open = t && t.status !== 'closee';
  switch (effect.ticket) {
    case 'open':
      if (!open) state.tickets.push({ kind: effect.kind, status: 'ouverte', assignee: null, unit: n ?? null, guest });
      else if (t.status === 'ouverte') {
        t.kind = effect.kind;
        if (n) t.unit = n;
        if (guest) t.guest = guest;
      }
      break;
    case 'assign':
      if (!open) state.tickets.push({ kind: effect.kind || 'intervention', status: effect.assignee ? 'attribuee' : 'ouverte', assignee: effect.assignee ?? null, unit: n ?? null, guest });
      else {
        t.assignee = effect.assignee ?? null;
        if (effect.assignee && t.status === 'ouverte') t.status = 'attribuee';
        if (!effect.assignee && t.status === 'attribuee') t.status = 'ouverte';
        if (n) t.unit = n;
      }
      break;
    case 'take':
      if (!open) state.tickets.push({ kind: effect.kind || 'intervention', status: 'prise', assignee: effect.assignee || 'tech', unit: n ?? null, guest });
      else {
        t.status = 'prise';
        t.assignee = effect.assignee || t.assignee || 'tech';
        if (n) t.unit = n;
      }
      break;
    case 'close':
      if (t) {
        t.status = 'closee';
        if (t.guest && state.guests[t.guest]) {
          state.guests[t.guest].flags.breakdown = false;
          state.guests[t.guest].flags.request = false;
          state.guests[t.guest].flags.claim = false;
        }
      }
      break;
    case 'cancel':
      if (open && (!effect.kind || t.kind === effect.kind) && t.status === 'ouverte') {
        state.tickets = state.tickets.filter(x => x !== t);
      }
      break;
    case 'reopen':
      if (t && (t.status === 'closee' || t.status === 'prise' || t.status === 'attribuee')) t.status = 'ouverte';
      break;
  }
}

function applyAssign(state, place, profile) {
  const n = unitNo(place);
  if (!n || !isClient(profile)) return;
  const unit = state.units[n];
  if (!unit || unit.status === 'bloque') return;
  if (unit.status === 'occupe' && unit.guest && unit.guest !== profile) return;
  const guest = state.guests[profile];
  const prev = guest.unit;
  if (prev && prev !== n && state.units[prev]?.guest === profile && state.units[prev].status === 'occupe') {
    state.units[prev].status = 'libre';
    state.units[prev].guest = null;
  }
  guest.unit = n;
  unit.guest = profile;
}

function applyUnassign(state, place, profile) {
  const n = unitNo(place);
  if (!n || !isClient(profile)) return;
  const guest = state.guests[profile];
  if (guest.unit !== n) return;
  if (state.units[n]?.guest === profile) state.units[n].guest = null;
  guest.unit = null;
}

function applyEffect(state, effect, place, profile) {
  if (effect.if && !match(state, effect.if, place, profile)) return;
  if (effect.unless && match(state, effect.unless, place, profile)) return;
  if (effect.assign) applyAssign(state, place, profile);
  if (effect.unassign) applyUnassign(state, place, profile);
  if (effect.copy) {
    const from = scopedPath(effect.copy, state, place, profile);
    const to = scopedPath(effect.to, state, place, profile);
    if (from && to) set(state, to, get(state, from));
  }
  if (effect.set) {
    const path = scopedPath(effect.set, state, place, profile);
    if (path) {
      const fromPath = effect.from != null ? scopedPath(effect.from, state, place, profile) : null;
      const value = effect.from != null ? (get(state, fromPath || effect.from) ?? effect.fallback) : effect.value;
      set(state, path, value);
    }
  }
  if (effect.ticket) applyTicket(state, effect, place, profile);
  if (effect.log) {
    state.log.unshift({ t: Date.now(), text: interpolate(effect.log, state, place, profile) });
    if (state.log.length > 80) state.log.length = 80;
  }
}

export function apply(state, action, answer, place, profile) {
  const next = structuredClone(state);
  for (const effect of action.effects[answer] ?? []) applyEffect(next, effect, place, profile);
  return next;
}

export function blank() {
  const s = structuredClone(INITIAL);
  s.units = Object.fromEntries(Array.from({ length: UNIT_COUNT }, (_, i) => [i + 1, emptyUnit()]));
  s.guests = Object.fromEntries(CLIENTS.map(c => [c.id, emptyGuest()]));
  s.tickets = [];
  s.bubbles = Object.fromEntries([...CLIENTS, ...STAFF].map(p => [p.id, { home: true }]));
  return s;
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const saved = JSON.parse(raw);
    const s = blank();
    if (CONTEXTS.some(c => c.id === saved.context)) s.context = saved.context;
    if (saved.guests && typeof saved.guests === 'object') {
      for (const c of CLIENTS) {
        const g = saved.guests[c.id];
        if (!g || typeof g !== 'object') continue;
        Object.assign(s.guests[c.id].flags, g.flags || {});
        if (g.unit == null || s.units[g.unit]) s.guests[c.id].unit = g.unit ?? null;
      }
    }
    if (saved.units && typeof saved.units === 'object') {
      for (let n = 1; n <= UNIT_COUNT; n++) {
        if (saved.units[n] && typeof saved.units[n] === 'object') Object.assign(s.units[n], saved.units[n]);
      }
    }
    if (Array.isArray(saved.tickets)) s.tickets = saved.tickets;
    if (saved.answers && typeof saved.answers === 'object') s.answers = saved.answers;
    if (Array.isArray(saved.log)) s.log = saved.log.slice(0, 80);
    if (saved.bubbles && typeof saved.bubbles === 'object') s.bubbles = { ...s.bubbles, ...saved.bubbles };
    return s;
  } catch {
    return blank();
  }
}

export function save(state) {
  localStorage.setItem(KEY, JSON.stringify({
    context: state.context,
    guests: state.guests,
    units: state.units,
    tickets: state.tickets,
    answers: state.answers,
    bubbles: state.bubbles,
    log: state.log.slice(0, 80),
  }));
}

export function clientLabel(state, id) {
  const f = state.guests[id]?.flags;
  if (!f) return '';
  if (f.checkedOut) return 'Parti';
  if (f.checkedIn || f.present) return 'En séjour';
  if (f.arrived) return 'Arrivé';
  return 'Pas encore arrivé';
}

export function situation(state) {
  const stays = [];
  for (const c of CLIENTS) {
    const g = state.guests[c.id];
    const label = clientLabel(state, c.id);
    if (label === 'Pas encore arrivé') continue;
    const where = g.unit ? ` (${unitName(state.context, g.unit)})` : '';
    stays.push(`${c.short} : ${label.toLowerCase()}${where}`);
  }
  const counts = { occupe: [], a_nettoyer: [], a_controler: [], bloque: [] };
  for (let n = 1; n <= UNIT_COUNT; n++) {
    const st = state.units[n].status;
    if (counts[st]) counts[st].push(n);
  }
  const parts = stays.length ? stays : ['Aucun client arrivé'];
  const units = [];
  for (const [st, arr] of Object.entries(counts)) {
    if (arr.length) units.push(`${STATUS[st]} : ${arr.join(', ')}`);
  }
  if (!units.length) units.push('Tous les logements libres');
  const open = openTickets(state);
  let work = 'Aucune intervention en cours';
  if (open.length === 1) {
    const t = open[0];
    const where = t.unit ? ` · ${unitName(state.context, t.unit)}` : '';
    const who = t.guest ? ` · ${guestName(t.guest)}` : '';
    work = `${WORK_KIND[t.kind] || 'Intervention'} ${WORK_STATUS[t.status]}${where}${who}`;
  } else if (open.length > 1) {
    work = `${open.length} interventions en cours`;
  }
  return `${parts.join(' · ')} · ${units.join(' · ')} · ${work}`;
}

export function badges(state) {
  const ticket = openTickets(state).length > 0;
  const units = Object.values(state.units);
  const dirty = units.some(u => u.status === 'a_nettoyer' || u.linen === 'a_changer');
  const control = units.some(u => u.status === 'a_controler' || u.needsControl);
  const marks = {};
  for (const c of CLIENTS) marks[c.id] = false;
  marks.tech = ticket;
  marks.resp = ticket;
  marks.menage = dirty;
  marks.extra = dirty;
  marks.gouvernante = control;
  return marks;
}
