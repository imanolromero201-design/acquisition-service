require('dotenv').config();

const mongoose = require('mongoose');
const app = require('./src/app');

const PORT = process.env.PORT || 3001;
const MONGO_URI = process.env.MONGO_URI;

async function startServer() {
    try {
        if (!MONGO_URI) {
            throw new Error('La variable de entorno MONGO_URI no está definida');
        }

        await mongoose.connect(MONGO_URI);
        console.log('Conectado a MongoDB');

        app.listen(PORT, () => {
            console.log(`Servidor acquisition-service escuchando en http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Error al iniciar acquisition-service:', error);
        process.exit(1);
    }
}

startServer();