import { useEffect, useState } from 'react';
import { CloseIcon } from './Icons';

export default function RestockModal({ item, currency = 'USD', onClose, onConfirm }) {
    const [quantity, setQuantity] = useState(1);
    const [unitCost, setUnitCost] = useState(0);
    const [expiresAt, setExpiresAt] = useState('');
    const [note, setNote] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!item) return;
        const suggested = item.suggestedRestockQty > 0 ? item.suggestedRestockQty : 1;
        setQuantity(suggested);
        setUnitCost(item.averageUnitCost || 0);
        setExpiresAt('');
        setNote('');
    }, [item]);

    useEffect(() => {
        if (!item) return;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [item, onClose]);

    if (!item) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        const qty = Number(quantity);
        if (Number.isNaN(qty) || qty <= 0) return;

        setSaving(true);
        try {
            await onConfirm(item._id, {
                quantity: qty,
                unitCost: Number(unitCost || 0),
                expiresAt: expiresAt || null,
                note: note.trim(),
            });
            onClose();
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Restock {item.name}</h2>
                    <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">
                        <CloseIcon />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="modal-body">
                        <p style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                            Current stock: <strong style={{ color: 'var(--text)' }}>{item.currentQty} {item.unit}</strong> • Target: {item.targetStockQty} {item.unit} • Store: {item.storeTag || 'Supermarket'}
                        </p>

                        <div className="form-grid-2">
                            <div className="field">
                                <label>Quantity Added ({item.unit}) *</label>
                                <input
                                    className="input"
                                    type="number"
                                    min="0.1"
                                    step="0.5"
                                    value={quantity}
                                    onChange={(e) => setQuantity(e.target.value)}
                                    autoFocus
                                    required
                                />
                            </div>
                            <div className="field">
                                <label>Unit Cost ({currency})</label>
                                <input
                                    className="input"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={unitCost}
                                    onChange={(e) => setUnitCost(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="form-grid-2">
                            <div className="field">
                                <label>Batch Expiry Date (optional)</label>
                                <input
                                    className="input"
                                    type="date"
                                    value={expiresAt}
                                    onChange={(e) => setExpiresAt(e.target.value)}
                                />
                            </div>
                            <div className="field">
                                <label>Note (optional)</label>
                                <input
                                    className="input"
                                    placeholder={`e.g., Bought at ${item.storeTag || 'Supermarket'}`}
                                    value={note}
                                    onChange={(e) => setNote(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="modal-footer">
                        <button type="button" className="btn-ghost" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary" disabled={saving}>
                            {saving ? 'Adding Batch...' : 'Add Restock Batch'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
