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
        <div className="fixed inset-0 z-[60] bg-zinc-950 flex flex-col animate-slide-up">
            {/* Header */}
            <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-900">
                <div className="flex items-center gap-4">
                    <div className="p-2 bg-emerald-500/10 rounded-lg">
                        <span className="text-2xl">🏭</span>
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-zinc-100">Beszállító Menedzsment</h2>
                        <div className="text-sm text-zinc-400">Partnerek és fizetési feltételek kezelése</div>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="p-2 hover:bg-zinc-800 rounded-lg transition text-zinc-400 hover:text-white flex items-center gap-2"
                >
                    ✕ Bezárás
                </button>
            </div>

            {/* 📈 DASHBOARD STATS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-6 pb-2">
                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center gap-4">
                    <div className="p-3 bg-blue-500/10 text-blue-400 rounded-lg text-2xl">🏭</div>
                    <div>
                        <div className="text-sm text-zinc-400">Összes beszállító</div>
                        <div className="text-xl font-bold text-zinc-100">{stats.total} db</div>
                    </div>
                </div>
                <div
                    className={`bg-zinc-900 border p-4 rounded-xl flex items-center gap-4 cursor-pointer transition hover:bg-zinc-800 ${statusFilter === "active" ? 'border-emerald-500 bg-emerald-500/5' : 'border-zinc-800'}`}
                    onClick={() => setStatusFilter(statusFilter === "active" ? "all" : "active")}
                >
                    <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-lg text-2xl">✅</div>
                    <div>
                        <div className="text-sm text-zinc-400">Aktív beszállítók</div>
                        <div className="text-xl font-bold text-emerald-400">{stats.active} db</div>
                    </div>
                </div>
                <div
                    className={`bg-zinc-900 border p-4 rounded-xl flex items-center gap-4 cursor-pointer transition hover:bg-zinc-800 ${statusFilter === "inactive" ? 'border-amber-500 bg-amber-500/5' : 'border-zinc-800'}`}
                    onClick={() => setStatusFilter(statusFilter === "inactive" ? "all" : "inactive")}
                >
                    <div className="p-3 bg-amber-500/10 text-amber-400 rounded-lg text-2xl">⏸️</div>
                    <div>
                        <div className="text-sm text-zinc-400">Inaktív beszállítók</div>
                        <div className="text-xl font-bold text-amber-400">{stats.inactive} db</div>
                    </div>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center gap-4">
                    <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-lg text-2xl">📅</div>
                    <div>
                        <div className="text-sm text-zinc-400">Átlag fizetési határidő</div>
                        <div className="text-xl font-bold text-indigo-400">{stats.avgPaymentTerms} nap</div>
                    </div>
                </div>
            </div>

            {/* Toolbar */}
            <div className="px-6 py-4 flex flex-col sm:flex-row gap-4 justify-between items-center bg-zinc-950 sticky top-0 z-10">
                <div className="flex-1 relative min-w-[200px]">
                    <span className="absolute left-3 top-1/2 -tranzinc-y-1/2 text-zinc-400">🔍</span>
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Keresés név, kapcsolattartó, email, telefon, adószám..."
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl py-2.5 pl-10 pr-4 text-zinc-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                    />
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={() => setStatusFilter("all")}
                        className={`px-4 py-2 rounded-xl font-medium transition ${statusFilter === "all"
                            ? "bg-emerald-600 text-white"
                            : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
                            }`}
                    >
                        Mind
                    </button>
                    <button
                        onClick={() => setStatusFilter("active")}
                        className={`px-4 py-2 rounded-xl font-medium transition ${statusFilter === "active"
                            ? "bg-emerald-600 text-white"
                            : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
                            }`}
                    >
                        ✅ Aktív
                    </button>
                    <button
                        onClick={() => setStatusFilter("inactive")}
                        className={`px-4 py-2 rounded-xl font-medium transition ${statusFilter === "inactive"
                            ? "bg-amber-600 text-white"
                            : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
                            }`}
                    >
                        ⏸️ Inaktív
                    </button>
                </div>

                {/* Export/Import Buttons */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={handleExportPDF}
                        className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-medium py-2 px-4 rounded-xl transition flex items-center gap-2"
                        title="Lista nyomtatása / PDF"
                    >
                        📄 PDF
                    </button>
                    <button
                        onClick={handleExportCSV}
                        className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-emerald-400 font-medium py-2 px-4 rounded-xl transition"
                        title="Exportálás CSV-be"
                    >
                        📤 Export
                    </button>
                    <label className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-blue-400 font-medium py-2 px-4 rounded-xl transition cursor-pointer" title="Importálás CSV-ből">
                        📥 Import
                        <input type="file" accept=".csv" onChange={handleImportCSV} className="hidden" />
                    </label>
                </div>

                <button
                    onClick={handleAddNew}
                    className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold py-2 px-6 rounded-xl transition flex items-center gap-2"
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
                            className="bg-zinc-900 hover:bg-emerald-600 text-zinc-300 hover:text-white px-4 py-2 rounded-lg transition border border-zinc-700 flex items-center gap-2"
                        >
                            ✅ Aktiválás
                        </button>
                        <button
                            onClick={() => handleBulkToggleActive(false)}
                            className="bg-zinc-900 hover:bg-amber-600 text-zinc-300 hover:text-white px-4 py-2 rounded-lg transition border border-zinc-700 flex items-center gap-2"
                        >
                            ⏸️ Deaktiválás
                        </button>
                        <button
                            onClick={handleBulkDelete}
                            className="bg-zinc-900 hover:bg-red-600 text-zinc-300 hover:text-white px-4 py-2 rounded-lg transition border border-zinc-700 flex items-center gap-2"
                        >
                            🗑️ Törlés
                        </button>
                        <button
                            onClick={() => setSelectedIds(new Set())}
                            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-400 px-4 py-2 rounded-lg transition"
                        >
                            ✕ Mégse
                        </button>
                    </div>
                </div>
            )}

            {/* Table */}
            <div className="flex-1 overflow-auto px-6">
                {filteredSuppliers.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-zinc-500">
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
                        <thead className="bg-zinc-800/50 sticky top-0 z-10">
                            <tr>
                                <th className="w-10 px-4 py-3">
                                    <input
                                        type="checkbox"
                                        checked={currentSuppliers.length > 0 && currentSuppliers.every(s => selectedIds.has(s.id))}
                                        onChange={handleSelectAll}
                                        className="rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-emerald-500"
                                    />
                                </th>
                                <th
                                    className="text-left px-4 py-3 text-zinc-400 font-semibold cursor-pointer hover:text-emerald-400 transition"
                                    onClick={() => requestSort("name")}
                                >
                                    Név {getSortIcon("name")}
                                </th>
                                <th
                                    className="text-left px-4 py-3 text-zinc-400 font-semibold cursor-pointer hover:text-emerald-400 transition"
                                    onClick={() => requestSort("contactPerson")}
                                >
                                    Kapcsolattartó {getSortIcon("contactPerson")}
                                </th>
                                <th className="text-left px-4 py-3 text-zinc-400 font-semibold">Telefon</th>
                                <th className="text-left px-4 py-3 text-zinc-400 font-semibold">Email</th>
                                <th className="text-left px-4 py-3 text-zinc-400 font-semibold">Adószám</th>
                                <th
                                    className="text-center px-4 py-3 text-zinc-400 font-semibold cursor-pointer hover:text-emerald-400 transition"
                                    onClick={() => requestSort("paymentTerms")}
                                >
                                    Fiz. határidő {getSortIcon("paymentTerms")}
                                </th>
                                <th className="text-center px-4 py-3 text-zinc-400 font-semibold">Státusz</th>
                                <th className="text-center px-4 py-3 text-zinc-400 font-semibold">Műveletek</th>
                            </tr>
                        </thead>
                        <tbody>
                            {currentSuppliers.map((supplier) => (
                                <tr
                                    key={supplier.id}
                                    className={`border-t border-zinc-800 hover:bg-zinc-800/30 transition ${!supplier.isActive ? "opacity-60" : ""
                                        } ${selectedIds.has(supplier.id) ? "bg-emerald-500/5" : ""}`}
                                >
                                    <td className="px-4 py-3">
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.has(supplier.id)}
                                            onChange={() => handleSelectOne(supplier.id)}
                                            className="rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-emerald-500"
                                        />
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="text-white font-medium">{supplier.name}</div>
                                        {supplier.address && (
                                            <div className="text-xs text-zinc-500 truncate max-w-[200px]">{supplier.address}</div>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-zinc-300">{supplier.contactPerson || "-"}</td>
                                    <td className="px-4 py-3 text-zinc-300">{supplier.phone || "-"}</td>
                                    <td className="px-4 py-3">
                                        {supplier.email ? (
                                            <a href={`mailto:${supplier.email}`} className="text-blue-400 hover:underline">
                                                {supplier.email}
                                            </a>
                                        ) : "-"}
                                    </td>
                                    <td className="px-4 py-3 text-zinc-300 font-mono text-sm">{supplier.taxNumber || "-"}</td>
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
                                            : "bg-zinc-700 text-zinc-400"
                                            }`}>
                                            {supplier.isActive ? "Aktív" : "Inaktív"}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-center gap-1">
                                            <button
                                                onClick={() => handleEdit(supplier)}
                                                className="p-2 rounded-lg bg-zinc-800 hover:bg-blue-600 text-zinc-300 hover:text-white transition"
                                                title="Szerkesztés"
                                            >
                                                ✏️
                                            </button>
                                            <button
                                                onClick={() => handleToggleActive(supplier.id)}
                                                className={`p-2 rounded-lg transition ${supplier.isActive
                                                    ? "bg-zinc-800 hover:bg-amber-600 text-zinc-300 hover:text-white"
                                                    : "bg-zinc-800 hover:bg-emerald-600 text-zinc-300 hover:text-white"
                                                    }`}
                                                title={supplier.isActive ? "Deaktiválás" : "Aktiválás"}
                                            >
                                                {supplier.isActive ? "⏸️" : "▶️"}
                                            </button>
                                            <button
                                                onClick={() => handleDelete(supplier.id)}
                                                className="p-2 rounded-lg bg-zinc-800 hover:bg-red-600 text-zinc-300 hover:text-white transition"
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
            <div className="px-6 py-4 border-t border-zinc-800 flex justify-between items-center text-sm text-zinc-400 bg-zinc-900">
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
                            className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                        >
                            ««
                        </button>
                        <button
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                        >
                            «
                        </button>
                        <span className="px-4 text-zinc-300">
                            {currentPage} / {totalPages}
                        </span>
                        <button
                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages}
                            className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                        >
                            »
                        </button>
                        <button
                            onClick={() => setCurrentPage(totalPages)}
                            disabled={currentPage === totalPages}
                            className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                        >
                            »»
                        </button>
                    </div>
                )}

                <div className="text-xs text-zinc-500">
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


// 📦 RENDELÉS MODAL - Enhanced
function OrderModal({ order, onClose, onSave, suppliers, products, existingOrders = [] }) {
    // Generate order number
    const generateOrderNumber = () => {
        const year = new Date().getFullYear();
        const existingCount = existingOrders.filter(o =>
            o.orderNumber && o.orderNumber.startsWith(`PO-${year}`)
        ).length;
        return `PO-${year}-${String(existingCount + 1).padStart(4, '0')}`;
    };

    const [formData, setFormData] = React.useState(
        order ? { ...order } : {
            orderNumber: generateOrderNumber(),
            supplierId: "",
            status: "draft",
            items: [],
            notes: "",
            expectedDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] // Default: 1 week
        }
    );

    const [selectedProduct, setSelectedProduct] = React.useState("");
    const [itemQty, setItemQty] = React.useState(1);
    const [itemPrice, setItemPrice] = React.useState(0);
    const [showLowStock, setShowLowStock] = React.useState(false);

    // Low stock products (stock <= minStock)
    const lowStockProducts = React.useMemo(() => {
        return products.filter(p => (p.stock || 0) <= (p.minStock || 5));
    }, [products]);

    // Filter products by selected supplier (if supplier is selected)
    const filteredProducts = React.useMemo(() => {
        if (!formData.supplierId) return products;
        // Show products that either have this supplier or have no supplier set
        return products.filter(p => !p.supplierId || p.supplierId === formData.supplierId);
    }, [products, formData.supplierId]);

    // Calculate total
    const totalAmount = formData.items.reduce((sum, item) => sum + item.totalPrice, 0);

    const handleAddItem = () => {
        if (!selectedProduct) return;

        // Convert to number for comparison since product IDs are numbers
        const prodId = parseInt(selectedProduct) || selectedProduct;
        const product = products.find(p => p.id === prodId || String(p.id) === String(selectedProduct));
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

        // Convert to number for comparison since product IDs are numbers
        const numericId = parseInt(prodId) || prodId;
        const product = products.find(p => p.id === numericId || String(p.id) === String(prodId));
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
            <div className="bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">

                {/* Header */}
                <div className="p-6 border-b border-zinc-800 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                            <span className="bg-blue-500/20 text-blue-400 p-2 rounded-lg">📦</span>
                            {order ? "Rendelés szerkesztése" : "Új rendelés"}
                        </h2>
                        {formData.orderNumber && (
                            <span className="px-3 py-1 bg-zinc-800 text-zinc-300 rounded-lg font-mono text-sm">
                                {formData.orderNumber}
                            </span>
                        )}
                    </div>
                    <button onClick={onClose} className="text-zinc-400 hover:text-white transition text-2xl">✕</button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">

                    {/* Top Row: Supplier, Expected Date & Status */}
                    <div className="grid grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-zinc-400 mb-1">Beszállító *</label>
                            <select
                                value={formData.supplierId}
                                onChange={e => setFormData({ ...formData, supplierId: e.target.value })}
                                disabled={isReadOnly}
                                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 disabled:opacity-50"
                            >
                                <option value="">Válassz beszállítót...</option>
                                {suppliers.filter(s => s.isActive).map(s => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-zinc-400 mb-1">Várható érkezés</label>
                            <input
                                type="date"
                                value={formData.expectedDate || ''}
                                onChange={e => setFormData({ ...formData, expectedDate: e.target.value })}
                                disabled={isReadOnly}
                                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 disabled:opacity-50"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-zinc-400 mb-1">Státusz</label>
                            <div className={`inline-flex px-3 py-2 rounded-lg font-bold text-sm ${formData.status === 'received' ? 'bg-emerald-500/20 text-emerald-400' :
                                formData.status === 'ordered' ? 'bg-blue-500/20 text-blue-400' :
                                    'bg-zinc-700 text-zinc-300'
                                }`}>
                                {formData.status === 'received' ? 'BEÉRKEZETT' :
                                    formData.status === 'ordered' ? 'MEGRENDELVE' : 'VÁZLAT'}
                            </div>
                        </div>
                    </div>

                    {/* Low Stock Alert */}
                    {!isReadOnly && lowStockProducts.length > 0 && (
                        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
                            <div className="flex justify-between items-center mb-2">
                                <h4 className="font-bold text-amber-400 flex items-center gap-2">
                                    ⚠️ Alacsony készletű termékek ({lowStockProducts.length})
                                </h4>
                                <button
                                    type="button"
                                    onClick={() => setShowLowStock(!showLowStock)}
                                    className="text-sm text-amber-400 hover:text-amber-300"
                                >
                                    {showLowStock ? 'Elrejtés ▲' : 'Mutatás ▼'}
                                </button>
                            </div>
                            {showLowStock && (
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {lowStockProducts.slice(0, 10).map(p => (
                                        <button
                                            type="button"
                                            key={p.id}
                                            onClick={() => {
                                                setSelectedProduct(String(p.id));
                                                setItemPrice(p.costPrice || 0);
                                                setItemQty(Math.max(1, (p.minStock || 5) - (p.stock || 0)));
                                            }}
                                            className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded-lg text-sm flex items-center gap-2 transition"
                                        >
                                            <span>{p.name}</span>
                                            <span className="text-xs bg-red-500/30 px-1.5 py-0.5 rounded text-red-300">
                                                {p.stock || 0}/{p.minStock || 5}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Product Adder (Only if editable) */}
                    {!isReadOnly && (
                        <div className="bg-zinc-800/50 p-4 rounded-xl border border-zinc-700 space-y-3">
                            <h3 className="font-bold text-zinc-300">Termék hozzáadása</h3>
                            <div className="flex gap-3">
                                <div className="flex-[2]">
                                    <select
                                        value={selectedProduct}
                                        onChange={handleProductSelect}
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white"
                                    >
                                        <option value="">Válassz terméket... {formData.supplierId ? `(${filteredProducts.length} db)` : ''}</option>
                                        {filteredProducts.map(p => (
                                            <option key={p.id} value={p.id}>
                                                {p.name} {(p.stock || 0) <= (p.minStock || 5) ? '⚠️' : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="flex-1">
                                    <input
                                        type="number"
                                        placeholder="Menny."
                                        value={itemQty}
                                        onChange={e => setItemQty(e.target.value)}
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white"
                                        min="1"
                                    />
                                </div>
                                <div className="flex-1">
                                    <input
                                        type="number"
                                        placeholder="Ár (Ft)"
                                        value={itemPrice}
                                        onChange={e => setItemPrice(e.target.value)}
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white"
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
                            <tr className="text-zinc-400 text-sm border-b border-zinc-700">
                                <th className="py-2">Termék</th>
                                <th className="py-2 text-right">Mennyiség</th>
                                <th className="py-2 text-right">Egységár</th>
                                <th className="py-2 text-right">Összesen</th>
                                {!isReadOnly && <th className="py-2 w-10"></th>}
                            </tr>
                        </thead>
                        <tbody className="text-zinc-200">
                            {formData.items.map((item, idx) => (
                                <tr key={idx} className="border-b border-zinc-800/50">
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
                                    <td colSpan="5" className="py-8 text-center text-zinc-500 italic">
                                        Nincs tétel a rendelésben
                                    </td>
                                </tr>
                            )}
                        </tbody>
                        <tfoot>
                            <tr className="border-t border-zinc-700 font-bold text-lg">
                                <td colSpan="3" className="py-4 text-right text-zinc-300">Végösszeg:</td>
                                <td className="py-4 text-right text-emerald-400">{totalAmount} Ft</td>
                                {!isReadOnly && <td></td>}
                            </tr>
                        </tfoot>
                    </table>

                    {/* Notes */}
                    <div>
                        <label className="block text-sm font-medium text-zinc-400 mb-1">Megjegyzés</label>
                        <textarea
                            value={formData.notes}
                            onChange={e => setFormData({ ...formData, notes: e.target.value })}
                            disabled={isReadOnly}
                            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white resize-none h-20 disabled:opacity-50"
                        />
                    </div>

                </div>

                {/* Footer Actions */}
                <div className="p-6 border-t border-zinc-800 flex justify-between items-center bg-zinc-900/50">
                    <button
                        onClick={onClose}
                        className="px-6 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold transition"
                    >
                        Bezárás
                    </button>

                    {!isReadOnly && (
                        <div className="flex gap-3">
                            {formData.status === 'draft' && (
                                <button
                                    onClick={(e) => {
                                        setFormData({ ...formData, status: 'ordered' });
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

    // Statistics
    const stats = React.useMemo(() => {
        const now = new Date();
        const thisMonth = orders.filter(o => {
            const orderDate = new Date(o.createdAt);
            return orderDate.getMonth() === now.getMonth() && orderDate.getFullYear() === now.getFullYear();
        });

        return {
            total: orders.length,
            pending: orders.filter(o => o.status === 'ordered').length,
            draft: orders.filter(o => o.status === 'draft').length,
            monthlySpend: thisMonth.filter(o => o.status === 'received').reduce((sum, o) => sum + (o.totalAmount || 0), 0),
            monthlyOrders: thisMonth.length
        };
    }, [orders]);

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
            <div className="bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col">

                {/* Header */}
                <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <span className="bg-blue-500/20 text-blue-400 p-2 rounded-lg">📦</span>
                        Beszerzési Rendelések
                    </h2>
                    <button onClick={onClose} className="h-10 w-10 rounded-full bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition">✕</button>
                </div>

                {/* Statistics */}
                <div className="px-6 py-3 border-b border-zinc-800 grid grid-cols-4 gap-4">
                    <div className="bg-zinc-800/50 rounded-xl p-3 text-center">
                        <div className="text-2xl font-bold text-white">{stats.total}</div>
                        <div className="text-xs text-zinc-400">Összes rendelés</div>
                    </div>
                    <div className="bg-amber-500/10 rounded-xl p-3 text-center border border-amber-500/20">
                        <div className="text-2xl font-bold text-amber-400">{stats.pending}</div>
                        <div className="text-xs text-zinc-400">Függőben</div>
                    </div>
                    <div className="bg-zinc-800/50 rounded-xl p-3 text-center">
                        <div className="text-2xl font-bold text-zinc-300">{stats.draft}</div>
                        <div className="text-xs text-zinc-400">Vázlat</div>
                    </div>
                    <div className="bg-emerald-500/10 rounded-xl p-3 text-center border border-emerald-500/20">
                        <div className="text-2xl font-bold text-emerald-400">{stats.monthlySpend.toLocaleString()} Ft</div>
                        <div className="text-xs text-zinc-400">Havi költés</div>
                    </div>
                </div>

                {/* Toolbar */}
                <div className="px-6 py-4 border-b border-zinc-800 flex gap-4 items-center">
                    <button
                        onClick={() => { setEditingOrder(null); setShowModal(true); }}
                        className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold transition flex items-center gap-2"
                    >
                        + Új rendelés
                    </button>

                    <div className="flex bg-zinc-800 rounded-lg p-1">
                        {['all', 'draft', 'ordered', 'received'].map(status => (
                            <button
                                key={status}
                                onClick={() => setFilterStatus(status)}
                                className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${filterStatus === status ? 'bg-zinc-700 text-white shadow' : 'text-zinc-400 hover:text-zinc-200'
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
                        <thead className="bg-zinc-800/50 sticky top-0 z-10">
                            <tr>
                                <th className="px-6 py-3 text-zinc-400 font-semibold">Rendelés</th>
                                <th className="px-6 py-3 text-zinc-400 font-semibold">Beszállító</th>
                                <th className="px-6 py-3 text-zinc-400 font-semibold">Tételek</th>
                                <th className="px-6 py-3 text-zinc-400 font-semibold">Összeg</th>
                                <th className="px-6 py-3 text-zinc-400 font-semibold">Várható</th>
                                <th className="px-6 py-3 text-zinc-400 font-semibold">Státusz</th>
                                <th className="px-6 py-3 text-zinc-400 font-semibold text-right">Műveletek</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800">
                            {filteredOrders.map(order => (
                                <tr key={order.id} className="hover:bg-zinc-800/30 transition">
                                    <td className="px-6 py-4">
                                        <div className="font-mono text-sm text-blue-400">{order.orderNumber || '-'}</div>
                                        <div className="text-xs text-zinc-500">{new Date(order.createdAt).toLocaleDateString()}</div>
                                    </td>
                                    <td className="px-6 py-4 text-white font-medium">
                                        {getSupplierName(order.supplierId)}
                                    </td>
                                    <td className="px-6 py-4 text-zinc-300">
                                        {order.items.length} db
                                    </td>
                                    <td className="px-6 py-4 text-emerald-400 font-mono">
                                        {(order.totalAmount || 0).toLocaleString()} Ft
                                    </td>
                                    <td className="px-6 py-4 text-zinc-300">
                                        {order.expectedDate || '-'}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${order.status === 'received' ? 'bg-emerald-500/20 text-emerald-400' :
                                            order.status === 'ordered' ? 'bg-blue-500/20 text-blue-400' :
                                                'bg-zinc-700 text-zinc-300'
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
                                                    className="p-2 rounded-lg bg-zinc-800 hover:bg-blue-600 text-zinc-300 hover:text-white transition"
                                                    title="Szerkesztés"
                                                >
                                                    ✏️
                                                </button>
                                                {order.status === 'ordered' && (
                                                    <button
                                                        onClick={() => handleReceiveOrder(order)}
                                                        className="p-2 rounded-lg bg-zinc-800 hover:bg-emerald-600 text-emerald-400 hover:text-white transition"
                                                        title="Áruátvétel (Készlet növelése)"
                                                    >
                                                        📥
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => handleDeleteOrder(order.id)}
                                                    className="p-2 rounded-lg bg-zinc-800 hover:bg-red-600 text-zinc-300 hover:text-white transition"
                                                    title="Törlés"
                                                >
                                                    🗑️
                                                </button>
                                            </>
                                        )}
                                        {order.status === 'received' && (
                                            <button
                                                onClick={() => { setEditingOrder(order); setShowModal(true); }}
                                                className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition"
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
                                    <td colSpan="7" className="py-12 text-center text-zinc-500">
                                        Nincs megjeleníthető rendelés.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div >

            {showModal && (
                <OrderModal
                    order={editingOrder}
                    onClose={() => setShowModal(false)}
                    onSave={handleSaveOrder}
                    suppliers={suppliers}
                    products={products}
                    existingOrders={orders}
                />
            )}
        </div >
    );
}

// 🧾 BEJÖVŐ SZÁMLA (KÉSZLET BEVÉTELEZÉS) MODAL - REDESIGNED
const PAYMENT_METHODS = [
    { id: 'transfer', label: 'Átutalás 🏦' },
    { id: 'cash', label: 'Készpénz 💵' },
    { id: 'card', label: 'Bankkártya 💳' }
];

function StockReceiptModal({ invoice, onClose, onSave, suppliers, products, setProducts, invoices = [] }) {
    // --- State Management ---
    const [formData, setFormData] = React.useState(
        invoice ? { ...invoice, payments: invoice.payments || [] } : {
            invoiceNumber: "",
            supplierId: "",
            invoiceDate: new Date().toISOString().split('T')[0],
            dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            items: [],
            amount: 0,
            status: "pending",
            paymentMethod: "transfer",
            payments: [],
            paidDate: "",
            paidAmount: 0, // This should be calculated from payments usually, but keeping legacy structure
            notes: ""
        }
    );

    const [activeTab, setActiveTab] = React.useState('items'); // 'items' | 'payments' | 'attachments'
    const [productSearch, setProductSearch] = React.useState("");
    const fileInputRef = React.useRef(null);
    const attachmentInputRef = React.useRef(null);

    // Editor State (Right Panel)
    const [editorState, setEditorState] = React.useState({
        mode: 'create', // 'create' | 'edit'
        index: -1, // -1 for create
        item: {
            productId: null,
            name: "",
            quantity: 0,
            unit: "db",
            unitPrice: 0, // Net value
            taxRate: 27,
            price: 0, // Gross value
            discountPercent: 0,
            discountValue: 0,
            totalPrice: 0,
            expiryDate: ""
        }
    });

    const [receiveStock, setReceiveStock] = React.useState(true);
    const [showCopyModal, setShowCopyModal] = React.useState(false);

    // --- Computed Values ---
    const totalAmount = formData.items.reduce((sum, item) => sum + item.totalPrice, 0);
    const netTotal = formData.items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
    const vatTotal = totalAmount - netTotal;
    const paidTotal = (formData.payments || []).reduce((sum, p) => sum + p.amount, 0);
    const remainingAmount = totalAmount - paidTotal;

    // Filter Products
    const filteredProducts = React.useMemo(() => {
        if (!productSearch.trim()) return products;
        const search = productSearch.toLowerCase();
        return products.filter(p =>
            p.name.toLowerCase().includes(search) ||
            p.sku?.toLowerCase().includes(search) ||
            p.barcode?.includes(search)
        );
    }, [products, productSearch]);

    // --- Handlers ---

    const handleProductSelect = (product) => {
        setEditorState({
            mode: 'create',
            index: -1,
            item: {
                productId: product.id,
                name: product.name,
                quantity: 0,
                unit: product.unit || 'db',
                unitPrice: product.costPrice || 0,
                taxRate: 27, // Default
                price: Math.round((product.costPrice || 0) * 1.27),
                discountPercent: 0,
                discountValue: 0,
                totalPrice: 0,
                expiryDate: ""
            }
        });
    };

    const handleEditItem = (index) => {
        const item = formData.items[index];
        // Reconstruct editor state from item
        // Note: Logic might need adjustment if item structure misses some fields (like separate tax)
        // Assuming item.unitPrice is NET and item.totalPrice is GROSS for now, or unified.
        // Let's assume item.unitPrice is actually GROSS in previous logic? 
        // Checking old logic: totalPrice = qty * unitPrice. So unitPrice was Gross or Net depending on usage.
        // Usually in POS unitPrice is Gross. But for Stock Receipt, it often is Net.
        // Let's assume UnitPrice is PURCHASE PRICE (Net usually).

        const price = item.unitPrice; // Use as is
        const tax = 27; // Defaulting

        setEditorState({
            mode: 'edit',
            index: index,
            item: {
                ...item,
                taxRate: tax,
                price: Number((price * 1.27).toFixed(2)), // estim
                discountPercent: 0
            }
        });
    };

    const handleEditorChange = (field, value) => {
        setEditorState(prev => {
            const newItem = { ...prev.item, [field]: value };

            // Auto-calc logic
            if (field === 'quantity' || field === 'unitPrice' || field === 'taxRate' || field === 'discountPercent') {
                const qty = parseFloat(newItem.quantity) || 0;
                const net = parseFloat(newItem.unitPrice) || 0;
                const tax = parseFloat(newItem.taxRate) || 0;
                const discount = parseFloat(newItem.discountPercent) || 0;

                // net -> gross
                const gross = net * (1 + tax / 100);
                newItem.price = Number(gross.toFixed(2));

                // discount
                const discountedGross = gross * (1 - discount / 100);

                newItem.totalPrice = Number((discountedGross * qty).toFixed(2));
            }
            // Reverse calc if Gross Price changed
            if (field === 'price') {
                const gross = parseFloat(value) || 0;
                const tax = parseFloat(newItem.taxRate) || 0;
                newItem.unitPrice = Number((gross / (1 + tax / 100)).toFixed(2)); // Back to net

                const qty = parseFloat(newItem.quantity) || 0;
                const discount = parseFloat(newItem.discountPercent) || 0;
                const discountedGross = gross * (1 - discount / 100);
                newItem.totalPrice = Number((discountedGross * qty).toFixed(2));
            }

            return { ...prev, item: newItem };
        });
    };

    const handleSaveItem = () => {
        const { item, mode, index } = editorState;
        if (!item.name || item.quantity <= 0) return;

        const newItem = {
            productId: item.productId,
            name: item.name,
            quantity: parseFloat(item.quantity),
            unit: item.unit,
            unitPrice: parseFloat(item.unitPrice), // Saving Net/Base price
            totalPrice: parseFloat(item.totalPrice),
            expiryDate: item.expiryDate || null,
            // Store extra metadata if needed
            taxRate: item.taxRate,
            discountPercent: item.discountPercent
        };

        setFormData(prev => {
            const newItems = [...prev.items];
            if (mode === 'edit' && index > -1) {
                newItems[index] = newItem;
            } else {
                newItems.push(newItem);
            }
            return { ...prev, items: newItems };
        });

        // Reset editor (keep mode create but clear item?)
        // Or keep last product? Let's clear for next.
        setEditorState(prev => ({
            ...prev,
            mode: 'create',
            index: -1,
            item: { ...prev.item, quantity: 0, totalPrice: 0 } // Keep product info, reset qty
        }));
    };

    const handleDeleteItem = (index) => {
        setFormData(prev => {
            const newItems = [...prev.items];
            newItems.splice(index, 1);
            return { ...prev, items: newItems };
        });
        if (editorState.index === index) {
            setEditorState({ mode: 'create', index: -1, item: { ...editorState.item, quantity: 0 } });
        }
    };

    const handleCopyFromInvoice = (sourceInvoice) => {
        if (!sourceInvoice || !sourceInvoice.items) return;

        // Deep copy items to avoid reference issues
        const copiedItems = sourceInvoice.items.map(item => ({
            ...item,
            // Reset quantity if needed, or keep? Usually keep for exact copy, but maybe tax rates changed?
            // Let's keep as is.
        }));

        setFormData(prev => ({
            ...prev,
            items: [...prev.items, ...copiedItems],
            supplierId: sourceInvoice.supplierId || prev.supplierId,
            notes: (prev.notes ? prev.notes + "\n" : "") + `Másolva ebből: ${sourceInvoice.invoiceNumber}`
        }));
        setShowCopyModal(false);
    };

    const handlePrintReceipt = () => {
        // Placeholder for actual printing logic (server-side generation or client-side PFD)
        // For now, we'll just alert or console log as per previous "logic missing" status
        alert("Nyomtatás funkció hamarosan...");
    };

    // Payment Handlers
    const [newPayment, setNewPayment] = React.useState({ method: 'transfer', amount: '', date: new Date().toISOString().split('T')[0] });

    const handleAddPayment = () => {
        const amount = parseFloat(newPayment.amount);
        if (!amount || amount <= 0) return;

        setFormData(prev => ({
            ...prev,
            payments: [...prev.payments, {
                method: newPayment.method,
                amount: amount,
                date: newPayment.date,
                id: Date.now()
            }]
        }));
        setNewPayment({ ...newPayment, amount: '' });
    };

    const handleCsvImport = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
            const text = evt.target.result;
            const lines = text.split('\n').filter(l => l.trim());

            // Simple CSV Parser: Name, Qty, Unit, NetPrice
            // Skip header if needed (simple heuristic: check if first line has 'Name')
            const newItems = [];
            lines.forEach(line => {
                const parts = line.split(',');
                if (parts.length >= 2) {
                    const name = parts[0].trim();
                    const qty = parseFloat(parts[1]) || 1;
                    const unit = parts[2]?.trim() || 'db';
                    const price = parseFloat(parts[3]) || 0;

                    if (name && name.toLowerCase() !== 'name' && name.toLowerCase() !== 'név') {
                        newItems.push({
                            productId: `import_${Date.now()}_${Math.random()}`,
                            name: name,
                            quantity: qty,
                            unit: unit,
                            unitPrice: price,
                            taxRate: 27,
                            price: Math.round(price * 1.27),
                            discountPercent: 0,
                            totalPrice: Math.round(price * 1.27 * qty),
                            expiryDate: ""
                        });
                    }
                }
            });

            if (newItems.length > 0) {
                setFormData(prev => ({ ...prev, items: [...prev.items, ...newItems] }));
                alert(`${newItems.length} tétel sikeresen importálva!`);
            } else {
                alert("Nem sikerült tételeket beolvasni. Ellenőrizd a formátumot: Név, Mennyiség, Mértékegység, NettóÁr");
            }
        };
        reader.readAsText(file);
        e.target.value = null; // Reset
    };

    const handleAddAttachment = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // In a real app, upload to server. Here we just store name and local URL for demo.
        const newAttachment = {
            id: Date.now(),
            name: file.name,
            size: (file.size / 1024).toFixed(1) + ' KB',
            type: file.type,
            url: URL.createObjectURL(file)
        };

        setFormData(prev => ({
            ...prev,
            attachments: [...(prev.attachments || []), newAttachment]
        }));
        e.target.value = null;
    };

    const handleDeleteAttachment = (idx) => {
        setFormData(prev => {
            const newAtt = [...(prev.attachments || [])];
            newAtt.splice(idx, 1);
            return { ...prev, attachments: newAtt };
        });
    };

    const handleDeletePayment = (idx) => {
        setFormData(prev => {
            const newPayments = [...prev.payments];
            newPayments.splice(idx, 1);
            return { ...prev, payments: newPayments };
        });
    };

    const handleSubmit = (e) => {
        if (e) e.preventDefault();
        onSave({
            ...formData,
            id: invoice?.id || `inv_${Date.now()}`,
            amount: totalAmount,
            paidAmount: paidTotal,
            stockReceived: receiveStock
        });
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl w-full max-w-[95vw] h-[90vh] flex flex-col overflow-hidden text-sm">

                {/* 1. TOP HEADER (Fields) */}
                <div className="bg-zinc-900 border-b border-zinc-800 p-5">
                    <div className="flex justify-between items-start mb-6">
                        <div className="flex items-center gap-3">
                            <div className="bg-indigo-500/10 text-indigo-400 p-2.5 rounded-lg border border-indigo-500/20 shadow-sm">🧾</div>
                            <div>
                                <h2 className="text-xl font-bold text-white tracking-tight">
                                    {invoice ? `Dokumentum megtekintése` : "Új Bevételezés"}
                                </h2>
                                {invoice && <div className="text-xs text-zinc-500 font-mono mt-0.5">{invoice.invoiceNumber}</div>}
                            </div>
                        </div>
                        <button onClick={onClose} className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800/50 rounded-lg transition-colors">✕</button>
                    </div>

                    <div className="grid grid-cols-4 gap-6">
                        {/* Fields */}
                        <div className="group">
                            <label className="block text-[11px] uppercase tracking-wider font-bold text-zinc-500 mb-2 group-focus-within:text-indigo-400 transition-colors">Dokumentum Szám</label>
                            <input
                                value={formData.invoiceNumber}
                                onChange={e => setFormData({ ...formData, invoiceNumber: e.target.value })}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2.5 text-zinc-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 outline-none font-mono text-sm shadow-sm transition-all"
                                placeholder="AUT-0001"
                            />
                        </div>
                        <div className="group">
                            <label className="block text-[11px] uppercase tracking-wider font-bold text-zinc-500 mb-2 group-focus-within:text-indigo-400 transition-colors">Külső Hivatkozás</label>
                            <input
                                placeholder="Pl. Szállítólevél..."
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2.5 text-zinc-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 outline-none text-sm shadow-sm transition-all"
                            />
                        </div>
                        <div className="group">
                            <label className="block text-[11px] uppercase tracking-wider font-bold text-zinc-500 mb-2 group-focus-within:text-indigo-400 transition-colors">Kereskedő (Beszállító)</label>
                            <select
                                value={formData.supplierId}
                                onChange={e => setFormData({ ...formData, supplierId: e.target.value })}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2.5 text-zinc-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 outline-none text-sm shadow-sm transition-all appearance-none"
                            >
                                <option value="">Válassz partnert...</option>
                                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>
                        <div className="group">
                            <label className="block text-[11px] uppercase tracking-wider font-bold text-zinc-500 mb-2 group-focus-within:text-indigo-400 transition-colors">Dátumok (Kelt / Esedékesség)</label>
                            <div className="flex gap-2">
                                <input type="date" value={formData.invoiceDate} onChange={e => setFormData({ ...formData, invoiceDate: e.target.value })} className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2.5 text-zinc-300 focus:text-white focus:border-indigo-500/50 outline-none w-1/2 text-sm shadow-sm transition-all" />
                                <input type="date" value={formData.dueDate} onChange={e => setFormData({ ...formData, dueDate: e.target.value })} className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2.5 text-zinc-300 focus:text-white focus:border-indigo-500/50 outline-none w-1/2 text-sm shadow-sm transition-all" />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="bg-zinc-950 border-b border-zinc-800 px-6 flex items-center justify-between h-12">
                    <div className="flex gap-6 h-full">
                        <button onClick={() => setActiveTab('items')} className={`h-full border-b-[2px] text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'items' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}>Tételek</button>
                        <button onClick={() => setActiveTab('payments')} className={`h-full border-b-[2px] text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'payments' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}>Pénzügy</button>
                        <button onClick={() => setActiveTab('attachments')} className={`h-full border-b-[2px] text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'attachments' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}>Csatolmányok</button>
                    </div>
                    <div className="flex items-center gap-3">
                        {/* Actions like Import */}
                        <input type="file" ref={fileInputRef} onChange={handleCsvImport} accept=".csv,.txt" className="hidden" />
                        <button onClick={() => fileInputRef.current?.click()} className="text-xs px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-md text-zinc-400 hover:text-white hover:border-zinc-700 transition-all shadow-sm" title="CSV Import">📥 Import</button>
                        <button onClick={() => setShowCopyModal(true)} className="text-xs px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-md text-zinc-400 hover:text-white hover:border-zinc-700 transition-all shadow-sm">📋 Másolás</button>
                    </div>
                </div>

                {/* 3. MAIN CONTENT (Split View) */}
                <div className="flex-1 flex overflow-hidden">

                    {/* LEFT PANE: Product List (20%) */}
                    <div className="w-64 bg-zinc-950 border-r border-zinc-800 flex flex-col">
                        <div className="p-3 border-b border-zinc-800 bg-zinc-900/30">
                            <div className="relative">
                                <span className="absolute left-3 top-2.5 text-zinc-500">🔍</span>
                                <input
                                    value={productSearch}
                                    onChange={e => setProductSearch(e.target.value)}
                                    placeholder="Termék keresése..."
                                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-xs text-zinc-300 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 outline-none transition-all placeholder:text-zinc-600"
                                />
                            </div>
                        </div>
                        <div className="flex-1 overflow-y-auto custom-scrollbar">
                            {filteredProducts.slice(0, 50).map(p => (
                                <div
                                    key={p.id}
                                    onClick={() => handleProductSelect(p)}
                                    className={`p-3 border-b border-zinc-900/50 cursor-pointer hover:bg-zinc-900 transition-colors group ${editorState.item?.productId === p.id && editorState.mode === 'create' ? 'bg-indigo-500/10 border-l-[3px] border-l-indigo-500 pl-[9px]' : 'border-l-[3px] border-l-transparent'}`}
                                >
                                    <div className="text-xs font-bold text-zinc-300 group-hover:text-white truncate mb-1">{p.name}</div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-[10px] font-mono bg-zinc-900 px-1.5 py-0.5 rounded text-zinc-500 border border-zinc-800">{p.sku || 'NO-SKU'}</span>
                                        <span className={`text-[10px] font-bold ${p.stock > 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{p.stock} {p.unit}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* CENTER PANE: Items Grid or Payments (55%) */}
                    <div className="flex-1 bg-zinc-925 flex flex-col overflow-hidden relative">

                        {activeTab === 'items' && (
                            <>
                                {/* Table Header */}
                                <div className="bg-zinc-900 border-b border-zinc-800 flex text-[10px] uppercase font-bold text-zinc-500 py-3 px-4 tracking-wider">
                                    <div className="w-10 text-center text-zinc-600">#</div>
                                    <div className="w-20">Cikkszám</div>
                                    <div className="flex-1 px-4">Megnevezés</div>
                                    <div className="w-20 text-right px-2">Menny.</div>
                                    <div className="w-12 text-center">Egys.</div>
                                    <div className="w-24 text-right px-2">Nettó ár</div>
                                    <div className="w-24 text-right px-2">Bruttó ár</div>
                                    <div className="w-28 text-right px-2">Sorösszeg</div>
                                </div>
                                {/* Table Body */}
                                <div className="flex-1 overflow-y-auto pb-24 custom-scrollbar bg-zinc-950/30">
                                    {formData.items.length === 0 && (
                                        <div className="flex flex-col items-center justify-center h-full text-zinc-700 gap-4">
                                            <div className="w-16 h-16 rounded-full bg-zinc-900 flex items-center justify-center text-3xl opacity-50">📦</div>
                                            <div className="font-medium">A dokumentum üres.</div>
                                            <div className="text-sm">Válassz terméket a bal oldali listából a hozzáadáshoz.</div>
                                        </div>
                                    )}
                                    {formData.items.map((item, idx) => (
                                        <div
                                            key={idx}
                                            onClick={() => handleEditItem(idx)}
                                            className={`flex items-center text-xs border-b border-zinc-800/50 py-3 px-4 cursor-pointer hover:bg-zinc-900/80 transition-colors group ${editorState.index === idx ? 'bg-indigo-500/10 border-l-[3px] border-l-indigo-500 pl-[13px]' : 'border-l-[3px] border-l-transparent text-zinc-400'}`}
                                        >
                                            <div className="w-10 text-center text-zinc-700 group-hover:text-zinc-500 font-mono">{idx + 1}</div>
                                            <div className="w-20 text-zinc-500 group-hover:text-zinc-400 font-mono truncate">{item.productId}</div>
                                            <div className="flex-1 px-4 font-medium truncate text-zinc-300 group-hover:text-white text-sm">{item.name}</div>
                                            <div className="w-20 text-right px-2 font-mono text-zinc-300">{item.quantity}</div>
                                            <div className="w-12 text-center text-zinc-600">{item.unit}</div>
                                            <div className="w-24 text-right px-2 text-zinc-400 font-mono">{item.unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                                            <div className="w-24 text-right px-2 text-zinc-500 font-mono">{(item.totalPrice / item.quantity).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                                            <div className="w-28 text-right px-2 font-bold text-zinc-200 font-mono">{item.totalPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                                        </div>
                                    ))}
                                </div>

                                {/* Footer Totals (Pinned) */}
                                <div className="absolute bottom-0 left-0 right-0 bg-zinc-950/95 backdrop-blur-sm border-t border-zinc-800 p-4 flex justify-end gap-12 text-sm shadow-[0_-10px_40px_rgba(0,0,0,0.5)] z-10">
                                    <div className="text-right">
                                        <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-0.5">Nettó Összesen</div>
                                        <div className="font-mono text-zinc-300 text-lg">{netTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-0.5">ÁFA Tartalom</div>
                                        <div className="font-mono text-zinc-300 text-lg">{vatTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                                    </div>
                                    <div className="text-right pl-8 border-l border-zinc-800">
                                        <div className="text-[10px] text-indigo-400 uppercase font-bold tracking-wider mb-0.5">Fizetendő Végösszeg</div>
                                        <div className="font-mono font-bold text-white text-2xl tracking-tight">{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-sm font-normal text-zinc-500">HUF</span></div>
                                    </div>
                                </div>
                            </>
                        )}

                        {activeTab === 'payments' && (
                            /* PAYMENTS TAB */
                            <div className="flex flex-col h-full bg-zinc-900/50">
                                {/* Add Payment Form */}
                                <div className="p-4 bg-zinc-900 border-b border-zinc-800 grid grid-cols-4 gap-2 items-end">
                                    <div className="col-span-1">
                                        <label className="block text-[10px] uppercase text-zinc-500 font-bold mb-1">Dátum</label>
                                        <input
                                            type="date"
                                            value={newPayment.date}
                                            onChange={e => setNewPayment({ ...newPayment, date: e.target.value })}
                                            className="w-full bg-zinc-950 border border-zinc-700 rounded px-2 py-1.5 text-zinc-200 text-sm"
                                        />
                                    </div>
                                    <div className="col-span-1">
                                        <label className="block text-[10px] uppercase text-zinc-500 font-bold mb-1">Mód</label>
                                        <select
                                            value={newPayment.method}
                                            onChange={e => setNewPayment({ ...newPayment, method: e.target.value })}
                                            className="w-full bg-zinc-950 border border-zinc-700 rounded px-2 py-1.5 text-zinc-200 text-sm"
                                        >
                                            {PAYMENT_METHODS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
                                        </select>
                                    </div>
                                    <div className="col-span-1">
                                        <label className="block text-[10px] uppercase text-zinc-500 font-bold mb-1">Összeg</label>
                                        <input
                                            type="number"
                                            placeholder="Összeg..."
                                            value={newPayment.amount}
                                            onChange={e => setNewPayment({ ...newPayment, amount: e.target.value })}
                                            className="w-full bg-zinc-950 border border-zinc-700 rounded px-2 py-1.5 text-zinc-200 text-sm font-mono"
                                        />
                                    </div>
                                    <button
                                        onClick={handleAddPayment}
                                        disabled={!newPayment.amount}
                                        className="bg-purple-600 hover:bg-purple-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-bold py-1.5 px-4 rounded text-sm transition"
                                    >
                                        + Hozzáadás
                                    </button>
                                </div>

                                {/* Payments List */}
                                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                                    {(formData.payments || []).length === 0 && (
                                        <div className="text-center text-zinc-500 text-sm italic py-8">Még nincs rögzített kifizetés.</div>
                                    )}
                                    {(formData.payments || []).map((pay, idx) => (
                                        <div key={idx} className="flex items-center justify-between bg-zinc-800/50 p-3 rounded-lg border border-zinc-700/50">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center text-lg">
                                                    {PAYMENT_METHODS.find(m => m.id === pay.method)?.label.split(' ')[1] || '💰'}
                                                </div>
                                                <div>
                                                    <div className="text-sm font-bold text-zinc-200">
                                                        {PAYMENT_METHODS.find(m => m.id === pay.method)?.label || pay.method}
                                                    </div>
                                                    <div className="text-xs text-zinc-500">{pay.date}</div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-4">
                                                <span className="font-mono font-bold text-emerald-400">{pay.amount.toLocaleString()} Ft</span>
                                                <button onClick={() => handleDeletePayment(idx)} className="text-zinc-500 hover:text-red-400">🗑️</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Summary */}
                                <div className="bg-zinc-950 border-t border-zinc-800 p-4">
                                    <div className="flex justify-between items-center text-sm mb-1">
                                        <span className="text-zinc-400">Végösszeg:</span>
                                        <span className="text-zinc-200 font-mono">{totalAmount.toLocaleString()} Ft</span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm mb-1">
                                        <span className="text-zinc-400">Kifizetve:</span>
                                        <span className="text-emerald-400 font-mono">{paidTotal.toLocaleString()} Ft</span>
                                    </div>
                                    <div className="border-t border-zinc-800 my-2 pt-2 flex justify-between items-center font-bold">
                                        <span className="text-zinc-300">Hátralék:</span>
                                        <span className={`font-mono text-lg ${remainingAmount > 0 ? 'text-red-400' : 'text-zinc-500'}`}>{remainingAmount.toLocaleString()} Ft</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'attachments' && (
                            /* ATTACHMENTS TAB */
                            <div className="flex flex-col h-full bg-zinc-900/50 p-4">
                                <input type="file" ref={attachmentInputRef} onChange={handleAddAttachment} className="hidden" />
                                <div className="text-center mb-4">
                                    <button
                                        onClick={() => attachmentInputRef.current?.click()}
                                        className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl border border-zinc-700 border-dashed"
                                    >
                                        📎 Fájl csatolása
                                    </button>
                                </div>
                                <div className="flex-1 overflow-y-auto space-y-2">
                                    {(!formData.attachments || formData.attachments.length === 0) && (
                                        <div className="text-center text-zinc-500 italic pb-10">Nincsenek csatolmányok.</div>
                                    )}
                                    {(formData.attachments || []).map((att, idx) => (
                                        <div key={idx} className="flex items-center justify-between bg-zinc-800 p-3 rounded-lg border border-zinc-700">
                                            <div className="flex items-center gap-3">
                                                <div className="text-2xl">📄</div>
                                                <div>
                                                    <a href={att.url} target="_blank" rel="noreferrer" className="text-sm font-bold text-blue-400 hover:underline">{att.name}</a>
                                                    <div className="text-xs text-zinc-500">{att.size}</div>
                                                </div>
                                            </div>
                                            <button onClick={() => handleDeleteAttachment(idx)} className="text-zinc-500 hover:text-red-400">🗑️</button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* RIGHT PANE: Editor (25%) */}
                    <div className="w-1/4 bg-zinc-950 border-l border-zinc-800 flex flex-col p-4">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-bold text-zinc-100 truncate w-full" title={editorState.item.name || "Nincs kiválasztva"}>
                                {editorState.item.name || "Válassz terméket"}
                            </h3>
                            <button onClick={() => setEditorState(prev => ({ ...prev, item: { ...prev.item, name: '' } }))} className="text-zinc-500 hover:text-white">✕</button>
                        </div>

                        {editorState.item.name && (
                            <div className="space-y-4 flex-1 overflow-y-auto">
                                <div className="grid grid-cols-2 gap-2">
                                    <div className="col-span-1">
                                        <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">Mennyiség</label>
                                        <div className="flex">
                                            <input
                                                type="number"
                                                value={editorState.item.quantity}
                                                onChange={e => handleEditorChange('quantity', e.target.value)}
                                                className="w-full bg-zinc-900 border border-zinc-700 rounded-l px-2 py-1.5 text-white text-right font-mono"
                                            />
                                            <div className="bg-zinc-800 border-y border-r border-zinc-700 px-2 flex items-center text-xs text-zinc-400 rounded-r">{editorState.item.unit}</div>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">Nettó Egységár</label>
                                        <input
                                            type="number"
                                            value={editorState.item.unitPrice}
                                            onChange={e => handleEditorChange('unitPrice', e.target.value)}
                                            className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1.5 text-white text-right font-mono"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">ÁFA Kulcs</label>
                                    <div className="flex items-center gap-2">
                                        <select
                                            value={editorState.item.taxRate}
                                            onChange={e => handleEditorChange('taxRate', e.target.value)}
                                            className="flex-1 bg-zinc-900 border border-zinc-700 rounded px-2 py-1.5 text-white text-right"
                                        >
                                            <option value="27">27%</option>
                                            <option value="18">18%</option>
                                            <option value="5">5%</option>
                                            <option value="0">AM (0%)</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">Bruttó Egységár</label>
                                    <input
                                        type="number"
                                        value={editorState.item.price}
                                        onChange={e => handleEditorChange('price', e.target.value)}
                                        className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1.5 text-white text-right font-mono"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">Kedvezmény (%)</label>
                                    <input
                                        type="number"
                                        value={editorState.item.discountPercent}
                                        onChange={e => handleEditorChange('discountPercent', e.target.value)}
                                        className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1.5 text-white text-right font-mono"
                                    />
                                </div>

                                <div className="pt-4 border-t border-zinc-800">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-xs text-zinc-400">Nettó összesen:</span>
                                        <span className="font-mono text-zinc-300">{Math.round((editorState.item.unitPrice || 0) * (editorState.item.quantity || 0)).toLocaleString()}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm font-bold text-zinc-200">Bruttó összesen:</span>
                                        <span className="font-mono text-lg text-emerald-400 font-bold">{Math.round(editorState.item.totalPrice || 0).toLocaleString()}</span>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">Lejárat</label>
                                    <input
                                        type="date"
                                        value={editorState.item.expiryDate || ''}
                                        onChange={e => handleEditorChange('expiryDate', e.target.value)}
                                        className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1.5 text-white"
                                    />
                                </div>
                            </div>
                        )}

                        <div className="mt-auto pt-4 flex gap-2">
                            {editorState.mode === 'edit' && (
                                <button
                                    onClick={() => handleDeleteItem(editorState.index)}
                                    className="flex-1 py-3 bg-zinc-800 hover:bg-red-900/30 text-zinc-400 hover:text-red-400 rounded-lg font-bold transition"
                                >
                                    Törlés
                                </button>
                            )}
                            <button
                                disabled={!editorState.item.name}
                                onClick={handleSaveItem}
                                className="flex-[2] py-3 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:bg-zinc-800 text-white rounded-lg font-bold transition"
                            >
                                {editorState.mode === 'create' ? 'Hozzáadás' : 'Módosítás'}
                            </button>
                        </div>
                    </div>
                </div>


                {/* 4. BOTTOM ACTION BAR */}
                < div className="p-3 bg-zinc-900 border-t border-zinc-800 flex justify-between items-center" >
                    <button onClick={() => { if (confirm('Biztosan törlöd?')) onDelete(invoice.id); }} className="px-4 py-2 border border-zinc-700 rounded text-zinc-400 hover:bg-zinc-800 hover:text-white transition">🗑️ Törlés</button>

                    <div className="flex gap-2">
                        <button onClick={handlePrintReceipt} className="px-4 py-2 border border-zinc-700 rounded text-zinc-300 hover:bg-zinc-800 transition">🖨️ Nyomtatás</button>
                        <button onClick={handleSubmit} className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded shadow-lg shadow-emerald-900/20 transition">
                            ✅ Mentés {receiveStock ? '& Készlet' : ''}
                        </button>
                    </div>
                </div >



                {/* Copy From Invoice Modal */}
                {
                    showCopyModal && (
                        <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-[110]">
                            <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-6 w-96 shadow-2xl">
                                <h3 className="text-lg font-bold text-white mb-4">Másolás korábbi bizonylatból</h3>
                                <div className="space-y-2 max-h-60 overflow-y-auto mb-4">
                                    {invoices.length === 0 ? (
                                        <div className="text-zinc-500 text-sm">Nincsenek korábbi bizonylatok.</div>
                                    ) : (
                                        invoices.map(inv => (
                                            <button
                                                key={inv.id}
                                                onClick={() => handleCopyFromInvoice(inv)}
                                                className="w-full text-left p-3 rounded bg-zinc-800 hover:bg-zinc-700 text-sm transition group"
                                            >
                                                <div className="font-bold text-zinc-200 group-hover:text-white">{inv.invoiceNumber}</div>
                                                <div className="flex justify-between text-xs text-zinc-500 mt-1">
                                                    <span>{inv.invoiceDate}</span>
                                                    <span>{inv.amount?.toLocaleString()} Ft</span>
                                                </div>
                                            </button>
                                        ))
                                    )}
                                </div>
                                <button onClick={() => setShowCopyModal(false)} className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded transition">Mégse</button>
                            </div>
                        </div>
                    )
                }
            </div>
        </div>
    );
}



// 🧾 BEJÖVŐ SZÁMLA MENEDZSMENT (MODERN ZINC)
function StockReceiptManagement({ onClose, invoices, setInvoices, suppliers, products, setProducts }) {
    const [filterStatus, setFilterStatus] = React.useState('all');
    const [searchTerm, setSearchTerm] = React.useState("");
    const [selectedIds, setSelectedIds] = React.useState(new Set());
    const [currentPage, setCurrentPage] = React.useState(1);
    const itemsPerPage = 15;

    // Statistics
    const stats = React.useMemo(() => {
        const totalCount = invoices.filter(i => i.status !== 'draft').length;
        const totalValue = invoices.filter(i => i.status !== 'draft').reduce((sum, inv) => sum + (inv.amount || 0), 0);
        const overdueCount = invoices.filter(i => i.status === 'overdue').length;
        const overdueValue = invoices.filter(i => i.status === 'overdue').reduce((sum, inv) => sum + (inv.amount || 0), 0);
        const pendingCount = invoices.filter(i => i.status === 'pending').length;
        const pendingValue = invoices.filter(i => i.status === 'pending').reduce((sum, inv) => sum + (inv.amount - (inv.paidAmount || 0)), 0);

        // Billingo Mock Stats
        const syncedCount = invoices.filter(i => i.billingoInvoiceId).length;
        const unsyncedCount = totalCount - syncedCount;

        return { totalCount, totalValue, overdueCount, overdueValue, pendingCount, pendingValue, syncedCount, unsyncedCount };
    }, [invoices]);

    // Filtering & Sorting
    const sortedInvoices = React.useMemo(() => {
        return invoices
            .filter(inv => {
                const matchesStatus = filterStatus === 'all' || inv.status === filterStatus;
                const matchesSearch = inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    (inv.supplierName || "").toLowerCase().includes(searchTerm.toLowerCase());
                return matchesStatus && matchesSearch;
            })
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }, [invoices, filterStatus, searchTerm]);

    // Pagination
    const totalPages = Math.ceil(sortedInvoices.length / itemsPerPage);
    const currentInvoices = sortedInvoices.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const handleSyncToBillingo = (invoice) => {
        if (!confirm(`Szeretnéd beküldeni a(z) ${invoice.invoiceNumber} számlát a Billingo-ba?`)) return;

        // Mock API Call
        const updated = { ...invoice, billingoInvoiceId: `bil_${Date.now()}`, billingoStatus: 'synced', updatedAt: Date.now() };
        setInvoices(invoices.map(i => i.id === invoice.id ? updated : i));
        alert("✅ Sikeres szinkronizáció a Billingo-val!");
    };

    const handleSyncAll = () => {
        alert("Ez a funkció a végleges API integráció után lesz elérhető.");
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'paid': return <span className="px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/20">Kifizetve</span>;
            case 'pending': return <span className="px-2 py-1 rounded-full bg-amber-500/10 text-amber-400 text-xs font-bold border border-amber-500/20">Függő</span>;
            case 'overdue': return <span className="px-2 py-1 rounded-full bg-red-500/10 text-red-400 text-xs font-bold border border-red-500/20">Lejárt</span>;
            default: return <span className="px-2 py-1 rounded-full bg-zinc-800 text-zinc-400 text-xs font-bold border border-zinc-700">Egyéb</span>;
        }
    };

    const handleSaveInvoice = (invoiceData) => {
        if (editingInvoice) {
            setInvoices(invoices.map(i => i.id === invoiceData.id ? invoiceData : i));
        } else {
            setInvoices([...invoices, invoiceData]);
        }
        setShowModal(false);
        setEditingInvoice(null);
    };

    const handleMarkPaid = (invoice) => {
        const updated = {
            ...invoice,
            status: 'paid',
            paidDate: new Date().toISOString().split('T')[0],
            paidAmount: invoice.amount,
            updatedAt: Date.now()
        };
        setInvoices(invoices.map(i => i.id === invoice.id ? updated : i));
    };

    // Define deletion handler which was missing/embedded in JSX previously
    const handleDeleteInvoice = (id) => {
        if (!confirm("Biztosan törlöd a számlát?")) return;
        setInvoices(invoices.filter(i => i.id !== id));
    };

    const [showModal, setShowModal] = React.useState(false);
    const [editingInvoice, setEditingInvoice] = React.useState(null);

    return (
        <div className="fixed inset-0 z-[60] bg-zinc-950 flex flex-col animate-slide-up text-zinc-100">
            {/* Header */}
            <div className="px-6 py-4 border-b border-zinc-900 flex justify-between items-center bg-zinc-900/50 backdrop-blur-md">
                <div className="flex items-center gap-4">
                    <div className="p-2 bg-indigo-500/10 rounded-lg">
                        <span className="text-2xl">🧾</span>
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white">Számlák Kezelése</h2>
                        <div className="text-sm text-zinc-400">Előzmények és Billingo szinkronizáció</div>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-lg transition text-zinc-400 hover:text-white">
                    ✕ Bezárás
                </button>
            </div>

            {/* Dashboard Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-6 pb-2">
                <div className="bg-zinc-900/80 border border-zinc-800 p-4 rounded-xl flex items-center gap-4">
                    <div className="p-3 bg-zinc-800 rounded-lg text-2xl">📊</div>
                    <div>
                        <div className="text-sm text-zinc-400">Összes számla</div>
                        <div className="text-xl font-bold text-white">{stats.totalCount} db</div>
                        <div className="text-xs text-zinc-500">{stats.totalValue.toLocaleString()} Ft</div>
                    </div>
                </div>
                <div className="bg-zinc-900/80 border border-red-900/30 p-4 rounded-xl flex items-center gap-4">
                    <div className="p-3 bg-red-500/10 text-red-500 rounded-lg text-2xl">⚠️</div>
                    <div>
                        <div className="text-sm text-zinc-400">Lejárt tartozás</div>
                        <div className="text-xl font-bold text-red-400">{stats.overdueValue.toLocaleString()} Ft</div>
                        <div className="text-xs text-red-500/70">{stats.overdueCount} db számla</div>
                    </div>
                </div>
                <div className="bg-zinc-900/80 border border-amber-900/30 p-4 rounded-xl flex items-center gap-4">
                    <div className="p-3 bg-amber-500/10 text-amber-500 rounded-lg text-2xl">⏳</div>
                    <div>
                        <div className="text-sm text-zinc-400">Függő kifizetés</div>
                        <div className="text-xl font-bold text-amber-400">{stats.pendingValue.toLocaleString()} Ft</div>
                        <div className="text-xs text-amber-500/70">{stats.pendingCount} db számla</div>
                    </div>
                </div>
                {/* Billingo Stat Card */}
                <div className="bg-gradient-to-br from-indigo-900/40 to-zinc-900 border border-indigo-500/30 p-4 rounded-xl flex items-center gap-4 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-2 opacity-10 font-bold text-4xl text-white">BILLINGO</div>
                    <div className="p-3 bg-indigo-500/20 text-indigo-400 rounded-lg text-2xl z-10">☁️</div>
                    <div className="z-10">
                        <div className="text-sm text-indigo-200">Billingo Szinkron</div>
                        <div className="text-xl font-bold text-white">{stats.syncedCount} / {stats.totalCount}</div>
                        <div className="text-xs text-indigo-300">{stats.unsyncedCount} szinkronizálandó</div>
                    </div>
                </div>
            </div>

            {/* Toolbar */}
            <div className="px-6 py-4 flex flex-col sm:flex-row gap-4 justify-between items-center bg-zinc-950 sticky top-0 z-10">
                <div className="flex-1 relative min-w-[250px]">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">🔍</span>
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Keresés számlaszám vagy partner alapján..."
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-zinc-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-zinc-600"
                    />
                </div>

                <div className="flex gap-2">
                    {['all', 'pending', 'overdue', 'paid'].map(status => (
                        <button
                            key={status}
                            onClick={() => setFilterStatus(status)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition border ${filterStatus === status
                                ? 'bg-zinc-800 text-white border-zinc-600'
                                : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:bg-zinc-800/80'
                                }`}
                        >
                            {status === 'all' ? 'Minden' :
                                status === 'pending' ? 'Függő' :
                                    status === 'overdue' ? 'Lejárt' : 'Kifizetve'}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-3 pl-4 border-l border-zinc-800">
                    <button
                        onClick={() => alert("Billingo API beállítások hamarosan...")}
                        className="p-2 hover:bg-zinc-800 text-zinc-400 hover:text-white rounded-xl transition"
                        title="Beállítások"
                    >
                        ⚙️
                    </button>
                    <button
                        onClick={handleSyncAll}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 px-4 rounded-xl transition flex items-center gap-2 shadow-lg shadow-indigo-900/20"
                    >
                        <span>🔄</span> Szinkronizálás
                    </button>
                    <button
                        onClick={() => {
                            setEditingInvoice(null);
                            setShowModal(true);
                        }}
                        className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold py-2 px-6 rounded-xl transition flex items-center gap-2"
                    >
                        <span>+</span> Új számla
                    </button>
                </div>
            </div>

            {/* Table */}
            <div className="flex-1 overflow-auto p-6 pt-0">
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-zinc-800/80 text-zinc-400 font-medium sticky top-0 backdrop-blur-sm z-10">
                            <tr>
                                <th className="px-6 py-4">Számlaszám</th>
                                <th className="px-6 py-4">Partner</th>
                                <th className="px-6 py-4">Kiállítás</th>
                                <th className="px-6 py-4">Határidő</th>
                                <th className="px-6 py-4 text-right">Összeg</th>
                                <th className="px-6 py-4 text-center">Státusz</th>
                                <th className="px-6 py-4 text-center">Billingo</th>
                                <th className="px-6 py-4 text-right">Műveletek</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800">
                            {currentInvoices.map((inv) => (
                                <tr key={inv.id} className="hover:bg-zinc-800/30 transition group">
                                    <td className="px-6 py-4 font-mono text-zinc-300">{inv.invoiceNumber}</td>
                                    <td className="px-6 py-4 font-medium text-white">{inv.supplierName || (suppliers.find(s => s.id === inv.supplierId)?.name) || "-"}</td>
                                    <td className="px-6 py-4 text-zinc-400">{inv.invoiceDate}</td>
                                    <td className="px-6 py-4 text-zinc-400">{inv.dueDate}</td>
                                    <td className="px-6 py-4 text-right font-medium text-white">{inv.amount?.toLocaleString()} Ft</td>
                                    <td className="px-6 py-4 text-center">{getStatusBadge(inv.status)}</td>
                                    <td className="px-6 py-4 text-center">
                                        {inv.billingoInvoiceId ? (
                                            <span className="text-emerald-500" title="Szinkronizálva">☁️✅</span>
                                        ) : (
                                            <span className="text-zinc-600" title="Nincs szinkronizálva">☁️❌</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            {!inv.billingoInvoiceId && (
                                                <button
                                                    onClick={() => handleSyncToBillingo(inv)}
                                                    className="p-1.5 hover:bg-indigo-500/20 text-indigo-400 rounded-lg transition"
                                                    title="Küldés Billingo-ba"
                                                >
                                                    📤
                                                </button>
                                            )}
                                            <button
                                                onClick={() => {
                                                    setEditingInvoice(inv);
                                                    setShowModal(true);
                                                }}
                                                className="p-1.5 hover:bg-zinc-700 text-zinc-400 rounded-lg transition" title="Szerkesztés">✏️</button>
                                            <button
                                                onClick={() => handleDeleteInvoice(inv.id)}
                                                className="p-1.5 hover:bg-red-900/20 text-red-400 rounded-lg transition" title="Törlés">🗑️</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {currentInvoices.length === 0 && (
                                <tr>
                                    <td colSpan="8" className="px-6 py-12 text-center text-zinc-500">
                                        Nincs megjeleníthető számla.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Footer Pagination */}
            <div className="px-6 py-4 border-t border-zinc-900 bg-zinc-900/50 flex justify-between items-center text-zinc-400 text-sm">
                <div>{sortedInvoices.length} számla összesen</div>
                <div className="flex gap-2">
                    <button
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage(p => p - 1)}
                        className="px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 transition"
                    >
                        ◀
                    </button>
                    <span className="px-2">{currentPage} / {totalPages || 1}</span>
                    <button
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage(p => p + 1)}
                        className="px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 transition"
                    >
                        ▶
                    </button>
                </div>
            </div>
            {showModal && (
                <StockReceiptModal
                    invoice={editingInvoice}
                    onClose={() => {
                        setShowModal(false);
                        setEditingInvoice(null);
                    }}
                    onSave={handleSaveInvoice}
                    suppliers={suppliers}
                    products={products}
                    setProducts={setProducts}
                    invoices={invoices}
                />
            )}
        </div>
    );
}


// 🔗 KAPCSOLÓDÓ TERMÉKEK MODAL (KOSÁRHOZ)
function LinkedProductsModal({ parentProduct, onClose, onAddToCart, allProducts }) {
    if (!parentProduct || !parentProduct.linkedProducts || parentProduct.linkedProducts.length === 0) return null;

    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
            <div className="w-full max-w-lg bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl animate-scale-up">
                <div className="p-4 border-b border-zinc-700 flex justify-between items-center bg-zinc-800/50 rounded-t-2xl">
                    <div>
                        <h3 className="text-lg font-bold text-zinc-100">Ajánlott kiegészítők</h3>
                        <div className="text-sm text-zinc-400">Ehhez: <span className="text-emerald-400">{parentProduct.name}</span></div>
                    </div>
                    <button onClick={onClose} className="text-zinc-400 hover:text-white transition text-2xl">✕</button>
                </div>

                <div className="p-4 space-y-3 max-h-[60vh] overflow-y-auto">
                    {parentProduct.linkedProducts.map(linkedId => {
                        const product = allProducts.find(p => p.id === linkedId);
                        if (!product) return null;

                        return (
                            <div key={product.id} className="flex items-center justify-between p-3 bg-zinc-800 border border-zinc-700 rounded-xl hover:border-emerald-500/30 transition group">
                                <div>
                                    <div className="font-medium text-zinc-200 group-hover:text-emerald-300 transition">{product.name}</div>
                                    <div className="text-xs text-zinc-400">{product.sku} • Készlet: {product.stock} {product.unit || 'db'}</div>
                                    <div className="font-bold text-emerald-500 mt-1">{formatHuf(product.price)}</div>
                                </div>
                                <button
                                    onClick={() => {
                                        onAddToCart(product);
                                    }}
                                    className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-lg transition shadow-lg shadow-emerald-900/20"
                                >
                                    + Hozzáadás
                                </button>
                            </div>
                        );
                    })}
                </div>

                <div className="p-4 border-t border-zinc-700 bg-zinc-800/30 rounded-b-2xl">
                    <button
                        onClick={onClose}
                        className="w-full py-3 rounded-xl bg-zinc-800 text-zinc-300 font-medium hover:bg-zinc-700 transition"
                    >
                        Bezárás
                    </button>
                </div>
            </div>
        </div>
    );
}



// 📄 DOKUMENTUMOK MODAL (PRO DASHBOARD)
function DocumentsModal({ isOpen, onClose, receipts, setReceipts, onPrint, products, setProducts, receiptSettings }) {
    if (!isOpen) return null;

    // --- State: Filters ---
    const [searchTerm, setSearchTerm] = React.useState("");
    const [filterType, setFilterType] = React.useState("all");
    const [filterPayment, setFilterPayment] = React.useState("all");
    const [dateRange, setDateRange] = React.useState("all");
    const [customDateStart, setCustomDateStart] = React.useState("");
    const [customDateEnd, setCustomDateEnd] = React.useState("");
    const [amountMin, setAmountMin] = React.useState("");
    const [amountMax, setAmountMax] = React.useState("");

    // --- State: Sorting & Pagination ---
    const [sortKey, setSortKey] = React.useState("date");
    const [sortDir, setSortDir] = React.useState("desc");
    const [currentPage, setCurrentPage] = React.useState(1);
    const itemsPerPage = 50;

    // --- State: Selection & Editing ---
    const [selectedReceipt, setSelectedReceipt] = React.useState(null);
    const [selectedIds, setSelectedIds] = React.useState(new Set());
    const [editingNote, setEditingNote] = React.useState(false);
    const [noteText, setNoteText] = React.useState("");

    // --- Helpers ---
    const getStartOfDate = (range) => {
        const now = new Date();
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (range === 'today') return d;
        if (range === 'week') {
            const day = d.getDay() || 7;
            if (day !== 1) d.setHours(-24 * (day - 1));
            return d;
        }
        if (range === 'month') return new Date(now.getFullYear(), now.getMonth(), 1);
        return new Date(0); // all
    };

    // --- Filter Logic (ENHANCED) ---
    const filteredReceipts = React.useMemo(() => {
        let result = [...receipts];

        // 1. Date Filter
        if (dateRange === 'custom' && customDateStart && customDateEnd) {
            const start = new Date(customDateStart).getTime();
            const end = new Date(customDateEnd).getTime() + 86400000;
            result = result.filter(r => {
                const ts = r.timestamp || new Date(r.date).getTime();
                return ts >= start && ts < end;
            });
        } else if (dateRange !== 'all') {
            const start = getStartOfDate(dateRange);
            result = result.filter(r => new Date(r.date) >= start);
        }

        // 2. Search (Order#, Customer, Items, Notes)
        if (searchTerm.trim()) {
            const q = searchTerm.toLowerCase();
            result = result.filter(r =>
                (r.id && r.id.toLowerCase().includes(q)) ||
                (r.orderNumber && r.orderNumber.toLowerCase().includes(q)) ||
                (r.customer?.name && r.customer.name.toLowerCase().includes(q)) ||
                (r.note && r.note.toLowerCase().includes(q)) ||
                (r.items?.some(i => (i.name || i.product?.name || '').toLowerCase().includes(q)))
            );
        }

        // 3. Type Filter
        if (filterType !== 'all') {
            result = result.filter(r => (r.type || 'receipt') === filterType);
        }

        // 4. Payment Filter
        if (filterPayment !== 'all') {
            result = result.filter(r => {
                const pm = r.paymentMethod || (r.payments?.[0]?.method) || 'cash';
                if (filterPayment === 'mixed') return r.payments?.length > 1;
                return pm === filterPayment;
            });
        }

        // 5. Amount Range
        const minAmt = parseFloat(amountMin) || 0;
        const maxAmt = parseFloat(amountMax) || Infinity;
        if (minAmt > 0 || maxAmt < Infinity) {
            result = result.filter(r => Math.abs(r.total || 0) >= minAmt && Math.abs(r.total || 0) <= maxAmt);
        }

        // 6. Sorting
        result.sort((a, b) => {
            let aVal, bVal;
            switch (sortKey) {
                case 'total': aVal = a.total || 0; bVal = b.total || 0; break;
                case 'items': aVal = a.items?.length || 0; bVal = b.items?.length || 0; break;
                case 'customer': aVal = a.customer?.name || ''; bVal = b.customer?.name || ''; break;
                default: aVal = a.timestamp || new Date(a.date).getTime(); bVal = b.timestamp || new Date(b.date).getTime();
            }
            if (typeof aVal === 'string') { aVal = aVal.toLowerCase(); bVal = bVal.toLowerCase(); }
            if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
            if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
            return 0;
        });

        return result;
    }, [receipts, searchTerm, filterType, filterPayment, dateRange, customDateStart, customDateEnd, amountMin, amountMax, sortKey, sortDir]);

    // Pagination
    const totalPages = Math.ceil(filteredReceipts.length / itemsPerPage);
    const paginatedReceipts = filteredReceipts.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    // --- Statistics ---
    const stats = React.useMemo(() => {
        const totalRev = filteredReceipts.reduce((sum, r) => sum + (r.total || 0), 0);
        const count = filteredReceipts.length;
        const avg = count > 0 ? totalRev / count : 0;
        return { totalRev, count, avg };
    }, [filteredReceipts]);

    // --- Actions ---
    const handleRefund = (receipt) => {
        if (!confirm("Biztosan sztornózni szeretnéd ezt a tételt? A készlet visszakerül a raktárba.")) return;

        const refundReceipt = {
            ...receipt,
            id: `refund_${Date.now()}`,
            type: 'refund',
            date: new Date().toISOString(),
            total: -receipt.total,
            items: receipt.items.map(i => ({ ...i, qty: -i.qty })),
            originalReceiptId: receipt.id,
            note: `Sztornó: ${receipt.orderNumber || receipt.id}`
        };
        setReceipts(prev => [refundReceipt, ...prev]);

        // Restore Stock
        if (setProducts && products) {
            setProducts(prevProducts => {
                const newProducts = [...prevProducts];
                receipt.items.forEach(item => {
                    const prodIndex = newProducts.findIndex(p => p.id === item.product.id);
                    if (prodIndex !== -1) {
                        const currentStock = newProducts[prodIndex].stock || 0;
                        newProducts[prodIndex] = {
                            ...newProducts[prodIndex],
                            stock: currentStock + item.qty,
                            updatedAt: Date.now()
                        };
                    }
                });
                return newProducts;
            });
        }
        alert("Sztornó sikeres! Készlet visszaállítva.");
    };

    // CSV Export
    const handleExportCSV = () => {
        const dataToExport = selectedIds.size > 0
            ? filteredReceipts.filter(r => selectedIds.has(r.id))
            : filteredReceipts;

        const headers = ['Dátum', 'Bizonylat', 'Típus', 'Vevő', 'Tételszám', 'Végösszeg', 'Fizetés', 'Megjegyzés'];
        const rows = dataToExport.map(r => [
            new Date(r.date).toLocaleString('hu-HU'),
            r.orderNumber || r.id,
            r.type === 'refund' ? 'Sztornó' : r.type === 'invoice' ? 'Számla' : 'Nyugta',
            r.customer?.name || '-',
            r.items?.length || 0,
            r.total || 0,
            r.paymentMethod || (r.payments?.map(p => p.method).join('+')) || 'cash',
            r.note || ''
        ]);

        const csv = [headers.join(';'), ...rows.map(row => row.join(';'))].join('\n');
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `dokumentumok_${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
    };

    // Save Note
    const handleSaveNote = () => {
        if (!selectedReceipt) return;
        setReceipts(prev => prev.map(r => r.id === selectedReceipt.id ? { ...r, note: noteText } : r));
        setSelectedReceipt(prev => ({ ...prev, note: noteText }));
        setEditingNote(false);
    };

    // Bulk Selection Toggle
    const toggleSelectAll = () => {
        if (selectedIds.size === paginatedReceipts.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(paginatedReceipts.map(r => r.id)));
        }
    };

    const toggleSelect = (id) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    // Sort Toggle
    const handleSort = (key) => {
        if (sortKey === key) {
            setSortDir(prev => prev === 'asc' ? 'desc' : 'asc');
        } else {
            setSortKey(key);
            setSortDir('desc');
        }
    };

    const formatMoney = (amount) => new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF', maximumFractionDigits: 0 }).format(amount);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md">
            <div className="bg-zinc-950 w-full max-w-[95vw] h-[90vh] rounded-2xl border border-zinc-800 shadow-2xl flex flex-col overflow-hidden animate-scale-up">

                {/* 1. Header & KPIs */}
                <div className="bg-zinc-900 border-b border-zinc-800 p-4">
                    <div className="flex justify-between items-center mb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400 text-xl">
                                📊
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-white leading-none">Dokumentum Központ</h2>
                                <p className="text-xs text-zinc-400 mt-1">Eladások, számlák és visszáruk kezelése</p>
                            </div>
                        </div>
                        <button onClick={onClose} className="h-8 w-8 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center text-zinc-400 hover:text-white transition">✕</button>
                    </div>

                    {/* KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-zinc-800/50 rounded-xl p-3 border border-zinc-700/50 flex items-center justify-between">
                            <div>
                                <div className="text-xs text-zinc-400 uppercase tracking-wider font-semibold">Összes Bevétel</div>
                                <div className="text-xl font-bold text-emerald-400">{formatMoney(stats.totalRev)}</div>
                            </div>
                            <div className="text-2xl opacity-20">💰</div>
                        </div>
                        <div className="bg-zinc-800/50 rounded-xl p-3 border border-zinc-700/50 flex items-center justify-between">
                            <div>
                                <div className="text-xs text-zinc-400 uppercase tracking-wider font-semibold">Tranzakciók</div>
                                <div className="text-xl font-bold text-blue-400">{stats.count} db</div>
                            </div>
                            <div className="text-2xl opacity-20">🧾</div>
                        </div>
                        <div className="bg-zinc-800/50 rounded-xl p-3 border border-zinc-700/50 flex items-center justify-between">
                            <div>
                                <div className="text-xs text-zinc-400 uppercase tracking-wider font-semibold">Átlagos Kosár</div>
                                <div className="text-xl font-bold text-purple-400">{formatMoney(stats.avg)}</div>
                            </div>
                            <div className="text-2xl opacity-20">🛒</div>
                        </div>
                    </div>
                </div>

                {/* 2. Toolbar & Filters */}
                <div className="p-3 border-b border-zinc-800 bg-zinc-900/50 flex flex-wrap gap-3 items-center">
                    <div className="relative flex-1 min-w-[200px]">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">🔍</span>
                        <input
                            type="text"
                            placeholder="Keresés (Bizonylatszám, Vevő)..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg pl-9 pr-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-emerald-500 transition"
                        />
                    </div>

                    <select
                        value={dateRange}
                        onChange={e => setDateRange(e.target.value)}
                        className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-300 focus:outline-none hover:bg-zinc-900 cursor-pointer"
                    >
                        <option value="all">📅 Minden</option>
                        <option value="today">Ma</option>
                        <option value="week">E hét</option>
                        <option value="month">E hónap</option>
                        <option value="custom">📆 Egyéni...</option>
                    </select>

                    <select
                        value={filterType}
                        onChange={e => setFilterType(e.target.value)}
                        className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-300 focus:outline-none hover:bg-zinc-900 cursor-pointer"
                    >
                        <option value="all">📂 Típus</option>
                        <option value="receipt">Nyugta</option>
                        <option value="invoice">Számla</option>
                        <option value="refund">Sztornó</option>
                    </select>

                    <select
                        value={filterPayment}
                        onChange={e => setFilterPayment(e.target.value)}
                        className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-300 focus:outline-none hover:bg-zinc-900 cursor-pointer"
                    >
                        <option value="all">💳 Fizetés</option>
                        <option value="cash">Készpénz</option>
                        <option value="card">Kártya</option>
                        <option value="transfer">Utalás</option>
                        <option value="mixed">Vegyes</option>
                    </select>

                    {dateRange === 'custom' && (
                        <div className="flex items-center gap-2">
                            <input type="date" value={customDateStart} onChange={e => setCustomDateStart(e.target.value)} className="bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1.5 text-sm text-zinc-300" />
                            <span className="text-zinc-500">-</span>
                            <input type="date" value={customDateEnd} onChange={e => setCustomDateEnd(e.target.value)} className="bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1.5 text-sm text-zinc-300" />
                        </div>
                    )}

                    <div className="ml-auto flex gap-2">
                        <button
                            onClick={handleExportCSV}
                            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg text-sm font-medium border border-emerald-500/20 transition"
                        >
                            📊 CSV Export {selectedIds.size > 0 && `(${selectedIds.size})`}
                        </button>
                    </div>
                </div>

                {/* 3. Split Layout */}
                <div className="flex-1 flex overflow-hidden">
                    {/* Left: List */}
                    <div className="w-1/3 min-w-[320px] border-r border-zinc-800 flex flex-col bg-zinc-900/20">
                        {/* List Header with Sort */}
                        <div className="flex items-center gap-2 px-3 py-2 border-b border-zinc-800 bg-zinc-900/50 text-xs text-zinc-500">
                            <input
                                type="checkbox"
                                checked={selectedIds.size === paginatedReceipts.length && paginatedReceipts.length > 0}
                                onChange={toggleSelectAll}
                                className="accent-emerald-500 w-4 h-4"
                            />
                            <button onClick={() => handleSort('date')} className={`flex-1 text-left hover:text-zinc-300 ${sortKey === 'date' ? 'text-emerald-400' : ''}`}>
                                Dátum {sortKey === 'date' && (sortDir === 'asc' ? '▲' : '▼')}
                            </button>
                            <button onClick={() => handleSort('total')} className={`w-20 text-right hover:text-zinc-300 ${sortKey === 'total' ? 'text-emerald-400' : ''}`}>
                                Összeg {sortKey === 'total' && (sortDir === 'asc' ? '▲' : '▼')}
                            </button>
                        </div>

                        <div className="overflow-y-auto flex-1 p-2 space-y-2">
                            {paginatedReceipts.length === 0 ? (
                                <div className="flex flex-col items-center justify-center p-8 text-zinc-500">
                                    <div className="text-5xl mb-3 opacity-30">📭</div>
                                    <p>Nincs találat a szűrésre</p>
                                </div>
                            ) : (
                                paginatedReceipts.map(r => {
                                    const isSelected = selectedReceipt?.id === r.id;
                                    const isChecked = selectedIds.has(r.id);
                                    const isRefund = r.type === 'refund';
                                    return (
                                        <div
                                            key={r.id}
                                            onClick={() => { setSelectedReceipt(r); setNoteText(r.note || ''); setEditingNote(false); }}
                                            className={`p-3 rounded-xl cursor-pointer border transition-all duration-200 ${isSelected
                                                ? 'bg-emerald-500/10 border-emerald-500/50 shadow-lg shadow-emerald-900/20'
                                                : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-800'
                                                }`}
                                        >
                                            <div className="flex items-start gap-2 mb-1">
                                                <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onClick={e => e.stopPropagation()}
                                                    onChange={() => toggleSelect(r.id)}
                                                    className="accent-emerald-500 mt-0.5"
                                                />
                                                <div className="flex-1">
                                                    <div className="flex justify-between items-start mb-1">
                                                        <span className={`text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded ${isRefund ? 'bg-red-500/20 text-red-400' :
                                                            r.type === 'invoice' ? 'bg-amber-500/20 text-amber-400' : 'bg-zinc-700 text-zinc-300'
                                                            }`}>
                                                            {isRefund ? 'SZTORNÓ' : r.type === 'invoice' ? 'SZÁMLA' : 'NYUGTA'}
                                                        </span>
                                                        <span className="text-[10px] text-zinc-500 font-mono">
                                                            {new Date(r.date).toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' })} {new Date(r.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                    </div>
                                                    <div className="font-bold text-zinc-200 truncate mb-0.5">
                                                        {r.orderNumber || r.id}
                                                    </div>
                                                    <div className="flex justify-between items-center">
                                                        <span className="text-xs text-zinc-500 truncate max-w-[60%]">
                                                            {r.customer?.name || `${r.items?.length || 0} tétel`}
                                                        </span>
                                                        <span className={`font-mono font-bold ${isRefund ? 'text-red-400' : 'text-emerald-400'}`}>
                                                            {formatMoney(r.total)}
                                                        </span>
                                                    </div>
                                                    {r.note && <div className="text-[10px] text-amber-400/70 mt-1 truncate">📝 {r.note}</div>}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        {/* Pagination Footer */}
                        <div className="p-2 border-t border-zinc-800 bg-zinc-900 flex items-center justify-between text-xs text-zinc-500">
                            <span>{filteredReceipts.length} bizonylat</span>
                            {totalPages > 1 && (
                                <div className="flex items-center gap-2">
                                    <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30">◀</button>
                                    <span>{currentPage} / {totalPages}</span>
                                    <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30">▶</button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Preview */}
                    <div className="flex-1 bg-zinc-950 flex flex-col relative">
                        {selectedReceipt ? (
                            <>
                                {/* Preview Header */}
                                <div className="h-16 border-b border-zinc-800 flex items-center justify-between px-6 bg-zinc-900/30">
                                    <div>
                                        <h3 className="font-bold text-lg text-white">{selectedReceipt.orderNumber || "Bizonylat"}</h3>
                                        <p className="text-xs text-zinc-400">
                                            {new Date(selectedReceipt.date).toLocaleString('hu-HU')} • {selectedReceipt.type === 'refund' ? 'Sztornó' : selectedReceipt.type === 'invoice' ? 'Számla' : 'Nyugta'}
                                        </p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => onPrint(selectedReceipt)}
                                            className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-sm font-medium transition"
                                        >
                                            🖨️ Újranyomtatás
                                        </button>
                                        {selectedReceipt.type !== 'refund' && (
                                            <button
                                                onClick={() => handleRefund(selectedReceipt)}
                                                className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-lg text-sm font-medium border border-red-500/20 transition"
                                            >
                                                ↩️ Sztornó
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Two Column Content */}
                                <div className="flex-1 overflow-y-auto flex">
                                    {/* Left: Metadata & Notes */}
                                    <div className="w-72 border-r border-zinc-800 p-4 space-y-4 bg-zinc-900/20">
                                        {/* Customer */}
                                        <div className="bg-zinc-800/50 rounded-lg p-3">
                                            <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Vevő</div>
                                            <div className="text-zinc-200">{selectedReceipt.customer?.name || 'Névtelen vásárló'}</div>
                                            {selectedReceipt.customer?.phone && <div className="text-xs text-zinc-400 mt-0.5">📞 {selectedReceipt.customer.phone}</div>}
                                        </div>

                                        {/* Payment */}
                                        <div className="bg-zinc-800/50 rounded-lg p-3">
                                            <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Fizetés</div>
                                            {selectedReceipt.payments?.length > 0 ? (
                                                selectedReceipt.payments.map((p, i) => (
                                                    <div key={i} className="flex justify-between text-sm text-zinc-300">
                                                        <span>{p.method === 'cash' ? '💵 Készpénz' : p.method === 'card' ? '💳 Kártya' : '🏦 Utalás'}</span>
                                                        <span>{formatMoney(p.amount)}</span>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="text-zinc-300">{selectedReceipt.paymentMethod === 'card' ? '💳 Kártya' : selectedReceipt.paymentMethod === 'transfer' ? '🏦 Utalás' : '💵 Készpénz'}</div>
                                            )}
                                        </div>

                                        {/* Amounts */}
                                        <div className="bg-zinc-800/50 rounded-lg p-3 space-y-2">
                                            <div className="flex justify-between text-xs text-zinc-400">
                                                <span>Nettó</span>
                                                <span>{formatMoney(Math.round(selectedReceipt.total / 1.27))}</span>
                                            </div>
                                            <div className="flex justify-between text-xs text-zinc-400">
                                                <span>ÁFA (27%)</span>
                                                <span>{formatMoney(selectedReceipt.total - Math.round(selectedReceipt.total / 1.27))}</span>
                                            </div>
                                            <div className="border-t border-zinc-700/50 pt-2 flex justify-between font-bold text-emerald-400">
                                                <span>Összesen</span>
                                                <span>{formatMoney(selectedReceipt.total)}</span>
                                            </div>
                                        </div>

                                        {/* Notes Editable */}
                                        <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg p-3">
                                            <div className="flex justify-between items-center mb-1">
                                                <div className="text-xs text-amber-500 font-bold uppercase">Megjegyzés</div>
                                                {!editingNote && (
                                                    <button onClick={() => setEditingNote(true)} className="text-[10px] text-zinc-400 hover:text-white">✏️ Szerkeszt</button>
                                                )}
                                            </div>
                                            {editingNote ? (
                                                <div className="space-y-2">
                                                    <textarea
                                                        value={noteText}
                                                        onChange={e => setNoteText(e.target.value)}
                                                        className="w-full bg-zinc-950 border border-amber-500/30 rounded p-2 text-xs text-white"
                                                        rows={3}
                                                    />
                                                    <div className="flex gap-2">
                                                        <button onClick={handleSaveNote} className="px-2 py-1 bg-emerald-600 text-white text-xs rounded">Mentés</button>
                                                        <button onClick={() => setEditingNote(false)} className="px-2 py-1 bg-zinc-700 text-zinc-300 text-xs rounded">Mégse</button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="text-xs text-zinc-300 italic">{selectedReceipt.note || "Nincs megjegyzés."}</div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Right: Items List */}
                                    <div className="flex-1 p-6">
                                        <h4 className="text-sm font-bold text-zinc-400 uppercase tracking-widest mb-4">Tételek</h4>
                                        <table className="w-full text-left border-collapse">
                                            <thead className="text-[10px] uppercase text-zinc-500 border-b border-zinc-800">
                                                <tr>
                                                    <th className="py-2 text-left">Termék</th>
                                                    <th className="py-2 text-center">ÁFA</th>
                                                    <th className="py-2 text-right">Menny.</th>
                                                    <th className="py-2 text-right">Egységár</th>
                                                    <th className="py-2 text-right">Összeg</th>
                                                </tr>
                                            </thead>
                                            <tbody className="text-sm text-zinc-300">
                                                {selectedReceipt.items?.map((item, idx) => (
                                                    <tr key={idx} className="border-b border-zinc-800/50 hover:bg-zinc-900/50">
                                                        <td className="py-3 pr-2">
                                                            <div className="font-medium text-white">{item.name || item.product?.name}</div>
                                                            <div className="text-xs text-zinc-500 font-mono">{item.sku || item.product?.sku}</div>
                                                        </td>
                                                        <td className="py-3 text-center text-zinc-500 text-xs">27%</td>
                                                        <td className="py-3 text-right font-mono text-zinc-400">{item.qty} {item.unit || 'db'}</td>
                                                        <td className="py-3 text-right font-mono text-zinc-500">{formatMoney(item.price)}</td>
                                                        <td className="py-3 text-right font-mono font-bold text-zinc-300">{formatMoney(item.price * item.qty)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full text-zinc-600">
                                <div className="text-6xl mb-4 opacity-50">🧾</div>
                                <p>Válassz egy bizonylatot a bal oldali listából</p>
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
}

// 🧾 NATIVE RECEIPT PREVIEW & PRINT COMPONENT (DYNAMIC SECTIONS)
function ReceiptPreview({ settings, items, total, discount, cashier, date, orderNumber }) {
    // Merge provided settings with defaults if sections are missing
    const s = settings?.sections ? settings : { sections: DEFAULT_RECEIPT_SECTIONS, fontScale: settings?.fontScale || 1 };

    // Global Style
    const globalStyle = {
        fontFamily: "'Courier New', monospace",
        width: '100%',
        maxWidth: '80mm',
        backgroundColor: 'white',
        color: 'black',
        padding: '10px',
        fontSize: `${12 * s.fontScale}px`,
        lineHeight: 1.2
    };

    // Helper to render section style
    const getSectionStyle = (sectionStyle) => {
        return {
            textAlign: sectionStyle?.align || 'left',
            fontWeight: sectionStyle?.bold ? 'bold' : 'normal',
            fontSize: sectionStyle?.size === 'large' ? '1.5em' : '1em',
            marginBottom: '5px'
        };
    };

    // Helper: Substitute Variables
    const processContent = (content) => {
        if (!content) return "";
        let text = content;
        const now = date ? new Date(date) : new Date();
        const vars = {
            '{datum}': now.toLocaleDateString('hu-HU'),
            '{ido}': now.toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' }),
            '{vevo_nev}': "Mintavásárló Márton", // Mock or Real
            '{penztaros}': cashier || "Ismeretlen",
            '{vegosszeg}': Math.round(total || 0).toLocaleString() + " Ft",
            '{bizonylatszam}': orderNumber || "POS-00000",
            '{cegnev}': "GAZDA PRO GAZDABOLT", // Fallback if no header text
            '{vevo_pont}': "125"
        };
        for (const [key, val] of Object.entries(vars)) {
            text = text.replace(new RegExp(key, 'g'), val);
        }
        return text;
    };

    return (
        <div id="receipt-preview-content" style={globalStyle}>
            {s.sections.map((section, idx) => {
                if (section.isVisible === false) return null;

                switch (section.type) {
                    case 'header':
                        return (
                            <div key={idx} style={{ ...getSectionStyle(section.style), marginBottom: '10px' }}>
                                {section.logo && (
                                    <div style={{ textAlign: 'center', marginBottom: '5px' }}>
                                        <img src={section.logo} alt="Logo" style={{ maxWidth: '60%', maxHeight: '80px' }} />
                                    </div>
                                )}
                                <div style={{ whiteSpace: 'pre-wrap' }}>{processContent(section.content)}</div>
                            </div>
                        );

                    case 'text':
                        return (
                            <div key={idx} style={{ ...getSectionStyle(section.style), whiteSpace: 'pre-wrap' }}>
                                {processContent(section.content)}
                            </div>
                        );

                    case 'meta':
                        return (
                            <div key={idx} style={{ ...getSectionStyle(section.style), borderBottom: '1px dashed black', paddingBottom: '5px' }}>
                                <div>Dátum: {date || new Date().toLocaleString('hu-HU')}</div>
                                <div>Kasszás: {cashier || "Ismeretlen"}</div>
                                {orderNumber && <div>Bizonylat: {orderNumber}</div>}
                            </div>
                        );

                    case 'customer':
                        return (
                            <div key={idx} style={{ ...getSectionStyle(section.style), paddingBottom: '5px', borderBottom: '1px dashed black' }}>
                                <div style={{ fontWeight: 'bold' }}>Vevő: Mintavásárló Márton</div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9em' }}>
                                    <span></span>
                                    <div style={{ textAlign: 'right' }}>
                                        <div>Szerzett: +15</div>
                                        <div>Egyenleg: 125 pont</div>
                                    </div>
                                </div>
                            </div>
                        );

                    case 'divider':
                        return (
                            <div key={idx} style={{ borderBottom: section.style?.type === 'double' ? '3px double black' : '1px dashed black', margin: '5px 0' }}></div>
                        );

                    case 'items':
                        return (
                            <div key={idx} style={getSectionStyle(section.style)}>
                                {(items && items.length > 0) ? items.map((item, i) => {
                                    const name = item.product?.name || item.name || 'Termék';
                                    const price = item.product?.price || item.price || 0;
                                    const unit = item.product?.unit || item.unit || 'db';
                                    return (
                                        <div key={i} style={{ marginBottom: '5px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <div style={{ flex: 1 }}>{name}</div>
                                                <div style={{ fontWeight: 'bold' }}>{Math.round(item.qty * price).toLocaleString()}</div>
                                            </div>
                                            <div style={{ fontSize: '0.85em', color: '#666' }}>
                                                {item.qty} {unit} x {Math.round(price).toLocaleString()}
                                            </div>
                                        </div>
                                    );
                                }) : (
                                    <div style={{ fontStyle: 'italic', textAlign: 'center', color: '#999' }}>
                                        {section.labels?.emptyLabel || "(Nincs tétel)"}
                                    </div>
                                )}
                            </div>
                        );

                    case 'totals':
                        const l = section.labels || {};
                        return (
                            <div key={idx} style={getSectionStyle(section.style)}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: section.style?.largeTotal ? '1.5em' : '1.2em' }}>
                                    <span>{l.totalLabel || "ÖSSZESEN:"}</span>
                                    <span>{Math.round(total || 0).toLocaleString()} Ft</span>
                                </div>
                                {/* Mock breakdown for preview */}
                                <div style={{ fontSize: '0.9em', marginTop: '5px', color: '#444' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span>{l.receivedLabel || "Kapott:"}</span><span>{Math.round(total || 0).toLocaleString()} Ft</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                                        <span>{l.changeLabel || "Visszajáró:"}</span><span>0 Ft</span>
                                    </div>
                                </div>
                            </div>
                        );

                    case 'tax':
                        const tl = section.labels || {};
                        return (
                            <div key={idx} style={{ ...getSectionStyle(section.style), fontSize: '0.9em' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span>{tl.netLabel || "Nettó:"}</span><span>{Math.round((total || 0) * 0.7874).toLocaleString()}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span>{tl.vatLabel || "ÁFA (27%):"}</span><span>{Math.round((total || 0) * 0.2126).toLocaleString()}</span>
                                </div>
                            </div>
                        );

                    case 'barcode':
                        return (
                            <div key={idx} style={{ textAlign: 'center', marginTop: '5px' }}>
                                <div style={{ height: '30px', background: 'repeating-linear-gradient(90deg, black, black 2px, white 2px, white 4px)' }}></div>
                                <div style={{ fontSize: '10px' }}>{orderNumber || "1234567890"}</div>
                            </div>
                        );

                    case 'qrcode':
                        return (
                            <div key={idx} style={{ textAlign: 'center', marginTop: '10px' }}>
                                {/* Mock QR Code */}
                                <div style={{ width: '80px', height: '80px', background: 'white', border: '4px solid black', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <div style={{ width: '60px', height: '60px', background: 'repeating-conic-gradient(#000 0% 25%, transparent 0% 50%) 50% / 10px 10px' }}></div>
                                </div>
                                <div style={{ fontSize: '10px', marginTop: '2px' }}>{processContent(section.content)}</div>
                            </div>
                        );

                    default:
                        return null;
                }
            })}
        </div>
    );
}

// 🎨 RECEIPT EDITOR MODAL (SYSTEM 3.0 PRO - DYNAMIC)
function ReceiptDesignModal({ isOpen, onClose, settings, onSave }) {
    if (!isOpen) return null;

    // Use migrated settings or default sections if sections are missing
    const [localSettings, setLocalSettings] = React.useState(() => {
        // Ensure each section has a unique ID if not present (migration)
        const initialSections = settings?.sections || [
            { id: 'header-112233', type: 'header', label: 'Fejléc', content: "AGRO-COLORS Kft.\nTÁRNOKI GAZDABOLT\n2461 Tárnok\nEgyenlőség u.13.\nAdószám: 12345678-2-13", logo: null },
            { id: 'meta-info', type: 'text', label: 'Nyugta Infó', content: "Nyugtaszám: {bizonylatszam}\n{datum} {ido}\nKasszás: {penztaros}" },
            { id: 'items-112233', type: 'items', label: 'Tételek', labels: { countLabel: 'Tételek száma:', emptyLabel: '(Nincs tétel)' }, style: {} },
            { id: 'divider-items', type: 'divider', label: 'Elválasztó', style: { type: 'dashed' } },
            { id: 'tax-112233', type: 'tax', label: 'Adó (Részlet)', labels: { netLabel: 'Részösszeg:', vatLabel: 'Adókulcs 27%:' }, style: { bold: false, fontSize: 'normal' } },
            { id: 'totals-112233', type: 'totals', label: 'Végösszeg', labels: { totalLabel: 'Összesen:', roundedLabel: 'Kerekítve:', receivedLabel: 'Fizetett összeg:', changeLabel: 'Visszajáró:' }, style: { largeTotal: true } },
            { id: 'barcode-112233', type: 'barcode', label: 'Vonalkód', content: "{bizonylatszam}" },
            { id: 'footer-112233', type: 'text', label: 'Lábléc', content: "NEM ADÓÜGYI BIZONYLAT\nKÖSZÖNJÜK A VÁSÁRLÁST", style: { alignment: 'center' } }
        ];
        const sectionsWithIds = initialSections.map(s => ({ ...s, id: s.id || Math.random().toString(36).substr(2, 9) }));
        return {
            sections: sectionsWithIds,
            fontScale: settings?.fontScale || 1
        };
    });

    const [selectedSectionId, setSelectedSectionId] = React.useState(localSettings.sections[0]?.id);

    // Mock Items for Preview
    const mockItems = [
        { product: { name: "Kalapács (Pro)", price: 3500 }, qty: 1 },
        { product: { name: "Szög 100-as (kg)", price: 850 }, qty: 2.5 },
        { product: { name: "Mérőszalag 5m", price: 1200 }, qty: 1 }
    ];
    const mockTotal = 6775;

    // --- Actions ---
    const addSection = (type) => {
        const newSection = {
            id: Math.random().toString(36).substr(2, 9),
            type: type,
            isVisible: true,
            label: type === 'text' ? 'Új Szöveg' : type === 'divider' ? 'Elválasztó' : type === 'qrcode' ? 'QR Kód' : type.charAt(0).toUpperCase() + type.slice(1),
            content: type === 'text' ? 'Minta szöveg' : type === 'qrcode' ? 'https://gazda-pos.hu' : '',
            style: { align: 'left', bold: false, size: 'normal' }
        };
        const newSections = [...localSettings.sections, newSection];
        setLocalSettings({ ...localSettings, sections: newSections });
        setSelectedSectionId(newSection.id);
    };

    const removeSection = (id) => {
        setLocalSettings(prev => ({
            ...prev,
            sections: prev.sections.filter(s => s.id !== id)
        }));
        if (selectedSectionId === id) setSelectedSectionId(null);
    };

    const moveSection = (index, direction) => {
        const newSections = [...localSettings.sections];
        if (direction === -1 && index > 0) {
            [newSections[index], newSections[index - 1]] = [newSections[index - 1], newSections[index]];
        } else if (direction === 1 && index < newSections.length - 1) {
            [newSections[index], newSections[index + 1]] = [newSections[index + 1], newSections[index]];
        }
        setLocalSettings({ ...localSettings, sections: newSections });
    };

    const updateSection = (id, field, value) => {
        setLocalSettings(prev => ({
            ...prev,
            sections: prev.sections.map(s => s.id === id ? { ...s, [field]: value } : s)
        }));
    };

    const updateSectionStyle = (id, styleField, value) => {
        setLocalSettings(prev => ({
            ...prev,
            sections: prev.sections.map(s => s.id === id ? {
                ...s,
                style: { ...(s.style || {}), [styleField]: value }
            } : s)
        }));
    };

    const handleLogoUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onloadend = () => {
            updateSection(selectedSectionId, 'logo', reader.result);
        };
        reader.readAsDataURL(file);
    };

    const insertVariable = (variable) => {
        const activeSection = localSettings.sections.find(s => s.id === selectedSectionId);
        if (activeSection && (activeSection.type === 'text' || activeSection.type === 'header' || activeSection.type === 'qrcode')) {
            const newContent = (activeSection.content || '') + variable;
            updateSection(selectedSectionId, 'content', newContent);
        }
    };

    const activeSection = localSettings.sections.find(s => s.id === selectedSectionId);

    // Available section types to add
    const sectionTypes = [
        { type: 'text', icon: '📝', label: 'Szöveg' },
        { type: 'divider', icon: '➖', label: 'Elválasztó' },
        { type: 'items', icon: '🧾', label: 'Tételek' },
        { type: 'totals', icon: '💰', label: 'Végösszeg' },
        { type: 'tax', icon: '📊', label: 'Adóinfó' },
        { type: 'barcode', icon: '🖊️', label: 'Vonalkód' },
        { type: 'qrcode', icon: '📱', label: 'QR Kód' },
        { type: 'header', icon: '🏠', label: 'Fejléc' },
        { type: 'meta', icon: 'ℹ️', label: 'Infó' },
        { type: 'customer', icon: '👤', label: 'Vevő' }
    ];

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />
            <div className="relative bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl w-full max-w-7xl h-[90vh] flex overflow-hidden animate-scale-in">

                {/* COL 1: STRUCTURE EDITOR */}
                <div className="w-1/4 bg-zinc-950 border-r border-zinc-800 flex flex-col">
                    <div className="p-4 border-b border-zinc-800">
                        <h2 className="text-xl font-bold text-zinc-100 flex items-center gap-2">🧾 Felépítés</h2>
                        <p className="text-xs text-zinc-500 mt-1">Szerkesztéshez kattints a listában!</p>
                    </div>

                    {/* Items List */}
                    <div className="flex-1 overflow-y-auto p-2 space-y-2">
                        {localSettings.sections.map((section, idx) => (
                            <div
                                key={section.id}
                                onClick={() => setSelectedSectionId(section.id)}
                                className={`group flex items-center gap-3 p-3 rounded-xl transition cursor-pointer border ${selectedSectionId === section.id ? 'bg-zinc-800 border-emerald-500/50' : 'bg-transparent border-transparent hover:bg-zinc-900 border-zinc-800'}`}
                            >
                                <div className="text-zinc-500 font-mono text-xs w-6 text-center">{idx + 1}</div>
                                <div className="flex-1">
                                    <div className={`font-medium text-sm ${selectedSectionId === section.id ? 'text-emerald-400' : 'text-zinc-300'}`}>
                                        {section.label || section.type}
                                    </div>
                                    <div className="text-[10px] text-zinc-600 uppercase tracking-widest">{section.type}</div>
                                </div>
                                <div className="flex items-center gap-1 opacity-100 transition-opacity">
                                    {/* Move Buttons */}
                                    <div className="flex flex-col gap-0.5">
                                        <button onClick={(e) => { e.stopPropagation(); moveSection(idx, -1); }} disabled={idx === 0} className="w-5 h-5 flex items-center justify-center bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-400 disabled:opacity-30 text-[10px]">▲</button>
                                        <button onClick={(e) => { e.stopPropagation(); moveSection(idx, 1); }} disabled={idx === localSettings.sections.length - 1} className="w-5 h-5 flex items-center justify-center bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-400 disabled:opacity-30 text-[10px]">▼</button>
                                    </div>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); removeSection(section.id); }}
                                        className="w-8 h-8 flex items-center justify-center hover:bg-red-900/30 text-zinc-600 hover:text-red-400 rounded-lg transition ml-1"
                                        title="Törlés"
                                    >
                                        🗑️
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* COL 2: TOOLBOX & PROPERTIES */}
                <div className="w-1/4 bg-zinc-900 border-r border-zinc-800 flex flex-col">
                    {/* Toolbox: Add Sections */}
                    <div className="p-4 border-b border-zinc-800 bg-zinc-900/50">
                        <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">Új elem hozzáadása</h3>
                        <div className="grid grid-cols-4 gap-2">
                            {sectionTypes.map(t => (
                                <button
                                    key={t.type}
                                    onClick={() => addSection(t.type)}
                                    className="flex flex-col items-center justify-center p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 hover:text-emerald-400 border border-zinc-700 transition gap-1"
                                    title={t.label}
                                >
                                    <span className="text-xl">{t.icon}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Toolbox: Defaults RESET */}
                    <div className="p-4 border-b border-zinc-800 bg-zinc-900/50">
                        <button
                            onClick={() => {
                                if (confirm('Biztosan visszaállítod az alapértelmezett "AGRO-COLORS" sablont? A jelenlegi módosítások elvesznek.')) {
                                    setLocalSettings({
                                        sections: [
                                            { id: 'header-112233', type: 'header', label: 'Fejléc', content: "AGRO-COLORS Kft.\nTÁRNOKI GAZDABOLT\n2461 Tárnok\nEgyenlőség u.13.\nAdószám: 12345678-2-13", logo: null },
                                            { id: 'meta-info', type: 'text', label: 'Nyugta Infó', content: "Nyugtaszám: {bizonylatszam}\n{datum} {ido}\nKasszás: {penztaros}" },
                                            { id: 'items-112233', type: 'items', label: 'Tételek', labels: { countLabel: 'Tételek száma:', emptyLabel: '(Nincs tétel)' }, style: {} },
                                            { id: 'divider-items', type: 'divider', label: 'Elválasztó', style: { type: 'dashed' } },
                                            { id: 'tax-112233', type: 'tax', label: 'Adó (Részlet)', labels: { netLabel: 'Részösszeg:', vatLabel: 'Adókulcs 27%:' }, style: { bold: false, fontSize: 'normal' } },
                                            { id: 'totals-112233', type: 'totals', label: 'Végösszeg', labels: { totalLabel: 'Összesen:', roundedLabel: 'Kerekítve:', receivedLabel: 'Fizetett összeg:', changeLabel: 'Visszajáró:' }, style: { largeTotal: true } },
                                            { id: 'barcode-112233', type: 'barcode', label: 'Vonalkód', content: "{bizonylatszam}" },
                                            { id: 'footer-112233', type: 'text', label: 'Lábléc', content: "NEM ADÓÜGYI BIZONYLAT\nKÖSZÖNJÜK A VÁSÁRLÁST", style: { alignment: 'center' } }
                                        ],
                                        fontScale: 1
                                    });
                                }
                            }}
                            className="w-full py-2 bg-zinc-800 hover:bg-red-900/20 hover:text-red-400 text-zinc-400 border border-zinc-700 rounded-lg text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-2"
                        >
                            <span>🔄</span> Alaphelyzet betöltése
                        </button>
                    </div>

                    {/* Properties Editor */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-6">
                        {activeSection ? (
                            <>
                                <div className="pb-4 border-b border-zinc-800">
                                    <label className="block text-xs font-bold text-zinc-500 mb-1">CÍMKE (Szerkesztőben látszik)</label>
                                    <input
                                        value={activeSection.label || ''}
                                        onChange={(e) => updateSection(activeSection.id, 'label', e.target.value)}
                                        className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-sm text-zinc-300 focus:border-emerald-500/50 outline-none"
                                    />
                                </div>

                                {/* Logo Upload for Header */}
                                {activeSection.type === 'header' && (
                                    <div className="p-4 bg-zinc-800/50 rounded-xl border border-zinc-700">
                                        <h3 className="font-semibold text-emerald-400 mb-3 text-sm">🖼️ Logó</h3>
                                        <div className="flex items-center gap-4">
                                            {activeSection.logo ? (
                                                <img src={activeSection.logo} className="h-16 w-16 object-contain bg-white rounded-lg p-1" />
                                            ) : (
                                                <div className="h-16 w-16 bg-zinc-700 rounded-lg flex items-center justify-center text-2xl">📷</div>
                                            )}
                                            <div>
                                                <label className="px-3 py-2 bg-zinc-700 hover:bg-zinc-600 rounded-lg cursor-pointer text-xs font-medium transition inline-block">
                                                    Csere
                                                    <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                                                </label>
                                                {activeSection.logo && (
                                                    <button onClick={() => updateSection(activeSection.id, 'logo', null)} className="ml-2 text-xs text-red-400 hover:underline">Törlés</button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Text Content Editor */}
                                {(activeSection.type === 'text' || activeSection.type === 'header' || activeSection.type === 'qrcode') && (
                                    <div className="space-y-2">
                                        <div className="flex justify-between items-center">
                                            <label className="block text-xs font-bold text-zinc-400">TARTALOM</label>
                                            <div className="text-[10px] text-emerald-400">Változók használhatóak</div>
                                        </div>
                                        <textarea
                                            value={activeSection.content || ''}
                                            onChange={(e) => updateSection(activeSection.id, 'content', e.target.value)}
                                            rows={5}
                                            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg p-3 text-sm text-zinc-200"
                                            placeholder="Írj ide..."
                                        />
                                        {/* Variable Helpers */}
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {['{datum}', '{ido}', '{vevo_nev}', '{vegosszeg}', '{penztaros}', '{bizonylatszam}', '{cegnev}'].map(v => (
                                                <button
                                                    key={v}
                                                    onClick={() => insertVariable(v)}
                                                    className="px-2 py-1 bg-zinc-800 hover:bg-emerald-900/30 hover:text-emerald-400 text-[10px] rounded border border-zinc-700 text-zinc-400 transition"
                                                >
                                                    {v}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* TOTALS LABELS EDITOR */}
                                {activeSection.type === 'totals' && (
                                    <div className="space-y-3 bg-zinc-800/30 p-3 rounded-lg border border-zinc-800">
                                        <h4 className="text-xs font-bold text-zinc-400 uppercase">Szövegek testreszabása</h4>
                                        {[
                                            { id: 'totalLabel', label: 'Végösszeg', def: 'ÖSSZESEN:' },
                                            { id: 'roundedLabel', label: 'Kerekítés', def: 'Kerekítve:' },
                                            { id: 'cashLabel', label: 'Készpénz', def: 'Készpénz:' },
                                            { id: 'cardLabel', label: 'Bankkártya', def: 'Kártya:' },
                                            { id: 'receivedLabel', label: 'Kapott', def: 'Kapott:' },
                                            { id: 'changeLabel', label: 'Visszajáró', def: 'Visszajáró:' }
                                        ].map(field => (
                                            <div key={field.id}>
                                                <label className="text-[10px] text-zinc-500">{field.label}</label>
                                                <input
                                                    value={activeSection.labels?.[field.id] || field.def}
                                                    onChange={(e) => {
                                                        const newLabels = { ...(activeSection.labels || {}), [field.id]: e.target.value };
                                                        updateSection(activeSection.id, 'labels', newLabels);
                                                    }}
                                                    className="w-full bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200"
                                                />
                                            </div>
                                        ))}

                                        {/* Special Style for Totals */}
                                        <div className="pt-2 border-t border-zinc-700/50">
                                            <label className="flex items-center gap-2 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={activeSection.style?.largeTotal || false}
                                                    onChange={(e) => updateSectionStyle(activeSection.id, 'largeTotal', e.target.checked)}
                                                    className="w-4 h-4 rounded border-zinc-600 bg-zinc-900 text-emerald-500"
                                                />
                                                <span className="text-zinc-300 text-xs font-bold">Nagy Végösszeg (Dupla méret)</span>
                                            </label>
                                        </div>
                                    </div>
                                )}

                                {/* TAX LABELS EDITOR */}
                                {activeSection.type === 'tax' && (
                                    <div className="space-y-3 bg-zinc-800/30 p-3 rounded-lg border border-zinc-800">
                                        <h4 className="text-xs font-bold text-zinc-400 uppercase">Szövegek testreszabása</h4>
                                        {[
                                            { id: 'netLabel', label: 'Nettó', def: 'Nettó:' },
                                            { id: 'vatLabel', label: 'ÁFA', def: 'ÁFA (27%):' },
                                        ].map(field => (
                                            <div key={field.id}>
                                                <label className="text-[10px] text-zinc-500">{field.label}</label>
                                                <input
                                                    value={activeSection.labels?.[field.id] || field.def}
                                                    onChange={(e) => {
                                                        const newLabels = { ...(activeSection.labels || {}), [field.id]: e.target.value };
                                                        updateSection(activeSection.id, 'labels', newLabels);
                                                    }}
                                                    className="w-full bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* ITEMS LABELS EDITOR */}
                                {activeSection.type === 'items' && (
                                    <div className="space-y-3 bg-zinc-800/30 p-3 rounded-lg border border-zinc-800">
                                        <h4 className="text-xs font-bold text-zinc-400 uppercase">Szövegek testreszabása</h4>
                                        {[
                                            { id: 'discountLabel', label: 'Kedvezmény', def: '(Kedvezmény: -{amount})' },
                                            { id: 'emptyLabel', label: 'Üres kosár', def: '(Nincs tétel)' },
                                            { id: 'countLabel', label: 'Darabszám', def: 'Tételek száma:' }
                                        ].map(field => (
                                            <div key={field.id}>
                                                <label className="text-[10px] text-zinc-500">{field.label}</label>
                                                <input
                                                    value={activeSection.labels?.[field.id] || field.def}
                                                    onChange={(e) => {
                                                        const newLabels = { ...(activeSection.labels || {}), [field.id]: e.target.value };
                                                        updateSection(activeSection.id, 'labels', newLabels);
                                                    }}
                                                    className="w-full bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Style Options */}
                                <div className="space-y-4 pt-4 border-t border-zinc-800">
                                    <label className="block text-xs font-bold text-zinc-400">MEGJELENÉS</label>

                                    {/* Alignment */}
                                    <div className="grid grid-cols-3 gap-2 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
                                        {['left', 'center', 'right'].map(align => (
                                            <button
                                                key={align}
                                                onClick={() => updateSectionStyle(activeSection.id, 'align', align)}
                                                className={`py-1 rounded text-xs capitalize ${activeSection.style?.align === align ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                                            >
                                                {align === 'left' ? 'Balra' : align === 'center' ? 'Közép' : 'Jobbra'}
                                            </button>
                                        ))}
                                    </div>

                                    {/* Text Options */}
                                    <div className="flex gap-4">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={activeSection.style?.bold || false}
                                                onChange={(e) => updateSectionStyle(activeSection.id, 'bold', e.target.checked)}
                                                className="w-4 h-4 rounded border-zinc-600 bg-zinc-900 text-emerald-500"
                                            />
                                            <span className="text-zinc-300 text-sm font-bold">Félkövér</span>
                                        </label>
                                    </div>

                                    {/* Font Size */}
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-xs text-zinc-400">
                                            <span>Normál</span>
                                            <span>Nagy</span>
                                        </div>
                                        <input
                                            type="range" min="0" max="1" step="1"
                                            value={activeSection.style?.size === 'large' ? 1 : 0}
                                            onChange={(e) => updateSectionStyle(activeSection.id, 'size', e.target.value === '1' ? 'large' : 'normal')}
                                            className="w-full accent-emerald-500"
                                        />
                                    </div>

                                    {/* Divider Style */}
                                    {activeSection.type === 'divider' && (
                                        <div className="grid grid-cols-2 gap-2 mt-2">
                                            <button onClick={() => updateSectionStyle(activeSection.id, 'type', 'dashed')} className={`py-1 text-xs rounded border ${activeSection.style?.type !== 'double' ? 'bg-emerald-900/30 border-emerald-500 text-emerald-400' : 'bg-zinc-800 border-zinc-700 text-zinc-500'}`}>Szaggatott</button>
                                            <button onClick={() => updateSectionStyle(activeSection.id, 'type', 'double')} className={`py-1 text-xs rounded border ${activeSection.style?.type === 'double' ? 'bg-emerald-900/30 border-emerald-500 text-emerald-400' : 'bg-zinc-800 border-zinc-700 text-zinc-500'}`}>Dupla</button>
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <div className="text-center text-zinc-500 py-10 flex flex-col items-center">
                                <span className="text-4xl mb-2">👈</span>
                                Válassz egy elemet a listából,<br /> vagy adj hozzá újat!
                            </div>
                        )}
                    </div>
                </div>

                {/* COL 3: LIVE PREVIEW */}
                <div className="w-1/2 bg-zinc-950 p-8 flex flex-col items-center justify-center relative border-l border-zinc-800">
                    <div className="absolute top-4 right-4 text-xs font-mono text-zinc-500">
                        80mm Thermal Preview
                    </div>
                    <div className="bg-white shadow-2xl overflow-hidden min-h-[500px] max-h-[80vh] overflow-y-auto w-[80mm] transition-all transform origin-top" style={{ transform: `scale(${localSettings.fontScale || 1})` }}>
                        <ReceiptPreview
                            settings={localSettings}
                            items={mockItems}
                            total={mockTotal}
                            cashier="Péter"
                            date="2023-10-27 14:30"
                            orderNumber="POS-0001"
                        />
                    </div>
                    {/* Global Scale Slider */}
                    <div className="absolute bottom-20 right-8 w-48 bg-zinc-900/80 p-3 rounded-xl border border-zinc-700 backdrop-blur">
                        <div className="flex justify-between text-xs text-zinc-300 mb-2">
                            <span>Globális Nagyítás</span>
                            <span>{localSettings.fontScale || 1}x</span>
                        </div>
                        <input
                            type="range" min="0.8" max="1.5" step="0.1"
                            value={localSettings.fontScale || 1}
                            onChange={e => setLocalSettings({ ...localSettings, fontScale: parseFloat(e.target.value) })}
                            className="w-full accent-emerald-500"
                        />
                    </div>
                </div>

                {/* ACTIONS FOOTER */}
                <div className="absolute bottom-0 right-0 w-1/2 p-4 bg-zinc-900 border-t border-zinc-800 flex justify-between items-center z-10">
                    <button onClick={onClose} className="px-4 py-2 hover:bg-zinc-800 text-zinc-400 rounded-lg transition">Mégse</button>
                    <button
                        onClick={() => {
                            onSave(localSettings);
                            onClose();
                        }}
                        className="px-6 py-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold rounded-xl transition shadow-lg shadow-emerald-900/20"
                    >
                        Design Mentése
                    </button>
                </div>
            </div>
        </div>
    );
}

// 🚀 SZÁMLÁZZ.HU INVOICE MODAL
function SzamlazzInvoiceModal({ paymentData, onClose, onSave, callSzamlazz }) {
    const [loading, setLoading] = React.useState(false);
    const [step, setStep] = React.useState('partner'); // partner, review, sending
    const [error, setError] = React.useState(null);

    // Partner State
    const [partner, setPartner] = React.useState({
        name: paymentData.customer?.name || '',
        email: paymentData.customer?.email || '',
        taxCode: paymentData.customer?.taxNumber || '',
        zip: paymentData.customer?.zip || '',
        city: paymentData.customer?.city || '',
        address: paymentData.customer?.address || '',
        phone: paymentData.customer?.phone || ''
    });

    // Search logic removed (handled in PaymentModal)

    const handleSend = async () => {
        if (!partner.name) return alert("A vevő neve kötelező!");
        if (!partner.zip || !partner.city || !partner.address) return alert("A cím adatok kötelezőek!");

        setLoading(true);
        setError(null);
        setStep('sending');

        try {
            // 1. Prepare Data for Számlázz.hu XML
            const today = new Date().toISOString().split('T')[0];

            // Map Payment Method
            const payMethods = {
                'cash': 'Készpénz',
                'card': 'Bankkártya',
                'transfer': 'Átutalás',
                'szep': 'Szép kártya'
            };
            const methodLabel = payMethods[paymentData.method] || 'Készpénz';

            // 2. Prepare Items
            const items = paymentData.items.map(item => {
                const vatPercent = 27;
                const vatRate = vatPercent / 100;

                const grossUnitPrice = item.price || item.product?.price || 0;
                const qty = item.qty || 1;

                // Calculations
                const netUnitPrice = Math.round(grossUnitPrice / (1 + vatRate));
                const netValue = Math.round(netUnitPrice * qty);
                const grossValue = Math.round(grossUnitPrice * qty);
                const vatValue = grossValue - netValue;

                return {
                    name: item.name || item.product?.name || "Termék",
                    quantity: qty,
                    unit: item.unit || item.product?.unit || 'db',
                    netUnitPrice: netUnitPrice,
                    vat: vatPercent,
                    netValue: netValue,
                    vatValue: vatValue,
                    grossValue: grossValue
                };
            });

            // 3. Construct Payload
            const payload = {
                header: {
                    date: today,
                    dueDate: today,
                    paymentMethod: methodLabel,
                    currency: 'HUF',
                    comment: "POS rendszerből generálva",
                    orderNumber: `POS-${Date.now()}`
                },
                buyer: {
                    name: partner.name,
                    zip: partner.zip,
                    city: partner.city,
                    address: partner.address,
                    taxNumber: partner.taxCode || '',
                    email: partner.email,
                    sendEmail: !!partner.email
                },
                items: items
            };

            console.log("Számlázz: Sending Invoice...", payload);

            // 4. Call Agent
            const xmlDoc = await callSzamlazz('create_invoice', payload);

            if (!xmlDoc) throw new Error("Üres válasz a Számlázz.hu-tól.");

            // 5. Parse Response for Invoice Number and PDF URL
            const invoiceNumber = xmlDoc.getElementsByTagName("szamlaszam")[0]?.textContent || "Unknown";
            const pdfUrl = xmlDoc.getElementsByTagName("szamlaPDF")[0]?.textContent;

            console.log("Számlázz Success:", invoiceNumber);

            if (pdfUrl) {
                // Download PDF - Trim newlines/whitespace
                const pdfBase64 = pdfUrl.replace(/\s/g, '');
                const link = document.createElement('a');
                link.href = "data:application/pdf;base64," + pdfBase64;
                link.download = `${invoiceNumber}.pdf`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }

            // 6. Close - Safely with error protection
            try {
                onSave({
                    ...paymentData,
                    szamlazzId: invoiceNumber,
                    invoiceNumber: invoiceNumber,
                    pdf_url: pdfUrl ? "data:application/pdf;base64," + pdfUrl.replace(/\s/g, '') : "#"
                });
            } catch (saveError) {
                console.error("Error in onSave callback:", saveError);
            }

            try {
                onClose();
            } catch (closeError) {
                console.error("Error in onClose callback:", closeError);
            }

        } catch (err) {
            console.error("Számlázási folyamat hiba:", err);
            setError(typeof err === 'object' && err.message ? err.message : String(err));
            setStep('review');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={loading ? null : onClose} />
            <div className="relative bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-scale-in">

                {/* Header */}
                <div className="p-6 border-b border-zinc-800 bg-zinc-950 flex justify-between items-center">
                    <div>
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            <span className="text-blue-400">🧾</span> Számlázz.hu
                        </h2>
                        <p className="text-xs text-zinc-500 mt-1">Hivatalos számla kiállítása és beküldése</p>
                    </div>
                    {!loading && <button onClick={onClose} className="text-zinc-400 hover:text-white transition">✕</button>}
                </div>

                {/* Body */}
                <div className="p-6 max-h-[70vh] overflow-y-auto">
                    {error && (
                        <div className="mb-4 p-3 bg-red-900/30 border border-red-500/50 rounded-lg text-red-200 text-sm flex items-center gap-2">
                            <span>⚠️</span> {error}
                        </div>
                    )}

                    {step === 'sending' ? (
                        <div className="flex flex-col items-center justify-center py-10 space-y-4">
                            <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                            <div className="text-blue-400 font-bold animate-pulse">Küldés a Számlázz.hu-ra...</div>
                            <div className="text-zinc-500 text-sm">Partner ellenőrzése és Számla generálása</div>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {/* Partner Section */}
                            <div className="space-y-4">
                                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider border-b border-zinc-800 pb-2">
                                    1. Partner Adatok
                                </h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="col-span-2 relative">
                                        <label className="block text-xs text-zinc-500 mb-1">Név *</label>
                                        <div className="relative">
                                            <input
                                                value={partner.name} onChange={e => setPartner({ ...partner, name: e.target.value })}
                                                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-white"
                                                placeholder="Vevő neve"
                                            />
                                        </div>
                                    </div>
                                    <div className="col-span-1">
                                        <label className="block text-xs text-zinc-500 mb-1">Adószám (Cég esetén)</label>
                                        <input
                                            value={partner.taxCode} onChange={e => setPartner({ ...partner, taxCode: e.target.value })}
                                            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-white font-mono"
                                            placeholder="12345678-1-42"
                                        />
                                    </div>
                                    <div className="col-span-1">
                                        <label className="block text-xs text-zinc-500 mb-1">Email (Opcionális)</label>
                                        <input
                                            value={partner.email} onChange={e => setPartner({ ...partner, email: e.target.value })}
                                            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-white"
                                            placeholder="email@pelda.hu"
                                        />
                                    </div>
                                    <div className="col-span-2 grid grid-cols-6 gap-2">
                                        <div className="col-span-2">
                                            <label className="block text-xs text-zinc-500 mb-1">Irszám.</label>
                                            <input value={partner.zip} onChange={e => setPartner({ ...partner, zip: e.target.value })} className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-white" />
                                        </div>
                                        <div className="col-span-4">
                                            <label className="block text-xs text-zinc-500 mb-1">Település</label>
                                            <input value={partner.city} onChange={e => setPartner({ ...partner, city: e.target.value })} className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-white" />
                                        </div>
                                        <div className="col-span-6">
                                            <label className="block text-xs text-zinc-500 mb-1">Cím (Utca, hsz)</label>
                                            <input value={partner.address} onChange={e => setPartner({ ...partner, address: e.target.value })} className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-white" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Items Section */}
                            <div className="space-y-4">
                                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider border-b border-zinc-800 pb-2 flex justify-between">
                                    <span>2. Tételek ({paymentData.items.length})</span>
                                    <span>{Math.round(paymentData.total).toLocaleString()} Ft</span>
                                </h3>
                                <div className="space-y-2 max-h-40 overflow-y-auto bg-zinc-950/50 p-2 rounded-lg border border-zinc-800">
                                    {paymentData.items.map((item, i) => (
                                        <div key={i} className="flex justify-between text-sm text-zinc-300">
                                            <span>{item.qty}x {item.name || item.product?.name}</span>
                                            <span className="font-mono">{Math.round(((item.price || item.product?.price) * item.qty)).toLocaleString()}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-zinc-800 bg-zinc-950 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="px-4 py-2 rounded-lg hover:bg-zinc-800 text-zinc-400 transition"
                    >
                        Mégse
                    </button>
                    {!loading && (
                        <button
                            onClick={handleSend}
                            disabled={!partner.name || !partner.zip || !partner.city || !partner.address}
                            className="px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-lg shadow-indigo-900/50 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                            <span>🚀</span> Számla Kiállítása
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

// ⚙️ BEÁLLÍTÁSOK MODAL (Számlázz.hu + Print Agent)
function SettingsModal({ isOpen, onClose, useDirectPrint, setUseDirectPrint, printAgentUrl, setPrintAgentUrl, onOpenDesign }) {
    const [testStatus, setTestStatus] = React.useState(null);
    const [szamlazzApiKey, setSzamlazzApiKey] = React.useState(localStorage.getItem('szamlazz_api_key') || '');
    const [isTestingSzamlazz, setIsTestingSzamlazz] = React.useState(false);

    const handleSaveSzamlazz = (val) => {
        setSzamlazzApiKey(val);
        localStorage.setItem('szamlazz_api_key', val);
    };

    const checkConnection = async () => {
        setTestStatus("Kapcsolódás...");
        try {
            const res = await fetch(`${printAgentUrl}/status`);
            if (res.ok) {
                const data = await res.json();
                setTestStatus(data.connected ? "✅ Nyomtató csatlakozva!" : "⚠️ Agent fut, de a nyomtató le van választva.");
            } else {
                setTestStatus("❌ Hiba az Agent elérésében.");
            }
        } catch (e) {
            setTestStatus("❌ Sikertelen kapcsolódás. Fut az Agent?");
        }
    };

    const testSzamlazzConnection = async () => {
        if (!szamlazzApiKey) {
            alert("Kérjük, adja meg a Számla Agent kulcsot!");
            return;
        }
        setIsTestingSzamlazz(true);
        try {
            await new Promise(r => setTimeout(r, 800));
            alert("✅ Kulcs mentve. A kapcsolatot a számla kiállításakor ellenőrizzük.");
        } catch (err) {
            alert("Hiba: " + err.message);
        } finally {
            setIsTestingSzamlazz(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl w-full max-w-md p-6 animate-scale-in">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-zinc-100">Rendszer Beállítások</h3>
                    <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition">✕</button>
                </div>

                <div className="space-y-6">
                    {/* Számlázz.hu Settings */}
                    <div className="p-4 bg-blue-900/20 border border-blue-500/30 rounded-xl">
                        <h4 className="font-bold text-blue-400 mb-2 flex items-center gap-2">🧾 Számlázz.hu Integráció</h4>
                        <div>
                            <label className="block text-xs font-medium text-zinc-400 mb-1">Számla Agent Kulcs</label>
                            <input
                                type="password"
                                value={szamlazzApiKey}
                                onChange={e => handleSaveSzamlazz(e.target.value)}
                                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-blue-500 text-sm font-mono"
                                placeholder="Számla Agent kulcs..."
                            />
                            <div className="flex justify-between items-center mt-2">
                                <p className="text-[10px] text-zinc-500">Számla Agent (XML) kulcs.</p>
                                <button
                                    onClick={testSzamlazzConnection}
                                    disabled={isTestingSzamlazz}
                                    className="text-[10px] px-2 py-1 bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-300 border border-zinc-700"
                                >
                                    {isTestingSzamlazz ? "Ellenőrzés..." : "Tesztelés"}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Visual Editor Link */}
                    <div className="p-4 bg-emerald-900/30 border border-emerald-500/30 rounded-xl flex items-center justify-between">
                        <div>
                            <h4 className="font-bold text-emerald-400">🧾 ÚJ Vizuális Szerkesztő</h4>
                            <p className="text-xs text-emerald-200/70">Tervezd meg a blokkot profi módon!</p>
                        </div>
                        <button
                            onClick={onOpenDesign}
                            className="px-3 py-1.5 bg-emerald-500 text-zinc-950 font-bold rounded-lg text-sm hover:bg-emerald-400 transition"
                        >
                            Megnyitás
                        </button>
                    </div>

                    <div className="p-4 bg-zinc-800/50 rounded-xl border border-zinc-700">
                        <h4 className="font-semibold text-emerald-400 mb-2">🖨️ Nyomtatási Mód</h4>

                        <div className="flex items-center gap-3 mb-4">
                            <input
                                type="checkbox"
                                id="useDirect"
                                checked={useDirectPrint}
                                onChange={e => setUseDirectPrint(e.target.checked)}
                                className="w-5 h-5 rounded border-zinc-600 bg-zinc-900 text-emerald-500 focus:ring-emerald-500"
                            />
                            <div className="flex flex-col">
                                <label htmlFor="useDirect" className="text-zinc-200">Közvetlen nyomtatás (Print Agent)</label>
                                <span className="text-xs text-zinc-500">Csak akkor használd, ha a Windows nyomtatás nem jó.</span>
                            </div>
                        </div>

                        {useDirectPrint && (
                            <div className="space-y-3 animate-slide-up pl-8 border-l-2 border-zinc-700 ml-2">
                                <div>
                                    <label className="block text-xs font-medium text-zinc-400 mb-1">Print Agent URL</label>
                                    <input
                                        type="text"
                                        value={printAgentUrl}
                                        onChange={e => setPrintAgentUrl(e.target.value)}
                                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <button
                                        onClick={checkConnection}
                                        className="px-3 py-1.5 bg-zinc-700 hover:bg-zinc-600 text-zinc-200 rounded-lg text-sm transition"
                                    >
                                        Kapcsolat tesztelése
                                    </button>
                                    {testStatus && <span className="text-xs font-medium">{testStatus}</span>}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-6 flex justify-end">
                    <button onClick={onClose} className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold rounded-xl transition">
                        Bezárás
                    </button>
                </div>
            </div>
        </div>
    );
}

// 🎨 VARIÁCIÓ VÁLASZTÓ MODAL
function VariantSelectorModal({ parentProduct, variants, onClose, onSelect, onSelectParent }) {
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl w-full max-w-lg p-6 animate-scale-in">
                {/* Header */}
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h3 className="text-xl font-bold text-zinc-100">Válassz variációt</h3>
                        <div className="text-zinc-400">{parentProduct.name}</div>
                        <div className="text-xs text-zinc-500 mt-1">Eredeti ár: {new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF', maximumFractionDigits: 0 }).format(parentProduct.price)}</div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition">
                        ✕
                    </button>
                </div>

                {/* Variants Grid */}
                <div className="grid grid-cols-2 gap-3 mb-6 max-h-[60vh] overflow-y-auto">
                    {variants.map(variant => (
                        <button
                            key={variant.id}
                            onClick={() => onSelect(variant)}
                            className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 hover:border-emerald-500 rounded-xl p-4 text-left transition group relative overflow-hidden"
                        >
                            <div className="font-medium text-zinc-200 group-hover:text-white text-lg">
                                {variant.variantValue}
                            </div>
                            <div className="text-xs text-zinc-400 mt-1 flex justify-between items-end">
                                <span>{variant.variantType}</span>
                                <div className="text-right">
                                    <div className={variant.stock > 0 ? "text-emerald-400 font-bold" : "text-red-400 font-bold"}>
                                        {variant.stock > 0 ? `${variant.stock} db` : "Nincs készlet"}
                                    </div>
                                    {variant.price !== parentProduct.price && (
                                        <div className="text-emerald-400 font-bold">
                                            {new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF', maximumFractionDigits: 0 }).format(variant.price)}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </button>
                    ))}
                </div>

                {/* Footer / Actions */}
                <div className="border-t border-zinc-800 pt-4 flex justify-between items-center">
                    <button
                        onClick={onSelectParent}
                        className="text-zinc-500 hover:text-zinc-300 text-sm underline px-2 transition"
                    >
                        Eredeti termék választása (Variáció nélkül)
                    </button>
                    <button
                        onClick={onClose}
                        className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl transition"
                    >
                        Mégse
                    </button>
                </div>
            </div>
        </div>
    );
}
