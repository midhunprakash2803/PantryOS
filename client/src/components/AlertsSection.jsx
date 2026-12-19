import { formatCurrency, formatDate } from '../utils/formatters';

export default function AlertsSection({
    currency = 'USD',
    expiredBatches = [],
    expiringBatches = [],
    lowStockItems = [],
    onDiscardBatch,
    onOpenRestock,
}) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="panel">
                <div className="panel-header">
                    <div>
                        <h3>Expired Batches</h3>
                        <p style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                            Discard expired stock to update quantities and record waste loss in MongoDB.
                        </p>
                    </div>
                    <span className={`pill ${expiredBatches.length > 0 ? 'pill-expired' : ''}`}>
                        {expiredBatches.length} expired
                    </span>
                </div>

                {expiredBatches.length === 0 ? (
                    <div className="empty-state" style={{ padding: '28px 16px' }}>
                        <p>No expired active batches.</p>
                    </div>
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Item</th>
                                    <th>Remaining</th>
                                    <th>Expired On</th>
                                    <th>Value at Risk</th>
                                    <th style={{ textAlign: 'right' }}>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {expiredBatches.map((b) => (
                                    <tr key={b._id}>
                                        <td>
                                            <div className="item-name-cell">
                                                <div className="item-name-row">{b.itemName}</div>
                                                <div className="item-meta-row">
                                                    <span>{b.category}</span>
                                                    <span>•</span>
                                                    <span>{b.location}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="tabular">{b.quantityRemaining} {b.unit}</td>
                                        <td>
                                            <span className="pill pill-expired">
                                                {formatDate(b.expiresAt)}
                                            </span>
                                        </td>
                                        <td className="tabular">{formatCurrency(b.valueAtRisk, currency)}</td>
                                        <td style={{ textAlign: 'right' }}>
                                            <button
                                                type="button"
                                                className="btn-sm btn-warn-soft"
                                                onClick={() => onDiscardBatch(b.itemId, b._id)}
                                            >
                                                Discard Waste
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <div className="analytics-grid">
                <div className="panel">
                    <div className="panel-header">
                        <h3>Expiring Within 7 Days</h3>
                        <span className={`pill ${expiringBatches.length > 0 ? 'pill-low' : ''}`}>
                            {expiringBatches.length} batches
                        </span>
                    </div>
                    {expiringBatches.length === 0 ? (
                        <div className="empty-state" style={{ padding: '28px 16px' }}>
                            <p>Nothing expiring in the next 7 days.</p>
                        </div>
                    ) : (
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Item</th>
                                        <th>Qty</th>
                                        <th>Window</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {expiringBatches.map((b) => (
                                        <tr key={b._id}>
                                            <td>
                                                <div style={{ fontWeight: 500 }}>{b.itemName}</div>
                                                <div className="item-meta-row">{b.location}</div>
                                            </td>
                                            <td className="tabular">{b.quantityRemaining} {b.unit}</td>
                                            <td>
                                                <span className="pill pill-low">
                                                    {b.daysLeft === 0 ? 'Today' : `${b.daysLeft}d left`}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div className="panel">
                    <div className="panel-header">
                        <h3>Low & Out of Stock</h3>
                        <span className={`pill ${lowStockItems.length > 0 ? 'pill-low' : ''}`}>
                            {lowStockItems.length} items
                        </span>
                    </div>
                    {lowStockItems.length === 0 ? (
                        <div className="empty-state" style={{ padding: '28px 16px' }}>
                            <p>All items are above minimum thresholds.</p>
                        </div>
                    ) : (
                        <div className="table-wrap">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Item</th>
                                        <th>Stock</th>
                                        <th style={{ textAlign: 'right' }}>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {lowStockItems.map((item) => (
                                        <tr key={item._id}>
                                            <td>
                                                <div style={{ fontWeight: 500 }}>{item.name}</div>
                                                <div className="item-meta-row">{item.location}</div>
                                            </td>
                                            <td className="tabular">
                                                {item.currentQty} / {item.minThreshold} {item.unit}
                                            </td>
                                            <td style={{ textAlign: 'right' }}>
                                                <button
                                                    type="button"
                                                    className="btn-ghost btn-sm"
                                                    onClick={() => onOpenRestock(item)}
                                                >
                                                    Restock
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
