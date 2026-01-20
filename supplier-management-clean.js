
// 📦 BESZÁLLÍTÓ MENEDZSMENT KOMPONENS
function SupplierManagement({ onClose, suppliers, setSuppliers }) {
    const [search, setSearch] = React.useState("");
    const [statusFilter, setStatusFilter] = React.useState("active"); // "active", "all"
    const [sortConfig, setSortConfig] = React.useState({ key: "name", direction: "asc" });
    const [editingSupplier, setEditingSupplier] = React.useState(null);
    const [showModal, setShowModal] = React.useState(false);

    // Sorting function
    const requestSort = (key) => {
        let direction = "asc";
        if (sortConfig.key === key && sortConfig.direction === "asc") {
            direction = "desc";
        }
        setSortConfig({ key, direction });
    };

    const getSortIcon = (name) => {
        if (sortConfig.key !== name) return "⇅";
        return sortConfig.direction === "asc" ? "▲" : "▼";
    };

    // CRUD Operations
    const handleSave = (supplierData) => {
        if (editingSupplier) {
            // Update existing
            setSuppliers(suppliers.map(s => s.id === supplierData.id ? supplierData : s));
        } else {
            // Add new
            setSuppliers([...suppliers, supplierData]);
        }
        setShowModal(false);
        setEditingSupplier(null);
    };

    const handleEdit = (supplier) => {
        setEditingSupplier(supplier);
        setShowModal(true);
    };

    const handleDelete = (id) => {
        if (confirm("Biztosan törölni szeretnéd ezt a beszállítót?")) {
            setSuppliers(suppliers.filter(s => s.id !== id));
        }
    };

    const handleToggleActive = (id) => {
        setSuppliers(suppliers.map(s =>
            s.id === id ? { ...s, isActive: !s.isActive, updatedAt: Date.now() } : s
        ));
    };

    const handleAddNew = () => {
        setEditingSupplier(null);
        setShowModal(true);
    };

    // Filtering and sorting
    const filteredSuppliers = suppliers
        .filter(s => {
            const matchesSearch = s.name.toLowerCase().includes(search.toLowerCase()) ||
                s.contactPerson?.toLowerCase().includes(search.toLowerCase()) ||
                s.email?.toLowerCase().includes(search.toLowerCase());
            const matchesStatus = statusFilter === "all" || (statusFilter === "active" && s.isActive);
            return matchesSearch && matchesStatus;
        })
        .sort((a, b) => {
            const aVal = a[sortConfig.key] || "";
            const bVal = b[sortConfig.key] || "";

            if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
            if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
            return 0;
        });

    return (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="relative bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-7xl h-[90vh] flex flex-col">

                {/* Header */}
                <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <span className="bg-emerald-500/20 text-emerald-400 p-2 rounded-lg">📦</span>
                        Beszállító Menedzsment
                    </h2>
                    <button
                        onClick={onClose}
                        className="h-10 w-10 rounded-full bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white transition flex items-center justify-center"
                    >
                        ✕
                    </button>
                </div>

                {/* Toolbar */}
                <div className="px-6 py-4 border-b border-slate-800 flex gap-4 items-center">
                    <button
                        onClick={handleAddNew}
                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition flex items-center gap-2"
                    >
                        <span className="text-xl">+</span>
                        Új beszállító
                    </button>

                    <div className="flex-1 relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Keresés név, kapcsolattartó vagy email alapján..."
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                        />
                    </div>

                    <div className="flex gap-2">
                        <button
                            onClick={() => setStatusFilter("active")}
                            className={`px-4 py-2 rounded-lg font-medium transition ${statusFilter === "active"
                                    ? "bg-emerald-600 text-white"
                                    : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                                }`}
                        >
                            ● Aktív
                        </button>
                        <button
                            onClick={() => setStatusFilter("all")}
                            className={`px-4 py-2 rounded-lg font-medium transition ${statusFilter === "all"
                                    ? "bg-emerald-600 text-white"
                                    : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                                }`}
                        >
                            ○ Mind
                        </button>
                    </div>
                </div>

                {/* Table */}
                <div className="flex-1 overflow-auto">
                    {filteredSuppliers.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-slate-500">
                            <div className="text-6xl mb-4">📦</div>
                            <p className="text-xl font-semibold">Nincs beszállító</p>
                            <p className="text-sm">Kezdj hozzá az első beszállító hozzáadásával!</p>
                            <button
                                onClick={handleAddNew}
                                className="mt-4 px-6 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition"
                            >
                                + Hozzáadás
                            </button>
                        </div>
                    ) : (
                        <table className="w-full">
                            <thead className="bg-slate-800/50 sticky top-0 z-10">
                                <tr>
                                    <th
                                        className="text-left px-4 py-3 text-slate-400 font-semibold cursor-pointer hover:text-emerald-400 transition"
                                        onClick={() => requestSort("name")}
                                    >
                                        Név {getSortIcon("name")}
                                    </th>
                                    <th
                                        className="text-left px-4 py-3 text-slate-400 font-semibold cursor-pointer hover:text-emerald-400 transition"
                                        onClick={() => requestSort("contactPerson")}
                                    >
                                        Kapcsolattartó {getSortIcon("contactPerson")}
                                    </th>
                                    <th className="text-left px-4 py-3 text-slate-400 font-semibold">Telefon</th>
                                    <th className="text-left px-4 py-3 text-slate-400 font-semibold">Email</th>
                                    <th
                                        className="text-left px-4 py-3 text-slate-400 font-semibold cursor-pointer hover:text-emerald-400 transition"
                                        onClick={() => requestSort("paymentTerms")}
                                    >
                                        Fizetési határidő {getSortIcon("paymentTerms")}
                                    </th>
                                    <th className="text-left px-4 py-3 text-slate-400 font-semibold">Státusz</th>
                                    <th className="text-center px-4 py-3 text-slate-400 font-semibold">Műveletek</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredSuppliers.map((supplier, index) => (
                                    <tr
                                        key={supplier.id}
                                        className={`border-t border-slate-800 hover:bg-slate-800/30 transition ${!supplier.isActive ? "opacity-50" : ""
                                            }`}
                                    >
                                        <td className="px-4 py-3 text-white font-medium">{supplier.name}</td>
                                        <td className="px-4 py-3 text-slate-300">{supplier.contactPerson || "-"}</td>
                                        <td className="px-4 py-3 text-slate-300">{supplier.phone || "-"}</td>
                                        <td className="px-4 py-3 text-slate-300">{supplier.email || "-"}</td>
                                        <td className="px-4 py-3 text-slate-300">{supplier.paymentTerms} nap</td>
                                        <td className="px-4 py-3">
                                            <span className={`inline-block px-2 py-1 rounded-full text-xs font-semibold ${supplier.isActive
                                                    ? "bg-emerald-500/20 text-emerald-400"
                                                    : "bg-slate-700 text-slate-400"
                                                }`}>
                                                {supplier.isActive ? "Aktív" : "Inaktív"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center justify-center gap-2">
                                                <button
                                                    onClick={() => handleEdit(supplier)}
                                                    className="p-2 rounded-lg bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white transition"
                                                    title="Szerkesztés"
                                                >
                                                    ✏️
                                                </button>
                                                <button
                                                    onClick={() => handleToggleActive(supplier.id)}
                                                    className={`p-2 rounded-lg transition ${supplier.isActive
                                                            ? "bg-slate-800 hover:bg-amber-600 text-slate-300 hover:text-white"
                                                            : "bg-slate-800 hover:bg-emerald-600 text-slate-300 hover:text-white"
                                                        }`}
                                                    title={supplier.isActive ? "Deaktiválás" : "Aktiválás"}
                                                >
                                                    {supplier.isActive ? "⏸" : "▶"}
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(supplier.id)}
                                                    className="p-2 rounded-lg bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white transition"
                                                    title="Törlés"
                                                >
                                                    🗑️
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-slate-800 flex justify-between items-center text-sm text-slate-400">
                    <div>
                        Összesen: <span className="font-bold text-white">{filteredSuppliers.length}</span> beszállító
                        {statusFilter === "active" && ` (${suppliers.filter(s => s.isActive).length} aktív)`}
                    </div>
                </div>
            </div>

            {/* Modal */}
            {showModal && (
                <SupplierModal
                    supplier={editingSupplier}
                    onClose={() => {
                        setShowModal(false);
                        setEditingSupplier(null);
                    }}
                    onSave={handleSave}
                />
            )}
        </div>
    );
}
