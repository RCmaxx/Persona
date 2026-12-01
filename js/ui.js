import { CONTEXTS, PROFILES, PLACES, STATUS, LINEN, WORK_KIND, WORK_STATUS } from './rules.js';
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
  renderLog();
  placeBubbles();
  if (panelAt) openPanel(panelAt.profile, panelAt.place);
}

function renderDock() {
  $('#dock').innerHTML = PROFILES.map(p =>
    `<div class="slot" data-slot="${p.id}" title="${esc(p.label)}"></div>`
  ).join('');
}

function notes(id) {
  const bits = [];
  if (id === 'lodging') {
    if (state.lodging.recouche) bits.push('Recouche faite');
    if (state.lodging.blanc) bits.push('À blanc fait');
    if (state.lodging.needsControl) bits.push('Contrôle en attente');
    if (state.lodging.inspected && state.lodging.status !== 'a_controler') bits.push('Contrôlé');
    if (state.lodging.linen !== 'ok') bits.push(LINEN[state.lodging.linen]);
    if (state.flags.present) bits.push('Client présent');
  }
  if (id === 'lingerie' && state.lodging.linen !== 'ok') bits.push(LINEN[state.lodging.linen]);
  const w = state.work;
  if (w.status && w.status !== 'closee' && (id === 'lodging' || id === 'technique' || id === 'reception')) {
    bits.push(`${WORK_KIND[w.kind]} ${WORK_STATUS[w.status]}`);
  }
  if (id === 'parking' && state.flags.parked) bits.push('Véhicule présent');
  if (id === 'common' && state.flags.atCommon) bits.push('Client présent');
  if (id === 'reception') {
    if (state.flags.checkedIn && !state.flags.checkedOut) bits.push('Check-in fait');
    if (state.flags.keys && !state.flags.keysReturned) bits.push('Clés remises');
    if (state.flags.paid) bits.push('Paiement ou caution reçu');
    if (state.flags.checkedOut) bits.push('Check-out fait');
    if (state.flags.keysReturned) bits.push('Clés restituées');
  }
  return bits.join(' · ');
}

function renderBoard() {
  $('#board').innerHTML = PLACES.map(p => {
    const name = p.labels[state.context];
    const extra = notes(p.id);
    const lodging = p.id === 'lodging';
    const pill = lodging ? `<span class="pill pill-${state.lodging.status}">${STATUS[state.lodging.status]}</span>` : '';
    return `<article class="place" data-place="${p.id}" data-status="${lodging ? state.lodging.status : ''}">
      <div class="place-h"><h2>${esc(name)}</h2>${pill}</div>
      ${extra ? `<p class="notes">${esc(extra)}</p>` : ''}
    </article>`;
  }).join('');
}

function renderActors() {
  const marks = badges(state);
  $('#actors').innerHTML = PROFILES.map(p => {
    const mark = marks[p.id] ? '<i class="badge" aria-hidden="true"></i>' : '';
    const title = p.id === 'client' ? `${p.label} — ${clientLabel(state)}` : p.label;
    return `<button type="button" class="bubble bubble-${p.id}" data-bubble="${p.id}" title="${esc(title)}" aria-label="${esc(title)}">${mark}<span>${esc(p.short)}</span></button>`;
  }).join('');
  for (const el of $$('.bubble')) {
    el.addEventListener('pointerdown', onDown);
  }
}

function renderLog() {
  const ol = $('#log');
  if (!state.log.length) {
    ol.innerHTML = '<li class="empty">Aucun événement pour le moment.</li>';
    return;
  }
  ol.innerHTML = state.log.map(e => {
    const t = new Date(e.t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return `<li><time>${t}</time> ${esc(e.text)}</li>`;
  }).join('');
}

function fieldRect() { return $('.field').getBoundingClientRect(); }

function centerOf(sel, y = 0.5) {
  const el = $(sel);
  const field = fieldRect();
  const r = el.getBoundingClientRect();
  return { x: r.left - field.left + r.width / 2, y: r.top - field.top + r.height * y };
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
      const c = centerOf(`[data-place="${pos.place}"]`, 0.78);
      const pack = groups[pos.place];
      const i = pack.indexOf(p.id);
      const spread = half * 1.1;
      x = c.x + (i - (pack.length - 1) / 2) * spread;
      y = c.y;
    } else if (pos.x != null && pos.y != null) {
      x = pos.x * field.width;
      y = pos.y * field.height;
    } else {
      const c = centerOf(`[data-slot="${p.id}"]`);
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
  state = apply(state, action, answer);
  state.answers = { ...state.answers, [key]: answer };
  persist();
  render();
}

init();
