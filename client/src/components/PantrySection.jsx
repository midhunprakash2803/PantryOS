import { useState } from 'react';
import {
    CATEGORIES,
    LOCATIONS,
    exportInventoryCsv,
    formatCurrency,
    getExpiryMeta,
} from '../utils/formatters';
import {
    CartIcon,
    DownloadIcon,
    GridIcon,
    ListIcon,
    MinusIcon,
    PlusIcon,
    SearchIcon,
    SlidersIcon,
    TrashIcon,
} from './Icons';

export default function PantrySection({
    items,
    currency = 'USD',
    filters,
    onFilterChange,
    onConsume,
    onOpenRestock,
    onToggleCart,
    onInspect,
    onDelete,
    onBulkAction,
    onOpenAdd,
    onSeedSample,
}) {
    const [viewMode, setViewMode] = useState('grid');
    const [selectedIds, setSelectedIds] = useState([]);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);

    const visibleIds = items.map((i) => i._id);
    const allSelected =
        items.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

    const toggleSelect = (id) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    };

    const toggleSelectAll = () => {
        if (allSelected) setSelectedIds([]);
        else setSelectedIds(visibleIds);
    };

    const runBulk = async (action) => {
        if (selectedIds.length === 0) return;
        await onBulkAction(action, selectedIds);
        setSelectedIds([]);
    };

    const getStockBarMeta = (item) => {
        const target = Math.max(item.targetStockQty || 1, item.minThreshold || 1, 1);
        const pct = Math.min(100, Math.round((item.currentQty / target) * 100));
        if (item.currentQty <= 0) return { pct: 0, state: 'out' };
        if (item.isLowStock) return { pct, state: 'low' };
        return { pct, state: 'ok' };
    };

    return (
        <div>
            <div className="toolbar">
                <div className="toolbar-group" style={{ flex: 1, minWidth: '250px' }}>
                    <div className="search-box">
                        <SearchIcon />
                        <input
                            className="input"
                            placeholder="Search name, store, or notes..."
                            value={filters.search}
                            onChange={(e) => onFilterChange({ search: e.target.value })}
                        />
                    </div>

                    <div className="segmented" role="tablist" aria-label="Category filter">
                        {['All', ...CATEGORIES].map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                className={filters.category === cat ? 'active' : ''}
                                onClick={() => onFilterChange({ category: cat })}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="toolbar-group">
                    <select
                        value={filters.location}
                        onChange={(e) => onFilterChange({ location: e.target.value })}
                        aria-label="Filter by location"
                    >
                        <option value="All">All Locations</option>
                        {LOCATIONS.map((loc) => (
                            <option key={loc} value={loc}>{loc}</option>
                        ))}
                    </select>

                    <button
                        type="button"
                        className={`chip-toggle ${filters.lowStockOnly ? 'active' : ''}`}
                        onClick={() => onFilterChange({ lowStockOnly: !filters.lowStockOnly })}
                    >
                        Low Stock
                    </button>

                    <button
                        type="button"
                        className={`chip-toggle ${filters.expiringOnly ? 'active' : ''}`}
                        onClick={() => onFilterChange({ expiringOnly: !filters.expiringOnly })}
                    >
                        Expiring
                    </button>

                    <select
                        value={filters.sort}
                        onChange={(e) => onFilterChange({ sort: e.target.value })}
                        aria-label="Sort items"
                    >
                        <option value="category">Sort: Category</option>
                        <option value="name">Sort: Name</option>
                        <option value="expiry">Sort: Expiry Soonest</option>
                        <option value="qty_asc">Sort: Qty Low → High</option>
                        <option value="value_desc">Sort: Value High → Low</option>
                        <option value="updated">Sort: Recently Updated</option>
                    </select>

                    <div className="segmented" aria-label="View mode">
                        <button
                            type="button"
                            className={viewMode === 'grid' ? 'active' : ''}
                            onClick={() => setViewMode('grid')}
                            title="Grid View"
                        >
                            <GridIcon />
                        </button>
                        <button
                            type="button"
                            className={viewMode === 'table' ? 'active' : ''}
                            onClick={() => setViewMode('table')}
                            title="Table View"
                        >
                            <ListIcon />
                        </button>
                    </div>

                    <button
                        type="button"
                        className="btn-ghost btn-sm"
                        onClick={() => exportInventoryCsv(items)}
                        disabled={items.length === 0}
                    >
                        <DownloadIcon />
                        CSV
                    </button>
                </div>
            </div>

            {selectedIds.length > 0 && (
                <div className="bulk-bar">
                    <span className="tabular" style={{ fontWeight: 600, fontSize: '0.84rem' }}>
                        {selectedIds.length} item{selectedIds.length > 1 ? 's' : ''} selected
                    </span>
                    <div className="toolbar-group">
                        <button type="button" className="btn-ghost btn-sm" onClick={() => runBulk('consume')}>
                            Consume 1 Each
                        </button>
                        <button type="button" className="btn-ghost btn-sm" onClick={() => runBulk('cart_add')}>
                            Add to Shopping List
                        </button>
                        <button
                            type="button"
                            className="btn-sm"
                            style={{ background: 'var(--danger)', color: '#fff' }}
                            onClick={() => runBulk('delete')}
                        >
                            Delete Selected
                        </button>
                        <button type="button" className="btn-ghost btn-sm" onClick={() => setSelectedIds([])}>
                            Clear
                        </button>
                    </div>
                </div>
            )}

            {items.length === 0 ? (
                <div className="panel">
                    <div className="empty-state">
                        <h3>No items match your view</h3>
                        <p>
                            Add a pantry item or load sample starter items to track FEFO batches,
                            expirations, and valuations in MongoDB.
                        </p>
                        <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                            <button type="button" className="btn-primary" onClick={onOpenAdd}>
                                <PlusIcon /> Add Item
                            </button>
                            <button type="button" className="btn-ghost" onClick={onSeedSample}>
                                Load Sample Pantry
                            </button>
                        </div>
                    </div>
                </div>
            ) : viewMode === 'grid' ? (
                <div className="cards-grid">
                    {items.map((item) => {
                        const bar = getStockBarMeta(item);
                        const expiry = getExpiryMeta(item.nearestExpiry);
                        const selected = selectedIds.includes(item._id);
                        const isConfirming = confirmDeleteId === item._id;

                        return (
                            <article key={item._id} className={`inv-card ${selected ? 'selected' : ''}`}>
                                <div className="inv-card-top">
                                    <div style={{ display: 'flex', gap: '9px', alignItems: 'flex-start' }}>
                                        <input
                                            type="checkbox"
                                            checked={selected}
                                            onChange={() => toggleSelect(item._id)}
                                            style={{ marginTop: '4px' }}
                                            aria-label={`Select ${item.name}`}
                                        />
                                        <div className="item-name-cell">
                                            <div className="item-name-row">{item.name}</div>
                                            <div className="item-meta-row">
                                                <span>{item.category}</span>
                                                <span>•</span>
                                                <span>{item.location}</span>
                                                {item.storeTag && (
                                                    <>
                                                        <span>•</span>
                                                        <span>{item.storeTag}</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {item.currentQty <= 0 ? (
                                        <span className="pill pill-out">Out</span>
                                    ) : item.isLowStock ? (
                                        <span className="pill pill-low">Low</span>
                                    ) : (
                                        <span className="pill pill-ok">Stocked</span>
                                    )}
                                </div>

                                <div className="stock-cell">
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                                        <div className="stock-numbers tabular">
                                            <span>{item.currentQty} {item.unit}</span>
                                            <span style={{ color: 'var(--muted)', fontSize: '0.74rem', fontWeight: 400 }}>
                                                / target {item.targetStockQty}
                                            </span>
                                        </div>
                                        <span className="tabular" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                                            {formatCurrency(item.stockValue, currency)}
                                        </span>
                                    </div>
                                    <div className="stock-bar">
                                        <div
                                            className={`stock-bar-fill ${bar.state}`}
                                            style={{ width: `${bar.pct}%` }}
                                        />
                                    </div>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                    <span className={`pill ${expiry.pillClass}`}>
                                        {expiry.label}
                                    </span>
                                    {item.inCart && <span className="pill pill-brand">In Shopping List</span>}
                                </div>

                                <div className="inv-card-actions">
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                        <button
                                            type="button"
                                            className="btn-ghost btn-sm"
                                            onClick={() => onConsume(item)}
                                            disabled={item.currentQty <= 0}
                                            title="Consume 1 (FEFO)"
                                        >
                                            <MinusIcon /> 1
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-primary btn-sm"
                                            onClick={() => onOpenRestock(item)}
                                        >
                                            <PlusIcon /> Restock
                                        </button>
                                    </div>

                                    <div style={{ display: 'flex', gap: '4px' }}>
                                        <button
                                            type="button"
                                            className={`btn-sm ${item.inCart ? 'btn-success' : 'btn-ghost'}`}
                                            onClick={() => onToggleCart(item._id, !item.inCart)}
                                            title="Toggle shopping list"
                                        >
                                            <CartIcon />
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-ghost btn-sm"
                                            onClick={() => onInspect(item)}
                                            title="Inspect batches & edit"
                                        >
                                            <SlidersIcon />
                                        </button>
                                        {isConfirming ? (
                                            <button
                                                type="button"
                                                className="btn-sm"
                                                style={{ background: 'var(--danger)', color: '#fff' }}
                                                onClick={() => {
                                                    setConfirmDeleteId(null);
                                                    onDelete(item._id);
                                                }}
                                                onMouseLeave={() => setConfirmDeleteId(null)}
                                            >
                                                Sure?
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                className="btn-danger-soft btn-sm"
                                                onClick={() => setConfirmDeleteId(item._id)}
                                                title="Delete item"
                                            >
                                                <TrashIcon />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            ) : (
                <div className="panel">
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th style={{ width: '36px' }}>
                                        <input
                                            type="checkbox"
                                            checked={allSelected}
                                            onChange={toggleSelectAll}
                                            aria-label="Select all"
                                        />
                                    </th>
                                    <th>Item</th>
                                    <th>Stock Level</th>
                                    <th>Avg Cost / Value</th>
                                    <th>Next Expiry</th>
                                    <th style={{ textAlign: 'right' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item) => {
                                    const bar = getStockBarMeta(item);
                                    const expiry = getExpiryMeta(item.nearestExpiry);
                                    const isConfirming = confirmDeleteId === item._id;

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
                                                            <span className="pill pill-out">Out of Stock</span>
                                                        ) : item.isLowStock ? (
                                                            <span className="pill pill-low">Low Stock</span>
                                                        ) : null}
                                                        {item.inCart && (
                                                            <span className="pill pill-brand">In List</span>
                                                        )}
                                                    </div>
                                                    <div className="item-meta-row">
                                                        <span>{item.category}</span>
                                                        <span>•</span>
                                                        <span>{item.location}</span>
                                                        {item.storeTag && (
                                                            <>
                                                                <span>•</span>
                                                                <span>{item.storeTag}</span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <div className="stock-cell">
                                                    <div className="stock-numbers tabular">
                                                        <span>{item.currentQty} {item.unit}</span>
                                                        <span style={{ color: 'var(--muted)', fontSize: '0.75rem', fontWeight: 400 }}>
                                                            / min {item.minThreshold}
                                                        </span>
                                                    </div>
                                                    <div className="stock-bar">
                                                        <div
                                                            className={`stock-bar-fill ${bar.state}`}
                                                            style={{ width: `${bar.pct}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="tabular">
                                                <div style={{ fontWeight: 500 }}>
                                                    {formatCurrency(item.stockValue, currency)}
                                                </div>
                                                <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                                                    {formatCurrency(item.averageUnitCost, currency)}/{item.unit}
                                                </div>
                                            </td>

                                            <td>
                                                <span className={`pill ${expiry.pillClass}`}>
                                                    {expiry.label}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="actions-cell">
                                                    <button
                                                        type="button"
                                                        className="btn-ghost btn-sm"
                                                        onClick={() => onConsume(item)}
                                                        disabled={item.currentQty <= 0}
                                                    >
                                                        <MinusIcon /> 1
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn-ghost btn-sm"
                                                        onClick={() => onOpenRestock(item)}
                                                    >
                                                        <PlusIcon /> Restock
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className={`btn-sm ${item.inCart ? 'btn-success' : 'btn-ghost'}`}
                                                        onClick={() => onToggleCart(item._id, !item.inCart)}
                                                    >
                                                        <CartIcon />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn-ghost btn-sm"
                                                        onClick={() => onInspect(item)}
                                                    >
                                                        <SlidersIcon />
                                                    </button>
                                                    {isConfirming ? (
                                                        <button
                                                            type="button"
                                                            className="btn-sm"
                                                            style={{ background: 'var(--danger)', color: '#fff' }}
                                                            onClick={() => {
                                                                setConfirmDeleteId(null);
                                                                onDelete(item._id);
                                                            }}
                                                            onMouseLeave={() => setConfirmDeleteId(null)}
                                                        >
                                                            Confirm
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="btn-danger-soft btn-sm"
                                                            onClick={() => setConfirmDeleteId(item._id)}
                                                        >
                                                            <TrashIcon />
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
            )}
        </div>
    );
}
