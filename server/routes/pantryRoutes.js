const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/pantryController');

router.get('/shopping-list', getShoppingList);
router.get('/analytics', getAnalytics);
router.get('/transactions', getAllTransactions);
router.post('/seed', seedSampleData);
router.post('/bulk', bulkAction);

router.get('/', getItems);
router.post('/', createItem);

router.get('/:id/batches', getItemBatches);
router.get('/:id/transactions', getItemTransactions);
router.patch('/:id', updateItem);
router.post('/:id/consume', consumeItem);
router.post('/:id/restock', restockItem);
router.post('/:id/batches/:batchId/discard', discardBatch);
router.patch('/:id/cart', toggleCart);
router.delete('/:id', deleteItem);

module.exports = router;
