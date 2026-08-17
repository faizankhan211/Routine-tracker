'use strict';

/* =========================================================
   Barakah — Routine & Prayer Tracker
   Pure vanilla JS, all data persisted to localStorage.
   ========================================================= */

const STORAGE_KEY = 'barakah_routine_tracker_v1';

const PRAYERS = [
  { key: 'Fajr',    label: 'Fajr',    icon: 'icon-fajr' },
  { key: 'Zuhr',    label: 'Zuhr',    icon: 'icon-zuhr' },
  { key: 'Asr',     label: 'Asr',     icon: 'icon-asr' },
  { key: 'Maghrib', label: 'Maghrib', icon: 'icon-maghrib' },
  { key: 'Isha',    label: 'Isha',    icon: 'icon-isha' }
];

const DEFAULT_ACTIVITIES = [
  { name: 'Wake up on time',       icon: '🌅' },
  { name: 'Workout / Exercise',    icon: '🏋️' },
  { name: 'Study / Coding',        icon: '💻' },
  { name: 'Cybersecurity Practice',icon: '🛡️' },
  { name: 'Reading',               icon: '📖' },
  { name: 'Drink enough water',    icon: '💧' },
  { name: 'Sleep on time',         icon: '🌙' }
];

const ICON_CHOICES = ['✅','🏃','📚','💻','🛡️','📖','💧','🌙','🍎','🧘','✍️','🎯','🕌','💪','🚫','🎨','🎵','🧹'];

const WEEKDAY_LABELS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

/* ---------- utilities ---------- */
function pad(n){ return n < 10 ? '0' + n : '' + n; }
function formatDateKey(date){
  return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;
}
function todayKey(){ return formatDateKey(new Date()); }
function genId(){ return 'a_' + Date.now().toString(36) + Math.random().toString(36).slice(2,7); }

/* ---------- state ---------- */
let state = null;

function defaultState(){
  return {
    theme: (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light',
    activities: DEFAULT_ACTIVITIES.map(a => ({ id: genId(), name: a.name, icon: a.icon })),
    days: {}
  };
}

function loadState(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if(!parsed || typeof parsed !== 'object') return defaultState();
    // basic shape guard
    if(!Array.isArray(parsed.activities)) parsed.activities = DEFAULT_ACTIVITIES.map(a => ({ id: genId(), name: a.name, icon: a.icon }));
    if(!parsed.days || typeof parsed.days !== 'object') parsed.days = {};
    if(parsed.theme !== 'dark' && parsed.theme !== 'light') parsed.theme = 'light';
    return parsed;
  }catch(e){
    console.error('Failed to load saved data, starting fresh.', e);
    return defaultState();
  }
}

function saveState(){
  try{
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }catch(e){
    console.error('Failed to save data', e);
    showToast('Could not save — storage may be full');
  }
}

function ensureDay(dateKey){
  if(!state.days[dateKey]){
    state.days[dateKey] = { activities: {}, prayers: {} };
  }
  return state.days[dateKey];
}

/* ---------- day stats ---------- */
function getDayStats(dateKey){
  const day = state.days[dateKey];
  const totalActs = state.activities.length;
  const doneActs = day ? state.activities.reduce((n,a)=> n + (day.activities[a.id] ? 1 : 0), 0) : 0;
  const donePrayers = day ? PRAYERS.reduce((n,p)=> n + (day.prayers[p.key] ? 1 : 0), 0) : 0;
  const total = totalActs + PRAYERS.length;
  const done = doneActs + donePrayers;
  const pct = total > 0 ? Math.round((done/total)*100) : 0;
  return { total, done, pct, doneActs, totalActs, donePrayers, totalPrayers: PRAYERS.length };
}

function isDayComplete(dateKey){
  const s = getDayStats(dateKey);
  return s.total > 0 && s.done === s.total;
}

function computeStreaks(){
  const keys = Object.keys(state.days).sort();
  let run = 0, best = 0, totalCompletedDays = 0;
  keys.forEach(key => {
    if(isDayComplete(key)){
      run++; totalCompletedDays++;
      if(run > best) best = run;
    } else {
      run = 0;
    }
  });

  // current streak: walk backwards from today; if today isn't finished yet
  // (day not over), don't let it break an in-progress streak.
  let cursor = new Date();
  if(!isDayComplete(formatDateKey(cursor))){
    cursor.setDate(cursor.getDate() - 1);
  }
  let current = 0;
  while(true){
    const key = formatDateKey(cursor);
    if(state.days[key] && isDayComplete(key)){
      current++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return { current, best, totalCompletedDays };
}

/* ---------- rendering ---------- */
function renderHeaderDate(){
  const el = document.getElementById('todayDate');
  const now = new Date();
  const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  el.textContent = now.toLocaleDateString(undefined, opts);
}

function renderDashboard(){
  const key = todayKey();
  const s = getDayStats(key);
  const { current, best, totalCompletedDays } = computeStreaks();

  document.getElementById('heroPercent').textContent = s.pct + '%';
  document.getElementById('heroFraction').textContent = `${s.done} / ${s.total} completed`;
  document.getElementById('heroBar').style.width = s.pct + '%';

  const circumference = 2 * Math.PI * 52;
  const ring = document.getElementById('ringProgress');
  ring.style.strokeDasharray = circumference;
  ring.style.strokeDashoffset = circumference - (circumference * s.pct/100);
  document.getElementById('ringLabel').textContent = s.pct + '%';

  document.getElementById('statStreak').textContent = current;
  document.getElementById('statBest').textContent = best;
  document.getElementById('statPrayers').textContent = `${s.donePrayers}/${s.totalPrayers}`;
  document.getElementById('statTotalDays').textContent = totalCompletedDays;
}

function renderPrayers(){
  const key = todayKey();
  const day = ensureDay(key);
  const wrap = document.getElementById('prayerList');
  wrap.innerHTML = '';

  PRAYERS.forEach(p => {
    const done = !!day.prayers[p.key];
    const item = document.createElement('div');
    item.className = 'prayer-item' + (done ? ' done' : '');
    item.tabIndex = 0;
    item.setAttribute('role','checkbox');
    item.setAttribute('aria-checked', done ? 'true' : 'false');
    item.innerHTML = `
      <span class="p-icon"><svg class="ic"><use href="#${p.icon}"/></svg></span>
      <span class="p-name">${p.label}</span>
      <span class="p-check"><svg class="ic"><use href="#icon-check"/></svg></span>
    `;
    const toggle = () => togglePrayer(p.key);
    item.addEventListener('click', toggle);
    item.addEventListener('keydown', (e) => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); toggle(); } });
    wrap.appendChild(item);
  });

  const donePrayers = PRAYERS.filter(p => day.prayers[p.key]).length;
  document.getElementById('prayerCountBadge').textContent = `${donePrayers} / 5`;
}

function renderActivities(){
  const key = todayKey();
  const day = ensureDay(key);
  const wrap = document.getElementById('activityList');
  wrap.innerHTML = '';

  if(state.activities.length === 0){
    wrap.innerHTML = `<p style="color:var(--text-muted); font-size:.9rem; padding:8px 2px;">No activities yet — add your first habit above.</p>`;
    return;
  }

  state.activities.forEach(a => {
    const done = !!day.activities[a.id];
    const item = document.createElement('div');
    item.className = 'activity-item' + (done ? ' done' : '');
    item.innerHTML = `
      <span class="activity-check" role="checkbox" aria-checked="${done}" tabindex="0">
        <svg class="ic"><use href="#icon-check"/></svg>
      </span>
      <span class="activity-emoji">${a.icon || '✅'}</span>
      <span class="activity-name">${escapeHtml(a.name)}</span>
      <span class="activity-actions">
        <button class="edit-btn" title="Edit" aria-label="Edit ${escapeHtml(a.name)}"><svg class="ic"><use href="#icon-edit"/></svg></button>
        <button class="delete-btn danger" title="Delete" aria-label="Delete ${escapeHtml(a.name)}"><svg class="ic"><use href="#icon-trash"/></svg></button>
      </span>
    `;
    const check = item.querySelector('.activity-check');
    const nameEl = item.querySelector('.activity-name');
    const toggle = () => toggleActivity(a.id);
    check.addEventListener('click', toggle);
    check.addEventListener('keydown', (e) => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); toggle(); } });
    nameEl.addEventListener('click', toggle);
    item.querySelector('.edit-btn').addEventListener('click', (e) => { e.stopPropagation(); openActivityModal(a.id); });
    item.querySelector('.delete-btn').addEventListener('click', (e) => { e.stopPropagation(); confirmDeleteActivity(a.id); });
    wrap.appendChild(item);
  });
}

function getWeekDates(){
  // Monday -> Sunday of the current week
  const now = new Date();
  const dow = (now.getDay() + 6) % 7; // 0 = Monday
  const monday = new Date(now);
  monday.setDate(now.getDate() - dow);
  const dates = [];
  for(let i=0;i<7;i++){
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    dates.push(d);
  }
  return dates;
}

function renderWeekly(){
  const wrap = document.getElementById('weeklyChart');
  wrap.innerHTML = '';
  const dates = getWeekDates();
  const todayK = todayKey();

  const first = dates[0], last = dates[6];
  const fmt = (d) => d.toLocaleDateString(undefined,{ month:'short', day:'numeric'});
  document.getElementById('weekRangeLabel').textContent = `${fmt(first)} – ${fmt(last)}`;

  dates.forEach((d, i) => {
    const key = formatDateKey(d);
    const s = getDayStats(key);
    const isToday = key === todayK;
    const col = document.createElement('div');
    col.className = 'week-col' + (isToday ? ' today' : '');
    col.innerHTML = `
      <span class="week-pct">${s.pct}%</span>
      <div class="week-bar-track"><div class="week-bar-fill" style="height:${s.pct}%"></div></div>
      <span class="week-day">${WEEKDAY_LABELS[i]}</span>
    `;
    col.title = `${s.done}/${s.total} completed`;
    wrap.appendChild(col);
  });
}

function renderStatistics(){
  const todayS = getDayStats(todayKey());
  const week = getWeekDates();
  const weekPcts = week.map(d => getDayStats(formatDateKey(d)).pct);
  const weeklyAvg = Math.round(weekPcts.reduce((a,b)=>a+b,0) / weekPcts.length);
  const { best } = computeStreaks();

  // total completions ever logged (activities + prayers), and prayer completion rate
  let totalHabitCompletions = 0;
  let totalPrayerChecks = 0;
  let totalPrayerSlots = 0;
  Object.keys(state.days).forEach(key => {
    const s = getDayStats(key);
    totalHabitCompletions += s.done;
    totalPrayerChecks += s.donePrayers;
    totalPrayerSlots += s.totalPrayers;
  });
  const prayerRate = totalPrayerSlots > 0 ? Math.round((totalPrayerChecks/totalPrayerSlots)*100) : 0;

  const rows = [
    { label: "Today's Completion", value: todayS.pct },
    { label: 'Weekly Completion (avg)', value: weeklyAvg },
    { label: 'Best Streak', value: best, suffix: best === 1 ? ' day' : ' days', isCount: true },
    { label: 'Total Habits Completed', value: totalHabitCompletions, isCount: true, noBar: true },
    { label: 'Prayer Completion Rate', value: prayerRate }
  ];

  const wrap = document.getElementById('statsList');
  wrap.innerHTML = rows.map(r => {
    const displayVal = r.isCount ? `${r.value}${r.suffix || ''}` : `${r.value}%`;
    const barPct = r.isCount ? Math.min(100, r.value) : r.value;
    return `
      <div class="stat-row">
        <div class="stat-row-top"><span>${r.label}</span><span>${displayVal}</span></div>
        ${r.noBar ? '' : `<div class="stat-row-bar"><div class="stat-row-bar-fill" style="width:${barPct}%"></div></div>`}
      </div>
    `;
  }).join('');
}

function renderAll(){
  renderHeaderDate();
  renderDashboard();
  renderPrayers();
  renderActivities();
  renderWeekly();
  renderStatistics();
}

function escapeHtml(str){
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/* ---------- interactions ---------- */
function togglePrayer(prayerKey){
  const day = ensureDay(todayKey());
  day.prayers[prayerKey] = !day.prayers[prayerKey];
  saveState();
  renderAll();
}

function toggleActivity(id){
  const day = ensureDay(todayKey());
  day.activities[id] = !day.activities[id];
  saveState();
  renderAll();
}

function resetToday(){
  const key = todayKey();
  state.days[key] = { activities: {}, prayers: {} };
  saveState();
  renderAll();
  showToast("Today's progress has been reset");
}

/* ---------- theme ---------- */
function applyTheme(){
  document.documentElement.setAttribute('data-theme', state.theme);
}
function toggleTheme(){
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  applyTheme();
  saveState();
}

/* ---------- toast ---------- */
let toastTimer = null;
function showToast(msg){
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
}

/* ---------- activity modal ---------- */
let selectedIcon = ICON_CHOICES[0];
let editingId = null;

function buildIconPicker(){
  const wrap = document.getElementById('iconPicker');
  wrap.innerHTML = '';
  ICON_CHOICES.forEach(icon => {
    const btn = document.createElement('div');
    btn.className = 'icon-option' + (icon === selectedIcon ? ' selected' : '');
    btn.textContent = icon;
    btn.addEventListener('click', () => {
      selectedIcon = icon;
      wrap.querySelectorAll('.icon-option').forEach(el => el.classList.remove('selected'));
      btn.classList.add('selected');
    });
    wrap.appendChild(btn);
  });
}

function openActivityModal(id){
  editingId = id || null;
  const modal = document.getElementById('activityModal');
  const title = document.getElementById('modalTitle');
  const nameInput = document.getElementById('activityNameInput');
  const idInput = document.getElementById('activityIdInput');
  const deleteBtn = document.getElementById('deleteActivityBtn');

  if(editingId){
    const a = state.activities.find(x => x.id === editingId);
    title.textContent = 'Edit Activity';
    nameInput.value = a ? a.name : '';
    selectedIcon = a ? (a.icon || ICON_CHOICES[0]) : ICON_CHOICES[0];
    idInput.value = editingId;
    deleteBtn.hidden = false;
  } else {
    title.textContent = 'Add Activity';
    nameInput.value = '';
    selectedIcon = ICON_CHOICES[0];
    idInput.value = '';
    deleteBtn.hidden = true;
  }
  buildIconPicker();
  modal.hidden = false;
  setTimeout(() => nameInput.focus(), 50);
}

function closeActivityModal(){
  document.getElementById('activityModal').hidden = true;
  editingId = null;
}

function saveActivityFromForm(e){
  e.preventDefault();
  const name = document.getElementById('activityNameInput').value.trim();
  if(!name) return;

  if(editingId){
    const a = state.activities.find(x => x.id === editingId);
    if(a){ a.name = name; a.icon = selectedIcon; }
    showToast('Activity updated');
  } else {
    state.activities.push({ id: genId(), name, icon: selectedIcon });
    showToast('Activity added');
  }
  saveState();
  closeActivityModal();
  renderAll();
}

function confirmDeleteActivity(id){
  const a = state.activities.find(x => x.id === id);
  if(!a) return;
  const ok = window.confirm(`Delete "${a.name}"? This cannot be undone.`);
  if(!ok) return;
  state.activities = state.activities.filter(x => x.id !== id);
  saveState();
  renderAll();
  showToast('Activity deleted');
}

function deleteFromModal(){
  if(!editingId) return;
  const id = editingId;
  closeActivityModal();
  confirmDeleteActivity(id);
}

/* ---------- PWA: install prompt + service worker ---------- */
let deferredInstallPrompt = null;

function initInstallPrompt(){
  const installBtn = document.getElementById('installBtn');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    installBtn.hidden = false;
  });

  installBtn.addEventListener('click', async () => {
    if(!deferredInstallPrompt) return;
    installBtn.hidden = true;
    deferredInstallPrompt.prompt();
    try{ await deferredInstallPrompt.userChoice; }catch(e){}
    deferredInstallPrompt = null;
  });

  window.addEventListener('appinstalled', () => {
    installBtn.hidden = true;
    deferredInstallPrompt = null;
    showToast('Barakah installed — open it from your home screen');
  });

  // already running standalone (installed) → nothing to prompt
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if(isStandalone) installBtn.hidden = true;
}

function registerServiceWorker(){
  if('serviceWorker' in navigator && (location.protocol === 'http:' || location.protocol === 'https:')){
    navigator.serviceWorker.register('sw.js').catch(() => { /* no sw.js available (e.g. single-file build) — ignore */ });
  }
}

/* ---------- init ---------- */
function init(){
  state = loadState();
  applyTheme();
  ensureDay(todayKey());
  saveState();
  renderAll();
  initInstallPrompt();
  registerServiceWorker();

  document.getElementById('themeToggle').addEventListener('click', toggleTheme);
  document.getElementById('resetTodayBtn').addEventListener('click', () => {
    const ok = window.confirm("Reset today's progress? Prayers and activities for today will be unchecked.");
    if(ok) resetToday();
  });
  document.getElementById('addActivityBtn').addEventListener('click', () => openActivityModal(null));
  document.getElementById('modalCloseBtn').addEventListener('click', closeActivityModal);
  document.getElementById('activityModal').addEventListener('click', (e) => {
    if(e.target.id === 'activityModal') closeActivityModal();
  });
  document.getElementById('activityForm').addEventListener('submit', saveActivityFromForm);
  document.getElementById('deleteActivityBtn').addEventListener('click', deleteFromModal);
  document.addEventListener('keydown', (e) => {
    if(e.key === 'Escape' && !document.getElementById('activityModal').hidden) closeActivityModal();
  });

  // keep the app fresh if left open across midnight, and re-sync across tabs
  setInterval(() => {
    const key = todayKey();
    if(!state.days[key]){
      ensureDay(key);
      saveState();
      renderAll();
    }
  }, 60000);

  window.addEventListener('storage', (e) => {
    if(e.key === STORAGE_KEY){
      state = loadState();
      applyTheme();
      renderAll();
    }
  });
}

document.addEventListener('DOMContentLoaded', init);
