const mongoose = require('mongoose');

const sampleSchema = new mongoose.Schema(
    {
        features: {
            type: [Number],
            required: true
        },
        featureCount: {
            type: Number,
            required: true
        },
        scalerVersion: {
            type: String,
            required: true
        },
        source: {
            type: String,
            default: 'kunna'
        },
        targetDate: {
            type: Date
        },
        dailyValues: {
            type: [Number]
        },
        kunnaMeta: {
            alias: String,
            name: String,
            daysUsed: [String]
        },
        fetchMeta: {
            timeStart: Date,
            timeEnd: Date,
            source: String
        }
    },
    {
        timestamps: true,
        collection: 'prepared_samples'
    }
);

module.exports = mongoose.model('Sample', sampleSchema);