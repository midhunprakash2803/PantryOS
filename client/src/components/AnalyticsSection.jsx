import { useState } from 'react';
import {
    exportTransactionsCsv,
    formatCurrency,
    formatDateTime,
} from '../utils/formatters';
import { DownloadIcon } from './Icons';

export default function AnalyticsSection({ analytics, currency = 'USD' }) {
    const [txFilter, setTxFilter] = useState('ALL');

    if (!analytics) {
        return (
            <div className="panel">
                <div className="empty-state">
                    <p>Loading MongoDB analytics...</p>
                </div>
            </div>
        );
    }

    const {
        summary,
        categoryBreakdown = [],
        locationBreakdown = [],
        txSummary = {},
        recentTransactions = [],
    } = analytics;

    const maxCatValue = Math.max(1, ...categoryBreakdown.map((c) => c.value || 0));
    const maxLocValue = Math.max(1, ...locationBreakdown.map((l) => l.value || 0));

    const filteredTx =
        txFilter === 'ALL'
            ? recentTransactions
            : recentTransactions.filter((t) => t.type === txFilter);

    const txTypePill = (type) => {
        if (type === 'PURCHASE') return 'pill-ok';
        if (type === 'WASTE_EXPIRED') return 'pill-expired';
        if (type === 'CONSUME') return 'pill-brand';
        return '';
    };

    return (
        <div>
            <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                <div className="kpi-card">
                    <div className="kpi-label">Lifetime Purchased</div>
                    <div className="kpi-value tabular">
                        {formatCurrency(txSummary.PURCHASE?.totalCost || 0, currency)}
                    </div>
                    <div className="kpi-sub tabular">
                        {txSummary.PURCHASE?.count || 0} purchase entries
                    </div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-label">Lifetime Consumed</div>
                    <div className="kpi-value tabular">
                        {formatCurrency(txSummary.CONSUME?.totalCost || 0, currency)}
                    </div>
                    <div className="kpi-sub tabular">
                        {txSummary.CONSUME?.count || 0} FEFO consumptions
                    </div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-label">Expired Waste Loss</div>
                    <div
                        className="kpi-value tabular"
                        style={{ color: txSummary.WASTE_EXPIRED?.totalCost > 0 ? 'var(--danger)' : undefined }}
                    >
                        {formatCurrency(txSummary.WASTE_EXPIRED?.totalCost || 0, currency)}
                    </div>
                    <div className="kpi-sub tabular">
                        {txSummary.WASTE_EXPIRED?.count || 0} discarded batches
                    </div>
                </div>
            </div>

            <div className="analytics-grid">
                <div className="panel panel-padded">
                    <div className="panel-header" style={{ padding: '0 0 12px 0', marginBottom: '12px' }}>
                        <h3>Value by Category</h3>
                        <span className="tabular" style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                            {formatCurrency(summary?.totalValue || 0, currency)} total
                        </span>
                    </div>
                    {categoryBreakdown.length === 0 ? (
                        <p style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>No inventory data yet.</p>
                    ) : (
                        categoryBreakdown.map((cat) => (
                            <div key={cat.name} className="breakdown-row">
                                <div className="breakdown-head">
                                    <span>{cat.name} ({cat.count})</span>
                                    <span className="tabular">{formatCurrency(cat.value, currency)}</span>
                                </div>
                                <div className="breakdown-track">
                                    <div
                                        className="breakdown-fill"
                                        style={{ width: `${Math.round((cat.value / maxCatValue) * 100)}%` }}
                                    />
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="panel panel-padded">
                    <div className="panel-header" style={{ padding: '0 0 12px 0', marginBottom: '12px' }}>
                        <h3>Value by Storage Location</h3>
                        <span className="tabular" style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                            {summary?.totalItems || 0} items
                        </span>
                    </div>
                    {locationBreakdown.length === 0 ? (
                        <p style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>No location data yet.</p>
                    ) : (
                        locationBreakdown.map((loc) => (
                            <div key={loc.name} className="breakdown-row">
                                <div className="breakdown-head">
                                    <span>{loc.name} ({loc.count})</span>
                                    <span className="tabular">{formatCurrency(loc.value, currency)}</span>
                                </div>
                                <div className="breakdown-track">
                                    <div
                                        className="breakdown-fill"
                                        style={{ width: `${Math.round((loc.value / maxLocValue) * 100)}%` }}
                                    />
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <div className="panel">
                <div className="panel-header" style={{ flexWrap: 'wrap', gap: '10px' }}>
                    <h3>MongoDB Stock Transaction Ledger</h3>
                    <div className="toolbar-group">
                        <div className="segmented">
                            {['ALL', 'PURCHASE', 'CONSUME', 'WASTE_EXPIRED'].map((type) => (
                                <button
                                    key={type}
                                    type="button"
                                    className={txFilter === type ? 'active' : ''}
                                    onClick={() => setTxFilter(type)}
                                >
                                    {type === 'ALL' ? 'All' : type === 'WASTE_EXPIRED' ? 'Waste' : type}
                                </button>
                            ))}
                        </div>
                        <button
                            type="button"
                            className="btn-ghost btn-sm"
                            onClick={() => exportTransactionsCsv(filteredTx)}
                            disabled={filteredTx.length === 0}
                        >
                            <DownloadIcon /> CSV
                        </button>
                    </div>
                </div>

                {filteredTx.length === 0 ? (
                    <div className="empty-state" style={{ padding: '28px 16px' }}>
                        <p>No transactions recorded for this filter.</p>
                    </div>
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Time</th>
                                    <th>Item</th>
                                    <th>Type</th>
                                    <th>Delta</th>
                                    <th>Cost</th>
                                    <th>Note</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredTx.map((tx) => (
                                    <tr key={tx._id}>
                                        <td className="tabular" style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                                            {formatDateTime(tx.occurredAt)}
                                        </td>
                                        <td style={{ fontWeight: 500 }}>
                                            {tx.itemId?.name || 'Deleted Item'}
                                        </td>
                                        <td>
                                            <span className={`pill ${txTypePill(tx.type)}`}>{tx.type}</span>
                                        </td>
                                        <td className="tabular">
                                            {tx.deltaQty > 0 ? `+${tx.deltaQty}` : tx.deltaQty} {tx.itemId?.unit || ''}
                                        </td>
                                        <td className="tabular">{formatCurrency(tx.totalCost, currency)}</td>
                                        <td style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
                                            {tx.note || '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
