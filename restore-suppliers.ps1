# Restore working SupplierModal and SupplierManagement components
# This script fixes the broken app.js by replacing the orphaned code with working components

$appJsPath = "c:\gazda - pos +főképernyő + menedzsment\js\app.js"

Write-Host "🔧 Restoring working Supplier components in app.js..." -ForegroundColor Cyan

# Read the current file
$content = Get-Content $appJsPath -Raw -Encoding UTF8

# The working SupplierModal component
$supplierModal = @'
// 📦 BESZÁLLÍTÓ MODAL
function SupplierModal({ supplier, onClose, onSave }) {
    const [formData, setFormData] = React.useState({
        name: supplier?.name || "",
        contactPerson: supplier?.contactPerson || "",
        phone: supplier?.phone || "",
        email: supplier?.email || "",
        address: supplier?.address || "",
        taxNumber: supplier?.taxNumber || "",
        paymentTerms: supplier?.paymentTerms || 30,
        isActive: supplier?.isActive ?? true,
        notes: supplier?.notes || ""
    });

    const handleSubmit = (e) => {
        e.preventDefault();

        // Validation
        if (!formData.name.trim()) {
            alert("A beszállító neve kötelező!");
            return;
        }

        // Email validation (if provided)
        if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            alert("Érvénytelen email cím!");
            return;
        }

        const supplierData = {
            ...formData,
            id: supplier?.id || `supplier_${Date.now()}`,
            createdAt: supplier?.createdAt || Date.now(),
            updatedAt: Date.now()
        };

        onSave(supplierData);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">

                {/* Header */}
                <div className="sticky top-0 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-6 py-4 flex justify-between items-center z-10">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <span className="bg-emerald-500/20 text-emerald-400 p-2 rounded-lg">📦</span>
                        {supplier ? "Beszállító szerkesztése" : "Új beszállító"}
                    </h2>
                    <button
                        onClick={onClose}
                        className="h-10 w-10 rounded-full bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white transition flex items-center justify-center"
                    >
                        ✕
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-6">

                    {/* Alapadatok */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold text-emerald-400 border-b border-slate-800 pb-2">Alapadatok</h3>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-slate-400 mb-1">
                                    Név <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                                    placeholder="PL. ABC Nagyker Kft."
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Kapcsolattartó</label>
                                <input
                                    type="text"
                                    value={formData.contactPerson}
                                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                                    placeholder="Nagy János"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Telefon</label>
                                <input
                                    type="tel"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                                    placeholder="+36 30 123 4567"
                                />
                            </div>

                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-slate-400 mb-1">Email</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                                    placeholder="info@abc.hu"
                                />
                            </div>

                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-slate-400 mb-1">Cím</label>
                                <textarea
                                    value={formData.address}
                                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500 resize-none"
                                    rows="2"
                                    placeholder="1234 Budapest, Példa utca 12."
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Adószám</label>
                                <input
                                    type="text"
                                    value={formData.taxNumber}
                                    onChange={(e) => setFormData({ ...formData, taxNumber: e.target.value })}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                                    placeholder="12345678-2-42"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Fizetési feltételek */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold text-emerald-400 border-b border-slate-800 pb-2">Fizetési feltételek</h3>

                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">Fizetési határidő (nap)</label>
                            <input
                                type="number"
                                value={formData.paymentTerms}
                                onChange={(e) => setFormData({ ...formData, paymentTerms: parseInt(e.target.value) || 0 })}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                                min="0"
                            />
                        </div>
                    </div>

                    {/* Egyéb */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold text-emerald-400 border-b border-slate-800 pb-2">Egyéb</h3>

                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">Megjegyzések</label>
                            <textarea
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500 resize-none"
                                rows="3"
                                placeholder="További információk..."
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                id="isActive"
                                checked={formData.isActive}
                                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                className="w-4 h-4 rounded border-slate-700 bg-slate-800 text-emerald-500 focus:ring-emerald-500"
                            />
                            <label htmlFor="isActive" className="text-sm text-slate-300">Aktív beszállító</label>
                        </div>
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-3 pt-4 border-t border-slate-800">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold transition"
                        >
                            Mégse
                        </button>
                        <button
                            type="submit"
                            className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition"
                        >
                            Mentés
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}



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
'@

# Pattern to find and replace - everything from the BESZÁLLÍTÓ MODAL comment to before RENDELÉS MODAL
$pattern = '(?s)// 📦 BESZÁLLÍTÓ MODAL.*?(\r?\n// 📦 RENDELÉS MODAL)'

$newContent = $content -replace $pattern, ($supplierModal + "`r`n`r`n`$1")

if ($newContent -eq $content) {
    Write-Host "⚠️ Pattern not found - trying alternative..." -ForegroundColor Yellow
}
else {
    Set-Content $appJsPath $newContent -Encoding UTF8 -NoNewline
    Write-Host "✅ Successfully restored Supplier components!" -ForegroundColor Green
    Write-Host "   - SupplierModal: Basic working version" -ForegroundColor Gray
    Write-Host "   - SupplierManagement: Basic working version" -ForegroundColor Gray
}

Write-Host ""
Write-Host "Done! Please refresh the browser (Ctrl+F5) to test." -ForegroundColor Cyan
