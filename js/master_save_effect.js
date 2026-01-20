
// 💽 MASTER SAVE EFFECT
// Mentés fájlba (debounced), ha csatlakozva vagyunk
React.useEffect(() => {
    if (!db.isConnected || !db.save) return;

    const timeoutId = setTimeout(() => {
        db.save({
            settings: localSettings, // Global settings
            products,
            categories,
            suppliers,
            receipts, // Sales
            orders, // Purchase orders
            supplierInvoices, // Stock receipts
            cashSession,
            closedShifts
        });
    }, 2000); // 2 sec debounce

    return () => clearTimeout(timeoutId);
}, [
    db.isConnected,
    products,
    categories,
    suppliers,
    receipts,
    orders,
    supplierInvoices,
    cashSession,
    closedShifts,
    localSettings
]);
