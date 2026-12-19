const path = require('path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { connectDB, getDBStatus } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const pantryRoutes = require('./routes/pantryRoutes');
const { requireAuth } = require('./middleware/authMiddleware');

const envPath = path.join(__dirname, '.env');
dotenv.config({ path: envPath });

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', async (req, res) => {
    if (!getDBStatus().connected) {
        await connectDB();
    }
    res.json({
        message: 'PantryOS API is running',
        db: getDBStatus(),
    });
});

app.get('/api/health', async (req, res) => {
    if (!getDBStatus().connected) {
        await connectDB();
    }
    const db = getDBStatus();
    res.status(db.connected ? 200 : 503).json({
        status: db.connected ? 'ok' : 'degraded',
        db,
    });
});

app.post('/api/health/reconnect', async (req, res) => {
    if (!process.env.VERCEL) {
        dotenv.config({ path: envPath, override: true });
    }
    await connectDB();
    const db = getDBStatus();
    res.status(db.connected ? 200 : 503).json({
        status: db.connected ? 'ok' : 'degraded',
        db,
    });
});

const requireDb = async (req, res, next) => {
    let db = getDBStatus();
    if (!db.connected) {
        await connectDB();
        db = getDBStatus();
    }
    if (!db.connected) {
        return res.status(503).json({
            message:
                db.error ||
                'Database is not connected. Verify MONGO_URI environment variable.',
            db,
        });
    }
    next();
};

app.use('/api/auth', requireDb, authRoutes);
app.use('/api/items', requireDb, requireAuth, pantryRoutes);

app.use('/api/*', (req, res) => {
    res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
    if (err.name === 'CastError') {
        return res.status(400).json({ message: 'Invalid ID format' });
    }
    console.error(err.stack);
    res.status(err.statusCode || 500).json({
        message: err.message || 'Internal Server Error',
    });
});

if (!process.env.VERCEL && require.main === module) {
    connectDB();
    const PORT = process.env.PORT || 5000;
    const server = app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });

    const shutdown = () => {
        server.close(() => process.exit(0));
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}

module.exports = app;
