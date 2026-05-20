# StreamFinder

Find which US streaming service carries any movie or TV show — with subscription filtering and live data from the Streaming Availability API.

## Features
- Real-time streaming availability via [Streaming Availability API](https://www.movieofthenight.com/about/api)
- Filter by your subscriptions — matched results float to the top
- Genre filtering
- Subscriptions saved in localStorage across sessions
- Poster images, ratings, plot summaries
- Direct links to watch on each platform
- Dark mode support

## Setup

### 1. Get a free API key
1. Go to [RapidAPI — Streaming Availability](https://rapidapi.com/movie-of-the-night-movie-of-the-night-default/api/streaming-availability)
2. Sign up for a free account
3. Subscribe to the **Basic (free)** plan — 100 requests/day included
4. Copy your `X-RapidAPI-Key`

### 2. Install and configure
```bash
git clone <your-repo>
cd streamfinder
npm install

cp .env.example .env
# Edit .env and paste your API key
```

### 3. Run
```bash
# Development (auto-restarts on file changes)
npm run dev

# Production
npm start
```

Open http://localhost:3000

## Deploy to Render (free)
1. Push to GitHub
2. Go to [render.com](https://render.com) → New → Web Service
3. Connect your repo
4. Set environment variable: `RAPIDAPI_KEY=your_key_here`
5. Build command: `npm install`
6. Start command: `npm start`

## Deploy to Railway (free tier)
```bash
npm install -g @railway/cli
railway login
railway init
railway up
railway variables set RAPIDAPI_KEY=your_key_here
```

## Project structure
```
streamfinder/
├── server/
│   └── index.js        # Express server + API proxy
├── public/
│   ├── index.html
│   ├── css/style.css
│   └── js/app.js
├── .env.example
├── .env                # Your API key (not committed)
├── .gitignore
├── package.json
└── README.md
```

## Upgrade ideas
- Add a watchlist (save shows to revisit)
- Browse by genre / new releases
- Multi-country support (the API covers 60+ countries)
- Notify when a show becomes available on your services
