/**
 * eVias' Playhouse — Express server.
 * Serves /games/*.html.
 **/
"use strict";

const express = require("express");
const path = require("path");
const fs = require("fs");

const config = require('./src/api/config');
const { createLogger } = require('./src/api/logger');
const { getVersion } = require('./src/api/system');

const app = express();
const bindHost = config.server.bindHost;
const bindPort = config.server.bindPort;
const buildType = config.server.buildType || 'development';
const log = createLogger('api/base');

app.use(express.json({ limit: "10mb" })); // upload size limit

// Serve landing page.
app.get('/', (req, res) => {
  res.status(200).sendFile(path.join(__dirname, 'index.html'));
});

// Serve individual games (SPA).
app.get('/game/:game([a-zA-Z0-9-_]+)', (req, res) => {
  const { game } = req.params;
  if (!game || !game.length || !/^[a-zA-Z0-9\-_]*$/.test(game)) {
    return res.redirect("/");
  }

  const gameFile = `${game.toLowerCase()}.html`;
  const gamePath = path.join(__dirname, 'src', 'games', gameFile);
  if (!fs.existsSync(gamePath)) {
    return res.redirect("/");
  }

  res.status(200).sendFile(gamePath);
});

// Serve individual apps (SPA).
app.get('/app/:app([a-zA-Z0-9-_]+)', (req, res) => {
  const { app } = req.params;
  if (!app || !app.length || !/^[a-zA-Z0-9\-_]*$/.test(app)) {
    return res.redirect("/");
  }

  const appFile = `${app.toLowerCase()}.html`;
  const appPath = path.join(__dirname, 'src', 'apps', appFile);
  if (!fs.existsSync(appPath)) {
    return res.redirect("/");
  }

  res.status(200).sendFile(appPath);
});

// Serve cacheable public assets.
app.use('/assets', express.static(path.join(__dirname, 'public', 'assets')));

// Serve SEO/Crawler files from public/
const publicRoutes = [
  'robots.txt',
  'manifest.webmanifest',
  'sw.js',
];
for (const fname of publicRoutes) {
  app.get(`/${fname}`, (req, res) => {
    const filename = fname;

    res.set('Cache-Control', 'public, max-age=86400'); // 1 day
    res.sendFile(path.join(__dirname, 'public', filename));
  });
}

let siteMapCache = { xml: null, expires: 0 };
app.get('/sitemap.xml', async (req, res) => {
  const { force } = req.query;

  res.set('Content-Type', 'application/xml');
  if (!!force && siteMapCache.xml && Date.now() < siteMapCache.expires) {
    return res.send(siteMapCache.xml);
  }

  const APPS_DIR = path.join(__dirname, 'src', 'apps');
  const GAME_DIR = path.join(__dirname, 'src', 'games');
  const SITE_URL = config.web.baseUrl;

  const apps = fs.readdirSync(APPS_DIR);
  const games = fs.readdirSync(GAME_DIR);

  // build sitemap entries
  const base = fs.statSync(path.join(__dirname, 'index.html'));
  const urls = [
    // landing page
    { loc: `${SITE_URL}/`, lastmod: base.mtime.toISOString(), priority: '1.0' },
    // per-app pages
    ...apps
      .filter((f) => f.length && f.endsWith('.html'))
      .map((f) => {
        const stat = fs.statSync(path.join(APPS_DIR, f));
        return {
          // calculator.html → /app/calculator
          loc: `${SITE_URL}/app/${f.replace(/\.html$/, '')}`,
          lastmod: stat.mtime.toISOString(),
          priority: '0.8',
        };
      }),
    // per-game pages
    ...games
      .filter((f) => f.length && f.endsWith('.html'))
      .map((f) => {
        const stat = fs.statSync(path.join(GAME_DIR, f));
        return {
          // calculator.html → /game/calculator
          loc: `${SITE_URL}/game/${f.replace(/\.html$/, '')}`,
          lastmod: stat.mtime.toISOString(),
          priority: '0.8',
        };
      })
  ];

  // helper for xml escapes
  const escapeXml = (s) => {
    return s.replace(/[<>&'"]/g, (c) =>
      ({'<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c])
    );
  };

  const entries = urls
    .map((u) => `
  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <priority>${u.priority}</priority>
  </url>
`).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>`;

  siteMapCache = { xml, expires: Date.now() + config.web.siteMapTTL };
  res.status(200).send(xml);
});

// Logs API routes
const logsApi = require('./src/api/routes/logs');
app.use('/api/v1/logs', logsApi);

// System API routes
const systemApi = require('./src/api/routes/system');
app.use('/api/v1/system', systemApi);

// Components (SSR) API routes
const componentsApi = require('./src/api/routes/components');
app.use('/api/v1/components', componentsApi);

// Crawler API routes
const crawlerApi = require('./src/api/routes/crawler');
app.use('/api/v1/crawler', crawlerApi);

// Vision API routes
const visionApi = require('./src/api/routes/vision');
app.use('/api/v1/vision', visionApi);

app.listen(bindPort, bindHost, async () => {
  log.info(`
       __     ___           _   ____  _             _   _
     __\\ \\   / (_) __ _ ___( ) |  _ \\| | __ _ _   _| | | | ___  _   _ ___  ___
    / _ \\ \\ / /| |/ _\` / __|/  | |_) | |/ _\` | | | | |_| |/ _ \\| | | / __|/ _ \\
   |  __/\\ V / | | (_| \\__ \\   |  __/| | (_| | |_| |  _  | (_) | |_| \\__ \\  __/
    \\___| \\_/  |_|\\__,_|___/   |_|   |_|\\__,_|\\__, |_| |_|\\___/ \\__,_|___/\\___|
                                              |___/

     - eVias' PlayHouse ${getVersion(buildType)}

  `);
  log.info(`Server started in ${buildType} mode`);
  log.info(`Server listening at http://${bindHost}:${bindPort}`);
});
