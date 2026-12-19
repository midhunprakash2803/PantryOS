import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    getStoredToken,
    pantryApi,
    setStoredToken,
    setUnauthorizedHandler,
} from './services/pantryApi';
import { formatCurrency } from './utils/formatters';
import {
    BellIcon,
    BoxIcon,
    CartIcon,
    ChartIcon,
    DashboardIcon,
    LogOutIcon,
    MenuIcon,
    MoonIcon,
    PlusIcon,
    RefreshIcon,
    SettingsIcon,
    SunIcon,
} from './components/Icons';
import AuthPage from './components/AuthPage';
import DashboardSection from './components/DashboardSection';
import PantrySection from './components/PantrySection';
import ShoppingSection from './components/ShoppingSection';
import AlertsSection from './components/AlertsSection';
import AnalyticsSection from './components/AnalyticsSection';
import SettingsSection from './components/SettingsSection';
import AddItemModal from './components/AddItemModal';
import RestockModal from './components/RestockModal';
import ItemDrawer from './components/ItemDrawer';

const getInitialTheme = () => {
    try {
        const saved = localStorage.getItem('pantry-theme');
        if (saved === 'light' || saved === 'dark') return saved;
        if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
    } catch {
        // ignore
    }
    return 'light';
};

const TAB_META = {
    overview: { title: 'Overview', sub: 'Real-time household stock, budget & expiry pulse' },
    inventory: { title: 'Inventory', sub: 'FEFO batch-tracked items across all storage zones' },
    shopping: { title: 'Shopping List', sub: 'Store-grouped restock queue & cost estimator' },
    alerts: { title: 'Expiry & Alerts', sub: 'Spoilage prevention & low-stock monitor' },
    analytics: { title: 'Ledger & Analytics', sub: 'Spend vs. waste metrics and MongoDB audit trail' },
    settings: { title: 'Settings', sub: 'Account preferences, monthly budget & database health' },
};

export default function App() {
    const [theme, setTheme] = useState(getInitialTheme);
    const [user, setUser] = useState(null);
    const [authChecking, setAuthChecking] = useState(true);
    const [activeTab, setActiveTab] = useState('overview');
    const [mobileNavOpen, setMobileNavOpen] = useState(false);

    const [items, setItems] = useState([]);
    const [shoppingItems, setShoppingItems] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [dbHealth, setDbHealth] = useState({ connected: false, state: 'checking' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [toast, setToast] = useState(null);

    const [filters, setFilters] = useState({
        search: '',
        category: 'All',
        location: 'All',
        lowStockOnly: false,
        expiringOnly: false,
        sort: 'category',
    });

    const [addOpen, setAddOpen] = useState(false);
    const [restockTarget, setRestockTarget] = useState(null);
    const [inspectItem, setInspectItem] = useState(null);

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        try {
            localStorage.setItem('pantry-theme', theme);
        } catch {
            // ignore
        }
    }, [theme]);

    const notify = useCallback((message, isError = false) => {
        setToast({ message, isError, id: Date.now() });
    }, []);

    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(null), 3200);
        return () => clearTimeout(timer);
    }, [toast]);

    const handleLogout = useCallback(() => {
        setStoredToken('');
        setUser(null);
        setItems([]);
        setShoppingItems([]);
        setAnalytics(null);
        setInspectItem(null);
    }, []);

    useEffect(() => {
        setUnauthorizedHandler(() => {
            handleLogout();
        });
    }, [handleLogout]);

    // Check health + restore existing session on boot
    useEffect(() => {
        let cancelled = false;
        const bootstrap = async () => {
            try {
                const health = await pantryApi.getHealth();
                if (!cancelled) setDbHealth(health.db || { connected: health.ok });

                const token = getStoredToken();
                if (token && health.ok) {
                    const res = await pantryApi.getMe();
                    if (!cancelled) setUser(res.user);
                }
            } catch {
                if (!cancelled) setStoredToken('');
            } finally {
                if (!cancelled) setAuthChecking(false);
            }
        };
        bootstrap();
        return () => {
            cancelled = true;
        };
    }, []);

    const loadAll = useCallback(async () => {
        if (!user) return;
        setLoading(true);
        try {
            setError('');
            const health = await pantryApi.getHealth();
            setDbHealth(health.db || { connected: health.ok });

            if (!health.ok) {
                setError(health.db?.error || 'MongoDB is disconnected.');
                return;
            }

            const [allItems, shopping, analyticsData] = await Promise.all([
                pantryApi.getItems(filters),
                pantryApi.getShoppingList(),
                pantryApi.getAnalytics(),
            ]);

            setItems(allItems);
            setShoppingItems(shopping);
            setAnalytics(analyticsData);

            setInspectItem((prev) =>
                prev ? allItems.find((i) => i._id === prev._id) || null : null
            );
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [user, filters]);

    useEffect(() => {
        loadAll();
    }, [loadAll]);

    const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

    const handleFilterChange = (patch) => {
        setFilters((prev) => ({ ...prev, ...patch }));
    };

    const handleReconnect = async () => {
        try {
            await pantryApi.reconnectDb();
            notify('Connected to MongoDB');
            await loadAll();
        } catch (err) {
            notify(err.message, true);
        }
    };

    const handleCreate = async (payload) => {
        try {
            await pantryApi.createItem(payload);
            notify(`Added ${payload.name}`);
            await loadAll();
        } catch (err) {
            notify(err.message, true);
            throw err;
        }
    };

    const handleConsume = async (item) => {
        try {
            await pantryApi.consumeItem(item._id, 1);
            notify(`Consumed 1 ${item.unit} of ${item.name} (FEFO)`);
            await loadAll();
        } catch (err) {
            notify(err.message, true);
        }
    };

    const handleRestock = async (id, payload) => {
        try {
            await pantryApi.restockItem(id, payload);
            notify(`Restocked +${payload.quantity}`);
            await loadAll();
        } catch (err) {
            notify(err.message, true);
            throw err;
        }
    };

    const handleDiscardBatch = async (itemId, batchId) => {
        try {
            await pantryApi.discardBatch(itemId, batchId);
            notify('Batch discarded and logged as waste');
            await loadAll();
        } catch (err) {
            notify(err.message, true);
        }
    };

    const handleToggleCart = async (id, inCart) => {
        try {
            await pantryApi.toggleCart(id, inCart);
            notify(inCart ? 'Added to shopping list' : 'Removed from shopping list');
            await loadAll();
        } catch (err) {
            notify(err.message, true);
        }
    };

    const handleBulkAction = async (action, ids) => {
        try {
            await pantryApi.bulkAction(action, ids);
            notify('Bulk update completed');
            await loadAll();
        } catch (err) {
            notify(err.message, true);
        }
    };

    const handleDelete = async (id) => {
        try {
            await pantryApi.deleteItem(id);
            if (inspectItem?._id === id) setInspectItem(null);
            notify('Item deleted from MongoDB');
            await loadAll();
        } catch (err) {
            notify(err.message, true);
        }
    };

    const handleSeedSample = async () => {
        try {
            await pantryApi.seedSample();
            notify('Sample pantry items loaded');
            await loadAll();
        } catch (err) {
            notify(err.message, true);
        }
    };

    const handleSaveProfile = async (payload) => {
        try {
            const res = await pantryApi.updateProfile(payload);
            setUser(res.user);
            notify('Preferences saved');
        } catch (err) {
            notify(err.message, true);
        }
    };

    const summary = analytics?.summary || {
        totalItems: items.length,
        totalValue: 0,
        lowStockCount: 0,
        outOfStockCount: 0,
        shoppingCount: shoppingItems.length,
        expiringSoonCount: 0,
        expiredCount: 0,
        monthlySpend: 0,
    };

    const alertsTotal = (summary.expiredCount || 0) + (summary.expiringSoonCount || 0);
    const lowStockItems = useMemo(() => items.filter((item) => item.isLowStock), [items]);

    if (authChecking) {
        return (
            <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--muted)' }}>
                Loading PantryOS...
            </div>
        );
    }

    if (!user) {
        return (
            <AuthPage
                theme={theme}
                onToggleTheme={toggleTheme}
                onAuthenticated={(loggedInUser) => {
                    setUser(loggedInUser);
                    setActiveTab('overview');
                }}
                dbHealth={dbHealth}
            />
        );
    }

    const currency = user.currency || 'USD';
    const budget = user.monthlyBudget || 500;
    const budgetPct = budget > 0 ? Math.min(100, Math.round((summary.monthlySpend / budget) * 100)) : 0;
    const initials = (user.name || 'U')
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    const navItems = [
        { id: 'overview', label: 'Overview', icon: <DashboardIcon /> },
        { id: 'inventory', label: 'Inventory', icon: <BoxIcon />, count: items.length },
        {
            id: 'shopping',
            label: 'Shopping List',
            icon: <CartIcon />,
            count: shoppingItems.length,
            tone: shoppingItems.length > 0 ? 'warn' : '',
        },
        {
            id: 'alerts',
            label: 'Expiry & Alerts',
            icon: <BellIcon />,
            count: alertsTotal,
            tone: summary.expiredCount > 0 ? 'danger' : alertsTotal > 0 ? 'warn' : '',
        },
        { id: 'analytics', label: 'Ledger & Analytics', icon: <ChartIcon /> },
        { id: 'settings', label: 'Settings', icon: <SettingsIcon /> },
    ];

    const navigateTo = (tab) => {
        setActiveTab(tab);
        setMobileNavOpen(false);
    };

    return (
        <div className="workspace">
            {mobileNavOpen && (
                <div
                    className="modal-backdrop"
                    style={{ zIndex: 35 }}
                    onClick={() => setMobileNavOpen(false)}
                />
            )}

            <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`}>
                <div>
                    <div className="brand">
                        <div className="brand-mark">
                            <BoxIcon size={17} />
                        </div>
                        <div>
                            <div className="brand-title">
                                PantryOS <span className="pro-tag">PRO</span>
                            </div>
                            <div className="brand-sub">MongoDB Synced</div>
                        </div>
                    </div>

                    <nav className="sidebar-nav" aria-label="Main navigation">
                        {navItems.map((nav) => (
                            <button
                                key={nav.id}
                                type="button"
                                className={`sidebar-link ${activeTab === nav.id ? 'active' : ''}`}
                                onClick={() => navigateTo(nav.id)}
                            >
                                <span className="sidebar-link-left">
                                    {nav.icon}
                                    {nav.label}
                                </span>
                                {nav.count !== undefined && (
                                    <span className={`nav-badge tabular ${nav.tone || ''}`}>
                                        {nav.count}
                                    </span>
                                )}
                            </button>
                        ))}
                    </nav>
                </div>

                <div className="sidebar-footer">
                    <div className="budget-mini-card">
                        <div className="budget-mini-head">
                            <span>Monthly Budget</span>
                            <span className="tabular">{budgetPct}%</span>
                        </div>
                        <div className="budget-mini-bar">
                            <div
                                className={`budget-mini-fill ${summary.monthlySpend > budget ? 'over' : ''}`}
                                style={{ width: `${budgetPct}%` }}
                            />
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }} className="tabular">
                            {formatCurrency(summary.monthlySpend, currency)} / {formatCurrency(budget, currency)}
                        </div>
                    </div>

                    <div className="user-card">
                        <div className="user-avatar">{initials}</div>
                        <div className="user-meta">
                            <div className="user-name">{user.name}</div>
                            <div className="user-email">{user.email}</div>
                        </div>
                        <button
                            type="button"
                            className="btn-icon"
                            onClick={handleLogout}
                            title="Sign out"
                            aria-label="Sign out"
                        >
                            <LogOutIcon />
                        </button>
                    </div>
                </div>
            </aside>

            <div className="main-area">
                <header className="topbar">
                    <div className="topbar-left">
                        <button
                            type="button"
                            className="btn-icon mobile-menu-btn"
                            onClick={() => setMobileNavOpen(true)}
                            aria-label="Open menu"
                        >
                            <MenuIcon />
                        </button>
                        <div>
                            <div className="page-title">{TAB_META[activeTab].title}</div>
                            <div className="page-sub">{TAB_META[activeTab].sub}</div>
                        </div>
                    </div>

                    <div className="topbar-right">
                        <div
                            className={`db-pill ${dbHealth.connected ? 'connected' : 'disconnected'}`}
                            title={dbHealth.connected ? `Atlas: ${dbHealth.host}` : 'MongoDB Disconnected'}
                        >
                            <span className="db-dot" />
                            <span className="db-label-text">
                                {dbHealth.connected ? 'Atlas Connected' : 'DB Offline'}
                            </span>
                        </div>

                        {!dbHealth.connected && (
                            <button type="button" className="btn-ghost btn-sm" onClick={handleReconnect}>
                                <RefreshIcon /> Retry
                            </button>
                        )}

                        <button
                            type="button"
                            className="btn-icon"
                            onClick={toggleTheme}
                            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                            aria-label="Toggle dark and light mode"
                        >
                            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
                        </button>

                        <button
                            type="button"
                            className="btn-primary"
                            onClick={() => setAddOpen(true)}
                            disabled={!dbHealth.connected}
                        >
                            <PlusIcon /> Add Item
                        </button>
                    </div>
                </header>

                <main className="content-wrap">
                    {error && (
                        <div className="banner banner-danger">
                            <span>{error}</span>
                            <button type="button" className="btn-ghost btn-sm" onClick={handleReconnect}>
                                Retry Connection
                            </button>
                        </div>
                    )}

                    {loading && items.length === 0 && !analytics ? (
                        <div className="panel">
                            <div className="empty-state">
                                <p>Syncing with MongoDB Atlas...</p>
                            </div>
                        </div>
                    ) : (
                        <>
                            {activeTab === 'overview' && (
                                <DashboardSection
                                    user={user}
                                    analytics={analytics}
                                    items={items}
                                    onNavigate={navigateTo}
                                    onOpenAdd={() => setAddOpen(true)}
                                    onOpenRestock={setRestockTarget}
                                    onDiscardBatch={handleDiscardBatch}
                                />
                            )}

                            {activeTab === 'inventory' && (
                                <PantrySection
                                    items={items}
                                    currency={currency}
                                    filters={filters}
                                    onFilterChange={handleFilterChange}
                                    onConsume={handleConsume}
                                    onOpenRestock={setRestockTarget}
                                    onToggleCart={handleToggleCart}
                                    onInspect={setInspectItem}
                                    onDelete={handleDelete}
                                    onBulkAction={handleBulkAction}
                                    onOpenAdd={() => setAddOpen(true)}
                                    onSeedSample={handleSeedSample}
                                />
                            )}

                            {activeTab === 'shopping' && (
                                <ShoppingSection
                                    items={shoppingItems}
                                    currency={currency}
                                    onOpenRestock={setRestockTarget}
                                    onRemoveFromCart={handleToggleCart}
                                    onBulkCheckout={(ids) => handleBulkAction('restock_suggested', ids)}
                                    onNotify={notify}
                                />
                            )}

                            {activeTab === 'alerts' && (
                                <AlertsSection
                                    currency={currency}
                                    expiredBatches={analytics?.expiredBatches || []}
                                    expiringBatches={analytics?.expiringBatches || []}
                                    lowStockItems={lowStockItems}
                                    onDiscardBatch={handleDiscardBatch}
                                    onOpenRestock={setRestockTarget}
                                />
                            )}

                            {activeTab === 'analytics' && (
                                <AnalyticsSection analytics={analytics} currency={currency} />
                            )}

                            {activeTab === 'settings' && (
                                <SettingsSection
                                    user={user}
                                    dbHealth={dbHealth}
                                    onSaveProfile={handleSaveProfile}
                                    theme={theme}
                                    onToggleTheme={toggleTheme}
                                />
                            )}
                        </>
                    )}
                </main>
            </div>

            <AddItemModal
                open={addOpen}
                currency={currency}
                onClose={() => setAddOpen(false)}
                onCreate={handleCreate}
            />

            <RestockModal
                item={restockTarget}
                currency={currency}
                onClose={() => setRestockTarget(null)}
                onConfirm={handleRestock}
            />

            <ItemDrawer
                item={inspectItem}
                currency={currency}
                onClose={() => setInspectItem(null)}
                onUpdated={loadAll}
                onDiscardBatch={handleDiscardBatch}
                onNotify={notify}
            />

            {toast && (
                <div className={`toast ${toast.isError ? 'error' : ''}`}>
                    {toast.message}
                </div>
            )}
        </div>
    );
}
