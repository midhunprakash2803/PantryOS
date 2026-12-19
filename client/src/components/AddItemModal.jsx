import { useEffect, useState } from 'react';
import { CATEGORIES, LOCATIONS } from '../utils/formatters';
import { CloseIcon } from './Icons';

const initialForm = {
    name: '',
    category: 'Kitchen',
    location: 'Pantry',
    storeTag: 'Supermarket',
    initialQty: 1,
    unit: 'units',
    minThreshold: 1,
    targetStockQty: 2,
    unitCost: 0,
    expiresAt: '',
    notes: '',
};

export default function AddItemModal({ open, currency = 'USD', onClose, onCreate }) {
    const [form, setForm] = useState(initialForm);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open) return;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    if (!open) return null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name.trim()) return;

        setSaving(true);
        try {
            await onCreate({
                name: form.name.trim(),
                category: form.category,
                location: form.location,
                storeTag: form.storeTag.trim() || 'Supermarket',
                initialQty: Number(form.initialQty || 0),
                unit: form.unit.trim() || 'units',
                minThreshold: Number(form.minThreshold || 0),
                targetStockQty: Math.max(0.1, Number(form.targetStockQty || 1)),
                unitCost: Number(form.unitCost || 0),
                expiresAt: form.expiresAt || null,
                notes: form.notes.trim(),
            });
            setForm(initialForm);
            onClose();
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Add Pantry Item</h2>
                    <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">
                        <CloseIcon />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="modal-body">
                        <div className="form-grid-2">
                            <div className="field">
                                <label>Item Name *</label>
                                <input
                                    className="input"
                                    name="name"
                                    placeholder="e.g., Organic Milk"
                                    value={form.name}
                                    onChange={handleChange}
                                    autoFocus
                                    required
                                />
                            </div>
                            <div className="field">
                                <label>Preferred Store</label>
                                <input
                                    className="input"
                                    name="storeTag"
                                    placeholder="e.g., Costco, Trader Joe's"
                                    value={form.storeTag}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <div className="form-grid-2">
                            <div className="field">
                                <label>Category</label>
                                <select name="category" value={form.category} onChange={handleChange}>
                                    {CATEGORIES.map((c) => (
                                        <option key={c} value={c}>{c}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="field">
                                <label>Storage Location</label>
                                <select name="location" value={form.location} onChange={handleChange}>
                                    {LOCATIONS.map((l) => (
                                        <option key={l} value={l}>{l}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="form-grid-2">
                            <div className="field">
                                <label>Initial Quantity</label>
                                <input
                                    className="input"
                                    type="number"
                                    name="initialQty"
                                    min="0"
                                    step="0.5"
                                    value={form.initialQty}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="field">
                                <label>Unit</label>
                                <input
                                    className="input"
                                    name="unit"
                                    placeholder="kg, L, packs, units"
                                    value={form.unit}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <div className="form-grid-2">
                            <div className="field">
                                <label>Low Stock Alert Threshold</label>
                                <input
                                    className="input"
                                    type="number"
                                    name="minThreshold"
                                    min="0"
                                    step="0.5"
                                    value={form.minThreshold}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="field">
                                <label>Target Stock Level</label>
                                <input
                                    className="input"
                                    type="number"
                                    name="targetStockQty"
                                    min="0.5"
                                    step="0.5"
                                    value={form.targetStockQty}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <div className="form-grid-2">
                            <div className="field">
                                <label>Unit Cost ({currency})</label>
                                <input
                                    className="input"
                                    type="number"
                                    name="unitCost"
                                    min="0"
                                    step="0.01"
                                    value={form.unitCost}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="field">
                                <label>Batch Expiry Date (optional)</label>
                                <input
                                    className="input"
                                    type="date"
                                    name="expiresAt"
                                    value={form.expiresAt}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <div className="field">
                            <label>Notes (optional)</label>
                            <input
                                className="input"
                                name="notes"
                                placeholder="Brand preference, pack size, etc."
                                value={form.notes}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div className="modal-footer">
                        <button type="button" className="btn-ghost" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary" disabled={saving}>
                            {saving ? 'Saving...' : 'Create Item'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
