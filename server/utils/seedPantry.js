const PantryItem = require('../models/pantryItem');
const StockBatch = require('../models/StockBatch');
const StockTransaction = require('../models/StockTransaction');

const round2 = (value) => Number(Number(value).toFixed(2));

const seedUserPantry = async (userId) => {
    const existingCount = await PantryItem.countDocuments({ userId });
    if (existingCount > 0) {
        return { inserted: 0, skipped: true };
    }

    const dayMs = 24 * 60 * 60 * 1000;
    const now = Date.now();

    const samples = [
        {
            name: 'Organic Whole Milk',
            category: 'Kitchen',
            location: 'Fridge',
            storeTag: "Trader Joe's",
            currentQty: 2,
            unit: 'L',
            minThreshold: 1,
            targetStockQty: 3,
            averageUnitCost: 3.6,
            batches: [
                { qty: 1, unitCost: 3.5, daysAgo: 5, expiresInDays: 3 },
                { qty: 1, unitCost: 3.7, daysAgo: 1, expiresInDays: 9 },
            ],
            notes: 'Glass bottle preferred',
        },
        {
            name: 'Aged Basmati Rice',
            category: 'Kitchen',
            location: 'Pantry',
            storeTag: 'Costco',
            currentQty: 5,
            unit: 'kg',
            minThreshold: 2,
            targetStockQty: 6,
            averageUnitCost: 2.85,
            batches: [{ qty: 5, unitCost: 2.85, daysAgo: 12, expiresInDays: 240 }],
            notes: '10 lb bulk bag',
        },
        {
            name: 'Greek Yogurt',
            category: 'Kitchen',
            location: 'Fridge',
            storeTag: 'Whole Foods',
            currentQty: 1,
            unit: 'tubs',
            minThreshold: 1,
            targetStockQty: 3,
            averageUnitCost: 4.5,
            batches: [{ qty: 1, unitCost: 4.5, daysAgo: 8, expiresInDays: -1 }],
            notes: 'Plain unsweetened 0%',
        },
        {
            name: 'Extra Virgin Olive Oil',
            category: 'Kitchen',
            location: 'Pantry',
            storeTag: "Trader Joe's",
            currentQty: 1.5,
            unit: 'L',
            minThreshold: 0.5,
            targetStockQty: 2,
            averageUnitCost: 11.5,
            batches: [{ qty: 1.5, unitCost: 11.5, daysAgo: 15, expiresInDays: 300 }],
            notes: 'Cold-pressed Mediterranean',
        },
        {
            name: 'Free-Range Eggs',
            category: 'Kitchen',
            location: 'Fridge',
            storeTag: 'Whole Foods',
            currentQty: 6,
            unit: 'pcs',
            minThreshold: 6,
            targetStockQty: 18,
            averageUnitCost: 0.45,
            batches: [{ qty: 6, unitCost: 0.45, daysAgo: 4, expiresInDays: 6 }],
            notes: 'Pasture-raised dozen',
        },
        {
            name: 'Wild Blueberries',
            category: 'Kitchen',
            location: 'Freezer',
            storeTag: 'Costco',
            currentQty: 2,
            unit: 'bags',
            minThreshold: 1,
            targetStockQty: 3,
            averageUnitCost: 6.2,
            batches: [{ qty: 2, unitCost: 6.2, daysAgo: 9, expiresInDays: 140 }],
            notes: 'Smoothie & oatmeal staple',
        },
        {
            name: 'Sourdough Bread',
            category: 'Kitchen',
            location: 'Freezer',
            storeTag: 'Local Bakery',
            currentQty: 1,
            unit: 'loaves',
            minThreshold: 1,
            targetStockQty: 2,
            averageUnitCost: 5.5,
            batches: [{ qty: 1, unitCost: 5.5, daysAgo: 3, expiresInDays: 5 }],
            notes: 'Pre-sliced for toaster',
        },
        {
            name: 'Ibuprofen 200mg',
            category: 'Medicines',
            location: 'Medicine Cabinet',
            storeTag: 'CVS Pharmacy',
            currentQty: 1,
            unit: 'bottles',
            minThreshold: 1,
            targetStockQty: 2,
            averageUnitCost: 8.9,
            batches: [{ qty: 1, unitCost: 8.9, daysAgo: 30, expiresInDays: 260 }],
            notes: 'Keep in cool dry cabinet',
        },
        {
            name: 'Vitamin D3 + K2 Drops',
            category: 'Medicines',
            location: 'Medicine Cabinet',
            storeTag: 'CVS Pharmacy',
            currentQty: 2,
            unit: 'bottles',
            minThreshold: 1,
            targetStockQty: 2,
            averageUnitCost: 14.0,
            batches: [{ qty: 2, unitCost: 14.0, daysAgo: 20, expiresInDays: 190 }],
            notes: 'Daily supplement',
        },
        {
            name: 'Eco Dishwasher Pods',
            category: 'Toiletries',
            location: 'Pantry',
            storeTag: 'Costco',
            currentQty: 0,
            unit: 'packs',
            minThreshold: 1,
            targetStockQty: 2,
            averageUnitCost: 12.5,
            batches: [],
            notes: 'Fragrance-free 60ct',
        },
        {
            name: 'Bamboo Paper Towels',
            category: 'Toiletries',
            location: 'Pantry',
            storeTag: 'Costco',
            currentQty: 3,
            unit: 'rolls',
            minThreshold: 2,
            targetStockQty: 6,
            averageUnitCost: 2.1,
            batches: [{ qty: 3, unitCost: 2.1, daysAgo: 7, expiresInDays: null }],
            notes: 'Unbleached 3-ply',
        },
    ];

    for (const s of samples) {
        const item = await PantryItem.create({
            userId,
            name: s.name,
            category: s.category,
            location: s.location,
            storeTag: s.storeTag,
            currentQty: s.currentQty,
            unit: s.unit,
            minThreshold: s.minThreshold,
            targetStockQty: s.targetStockQty,
            averageUnitCost: s.averageUnitCost,
            inCart: s.currentQty <= s.minThreshold,
            notes: s.notes,
            lastRestockedAt: s.batches.length > 0 ? new Date(now - s.batches[0].daysAgo * dayMs) : null,
        });

        for (const b of s.batches) {
            const purchasedAt = new Date(now - b.daysAgo * dayMs);
            const batch = await StockBatch.create({
                userId,
                itemId: item._id,
                quantityInitial: b.qty,
                quantityRemaining: b.qty,
                unitCost: b.unitCost,
                purchasedAt,
                expiresAt: b.expiresInDays !== null ? new Date(now + b.expiresInDays * dayMs) : null,
                status: 'ACTIVE',
            });

            await StockTransaction.create({
                userId,
                itemId: item._id,
                batchId: batch._id,
                type: 'PURCHASE',
                deltaQty: b.qty,
                totalCost: round2(b.qty * b.unitCost),
                note: `Stocked from ${s.storeTag}`,
                occurredAt: purchasedAt,
            });
        }
    }

    // Add a couple of realistic consumption logs for recent activity chart richness
    const milk = await PantryItem.findOne({ userId, name: 'Organic Whole Milk' });
    if (milk) {
        await StockTransaction.create({
            userId,
            itemId: milk._id,
            type: 'CONSUME',
            deltaQty: -1,
            totalCost: 3.5,
            note: 'Morning coffee & breakfast (FEFO)',
            occurredAt: new Date(now - 1 * dayMs),
        });
    }

    return { inserted: samples.length, skipped: false };
};

module.exports = { seedUserPantry };
