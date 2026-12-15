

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
function view() {
  const q = $('#search').value.trim().toLowerCase(), c = $('#filterCategory').value;
  const m = $('#filterMonth').value, s = $('#sort').value;
  return items
    .filter(i => (!q || i.source.toLowerCase().includes(q)) && (!c || i.category === c) && (!m || i.date.startsWith(m)))
    .sort((a, b) => s === 'oldest' ? a.date.localeCompare(b.date)
      : s === 'high' ? b.amount - a.amount
      : s === 'low' ? a.amount - b.amount
      : b.date.localeCompare(a.date));
}

/* ---------- Rendering ---------- */
function renderStats() {
  const total = items.reduce((t, i) => t + i.amount, 0);
  const month = today().slice(0, 7);
  const thisMonth = items.filter(i => i.date.startsWith(month)).reduce((t, i) => t + i.amount, 0);
  const byCat = totals(items, i => i.category);
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  const cards = [
    ['Total income', peso(total)],
    ['This month', peso(thisMonth)],
    ['Records', items.length],
    ['Average per record', peso(items.length ? total / items.length : 0)],
    ['Top category', top ? top[0] : '—']
  ];
  $('#stats').innerHTML = cards.map(([l, v]) => `<div class="stat"><span>${l}</span><strong>${esc(v)}</strong></div>`).join('');
}

function renderTable() {
  const rows = view();
  $('#body').innerHTML = rows.map(i => `
    <tr>
      <td>${esc(i.source)}</td>
      <td><span class="tag">${esc(i.category)}</span></td>
      <td>${fmtDate(i.date)}</td>
      <td class="num">${peso(i.amount)}</td>
      <td class="row-actions">
        <button data-edit="${i.id}" aria-label="Edit ${esc(i.source)}">Edit</button>
        <button data-del="${i.id}" class="danger" aria-label="Delete ${esc(i.source)}">Delete</button>
      </td>
    </tr>`).join('');
  const empty = $('#empty');
  empty.hidden = rows.length > 0;
  empty.textContent = items.length ? 'No records match these filters.' : 'No income yet. Add your first record above.';
}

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
  if (del && confirm('Delete this income record?')) {
    items = items.filter(i => i.id !== del.dataset.del);
    if (editId === del.dataset.del) stopEdit();
    save(); render();
  }
  if (ed) startEdit(ed.dataset.edit);
});

['#search', '#filterCategory', '#sort', '#filterMonth'].forEach(s => {
  $(s).addEventListener('input', renderTable);
});

/* ---------- Export / clear ---------- */
$('#export').addEventListener('click', () => {
  const rows = view();
  if (!rows.length) return alert('There are no records to export.');
  const cell = v => { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
  const csv = [['Source', 'Category', 'Date', 'Amount'], ...rows.map(i => [i.source, i.category, i.date, i.amount])]
    .map(r => r.map(cell).join(',')).join('\r\n');
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })),
    download: `income-${today()}.csv`
  });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

$('#clear').addEventListener('click', () => {
  if (!items.length) return;
  if (confirm('Delete all income records? This cannot be undone.')) { items = []; stopEdit(); save(); render(); }
});

/* ---------- Theme ---------- */
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  $('#theme').textContent = t === 'dark' ? '☀️' : '🌙';
  $('#theme').setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  try { localStorage.setItem(KEY + '-theme', t); } catch { /* ignore */ }
}
$('#theme').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));

let saved = null; try { saved = localStorage.getItem(KEY + '-theme'); } catch { /* ignore */ }
setTheme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

renderForm();
render();
