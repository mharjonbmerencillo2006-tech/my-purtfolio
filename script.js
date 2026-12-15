

'use strict';
const $ = s => document.querySelector(s);
const KEY = 'income-tracker-v1';
const CATS = ['Salary', 'Freelance', 'Business', 'Gift', 'Other'];
const CURRENCIES = ['PHP', 'USD', 'EUR', 'GBP', 'JPY', 'SGD', 'AUD'];

let items = load();
let editId = null;

function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage unavailable */ } }

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const fmtDate = d => new Date(d + 'T00:00').toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
const monthLabel = ym => new Date(ym + '-01T00:00').toLocaleDateString('en-PH', { month: 'short', year: 'numeric' });
const shiftMonth = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const money = n => new Intl.NumberFormat('en-PH', { style: 'currency', currency: settings.currency }).format(n);
const symbol = () => new Intl.NumberFormat('en-PH', { style: 'currency', currency: settings.currency }).formatToParts(0).find(p => p.type === 'currency').value;
const sum = list => list.reduce((t, i) => t + i.amount, 0);
const totals = (list, keyFn) => list.reduce((o, i) => { const k = keyFn(i); o[k] = (o[k] || 0) + i.amount; return o; }, {});
const monthTotal = ym => sum(items.filter(i => i.date.startsWith(ym)));

/* ---------- Form ---------- */

let items = load();
let settings = loadSettings();
let editId = null;

function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
function load() { const v = read(KEY); return Array.isArray(v) ? v.map(clean).filter(Boolean) : []; }
function loadSettings() {
  const s = read(KEY + '-settings') || {};
  return { currency: CURRENCIES.includes(s.currency) ? s.currency : 'PHP', goal: Number(s.goal) > 0 ? Number(s.goal) : 0 };

  }
let warned = false;
function persist(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); }
  catch { if (!warned) { warned = true; toast('Could not save to this browser. Use Backup to keep your data.'); } }
}
const save = () => persist(KEY, items);
const saveSettings = () => persist(KEY + '-settings', settings);

function clean(r) {
  if (!r || typeof r !== 'object') return null;
  const amount = Math.round(Number(r.amount) * 100) / 100;
  const date = String(r.date || '');
  const source = String(r.source || '').trim().slice(0, 60);
  if (!(amount > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !source) return null;

  return {
    id: String(r.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6)).slice(0, 40),
    source, amount, date,
    category: CATS.includes(r.category) ? r.category : 'Other',
    notes: String(r.notes || '').trim().slice(0, 120)
  };
}
/* ---------- Filtering ---------- */
let toastTimer;
function hideToast() { $('#toast').hidden = true; }
function toast(msg, undo) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>`;
  if (undo) {
    const b = document.createElement('button');
    b.textContent = 'Undo';
    b.addEventListener('click', () => { undo(); hideToast(); });
    t.append(b);
  }

  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 6000);
}
   

/* ---------- Rendering ---------- */

function renderForm() {
  $('#form').innerHTML = `
    <label>Source<input name="source" required maxlength="60" placeholder="e.g. Monthly salary"></label>
    <label>Amount (<span class="sym">${esc(symbol())}</span>)<input name="amount" type="number" required min="0.01" step="0.01" inputmode="decimal"></label>
    <label>Category<select name="category">${CATS.map(c => `<option>${c}</option>`).join('')}</select></label>
    <label>Date<input name="date" type="date" required value="${today()}"></label>
    <label class="wide">Notes (optional)<input name="notes" maxlength="120" placeholder="Invoice #, client, reminder…"></label>
    <div class="form-actions">
      <button type="submit" class="primary" id="submitBtn">Add income</button>
      <button type="button" id="cancelEdit" hidden>Cancel edit</button>
    </div>`;
  $('#formTitle').textContent = 'Add Income';
}

$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const rec = clean({
    id: editId || Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    source: f.get('source'), amount: f.get('amount'), category: f.get('category'),
    date: f.get('date'), notes: f.get('notes')
  });
  if (!rec) return toast('Enter a source, a positive amount and a valid date.');
  const wasEdit = !!editId;
  items = wasEdit ? items.map(i => (i.id === editId ? rec : i)) : [rec, ...items];
  stopEdit(); save(); render();
  toast(wasEdit ? 'Changes saved.' : 'Income added.');
});
$('#form').addEventListener('click', e => { if (e.target.id === 'cancelEdit') stopEdit(); });

function startEdit(id) {
  const i = items.find(x => x.id === id); if (!i) return;
  editId = id;
  const f = $('#form');
  f.source.value = i.source; f.amount.value = i.amount; f.category.value = i.category;
  f.date.value = i.date; f.notes.value = i.notes;
  $('#submitBtn').textContent = 'Save changes';
  $('#cancelEdit').hidden = false;
  $('#formTitle').textContent = 'Edit Income';
  f.source.focus();
  f.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function stopEdit() { editId = null; renderForm(); }



function totals(list, keyFn) {
  return list.reduce((o, i) => { const k = keyFn(i); o[k] = (o[k] || 0) + i.amount; return o; }, {});
}

function bars(entries, max) {
  return entries.map(([label, v]) => `
    <div class="bar-row">
      <span class="bar-label">${esc(label)}</span>
      <span class="bar-track"><span class="bar-fill" style="width:${max ? (v / max) * 100 : 0}%"></span></span>
      <span class="bar-val">${peso(v)}</span>
    </div>`).join('');
}

function renderReport() {
  if (!items.length) { $('#report').innerHTML = '<p class="muted">Your report appears once you add income.</p>'; return; }
  const total = items.reduce((t, i) => t + i.amount, 0);
  const cats = Object.entries(totals(items, i => i.category)).sort((a, b) => b[1] - a[1]);
  const months = Object.entries(totals(items, i => i.date.slice(0, 7))).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 6).reverse();
  const monthLabel = ym => new Date(ym + '-01T00:00').toLocaleDateString('en-PH', { month: 'short', year: 'numeric' });
  $('#report').innerHTML = `
    <div class="report-grid">
      <div><h3>By category</h3>${bars(cats, cats[0][1])}
        <p class="muted">${cats.map(([c, v]) => `${esc(c)} ${Math.round((v / total) * 100)}%`).join(' · ')}</p></div>
      <div><h3>Last 6 months</h3>${bars(months.map(([m, v]) => [monthLabel(m), v]), Math.max(...months.map(m => m[1])))}</div>
    </div>`;
}

function render() { renderStats(); renderTable(); renderReport(); }

/* ---------- Table actions ---------- */

$('#body').addEventListener('click', e => {
  const del = e.target.closest('[data-del]'), ed = e.target.closest('[data-edit]');
  if (ed) return startEdit(ed.dataset.edit);
  if (!del) return;
  const before = items.slice();
  items = items.filter(i => i.id !== del.dataset.del);
  if (editId === del.dataset.del) stopEdit();
  save(); render();
  toast('Record deleted.', () => { items = before; save(); render(); });
});
  


/* ---------- Export / clear ---------- */

function download(name, text, type) {
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob([text], { type })), download: name
  });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$('#export').addEventListener('click', () => {
  const rows = view();
  if (!rows.length) return toast('There are no records to export.');
  const cell = v => { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
  const csv = [['Source', 'Category', 'Date', 'Amount', 'Notes'], ...rows.map(i => [i.source, i.category, i.date, i.amount, i.notes])]
    .map(r => r.map(cell).join(',')).join('\r\n');
  download(`income-${today()}.csv`, '\ufeff' + csv, 'text/csv;charset=utf-8');
});

$('#exportJson').addEventListener('click', () => {
  if (!items.length) return toast('There is nothing to back up yet.');
  download(`income-backup-${today()}.json`, JSON.stringify({ version: 1, settings, items }, null, 2), 'application/json');
});
$('#importBtn').addEventListener('click', () => $('#importFile').click());
$('#importFile').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const list = Array.isArray(data) ? data : data.items;
    if (!Array.isArray(list)) throw new Error('bad shape');
    const have = new Set(items.map(i => i.id));
    const fresh = list.map(clean).filter(r => r && !have.has(r.id));
    if (!fresh.length) return toast('No new records found in that file.');
    const before = items.slice();
    items = [...fresh, ...items];
    save(); render();
    toast(`Imported ${fresh.length} record${fresh.length === 1 ? '' : 's'}.`, () => { items = before; save(); render(); });
  } catch { toast('That file is not a valid income backup.'); }
});
$('#clear').addEventListener('click', () => {
  if (!items.length) return;
  if (!confirm('Delete all income records?')) return;
  const before = items.slice();
  items = []; stopEdit(); save(); render();
  toast('All records deleted.', () => { items = before; save(); render(); });
});


/* ---------- Theme ---------- */
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  $('#theme').textContent = t === 'dark' ? '☀️' : '🌙';
  $('#theme').setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  try { localStorage.setItem(KEY + '-theme', t); } catch { /* ignore */ }
}
$('#theme').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));

/* ---------- Keyboard shortcuts ---------- */
document.addEventListener('keydown', e => {
  const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName);
  if (e.key === '/' && !typing) { e.preventDefault(); $('#search').focus(); }
  if (e.key === 'Escape' && editId) stopEdit();
});

/* ---------- Init ---------- */
let savedTheme = null; try { savedTheme = localStorage.getItem(KEY + '-theme'); } catch { /* ignore */ }
setTheme(savedTheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
$('#currency').value = settings.currency;
$('#goalInput').value = settings.goal || '';
renderForm();
syncSymbols();
render();

