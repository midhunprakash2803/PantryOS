import { formatCurrency, formatDate } from '../utils/formatters';
import { PlusIcon } from './Icons';

const RING_COLORS = ['#6366f1', '#16a34a', '#f59e0b', '#ec4899'];

export default function DashboardSection({
    user,
    analytics,
    items,
    onNavigate,
    onOpenAdd,
    onOpenRestock,
    onDiscardBatch,
}) {
    const currency = user?.currency || 'USD';
    const budget = user?.monthlyBudget || 500;
    const summary = analytics?.summary || {
        totalItems: items.length,
        totalValue: 0,
        lowStockCount: 0,
        outOfStockCount: 0,
        shoppingCount: 0,
        expiringSoonCount: 0,
        expiredCount: 0,
        monthlySpend: 0,
        monthlyWaste: 0,
    };

    const budgetPct = budget > 0 ? Math.min(100, Math.round((summary.monthlySpend / budget) * 100)) : 0;
    const categories = analytics?.categoryBreakdown || [];
    const totalCatValue = Math.max(1, categories.reduce((s, c) => s + (c.value || 0), 0));

    // Build SVG donut segments
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    const segments = categories.map((cat, idx) => {
        const ratio = (cat.value || 0) / totalCatValue;
        const dash = ratio * circumference;
        const seg = {
            ...cat,
            color: RING_COLORS[idx % RING_COLORS.length],
            dashArray: `${dash} ${circumference - dash}`,
            dashOffset: -offset,
        };
        offset += dash;
        return seg;
    });

    const daily = analytics?.dailyActivity || [];
    const maxDaily = Math.max(
        1,
        ...daily.flatMap((d) => [d.purchase || 0, d.consume || 0])
    );

    const urgentBatches = [
        ...(analytics?.expiredBatches || []).map((b) => ({ ...b, isExpired: true })),
        ...(analytics?.expiringBatches || []).map((b) => ({ ...b, isExpired: false })),
    ].slice(0, 5);

    const lowItems = items.filter((i) => i.isLowStock).slice(0, 5);

    return (
        <div>
            <div className="kpi-grid">
                <div className="kpi-card">
                    <div className="kpi-label">Inventory Valuation</div>
                    <div className="kpi-value tabular">{formatCurrency(summary.totalValue, currency)}</div>
                    <div className="kpi-sub tabular">
                        {summary.totalItems} SKUs tracked in MongoDB
                    </div>
                </div>

                <div className="kpi-card">
                    <div className="kpi-label">
                        <span>Monthly Grocery Spend</span>
                        <span className="tabular">{budgetPct}%</span>
                    </div>
                    <div className="kpi-value tabular">{formatCurrency(summary.monthlySpend, currency)}</div>
                    <div className="kpi-sub tabular">
                        of {formatCurrency(budget, currency)} budget • Waste {formatCurrency(summary.monthlyWaste, currency)}
                    </div>
                </div>

                <div className="kpi-card">
                    <div className="kpi-label">Restock Queue</div>
                    <div className="kpi-value tabular">{summary.shoppingCount}</div>
                    <div className="kpi-sub tabular">
                        {summary.outOfStockCount} out of stock • {summary.lowStockCount} low
                    </div>
                </div>

                <div className="kpi-card">
                    <div className="kpi-label">Expiry Watch</div>
                    <div
                        className="kpi-value tabular"
                        style={{ color: summary.expiredCount > 0 ? 'var(--danger)' : undefined }}
                    >
                        {(summary.expiredCount || 0) + (summary.expiringSoonCount || 0)}
                    </div>
                    <div className="kpi-sub tabular">
                        {summary.expiredCount} expired • {summary.expiringSoonCount} within 7d
                    </div>
                </div>
            </div>

            <div className="dashboard-grid">
                <div className="panel panel-padded">
                    <div className="panel-header" style={{ padding: '0 0 12px 0', marginBottom: '14px' }}>
                        <div>
                            <h3>7-Day Stock Flow</h3>
                            <p style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                                Purchases (indigo) vs. FEFO Consumption (green)
                            </p>
                        </div>
                        <button type="button" className="btn-ghost btn-sm" onClick={() => onNavigate('analytics')}>
                            Full Ledger
                        </button>
                    </div>

                    <div className="activity-bars">
                        {daily.map((day) => {
                            const pHeight = Math.max(4, Math.round(((day.purchase || 0) / maxDaily) * 96));
                            const cHeight = Math.max(4, Math.round(((day.consume || 0) / maxDaily) * 96));
                            return (
                                <div key={day.date} className="activity-col">
                                    <div className="activity-bar-pair">
                                        <div
                                            className="activity-bar purchase"
                                            style={{ height: `${day.purchase > 0 ? pHeight : 3}px`, opacity: day.purchase > 0 ? 1 : 0.2 }}
                                            title={`Purchased: ${formatCurrency(day.purchase, currency)}`}
                                        />
                                        <div
                                            className="activity-bar consume"
                                            style={{ height: `${day.consume > 0 ? cHeight : 3}px`, opacity: day.consume > 0 ? 1 : 0.2 }}
                                            title={`Consumed: ${formatCurrency(day.consume, currency)}`}
                                        />
                                    </div>
                                    <span className="activity-day">{day.label}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="panel panel-padded">
                    <div className="panel-header" style={{ padding: '0 0 12px 0', marginBottom: '14px' }}>
                        <h3>Valuation by Category</h3>
                        <button type="button" className="btn-primary btn-sm" onClick={onOpenAdd}>
                            <PlusIcon /> Add Item
                        </button>
                    </div>

                    {categories.length === 0 ? (
                        <p style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>
                            Add items to visualize category valuation.
                        </p>
                    ) : (
                        <div className="donut-wrap">
                            <svg width="132" height="132" viewBox="0 0 132 132">
                                <circle
                                    cx="66"
                                    cy="66"
                                    r={radius}
                                    fill="none"
                                    stroke="var(--surface-subtle)"
                                    strokeWidth="16"
                                />
                                {segments.map((seg) => (
                                    <circle
                                        key={seg.name}
                                        cx="66"
                                        cy="66"
                                        r={radius}
                                        fill="none"
                                        stroke={seg.color}
                                        strokeWidth="16"
                                        strokeDasharray={seg.dashArray}
                                        strokeDashoffset={seg.dashOffset}
                                        transform="rotate(-90 66 66)"
                                    />
                                ))}
                                <text
                                    x="66"
                                    y="64"
                                    textAnchor="middle"
                                    fill="var(--text)"
                                    fontSize="14"
                                    fontWeight="700"
                                >
                                    {summary.totalItems}
                                </text>
                                <text
                                    x="66"
                                    y="80"
                                    textAnchor="middle"
                                    fill="var(--muted)"
                                    fontSize="10"
                                >
                                    SKUs
                                </text>
                            </svg>

                            <div className="donut-legend">
                                {segments.map((seg) => (
                                    <div key={seg.name} className="legend-row">
                                        <span>
                                            <span className="legend-dot" style={{ background: seg.color }} />
                                            {seg.name} ({seg.count})
                                        </span>
                                        <span className="tabular" style={{ fontWeight: 600 }}>
                                            {formatCurrency(seg.value, currency)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="analytics-grid">
                <div className="panel">
                    <div className="panel-header">
                        <h3>Urgent Expiry Action</h3>
                        <button type="button" className="btn-ghost btn-sm" onClick={() => onNavigate('alerts')}>
                            View All
                        </button>
                    </div>
                    {urgentBatches.length === 0 ? (
                        <div className="empty-state" style={{ padding: '26px 16px' }}>
                            <p>No expired or soon-expiring batches.</p>
                        </div>
                    ) : (
                        <div className="table-wrap">
                            <table className="data-table">
                                <tbody>
                                    {urgentBatches.map((b) => (
                                        <tr key={b._id}>
                                            <td>
                                                <div style={{ fontWeight: 500 }}>{b.itemName}</div>
                                                <div className="item-meta-row">
                                                    <span>{b.quantityRemaining} {b.unit}</span>
                                                    <span>•</span>
                                                    <span>{b.location}</span>
                                                </div>
                                            </td>
                                            <td>
                                                <span className={`pill ${b.isExpired ? 'pill-expired' : 'pill-low'}`}>
                                                    {b.isExpired
                                                        ? `Expired ${formatDate(b.expiresAt)}`
                                                        : `${b.daysLeft === 0 ? 'Today' : `${b.daysLeft}d left`}`}
                                                </span>
                                            </td>
                                            <td style={{ textAlign: 'right' }}>
                                                {b.isExpired && (
                                                    <button
                                                        type="button"
                                                        className="btn-sm btn-warn-soft"
                                                        onClick={() => onDiscardBatch(b.itemId, b._id)}
                                                    >
                                                        Discard
                                                    </button>
                                                )}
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
                        <h3>Priority Restocks</h3>
                        <button type="button" className="btn-ghost btn-sm" onClick={() => onNavigate('shopping')}>
                            Shopping List
                        </button>
                    </div>
                    {lowItems.length === 0 ? (
                        <div className="empty-state" style={{ padding: '26px 16px' }}>
                            <p>All inventory items are well stocked.</p>
                        </div>
                    ) : (
                        <div className="table-wrap">
                            <table className="data-table">
                                <tbody>
                                    {lowItems.map((item) => (
                                        <tr key={item._id}>
                                            <td>
                                                <div style={{ fontWeight: 500 }}>{item.name}</div>
                                                <div className="item-meta-row">
                                                    <span className="tabular">{item.currentQty} / min {item.minThreshold} {item.unit}</span>
                                                    <span>•</span>
                                                    <span>{item.storeTag || 'Supermarket'}</span>
                                                </div>
                                            </td>
                                            <td style={{ textAlign: 'right' }}>
                                                <button
                                                    type="button"
                                                    className="btn-ghost btn-sm"
                                                    onClick={() => onOpenRestock(item)}
                                                >
                                                    <PlusIcon /> Restock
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
