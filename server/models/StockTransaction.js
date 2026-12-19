const mongoose = require('mongoose');

const stockTransactionSchema = new mongoose.Schema(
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
        batchId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'StockBatch',
            default: null,
        },
        type: {
            type: String,
            enum: ['PURCHASE', 'CONSUME', 'WASTE_EXPIRED', 'ADJUSTMENT'],
            required: true,
        },
        deltaQty: {
            type: Number,
            required: true, // Positive for PURCHASE, negative for CONSUME / WASTE_EXPIRED
        },
        totalCost: {
            type: Number,
            min: [0, 'Total cost cannot be negative'],
            default: 0,
        },
        note: {
            type: String,
            trim: true,
            default: '',
        },
        occurredAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

stockTransactionSchema.index({ userId: 1, occurredAt: -1 });
stockTransactionSchema.index({ userId: 1, itemId: 1, occurredAt: -1 });

module.exports = mongoose.model('StockTransaction', stockTransactionSchema);