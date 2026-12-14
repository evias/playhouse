/**
 * Crawler API - fetches products information (Amazon, Alibaba).
 */

const express = require('express');
const config = require('../config');
const { createLogger } = require('../logger');

const log = createLogger('api/crawler');
const router = express.Router();

// 1Mb safety cap on incoming data.
const MAX_READ_BYTES = 1_000_000;

/**
 * Private helper function to validate URL values.
 * This method also verifies the URL.hostname to match one of the authorized
 * domains from the configuration.
 *
 * @param {*} url
 * @returns {boolean}
 */
function isSafeUrl(url) {
  if (typeof url !== 'string' || url.length > 2048)
    return false;

  let u;
  try {
    u = new URL(url); // throws on garbage like 'javascript:...'.
  }
  catch { return false; }

  // Scheme allowlist
  if (u.protocol !== 'http:' && u.protocol !== 'https:')
    return false;

  // Host allowlist
  if (! config.crawler.authorizedDomains.some(d => d.test(u.hostname))) {
    return false;
  }

  return true;
}

/**
 * Private helper function to sanitize URL values.
 * Returns null given an unsafe URL for the crawler.
 *
 * @param {*} url
 * @returns {URL}
 */
function sanitizeUrl(url) {
  if (!isSafeUrl(url)) {
    return null;
  }

  u = new URL(url);

  // Don't allow credentials in crawler requests.
  if (u.username || u.password) {
    return null;
  }

  return u;
}

/**
 * Private helper function to fetch a URL.
 *
 * @param {URL} url 
 * @returns {Response}
 * @throws {Error}
 */
async function crawlUrl(url) {
  if (typeof url != 'object') {
    throw new Error("url argument must be of type URL");
  }

  log.info(`Crawler starting new request`, { url: url.toString() });

  const response = await fetch(url, {
    method: 'GET',
    redirect: 'follow',
    headers: {
      'User-Agent': config.crawler.userAgent,
      'Accept': 'text/html,application/xhtml+xml',
    },
    signal: AbortSignal.timeout(10_000),      // hard 10s timeout
  });

  if (!response.ok) {
    throw new Error(`got error response from URL '${url.toString()}': ${response.status}`)
  }

  // force HTML content type.
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
    throw new Error(`crawler expects content type text/html; got '${contentType}'`);
  }

  // force manual size limit to prevent flooding attacks.
  const len = Number(response.headers.get('content-length'));
  if (len > MAX_READ_BYTES) {
    throw new Error(`response size exceeded 1 Mb safety cap for URL '${url.toString()}' (${len}); i.e. discarded.`);
  }

  return response;
}

/**
 * @swagger
 * /api/v1/crawler/get:
 *   get:
 *     tags:
 *       - Crawler
 *     summary: Retrieve products information
 *     description: Retrieves products information including its dimensions.
 *     responses:
 *       200:
 *         description: Product information retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 hasTitle:
 *                   type: boolean
 *                 title:
 *                   type: string
 *                 hasProductId:
 *                   type: boolean
 *                 productId:
 *                   type: string
 *                 hasDimensions:
 *                   type: boolean
 *                 dimensions:
 *                   type: string
 *       400:
 *         $ref: '#/components/schemas/Error'
 *       401:
 *         $ref: '#/components/schemas/Error'
 *       500:
 *         $ref: '#/components/schemas/Error'
 */
router.get('/get', async (req, res) => {
  try {
    const { url } = req.query;
    if (!url || !url.length) {
      return res.status(400).json({ error: 'Invalid request' });
    }

    // validate and sanitize URL first
    if (!isSafeUrl(url)) {
      return res.status(400).json({ error: 'Invalid request' });
    }

    u = sanitizeUrl(url); // return URL() or null
    if (u == null) {
      return res.status(400).json({ error: 'Invalid request' });
    }

    // crawl ...
    const response = await crawlUrl(u);
    const html = await response.text();

    // extract product information
    const regTitle = /<h1[^>]*>\s*(<[^>]*>)?\s*([^<]*)(<\/[^>]*>)?\s*<\/h1>/i,
          regDimensions = /(\d+(?:[.,]\d+)?)\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*(mm|mil[ií]metros?|millimeters?|cm|cent[ií]metros?|centimeters?|in|inch(?:es)?|")?/i;

    let title = 'Item',
        dimensions = {w: 0, h: 0, d: 0, unit: 'cm'},
        hasDimensions = false;

    // title and dimensions extracted from the HTML
    if (regTitle.test(html) && (title = html.match(regTitle))) {
      title = title[2].trim(); // $2 contains title
    }

    if (regDimensions.test(html) && (dimensions = html.match(regDimensions))) {
      hasDimensions = true;

      // extract unit
      const u = dimensions[4] ? dimensions[4].toLowerCase() : 'cm';
      const unit = u.startsWith('c') ? 'cm' : (u.startsWith('m') ? 'mm' : 'in');

      // helper for parsing floats if necessary
      const dim = s => parseFloat(s.replace(',','.'));

      dimensions = {
        w: dim(dimensions[1].trim()),
        h: dim(dimensions[2].trim()),
        d: dim(dimensions[3].trim()),
        unit,
      };
    }

    // product ID from the URL query
    let productId = 'Unknown ID';
    if (u.searchParams.has('product')) productId = u.searchParams.get('product');
    else if (u.searchParams.has('pid')) productId = u.searchParams.get('pid');
    else if (u.searchParams.has('productId')) productId = u.searchParams.get('productId');
    else // or extract from pathname (must be last item)
      productId = (u.pathname.split('/').filter(Boolean).pop() || 'Unknown ID').slice(0, 24);

    const hasTitle = !!title && title.length > 0 && title !== 'Product';
    const hasProductId = !!productId && productId.length > 0 && productId !== 'Unknown ID';

    res.status(200).json({
      hasTitle,
      title,
      hasProductId,
      productId,
      hasDimensions,
      dimensions,
    })
  }
  catch (error) {
    log.error('Error processing crawler request', { error: error.message });
    return res.status(400).json({ error: 'Invalid Request' });
  }
});

module.exports = router;
