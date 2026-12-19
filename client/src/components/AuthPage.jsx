import { useState } from 'react';
import { pantryApi, setStoredToken } from '../services/pantryApi';
import { BoxIcon, EyeIcon, MoonIcon, SunIcon } from './Icons';

export default function AuthPage({ theme, onToggleTheme, onAuthenticated, dbHealth }) {
    const [mode, setMode] = useState('login');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [seedStarter, setSeedStarter] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const payload =
                mode === 'login'
                    ? await pantryApi.login({ email, password })
                    : await pantryApi.register({ name, email, password, seedStarter });

            setStoredToken(payload.token);
            onAuthenticated(payload.user);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDemoLogin = async () => {
        setError('');
        setMode('login');
        setEmail('demo@pantryos.app');
        setPassword('Demo@1234');
        setLoading(true);
        try {
            const payload = await pantryApi.login({
                email: 'demo@pantryos.app',
                password: 'Demo@1234',
            });
            setStoredToken(payload.token);
            onAuthenticated(payload.user);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-shell">
            <section className="auth-showcase">
                <div className="brand">
                    <div className="brand-mark">
                        <BoxIcon size={18} />
                    </div>
                    <div>
                        <div className="brand-title">
                            PantryOS <span className="pro-tag">PRO</span>
                        </div>
                        <div className="brand-sub">Smart Household Inventory & Cost Ledger</div>
                    </div>
                </div>

                <div className="auth-hero">
                    <h1>Track every batch, cost, and expiry from one workspace.</h1>
                    <p>
                        Built on MongoDB Atlas with automated FEFO (First-Expired, First-Out)
                        stock consumption, weighted batch valuation, and smart grocery restocking.
                    </p>

                    <div className="auth-features">
                        <div className="auth-feature-card">
                            <strong>FEFO Batch Engine</strong>
                            <span>Automatically deducts from soonest-expiring batches first.</span>
                        </div>
                        <div className="auth-feature-card">
                            <strong>Smart Restock Queue</strong>
                            <span>Builds store-grouped shopping lists with trip cost estimates.</span>
                        </div>
                        <div className="auth-feature-card">
                            <strong>Budget & Waste Ledger</strong>
                            <span>Monitors monthly grocery spend against your target budget.</span>
                        </div>
                        <div className="auth-feature-card">
                            <strong>MongoDB Atlas Sync</strong>
                            <span>Private user-scoped inventory, batches, and audit logs.</span>
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div className={`db-pill ${dbHealth?.connected ? 'connected' : 'disconnected'}`}>
                        <span className="db-dot" />
                        <span>
                            {dbHealth?.connected
                                ? `Connected to ${dbHealth.name || 'MongoDB Atlas'}`
                                : 'Connecting to MongoDB...'}
                        </span>
                    </div>
                </div>
            </section>

            <section className="auth-panel">
                <button
                    type="button"
                    className="btn-icon auth-theme-btn"
                    onClick={onToggleTheme}
                    title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                >
                    {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
                </button>

                <div className="auth-card">
                    <div className="auth-card-header">
                        <h2>{mode === 'login' ? 'Welcome back' : 'Create your pantry'}</h2>
                        <p>
                            {mode === 'login'
                                ? 'Sign in to access your synced MongoDB inventory.'
                                : 'Set up your personal pantry workspace in seconds.'}
                        </p>
                    </div>

                    <div className="auth-tabs">
                        <button
                            type="button"
                            className={mode === 'login' ? 'active' : ''}
                            onClick={() => {
                                setMode('login');
                                setError('');
                            }}
                        >
                            Sign In
                        </button>
                        <button
                            type="button"
                            className={mode === 'register' ? 'active' : ''}
                            onClick={() => {
                                setMode('register');
                                setError('');
                            }}
                        >
                            Create Account
                        </button>
                    </div>

                    {error && (
                        <div className="banner banner-danger" style={{ marginBottom: '14px' }}>
                            <span>{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {mode === 'register' && (
                            <div className="field">
                                <label>Full Name</label>
                                <input
                                    className="input"
                                    placeholder="Alex Mercer"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />
                            </div>
                        )}

                        <div className="field">
                            <label>Email Address</label>
                            <input
                                className="input"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="field">
                            <label>Password</label>
                            <div className="password-wrap">
                                <input
                                    className="input"
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder={mode === 'register' ? 'Min 6 characters' : '••••••••'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    minLength={6}
                                    required
                                />
                                <button
                                    type="button"
                                    className="password-eye"
                                    onClick={() => setShowPassword((s) => !s)}
                                    aria-label="Toggle password visibility"
                                >
                                    <EyeIcon />
                                </button>
                            </div>
                        </div>

                        {mode === 'register' && (
                            <label
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    fontSize: '0.8rem',
                                    color: 'var(--text-secondary)',
                                    cursor: 'pointer',
                                }}
                            >
                                <input
                                    type="checkbox"
                                    checked={seedStarter}
                                    onChange={(e) => setSeedStarter(e.target.checked)}
                                />
                                Include 11 starter pantry items & batches
                            </label>
                        )}

                        <button
                            type="submit"
                            className="btn-primary"
                            style={{ width: '100%', padding: '10px', marginTop: '4px' }}
                            disabled={loading}
                        >
                            {loading
                                ? 'Authenticating...'
                                : mode === 'login'
                                  ? 'Sign In'
                                  : 'Create Account'}
                        </button>
                    </form>

                    <div className="auth-divider">or try instant demo</div>

                    <button
                        type="button"
                        className="btn-ghost"
                        style={{ width: '100%', padding: '9px' }}
                        onClick={handleDemoLogin}
                        disabled={loading}
                    >
                        Continue as Demo User (demo@pantryos.app)
                    </button>
                </div>
            </section>
        </div>
    );
}
