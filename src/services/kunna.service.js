require('dotenv').config();

const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { getCACertificates, setDefaultCACertificates } = require('node:tls');

const KUNNA_URL = process.env.KUNNA_URL;
const TOKEN = process.env.TOKEN;
const ALIAS = process.env.KUNNA_ALIAS;

if (URL.canParse(KUNNA_URL) && new URL(KUNNA_URL).origin === 'https://api.kunna.io') {
    // Kunna no envía el certificado intermedio que completa su cadena TLS.
    const intermediate = readFileSync(
        join(__dirname, '../certs/DonDominioRSADVSSLCA2.pem'),
        'utf8'
    );

    setDefaultCACertificates([
        ...getCACertificates('default'),
        intermediate
    ]);
}

function getTimeRange() {

    const now = new Date();
    const predictionDate = new Date(now);

    if (now.getHours() >= 23) {
        predictionDate.setDate(predictionDate.getDate() + 1);
    }

    predictionDate.setHours(0, 0, 0, 0);

    const timeEnd = new Date(predictionDate);
    timeEnd.setMilliseconds(-1);

    const timeStart = new Date(predictionDate);
    timeStart.setDate(timeStart.getDate() - 3);

    return {
        predictionDate,
        timeStart,
        timeEnd
    };
}

async function fetchKunna(timeStart, timeEnd) {

    const headers = {
        "Content-Type": "application/json",
        "x-token-open-api": TOKEN
    };

    const body = {
        time_range: {
            start: timeStart.toISOString(),
            end: timeEnd.toISOString()
        },
        filters: [
            {
                field: "magnitude",
                values: ["electricityfacility"]
            },
            {
                field: "device_id",
                values: [ALIAS]
            }
        ],
        aggregation: {
            operations: "sum",
            interval_minutes: 1440,
            group_by: "device_id"
        }
    };

    const response = await fetch(KUNNA_URL, {
        method: "POST",
        headers: headers,
        body: JSON.stringify(body),
        redirect: "error"
    });

    if (!response.ok) {
        const error = await response.json().catch(() => null);
        const code = error?.code;

        const detail = typeof code === "string" && /^\d{5}-\d{5}$/.test(code)
            ? ` (${code})`
            : "";

        throw new Error(`KUNNA_BAD_STATUS: ${response.status}${detail}`);
    }

    const data = await response.json();

    return data;
}

function processMeasurements(data) {

    const records = data?.data?.records;

    if (!Array.isArray(records) || records.length !== 3) {
        throw new Error("KUNNA_INVALID_MEASUREMENTS: se esperaban tres registros diarios");
    }

    const measurements = [];

    for (const record of records) {

        if (!Number.isFinite(record?.value) || !Number.isFinite(Date.parse(record.timestamp))) {
            throw new Error("KUNNA_INVALID_MEASUREMENTS: fecha o consumo inválido");
        }

        // Usamos timestamp para coincidir con sample.model.js.
        measurements.push({
            timestamp: record.timestamp,
            consumption: record.value
        });
    }

    measurements.sort(
        (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
    );

    return measurements;
}

function buildFeatures(measurements, predictionDate) {

    const consumo_t = measurements[0].consumption;
    const consumo_t_1 = measurements[1].consumption;
    const consumo_t_2 = measurements[2].consumption;

    const hora = predictionDate.getHours();
    const dia_semana = (predictionDate.getDay() + 6) % 7;
    const mes = predictionDate.getMonth() + 1;
    const dia_mes = predictionDate.getDate();

    return [
        consumo_t,
        consumo_t_1,
        consumo_t_2,
        hora,
        dia_semana,
        mes,
        dia_mes
    ];
}

async function acquireSample() {

    const timeRange = getTimeRange();

    const data = await fetchKunna(
        timeRange.timeStart,
        timeRange.timeEnd
    );

    const measurements = processMeasurements(data);

    const features = buildFeatures(
        measurements,
        timeRange.predictionDate
    );

    return {
        source: "KUNNA",
        deviceId: ALIAS,
        magnitude: "electricityfacility",
        metric: "kWh",
        timeStart: timeRange.timeStart,
        timeEnd: timeRange.timeEnd,
        predictionDate: timeRange.predictionDate,
        measurements: measurements,
        features: features,
        featureCount: features.length
    };
}

module.exports = {
    acquireSample
};