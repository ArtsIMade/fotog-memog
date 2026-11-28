import { WORKS, PHOTOGRAPHER } from './works.js';

const $ = (s) => document.querySelector(s);
const pad = (n) => String(n).padStart(2, '0');
const N = WORKS.length;

/* ---------- shortlist (localStorage) ---------- */
const KEY = 'artsimade-2026-shortlist';
const store = {
  read() { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } },
  write(ids) { try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* private mode: keep in memory */ } },
};
let saved = store.read().filter((id) => WORKS.some((w) => w.id === id));
const isSaved = (id) => saved.includes(id);
function toggleSaved(id) {
  saved = isSaved(id) ? saved.filter((x) => x !== id) : [...saved, id];
  store.write(saved);
  syncHearts();
}
function syncHearts() {
  const c = $('#savedCount');
  c.textContent = saved.length;
  c.classList.toggle('has', saved.length > 0);
  $('#savedBtn').setAttribute('aria-label', `Saved photographs: ${saved.length}`);
  document.querySelectorAll('.heart[data-id]').forEach((b) => setHeart(b, isSaved(b.dataset.id)));
  renderSaved();
}
function setHeart(btn, on) {
  btn.setAttribute('aria-pressed', String(on));
  btn.querySelector('span').textContent = on ? '♥' : '♡';
  const t = btn.dataset.title;
  btn.setAttribute('aria-label', on ? `Remove ${t} from shortlist` : `Save ${t} to shortlist`);
}
function heartClick(e) {
  const b = e.currentTarget;
  toggleSaved(b.dataset.id);
  b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
}
function bindHeart(btn, work) {
  btn.dataset.id = work.id; btn.dataset.title = work.title;
  setHeart(btn, isSaved(work.id));
}

/* ---------- index grid ---------- */
function renderIndex() {
  const grid = $('#grid');
  grid.innerHTML = '';
  WORKS.forEach((w, i) => {
    const li = document.createElement('li');
    li.innerHTML = `
      <button type="button" class="card-open" aria-label="Open ${w.title} full size">
        <span class="frame"><span class="mat"><img src="${w.src}" alt="${w.title}, photograph by ${PHOTOGRAPHER}" loading="lazy" width="${w.w}" height="${w.h}"></span></span>
      </button>
      <div class="card-meta">
        <div><h3>${w.title}</h3><p>${w.category} · ${w.place} — ${PHOTOGRAPHER}</p></div>
        <button type="button" class="heart"><span aria-hidden="true">♡</span></button>
      </div>`;
    li.querySelector('.card-open').addEventListener('click', () => openViewer(i));
    const h = li.querySelector('.heart'); bindHeart(h, w); h.addEventListener('click', heartClick);
    grid.appendChild(li);
  });
}

/* ---------- selected work menu ---------- */
const worksBtn = $('#worksBtn'), worksMenu = $('#worksMenu');
function renderMenu() {
  worksMenu.innerHTML = '';
  WORKS.forEach((w, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button"><span class="n">${pad(i + 1)}</span><span class="t">${w.title}</span><span class="c">${w.category} · ${w.place}</span></button>`;
    li.querySelector('button').addEventListener('click', () => { closeMenu(); goToWork(i); });
    worksMenu.appendChild(li);
  });
}
function openMenu() { worksMenu.hidden = false; worksBtn.setAttribute('aria-expanded', 'true'); worksMenu.querySelector('button')?.focus(); }
function closeMenu(focusBtn = false) { worksMenu.hidden = true; worksBtn.setAttribute('aria-expanded', 'false'); if (focusBtn) worksBtn.focus(); }
worksBtn.addEventListener('click', () => (worksMenu.hidden ? openMenu() : closeMenu()));
document.addEventListener('click', (e) => { if (!worksMenu.hidden && !e.target.closest('.menu')) closeMenu(); });
worksMenu.addEventListener('keydown', (e) => {
  const items = [...worksMenu.querySelectorAll('button')];
  const i = items.indexOf(document.activeElement);
  if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
});

/* ---------- viewer ---------- */
const viewer = $('#viewer'), vImg = $('#vImg');
let vIndex = 0;
function fillViewer(i, swap) {
  vIndex = (i + N) % N;
  const w = WORKS[vIndex];
  const apply = () => {
    vImg.src = w.src;
    vImg.alt = `${w.title}, photograph by ${PHOTOGRAPHER}`;
    vImg.width = w.w; vImg.height = w.h;
  };
  if (swap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    vImg.classList.add('swap');
    const pre = new Image(); pre.src = w.src;
    const done = () => { apply(); requestAnimationFrame(() => vImg.classList.remove('swap')); };
    pre.decode ? pre.decode().then(done, done) : (pre.onload = done);
  } else apply();
  $('#vCount').textContent = `${pad(vIndex + 1)} / ${pad(N)}`;
  $('#vKicker').textContent = `${w.category} · ${w.place}`;
  $('#vTitle').textContent = w.title;
  $('#vCaption').textContent = w.caption;
  $('#vSource').href = w.original;
  $('#vSource').setAttribute('aria-label', `View original file of ${w.title} (opens in a new tab)`);
  bindHeart($('#vHeart'), w);
}
function openViewer(i) {
  fillViewer(i, false);
  if (!viewer.open) viewer.showModal();
  $('#vClose').focus();
}
$('#vPrev').addEventListener('click', () => fillViewer(vIndex - 1, true));
$('#vNext').addEventListener('click', () => fillViewer(vIndex + 1, true));
$('#vClose').addEventListener('click', () => viewer.close());
$('#vHeart').addEventListener('click', heartClick);
viewer.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') { e.preventDefault(); fillViewer(vIndex - 1, true); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); fillViewer(vIndex + 1, true); }
});
// swipe between works on touch screens
let sx = null;
vImg.addEventListener('pointerdown', (e) => { sx = e.clientX; });
vImg.addEventListener('pointerup', (e) => {
  if (sx == null) return; const dx = e.clientX - sx; sx = null;
  if (Math.abs(dx) > 50) fillViewer(vIndex + (dx < 0 ? 1 : -1), true);
});

/* ---------- about & saved dialogs ---------- */
document.querySelectorAll('dialog [data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
document.querySelectorAll('dialog.panel').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));
$('#aboutBtn').addEventListener('click', () => $('#about').showModal());
$('#savedBtn').addEventListener('click', () => { renderSaved(); $('#saved').showModal(); });
$('#emptyToIndex').addEventListener('click', () => { $('#saved').close(); setView('index'); });
$('#clearSaved').addEventListener('click', () => { saved = []; store.write(saved); syncHearts(); $('#emptyToIndex').focus(); });

function renderSaved() {
  const list = $('#savedList');
  list.innerHTML = '';
  const items = saved.map((id) => WORKS.findIndex((w) => w.id === id)).filter((i) => i >= 0);
  $('#savedEmpty').hidden = items.length > 0;
  $('#clearSaved').hidden = items.length === 0;
  items.forEach((i) => {
    const w = WORKS[i];
    const li = document.createElement('li');
    li.innerHTML = `
      <button type="button" class="thumb" aria-label="Open ${w.title} full size"><img src="${w.src}" alt=""></button>
      <div><p class="t">${w.title}</p><p class="c">${w.category} · ${w.place} — ${PHOTOGRAPHER}</p></div>
      <div class="row-actions">
        <button type="button" class="btn quiet" data-act="room">${gallery ? 'Find in room' : 'Open'}</button>
        <button type="button" class="btn quiet" data-act="remove" aria-label="Remove ${w.title} from shortlist">Remove</button>
      </div>`;
    li.querySelector('.thumb').addEventListener('click', () => { $('#saved').close(); openViewer(i); });
    li.querySelector('[data-act="room"]').addEventListener('click', () => { $('#saved').close(); goToWork(i); });
    li.querySelector('[data-act="remove"]').addEventListener('click', () => { toggleSaved(w.id); ($('#savedList button') || $('#emptyToIndex')).focus(); });
    list.appendChild(li);
  });
}

/* ---------- views ---------- */
const galleryEl = $('#gallery'), indexEl = $('#index');
let view = 'gallery';
let gallery = null;
function setView(v, { push = true } = {}) {
  if (v === 'gallery' && !gallery) v = 'index';
  view = v;
  galleryEl.hidden = v !== 'gallery';
  indexEl.hidden = v !== 'index';
  document.querySelectorAll('.seg').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  gallery?.setActive(v === 'gallery');
  if (push && location.hash !== `#${v}`) history.replaceState(null, '', `#${v}`);
}
document.querySelectorAll('.seg').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h === 'index' || h === 'gallery') setView(h, { push: false }); });

function goToWork(i) {
  if (gallery) { setView('gallery'); gallery.focusWork(i); }
  else openViewer(i);
}

/* ---------- focus card ---------- */
const focusCard = $('#focusCard');
let focusedIndex = -1;
function onFocusChange(work) {
  if (!work) {
    focusedIndex = -1; focusCard.hidden = true; galleryEl.classList.remove('is-focused');
    $('#liveFocus').textContent = 'Walking.';
    return;
  }
  focusedIndex = WORKS.indexOf(work);
  $('#focusKicker').textContent = `${pad(focusedIndex + 1)} / ${pad(N)} · ${work.category} · ${work.place}`;
  $('#focusTitle').textContent = work.title;
  bindHeart($('#focusHeart'), work);
  focusCard.hidden = false; galleryEl.classList.add('is-focused');
  $('#liveFocus').textContent = `Approaching ${work.title}, photograph by ${PHOTOGRAPHER}. Press Enter to open it full size.`;
}
$('#openMemory').addEventListener('click', () => { if (focusedIndex >= 0) openViewer(focusedIndex); });
$('#focusHeart').addEventListener('click', heartClick);
$('#backWalk').addEventListener('click', () => gallery?.unfocus());
$('#walkBack').addEventListener('click', () => gallery?.walk(-1));
$('#walkFwd').addEventListener('click', () => gallery?.walk(1));

/* ---------- keyboard ---------- */
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (!worksMenu.hidden) { if (e.key === 'Escape') closeMenu(true); return; }
  if (view !== 'gallery' || !gallery) return;
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea') return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); gallery.walk(1); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); gallery.walk(-1); }
  else if (e.key === 'Escape') { gallery.unfocus(); }
  else if (e.key === 'Enter' && focusedIndex >= 0 && (e.target === document.body || e.target.id === 'room')) { openViewer(focusedIndex); }
});

/* ---------- boot ---------- */
renderIndex();
renderMenu();
syncHearts();

function fallbackToIndex() {
  gallery = null;
  $('#glNote').hidden = false;
  const g = document.querySelector('.seg[data-view="gallery"]');
  g.disabled = true; g.title = 'The 3D gallery needs WebGL, which is not available here';
  setView('index');
}

(async () => {
  try {
    const { Gallery } = await import('./gallery.js');
    gallery = new Gallery($('#room'), WORKS, { onFocusChange, onOpen: (i) => openViewer(i) });
    gallery.onContextLost = fallbackToIndex;
    renderSaved();
    const h = location.hash.slice(1);
    setView(h === 'index' ? 'index' : 'gallery', { push: false });
  } catch (err) {
    console.warn('Gallery unavailable, showing index:', err);
    fallbackToIndex();
  }
})();
