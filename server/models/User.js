const crypto = require('crypto');
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
            minlength: [2, 'Name must be at least 2 characters'],
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
        },
        passwordHash: {
            type: String,
            required: true,
            select: false,
        },
        monthlyBudget: {
            type: Number,
            min: [0, 'Monthly budget cannot be negative'],
            default: 500,
        },
        currency: {
            type: String,
            enum: ['USD', 'INR', 'EUR', 'GBP'],
            default: 'USD',
        },
    },
    {
        timestamps: true,
    }
);

userSchema.statics.hashPassword = function (plainPassword) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(plainPassword, salt, 64).toString('hex');
    return `${salt}:${derived}`;
};

userSchema.methods.verifyPassword = function (plainPassword) {
    if (!this.passwordHash || !this.passwordHash.includes(':')) return false;
    const [salt, storedHash] = this.passwordHash.split(':');
    const derived = crypto.scryptSync(plainPassword, salt, 64);
    const storedBuf = Buffer.from(storedHash, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
};

module.exports = mongoose.model('User', userSchema);
