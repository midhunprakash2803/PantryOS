import { useState } from 'react';
import { CURRENCIES } from '../utils/formatters';

export default function SettingsSection({ user, dbHealth, onSaveProfile, theme, onToggleTheme }) {
    const [name, setName] = useState(user?.name || '');
    const [monthlyBudget, setMonthlyBudget] = useState(user?.monthlyBudget ?? 500);
    const [currency, setCurrency] = useState(user?.currency || 'USD');
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await onSaveProfile({
                name: name.trim(),
                monthlyBudget: Number(monthlyBudget || 0),
                currency,
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="analytics-grid">
            <div className="panel panel-padded">
                <div className="panel-header" style={{ padding: '0 0 12px 0', marginBottom: '16px' }}>
                    <div>
                        <h3>Account & Budget Settings</h3>
                        <p style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                            Stored directly in your MongoDB user profile.
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="field">
                        <label>Display Name</label>
                        <input
                            className="input"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    </div>

                    <div className="field">
                        <label>Email</label>
                        <input className="input" value={user?.email || ''} disabled />
                    </div>

                    <div className="form-grid-2">
                        <div className="field">
                            <label>Monthly Grocery Budget</label>
                            <input
                                className="input"
                                type="number"
                                min="0"
                                step="10"
                                value={monthlyBudget}
                                onChange={(e) => setMonthlyBudget(e.target.value)}
                            />
                        </div>
                        <div className="field">
                            <label>Display Currency</label>
                            <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                                {CURRENCIES.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button type="submit" className="btn-primary" disabled={saving}>
                            {saving ? 'Saving...' : 'Save Preferences'}
                        </button>
                    </div>
                </form>
            </div>

            <div className="panel panel-padded" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="panel-header" style={{ padding: '0 0 12px 0' }}>
                    <div>
                        <h3>Appearance & Database</h3>
                        <p style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                            Theme preferences and live MongoDB cluster telemetry.
                        </p>
                    </div>
                </div>

                <div className="batch-card" style={{ marginBottom: 0 }}>
                    <div>
                        <strong style={{ fontSize: '0.86rem' }}>Color Theme</strong>
                        <div className="item-meta-row">
                            Current mode: {theme === 'dark' ? 'Dark' : 'Light'}
                        </div>
                    </div>
                    <button type="button" className="btn-ghost btn-sm" onClick={onToggleTheme}>
                        Switch to {theme === 'dark' ? 'Light' : 'Dark'}
                    </button>
                </div>

                <div className="batch-card" style={{ marginBottom: 0 }}>
                    <div>
                        <strong style={{ fontSize: '0.86rem' }}>MongoDB Atlas Cluster</strong>
                        <div className="item-meta-row">
                            {dbHealth?.connected
                                ? `${dbHealth.host} / ${dbHealth.name}`
                                : 'Disconnected'}
                        </div>
                    </div>
                    <span className={`pill ${dbHealth?.connected ? 'pill-ok' : 'pill-expired'}`}>
                        {dbHealth?.connected ? 'Connected' : 'Offline'}
                    </span>
                </div>
            </div>
        </div>
    );
}
