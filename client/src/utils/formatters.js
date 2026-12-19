export const CATEGORIES = ['Kitchen', 'Toiletries', 'Medicines', 'Other'];
export const LOCATIONS = ['Pantry', 'Fridge', 'Freezer', 'Medicine Cabinet'];
export const CURRENCIES = ['USD', 'INR', 'EUR', 'GBP'];

export const formatCurrency = (value = 0, currency = 'USD') => {
    const num = Number(value) || 0;
    try {
        return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
            style: 'currency',
            currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(num);
    } catch {
        return `$${num.toFixed(2)}`;
    }
};

export const formatDate = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
};

export const formatDateTime = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export const getExpiryMeta = (iso) => {
    if (!iso) {
        return { status: 'none', label: 'No expiry', pillClass: '' };
    }
    const now = new Date();
    const exp = new Date(iso);
    const diffDays = Math.ceil((exp.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));

    if (diffDays < 0) {
        return {
            status: 'expired',
            label: `Expired ${Math.abs(diffDays)}d ago`,
            pillClass: 'pill-expired',
        };
    }
    if (diffDays === 0) {
        return { status: 'soon', label: 'Expires today', pillClass: 'pill-expired' };
    }
    if (diffDays <= 7) {
        return { status: 'soon', label: `${diffDays}d left`, pillClass: 'pill-low' };
    }
    return { status: 'ok', label: formatDate(iso), pillClass: '' };
};

const downloadCsv = (filename, headers, rows) => {
    const escapeCsv = (val) => {
        const str = String(val ?? '');
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    };

    const csv = [headers, ...rows]
        .map((row) => row.map(escapeCsv).join(','))
        .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

export const exportInventoryCsv = (items) => {
    downloadCsv(
        `pantry-inventory-${new Date().toISOString().slice(0, 10)}.csv`,
        [
            'Name',
            'Category',
            'Location',
            'Store',
            'Current Qty',
            'Unit',
            'Min Threshold',
            'Target Qty',
            'Avg Unit Cost',
            'Stock Value',
            'Nearest Expiry',
            'In Cart',
        ],
        items.map((item) => [
            item.name,
            item.category,
            item.location,
            item.storeTag || '',
            item.currentQty,
            item.unit,
            item.minThreshold,
            item.targetStockQty,
            item.averageUnitCost,
            item.stockValue ?? (item.currentQty * item.averageUnitCost).toFixed(2),
            item.nearestExpiry ? formatDate(item.nearestExpiry) : '',
            item.inCart ? 'Yes' : 'No',
        ])
    );
};

export const exportTransactionsCsv = (transactions) => {
    downloadCsv(
        `pantry-ledger-${new Date().toISOString().slice(0, 10)}.csv`,
        ['Date', 'Item', 'Type', 'Delta Qty', 'Unit', 'Total Cost', 'Note'],
        transactions.map((tx) => [
            formatDateTime(tx.occurredAt),
            tx.itemId?.name || 'Deleted Item',
            tx.type,
            tx.deltaQty,
            tx.itemId?.unit || '',
            tx.totalCost,
            tx.note || '',
        ])
    );
};
