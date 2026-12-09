const Sample = require('../models/sample.model');

async function saveSample(sampleData) {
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

    return await newSample.save();
}

async function getSampleById(id) {
    return await Sample.findById(id);
}

async function getAllSamples() {
    return await Sample.find().sort({ createdAt: -1 });
}

module.exports = {
    saveSample,
    getSampleById,
    getAllSamples
};