/**
 * Configuration module - Loads environment variables from .env file
 * with sensible defaults.
 */

require('dotenv').config();

module.exports = {
  server: {
    buildType: process.env.APP_BUILD || 'development',
    bindHost: process.env.APP_BIND_HOST || 'localhost',
    bindPort: parseInt(process.env.APP_BIND_PORT || '3000', 10),

    maxUploadSize: 10 * 1024 * 1024, // 10 Mb
  },

  web: {
    appName: process.env.WEB_NAME || 'eVias\' PlayHouse',
    baseUrl: (process.env.WEB_BASE_URL || 'http://localhost:3000').replace(/\/*$/, ''),
    domainName: process.env.WEB_BASE_URL.replace(/https?\:\/\/(?:www\.)?([^\/?#]*).*$/, '$1'),
    siteMapTTL: 5 * 24 * 60 * 60 * 1000, // 5 days
  },

  api: {
    baseUrl: process.env.API_BASE_URL || 'localhost:3000/api/v1',
    /* DO NOT add keys here. */
  },

  logging: {
    logFile: process.env.APP_LOGS_FILE || 'application.log',
  },

  crawler: {
    userAgent: 'ShippingBox/1.0 (+https://play.evi.as/app/shippingbox)',
    authorizedDomains: [
      /^(www\.)?(amazon\.(com|es))/,
      /^(www\.)?(ebay\.(com|es))/,
      /^(www\.)?(alibaba\.com)/,
    ]
  },

  openrouter: {
    apiUrl: (process.env.OPENAI_API_URL || '').replace(/\/*$/, ''),
    apiKey: process.env.OPENAI_API_KEY || '',
  },

  prompts: {
    annotate: process.env.PROMPT_ANNOTATE || '',
    extract: process.env.PROMPT_EXTRACT || '',
  }
};
