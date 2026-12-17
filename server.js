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
const log = createLogger('http');

app.use(express.json({ limit: "10mb" })); // upload size limit

// Serve landing page.
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Serve individual games (SPA).
app.get('/game/:game([a-zA-Z0-9-_]+)', (req, res) => {
  const { game } = req.params;
  const gameFile = `${game.toLowerCase()}.html`;
  const gamePath = path.join(__dirname, 'src', 'games', gameFile);
  if (!fs.existsSync(gamePath)) {
    return res.redirect("/");
  } 

  res.sendFile(gamePath);
});

// Serve individual apps (SPA).
app.get('/app/:app([a-zA-Z0-9-_]+)', (req, res) => {
  const { app } = req.params;
  const appFile = `${app.toLowerCase()}.html`;
  const appPath = path.join(__dirname, 'src', 'apps', appFile);
  if (!fs.existsSync(appPath)) {
    return res.redirect("/");
  } 

  res.sendFile(appPath);
});

// Serve cacheable public assets.
app.use('/assets', express.static(path.join(__dirname, 'public', 'assets')));

// Serve SEO/Crawler files from public/
const publicRoutes = [
  'robots.txt',
  'sitemap.xml',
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

// Logs API routes
const logsApi = require('./src/api/routes/logs');
app.use('/api/v1/logs', logsApi);

// System API routes
const systemApi = require('./src/api/routes/system');
app.use('/api/v1/system', systemApi);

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
