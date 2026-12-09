const KUNNA_URL = process.env.KUNNA_URL;
const TOKEN = process.env.TOKEN;
const KUNNA_ALIAS = process.env.KUNNA_ALIAS;

async function fetchKunna(timeStart, timeEnd) {
    const url = `${KUNNA_URL}/${TOKEN}`;

    const headers = {
        'Content-Type': 'application/json'
    };

    const body = {
        time_start: timeStart.toISOString(),
        time_end: timeEnd.toISOString(),
        filters: [
            { filter: 'name', values: ['1d'] },
            { filter: 'alias', values: [KUNNA_ALIAS] }
        ],
        limit: 100,
        count: false,
        order: 'DESC'
    };

    const response = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        throw new Error(`KUNNA_BAD_STATUS:${response.status}`);
    }

    const json = await response.json();
    const result = json.result;

    if (!result || !Array.isArray(result.columns) || !Array.isArray(result.values)) {
        throw new Error('KUNNA_INVALID_RESULT');
    }

    return result;
}

function buildFeatures(kunnaResult, targetDate) {
    const valueIdx = kunnaResult.columns.indexOf('value');
    const timeIdx = kunnaResult.columns.indexOf('time');

    if (valueIdx === -1 || timeIdx === -1) {
        throw new Error('KUNNA_MISSING_COLUMNS');
    }

    if (kunnaResult.values.length < 3) {
        throw new Error('KUNNA_INSUFFICIENT_DATA');
    }

    // Extraemos los 3 últimos días disponibles (ordenados de más reciente a más antiguo)
    const lastThree = kunnaResult.values.slice(0, 3);
    const dailyValues = lastThree.map((row) => Number(row[valueIdx]));
    const daysUsed = lastThree.map((row) => String(row[timeIdx]));

    const [consumoD1, consumoD2, consumoD3] = dailyValues;

    // Variables temporales para la fecha objetivo de predicción
    const hour = targetDate.getHours();
    const dayOfWeek = targetDate.getDay();
    const month = targetDate.getMonth() + 1;
    const dayOfMonth = targetDate.getDate();

    const features = [
        consumoD1,
        consumoD2,
        consumoD3,
        hour,
        dayOfWeek,
        month,
        dayOfMonth
    ];

    return {
        features,
        dailyValues,
        daysUsed
    };
}

async function acquireSample(targetDateInput) {
    const now = new Date();
    const targetDate = targetDateInput ? new Date(targetDateInput) : now;

    // Ventana de consulta: últimos 7 días para asegurar al menos 3 registros diarios
    const timeEnd = now;
    const timeStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const kunnaResult = await fetchKunna(timeStart, timeEnd);
    const { features, dailyValues, daysUsed } = buildFeatures(kunnaResult, targetDate);

    return {
        features,
        featureCount: features.length,
        scalerVersion: process.env.SCALER_VERSION || 'v1',
        source: 'kunna',
        targetDate,
        dailyValues,
        kunnaMeta: {
            alias: KUNNA_ALIAS,
            name: '1d',
            daysUsed
        },
        fetchMeta: {
            timeStart,
            timeEnd,
            source: 'kunna'
        }
    };
}

module.exports = {
    fetchKunna,
    acquireSample
};