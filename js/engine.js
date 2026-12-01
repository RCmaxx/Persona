import { INITIAL, RULES, PLACES, CONTEXTS, STATUS, WORK_KIND, WORK_STATUS, PROFILES, UNIT_COUNT, emptyUnit, unitNo, placeKind, unitName } from './rules.js';

const KEY = 'persona-v2';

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

function targetUnit(state, place) {
  return unitNo(place) ?? state.stay?.unit ?? null;
}

function scopedPath(path, state, place) {
  if (!path.startsWith('lodging.')) return path;
  const n = targetUnit(state, place);
  return n ? `units.${n}.${path.slice(8)}` : null;
}

export function match(state, cond, place) {
  if (!cond) return true;
  return Object.entries(cond).every(([path, expected]) => {
    const resolved = scopedPath(path, state, place);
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

function interpolate(text, state, place) {
  const n = targetUnit(state, place);
  const logement = n ? unitName(state.context, n) : 'logement';
  return text
    .replaceAll('{logement}', logement)
    .replaceAll('{contexte}', contextName(state.context));
}

export function actionLabel(action, context) {
  return action.labels?.[context] || action.label;
}

export function actionsFor(state, profile, place) {
  const kind = placeKind(place);
  return RULES
    .filter(r => r.profile === profile && r.place === kind)
    .flatMap(r => r.actions)
    .filter(a => match(state, a.show, place));
}

function applyTicket(state, effect, place) {
  const w = state.work;
  const open = w.status && w.status !== 'closee';
  const n = targetUnit(state, place);
  switch (effect.ticket) {
    case 'open':
      if (!open) state.work = { kind: effect.kind, status: 'ouverte', assignee: null, unit: n ?? null };
      else if (w.status === 'ouverte') {
        w.kind = effect.kind;
        if (n) w.unit = n;
      }
      break;
    case 'assign':
      if (!open) {
        state.work = { kind: effect.kind || 'intervention', status: effect.assignee ? 'attribuee' : 'ouverte', assignee: effect.assignee ?? null, unit: n ?? null };
      } else {
        w.assignee = effect.assignee ?? null;
        if (effect.assignee && w.status === 'ouverte') w.status = 'attribuee';
        if (!effect.assignee && w.status === 'attribuee') w.status = 'ouverte';
        if (n) w.unit = n;
      }
      break;
    case 'take':
      if (!open) state.work = { kind: effect.kind || 'intervention', status: 'prise', assignee: effect.assignee || 'tech', unit: n ?? null };
      else {
        w.status = 'prise';
        w.assignee = effect.assignee || w.assignee || 'tech';
        if (n) w.unit = n;
      }
      break;
    case 'close':
      if (w.status) w.status = 'closee';
      break;
    case 'cancel':
      if (open && (!effect.kind || w.kind === effect.kind) && w.status === 'ouverte') {
        state.work = { kind: null, status: null, assignee: null, unit: null };
      }
      break;
    case 'reopen':
      if (w.status === 'closee' || w.status === 'prise' || w.status === 'attribuee') w.status = 'ouverte';
      break;
  }
}

function applyEffect(state, effect, place) {
  if (effect.if && !match(state, effect.if, place)) return;
  if (effect.unless && match(state, effect.unless, place)) return;
  if (effect.assign) {
    const n = unitNo(place);
    if (n) {
      const prev = state.stay.unit;
      if (prev && prev !== n && state.units[prev]?.status === 'occupe') state.units[prev].status = 'libre';
      state.stay.unit = n;
    }
  }
  if (effect.unassign) {
    const n = unitNo(place);
    if (n && state.stay.unit === n) state.stay.unit = null;
  }
  if (effect.copy) {
    const from = scopedPath(effect.copy, state, place);
    const to = scopedPath(effect.to, state, place);
    if (from && to) set(state, to, get(state, from));
  }
  if (effect.set) {
    const path = scopedPath(effect.set, state, place);
    if (path) {
      const value = effect.from != null ? (get(state, scopedPath(effect.from, state, place) || effect.from) ?? effect.fallback) : effect.value;
      set(state, path, value);
    }
  }
  if (effect.ticket) applyTicket(state, effect, place);
  if (effect.log) {
    state.log.unshift({ t: Date.now(), text: interpolate(effect.log, state, place) });
    if (state.log.length > 80) state.log.length = 80;
  }
}

export function apply(state, action, answer, place) {
  const next = structuredClone(state);
  for (const effect of action.effects[answer] ?? []) applyEffect(next, effect, place);
  return next;
}

export function blank() {
  const s = structuredClone(INITIAL);
  s.units = Object.fromEntries(Array.from({ length: UNIT_COUNT }, (_, i) => [i + 1, emptyUnit()]));
  s.stay = { unit: null };
  s.bubbles = Object.fromEntries(PROFILES.map(p => [p.id, { home: true }]));
  return s;
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const saved = JSON.parse(raw);
    const s = blank();
    if (CONTEXTS.some(c => c.id === saved.context)) s.context = saved.context;
    Object.assign(s.flags, saved.flags || {});
    if (saved.stay && (saved.stay.unit == null || s.units[saved.stay.unit])) s.stay.unit = saved.stay.unit ?? null;
    if (saved.units && typeof saved.units === 'object') {
      for (let n = 1; n <= UNIT_COUNT; n++) {
        if (saved.units[n] && typeof saved.units[n] === 'object') Object.assign(s.units[n], saved.units[n]);
      }
    }
    Object.assign(s.work, saved.work || {});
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
    flags: state.flags,
    units: state.units,
    stay: state.stay,
    work: state.work,
    answers: state.answers,
    bubbles: state.bubbles,
    log: state.log.slice(0, 80),
  }));
}

export function clientLabel(state) {
  if (state.flags.checkedOut) return 'Parti';
  if (state.flags.checkedIn) return 'En séjour';
  if (state.flags.arrived) return 'Arrivé';
  return 'Pas encore arrivé';
}

export function situation(state) {
  const counts = { occupe: [], a_nettoyer: [], a_controler: [], bloque: [] };
  for (let n = 1; n <= UNIT_COUNT; n++) {
    const st = state.units[n].status;
    if (counts[st]) counts[st].push(n);
  }
  let client = `Client : ${clientLabel(state).toLowerCase()}`;
  if (state.stay.unit) client += ` (${unitName(state.context, state.stay.unit)})`;
  const parts = [];
  for (const [st, arr] of Object.entries(counts)) {
    if (arr.length) parts.push(`${STATUS[st]} : ${arr.join(', ')}`);
  }
  if (!parts.length) parts.push('Tous les logements libres');
  let work = 'Aucune intervention en cours';
  if (state.work.status && state.work.status !== 'closee') {
    const where = state.work.unit ? ` · ${unitName(state.context, state.work.unit)}` : '';
    work = `${WORK_KIND[state.work.kind] || 'Intervention'} ${WORK_STATUS[state.work.status]}${where}`;
  } else if (state.work.status === 'closee') {
    work = 'Dernière intervention clôturée';
  }
  return `${client} · ${parts.join(' · ')} · ${work}`;
}

export function badges(state) {
  const ticket = state.work.status && state.work.status !== 'closee';
  const units = Object.values(state.units);
  const dirty = units.some(u => u.status === 'a_nettoyer' || u.linen === 'a_changer');
  const control = units.some(u => u.status === 'a_controler' || u.needsControl);
  return {
    client: false,
    tech: ticket,
    resp: ticket,
    menage: dirty,
    extra: dirty,
    gouvernante: control,
  };
}
