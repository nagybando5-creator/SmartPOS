// SUPPLIER MANAGEMENT COMPONENT - MODERNIZED VERSION
// Teljes képernyős, modern dizájn a ProductManagement stílusában
console.log('🚀 MODERNIZED SupplierManagement loaded!');

// 📦 BESZÁLLÍTÓ MENEDZSMENT KOMPONENS
function SupplierManagement({ onClose, suppliers, setSuppliers }) {
    const [search, setSearch] = React.useState("");
    const [statusFilter, setStatusFilter] = React.useState("active"); // "active", "inactive", "all"
    const [sortConfig, setSortConfig] = React.useState({ key: "name", direction: "asc" });
    const [editingSupplier, setEditingSupplier] = React.useState(null);
    const [showModal, setShowModal] = React.useState(false);

    // Pagination
    const [currentPage, setCurrentPage] = React.useState(1);
    const itemsPerPage = 10;

    // Bulk selection
    const [selectedIds, setSelectedIds] = React.useState(new Set());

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

    // 📊 STATISZTIKÁK
    const stats = React.useMemo(() => {
        const total = suppliers.length;
        const active = suppliers.filter(s => s.isActive).length;
        const inactive = total - active;
        const avgPaymentTerms = total > 0
            ? Math.round(suppliers.reduce((sum, s) => sum + (s.paymentTerms || 0), 0) / total)
            : 0;
        return { total, active, inactive, avgPaymentTerms };
    }, [suppliers]);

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
            setSelectedIds(prev => {
                const newSet = new Set(prev);
                newSet.delete(id);
                return newSet;
            });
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

    // 📦 BULK OPERATIONS
    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedIds(new Set(currentSuppliers.map(s => s.id)));
        } else {
            setSelectedIds(new Set());
        }
    };

    const handleSelectOne = (id) => {
        const newSelected = new Set(selectedIds);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedIds(newSelected);
    };

    const handleBulkDelete = () => {
        if (confirm(`Biztosan törölni szeretnéd a kijelölt ${selectedIds.size} beszállítót?`)) {
            setSuppliers(suppliers.filter(s => !selectedIds.has(s.id)));
            setSelectedIds(new Set());
        }
    };

    const handleBulkToggleActive = (activate) => {
        setSuppliers(suppliers.map(s => {
            if (selectedIds.has(s.id)) {
                return { ...s, isActive: activate, updatedAt: Date.now() };
            }
            return s;
        }));
        setSelectedIds(new Set());
    };

    // 📤 EXPORT
    const handleExportCSV = () => {
        const headers = ["name", "contactPerson", "phone", "email", "address", "taxNumber", "paymentTerms", "isActive", "notes"];
        const csvContent = [
            headers.join(";"),
            ...filteredSuppliers.map(s => headers.map(h => {
                let val = s[h] ?? "";
                if (typeof val === 'string') val = `"${val.replace(/"/g, '""')}"`;
                if (typeof val === 'boolean') val = val ? "Igen" : "Nem";
                return val;
            }).join(";"))
        ].join("\n");

        const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' }); // BOM for Excel
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `beszallitok_export_${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
    };

    const handleExportPDF = () => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            alert("A felugró ablakok tiltva vannak.");
            return;
        }

        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Beszállítók listája</title>
                <style>
                    body { font-family: 'Segoe UI', sans-serif; padding: 20px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                    th, td { border: 1px solid #ddd; padding: 10px; text-align: left; font-size: 12px; }
                    th { background-color: #1e293b; color: white; font-weight: bold; }
                    tr:nth-child(even) { background-color: #f8fafc; }
                    .header { margin-bottom: 20px; }
                    .header h1 { margin: 0; font-size: 24px; color: #1e293b; }
                    .header p { margin: 5px 0; color: #64748b; }
                    .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: bold; }
                    .active { background: #dcfce7; color: #166534; }
                    .inactive { background: #f1f5f9; color: #64748b; }
                    @media print {
                        @page { margin: 1cm; }
                        th { background-color: #1e293b !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>📦 Beszállítók listája</h1>
                    <p>Létrehozva: ${new Date().toLocaleString('hu-HU')}</p>
                    <p>Összes: ${filteredSuppliers.length} beszállító | Aktív: ${stats.active} | Inaktív: ${stats.inactive}</p>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>Név</th>
                            <th>Kapcsolattartó</th>
                            <th>Telefon</th>
                            <th>Email</th>
                            <th>Adószám</th>
                            <th>Fizetési határidő</th>
                            <th>Státusz</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filteredSuppliers.map(s => `
                            <tr>
                                <td><strong>${s.name}</strong></td>
                                <td>${s.contactPerson || '-'}</td>
                                <td>${s.phone || '-'}</td>
                                <td>${s.email || '-'}</td>
                                <td>${s.taxNumber || '-'}</td>
                                <td>${s.paymentTerms} nap</td>
                                <td><span class="badge ${s.isActive ? 'active' : 'inactive'}">${s.isActive ? 'Aktív' : 'Inaktív'}</span></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                <script>
                    window.onload = () => {
                        window.print();
                    }
                </script>
            </body>
            </html>
        `;

        printWindow.document.write(htmlContent);
        printWindow.document.close();
    };

    // 📥 IMPORT
    const handleImportCSV = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
            const text = evt.target.result;
            const lines = text.split("\n");
            const headers = lines[0].split(";").map(h => h.trim().replace(/^"|"$/g, ''));

            const newSuppliers = lines.slice(1).filter(l => l.trim()).map(line => {
                const values = line.split(";").map(v => v.replace(/^"|"$/g, '').replace(/""/g, '"'));
                const supplier = { id: `supplier_${Date.now()}_${Math.random().toString(36).substr(2, 9)}` };
                headers.forEach((h, i) => {
                    if (h === 'paymentTerms') {
                        supplier[h] = parseInt(values[i]) || 30;
                    } else if (h === 'isActive') {
                        supplier[h] = values[i] === 'Igen' || values[i] === 'true' || values[i] === '1';
                    } else {
                        supplier[h] = values[i] || "";
                    }
                });
                supplier.createdAt = Date.now();
                supplier.updatedAt = Date.now();
                return supplier;
            });

            if (confirm(`${newSuppliers.length} beszállító importálása?`)) {
                setSuppliers(prev => [...prev, ...newSuppliers]);
            }
        };
        reader.readAsText(file);
        e.target.value = ''; // Reset file input
    };

    // Filtering and sorting
    const filteredSuppliers = suppliers
        .filter(s => {
            const matchesSearch = s.name.toLowerCase().includes(search.toLowerCase()) ||
                s.contactPerson?.toLowerCase().includes(search.toLowerCase()) ||
                s.email?.toLowerCase().includes(search.toLowerCase()) ||
                s.phone?.toLowerCase().includes(search.toLowerCase()) ||
                s.taxNumber?.toLowerCase().includes(search.toLowerCase());
            const matchesStatus = statusFilter === "all" ||
                (statusFilter === "active" && s.isActive) ||
                (statusFilter === "inactive" && !s.isActive);
            return matchesSearch && matchesStatus;
        })
        .sort((a, b) => {
            const aVal = a[sortConfig.key] || "";
            const bVal = b[sortConfig.key] || "";

            if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
            if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
            return 0;
        });

    // Pagination
    const totalPages = Math.ceil(filteredSuppliers.length / itemsPerPage);
    const currentSuppliers = filteredSuppliers.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    // Reset page when filter changes
    React.useEffect(() => {
        setCurrentPage(1);
        setSelectedIds(new Set());
    }, [search, statusFilter]);

    return (
        <div className="fixed inset-0 z-[60] bg-slate-950 flex flex-col animate-slide-up">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-900">
                <div className="flex items-center gap-4">
                    <div className="p-2 bg-emerald-500/10 rounded-lg">
                        <span className="text-2xl">🏭</span>
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-slate-100">Beszállító Menedzsment</h2>
                        <div className="text-sm text-slate-400">Partnerek és fizetési feltételek kezelése</div>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="p-2 hover:bg-slate-800 rounded-lg transition text-slate-400 hover:text-white flex items-center gap-2"
                >
                    ✕ Bezárás
                </button>
            </div>

            {/* 📈 DASHBOARD STATS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-6 pb-2">
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center gap-4">
                    <div className="p-3 bg-blue-500/10 text-blue-400 rounded-lg text-2xl">🏭</div>
                    <div>
                        <div className="text-sm text-slate-400">Összes beszállító</div>
                        <div className="text-xl font-bold text-slate-100">{stats.total} db</div>
                    </div>
                </div>
                <div
                    className={`bg-slate-900 border p-4 rounded-xl flex items-center gap-4 cursor-pointer transition hover:bg-slate-800 ${statusFilter === "active" ? 'border-emerald-500 bg-emerald-500/5' : 'border-slate-800'}`}
                    onClick={() => setStatusFilter(statusFilter === "active" ? "all" : "active")}
                >
                    <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-lg text-2xl">✅</div>
                    <div>
                        <div className="text-sm text-slate-400">Aktív beszállítók</div>
                        <div className="text-xl font-bold text-emerald-400">{stats.active} db</div>
                    </div>
                </div>
                <div
                    className={`bg-slate-900 border p-4 rounded-xl flex items-center gap-4 cursor-pointer transition hover:bg-slate-800 ${statusFilter === "inactive" ? 'border-amber-500 bg-amber-500/5' : 'border-slate-800'}`}
                    onClick={() => setStatusFilter(statusFilter === "inactive" ? "all" : "inactive")}
                >
                    <div className="p-3 bg-amber-500/10 text-amber-400 rounded-lg text-2xl">⏸️</div>
                    <div>
                        <div className="text-sm text-slate-400">Inaktív beszállítók</div>
                        <div className="text-xl font-bold text-amber-400">{stats.inactive} db</div>
                    </div>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center gap-4">
                    <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-lg text-2xl">📅</div>
                    <div>
                        <div className="text-sm text-slate-400">Átlag fizetési határidő</div>
                        <div className="text-xl font-bold text-indigo-400">{stats.avgPaymentTerms} nap</div>
                    </div>
                </div>
            </div>

            {/* Toolbar */}
            <div className="px-6 py-4 flex flex-col sm:flex-row gap-4 justify-between items-center bg-slate-950 sticky top-0 z-10">
                <div className="flex-1 relative min-w-[200px]">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Keresés név, kapcsolattartó, email, telefon, adószám..."
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 pl-10 pr-4 text-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                    />
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={() => setStatusFilter("all")}
                        className={`px-4 py-2 rounded-xl font-medium transition ${statusFilter === "all"
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                            }`}
                    >
                        Mind
                    </button>
                    <button
                        onClick={() => setStatusFilter("active")}
                        className={`px-4 py-2 rounded-xl font-medium transition ${statusFilter === "active"
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                            }`}
                    >
                        ✅ Aktív
                    </button>
                    <button
                        onClick={() => setStatusFilter("inactive")}
                        className={`px-4 py-2 rounded-xl font-medium transition ${statusFilter === "inactive"
                            ? "bg-amber-600 text-white"
                            : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                            }`}
                    >
                        ⏸️ Inaktív
                    </button>
                </div>

                {/* Export/Import Buttons */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={handleExportPDF}
                        className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-medium py-2 px-4 rounded-xl transition flex items-center gap-2"
                        title="Lista nyomtatása / PDF"
                    >
                        📄 PDF
                    </button>
                    <button
                        onClick={handleExportCSV}
                        className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-400 font-medium py-2 px-4 rounded-xl transition"
                        title="Exportálás CSV-be"
                    >
                        📤 Export
                    </button>
                    <label className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-blue-400 font-medium py-2 px-4 rounded-xl transition cursor-pointer" title="Importálás CSV-ből">
                        📥 Import
                        <input type="file" accept=".csv" onChange={handleImportCSV} className="hidden" />
                    </label>
                </div>

                <button
                    onClick={handleAddNew}
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2 px-6 rounded-xl transition flex items-center gap-2"
                >
                    <span className="text-xl">+</span>
                    Új beszállító
                </button>
            </div>

            {/* Bulk Actions Toolbar */}
            {selectedIds.size > 0 && (
                <div className="bg-emerald-500/10 border-y border-emerald-500/20 p-3 flex items-center justify-between animate-slide-in-left">
                    <div className="text-emerald-400 font-medium px-4">
                        {selectedIds.size} beszállító kijelölve
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={() => handleBulkToggleActive(true)}
                            className="bg-slate-900 hover:bg-emerald-600 text-slate-300 hover:text-white px-4 py-2 rounded-lg transition border border-slate-700 flex items-center gap-2"
                        >
                            ✅ Aktiválás
                        </button>
                        <button
                            onClick={() => handleBulkToggleActive(false)}
                            className="bg-slate-900 hover:bg-amber-600 text-slate-300 hover:text-white px-4 py-2 rounded-lg transition border border-slate-700 flex items-center gap-2"
                        >
                            ⏸️ Deaktiválás
                        </button>
                        <button
                            onClick={handleBulkDelete}
                            className="bg-slate-900 hover:bg-red-600 text-slate-300 hover:text-white px-4 py-2 rounded-lg transition border border-slate-700 flex items-center gap-2"
                        >
                            🗑️ Törlés
                        </button>
                        <button
                            onClick={() => setSelectedIds(new Set())}
                            className="bg-slate-800 hover:bg-slate-700 text-slate-400 px-4 py-2 rounded-lg transition"
                        >
                            ✕ Mégse
                        </button>
                    </div>
                </div>
            )}

            {/* Table */}
            <div className="flex-1 overflow-auto px-6">
                {filteredSuppliers.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-slate-500">
                        <div className="text-6xl mb-4">🏭</div>
                        <p className="text-xl font-semibold">Nincs beszállító</p>
                        <p className="text-sm">Kezdj hozzá az első beszállító hozzáadásával!</p>
                        <button
                            onClick={handleAddNew}
                            className="mt-4 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition"
                        >
                            + Új beszállító hozzáadása
                        </button>
                    </div>
                ) : (
                    <table className="w-full">
                        <thead className="bg-slate-800/50 sticky top-0 z-10">
                            <tr>
                                <th className="w-10 px-4 py-3">
                                    <input
                                        type="checkbox"
                                        checked={currentSuppliers.length > 0 && currentSuppliers.every(s => selectedIds.has(s.id))}
                                        onChange={handleSelectAll}
                                        className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                                    />
                                </th>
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
                                <th className="text-left px-4 py-3 text-slate-400 font-semibold">Adószám</th>
                                <th
                                    className="text-center px-4 py-3 text-slate-400 font-semibold cursor-pointer hover:text-emerald-400 transition"
                                    onClick={() => requestSort("paymentTerms")}
                                >
                                    Fiz. határidő {getSortIcon("paymentTerms")}
                                </th>
                                <th className="text-center px-4 py-3 text-slate-400 font-semibold">Státusz</th>
                                <th className="text-center px-4 py-3 text-slate-400 font-semibold">Műveletek</th>
                            </tr>
                        </thead>
                        <tbody>
                            {currentSuppliers.map((supplier) => (
                                <tr
                                    key={supplier.id}
                                    className={`border-t border-slate-800 hover:bg-slate-800/30 transition ${!supplier.isActive ? "opacity-60" : ""
                                        } ${selectedIds.has(supplier.id) ? "bg-emerald-500/5" : ""}`}
                                >
                                    <td className="px-4 py-3">
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.has(supplier.id)}
                                            onChange={() => handleSelectOne(supplier.id)}
                                            className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                                        />
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="text-white font-medium">{supplier.name}</div>
                                        {supplier.address && (
                                            <div className="text-xs text-slate-500 truncate max-w-[200px]">{supplier.address}</div>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-slate-300">{supplier.contactPerson || "-"}</td>
                                    <td className="px-4 py-3 text-slate-300">{supplier.phone || "-"}</td>
                                    <td className="px-4 py-3">
                                        {supplier.email ? (
                                            <a href={`mailto:${supplier.email}`} className="text-blue-400 hover:underline">
                                                {supplier.email}
                                            </a>
                                        ) : "-"}
                                    </td>
                                    <td className="px-4 py-3 text-slate-300 font-mono text-sm">{supplier.taxNumber || "-"}</td>
                                    <td className="px-4 py-3 text-center">
                                        <span className={`inline-block px-2 py-1 rounded-full text-xs font-semibold ${supplier.paymentTerms <= 8 ? 'bg-emerald-500/20 text-emerald-400' :
                                            supplier.paymentTerms <= 30 ? 'bg-blue-500/20 text-blue-400' :
                                                supplier.paymentTerms <= 45 ? 'bg-amber-500/20 text-amber-400' :
                                                    'bg-red-500/20 text-red-400'
                                            }`}>
                                            {supplier.paymentTerms} nap
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${supplier.isActive
                                            ? "bg-emerald-500/20 text-emerald-400"
                                            : "bg-slate-700 text-slate-400"
                                            }`}>
                                            {supplier.isActive ? "Aktív" : "Inaktív"}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-center gap-1">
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
                                                {supplier.isActive ? "⏸️" : "▶️"}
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

            {/* Footer with Pagination */}
            <div className="px-6 py-4 border-t border-slate-800 flex justify-between items-center text-sm text-slate-400 bg-slate-900">
                <div>
                    Összesen: <span className="font-bold text-white">{filteredSuppliers.length}</span> beszállító
                    {statusFilter !== "all" && ` (szűrve: ${statusFilter === "active" ? "aktív" : "inaktív"})`}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setCurrentPage(1)}
                            disabled={currentPage === 1}
                            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                        >
                            ««
                        </button>
                        <button
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                        >
                            «
                        </button>
                        <span className="px-4 text-slate-300">
                            {currentPage} / {totalPages}
                        </span>
                        <button
                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages}
                            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                        >
                            »
                        </button>
                        <button
                            onClick={() => setCurrentPage(totalPages)}
                            disabled={currentPage === totalPages}
                            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                        >
                            »»
                        </button>
                    </div>
                )}

                <div className="text-xs text-slate-500">
                    {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredSuppliers.length)} / {filteredSuppliers.length}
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
                    existingSuppliers={suppliers}
                />
            )}
        </div>
    );
}
