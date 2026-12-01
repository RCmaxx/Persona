import { CONTEXTS, PROFILES, PLACES, STATUS, STATUS_SHORT, PLAN_ROWS, unitNo } from './rules.js';
import { load, save, blank, apply, actionsFor, actionLabel, placeName, situation, badges, clientLabel } from './engine.js';

let state = load();
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function persist() { save(state); }

function init() {
  const sel = $('#context');
  for (const c of CONTEXTS) {
    const o = document.createElement('option');
    o.value = c.id;
    o.textContent = c.label;
    sel.append(o);
  }
  sel.value = state.context;
  sel.addEventListener('change', () => {
    state.context = sel.value;
    state.log = [{ t: Date.now(), text: `Contexte : ${CONTEXTS.find(c => c.id === sel.value).label}.` }, ...state.log];
    persist();
    render();
  });
  $('#reset').addEventListener('click', () => {
    if (!confirm('Réinitialiser le simulateur ?')) return;
    state = blank();
    persist();
    closePanel();
    render();
  });
  window.addEventListener('resize', placeBubbles);
  render();
}

function render() {
  $('#context').value = state.context;
  $('#situation').textContent = situation(state);
  renderDock();
  renderBoard();
  renderActors();
  placeBubbles();
  if (panelAt) openPanel(panelAt.profile, panelAt.place);
}

function renderDock() {
  $('#dock').innerHTML = PROFILES.map(p =>
    `<div class="slot" data-slot="${p.id}" title="${esc(p.label)}"></div>`
  ).join('');
}

function cell(id) {
  const p = PLACES.find(x => x.id === id);
  const name = p.short[state.context];
  const full = p.labels[state.context];
  const n = unitNo(id);
  const unit = n ? state.units[n] : null;
  const st = unit?.status || '';
  const pill = unit ? `<span class="pill pill-${st}">${STATUS_SHORT[st]}</span>` : '';
  const work = state.work.status && state.work.status !== 'closee' && state.work.unit === n;
  const title = unit ? `${full} — ${STATUS[st]}` : full;
  return `<article class="place${work ? ' has-work' : ''}" data-place="${id}" data-status="${st}" title="${esc(title)}">
    <div class="place-h"><h2>${esc(name)}</h2>${pill}</div>
  </article>`;
}

function renderBoard() {
  const inner = PLAN_ROWS.map(row => {
    if (row === 'alley') return '<div class="alley" aria-hidden="true"></div>';
    return row.map(cell).join('');
  }).join('');
  $('#board').innerHTML = `<div class="plan">${inner}</div>`;
}

function renderActors() {
  const marks = badges(state);
  $('#actors').innerHTML = PROFILES.map(p => {
    const mark = marks[p.id] ? '<i class="badge" aria-hidden="true"></i>' : '';
    const title = p.id === 'client' ? `${p.label} — ${clientLabel(state)}` : p.label;
    return `<button type="button" class="bubble bubble-${p.id}" data-bubble="${p.id}" title="${esc(title)}" aria-label="${esc(title)}">${mark}<span>${esc(p.short)}</span></button>`;
  }).join('');
  for (const el of $$('.bubble')) el.addEventListener('pointerdown', onDown);
}

function fieldRect() { return $('.field').getBoundingClientRect(); }

function slotCenter(id) {
  const el = $(`[data-slot="${id}"]`);
  const field = fieldRect();
  const r = el.getBoundingClientRect();
  return { x: r.left - field.left + r.width / 2, y: r.top - field.top + r.height / 2 };
}

function placeAnchor(id, half) {
  const el = $(`[data-place="${id}"]`);
  const field = fieldRect();
  const r = el.getBoundingClientRect();
  return {
    x: r.left - field.left + r.width / 2,
    y: r.top - field.top + r.height - half - 4,
  };
}

function placeBubbles() {
  if (drag) return;
  const field = fieldRect();
  const half = ($('.slot')?.offsetWidth || 68) / 2;
  const groups = {};
  for (const p of PROFILES) {
    const pos = state.bubbles[p.id] || { home: true };
    if (pos.place) (groups[pos.place] ||= []).push(p.id);
  }
  for (const p of PROFILES) {
    const el = $(`.bubble[data-bubble="${p.id}"]`);
    if (!el) continue;
    const pos = state.bubbles[p.id] || { home: true };
    let x, y;
    if (pos.place && $(`[data-place="${pos.place}"]`)) {
      const c = placeAnchor(pos.place, half);
      const pack = groups[pos.place];
      const i = pack.indexOf(p.id);
      const spread = Math.min(half * 0.45, 14);
      x = c.x + (i - (pack.length - 1) / 2) * spread;
      y = c.y;
    } else if (pos.x != null && pos.y != null) {
      x = pos.x * field.width;
      y = pos.y * field.height;
    } else {
      const c = slotCenter(p.id);
      x = c.x;
      y = c.y;
    }
    el.style.left = `${Math.round(x - half)}px`;
    el.style.top = `${Math.round(y - half)}px`;
  }
}

let drag = null;

function onDown(e) {
  if (e.button != null && e.button !== 0) return;
  const el = e.currentTarget;
  el.setPointerCapture(e.pointerId);
  const r = el.getBoundingClientRect();
  drag = {
    id: el.dataset.bubble,
    ox: e.clientX - r.left,
    oy: e.clientY - r.top,
    x0: e.clientX,
    y0: e.clientY,
    moved: false,
  };
  el.classList.add('dragging');
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  e.preventDefault();
}

function onMove(e) {
  if (!drag) return;
  if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 8) drag.moved = true;
  const field = fieldRect();
  const el = $(`.bubble[data-bubble="${drag.id}"]`);
  el.style.left = `${e.clientX - field.left - drag.ox}px`;
  el.style.top = `${e.clientY - field.top - drag.oy}px`;
  $$('.place').forEach(p => p.classList.toggle('over', hitPlace(e.clientX, e.clientY) === p.dataset.place));
}

function hitPlace(x, y) {
  for (const n of document.elementsFromPoint(x, y)) {
    const p = n.dataset?.place ? n : n.closest?.('[data-place]');
    if (p) return p.dataset.place;
  }
  return null;
}

function inBox(x, y, el) {
  const r = el.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

function onUp(e) {
  if (!drag) return;
  const el = e.currentTarget;
  try { el.releasePointerCapture(e.pointerId); } catch { /* already released */ }
  el.removeEventListener('pointermove', onMove);
  el.removeEventListener('pointerup', onUp);
  el.removeEventListener('pointercancel', onUp);
  el.classList.remove('dragging');
  $$('.place').forEach(p => p.classList.remove('over'));
  const id = drag.id;
  const moved = drag.moved;
  drag = null;
  const place = hitPlace(e.clientX, e.clientY);
  if (place) {
    state.bubbles[id] = { place };
    persist();
    placeBubbles();
    openPanel(id, place);
    return;
  }
  if (!moved) {
    const cur = state.bubbles[id];
    if (cur?.place) openPanel(id, cur.place);
    placeBubbles();
    return;
  }
  if (inBox(e.clientX, e.clientY, $('#dock'))) {
    state.bubbles[id] = { home: true };
  } else {
    const field = fieldRect();
    const r = el.getBoundingClientRect();
    const cx = (r.left + r.width / 2 - field.left) / field.width;
    const cy = (r.top + r.height / 2 - field.top) / field.height;
    state.bubbles[id] = { x: Math.min(1, Math.max(0, cx)), y: Math.min(1, Math.max(0, cy)) };
  }
  persist();
  placeBubbles();
}

let panelAt = null;

function openPanel(profile, place) {
  panelAt = { profile, place };
  const panel = $('#panel');
  const prof = PROFILES.find(p => p.id === profile);
  const acts = actionsFor(state, profile, place);
  const title = `${prof.label} · ${placeName(state, place)}`;
  const body = acts.length
    ? acts.map(a => {
        const key = `${profile}:${place}:${a.id}`;
        const val = state.answers[key];
        return `<div class="act">
          <p>${esc(actionLabel(a, state.context))}</p>
          <div class="yn">
            <button type="button" data-act="${a.id}" data-v="true" aria-pressed="${val === true}">Oui</button>
            <button type="button" data-act="${a.id}" data-v="false" aria-pressed="${val === false}">Non</button>
          </div>
        </div>`;
      }).join('')
    : '<p class="empty">Aucune action pour ce profil ici.</p>';
  panel.hidden = false;
  panel.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="ptitle">
    <div class="sheet-h"><h2 id="ptitle">${esc(title)}</h2><button type="button" id="pclose">Fermer</button></div>
    <div class="sheet-b">${body}</div>
  </div>`;
  $('#pclose').addEventListener('click', closePanel);
  panel.onclick = ev => { if (ev.target === panel) closePanel(); };
  for (const btn of $$('[data-act]', panel)) btn.addEventListener('click', onAnswer);
}

function closePanel() {
  const panel = $('#panel');
  panel.hidden = true;
  panel.innerHTML = '';
  panel.onclick = null;
  panelAt = null;
}

function onAnswer(e) {
  const id = e.currentTarget.dataset.act;
  const answer = e.currentTarget.dataset.v === 'true';
  const key = `${panelAt.profile}:${panelAt.place}:${id}`;
  if (state.answers[key] === answer) return;
  const action = actionsFor(state, panelAt.profile, panelAt.place).find(a => a.id === id);
  if (!action) return;
  state = apply(state, action, answer, panelAt.place);
  state.answers = { ...state.answers, [key]: answer };
  persist();
  render();
}

init();
