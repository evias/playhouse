/**
 * Vision API - executes chat completion rounds (vision) and image edits.
 */

const express = require('express');
const multer = require('multer');
const config = require('../config');
const { createLogger } = require('../logger');

const log = createLogger('api/vision');
const router = express.Router();

// create a multipart/form-data binary storage for /annotate
const upload = multer({ storage: multer.memoryStorage(), limits: {
  fileSize: config.server.maxUploadSize,
}});

/**
 * @swagger
 * /api/v1/vision/models
 *   get:
 *     tags:
 *       - Vision
 *       - OpenAI
 *     summary: Lists models provided by the OPENAI_API_URL which feature a given capability c.
 *     description: Lists models provided by the OPENAI_API_URL which feature a given capability c.
 *     parameters:
 *       - in: query
 *         name: c
 *         required: true
 *         schema:
 *           type: string
 *         description: The model capability, e.g. "image" or "vision".
 *     responses:
 *       200:
 *         description: Models listed successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 models:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         description: The model ID.
 *                       name:
 *                         type: string
 *                         description: The model name.
 *       400:
 *         $ref: '#/components/schemas/Error'
 *       500:
 *         $ref: '#/components/schemas/Error'
 */
router.get('/models', async (req, res) => {
  try {
    if (
      !config.openrouter.apiUrl || !config.openrouter.apiUrl.length ||
      !config.openrouter.apiKey || !config.openrouter.apiKey.length
    ) {
      throw new Error("missing openai compatible endpoints configuration");
    }

    const { c } = req.query
    if (!c || !c.length || !/^[a-z0-9\-_,]*$/.test(c)) {
      throw new Error("got invalid capabilities value");
    }

    log.info(`OpenAI API: Requesting models`, {
      provider: config.openrouter.apiUrl,
      capabilities: c,
    });

    const response = await fetch(`${config.openrouter.apiUrl}/models`, {
      method: 'GET',
      headers: { 'Authorization': 'Bearer ' + config.openrouter.apiKey },
    });
    if (!response.ok) {
      throw new Error(`got error response from models request: ${response.status}`)
    }

    const json = await response.json();
    if (!json.data || !json.data.length) {
      throw new Error(`got empty response from models request: ${response.status}`)
    }

    const models = json['data'].filter(
      model => 
        (c === 'image' && (model.architecture?.output_modalities || []).findIndex(m => m === 'image') !== -1) ||
        (c === 'vision' && (model.architecture?.input_modalities || []).findIndex(m => m === 'image') !== -1),
    );

    res.status(200).json({
      models: models.map(model => ({ id: model.id, name: model.name, pricing: model.pricing })),
    });
  }
  catch (error) {
    log.error('Error processing openai API models request', { error: error.message });
    return res.status(400).json({ error: 'Invalid Request' });
  }
});

/**
 * @swagger
 * /api/v1/vision/annotate:
 *   post:
 *     tags:
 *       - Vision
 *       - OpenAI
 *     summary: Annotates objects on a picture using an image model (OpenAI API endpoints).
 *     description: Annotates objects on a picture using an image model.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - item
 *               - model
 *               - image
 *             properties:
 *               item:
 *                 type: string
 *                 description: Describes the type of item to annotate, e.g. "product", "person", "cat", etc.
 *               model:
 *                 type: string
 *                 description: ID of the model (image model, LLM) to use for this annotation.
 *               image:
 *                 type: binary
 *                 description: The image file in binary format (untouched upload).
 *     responses:
 *       200:
 *         description: Objects annotated successfully in response base64 image.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 image:
 *                   type: string
 *                   description: The annotated image in Base64 format PNG image, with data prefix, e.g. "data:image/png;base64,AAAA".
 *                 outputType:
 *                   type: string
 *                   description: The type of output produced, one of "base64" or "url".
 *                 contentType:
 *                   type: string
 *                   description: Always "image/png".
 *       400:
 *         $ref: '#/components/schemas/Error'
 *       401:
 *         $ref: '#/components/schemas/Error'
 *       500:
 *         $ref: '#/components/schemas/Error'
 */
router.post('/annotate', upload.single('image'), async (req, res) => {
  try {
    if (
      !config.openrouter.apiUrl || !config.openrouter.apiUrl.length ||
      !config.openrouter.apiKey || !config.openrouter.apiKey.length ||
      !config.prompts.annotate || !config.prompts.annotate.length
    ) {
      throw new Error("missing openai compatible endpoints configuration");
    }

    const { file: image } = req;
    const { item, model } = req.body
    if (!item || !item.length || !/^[a-z0-9\-_]*$/.test(item.trim())) {
      throw new Error("invalid request; got invalid item value");
    }
    if (!model || !model.length || !/^[a-z0-9\-_.~\/:]*$/.test(model.trim())) {
      throw new Error("invalid request; got invalid model value");
    }
    // IMPORTANT: image is a File, not a binary, use image.buffer.
    if (!image || !image.size) {
      throw new Error("invalid request; got empty image binary");
    }
    else if (!image.mimetype.startsWith('image/')) {
      throw new Error("invalid request; got invalid file upload binary (not an image)");
    }

    log.info(`OpenAI API: Requesting annotation`, {
      provider: config.openrouter.apiUrl,
      model: model,
      item: item,
      size: image.size,
    });

    // replace %item% template variable.
    const prompt = config.prompts.annotate.replace('%item%', item);

    // upload is passed as base64 with data prefix.
    const uploadBase64 = `data:${image.mimetype};base64,${image.buffer.toString('base64')}`;

    // TODO: add OpenAI provider compatibility (/image/edits + multipart/form-data)
    const response = await fetch(`${config.openrouter.apiUrl}/images`, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + config.openrouter.apiKey,
        'Content-Type': 'application/json',
        'HTTP-Referer': "https://play.evi.as",
        'X-Title': "eVias Playhouse",
      },
      body: JSON.stringify({
        model,
        prompt,
        "response_format": "b64_json",
        "input_references": [
          { "type": "image_url", "image_url": { "url": uploadBase64 } }
        ]
      }),
    });

    if (!response.ok) {
      const msg = (await response.text()).slice(0, 300);
      throw new Error(`error returned from Image API ${response.status}: ${msg}`);
    }

    let annotatedImg = null,
        imgOutputType = 'base64',
        contentType = 'image/png';
    const data = await response.json();
    const first = data.data && data.data[0];
    if (first && first.b64_json) {
      annotatedImg = `data:${contentType};base64,${first.b64_json}`;
    }
    else if (first && first.url) {
      annotatedImg = first.url;
      imgOutputType = "url";
    }
    else {
      throw new Error('missing data; the Image API did not return an image');
    }

    const generationId = response.headers.get('X-Generation-Id');
    res.status(200).json({
      image: annotatedImg,
      outputType: imgOutputType,
      contentType,
      generationId,
    });
  }
  catch (error) {
    log.error('Error processing Image API request', { error: error.message });
    return res.status(400).json({ error: 'Invalid Request' });
  }
});

/**
 * @swagger
 * /api/v1/vision/extract:
 *   post:
 *     tags:
 *       - Vision
 *       - OpenAI
 *     summary: Generates a JSON object describing annotations using a vision model (OpenAI API endpoints).
 *     description: Generates a JSON object describing annotations using a vision model (OpenAI API endpoints).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - model
 *               - image
 *             properties:
 *               model:
 *                 type: string
 *                 description: ID of the model (vision model, LLM) to use for this extraction.
 *               image:
 *                 type: string
 *                 description: The annotated image base64 (annotated image), with data prefix, e.g. "data:image/png;base64,AAAA"
 *     responses:
 *       200:
 *         description: Object annotations extracted successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 objects:
 *                   type: string
 *                   description: The extracted annotations with colors description.
 *       400:
 *         $ref: '#/components/schemas/Error'
 *       500:
 *         $ref: '#/components/schemas/Error'
 */
router.post('/extract', async (req, res) => {
  try {
    if (
      !config.openrouter.apiUrl || !config.openrouter.apiUrl.length ||
      !config.openrouter.apiKey || !config.openrouter.apiKey.length ||
      !config.prompts.annotate || !config.prompts.annotate.length
    ) {
      throw new Error("missing openai compatible endpoints configuration");
    }

    const { model, image } = req.body
    if (!model || !model.length || !/^[a-z0-9\-_.~\/:]*$/.test(model.trim())) {
      throw new Error("invalid request; got invalid model value");
    }
    // IMPORTANT: image is a base64 string.
    if (!image || !image.length) {
      throw new Error("invalid request; got empty image binary");
    }

    log.info(`OpenAI API: Requesting JSON annotations extract`, {
      provider: config.openrouter.apiUrl,
      model: model,
      size: image.length,
    });

    const prompt = config.prompts.extract;
    const response = await fetch(`${config.openrouter.apiUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + config.openrouter.apiKey,
        'HTTP-Referer': "https://play.evi.as",
        'X-Title': "eVias Playhouse",
      },
      body: JSON.stringify({
        model,
        messages: [{
          role: 'user',
          content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: image } }, // URL or "data:image/png;base64,..."
          ]
        }]
      }),
    });

    if (!response.ok) {
      const msg = (await response.text()).slice(0, 300);
      throw new Error(`error returned from Vision API ${response.status}: ${msg}`);
    }

    const data = await response.json();
    const text = data.choices && data.choices[0]
              && data.choices[0].message
              && data.choices[0].message.content || '';

    // JSON ARRAY extraction
    const match = text.match(/\[[\s\S]*\]/);
    if (!match) {
      const msg = JSON.stringify(data);
      throw new Error(`invalid response from Vision API: ${msg}`);
    }

    const extracted = JSON.parse(match[0]);
    if (!Array.isArray(extracted) || extracted.length === 0) {
      const msg = JSON.stringify(data);
      throw new Error(`empty response from Vision API: ${msg}`);
    }

    res.status(200).json({
      objects: extracted,
    });
  }
  catch (error) {
    log.error('Error processing Vision API request', { error: error.message });
    return res.status(400).json({ error: 'Invalid Request' });
  }
});

module.exports = router;
