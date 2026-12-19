import { useState } from 'react';
import { formatCurrency } from '../utils/formatters';
import { CheckIcon, CopyIcon, PlusIcon } from './Icons';

export default function ShoppingSection({
    items,
    currency = 'USD',
    onOpenRestock,
    onRemoveFromCart,
    onBulkCheckout,
    onNotify,
}) {
    const [selectedIds, setSelectedIds] = useState([]);
    const [checkingOut, setCheckingOut] = useState(false);

    const estimatedTotal = items.reduce((sum, item) => {
        const qty = item.suggestedRestockQty > 0 ? item.suggestedRestockQty : 1;
        return sum + qty * (item.averageUnitCost || 0);
    }, 0);

    const groupedByStore = items.reduce((acc, item) => {
        const store = item.storeTag || 'Supermarket';
        if (!acc[store]) acc[store] = [];
        acc[store].push(item);
        return acc;
    }, {});

    const toggleSelect = (id) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    };

    const handleCopyList = async () => {
        const text = Object.entries(groupedByStore)
            .map(([store, list]) => {
                const lines = list.map((item) => {
                    const qty = item.suggestedRestockQty > 0 ? item.suggestedRestockQty : 1;
                    return `- [ ] ${item.name} (+${qty} ${item.unit})`;
                });
                return `${store}\n${lines.join('\n')}`;
            })
            .join('\n\n');

        try {
            await navigator.clipboard.writeText(text);
            onNotify('Shopping list copied to clipboard');
        } catch {
            onNotify('Unable to copy to clipboard', true);
        }
    };

    const handleCheckoutSelected = async () => {
        const ids = selectedIds.length > 0 ? selectedIds : items.map((i) => i._id);
        if (ids.length === 0) return;

        setCheckingOut(true);
        try {
            await onBulkCheckout(ids);
            setSelectedIds([]);
        } finally {
            setCheckingOut(false);
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="toolbar" style={{ marginBottom: 0 }}>
                <div>
                    <div style={{ fontWeight: 600, fontSize: '0.96rem' }}>
                        Store-Grouped Restock Queue
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                        Auto-populated from items at or below minimum threshold + manual cart items.
                    </div>
                </div>

                <div className="toolbar-group">
                    <div className="pill tabular" style={{ padding: '6px 12px', fontSize: '0.82rem' }}>
                        Est. Total: <strong style={{ marginLeft: '4px' }}>{formatCurrency(estimatedTotal, currency)}</strong>
                    </div>

                    <button
                        type="button"
                        className="btn-ghost btn-sm"
                        onClick={handleCopyList}
                        disabled={items.length === 0}
                    >
                        <CopyIcon /> Copy List
                    </button>

                    <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={handleCheckoutSelected}
                        disabled={items.length === 0 || checkingOut}
                    >
                        <CheckIcon />{' '}
                        {checkingOut
                            ? 'Logging...'
                            : selectedIds.length > 0
                              ? `Mark ${selectedIds.length} Bought`
                              : 'Mark All Bought'}
                    </button>
                </div>
            </div>

            {items.length === 0 ? (
                <div className="panel">
                    <div className="empty-state">
                        <h3>Everything is stocked up</h3>
                        <p>No items are below their threshold or queued in your cart.</p>
                    </div>
                </div>
            ) : (
                Object.entries(groupedByStore).map(([store, storeItems]) => (
                    <div key={store} className="panel">
                        <div className="panel-header">
                            <h3>{store}</h3>
                            <span className="pill tabular">{storeItems.length} items</span>
                        </div>
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th style={{ width: '36px' }} />
                                        <th>Item</th>
                                        <th>Current / Target</th>
                                        <th>Suggested</th>
                                        <th>Est. Cost</th>
                                        <th style={{ textAlign: 'right' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {storeItems.map((item) => {
                                        const suggested =
                                            item.suggestedRestockQty > 0 ? item.suggestedRestockQty : 1;
                                        const estCost = suggested * (item.averageUnitCost || 0);

                                        return (
                                            <tr key={item._id}>
                                                <td>
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedIds.includes(item._id)}
                                                        onChange={() => toggleSelect(item._id)}
                                                        aria-label={`Select ${item.name}`}
                                                    />
                                                </td>
                                                <td>
                                                    <div className="item-name-cell">
                                                        <div className="item-name-row">
                                                            <span>{item.name}</span>
                                                            {item.currentQty <= 0 ? (
                                                                <span className="pill pill-out">Out</span>
                                                            ) : item.isLowStock ? (
                                                                <span className="pill pill-low">Low</span>
                                                            ) : (
                                                                <span className="pill pill-brand">Manual</span>
                                                            )}
                                                        </div>
                                                        <div className="item-meta-row">
                                                            <span>{item.category}</span>
                                                            <span>•</span>
                                                            <span>{item.location}</span>
                                                            {item.notes && (
                                                                <>
                                                                    <span>•</span>
                                                                    <span>{item.notes}</span>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="tabular">
                                                    {item.currentQty} / {item.targetStockQty} {item.unit}
                                                </td>
                                                <td className="tabular" style={{ fontWeight: 600 }}>
                                                    +{suggested} {item.unit}
                                                </td>
                                                <td className="tabular">
                                                    {formatCurrency(estCost, currency)}
                                                </td>
                                                <td>
                                                    <div className="actions-cell">
                                                        <button
                                                            type="button"
                                                            className="btn-primary btn-sm"
                                                            onClick={() => onOpenRestock(item)}
                                                        >
                                                            <PlusIcon /> Log Purchase
                                                        </button>
                                                        {item.inCart && !item.isLowStock && (
                                                            <button
                                                                type="button"
                                                                className="btn-ghost btn-sm"
                                                                onClick={() => onRemoveFromCart(item._id, false)}
                                                            >
                                                                Remove
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ))
            )}
        </div>
    );
}
