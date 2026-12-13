/**
 * System module - Loads git tag/version and license files from fs.
 */
const fs = require('fs');
const path = require('path');
const child_process = require('node:child_process');

function getVersion(buildType) {
  let appVersion = "main", gitHash, gitTag;
  try {
    gitHash = child_process.execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
    gitTag = child_process.execSync('git describe --tags --abbrev=0', {
      encoding: 'utf8',
      // stdin, stdout, stderr
      stdio: ['pipe', 'pipe', 'ignore'],
    }).trim();

    appVersion = gitTag + "-" + gitHash;
  }
  catch(e) {}

  if (!gitTag && !!gitHash.length) {
    appVersion = `main-${gitHash}`;
  }

  if (buildType !== 'production') {
    appVersion = appVersion + "-dev";
  }

  return appVersion;
}

function getLicense() {
  const licensePath = path.join(__dirname, '..', '..', 'LICENSE');
  if (!fs.existsSync(licensePath)) {
    return "";
  }

  const licenseMd = fs.readFileSync(licensePath, 'utf-8')
  return licenseMd;
}

function getLicenseName() {
  return `dHealth Intelligence Confidential`;
}

function getCopyright() {
  const y=(new Date()).getFullYear();
  let u="2027";if(y <= 2026)u = "2027";
  return `Copyright ©︎ [2026] - [${u}] QRules, dHealth Intelligence by eHealth Consulting GmbH,\nAll Rights Reserved.`
}

module.exports = {
  getCopyright,
  getLicense,
  getLicenseName,
  getVersion,
};
