const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));

// Dynamic year
$('#year').textContent = String(new Date().getFullYear());

// Nav toggle (mobile)
const navToggle = $('.nav-toggle');
const navMenu = $('#nav-menu');
if (navToggle && navMenu) {
  navToggle.addEventListener('click', () => {
    const open = navMenu.getAttribute('data-open') === 'true';
    navMenu.setAttribute('data-open', String(!open));
    navToggle.setAttribute('aria-expanded', String(!open));
  });
}

// Theme toggle (persisted)
(function themeInit(){
  const PREF_KEY = 'theme-preference';
  const getPref = () => localStorage.getItem(PREF_KEY);
  const setPref = v => localStorage.setItem(PREF_KEY, v);
  const apply = v => document.documentElement.dataset.theme = v;
  const stored = getPref();
  if (stored) apply(stored);
  const btn = $('#theme-toggle');
  btn?.addEventListener('click', () => {
    const cur = document.documentElement.dataset.theme || 'auto';
    const next = cur === 'dark' ? 'light' : cur === 'light' ? 'auto' : 'dark';
    apply(next); setPref(next);
  });
})();

// Search dialog + client-side search
const dialog = $('#search-dialog');
const openBtn = $('#search-open');
const form = $('#search-form');
const input = $('#search-input');
const results = $('#search-results');
let index = [];

async function loadIndex(){
  if (index.length) return index;
  try {
    const res = await fetch('search-index.json', { cache: 'no-store' });
    index = await res.json();
  } catch(e){ console.warn('search-index load failed', e); }
  return index;
}

function search(q){
  q = q.trim().toLowerCase();
  if (!q) return [];
  return index
    .map(doc => {
      let score = 0;
      const hay = (doc.title + ' ' + doc.summary + ' ' + doc.keywords.join(' ') ).toLowerCase();
      hay.split(/\W+/).forEach(tok => { if (tok.startsWith(q)) score += 2; if (tok === q) score += 3; });
      if (hay.includes(q)) score += 1;
      return { doc, score };
    })
    .filter(x => x.score > 0)
    .sort((a,b) => b.score - a.score)
    .slice(0, 20)
    .map(x => x.doc);
}

function renderResults(items){
  results.innerHTML = '';
  if (!items.length) { results.textContent = 'No results.'; return; }
  for (const it of items){
    const el = document.createElement('div');
    el.className = 'search-result';
    el.innerHTML = `<a href="${it.url}">${it.title}</a><p>${it.summary}</p>`;
    results.appendChild(el);
  }
}

openBtn?.addEventListener('click', async () => { await loadIndex(); dialog.showModal(); input.focus(); });
form?.addEventListener('submit', (e) => { e.preventDefault(); dialog.close(); });
input?.addEventListener('input', () => renderResults(search(input.value)) );

dialog?.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

// Register Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // Register relative to current path so it works on subpaths (e.g., GitHub Pages project sites)
    navigator.serviceWorker.register('sw.js').catch(()=>{});
  });
}
