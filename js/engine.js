import { INITIAL, RULES, PLACES, CONTEXTS, STATUS, WORK_KIND, WORK_STATUS, PROFILES } from './rules.js';

const KEY = 'persona-v1';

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

export function match(state, cond) {
  if (!cond) return true;
  return Object.entries(cond).every(([path, expected]) => {
    const val = get(state, path);
    return Array.isArray(expected) ? expected.includes(val) : val === expected;
  });
}

export function placeName(state, id) {
  return PLACES.find(p => p.id === id)?.labels[state.context] || id;
}

export function contextName(id) {
  return CONTEXTS.find(c => c.id === id)?.label || id;
}

function interpolate(text, state) {
  return text
    .replaceAll('{logement}', placeName(state, 'lodging'))
    .replaceAll('{contexte}', contextName(state.context));
}

export function actionLabel(action, context) {
  return action.labels?.[context] || action.label;
}

export function actionsFor(state, profile, place) {
  return RULES
    .filter(r => r.profile === profile && r.place === place)
    .flatMap(r => r.actions)
    .filter(a => match(state, a.show));
}

function applyTicket(state, effect) {
  const w = state.work;
  const open = w.status && w.status !== 'closee';
  switch (effect.ticket) {
    case 'open':
      if (!open) state.work = { kind: effect.kind, status: 'ouverte', assignee: null };
      else if (w.status === 'ouverte') w.kind = effect.kind;
      break;
    case 'assign':
      if (!open) {
        state.work = { kind: effect.kind || 'intervention', status: effect.assignee ? 'attribuee' : 'ouverte', assignee: effect.assignee ?? null };
      } else {
        w.assignee = effect.assignee ?? null;
        if (effect.assignee && w.status === 'ouverte') w.status = 'attribuee';
        if (!effect.assignee && w.status === 'attribuee') w.status = 'ouverte';
      }
      break;
    case 'take':
      if (!open) state.work = { kind: effect.kind || 'intervention', status: 'prise', assignee: effect.assignee || 'tech' };
      else {
        w.status = 'prise';
        w.assignee = effect.assignee || w.assignee || 'tech';
      }
      break;
    case 'close':
      if (w.status) w.status = 'closee';
      break;
    case 'cancel':
      if (open && (!effect.kind || w.kind === effect.kind) && w.status === 'ouverte') {
        state.work = { kind: null, status: null, assignee: null };
      }
      break;
    case 'reopen':
      if (w.status === 'closee' || w.status === 'prise' || w.status === 'attribuee') w.status = 'ouverte';
      break;
  }
}

function applyEffect(state, effect) {
  if (effect.if && !match(state, effect.if)) return;
  if (effect.unless && match(state, effect.unless)) return;
  if (effect.copy) set(state, effect.to, get(state, effect.copy));
  if (effect.set) {
    const value = effect.from != null ? (get(state, effect.from) ?? effect.fallback) : effect.value;
    set(state, effect.set, value);
  }
  if (effect.ticket) applyTicket(state, effect);
  if (effect.log) {
    state.log.unshift({ t: Date.now(), text: interpolate(effect.log, state) });
    if (state.log.length > 80) state.log.length = 80;
  }
}

export function apply(state, action, answer) {
  const next = structuredClone(state);
  for (const effect of action.effects[answer] ?? []) applyEffect(next, effect);
  return next;
}

export function blank() {
  const s = structuredClone(INITIAL);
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
    Object.assign(s.lodging, saved.lodging || {});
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
    lodging: state.lodging,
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
  const logement = placeName(state, 'lodging');
  const st = STATUS[state.lodging.status];
  let work = 'Aucune intervention en cours';
  if (state.work.status && state.work.status !== 'closee') {
    work = `${WORK_KIND[state.work.kind] || 'Intervention'} ${WORK_STATUS[state.work.status]}`;
  } else if (state.work.status === 'closee') {
    work = 'Dernière intervention clôturée';
  }
  return `Client : ${clientLabel(state).toLowerCase()} · ${logement} : ${st} · ${work}`;
}

export function badges(state) {
  const ticket = state.work.status && state.work.status !== 'closee';
  const dirty = state.lodging.status === 'a_nettoyer' || state.lodging.linen === 'a_changer';
  return {
    client: false,
    tech: ticket,
    resp: ticket,
    menage: dirty,
    extra: dirty,
    gouvernante: state.lodging.status === 'a_controler' || state.lodging.needsControl,
  };
}
