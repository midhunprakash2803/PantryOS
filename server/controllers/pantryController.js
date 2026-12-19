const PantryItem = require('../models/pantryItem');
const StockBatch = require('../models/StockBatch');
const StockTransaction = require('../models/StockTransaction');
const { seedUserPantry } = require('../utils/seedPantry');

const round2 = (value) => Number(Number(value).toFixed(2));

const recomputeAverageCostFromBatches = async (item) => {
    const activeBatches = await StockBatch.find({
        userId: item.userId,
        itemId: item._id,
        status: 'ACTIVE',
        quantityRemaining: { $gt: 0 },
    });

    if (activeBatches.length === 0) {
        if (item.currentQty <= 0) {
            item.averageUnitCost = 0;
        }
        return;
    }

    const totalRemaining = activeBatches.reduce((sum, b) => sum + b.quantityRemaining, 0);
    const totalValue = activeBatches.reduce(
        (sum, b) => sum + b.quantityRemaining * b.unitCost,
        0
    );

    if (totalRemaining > 0) {
        item.averageUnitCost = round2(totalValue / totalRemaining);
    }
};

const attachBatchMetadata = async (userId, items) => {
    if (items.length === 0) return [];

    const itemIds = items.map((item) => item._id);
    const activeBatches = await StockBatch.find({
        userId,
        itemId: { $in: itemIds },
        status: 'ACTIVE',
        quantityRemaining: { $gt: 0 },
    }).sort({ expiresAt: 1, purchasedAt: 1 });

    const now = new Date();
    const soonCutoff = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const batchMap = new Map();

    for (const batch of activeBatches) {
        const key = String(batch.itemId);
        if (!batchMap.has(key)) {
            batchMap.set(key, {
                activeBatchCount: 0,
                nearestExpiry: null,
                expiringSoonCount: 0,
                expiredCount: 0,
            });
        }
        const meta = batchMap.get(key);
        meta.activeBatchCount += 1;

        if (batch.expiresAt) {
            const exp = new Date(batch.expiresAt);
            if (!meta.nearestExpiry || exp < meta.nearestExpiry) {
                meta.nearestExpiry = exp;
            }
            if (exp < now) {
                meta.expiredCount += 1;
            } else if (exp <= soonCutoff) {
                meta.expiringSoonCount += 1;
            }
        }
    }

    return items.map((doc) => {
        const obj = doc.toJSON();
        const meta = batchMap.get(String(doc._id)) || {
            activeBatchCount: 0,
            nearestExpiry: null,
            expiringSoonCount: 0,
            expiredCount: 0,
        };
        return {
            ...obj,
            ...meta,
        };
    });
};

// GET /api/items
const getItems = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const { category, location, search, lowStockOnly, expiringOnly, inCartOnly, sort } =
            req.query;
        const filter = { userId };

        if (category && category !== 'All') {
            filter.category = category;
        }
        if (location && location !== 'All') {
            filter.location = location;
        }
        if (search && search.trim()) {
            const regex = { $regex: search.trim(), $options: 'i' };
            filter.$or = [{ name: regex }, { storeTag: regex }, { notes: regex }];
        }
        if (lowStockOnly === 'true') {
            filter.$expr = { $lte: ['$currentQty', '$minThreshold'] };
        }
        if (inCartOnly === 'true') {
            filter.inCart = true;
        }

        let sortSpec = { category: 1, name: 1 };
        if (sort === 'name') sortSpec = { name: 1 };
        else if (sort === 'qty_asc') sortSpec = { currentQty: 1, name: 1 };
        else if (sort === 'qty_desc') sortSpec = { currentQty: -1, name: 1 };
        else if (sort === 'updated') sortSpec = { updatedAt: -1 };

        const items = await PantryItem.find(filter).sort(sortSpec);
        let enriched = await attachBatchMetadata(userId, items);

        if (expiringOnly === 'true') {
            enriched = enriched.filter(
                (i) => i.expiringSoonCount > 0 || i.expiredCount > 0
            );
        }

        if (sort === 'value_desc') {
            enriched.sort((a, b) => (b.stockValue || 0) - (a.stockValue || 0));
        } else if (sort === 'expiry') {
            enriched.sort((a, b) => {
                if (!a.nearestExpiry && !b.nearestExpiry) return 0;
                if (!a.nearestExpiry) return 1;
                if (!b.nearestExpiry) return -1;
                return new Date(a.nearestExpiry) - new Date(b.nearestExpiry);
            });
        }

        res.json(enriched);
    } catch (err) {
        next(err);
    }
};

// GET /api/items/shopping-list
const getShoppingList = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const items = await PantryItem.find({
            userId,
            $or: [
                { inCart: true },
                { $expr: { $lte: ['$currentQty', '$minThreshold'] } },
            ],
        }).sort({ currentQty: 1, storeTag: 1, name: 1 });

        const enriched = await attachBatchMetadata(userId, items);
        res.json(enriched);
    } catch (err) {
        next(err);
    }
};

// GET /api/items/analytics
const getAnalytics = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const now = new Date();
        const soonCutoff = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const sevenDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
        sevenDaysAgo.setHours(0, 0, 0, 0);

        const [items, activeBatches, transactions, txTotals] = await Promise.all([
            PantryItem.find({ userId }).sort({ name: 1 }),
            StockBatch.find({ userId, status: 'ACTIVE', quantityRemaining: { $gt: 0 } })
                .populate('itemId', 'name category location unit')
                .sort({ expiresAt: 1, purchasedAt: 1 }),
            StockTransaction.find({ userId })
                .populate('itemId', 'name category unit')
                .sort({ occurredAt: -1 })
                .limit(60),
            StockTransaction.aggregate([
                { $match: { userId } },
                {
                    $group: {
                        _id: '$type',
                        totalCost: { $sum: '$totalCost' },
                        count: { $sum: 1 },
                    },
                },
            ]),
        ]);

        let totalValue = 0;
        let lowStockCount = 0;
        let outOfStockCount = 0;
        let shoppingCount = 0;

        const categoryMap = new Map();
        const locationMap = new Map();

        for (const item of items) {
            const val = round2(item.currentQty * item.averageUnitCost);
            totalValue += val;
            if (item.currentQty <= 0) outOfStockCount += 1;
            if (item.currentQty <= item.minThreshold) lowStockCount += 1;
            if (item.inCart || item.currentQty <= item.minThreshold) shoppingCount += 1;

            const catEntry = categoryMap.get(item.category) || {
                name: item.category,
                count: 0,
                value: 0,
            };
            catEntry.count += 1;
            catEntry.value = round2(catEntry.value + val);
            categoryMap.set(item.category, catEntry);

            const locEntry = locationMap.get(item.location) || {
                name: item.location,
                count: 0,
                value: 0,
            };
            locEntry.count += 1;
            locEntry.value = round2(locEntry.value + val);
            locationMap.set(item.location, locEntry);
        }

        const expiringBatches = [];
        const expiredBatches = [];

        for (const batch of activeBatches) {
            if (!batch.expiresAt || !batch.itemId) continue;
            const exp = new Date(batch.expiresAt);
            const daysLeft = Math.ceil((exp.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
            const entry = {
                _id: batch._id,
                itemId: batch.itemId._id,
                itemName: batch.itemId.name,
                category: batch.itemId.category,
                location: batch.itemId.location,
                unit: batch.itemId.unit,
                quantityRemaining: batch.quantityRemaining,
                unitCost: batch.unitCost,
                valueAtRisk: round2(batch.quantityRemaining * batch.unitCost),
                expiresAt: batch.expiresAt,
                daysLeft,
            };

            if (exp < now) {
                expiredBatches.push(entry);
            } else if (exp <= soonCutoff) {
                expiringBatches.push(entry);
            }
        }

        const txSummary = {
            PURCHASE: { totalCost: 0, count: 0 },
            CONSUME: { totalCost: 0, count: 0 },
            WASTE_EXPIRED: { totalCost: 0, count: 0 },
            ADJUSTMENT: { totalCost: 0, count: 0 },
        };
        for (const row of txTotals) {
            if (txSummary[row._id]) {
                txSummary[row._id] = {
                    totalCost: round2(row.totalCost),
                    count: row.count,
                };
            }
        }

        let monthlySpend = 0;
        let monthlyWaste = 0;
        const dailyBuckets = new Map();
        for (let i = 0; i < 7; i += 1) {
            const d = new Date(sevenDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
            const key = d.toISOString().slice(0, 10);
            dailyBuckets.set(key, {
                date: key,
                label: d.toLocaleDateString(undefined, { weekday: 'short' }),
                purchase: 0,
                consume: 0,
                waste: 0,
            });
        }

        const monthAndWeekTxs = await StockTransaction.find({
            userId,
            occurredAt: { $gte: monthStart < sevenDaysAgo ? monthStart : sevenDaysAgo },
        });

        for (const tx of monthAndWeekTxs) {
            const occ = new Date(tx.occurredAt);
            if (occ >= monthStart) {
                if (tx.type === 'PURCHASE') monthlySpend += tx.totalCost || 0;
                if (tx.type === 'WASTE_EXPIRED') monthlyWaste += tx.totalCost || 0;
            }
            const dayKey = occ.toISOString().slice(0, 10);
            if (dailyBuckets.has(dayKey)) {
                const bucket = dailyBuckets.get(dayKey);
                if (tx.type === 'PURCHASE') bucket.purchase = round2(bucket.purchase + (tx.totalCost || 0));
                if (tx.type === 'CONSUME') bucket.consume = round2(bucket.consume + (tx.totalCost || 0));
                if (tx.type === 'WASTE_EXPIRED') bucket.waste = round2(bucket.waste + (tx.totalCost || 0));
            }
        }

        res.json({
            summary: {
                totalItems: items.length,
                totalValue: round2(totalValue),
                lowStockCount,
                outOfStockCount,
                shoppingCount,
                expiringSoonCount: expiringBatches.length,
                expiredCount: expiredBatches.length,
                monthlySpend: round2(monthlySpend),
                monthlyWaste: round2(monthlyWaste),
            },
            categoryBreakdown: Array.from(categoryMap.values()).sort((a, b) => b.value - a.value),
            locationBreakdown: Array.from(locationMap.values()).sort((a, b) => b.value - a.value),
            dailyActivity: Array.from(dailyBuckets.values()),
            expiringBatches,
            expiredBatches,
            txSummary,
            recentTransactions: transactions,
        });
    } catch (err) {
        next(err);
    }
};

// GET /api/items/:id/batches
const getItemBatches = async (req, res, next) => {
    try {
        const batches = await StockBatch.find({
            userId: req.user._id,
            itemId: req.params.id,
        }).sort({
            status: 1,
            expiresAt: 1,
            purchasedAt: 1,
        });
        res.json(batches);
    } catch (err) {
        next(err);
    }
};

// GET /api/items/:id/transactions
const getItemTransactions = async (req, res, next) => {
    try {
        const transactions = await StockTransaction.find({
            userId: req.user._id,
            itemId: req.params.id,
        })
            .sort({ occurredAt: -1 })
            .limit(40);
        res.json(transactions);
    } catch (err) {
        next(err);
    }
};

// GET /api/items/transactions
const getAllTransactions = async (req, res, next) => {
    try {
        const { type, limit = 100 } = req.query;
        const filter = { userId: req.user._id };
        if (type && type !== 'ALL') {
            filter.type = type;
        }
        const parsedLimit = Math.min(250, Math.max(1, Number(limit) || 100));
        const transactions = await StockTransaction.find(filter)
            .populate('itemId', 'name category unit')
            .sort({ occurredAt: -1 })
            .limit(parsedLimit);
        res.json(transactions);
    } catch (err) {
        next(err);
    }
};

// POST /api/items
const createItem = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const initialQty = Number(req.body.initialQty ?? req.body.currentQty ?? 0);
        const unitCost = Number(req.body.unitCost ?? req.body.averageUnitCost ?? 0);

        if (Number.isNaN(initialQty) || initialQty < 0) {
            return res.status(400).json({ message: 'initialQty cannot be negative' });
        }
        if (Number.isNaN(unitCost) || unitCost < 0) {
            return res.status(400).json({ message: 'unitCost cannot be negative' });
        }

        const item = await PantryItem.create({
            userId,
            name: req.body.name,
            category: req.body.category,
            location: req.body.location,
            storeTag: req.body.storeTag || 'Supermarket',
            currentQty: initialQty > 0 ? round2(initialQty) : 0,
            unit: req.body.unit || 'units',
            minThreshold: Number(req.body.minThreshold ?? 1),
            targetStockQty: Number(req.body.targetStockQty ?? 2),
            averageUnitCost: initialQty > 0 ? round2(unitCost) : 0,
            notes: req.body.notes || '',
            lastRestockedAt: initialQty > 0 ? new Date() : null,
        });

        let batch = null;
        if (initialQty > 0) {
            batch = await StockBatch.create({
                userId,
                itemId: item._id,
                quantityInitial: round2(initialQty),
                quantityRemaining: round2(initialQty),
                unitCost: round2(unitCost),
                expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
                status: 'ACTIVE',
            });

            await StockTransaction.create({
                userId,
                itemId: item._id,
                batchId: batch._id,
                type: 'PURCHASE',
                deltaQty: round2(initialQty),
                totalCost: round2(initialQty * unitCost),
                note: 'Initial stock entry',
            });
        }

        res.status(201).json({ item, batch });
    } catch (err) {
        if (err.name === 'ValidationError') {
            return res.status(400).json({ message: err.message });
        }
        next(err);
    }
};

// PATCH /api/items/:id
const updateItem = async (req, res, next) => {
    try {
        const item = await PantryItem.findOne({ _id: req.params.id, userId: req.user._id });
        if (!item) {
            return res.status(404).json({ message: 'Pantry item not found' });
        }

        const allowedFields = [
            'name',
            'category',
            'location',
            'storeTag',
            'unit',
            'minThreshold',
            'targetStockQty',
            'notes',
            'inCart',
        ];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                item[field] = req.body[field];
            }
        }

        const updated = await item.save();
        res.json(updated);
    } catch (err) {
        if (err.name === 'ValidationError') {
            return res.status(400).json({ message: err.message });
        }
        next(err);
    }
};

const consumeItemRecord = async (userId, item, qty, note = 'Consumed (FEFO)') => {
    const consumeAmount = Math.min(qty, item.currentQty);
    let remainingToDeduct = consumeAmount;
    let totalConsumedCost = 0;

    const activeBatches = await StockBatch.find({
        userId,
        itemId: item._id,
        status: 'ACTIVE',
        quantityRemaining: { $gt: 0 },
    });

    activeBatches.sort((a, b) => {
        if (a.expiresAt && b.expiresAt) {
            const diff = new Date(a.expiresAt) - new Date(b.expiresAt);
            if (diff !== 0) return diff;
        } else if (a.expiresAt && !b.expiresAt) {
            return -1;
        } else if (!a.expiresAt && b.expiresAt) {
            return 1;
        }
        return new Date(a.purchasedAt) - new Date(b.purchasedAt);
    });

    let lastBatchId = null;
    for (const batch of activeBatches) {
        if (remainingToDeduct <= 0) break;

        const take = Math.min(remainingToDeduct, batch.quantityRemaining);
        batch.quantityRemaining = round2(batch.quantityRemaining - take);
        if (batch.quantityRemaining <= 0) {
            batch.quantityRemaining = 0;
            batch.status = 'DEPLETED';
        }
        await batch.save();

        totalConsumedCost += take * batch.unitCost;
        remainingToDeduct = round2(remainingToDeduct - take);
        lastBatchId = batch._id;
    }

    if (remainingToDeduct > 0) {
        totalConsumedCost += remainingToDeduct * item.averageUnitCost;
    }

    item.currentQty = Math.max(0, round2(item.currentQty - consumeAmount));
    await recomputeAverageCostFromBatches(item);
    await item.save();

    const transaction = await StockTransaction.create({
        userId,
        itemId: item._id,
        batchId: lastBatchId,
        type: 'CONSUME',
        deltaQty: -round2(consumeAmount),
        totalCost: round2(totalConsumedCost),
        note: note || 'Consumed (FEFO)',
    });

    return { item, transaction };
};

// POST /api/items/:id/consume
const consumeItem = async (req, res, next) => {
    try {
        const qty = Number(req.body.quantity ?? 1);
        if (Number.isNaN(qty) || qty <= 0) {
            return res.status(400).json({ message: 'quantity must be greater than 0' });
        }

        const item = await PantryItem.findOne({ _id: req.params.id, userId: req.user._id });
        if (!item) {
            return res.status(404).json({ message: 'Pantry item not found' });
        }
        if (item.currentQty <= 0) {
            return res.status(400).json({ message: 'Item is out of stock' });
        }

        const result = await consumeItemRecord(
            req.user._id,
            item,
            qty,
            req.body.note?.trim()
        );
        res.json(result);
    } catch (err) {
        next(err);
    }
};

// POST /api/items/:id/restock
const restockItem = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const qty = Number(req.body.quantity);
        const unitCost = Number(req.body.unitCost ?? 0);

        if (Number.isNaN(qty) || qty <= 0) {
            return res.status(400).json({ message: 'quantity must be greater than 0' });
        }
        if (Number.isNaN(unitCost) || unitCost < 0) {
            return res.status(400).json({ message: 'unitCost cannot be negative' });
        }

        const item = await PantryItem.findOne({ _id: req.params.id, userId });
        if (!item) {
            return res.status(404).json({ message: 'Pantry item not found' });
        }

        const batch = await StockBatch.create({
            userId,
            itemId: item._id,
            quantityInitial: round2(qty),
            quantityRemaining: round2(qty),
            unitCost: round2(unitCost),
            expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
            status: 'ACTIVE',
        });

        const totalExistingValue = item.currentQty * item.averageUnitCost;
        const newBatchValue = qty * unitCost;
        const nextQty = round2(item.currentQty + qty);

        item.currentQty = nextQty;
        item.averageUnitCost =
            nextQty > 0 ? round2((totalExistingValue + newBatchValue) / nextQty) : 0;
        item.inCart = false;
        item.lastRestockedAt = new Date();
        await item.save();

        const transaction = await StockTransaction.create({
            userId,
            itemId: item._id,
            batchId: batch._id,
            type: 'PURCHASE',
            deltaQty: round2(qty),
            totalCost: round2(newBatchValue),
            note: req.body.note?.trim() || `Restocked (${item.storeTag || 'Store'})`,
        });

        res.status(201).json({ item, batch, transaction });
    } catch (err) {
        next(err);
    }
};

// POST /api/items/:id/batches/:batchId/discard
const discardBatch = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const [item, batch] = await Promise.all([
            PantryItem.findOne({ _id: req.params.id, userId }),
            StockBatch.findOne({ _id: req.params.batchId, itemId: req.params.id, userId }),
        ]);

        if (!item) {
            return res.status(404).json({ message: 'Pantry item not found' });
        }
        if (!batch) {
            return res.status(404).json({ message: 'Stock batch not found' });
        }
        if (batch.status !== 'ACTIVE' || batch.quantityRemaining <= 0) {
            return res.status(400).json({ message: 'Batch has no remaining active quantity' });
        }

        const discardedQty = batch.quantityRemaining;
        const wastedValue = round2(discardedQty * batch.unitCost);

        batch.quantityRemaining = 0;
        batch.status = 'EXPIRED_DISCARDED';
        await batch.save();

        item.currentQty = Math.max(0, round2(item.currentQty - discardedQty));
        await recomputeAverageCostFromBatches(item);
        await item.save();

        const transaction = await StockTransaction.create({
            userId,
            itemId: item._id,
            batchId: batch._id,
            type: 'WASTE_EXPIRED',
            deltaQty: -round2(discardedQty),
            totalCost: wastedValue,
            note: req.body.note?.trim() || 'Discarded expired/spoiled batch',
        });

        res.json({ item, batch, transaction });
    } catch (err) {
        next(err);
    }
};

// PATCH /api/items/:id/cart
const toggleCart = async (req, res, next) => {
    try {
        const item = await PantryItem.findOne({ _id: req.params.id, userId: req.user._id });
        if (!item) {
            return res.status(404).json({ message: 'Pantry item not found' });
        }

        item.inCart =
            typeof req.body.inCart === 'boolean' ? req.body.inCart : !item.inCart;
        const updated = await item.save();
        res.json(updated);
    } catch (err) {
        next(err);
    }
};

// POST /api/items/bulk
const bulkAction = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const { action, ids } = req.body;
        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: 'ids array is required' });
        }

        if (action === 'cart_add' || action === 'cart_remove') {
            const inCart = action === 'cart_add';
            const result = await PantryItem.updateMany(
                { _id: { $in: ids }, userId },
                { $set: { inCart } }
            );
            return res.json({ modifiedCount: result.modifiedCount });
        }

        if (action === 'delete') {
            await Promise.all([
                PantryItem.deleteMany({ _id: { $in: ids }, userId }),
                StockBatch.deleteMany({ itemId: { $in: ids }, userId }),
                StockTransaction.deleteMany({ itemId: { $in: ids }, userId }),
            ]);
            return res.json({ deletedCount: ids.length });
        }

        if (action === 'consume') {
            const items = await PantryItem.find({
                _id: { $in: ids },
                userId,
                currentQty: { $gt: 0 },
            });
            for (const item of items) {
                await consumeItemRecord(userId, item, 1, 'Bulk consume (FEFO)');
            }
            return res.json({ consumedCount: items.length });
        }

        if (action === 'restock_suggested') {
            const items = await PantryItem.find({ _id: { $in: ids }, userId });
            let count = 0;
            for (const item of items) {
                const qty = item.suggestedRestockQty > 0 ? item.suggestedRestockQty : 1;
                const unitCost = item.averageUnitCost || 0;
                const batch = await StockBatch.create({
                    userId,
                    itemId: item._id,
                    quantityInitial: round2(qty),
                    quantityRemaining: round2(qty),
                    unitCost: round2(unitCost),
                    status: 'ACTIVE',
                });
                item.currentQty = round2(item.currentQty + qty);
                item.inCart = false;
                item.lastRestockedAt = new Date();
                await item.save();

                await StockTransaction.create({
                    userId,
                    itemId: item._id,
                    batchId: batch._id,
                    type: 'PURCHASE',
                    deltaQty: round2(qty),
                    totalCost: round2(qty * unitCost),
                    note: `Shopping checkout (${item.storeTag || 'Store'})`,
                });
                count += 1;
            }
            return res.json({ restockedCount: count });
        }

        return res.status(400).json({ message: `Unsupported bulk action: ${action}` });
    } catch (err) {
        next(err);
    }
};

// DELETE /api/items/:id
const deleteItem = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const deleted = await PantryItem.findOneAndDelete({ _id: req.params.id, userId });
        if (!deleted) {
            return res.status(404).json({ message: 'Pantry item not found' });
        }

        await Promise.all([
            StockBatch.deleteMany({ itemId: req.params.id, userId }),
            StockTransaction.deleteMany({ itemId: req.params.id, userId }),
        ]);

        res.json({ message: 'Item, batches, and transactions removed', id: req.params.id });
    } catch (err) {
        next(err);
    }
};

// POST /api/items/seed
const seedSampleData = async (req, res, next) => {
    try {
        const result = await seedUserPantry(req.user._id);
        if (result.skipped) {
            return res.status(400).json({
                message: 'Sample data can only be loaded when your pantry is empty.',
            });
        }
        res.status(201).json({ message: 'Sample pantry loaded', count: result.inserted });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    getItems,
    getShoppingList,
    getAnalytics,
    getItemBatches,
    getItemTransactions,
    getAllTransactions,
    createItem,
    updateItem,
    consumeItem,
    restockItem,
    discardBatch,
    toggleCart,
    bulkAction,
    deleteItem,
    seedSampleData,
};
