// BESZÁLLÍTÓ MODAL - MODERNIZED VERSION
// Fizetési határidő presetek és jobb UX

// 📦 BESZÁLLÍTÓ MODAL
function SupplierModal({ supplier, onClose, onSave, existingSuppliers = [] }) {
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

    const [errors, setErrors] = React.useState({});

    // Fizetési határidő presetek
    const paymentPresets = [
        { value: 0, label: "Készpénz", color: "emerald" },
        { value: 8, label: "8 nap", color: "blue" },
        { value: 14, label: "14 nap", color: "blue" },
        { value: 30, label: "30 nap", color: "indigo" },
        { value: 45, label: "45 nap", color: "amber" },
        { value: 60, label: "60 nap", color: "red" }
    ];

    // Duplikáció ellenőrzés
    const isDuplicate = React.useMemo(() => {
        if (!formData.name.trim()) return false;
        const normalizedName = formData.name.trim().toLowerCase();
        return existingSuppliers.some(s =>
            s.id !== supplier?.id && s.name.toLowerCase() === normalizedName
        );
    }, [formData.name, existingSuppliers, supplier]);

    const validateForm = () => {
        const newErrors = {};

        if (!formData.name.trim()) {
            newErrors.name = "A beszállító neve kötelező!";
        }

        if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = "Érvénytelen email cím!";
        }

        if (formData.taxNumber && !/^\d{8}-\d-\d{2}$/.test(formData.taxNumber)) {
            // Soft warning, not blocking
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        if (isDuplicate) {
            if (!confirm("Már létezik ilyen nevű beszállító. Biztosan folytatod?")) {
                return;
            }
        }

        const supplierData = {
            ...formData,
            id: supplier?.id || `supplier_${Date.now()}`,
            createdAt: supplier?.createdAt || Date.now(),
            updatedAt: Date.now()
        };

        onSave(supplierData);
    };

    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        // Clear error when user starts typing
        if (errors[field]) {
            setErrors(prev => ({ ...prev, [field]: null }));
        }
    };

    // Keyboard shortcut for save
    React.useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                handleSubmit(e);
            }
            if (e.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [formData]);

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-slide-up">

                {/* Header */}
                <div className="bg-slate-900/95 backdrop-blur border-b border-slate-800 px-6 py-4 flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <span className="bg-emerald-500/20 text-emerald-400 p-2 rounded-lg">🏭</span>
                        {supplier ? "Beszállító szerkesztése" : "Új beszállító"}
                    </h2>
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500">Ctrl+S mentés</span>
                        <button
                            onClick={onClose}
                            className="h-10 w-10 rounded-full bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white transition flex items-center justify-center"
                        >
                            ✕
                        </button>
                    </div>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">

                    {/* Duplicate Warning */}
                    {isDuplicate && (
                        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-center gap-3">
                            <span className="text-2xl">⚠️</span>
                            <div>
                                <div className="font-semibold text-amber-400">Figyelmeztetés: Duplikált név</div>
                                <div className="text-sm text-amber-300/70">Már létezik "{formData.name}" nevű beszállító.</div>
                            </div>
                        </div>
                    )}

                    {/* Alapadatok */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold text-emerald-400 border-b border-slate-800 pb-2 flex items-center gap-2">
                            <span>📋</span> Alapadatok
                        </h3>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-slate-400 mb-1">
                                    Név <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => handleChange('name', e.target.value)}
                                    className={`w-full bg-slate-800 border rounded-lg px-3 py-2.5 text-white focus:outline-none focus:ring-2 transition ${errors.name ? 'border-red-500 focus:ring-red-500' :
                                            isDuplicate ? 'border-amber-500 focus:ring-amber-500' :
                                                'border-slate-700 focus:ring-emerald-500 focus:border-emerald-500'
                                        }`}
                                    placeholder="pl. ABC Nagyker Kft."
                                    autoFocus
                                />
                                {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Kapcsolattartó</label>
                                <input
                                    type="text"
                                    value={formData.contactPerson}
                                    onChange={(e) => handleChange('contactPerson', e.target.value)}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                                    placeholder="Nagy János"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Telefon</label>
                                <input
                                    type="tel"
                                    value={formData.phone}
                                    onChange={(e) => handleChange('phone', e.target.value)}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                                    placeholder="+36 30 123 4567"
                                />
                            </div>

                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-slate-400 mb-1">Email</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => handleChange('email', e.target.value)}
                                    className={`w-full bg-slate-800 border rounded-lg px-3 py-2.5 text-white focus:outline-none focus:ring-1 transition ${errors.email ? 'border-red-500 focus:ring-red-500' : 'border-slate-700 focus:ring-emerald-500 focus:border-emerald-500'
                                        }`}
                                    placeholder="info@beszallito.hu"
                                />
                                {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
                            </div>

                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-slate-400 mb-1">Cím</label>
                                <textarea
                                    value={formData.address}
                                    onChange={(e) => handleChange('address', e.target.value)}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 resize-none"
                                    rows="2"
                                    placeholder="1234 Budapest, Példa utca 12."
                                />
                            </div>

                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-slate-400 mb-1">Adószám</label>
                                <input
                                    type="text"
                                    value={formData.taxNumber}
                                    onChange={(e) => handleChange('taxNumber', e.target.value)}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-white font-mono focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                                    placeholder="12345678-2-42"
                                />
                                <p className="text-xs text-slate-500 mt-1">Formátum: 12345678-2-42</p>
                            </div>
                        </div>
                    </div>

                    {/* Fizetési feltételek */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold text-emerald-400 border-b border-slate-800 pb-2 flex items-center gap-2">
                            <span>💳</span> Fizetési feltételek
                        </h3>

                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-2">Fizetési határidő</label>

                            {/* Preset gombok */}
                            <div className="flex flex-wrap gap-2 mb-3">
                                {paymentPresets.map(preset => (
                                    <button
                                        key={preset.value}
                                        type="button"
                                        onClick={() => handleChange('paymentTerms', preset.value)}
                                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${formData.paymentTerms === preset.value
                                                ? `bg-${preset.color}-500/20 text-${preset.color}-400 border-${preset.color}-500/50 border`
                                                : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700'
                                            }`}
                                        style={formData.paymentTerms === preset.value ? {
                                            backgroundColor: preset.color === 'emerald' ? 'rgba(16, 185, 129, 0.2)' :
                                                preset.color === 'blue' ? 'rgba(59, 130, 246, 0.2)' :
                                                    preset.color === 'indigo' ? 'rgba(99, 102, 241, 0.2)' :
                                                        preset.color === 'amber' ? 'rgba(245, 158, 11, 0.2)' :
                                                            'rgba(239, 68, 68, 0.2)',
                                            color: preset.color === 'emerald' ? '#34d399' :
                                                preset.color === 'blue' ? '#60a5fa' :
                                                    preset.color === 'indigo' ? '#818cf8' :
                                                        preset.color === 'amber' ? '#fbbf24' :
                                                            '#f87171',
                                            borderColor: preset.color === 'emerald' ? 'rgba(16, 185, 129, 0.5)' :
                                                preset.color === 'blue' ? 'rgba(59, 130, 246, 0.5)' :
                                                    preset.color === 'indigo' ? 'rgba(99, 102, 241, 0.5)' :
                                                        preset.color === 'amber' ? 'rgba(245, 158, 11, 0.5)' :
                                                            'rgba(239, 68, 68, 0.5)'
                                        } : {}}
                                    >
                                        {preset.label}
                                    </button>
                                ))}
                            </div>

                            {/* Egyedi érték */}
                            <div className="flex items-center gap-3">
                                <input
                                    type="number"
                                    value={formData.paymentTerms}
                                    onChange={(e) => handleChange('paymentTerms', parseInt(e.target.value) || 0)}
                                    className="w-24 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-white text-center focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                                    min="0"
                                    max="365"
                                />
                                <span className="text-slate-400">nap</span>
                                <div className={`ml-auto px-3 py-1 rounded-full text-xs font-semibold ${formData.paymentTerms === 0 ? 'bg-emerald-500/20 text-emerald-400' :
                                        formData.paymentTerms <= 14 ? 'bg-blue-500/20 text-blue-400' :
                                            formData.paymentTerms <= 30 ? 'bg-indigo-500/20 text-indigo-400' :
                                                formData.paymentTerms <= 45 ? 'bg-amber-500/20 text-amber-400' :
                                                    'bg-red-500/20 text-red-400'
                                    }`}>
                                    {formData.paymentTerms === 0 ? '💵 Készpénzes' :
                                        formData.paymentTerms <= 14 ? '🟢 Rövid' :
                                            formData.paymentTerms <= 30 ? '🔵 Standard' :
                                                formData.paymentTerms <= 45 ? '🟡 Hosszú' :
                                                    '🔴 Nagyon hosszú'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Egyéb */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold text-emerald-400 border-b border-slate-800 pb-2 flex items-center gap-2">
                            <span>📝</span> Egyéb
                        </h3>

                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">Megjegyzések</label>
                            <textarea
                                value={formData.notes}
                                onChange={(e) => handleChange('notes', e.target.value)}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 resize-none"
                                rows="3"
                                placeholder="További információk a beszállítóról..."
                            />
                        </div>

                        <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg">
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.isActive}
                                    onChange={(e) => handleChange('isActive', e.target.checked)}
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-emerald-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                            </label>
                            <div>
                                <span className="text-sm font-medium text-slate-200">Aktív beszállító</span>
                                <p className="text-xs text-slate-500">Inaktív beszállítók nem jelennek meg a választólistákon</p>
                            </div>
                        </div>
                    </div>
                </form>

                {/* Footer Buttons */}
                <div className="border-t border-slate-800 px-6 py-4 flex gap-3 bg-slate-900/95">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold transition"
                    >
                        Mégse
                    </button>
                    <button
                        onClick={handleSubmit}
                        className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition flex items-center justify-center gap-2"
                    >
                        <span>💾</span>
                        {supplier ? "Mentés" : "Hozzáadás"}
                    </button>
                </div>
            </div>
        </div>
    );
}
