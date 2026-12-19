import { useState } from 'react';

const initialForm = {
    name: '',
    category: 'Kitchen',
    quantity: 1,
    unit: 'packs',
    minThreshold: 1,
    usualRestockQty: 1,
    storeTag: 'Supermarket',
};

export default function AddItemForm({ onAdd }) {
    const [form, setForm] = useState(initialForm);
    const [saving, setSaving] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name.trim()) return;

        setSaving(true);
        try {
            await onAdd({
                ...form,
                quantity: Number(form.quantity),
                minThreshold: Number(form.minThreshold),
                usualRestockQty: Number(form.usualRestockQty),
            });
            setForm(initialForm);
        } finally {
            setSaving(false);
        }
    };

    return (
        <form className="add-form" onSubmit={handleSubmit}>
            <input
                name="name"
                placeholder="Item name (e.g., Milk, Salt)"
                value={form.name}
                onChange={handleChange}
                required
            />
            <select name="category" value={form.category} onChange={handleChange}>
                <option value="Kitchen">Kitchen</option>
                <option value="Toiletries">Toiletries</option>
                <option value="Medicines">Medicines</option>
                <option value="Other">Other</option>
            </select>
            <input
                type="number"
                name="quantity"
                min="0"
                step="0.5"
                placeholder="Qty"
                value={form.quantity}
                onChange={handleChange}
                title="Current Quantity"
            />
            <input
                name="unit"
                placeholder="Unit (kg, L)"
                value={form.unit}
                onChange={handleChange}
            />
            <input
                type="number"
                name="minThreshold"
                min="0"
                step="0.5"
                placeholder="Min"
                value={form.minThreshold}
                onChange={handleChange}
                title="Low Stock Alert Threshold"
            />
            <input
                type="number"
                name="usualRestockQty"
                min="0.5"
                step="0.5"
                placeholder="Buy qty"
                value={form.usualRestockQty}
                onChange={handleChange}
                title="Usual Buy Quantity"
            />
            <input
                name="storeTag"
                placeholder="Store"
                value={form.storeTag}
                onChange={handleChange}
            />
            <button type="submit" disabled={saving}>
                {saving ? 'Adding...' : '+ Add Item'}
            </button>
        </form>
    );
}