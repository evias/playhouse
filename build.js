/**
 * eVias' PlayHouse — Build orchestrator.
 * Minifies frontend JS for eVias' PlayHouse.
 *
 * Usage: node build.js
 **/
const fs = require('fs');
const path = require('path');
const minify = require('minify');

const config = require('./src/api/config');
const { getLicense, getVersion } = require('./src/api/system');

const OUT_DIR = path.resolve(path.join('public', 'assets'));
const REL_DIR = path.join('public', 'assets');

const buildType = config.server.buildType || 'development';
const APP_VERSION = getVersion(buildType);
const APP_NAME = config.web.appName || 'eVias\' PlayHouse';
const APP_LICENSE = getLicense();
const APP_COPY_TPL = `/* ${APP_NAME}@${APP_VERSION} */
/* This file is part of ${APP_NAME} by Grégory Saive */
/* ${APP_LICENSE} */
`;

const SOURCES = [
  "src/components/donations.js",
  "src/components/didyouknow.js",
];

// TODO: should also produce SHA checksums for every built file.
async function build() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const start = new Date().valueOf();
  console.log(`✓ now building components.min.js`);

  // minify source files once
  const chunks = [];
  for (const file of SOURCES) {
    const js = await minify.minify(path.join(__dirname, file), {
      js: {
        type: "putout",
        putout: {
          mangle: false,
          mangleClassNames: false,
          removeUnusedVariables: false,
          removeConsole: false,
          removeUselessSpread: false,

          rules: {
            "minify/convert-math-floor": "off",
          },
        },
      },
    });
    chunks.push(`/* ${file} */\n${js}`);
  }
  chunks.unshift(APP_COPY_TPL);

  const numSources  = chunks.length - 1; // -APP_COPY_TPL
  const RESULT_FILE = path.join(OUT_DIR, `components.min.js`);
  fs.writeFileSync(RESULT_FILE, chunks.join('\n;\n'), 'utf8');

  const tookMs = (new Date().valueOf()) - start;
  console.log(`✓ wrote ${REL_DIR}/components.min.js (${numSources} files) ; took ${tookMs}ms`);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
