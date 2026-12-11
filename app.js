import { createOffice } from './office.js?v=312';
import { renderPortrait } from './characters.js?v=282';

const DEFAULT_AGENTS = [
  { id: 'glia', name: 'Nga bún', role: 'AI Manager · Điều phối công ty', desc: 'Tiếp nhận yêu cầu từ Founder, phân tích mục tiêu, chia nhỏ công việc và tổng hợp kết quả từ các chuyên viên.', accent: '#f1dce4', emoji: '✦' },
  { id: 'mira', name: 'MIRA', role: 'Research · Nghiên cứu thị trường', desc: 'Nghiên cứu khách hàng, xu hướng, đối thủ và cơ hội thị trường. Phân biệt dữ kiện đã xác minh với giả định.', accent: '#e5eee5', emoji: '⌕' },
  { id: 'kai', name: 'KAI', role: 'Product · Sản phẩm & kho', desc: 'Theo dõi danh mục, giá, tồn kho, chất lượng sản phẩm và gợi ý trưng bày. Không tự suy đoán số lượng còn hàng.', accent: '#f4eadb', emoji: '◇' },
  { id: 'lumi', name: 'Manka', role: 'Marketing · Chiến lược', desc: 'Lập kế hoạch marketing, chiến dịch, lịch nội dung và hoạt động New Drop phù hợp nguồn lực Glazeli.', accent: '#f5e4eb', emoji: '☼' },
  { id: 'pip', name: 'Bô la', role: 'Creative Studio · Sáng tạo', desc: 'Viết caption, đề xuất concept hình ảnh, brief chụp ảnh và định hướng sáng tạo.', accent: '#eee8f5', emoji: '✿' },
  { id: 'zen', name: 'chanhh.pphm', role: 'Bán hàng · Chăm sóc khách', desc: 'Phân loại DM/comment, soạn trả lời theo dữ liệu KAI, xin thông tin giao hàng; chuyển Founder ca custom và khiếu nại.', accent: '#fbf1cc', emoji: '☺' },
  { id: 'vera', name: 'Chấu', role: 'Kiểm duyệt · Đối chiếu catalog', desc: 'Đọc bản nháp của PIP, ZEN và video của KINO, đối chiếu catalog và trả PASS/FAIL kèm lý do. Không tự sửa.', accent: '#dcefe9', emoji: '✔' },
  { id: 'kino', name: 'Naasm', role: 'Dựng video · Reel 9:16', desc: 'Chọn và sắp xếp ảnh, xuất kịch bản dựng JSON, dựng reel theo template cố định. Không đổi chữ của PIP.', accent: '#fbe0da', emoji: '▶' },
  { id: 'nova', name: 'NOVA', role: 'Performance · Phân tích dữ liệu', desc: 'Phân tích hiệu quả nội dung và chiến dịch dựa trên dữ liệu được cung cấp; không tự tạo số liệu.', accent: '#e3eff2', emoji: '▥' },
];

let customNames = {};
try { customNames = JSON.parse(localStorage.getItem('glz_agent_names') || '{}') || {}; } catch { customNames = {}; }

const AGENTS = DEFAULT_AGENTS.map(a => ({ ...a, name: customNames[a.id] || a.name }));
const agentName = id => (AGENTS.find(a => a.id === id)?.name || customNames[id] || String(id || '').toUpperCase());

function saveAgentName(id, newName) {
  const clean = String(newName || '').trim();
  const def = DEFAULT_AGENTS.find(a => a.id === id);
  if (!def) return;
  if (!clean || clean.toUpperCase() === def.name.toUpperCase()) {
    delete customNames[id];
    const target = AGENTS.find(a => a.id === id);
    if (target) target.name = def.name;
  } else {
    customNames[id] = clean;
    const target = AGENTS.find(a => a.id === id);
    if (target) target.name = clean;
  }
  try { localStorage.setItem('glz_agent_names', JSON.stringify(customNames)); } catch {}
  office?.setAgentName?.(id, agentName(id));
  renderAgentList();
  paintAgents();
  renderTaskBoard();
  renderApprovals();
  loadTemplates();
  updateSplitHint();
}

const STATUS_VI = { pending: 'Chờ duyệt', blocked: 'Bị chặn', approved: 'Đã duyệt', rejected: 'Đã bỏ', revision: 'Đã gửi sửa', idle: 'Chờ nhiệm vụ', planning: 'Đang suy nghĩ', working: 'Đang xử lý', completed: 'Hoàn thành', failed: 'Có lỗi', queued: 'Đang chờ' };
const ACTIVE = ['queued', 'planning', 'working'];
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"'`]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c]));

async function api(path, opts) {
  const r = await fetch(path, opts);
  let d = {};
  try { d = await r.json(); } catch { /* empty body */ }
  if (!r.ok) {
    const detail = Array.isArray(d.detail) ? d.detail.map(x => x.msg).join('; ') : d.detail;
    throw new Error(detail || d.error || 'HTTP ' + r.status);
  }
  return d;
}

function parseTime(s) { if (!s) return null; const iso = /[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s.replace(' ', 'T') + 'Z'; const d = new Date(iso); return isNaN(d) ? null : d; }
function fmtTime(s) { const d = parseTime(s); return d ? d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '—'; }
const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

/* ------------------------------------------------------------------ state */
let catItems = null, openAp = { n: 0, blocked: 0 };
let office = null, tasks = [], approvals = [], agentInfo = {}, workflows = {}, lastJson = '', lastAp = '', online = null, mode = 'demo';
const openCards = new Set();
const portraits = {};
const agentState = {};
const flash = {};
const prevSub = new Map(), prevTask = new Map();
let firstLoad = true, selected = null;

/* ------------------------------------------------------------------ derive each agent's status from the task list */
function deriveStates() {
  const now = Date.now();
  const st = Object.fromEntries(AGENTS.map(a => [a.id, { status: 'idle', since: null }]));
  const bump = (id, status, since) => { const order = { idle: 0, planning: 1, working: 2 }; if (order[status] >= order[st[id].status]) st[id] = { status, since }; };
  for (const t of tasks.filter(t => ACTIVE.includes(t.status))) {
    const t0 = parseTime(t.started_at) || parseTime(t.created_at);
    bump('glia', t.status === 'working' ? 'working' : 'planning', t0);
    if (t.status !== 'working' && t.agent_hint && st[t.agent_hint]) bump(t.agent_hint, 'planning', t0);
    for (const s of t.subtasks || []) if (s.status === 'working' || s.status === 'queued') bump(s.agent_id, 'working', parseTime(s.started_at) || t0);
  }
  for (const t of tasks) {
    const pt = prevTask.get(t.id);
    const justFinished = !firstLoad && (pt === undefined ? t.status === 'completed' : ACTIVE.includes(pt) && !ACTIVE.includes(t.status));
    if (justFinished) flash.glia = { status: t.status === 'failed' ? 'failed' : 'completed', until: now + 5000 };
    if (justFinished && (t.status === 'completed' || t.status === 'failed')) notifyTaskDone(t);
    prevTask.set(t.id, t.status);
    for (const s of t.subtasks || []) {
      const ps = prevSub.get(s.id);
      if (!firstLoad && ps !== s.status && (s.status === 'completed' || s.status === 'failed')) flash[s.agent_id] = { status: s.status, until: now + 5000 };
      prevSub.set(s.id, s.status);
    }
  }
  for (const a of AGENTS) {
    const f = flash[a.id];
    if (st[a.id].status === 'idle' && f && f.until > now) st[a.id] = { status: f.status, since: null };
    agentState[a.id] = st[a.id];
  }
}
function paintAgents() {
  const now = Date.now();
  for (const a of AGENTS) {
    const { status, since } = agentState[a.id] || { status: 'idle' };
    const timer = status === 'working' && since ? mmss(now - since) : '';
    office?.setAgentState(a.id, status, timer);
    const el = document.querySelector(`.agent[data-id="${a.id}"] .agentstate`);
    if (el) { el.className = 'agentstate s-' + status; el.innerHTML = '<span class="sdot"></span>' + STATUS_VI[status] + (timer ? ' <span class="timer">' + timer + '</span>' : ''); }
  }
  if (selected) $('mState').textContent = STATUS_VI[(agentState[selected] || {}).status || 'idle'];
}

/* ------------------------------------------------------------------ rendering */
function renderAgentList() {
  $('agentList').innerHTML = AGENTS.map(a => `<button class="agent ${selected === a.id ? 'active' : ''}" data-id="${a.id}"><span class="avatar" style="background:${a.accent}">${portraits[a.id] ? `<img src="${portraits[a.id]}" alt="${esc(a.name)}">` : a.emoji}</span><span style="flex:1;min-width:0"><div class="agent-head-row"><b>${esc(a.name)}</b><span class="agent-edit-icon" data-edit="${a.id}" title="Đổi tên nhân vật">✎</span></div><small>${esc(a.role)}</small><div class="agentstate s-idle"><span class="sdot"></span>${STATUS_VI.idle}</div></span></button>`).join('');
  document.querySelectorAll('.agent').forEach(b => b.addEventListener('click', e => {
    const editBtn = e.target.closest('.agent-edit-icon');
    openAgent(b.dataset.id, Boolean(editBtn));
  }));
}
function statusClass(s) { return 'st-' + s; }
const taskPct = t => { const subs = t.subtasks || [], done = subs.filter(x => x.status === 'completed').length; return subs.length ? Math.round(done / subs.length * 100) : (t.status === 'completed' ? 100 : 0); };
function taskCardsHtml(list, openSet) {
  return list.map(t => {
    const subs = t.subtasks || [], done = subs.filter(x => x.status === 'completed').length;
    const pct = subs.length ? Math.round(done / subs.length * 100) : (t.status === 'completed' ? 100 : 0);
    const dur = t.duration_seconds != null ? t.duration_seconds + ' giây' : (ACTIVE.includes(t.status) ? 'Đang xử lý' : '—');
    const people = subs.map(x => {
      const body = x.output || x.error;
      return `<div><b>${esc(agentName(x.agent_id))}</b> · <span class="${statusClass(x.status)}">${esc(STATUS_VI[x.status] || x.status)}</span>${x.duration_seconds != null ? ' · ' + esc(x.duration_seconds) + ' giây' : ''}${body ? `<details class="sub-out"><summary>${x.error ? 'Xem lỗi' : 'Xem kết quả'}</summary><pre>${esc(body)}</pre></details>` : ''}</div>`;
    }).join('') || `<div>${esc(agentName('glia'))} · ${esc(STATUS_VI[t.status] || t.status)}</div>`;
    const final = t.final_output || t.error;
    return `<details class="task-card" data-id="${t.id}" ${openSet.has(t.id) ? 'open' : ''}><summary><b>#${t.id} · ${esc(t.title || 'Nhiệm vụ Glazeli')}</b><div class="task-meta"><span class="${statusClass(t.status)}">${esc(STATUS_VI[t.status] || t.status)}</span> · ${esc(dur)}${t.workflow ? ` · <span class="wf">${esc((workflows[t.workflow] || {}).label || t.workflow.replace('agent:', 'Giao thẳng '))}</span>` : ''}</div><div class="progress"><i style="width:${pct}%"></i></div><div class="task-meta">${pct}% agent hoàn thành · ${subs.length} agent</div></summary><div class="task-detail">${people}${final ? `<div><b>${t.error && !t.final_output ? 'Lỗi' : 'Kết quả tổng hợp'}</b><pre>${esc(final)}</pre><button class="copy" data-copy="${t.id}">Sao chép</button></div>` : ''}</div></details>`;
  }).join('');
}
function bindTaskCards(host, openSet) {
  host.querySelectorAll('details.task-card').forEach(d => d.addEventListener('toggle', () => { const id = Number(d.dataset.id); d.open ? openSet.add(id) : openSet.delete(id); }));
  host.querySelectorAll('button.copy').forEach(b => b.addEventListener('click', async () => {
    const t = tasks.find(x => x.id === Number(b.dataset.copy));
    try { await navigator.clipboard.writeText(t.final_output || t.error || ''); b.textContent = 'Đã sao chép ✓'; } catch { b.textContent = 'Không sao chép được'; }
  }));
}
function renderTaskBoard() {
  const host = $('taskBoard');
  if (!tasks.length) host.innerHTML = '<div class="muted">Chưa có công việc. Giao nhiệm vụ đầu tiên ở Founder Desk nhé.</div>';
  else { host.innerHTML = taskCardsHtml(tasks.slice(0, 8), openCards); bindTaskCards(host, openCards); }
  renderHud();
}

/* ------------------------------------------------------------------ floating Task HUD: draggable & resizable */
const hudOpen = new Set();
let hudCollapsed = false, soundOn = true, hudLast = null;
try { hudCollapsed = localStorage.getItem('glz_hud_collapsed') === '1'; soundOn = localStorage.getItem('glz_sound') !== '0'; } catch {}

function applySavedHudGeometry() {
  const hud = $('taskHud');
  if (!hud) return;
  try {
    const geom = JSON.parse(localStorage.getItem('glz_hud_geom') || 'null');
    if (!geom) return;
    if (typeof geom.left === 'number' && typeof geom.top === 'number') {
      hud.classList.add('custom-pos');
      hud.style.left = geom.left + 'px';
      hud.style.top = geom.top + 'px';
      hud.style.bottom = 'auto';
    }
    if (typeof geom.width === 'number') {
      hud.style.width = geom.width + 'px';
    }
    if (typeof geom.height === 'number') {
      hud.classList.add('custom-size');
      hud.style.height = geom.height + 'px';
    }
    clampHudIntoStage();
  } catch {}
}

function saveHudGeometry() {
  const hud = $('taskHud');
  const stage = hud?.parentElement;
  if (!hud || !stage) return;
  const sRect = stage.getBoundingClientRect();
  const hRect = hud.getBoundingClientRect();
  const geom = {
    left: hud.classList.contains('custom-pos') ? Math.round(hRect.left - sRect.left) : null,
    top: hud.classList.contains('custom-pos') ? Math.round(hRect.top - sRect.top) : null,
    width: Math.round(hRect.width),
    height: hud.classList.contains('custom-size') && !hudCollapsed ? Math.round(hRect.height) : null,
  };
  try {
    const prev = JSON.parse(localStorage.getItem('glz_hud_geom') || '{}');
    if (geom.height === null && prev.height) geom.height = prev.height;
    localStorage.setItem('glz_hud_geom', JSON.stringify(geom));
  } catch {}
}

function clampHudIntoStage() {
  const hud = $('taskHud');
  const stage = hud?.parentElement;
  if (!hud || !stage) return;
  const sw = stage.clientWidth, sh = stage.clientHeight;
  if (!sw || !sh) return;
  const maxW = Math.max(290, sw - 20);
  const maxH = Math.max(46, sh - 20);
  if (hud.offsetWidth > maxW) hud.style.width = maxW + 'px';
  if (!hudCollapsed && hud.classList.contains('custom-size') && hud.offsetHeight > maxH) {
    hud.style.height = maxH + 'px';
  }
  if (hud.classList.contains('custom-pos')) {
    let left = parseFloat(hud.style.left) || 10;
    let top = parseFloat(hud.style.top) || 10;
    left = Math.max(10, Math.min(sw - hud.offsetWidth - 10, left));
    top = Math.max(10, Math.min(sh - hud.offsetHeight - 10, top));
    hud.style.left = left + 'px';
    hud.style.top = top + 'px';
  }
}

function resetHudGeometry() {
  const hud = $('taskHud');
  if (!hud) return;
  hud.classList.remove('custom-pos', 'custom-size');
  hud.style.left = '';
  hud.style.top = '';
  hud.style.bottom = '';
  hud.style.width = '';
  hud.style.height = '';
  try { localStorage.removeItem('glz_hud_geom'); } catch {}
}

function initHudDragAndResize() {
  const hud = $('taskHud'), bar = $('hudBar'), resizer = $('hudResizer');
  const stage = hud?.parentElement;
  if (!hud || !bar || !resizer || !stage) return;

  let dragState = null;
  let justDragged = false;

  bar.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('button')) return;
    const sRect = stage.getBoundingClientRect();
    const hRect = hud.getBoundingClientRect();
    dragState = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origLeft: hRect.left - sRect.left,
      origTop: hRect.top - sRect.top,
      moved: false,
    };
    bar.setPointerCapture(e.pointerId);
  });

  bar.addEventListener('pointermove', e => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (!dragState.moved && Math.hypot(dx, dy) < 4) return;
    dragState.moved = true;
    hud.classList.add('custom-pos');
    hud.style.bottom = 'auto';
    const maxL = Math.max(10, stage.clientWidth - hud.offsetWidth - 10);
    const maxT = Math.max(10, stage.clientHeight - hud.offsetHeight - 10);
    hud.style.left = Math.max(10, Math.min(maxL, dragState.origLeft + dx)) + 'px';
    hud.style.top = Math.max(10, Math.min(maxT, dragState.origTop + dy)) + 'px';
  });

  const endDrag = e => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    if (dragState.moved) {
      justDragged = true;
      setTimeout(() => { justDragged = false; }, 60);
      saveHudGeometry();
    }
    try { bar.releasePointerCapture(e.pointerId); } catch {}
    dragState = null;
  };
  bar.addEventListener('pointerup', endDrag);
  bar.addEventListener('pointercancel', endDrag);

  bar.addEventListener('click', e => {
    if (justDragged) return;
    if (e.target.closest('#hudSound') || e.target.closest('#hudResetPos')) return;
    setHudCollapsed(!hudCollapsed);
  });

  let resizeState = null;
  resizer.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const sRect = stage.getBoundingClientRect();
    const hRect = hud.getBoundingClientRect();
    if (!hud.classList.contains('custom-pos')) {
      hud.classList.add('custom-pos');
      hud.style.left = (hRect.left - sRect.left) + 'px';
      hud.style.top = (hRect.top - sRect.top) + 'px';
      hud.style.bottom = 'auto';
    }
    hud.classList.add('custom-size');
    resizeState = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origW: hRect.width,
      origH: hRect.height,
      left: hRect.left - sRect.left,
      top: hRect.top - sRect.top,
    };
    resizer.setPointerCapture(e.pointerId);
  });

  resizer.addEventListener('pointermove', e => {
    if (!resizeState || e.pointerId !== resizeState.pointerId) return;
    const maxW = Math.max(290, stage.clientWidth - resizeState.left - 10);
    const maxH = Math.max(110, stage.clientHeight - resizeState.top - 10);
    const nextW = Math.max(290, Math.min(maxW, resizeState.origW + (e.clientX - resizeState.startX)));
    const nextH = Math.max(110, Math.min(maxH, resizeState.origH + (e.clientY - resizeState.startY)));
    hud.style.width = nextW + 'px';
    hud.style.height = nextH + 'px';
  });

  const endResize = e => {
    if (!resizeState || e.pointerId !== resizeState.pointerId) return;
    saveHudGeometry();
    try { resizer.releasePointerCapture(e.pointerId); } catch {}
    resizeState = null;
  };
  resizer.addEventListener('pointerup', endResize);
  resizer.addEventListener('pointercancel', endResize);

  $('hudResetPos')?.addEventListener('click', e => {
    e.stopPropagation();
    resetHudGeometry();
  });

  window.addEventListener('resize', clampHudIntoStage);
  applySavedHudGeometry();
}

function setHudCollapsed(v, persist = true) {
  hudCollapsed = v;
  const hud = $('taskHud'); if (!hud) return;
  hud.dataset.collapsed = String(v); $('hudBar').setAttribute('aria-expanded', String(!v));
  if (!v) hudLast = null;
  if (persist) { try { localStorage.setItem('glz_hud_collapsed', v ? '1' : '0'); } catch {} }
  renderHud();
  requestAnimationFrame(clampHudIntoStage);
}
function renderHud() {
  const hud = $('taskHud'); if (!hud) return;
  const active = tasks.filter(t => ACTIVE.includes(t.status));
  const done = tasks.filter(t => t.status === 'completed').length, failed = tasks.filter(t => t.status === 'failed').length;
  if (active.length) hudLast = null;
  hud.dataset.collapsed = String(hudCollapsed);
  hud.classList.toggle('active', active.length > 0);
  hud.classList.toggle('done', !active.length && !!hudLast && hudLast.ok);
  hud.classList.toggle('fail', !active.length && !!hudLast && !hudLast.ok);
  let sum;
  if (active.length) sum = '⏳ ' + active.length + ' đang chạy' + (done ? ' · ' + done + ' xong' : '') + (failed ? ' · ' + failed + ' lỗi' : '');
  else if (hudLast) sum = (hudLast.ok ? '✅ Task #' + hudLast.id + ' đã hoàn thành' : '⚠️ Task #' + hudLast.id + ' gặp lỗi') + (hudCollapsed ? ' — bấm để xem' : '');
  else if (tasks.length) sum = done + ' hoàn thành' + (failed ? ' · ' + failed + ' lỗi' : '');
  else sum = 'Chưa có công việc';
  $('hudSum').textContent = sum;
  $('hudProg').style.width = active.length ? Math.max(8, Math.round(active.reduce((n, t) => n + taskPct(t), 0) / active.length)) + '%' : '0';
  $('hudSound').textContent = soundOn ? '🔔' : '🔕';
  const body = $('hudBody'), keep = body.scrollTop;
  const list = [...active, ...tasks.filter(t => !ACTIVE.includes(t.status))].slice(0, 5);
  body.innerHTML = list.length ? taskCardsHtml(list, hudOpen) : '<div class="muted" style="padding:12px 4px">Chưa có công việc. Giao nhiệm vụ ở Founder Desk nhé.</div>';
  bindTaskCards(body, hudOpen); body.scrollTop = keep;
}
let audioCtx = null;
function unlockAudio() { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch {} }
function chime(ok) {
  if (!soundOn || !audioCtx) return;
  try {
    const t0 = audioCtx.currentTime;
    (ok ? [660, 880, 1175] : [330, 247]).forEach((f, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain(), at = t0 + i * 0.12;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(0.08, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.42);
      o.connect(g).connect(audioCtx.destination); o.start(at); o.stop(at + 0.45);
    });
  } catch {}
}
const baseTitle = document.title;
document.addEventListener('visibilitychange', () => { if (!document.hidden) document.title = baseTitle; });
function showToast(t, ok) {
  const wrap = $('toasts'); if (!wrap) return;
  const el = document.createElement('div'); el.className = 'toast' + (ok ? '' : ' fail');
  el.innerHTML = `<span style="font-size:20px">${ok ? '✅' : '⚠️'}</span><div class="tx"><b>${ok ? 'Hoàn thành' : 'Gặp lỗi'} · Task #${t.id}</b><span>${esc(t.title || 'Nhiệm vụ Glazeli')}${t.duration_seconds != null ? ' · ' + esc(t.duration_seconds) + ' giây' : ''}</span></div><button data-act="view">Xem kết quả</button><button class="x" data-act="x" aria-label="Đóng">✕</button>`;
  el.querySelector('[data-act="x"]').addEventListener('click', () => el.remove());
  el.querySelector('[data-act="view"]').addEventListener('click', () => {
    hudOpen.add(t.id); setHudCollapsed(false, false); el.remove();
    setTimeout(() => $('hudBody').querySelector(`details.task-card[data-id="${t.id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
  });
  wrap.appendChild(el);
  while (wrap.children.length > 3) wrap.firstChild.remove();
  if (ok) setTimeout(() => el.remove(), 12000);
}
function notifyTaskDone(t) {
  const ok = t.status !== 'failed';
  if (!hudLast || t.id >= hudLast.id) hudLast = { ok, id: t.id };
  openCards.add(t.id);
  showToast(t, ok); chime(ok); renderHud();
  const hud = $('taskHud'); hud.classList.remove('flash'); void hud.offsetWidth; hud.classList.add('flash'); setTimeout(() => hud.classList.remove('flash'), 3200);
  if (document.hidden) {
    document.title = (ok ? '✅ ' : '⚠️ ') + 'Task #' + t.id + ' · ' + baseTitle;
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification((ok ? 'Hoàn thành · Task #' : 'Gặp lỗi · Task #') + t.id, { body: t.title || 'Nhiệm vụ Glazeli' }); } catch {}
  }
}
$('hudBar').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) { e.preventDefault(); setHudCollapsed(!hudCollapsed); } });
$('hudSound').addEventListener('click', () => { soundOn = !soundOn; try { localStorage.setItem('glz_sound', soundOn ? '1' : '0'); } catch {} unlockAudio(); if (soundOn) chime(true); renderHud(); });
addEventListener('pointerdown', unlockAudio, { once: true });
function renderHistory() {
  $('history').innerHTML = tasks.length ? tasks.slice(0, 5).map(t => `<div class="history-item"><b>#${t.id} · ${esc(t.title)}</b><div class="muted"><span class="${statusClass(t.status)}">${esc(STATUS_VI[t.status] || t.status)}</span> · ${esc(fmtTime(t.created_at))}</div></div>`).join('') : 'Chưa có nhiệm vụ nào.';
}
function setOnline(ok, health) {
  online = ok;
  if (health) {
    mode = health.mode;
    $('modePill').textContent = health.demo_mode ? 'DEMO MODE · KHÔNG TỐN API' : 'LIVE AI MODE';
    $('demoNote').style.display = health.demo_mode ? '' : 'none';
    $('serverState').innerHTML = '<i class="dot" style="background:#6eaa7d"></i>Backend online · ' + (health.demo_mode ? 'Demo Mode · Không dùng API credit' : (health.api_key_configured ? 'AI thật · API đã cấu hình' : 'Cần cấu hình API key'));
  } else if (!ok) {
    $('serverState').innerHTML = '<i class="dot" style="background:#cc9871"></i>Backend offline · đang thử kết nối lại…';
  }
}

/* ------------------------------------------------------------------ polling */
let timer = null;
async function refresh() {
  try {
    const data = await api('/api/tasks?limit=12&include_subtasks=true');
    if (online !== true) { try { setOnline(true, await api('/api/health')); } catch { setOnline(true); } }
    const json = JSON.stringify(data);
    tasks = data;
    try { approvals = await api('/api/approvals'); const j = JSON.stringify(approvals); if (j !== lastAp) { lastAp = j; renderApprovals(); } } catch {}
    deriveStates();
    if (json !== lastJson) { lastJson = json; renderTaskBoard(); renderHistory(); if (selected && $('modal').style.display === 'flex') loadProfile(selected); }
    firstLoad = false;
  } catch (e) {
    if (online !== false) setOnline(false);
  }
  paintAgents();
  clearTimeout(timer);
  const busy = tasks.some(t => ACTIVE.includes(t.status)) || Object.values(flash).some(f => f.until > Date.now());
  timer = setTimeout(refresh, online === false ? 4000 : busy ? 900 : 4000);
}

/* ------------------------------------------------------------------ agent profile & inline rename */
function showRenameEditor(show) {
  const a = AGENTS.find(x => x.id === selected);
  if (!a) return;
  $('mRenameBox').style.display = show ? 'flex' : 'none';
  $('mRenameBtn').style.display = show ? 'none' : '';
  if (show) {
    $('mRenameInput').value = a.name;
    $('mRenameInput').focus();
    $('mRenameInput').select();
  }
}

function commitRename() {
  if (!selected) return;
  saveAgentName(selected, $('mRenameInput').value);
  const a = AGENTS.find(x => x.id === selected);
  if (a) $('mName').textContent = a.name;
  showRenameEditor(false);
}

$('mRenameBtn')?.addEventListener('click', () => showRenameEditor(true));
$('mRenameSave')?.addEventListener('click', commitRename);
$('mRenameCancel')?.addEventListener('click', () => showRenameEditor(false));
$('mRenameInput')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); commitRename(); }
  else if (e.key === 'Escape') { e.stopPropagation(); showRenameEditor(false); }
});

async function openAgent(id, startEditing = false) {
  const a = AGENTS.find(x => x.id === id); if (!a) return;
  selected = id;
  document.querySelectorAll('.agent').forEach(x => x.classList.toggle('active', x.dataset.id === id));
  $('mName').textContent = a.name; $('mRole').textContent = a.desc;
  const def = DEFAULT_AGENTS.find(x => x.id === id);
  $('mTags').innerHTML = `<span class="tag">${esc(a.role)}</span><span class="tag">Mã hệ thống: ${esc(def.name)}</span>`;
  $('mPortrait').src = portraits[id] || ''; $('mPortrait').style.display = portraits[id] ? '' : 'none';
  const info = agentInfo[id];
  $('mPerms').innerHTML = info ? permHtml(info) : '';
  $('mCount').textContent = '…'; $('mCurrent').textContent = 'Đang tải nhiệm vụ...'; $('mHistory').textContent = 'Đang tải lịch sử...';
  $('modal').style.display = 'flex';
  showRenameEditor(startEditing);
  paintAgents();
  loadProfile(id);
}
async function loadProfile(id) {
  try {
    const d = await api('/api/agents/' + id + '/activity?limit=6');
    if (selected !== id) return;
    $('mCount').textContent = d.total;
    const live = (agentState[id] || {}).status;
    const running = d.items.find(i => ACTIVE.includes(i.status));
    $('mCurrent').textContent = running ? 'Đang tham gia: ' + running.task_title + ' · ' + STATUS_VI[running.status]
      : (id === 'glia' && live !== 'idle') ? 'Đang điều phối nhiệm vụ.' : 'Hiện không có nhiệm vụ đang xử lý.';
    $('mHistory').innerHTML = d.items.map(i => `<div class="profile-history"><b>#${i.task_id} · ${esc(i.task_title)}</b><div class="muted"><span class="${statusClass(i.status)}">${esc(STATUS_VI[i.status] || i.status)}</span> · ${i.duration_seconds != null ? esc(i.duration_seconds) + ' giây' : 'Chưa có thời lượng'} · ${esc(fmtTime(i.created_at))}</div></div>`).join('') || '<div class="muted">Agent chưa có lịch sử công việc.</div>';
  } catch (e) {
    $('mCurrent').textContent = 'Không tải được dữ liệu: ' + e.message; $('mHistory').textContent = 'Hãy kiểm tra backend.';
  }
}
function permHtml(info) {
  const p = info.permissions, chip = (ok, t) => `<span class="perm ${ok ? '' : 'no'}">${ok ? '✓' : '✗'} ${t}</span>`;
  return chip(true, p.read_catalog === 'all' ? 'Đọc toàn bộ catalog' : 'Chỉ đọc mục verified') + chip(p.write_catalog, 'Ghi catalog') + chip(p.send_external, 'Gửi ra ngoài')
    + '<ul class="mustnot">' + info.must_not.map(x => '<li>Không: ' + esc(x) + '</li>').join('') + '</ul>';
}
function closeAgent() { $('modal').style.display = 'none'; selected = null; document.querySelectorAll('.agent').forEach(x => x.classList.remove('active')); }
$('mClose').addEventListener('click', closeAgent);
$('modal').addEventListener('click', e => { if (e.target === $('modal')) closeAgent(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && $('modal').style.display === 'flex') closeAgent(); });

/* ------------------------------------------------------------------ Founder Desk: supports both default & renamed agent prefixes */
const MARK = /^(?:\d+[.)、]|[-*•])\s+/;
function resolveAgentPrefix(line) {
  const m = line.match(/^([^\s:：]{1,24})\s*[:：]\s*/);
  if (!m) return null;
  const token = m[1].trim().toLowerCase();
  const hit = AGENTS.find(a => a.id === token || a.name.toLowerCase() === token);
  if (!hit) return null;
  return { id: hit.id === 'glia' ? null : hit.id, rest: line.slice(m[0].length) };
}

export function parseRequests(text) {
  const raw = text.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const single = [{ request: text.trim(), agent: null }];
  if (raw.length < 2) {
    const m = raw[0] ? resolveAgentPrefix(raw[0]) : null;
    return m ? [{ request: m.rest.trim(), agent: m.id }] : single;
  }
  if (!raw.every(l => MARK.test(l) || resolveAgentPrefix(l))) return single;
  return raw.map(line => {
    let l = line.replace(MARK, '');
    const m = resolveAgentPrefix(l);
    let agent = null;
    if (m) { l = m.rest; agent = m.id; }
    return { request: l.trim(), agent };
  }).filter(x => x.request.length >= 5);
}
function updateSplitHint() {
  const text = $('request').value.trim(), hint = $('splitHint');
  if (!text) { hint.textContent = ''; return; }
  const parts = parseRequests(text);
  const lines = text.split(/\r?\n/).filter(l => l.trim()).length;
  if (parts.length > 1) hint.innerHTML = '➜ Sẽ tạo <b>' + parts.length + ' task riêng</b>: ' + parts.map(p => esc(agentName(p.agent || 'glia'))).join(' · ');
  else if (lines > 1) hint.textContent = '➜ 1 task phối hợp. (Muốn tách riêng: mỗi dòng cần có tiền tố tên agent hoặc số 1. 2.)';
  else hint.innerHTML = parts[0].agent ? '➜ 1 task giao thẳng cho <b>' + esc(agentName(parts[0].agent)) + '</b>' : '➜ 1 task · ' + esc(agentName('glia')) + ' tự chọn agent phù hợp';
}
let warnedPlaceholders = false;
async function runTask() {
  const text = $('request').value.trim(), btn = $('run'), out = $('taskResult');
  if (text.length < 5) { out.textContent = 'Cậu nhập yêu cầu cụ thể hơn nhé.'; return; }
  const left = text.match(/\[[^\]\n]+\]/g);
  if (left && !warnedPlaceholders) { warnedPlaceholders = true; out.textContent = 'Còn ' + left.length + ' chỗ [..] chưa điền (' + left.slice(0, 3).join(', ') + '). Điền xong hoặc bấm “Giao nhiệm vụ” lần nữa để gửi nguyên văn.'; return; }
  warnedPlaceholders = false;
  const requests = parseRequests(text);
  if (!requests.length) { out.textContent = 'Cậu nhập từng yêu cầu rõ hơn nhé (mỗi yêu cầu ≥ 5 ký tự).'; return; }
  unlockAudio(); try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch {}
  btn.disabled = true;
  out.textContent = requests.length > 1 ? agentName('glia') + ' đang tạo ' + requests.length + ' nhiệm vụ độc lập...' : agentName('glia') + ' đang tiếp nhận yêu cầu...';
  try {
    const created = [];
    for (const item of requests) {
      created.push(await api('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item.agent ? item : { request: item.request }) }));
    }
    created.forEach(t => openCards.add(t.id));
    setHudCollapsed(false, false);
    out.innerHTML = '<b>Đã tạo ' + created.map(t => '#' + t.id).join(', ') + '</b> — theo dõi ở thanh Task giữa màn hình (có thông báo khi xong).';
    $('request').value = ''; updateSplitHint();
    await refresh();
  } catch (e) {
    out.textContent = 'Chưa chạy được nhiệm vụ: ' + e.message;
  } finally { btn.disabled = false; }
}
$('run').addEventListener('click', runTask);
$('request').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); runTask(); } });
$('request').addEventListener('input', () => { warnedPlaceholders = false; updateSplitHint(); });

/* ------------------------------------------------------------------ suggested tasks */
async function loadTemplates() {
  try {
    const d = await api('/api/task-templates');
    const total = d.groups.reduce((n, g) => n + g.tasks.length, 0);
    $('tplCount').textContent = '· ' + total + ' mẫu';
    $('tplList').innerHTML = d.groups.map(g => `<div class="tpl-group">${esc(g.icon)} ${esc(g.name)}</div><div class="chips">${g.tasks.map(t => `<button class="chip" data-g="${esc(g.id)}" data-t="${esc(t.id)}" title="${esc(t.why)}"><b>${esc(agentName(t.agent || 'glia'))}</b>${esc(t.label)}</button>`).join('')}</div>`).join('');
    $('tplList').querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => {
      const t = d.groups.find(g => g.id === c.dataset.g).tasks.find(x => x.id === c.dataset.t);
      const line = agentName(t.agent || 'glia') + ': ' + t.request;
      const ta = $('request'), cur = ta.value.replace(/\s+$/, '');
      const start = cur ? cur.length + 1 : 0;
      ta.value = cur ? cur + '\n' + line : line;
      const ph = line.indexOf('[');
      ta.focus();
      if (ph >= 0) { const s = start + ph, e = start + line.indexOf(']', ph) + 1; ta.setSelectionRange(s, e); }
      warnedPlaceholders = false; updateSplitHint();
    }));
  } catch (e) { $('tplList').textContent = 'Không tải được task gợi ý: ' + e.message; }
}

/* ------------------------------------------------------------------ approvals */
function renderApprovals() {
  const open = approvals.filter(a => a.status === 'pending' || a.status === 'blocked');
  $('apCount').textContent = open.length;
  openAp = { n: open.length, blocked: open.filter(a => a.vera_verdict !== 'PASS').length };
  office?.setApprovals?.(openAp.n, openAp.blocked);
  $('approvals').innerHTML = open.length ? open.map(a => `<div class="ap-card ${a.status}" data-id="${a.id}"><b>#${a.id} · ${esc(agentName(a.author_agent))}</b> · task #${a.task_id}<span class="verdict ${a.vera_verdict}">${esc(agentName('vera'))} ${esc(a.vera_verdict)}</span>
    <details class="sub-out"><summary>Xem nội dung &amp; ý kiến ${esc(agentName('vera'))}</summary><pre>${esc(a.content)}</pre><pre>${esc(a.vera_notes || '')}</pre></details>
    <div class="ap-actions">${a.vera_verdict === 'PASS' ? '<button class="btn-ok" data-d="approve">Duyệt</button>' : ''}<button class="btn-edit" data-d="revise">Sửa</button><button class="btn-no" data-d="reject">Bỏ</button></div></div>`).join('') : 'Không có mục nào chờ duyệt.';
  $('approvals').querySelectorAll('.ap-actions button').forEach(b => b.addEventListener('click', async () => {
    const id = b.closest('.ap-card').dataset.id, decision = b.dataset.d;
    let note = null;
    if (decision === 'revise') { note = prompt('Ghi chú gửi lại người viết:', ''); if (note === null) return; }
    try { const r = await api('/api/approvals/' + id + '/decision', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decision, note }) }); if (r.note) $('taskResult').textContent = r.note; await refresh(); }
    catch (e) { $('taskResult').textContent = 'Không xử lý được: ' + e.message; }
  }));
}

/* ------------------------------------------------------------------ catalog */
async function loadCatalog() {
  try {
    const [items, props] = await Promise.all([api('/api/catalog'), api('/api/catalog/proposals?status=needs_verification')]);
    const ver = items.filter(i => i.status === 'verified').length;
    $('catCount').textContent = ver + '/' + items.length + ' verified';
    catItems = items; office?.setCatalog?.(items);
    $('catProposals').innerHTML = props.length ? '<div class="tpl-group">Đề xuất ' + esc(agentName('mira')) + ' đã qua ' + esc(agentName('kai')) + ' — chờ bạn xác nhận</div>' + props.map(p => `<div class="prop"><b>${esc(p.product_key)}</b> · ${esc(p.field)} = <b>${esc(p.value)}</b> (${esc(p.confidence)})<br><a href="${esc(p.source_url)}" target="_blank" rel="noopener">nguồn</a> “${esc(p.quote)}”<br><button class="copy" data-p="${esc(p.id)}">Xác nhận</button></div>`).join('') : '';
    $('catProposals').querySelectorAll('button[data-p]').forEach(b => b.addEventListener('click', async () => { try { await api('/api/catalog/proposals/' + b.dataset.p + '/founder-confirm', { method: 'POST' }); } catch (e) { alert(e.message); } loadCatalog(); }));
    $('catList').innerHTML = '<div class="cat-list">' + items.map(i => `<div class="cat-row ${i.status === 'verified' ? 'verified' : ''}"><span><b>${esc(i.product_name)}</b><br>${esc(i.batch)} · ${esc(i.status)}</span><button data-k="${esc(i.key)}" data-s="${i.status === 'verified' ? 'needs_verification' : 'verified'}">${i.status === 'verified' ? 'Bỏ verified' : 'Xác nhận ✓'}</button></div>`).join('') + '</div>';
    $('catList').querySelectorAll('button[data-k]').forEach(b => b.addEventListener('click', async () => { await api('/api/catalog/items/status?key=' + encodeURIComponent(b.dataset.k), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ actor: 'founder', status: b.dataset.s }) }); loadCatalog(); }));
  } catch (e) { $('catList').textContent = 'Không tải được catalog: ' + e.message; }
}

/* ------------------------------------------------------------------ 3D objects → side panel */
function flashSection(el) {
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  setTimeout(() => el.classList.remove('flash'), 1800);
}
function onOfficeAction(action) {
  if (action === 'approvals') flashSection(document.querySelector('.approvals-section'));
  else if (action === 'catalog') { const box = $('catBox'); if (box) box.open = true; flashSection(box?.closest('.section')); }
}

/* ------------------------------------------------------------------ boot */
initHudDragAndResize();
renderAgentList();
api('/api/agents').then(l => { l.forEach(a => (agentInfo[a.id] = a)); }).catch(() => {});
api('/api/workflows').then(w => { workflows = w; renderTaskBoard(); }).catch(() => {});
refresh();
loadTemplates();
loadCatalog();
setInterval(paintAgents, 1000);
try {
  office = createOffice($('scene'), { onPick: openAgent, onAction: onOfficeAction });
  office.setApprovals?.(openAp.n, openAp.blocked);
  if (catItems) office.setCatalog?.(catItems);
  if (location.search.includes('debug')) window.__office = office;
  for (const a of AGENTS) office?.setAgentName?.(a.id, a.name);
  paintAgents();
  try { AGENTS.forEach(a => { portraits[a.id] = renderPortrait(a.id, 168); }); renderAgentList(); paintAgents(); } catch (e) { console.warn('Portraits unavailable:', e); }
} catch (err) {
  console.error('3D scene failed:', err);
  $('scene').innerHTML = '<div style="position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center;color:#514750"><div><b>Chưa tải được không gian 3D</b><p style="max-width:420px">Trình duyệt chưa bật WebGL hoặc tải thư viện lỗi. Các chức năng giao việc vẫn hoạt động bình thường.</p><small>' + esc(err.message || err) + '</small></div></div>';
}

/* ------------------------------------------------------------------ Character login & live multiplayer sync */
let currentPlayer = null;
let officeWs = null;
let lastMoveSentAt = 0;

function connectOfficeWs() {
  try {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    officeWs = new WebSocket(`${proto}//${location.host}/ws/office`);
    officeWs.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'move') office.applyRemoteMove?.(msg.agent_id, msg.x, msg.z, msg.rotY, msg.pose);
        if (msg.type === 'say') office.applyRemoteSay?.(msg.agent_id, msg.text);
      } catch {}
    };
    officeWs.onclose = () => { setTimeout(connectOfficeWs, 4000); };
  } catch {}
}
AGENTS.forEach(a => office.setAgentName?.(a.id, a.name));
connectOfficeWs();

function sendMoveWs(agentId, x, z, rotY, pose) {
  const now = performance.now();
  if (now - lastMoveSentAt < 65) return;
  lastMoveSentAt = now;
  if (officeWs?.readyState === 1) {
    officeWs.send(JSON.stringify({ type: 'move', agent_id: agentId, x, z, rotY, pose }));
  }
}

function setLoggedInPlayer(player) {
  currentPlayer = player;
  const btn = $('authBtn'), chatBar = $('chatBar'), chatWho = $('chatWho');
  if (player) {
    btn.textContent = `✦ ${player.display_name} (Đổi nick)`;
    btn.classList.add('logged');
    if (chatBar) chatBar.style.display = 'flex';
    if (chatWho) chatWho.textContent = player.display_name;
    office.setPlayer?.(player.agent_id, sendMoveWs);
    localStorage.setItem('glazeli_player', JSON.stringify(player));
  } else {
    btn.textContent = '👤 Chỉ xem · Đăng nhập';
    btn.classList.remove('logged');
    if (chatBar) chatBar.style.display = 'none';
    office.setPlayer?.(null, null);
    localStorage.removeItem('glazeli_player');
  }
}

$('authBtn')?.addEventListener('click', () => { $('loginErr').textContent = ''; $('loginModal').style.display = 'flex'; $('loginModal').classList.add('open'); $('loginUser').focus(); });
$('loginClose')?.addEventListener('click', () => { $('loginModal').style.display = 'none'; $('loginModal').classList.remove('open'); });
$('loginGuest')?.addEventListener('click', () => { setLoggedInPlayer(null); $('loginModal').style.display = 'none'; $('loginModal').classList.remove('open'); });
$('loginSubmit')?.addEventListener('click', async () => {
  const username = $('loginUser').value.trim();
  const pin = $('loginPin').value.trim();
  if (!username || !pin) { $('loginErr').textContent = 'Nhập đủ tên nick và mã PIN nhé.'; return; }
  try {
    const res = await api('/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, pin })
    });
    setLoggedInPlayer(res);
    $('loginModal').style.display = 'none';
    $('loginModal').classList.remove('open');
  } catch (e) {
    $('loginErr').textContent = e.message || 'Đăng nhập thất bại';
  }
});
$('loginPin')?.addEventListener('keydown', e => { if (e.key === 'Enter') $('loginSubmit').click(); });

function sendQuickChat() {
  if (!currentPlayer) return;
  const inp = $('chatInput');
  const text = (inp.value || '').trim();
  if (!text) return;
  inp.value = '';
  office.applyRemoteSay?.(currentPlayer.agent_id, text);
  if (officeWs?.readyState === 1) {
    officeWs.send(JSON.stringify({ type: 'say', agent_id: currentPlayer.agent_id, text }));
  }
}
$('chatSend')?.addEventListener('click', sendQuickChat);
$('chatInput')?.addEventListener('keydown', e => { if (e.key === 'Enter') sendQuickChat(); });

try {
  const saved = JSON.parse(localStorage.getItem('glazeli_player') || 'null');
  if (saved?.agent_id) setLoggedInPlayer(saved);
} catch {}

/* ------------------------------------------------------------------ Interactive reactions & quick task inside Agent Profile Modal */
function triggerTwoWayInteract(actorLine, targetLine) {
  if (!selected) return;
  const targetId = selected;
  const actorId = currentPlayer?.agent_id || null;
  closeAgent();
  office.interactWith?.(actorId, targetId, actorLine, targetLine);
  if (officeWs?.readyState === 1) {
    if (actorId && actorId !== targetId) {
      officeWs.send(JSON.stringify({ type: 'say', agent_id: actorId, text: actorLine }));
      setTimeout(() => officeWs?.readyState === 1 && officeWs.send(JSON.stringify({ type: 'say', agent_id: targetId, text: targetLine })), 650);
    } else {
      officeWs.send(JSON.stringify({ type: 'say', agent_id: targetId, text: targetLine }));
    }
  }
}
$('mWaveBtn')?.addEventListener('click', () => {
  const tName = agentName(selected);
  const aName = currentPlayer?.display_name || 'Bạn';
  triggerTwoWayInteract(`Chào ${tName} nha~ 👋`, currentPlayer && currentPlayer.agent_id !== selected ? `Chào ${aName} nha! 👋` : 'Xin chào mọi người~ 👋');
});
$('mCheerBtn')?.addEventListener('click', () => {
  const tName = agentName(selected);
  const aName = currentPlayer?.display_name || 'Bạn';
  triggerTwoWayInteract(`${tName} giỏi quá đi! ✨`, currentPlayer && currentPlayer.agent_id !== selected ? `Cảm ơn ${aName} nhiều nè~ ✨` : 'Cảm ơn nè, cố lên cùng Glazeli nhé! ✨');
});
$('mTaskSend')?.addEventListener('click', async () => {
  if (!selected) return;
  const txt = ($('mTaskInput')?.value || '').trim();
  if (!txt) return;
  const a = AGENTS.find(x => x.id === selected);
  const prefix = (selected === 'glia' || !a) ? '' : `${a.name}: `;
  $('mTaskInput').value = '';
  closeAgent();
  $('request').value = prefix + txt;
  $('run')?.click();
});
$('mTaskInput')?.addEventListener('keydown', e => { if (e.key === 'Enter') $('mTaskSend')?.click(); });
