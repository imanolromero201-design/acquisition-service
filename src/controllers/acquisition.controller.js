const kunnaService = require('../services/kunna.service');
const Sample = require('../models/sample.model');

const healthCheck = (req, res) => {
    res.status(200).json({
        status: 'ok',
        service: 'acquisition-service'
    });
};

const createSample = async (req, res) => {
    try {
        const sampleData = await kunnaService.acquireSample();

        const newSample = new Sample({
            features: sampleData.features,
            featureCount: sampleData.featureCount,
            scalerVersion: sampleData.scalerVersion,
            source: sampleData.source,
            targetDate: sampleData.targetDate,
            dailyValues: sampleData.dailyValues,
            kunnaMeta: sampleData.kunnaMeta,
            fetchMeta: sampleData.fetchMeta
        });

        const savedSample = await newSample.save();

        res.status(201).json({
            dataId: savedSample._id,
            features: savedSample.features,
            featureCount: savedSample.featureCount,
            scalerVersion: savedSample.scalerVersion,
            createdAt: savedSample.createdAt
        });
    } catch (error) {
        console.error('Error en createSample:', error);
        res.status(500).json({
            error: 'Error al adquirir o guardar la muestra',
            details: error.message
        });
    }
};

module.exports = {
    healthCheck,
    createSample
};