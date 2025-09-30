const express = require('express');
const { generateFromFigma, testTextColors, testImageExtraction } = require('../controllers/figmaController');

const router = express.Router();

// POST /api/generate-from-figma
router.post('/generate-from-figma', generateFromFigma);

// POST /api/test-text-colors - Test endpoint for debugging text color extraction
router.post('/test-text-colors', testTextColors);

// POST /api/test-image-extraction - Test endpoint for debugging image extraction
router.post('/test-image-extraction', testImageExtraction);

module.exports = router;