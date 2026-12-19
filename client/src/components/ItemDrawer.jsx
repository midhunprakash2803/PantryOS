import { useEffect, useState } from 'react';
import { pantryApi } from '../services/pantryApi';
import {
    CATEGORIES,
    LOCATIONS,
    formatCurrency,
    formatDate,
    formatDateTime,
    getExpiryMeta,
} from '../utils/formatters';
import { CloseIcon } from './Icons';

export default function ItemDrawer({
    item,
    currency = 'USD',
    onClose,
    onUpdated,
    onDiscardBatch,
    onNotify,
}) {
    const [batches, setBatches] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState(null);

    useEffect(() => {
        if (!item) return;
        setForm({
            name: item.name,
            category: item.category,
            location: item.location,
            storeTag: item.storeTag || 'Supermarket',
            unit: item.unit,
            minThreshold: item.minThreshold,
            targetStockQty: item.targetStockQty,
            notes: item.notes || '',
        });

        let cancelled = false;
        const loadDetails = async () => {
            setLoading(true);
            try {
                const [batchData, txData] = await Promise.all([
                    pantryApi.getItemBatches(item._id),
                    pantryApi.getItemTransactions(item._id),
                ]);
                if (!cancelled) {
                    setBatches(batchData);
                    setTransactions(txData);
                }
            } catch (err) {
                if (!cancelled) onNotify(err.message, true);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        loadDetails();
        return () => {
            cancelled = true;
        };
    }, [item, onNotify]);

    useEffect(() => {
        if (!item) return;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [item, onClose]);

    if (!item || !form) return null;

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await pantryApi.updateItem(item._id, {
                name: form.name.trim(),
                category: form.category,
                location: form.location,
                storeTag: form.storeTag.trim() || 'Supermarket',
                unit: form.unit.trim() || 'units',
                minThreshold: Number(form.minThreshold || 0),
                targetStockQty: Math.max(0.1, Number(form.targetStockQty || 1)),
                notes: form.notes.trim(),
            });
            onNotify(`Updated ${form.name}`);
            await onUpdated();
        } catch (err) {
            onNotify(err.message, true);
        } finally {
            setSaving(false);
        }
    };

    const handleDiscard = async (batchId) => {
        await onDiscardBatch(item._id, batchId);
        const [batchData, txData] = await Promise.all([
            pantryApi.getItemBatches(item._id),
            pantryApi.getItemTransactions(item._id),
        ]);
        setBatches(batchData);
        setTransactions(txData);
    };

    return (
        <div className="drawer-backdrop" onClick={onClose}>
            <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <div>
                        <h2>{item.name}</h2>
                        <div className="item-meta-row">
                            <span>{item.category}</span>
                            <span>•</span>
                            <span>{item.location}</span>
                            <span>•</span>
                            <span className="tabular">{item.currentQty} {item.unit}</span>
                        </div>
                    </div>
                    <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">
                        <CloseIcon />
                    </button>
                </div>

                <div className="drawer-body">
                    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div className="drawer-section-title">Item Configuration</div>
                        <div className="form-grid-2">
                            <div className="field">
                                <label>Name</label>
                                <input
                                    className="input"
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="field">
                                <label>Store</label>
                                <input
                                    className="input"
                                    value={form.storeTag}
                                    onChange={(e) => setForm({ ...form, storeTag: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="form-grid-2">
                            <div className="field">
                                <label>Category</label>
                                <select
                                    value={form.category}
                                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                                >
                                    {CATEGORIES.map((c) => (
                                        <option key={c} value={c}>{c}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="field">
                                <label>Location</label>
                                <select
                                    value={form.location}
                                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                                >
                                    {LOCATIONS.map((l) => (
                                        <option key={l} value={l}>{l}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="form-grid-2">
                            <div className="field">
                                <label>Min Threshold</label>
                                <input
                                    className="input"
                                    type="number"
                                    min="0"
                                    step="0.5"
                                    value={form.minThreshold}
                                    onChange={(e) => setForm({ ...form, minThreshold: e.target.value })}
                                />
                            </div>
                            <div className="field">
                                <label>Target Stock</label>
                                <input
                                    className="input"
                                    type="number"
                                    min="0.5"
                                    step="0.5"
                                    value={form.targetStockQty}
                                    onChange={(e) => setForm({ ...form, targetStockQty: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="form-grid-2">
                            <div className="field">
                                <label>Unit</label>
                                <input
                                    className="input"
                                    value={form.unit}
                                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                                />
                            </div>
                            <div className="field">
                                <label>Notes</label>
                                <input
                                    className="input"
                                    value={form.notes}
                                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                                />
                            </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <button type="submit" className="btn-primary btn-sm" disabled={saving}>
                                {saving ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </form>

                    <div>
                        <div className="drawer-section-title">Stock Batches (FEFO Order)</div>
                        {loading ? (
                            <p style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>Loading batches...</p>
                        ) : batches.length === 0 ? (
                            <p style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>No batches recorded yet.</p>
                        ) : (
                            batches.map((b) => {
                                const expiry = getExpiryMeta(b.expiresAt);
                                return (
                                    <div key={b._id} className="batch-card">
                                        <div>
                                            <div className="item-name-row" style={{ fontSize: '0.84rem' }}>
                                                <span className="tabular">
                                                    {b.quantityRemaining} / {b.quantityInitial} {item.unit}
                                                </span>
                                                <span className={`pill ${b.status === 'ACTIVE' ? 'pill-ok' : ''}`}>
                                                    {b.status}
                                                </span>
                                                {b.expiresAt && b.status === 'ACTIVE' && (
                                                    <span className={`pill ${expiry.pillClass}`}>
                                                        {expiry.label}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="item-meta-row">
                                                <span>Bought {formatDate(b.purchasedAt)}</span>
                                                <span>•</span>
                                                <span className="tabular">{formatCurrency(b.unitCost, currency)}/{item.unit}</span>
                                            </div>
                                        </div>
                                        {b.status === 'ACTIVE' && b.quantityRemaining > 0 && (
                                            <button
                                                type="button"
                                                className="btn-sm btn-warn-soft"
                                                onClick={() => handleDiscard(b._id)}
                                            >
                                                Discard
                                            </button>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>

                    <div>
                        <div className="drawer-section-title">Recent Item Ledger</div>
                        {transactions.length === 0 ? (
                            <p style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>No transactions yet.</p>
                        ) : (
                            transactions.map((tx) => (
                                <div key={tx._id} className="batch-card">
                                    <div>
                                        <div className="item-name-row" style={{ fontSize: '0.82rem' }}>
                                            <span className="pill">{tx.type}</span>
                                            <span className="tabular">
                                                {tx.deltaQty > 0 ? `+${tx.deltaQty}` : tx.deltaQty} {item.unit}
                                            </span>
                                        </div>
                                        <div className="item-meta-row">
                                            <span>{tx.note || '—'}</span>
                                            <span>•</span>
                                            <span>{formatDateTime(tx.occurredAt)}</span>
                                        </div>
                                    </div>
                                    <span className="tabular" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                        {formatCurrency(tx.totalCost, currency)}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </aside>
        </div>
    );
}
