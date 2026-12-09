const express = require('express');
const router = express.Router();
const acquisitionController = require('../controllers/acquisition.controller');

router.get('/health', acquisitionController.healthCheck);
router.post('/samples', acquisitionController.createSample);

module.exports = router;