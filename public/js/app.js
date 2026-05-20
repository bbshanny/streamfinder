'use strict';

// ── Config ────────────────────────────────────────────────────────────────────

const SERVICES = [
  { id: 'netflix',     label: 'Netflix' },
  { id: 'hulu',        label: 'Hulu' },
  { id: 'max',         label: 'Max' },
  { id: 'prime',       label: 'Prime Video' },
  { id: 'disney',      label: 'Disney+' },
  { id: 'apple',       label: 'Apple TV+' },
  { id: 'peacock',     label: 'Peacock' },
  { id: 'paramount',   label: 'Paramount+' },
  { id: 'showtime',    label: 'Showtime' },
  { id: 'starz',       label: 'Starz' },
  { id: 'tubi',        label: 'Tubi' },
  { id: 'crunchyroll', label: 'Crunchyroll' },
  { id: 'mubi',        label: 'MUBI' },
];

// Maps service chip IDs to API service name fragments
const ALIASES = {
  netflix:     ['netflix'],
  hulu:        ['hulu'],
  max:         ['max', 'hbo'],
  prime:       ['prime', 'amazon'],
  disney:      ['disney'],
  apple:       ['apple'],
  peacock:     ['peacock'],
  paramount:   ['paramount'],
  showtime:    ['showtime'],
  starz:       ['starz'],
  tubi:        ['tubi'],
  crunchyroll: ['crunchyroll'],
  mubi:        ['mubi'],
};

const GENRES = [
  'Action', 'Animation', 'Comedy', 'Crime', 'Documentary',
  'Drama', 'Fantasy', 'Horror', 'Romance', 'Sci-fi',
  'Thriller', 'Family',
];

const STORAGE_KEY = 'sf_subscriptions_v1';

// ── State ─────────────────────────────────────────────────────────────────────

let selectedSubs   = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'));
let selectedGenres = new Set();

// ── DOM helpers ───────────────────────────────────────────────────────────────

function icon(path, size = 14) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
}

const ICONS = {
  check: '<polyline points="20 6 9 17 4 12"/>',
  info:  '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  film:  '<rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/><line x1="17" y1="17" x2="22" y2="17"/>',
  tv:    '<rect x="2" y="7" width="20" height="15" rx="2" ry="2"/><polyline points="17 2 12 7 7 2"/>',
};

// ── Chips ─────────────────────────────────────────────────────────────────────

function buildChips() {
  const subsGrid  = document.getElementById('subsGrid');
  const genreGrid = document.getElementById('genreGrid');

  SERVICES.forEach(({ id, label }) => {
    const chip = document.createElement('div');
    chip.className = 'chip' + (selectedSubs.has(id) ? ' on' : '');
    chip.textContent = label;
    chip.onclick = () => {
      selectedSubs.has(id) ? selectedSubs.delete(id) : selectedSubs.add(id);
      chip.classList.toggle('on', selectedSubs.has(id));
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...selectedSubs]));
      updateSubsNote();
    };
    subsGrid.appendChild(chip);
  });

  GENRES.forEach(genre => {
    const id = genre.toLowerCase();
    const chip = document.createElement('div');
    chip.className = 'chip' + (selectedGenres.has(id) ? ' on' : '');
    chip.textContent = genre;
    chip.onclick = () => {
      selectedGenres.has(id) ? selectedGenres.delete(id) : selectedGenres.add(id);
      chip.classList.toggle('on', selectedGenres.has(id));
    };
    genreGrid.appendChild(chip);
  });

  updateSubsNote();
}

function updateSubsNote() {
  document.getElementById('subsSavedNote').textContent =
    selectedSubs.size > 0 ? `— ${selectedSubs.size} saved` : '— tap to select';
}

// ── Service matching ──────────────────────────────────────────────────────────

function isMyService(name) {
  if (!selectedSubs.size) return false;
  const low = name.toLowerCase();
  for (const id of selectedSubs) {
    if ((ALIASES[id] || [id]).some(a => low.includes(a))) return true;
  }
  return false;
}

// ── Rendering ─────────────────────────────────────────────────────────────────

const TYPE_CLASS = { sub: 'svc-sub', free: 'svc-free', rent: 'svc-rent', buy: 'svc-buy', addon: 'svc-addon' };
const TYPE_LABEL = { sub: 'Included', free: 'Free', rent: 'Rent', buy: 'Buy', addon: 'Add-on' };

function prettifyServiceName(raw) {
  const MAP = {
    netflix: 'Netflix', hulu: 'Hulu', max: 'Max', hbo: 'Max',
    prime: 'Prime Video', amazon: 'Prime Video', disney: 'Disney+',
    apple: 'Apple TV+', peacock: 'Peacock', paramount: 'Paramount+',
    showtime: 'Showtime', starz: 'Starz', tubi: 'Tubi',
    crunchyroll: 'Crunchyroll', mubi: 'MUBI', fubo: 'FuboTV',
    espn: 'ESPN+', discovery: 'Discovery+', amc: 'AMC+',
  };
  const low = raw.toLowerCase().replace(/[^a-z]/g, '');
  for (const [key, label] of Object.entries(MAP)) {
    if (low.includes(key)) return label;
  }
  return raw.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function renderCard(item) {
  const hasSubs  = selectedSubs.size > 0;
  const streaming = item.streaming || [];
  const hasMatch  = streaming.some(s => s.type === 'sub' && isMyService(s.name));

  const posterEl = item.poster
    ? `<img class="poster" src="${item.poster}" alt="${item.title} poster" loading="lazy" />`
    : `<div class="poster-placeholder">${icon(item.type === 'Movie' ? ICONS.film : ICONS.tv, 20)}</div>`;

  const genresHtml = (item.genres || [])
    .map(g => `<span class="genre-tag">${g}</span>`).join('');

  const matchBanner = hasSubs && hasMatch
    ? `<div class="match-banner">${icon(ICONS.check, 11)} On your subscriptions</div>` : '';

  let svcsHtml;
  if (!streaming.length) {
    svcsHtml = '<p class="no-streaming">Not available for streaming in the US</p>';
  } else {
    const badges = streaming.map(s => {
      const pretty  = prettifyServiceName(s.name);
      const matched = s.type === 'sub' && isMyService(s.name);
      const cls     = TYPE_CLASS[s.type] || 'svc-sub';
      const lbl     = TYPE_LABEL[s.type] || 'Included';
      const tag     = s.link
        ? `<a class="svc-badge ${cls}${matched ? ' matched' : ''}" href="${s.link}" target="_blank" rel="noopener">${pretty} <span style="opacity:.65;font-weight:400">${lbl}</span></a>`
        : `<span class="svc-badge ${cls}${matched ? ' matched' : ''}">${pretty} <span style="opacity:.65;font-weight:400">${lbl}</span></span>`;
      return tag;
    }).join('');

    const notOnSubs = hasSubs && !hasMatch
      ? `<p class="not-on-subs">${icon(ICONS.info)} Not on your subscriptions</p>` : '';

    svcsHtml = `<div class="services">${badges}</div>${notOnSubs}`;
  }

  const meta = [item.year, item.type, item.rating ? `★ ${item.rating}` : null].filter(Boolean).join(' · ');

  return `
    <div class="result-card${hasMatch ? ' has-match' : ''}">
      ${posterEl}
      <div class="card-body">
        <p class="card-title">${item.title}</p>
        <p class="card-meta">${meta}</p>
        ${genresHtml ? `<div class="card-genres">${genresHtml}</div>` : ''}
        ${item.plot ? `<p class="card-plot">${item.plot}</p>` : ''}
        ${matchBanner}
        ${svcsHtml}
      </div>
    </div>`;
}

// ── Search ────────────────────────────────────────────────────────────────────

async function doSearch() {
  const q = document.getElementById('query').value.trim();
  if (!q) return;

  const btn       = document.getElementById('searchBtn');
  const resultsEl = document.getElementById('results');
  const countEl   = document.getElementById('resultCount');

  btn.disabled = true;
  btn.textContent = 'Searching…';
  resultsEl.innerHTML = '<div class="loading">Looking up streaming availability…</div>';
  countEl.style.display = 'none';

  try {
    const params = new URLSearchParams({ query: q });
    if (selectedGenres.size) params.set('genres', [...selectedGenres].join(','));

    const res  = await fetch(`/api/search?${params}`);
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || `Server error ${res.status}`);

    const results = data.results || [];

    if (!results.length) {
      resultsEl.innerHTML = `
        <div class="splash">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
          <p>No results for "<strong>${q}</strong>". Try different keywords.</p>
        </div>`;
      return;
    }

    // Sort: subscription matches first
    const sorted = [...results].sort((a, b) => {
      const am = (a.streaming || []).some(s => s.type === 'sub' && isMyService(s.name));
      const bm = (b.streaming || []).some(s => s.type === 'sub' && isMyService(s.name));
      return bm - am;
    });

    const matchCount = selectedSubs.size
      ? sorted.filter(r => (r.streaming || []).some(s => s.type === 'sub' && isMyService(s.name))).length
      : 0;

    countEl.textContent = selectedSubs.size
      ? `${sorted.length} result${sorted.length !== 1 ? 's' : ''} — ${matchCount} on your subscriptions`
      : `${sorted.length} result${sorted.length !== 1 ? 's' : ''}`;
    countEl.style.display = 'block';

    resultsEl.innerHTML = sorted.map(renderCard).join('');

  } catch (err) {
    resultsEl.innerHTML = `<div class="error-msg">⚠ ${err.message}</div>`;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Search';
  }
}

// ── Init ──────────────────────────────────────────────────────────────────────

document.getElementById('query').addEventListener('keydown', e => {
  if (e.key === 'Enter') doSearch();
});

buildChips();
