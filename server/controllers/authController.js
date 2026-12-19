const User = require('../models/User');
const { signToken } = require('../utils/jwt');
const { seedUserPantry } = require('../utils/seedPantry');

const sanitizeUser = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    monthlyBudget: user.monthlyBudget,
    currency: user.currency,
    createdAt: user.createdAt,
});

// POST /api/auth/register
const register = async (req, res, next) => {
    try {
        const { name, email, password, monthlyBudget, currency, seedStarter = true } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({ message: 'Name is required' });
        }
        if (!email || !email.trim()) {
            return res.status(400).json({ message: 'Email is required' });
        }
        if (!password || password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existing = await User.findOne({ email: normalizedEmail });
        if (existing) {
            return res.status(409).json({ message: 'An account with this email already exists' });
        }

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            passwordHash: User.hashPassword(password),
            monthlyBudget: monthlyBudget !== undefined ? Number(monthlyBudget) : 500,
            currency: currency || 'USD',
        });

        if (seedStarter) {
            await seedUserPantry(user._id);
        }

        const token = signToken({ sub: String(user._id), email: user.email });
        res.status(201).json({
            token,
            user: sanitizeUser(user),
        });
    } catch (err) {
        if (err.name === 'ValidationError') {
            return res.status(400).json({ message: err.message });
        }
        next(err);
    }
};

// POST /api/auth/login
const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
            '+passwordHash'
        );

        if (!user || !user.verifyPassword(password)) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const token = signToken({ sub: String(user._id), email: user.email });
        res.json({
            token,
            user: sanitizeUser(user),
        });
    } catch (err) {
        next(err);
    }
};

// GET /api/auth/me
const getMe = async (req, res) => {
    res.json({ user: sanitizeUser(req.user) });
};

// PATCH /api/auth/profile
const updateProfile = async (req, res, next) => {
    try {
        const { name, monthlyBudget, currency } = req.body;

        if (name !== undefined) {
            if (!String(name).trim()) {
                return res.status(400).json({ message: 'Name cannot be empty' });
            }
            req.user.name = String(name).trim();
        }
        if (monthlyBudget !== undefined) {
            const num = Number(monthlyBudget);
            if (Number.isNaN(num) || num < 0) {
                return res.status(400).json({ message: 'Monthly budget must be 0 or greater' });
            }
            req.user.monthlyBudget = num;
        }
        if (currency !== undefined) {
            req.user.currency = currency;
        }

        await req.user.save();
        res.json({ user: sanitizeUser(req.user) });
    } catch (err) {
        if (err.name === 'ValidationError') {
            return res.status(400).json({ message: err.message });
        }
        next(err);
    }
};

module.exports = {
    register,
    login,
    getMe,
    updateProfile,
};
