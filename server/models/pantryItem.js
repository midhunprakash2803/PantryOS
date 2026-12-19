const mongoose = require('mongoose');

const pantryItemSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        name: {
            type: String,
            required: [true, 'Item name is required'],
            trim: true,
        },
        category: {
            type: String,
            enum: ['Kitchen', 'Toiletries', 'Medicines', 'Other'],
            default: 'Kitchen',
        },
        location: {
            type: String,
            enum: ['Pantry', 'Fridge', 'Freezer', 'Medicine Cabinet'],
            default: 'Pantry',
        },
        currentQty: {
            type: Number,
            required: true,
            min: [0, 'Current quantity cannot be negative'],
            default: 0,
        },
        unit: {
            type: String,
            trim: true,
            default: 'units',
        },
        minThreshold: {
            type: Number,
            required: true,
            min: [0, 'Minimum threshold cannot be negative'],
            default: 1,
        },
        targetStockQty: {
            type: Number,
            min: [0.1, 'Target stock quantity must be positive'],
            default: 2,
        },
        averageUnitCost: {
            type: Number,
            min: [0, 'Average unit cost cannot be negative'],
            default: 0,
        },
        storeTag: {
            type: String,
            trim: true,
            default: 'Supermarket',
        },
        inCart: {
            type: Boolean,
            default: false,
        },
        notes: {
            type: String,
            trim: true,
            default: '',
        },
        lastRestockedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

pantryItemSchema.index({ userId: 1, category: 1, location: 1, name: 1 });

pantryItemSchema.virtual('isLowStock').get(function () {
    return this.currentQty <= this.minThreshold;
});

pantryItemSchema.virtual('suggestedRestockQty').get(function () {
    return Math.max(0, Number((this.targetStockQty - this.currentQty).toFixed(2)));
});

pantryItemSchema.virtual('stockValue').get(function () {
    return Number((this.currentQty * this.averageUnitCost).toFixed(2));
});

pantryItemSchema.set('toJSON', { virtuals: true });
pantryItemSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('PantryItem', pantryItemSchema);
