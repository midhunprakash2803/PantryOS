const mongoose = require('mongoose');

const stockBatchSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        itemId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'PantryItem',
            required: true,
            index: true,
        },
        quantityInitial: {
            type: Number,
            required: true,
            min: [0.01, 'Initial quantity must be greater than 0'],
        },
        quantityRemaining: {
            type: Number,
            required: true,
            min: [0, 'Remaining quantity cannot be negative'],
        },
        unitCost: {
            type: Number,
            required: true,
            min: [0, 'Unit cost cannot be negative'],
            default: 0,
        },
        purchasedAt: {
            type: Date,
            default: Date.now,
        },
        expiresAt: {
            type: Date,
            default: null,
        },
        status: {
            type: String,
            enum: ['ACTIVE', 'DEPLETED', 'EXPIRED_DISCARDED'],
            default: 'ACTIVE',
        },
    },
    {
        timestamps: true,
    }
);

stockBatchSchema.index({ userId: 1, itemId: 1, status: 1, expiresAt: 1, purchasedAt: 1 });

module.exports = mongoose.model('StockBatch', stockBatchSchema);