require('dotenv').config();
const express = require('express');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;

app.use(express.static(path.join(__dirname, '../public')));

const RAPIDAPI_HEADERS = {
  'X-RapidAPI-Key': RAPIDAPI_KEY,
  'X-RapidAPI-Host': 'streaming-availability.p.rapidapi.com',
};

const TYPE_MAP = {
  subscription: 'sub', sub: 'sub',
  rent: 'rent', buy: 'buy', purchase: 'buy',
  free: 'free',
};

const SORT_ORDER = { sub: 0, free: 1, addon: 2, rent: 3, buy: 4 };

function normaliseShow(show) {
  const usOptions = show.streamingOptions?.us || [];
  const services = [];

  usOptions.forEach(opt => {
    if (!opt || !opt.service) return;
    const rawType = (opt.type || 'subscription').toLowerCase();

    if (rawType === 'addon' && opt.addon) {
      const addonName = opt.addon.name;
      if (!services.find(s => s.name === addonName && s.type === 'addon')) {
        services.push({ name: addonName, type: 'addon', link: opt.link || null });
      }
      return;
    }

    const type = TYPE_MAP[rawType] || 'sub';
    const serviceName = opt.service.name || opt.service.id || 'Unknown';
    if (!services.find(s => s.name === serviceName && s.type === type)) {
      services.push({ name: serviceName, type, link: opt.link || null });
    }
  });

  services.sort((a, b) => (SORT_ORDER[a.type] ?? 9) - (SORT_ORDER[b.type] ?? 9));

  return {
    id: show.id || show.imdbId,
    title: show.title,
    year: show.firstAirYear || show.releaseYear || show.year,
    type: show.showType === 'movie' ? 'Movie' : 'TV Series',
    rating: show.rating ? (show.rating / 10).toFixed(1) : null,
    plot: show.overview || '',
    genres: (show.genres || []).map(g => (typeof g === 'string' ? g : g.name)).slice(0, 3),
    poster: show.imageSet?.verticalPoster?.w240 || show.imageSet?.horizontalPoster?.w360 || null,
    streaming: services,
  };
}

async function searchByTitle(query) {
  const params = new URLSearchParams({ title: query, country: 'us' });
  const res = await fetch(
    `https://streaming-availability.p.rapidapi.com/shows/search/title?${params}`,
    { headers: RAPIDAPI_HEADERS }
  );
  if (!res.ok) {
    const text = await res.text();
    throw Object.assign(new Error(`API error ${res.status}`), { status: res.status, detail: text });
  }
  const raw = await res.json();
  return Array.isArray(raw) ? raw : (raw.shows || raw.result || []);
}

async function searchByKeyword(query) {
  const params = new URLSearchParams({ keyword: query, country: 'us' });
  const res = await fetch(
    `https://streaming-availability.p.rapidapi.com/shows/search/filters?${params}`,
    { headers: RAPIDAPI_HEADERS }
  );
  if (!res.ok) return [];
  const raw = await res.json();
  return Array.isArray(raw) ? raw : (raw.shows || raw.result || []);
}

// Score how well a show title matches the query (higher = better)
function matchScore(show, query) {
  const q = query.toLowerCase().trim();
  const t = (show.title || '').toLowerCase().trim();
  if (t === q) return 3;
  if (t.startsWith(q) || q.startsWith(t)) return 2;
  if (t.includes(q) || q.includes(t)) return 1;
  return 0;
}

app.get('/api/search', async (req, res) => {
  const { query } = req.query;

  if (!query || query.trim().length < 1) {
    return res.status(400).json({ error: 'query is required' });
  }
  if (!RAPIDAPI_KEY) {
    return res.status(500).json({ error: 'RAPIDAPI_KEY not configured on server' });
  }

  try {
    let shows = await searchByTitle(query.trim());

    // If title search returns nothing, fall back to keyword search
    if (shows.length === 0) {
      console.log(`Title search empty for "${query}", trying keyword fallback...`);
      shows = await searchByKeyword(query.trim());
    }

    // Sort by title match quality so the best match comes first
    shows.sort((a, b) => matchScore(b, query) - matchScore(a, query));

    const normalised = shows.slice(0, 6).map(normaliseShow);

    // Prefer results with US streaming options, but always return something
    const withStreaming = normalised.filter(r => r.streaming.length > 0);
    res.json({ results: withStreaming.length > 0 ? withStreaming : normalised });

  } catch (err) {
    console.error('Search error:', err);
    res.status(err.status || 500).json({ error: err.message, detail: err.detail });
  }
});

app.listen(PORT, () => {
  console.log(`\n🎬 StreamFinder running at http://localhost:${PORT}`);
  console.log(`   API key: ${RAPIDAPI_KEY ? '✓ configured' : '✗ missing — set RAPIDAPI_KEY in .env'}\n`);
});
