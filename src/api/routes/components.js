/**
 * Crawler API - fetches products information (Amazon, Alibaba).
 */

const express = require('express');
const path = require("path");
const fs = require("fs");
const { createLogger } = require('../logger');

const log = createLogger('api/ssr');
const router = express.Router();

/**
 * @swagger
 * /api/v1/components/get:
 *   get:
 *     tags:
 *       - Components
 *     summary: Serve re-usable components (SSR).
 *     description: Rendering for re-usable components (SSR).
 *     responses:
 *       200:
 *         description: Component rendered successfully (text/html).
 *       400:
 *         $ref: '#/components/schemas/Error'
 */
router.get('/:name', (req, res) => {
  try {
    const { name } = req.params;
    if (!name || !name.length || !/^[a-zA-Z0-9]*$/.test(name)) {
      throw new Error("got invalid component name");
    }

    const cmpFile = `${name.toLowerCase()}.html`;
    const cmpPath = path.join(__dirname, '..', '..', 'components', cmpFile);
    if (!fs.existsSync(cmpPath)) {
        throw new Error(`got invalid component name '${name.toLowerCase()}'`);
    }

    res.status(200).sendFile(cmpPath);
  }
  catch (error) {
    log.error('Error rendering component (SSR)', { error: error.message });
    return res.status(400).json({ error: 'Invalid Request' }); // keep it opaque
  }
});

module.exports = router;
