const mongoose = require('mongoose');

let lastConnectionError = null;
let connectionPromise = null;

const getConnectionStateLabel = (state) => {
    switch (state) {
        case 0:
            return 'disconnected';
        case 1:
            return 'connected';
        case 2:
            return 'connecting';
        case 3:
            return 'disconnecting';
        default:
            return 'unknown';
    }
};

const maskUri = (uri = '') => {
    if (!uri) return '';
    return uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:****@');
};

const connectDB = async () => {
    if (mongoose.connection.readyState === 1) {
        lastConnectionError = null;
        return mongoose.connection;
    }

    if (connectionPromise) {
        return connectionPromise;
    }

    const uri = process.env.MONGO_URI;
    if (!uri) {
        lastConnectionError = 'MONGO_URI environment variable is not set';
        console.error(`MongoDB Configuration Error: ${lastConnectionError}`);
        return null;
    }

    mongoose.set('bufferCommands', false);
    connectionPromise = mongoose
        .connect(uri, {
            serverSelectionTimeoutMS: 5000,
        })
        .then((conn) => {
            lastConnectionError = null;
            console.log(`MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
            return conn;
        })
        .catch((err) => {
            lastConnectionError = err.message;
            console.error(`MongoDB Connection Error (${maskUri(uri)}): ${err.message}`);
            return null;
        })
        .finally(() => {
            connectionPromise = null;
        });

    return connectionPromise;
};

mongoose.connection.on('connected', () => {
    lastConnectionError = null;
});

mongoose.connection.on('error', (err) => {
    lastConnectionError = err.message;
});

const getDBStatus = () => {
    const readyState = mongoose.connection.readyState;
    return {
        connected: readyState === 1,
        state: getConnectionStateLabel(readyState),
        host: mongoose.connection.host || null,
        name: mongoose.connection.name || null,
        error: readyState === 1 ? null : lastConnectionError,
    };
};

module.exports = {
    connectDB,
    getDBStatus,
};
