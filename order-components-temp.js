// ORDER MANAGEMENT COMPONENTS - TEMPORARY FILE

// 📦 RENDELÉS MODAL
function OrderModal({ order, onClose, onSave, suppliers, products }) {
    const [formData, setFormData] = React.useState(
        order ? { ...order } : {
            supplierId: "",
            status: "draft",
            items: [],
            notes: "",
            expectedDate: ""
        }
    );

    const [selectedProduct, setSelectedProduct] = React.useState("");
    const [itemQty, setItemQty] = React.useState(1);
    const [itemPrice, setItemPrice] = React.useState(0);

    // Calculate total
    const totalAmount = formData.items.reduce((sum, item) => sum + item.totalPrice, 0);

    const handleAddItem = () => {
        if (!selectedProduct) return;

        const product = products.find(p => p.id === selectedProduct);
        if (!product) return;

        const newItem = {
            productId: product.id,
            name: product.name,
            quantity: parseInt(itemQty) || 1,
            unitPrice: parseInt(itemPrice) || 0,
            totalPrice: (parseInt(itemQty) || 1) * (parseInt(itemPrice) || 0)
        };

        setFormData({
            ...formData,
            items: [...formData.items, newItem]
        });

        // Reset inputs
        setSelectedProduct("");
        setItemQty(1);
        setItemPrice(0);
    };

    const handleRemoveItem = (index) => {
        const newItems = [...formData.items];
        newItems.splice(index, 1);
        setFormData({ ...formData, items: newItems });
    };

    const handleProductSelect = (e) => {
        const prodId = e.target.value;
        setSelectedProduct(prodId);

        const product = products.find(p => p.id === prodId);
        if (product) {
            setItemPrice(product.costPrice || 0);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!formData.supplierId) {
            alert("Válassz beszállítót!");
            return;
        }
        if (formData.items.length === 0) {
            alert("Adj hozzá legalább egy terméket!");
            return;
        }

        onSave({
            ...formData,
            id: order?.id || `order_${Date.now()}`,
            totalAmount,
            createdAt: order?.createdAt || Date.now(),
            updatedAt: Date.now()
        });
    };

    const isReadOnly = order && order.status === "received";

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">

                {/* Header */}
                <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <span className="bg-blue-500/20 text-blue-400 p-2 rounded-lg">📦</span>
                        {order ? "Rendelés szerkesztése" : "Új rendelés"}
                    </h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition text-2xl">✕</button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">

                    {/* Top Row: Supplier & Status */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">Beszállító</label>
                            <select
                                value={formData.supplierId}
                                onChange={e => setFormData({ ...formData, supplierId: e.target.value })}
                                disabled={isReadOnly}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 disabled:opacity-50"
                            >
                                <option value="">Válassz beszállítót...</option>
                                {suppliers.filter(s => s.isActive).map(s => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">Státusz</label>
                            <div className={`inline-flex px-3 py-2 rounded-lg font-bold text-sm ${formData.status === 'received' ? 'bg-emerald-500/20 text-emerald-400' :
                                    formData.status === 'ordered' ? 'bg-blue-500/20 text-blue-400' :
                                        'bg-slate-700 text-slate-300'
                                }`}>
                                {formData.status === 'received' ? 'BEÉRKEZETT' :
                                    formData.status === 'ordered' ? 'MEGRENDELVE' : 'VÁZLAT'}
                            </div>
                        </div>
                    </div>

                    {/* Product Adder (Only if editable) */}
                    {!isReadOnly && (
                        <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 space-y-3">
                            <h3 className="font-bold text-slate-300">Termék hozzáadása</h3>
                            <div className="flex gap-3">
                                <div className="flex-[2]">
                                    <select
                                        value={selectedProduct}
                                        onChange={handleProductSelect}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
                                    >
                                        <option value="">Válassz terméket...</option>
                                        {products.map(p => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="flex-1">
                                    <input
                                        type="number"
                                        placeholder="Menny."
                                        value={itemQty}
                                        onChange={e => setItemQty(e.target.value)}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
                                        min="1"
                                    />
                                </div>
                                <div className="flex-1">
                                    <input
                                        type="number"
                                        placeholder="Ár (Ft)"
                                        value={itemPrice}
                                        onChange={e => setItemPrice(e.target.value)}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={handleAddItem}
                                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold"
                                >
                                    +
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Items Table */}
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="text-slate-400 text-sm border-b border-slate-700">
                                <th className="py-2">Termék</th>
                                <th className="py-2 text-right">Mennyiség</th>
                                <th className="py-2 text-right">Egységár</th>
                                <th className="py-2 text-right">Összesen</th>
                                {!isReadOnly && <th className="py-2 w-10"></th>}
                            </tr>
                        </thead>
                        <tbody className="text-slate-200">
                            {formData.items.map((item, idx) => (
                                <tr key={idx} className="border-b border-slate-800/50">
                                    <td className="py-3">{item.name}</td>
                                    <td className="py-3 text-right">{item.quantity} db</td>
                                    <td className="py-3 text-right">{item.unitPrice} Ft</td>
                                    <td className="py-3 text-right font-medium">{item.totalPrice} Ft</td>
                                    {!isReadOnly && (
                                        <td className="py-3 text-right">
                                            <button
                                                onClick={() => handleRemoveItem(idx)}
                                                className="text-red-400 hover:text-red-300"
                                            >
                                                🗑️
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                            {formData.items.length === 0 && (
                                <tr>
                                    <td colSpan="5" className="py-8 text-center text-slate-500 italic">
                                        Nincs tétel a rendelésben
                                    </td>
                                </tr>
                            )}
                        </tbody>
                        <tfoot>
                            <tr className="border-t border-slate-700 font-bold text-lg">
                                <td colSpan="3" className="py-4 text-right text-slate-300">Végösszeg:</td>
                                <td className="py-4 text-right text-emerald-400">{totalAmount} Ft</td>
                                {!isReadOnly && <td></td>}
                            </tr>
                        </tfoot>
                    </table>

                    {/* Notes */}
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-1">Megjegyzés</label>
                        <textarea
                            value={formData.notes}
                            onChange={e => setFormData({ ...formData, notes: e.target.value })}
                            disabled={isReadOnly}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white resize-none h-20 disabled:opacity-50"
                        />
                    </div>

                </div>

                {/* Footer Actions */}
                <div className="p-6 border-t border-slate-800 flex justify-between items-center bg-slate-900/50">
                    <button
                        onClick={onClose}
                        className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold transition"
                    >
                        Bezárás
                    </button>

                    {!isReadOnly && (
                        <div className="flex gap-3">
                            {formData.status === 'draft' && (
                                <button
                                    onClick={(e) => {
                                        setFormData({ ...formData, status: 'ordered' });
                                        // We need to trigger save after state update, but for simplicity in this temp component
                                        // we'll just let the user click save again or handle it in parent.
                                        // Actually, let's just pass the updated status to onSave directly if we had a separate button.
                                        // Here we just change state, user must click Save.
                                    }}
                                    className="px-6 py-3 rounded-xl bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 font-semibold transition border border-blue-500/50"
                                    type="button"
                                >
                                    Megrendelés
                                </button>
                            )}

                            <button
                                onClick={handleSubmit}
                                className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition shadow-lg shadow-emerald-900/20"
                            >
                                Mentés ({formData.status === 'draft' ? 'Vázlat' : 'Megrendelve'})
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// 📦 RENDELÉS MENEDZSMENT KOMPONENS
function OrderManagement({ onClose, orders, setOrders, suppliers, products, setProducts }) {
    const [showModal, setShowModal] = React.useState(false);
    const [editingOrder, setEditingOrder] = React.useState(null);
    const [filterStatus, setFilterStatus] = React.useState('all');

    const handleSaveOrder = (orderData) => {
        if (editingOrder) {
            setOrders(orders.map(o => o.id === orderData.id ? orderData : o));
        } else {
            setOrders([...orders, orderData]);
        }
        setShowModal(false);
        setEditingOrder(null);
    };

    const handleReceiveOrder = (order) => {
        if (!confirm("Biztosan átveszed az árut? Ez frissíteni fogja a készleteket!")) return;

        // Update stock
        const updatedProducts = [...products];
        order.items.forEach(item => {
            const productIndex = updatedProducts.findIndex(p => p.id === item.productId);
            if (productIndex > -1) {
                updatedProducts[productIndex] = {
                    ...updatedProducts[productIndex],
                    stock: (updatedProducts[productIndex].stock || 0) + item.quantity,
                    costPrice: item.unitPrice, // Update cost price to latest
                    updatedAt: Date.now()
                };
            }
        });

        setProducts(updatedProducts);

        // Update order status
        const updatedOrder = {
            ...order,
            status: 'received',
            receivedDate: Date.now(),
            updatedAt: Date.now()
        };
        setOrders(orders.map(o => o.id === order.id ? updatedOrder : o));
    };

    const handleDeleteOrder = (id) => {
        if (confirm("Biztosan törlöd a rendelést?")) {
            setOrders(orders.filter(o => o.id !== id));
        }
    };

    const getSupplierName = (id) => {
        const s = suppliers.find(sup => sup.id === id);
        return s ? s.name : "Ismeretlen";
    };

    const filteredOrders = orders.filter(o => filterStatus === 'all' || o.status === filterStatus)
        .sort((a, b) => b.createdAt - a.createdAt);

    return (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col">

                {/* Header */}
                <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <span className="bg-blue-500/20 text-blue-400 p-2 rounded-lg">📦</span>
                        Beszerzési Rendelések
                    </h2>
                    <button onClick={onClose} className="h-10 w-10 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition">✕</button>
                </div>

                {/* Toolbar */}
                <div className="px-6 py-4 border-b border-slate-800 flex gap-4 items-center">
                    <button
                        onClick={() => { setEditingOrder(null); setShowModal(true); }}
                        className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold transition flex items-center gap-2"
                    >
                        + Új rendelés
                    </button>

                    <div className="flex bg-slate-800 rounded-lg p-1">
                        {['all', 'draft', 'ordered', 'received'].map(status => (
                            <button
                                key={status}
                                onClick={() => setFilterStatus(status)}
                                className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${filterStatus === status ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                                    }`}
                            >
                                {status === 'all' ? 'Mind' :
                                    status === 'draft' ? 'Vázlat' :
                                        status === 'ordered' ? 'Megrendelve' : 'Beérkezett'}
                            </button>
                        ))}
                    </div>
                </div>

                {/* List */}
                <div className="flex-1 overflow-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-800/50 sticky top-0 z-10">
                            <tr>
                                <th className="px-6 py-3 text-slate-400 font-semibold">Dátum</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold">Beszállító</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold">Tételek</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold">Összeg</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold">Státusz</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold text-right">Műveletek</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {filteredOrders.map(order => (
                                <tr key={order.id} className="hover:bg-slate-800/30 transition">
                                    <td className="px-6 py-4 text-slate-300">
                                        {new Date(order.createdAt).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4 text-white font-medium">
                                        {getSupplierName(order.supplierId)}
                                    </td>
                                    <td className="px-6 py-4 text-slate-300">
                                        {order.items.length} db
                                    </td>
                                    <td className="px-6 py-4 text-emerald-400 font-mono">
                                        {order.totalAmount} Ft
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${order.status === 'received' ? 'bg-emerald-500/20 text-emerald-400' :
                                                order.status === 'ordered' ? 'bg-blue-500/20 text-blue-400' :
                                                    'bg-slate-700 text-slate-300'
                                            }`}>
                                            {order.status === 'received' ? 'Beérkezett' :
                                                order.status === 'ordered' ? 'Megrendelve' : 'Vázlat'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right flex justify-end gap-2">
                                        {order.status !== 'received' && (
                                            <>
                                                <button
                                                    onClick={() => { setEditingOrder(order); setShowModal(true); }}
                                                    className="p-2 rounded-lg bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white transition"
                                                    title="Szerkesztés"
                                                >
                                                    ✏️
                                                </button>
                                                {order.status === 'ordered' && (
                                                    <button
                                                        onClick={() => handleReceiveOrder(order)}
                                                        className="p-2 rounded-lg bg-slate-800 hover:bg-emerald-600 text-emerald-400 hover:text-white transition"
                                                        title="Áruátvétel (Készlet növelése)"
                                                    >
                                                        📥
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => handleDeleteOrder(order.id)}
                                                    className="p-2 rounded-lg bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white transition"
                                                    title="Törlés"
                                                >
                                                    🗑️
                                                </button>
                                            </>
                                        )}
                                        {order.status === 'received' && (
                                            <button
                                                onClick={() => { setEditingOrder(order); setShowModal(true); }}
                                                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                                                title="Megtekintés"
                                            >
                                                👁️
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {filteredOrders.length === 0 && (
                                <tr>
                                    <td colSpan="6" className="py-12 text-center text-slate-500">
                                        Nincs megjeleníthető rendelés.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {showModal && (
                <OrderModal
                    order={editingOrder}
                    onClose={() => setShowModal(false)}
                    onSave={handleSaveOrder}
                    suppliers={suppliers}
                    products={products}
                />
            )}
        </div>
    );
}
