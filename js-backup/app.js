// 📝 TERMÉK SZERKESZTŐ MODAL
function ProductModal({ product, onClose, onSave, categories, allProducts, suppliers, onDelete }) {
    const [activeTab, setActiveTab] = React.useState('basic');
    const [formData, setFormData] = React.useState(
        product ? { ...product } : {
            name: "",
            sku: "",
            barcode: "",
            category: categories[0],
            price: "",
            image: "",
            vat: 27,
            stock: 0,
            minStock: 5,
            isVariant: false,
            parentId: null,
            variantType: "",
            variantValue: "",
            wholeSalePrice: "",
            retailPrice: "",
            salePrice: "",
            costPrice: "",
            supplier: "",
            supplierCode: "",
            supplierId: product?.supplierId || "",
            isActive: true,
            linkedProducts: [] // Array of IDs
        }
    );
    const [validationErrors, setValidationErrors] = React.useState([]);

    // --- PRO VARIATIONS STATE ---
    const [generatorAttributes, setGeneratorAttributes] = React.useState([
        { name: "Méret", values: "" }, // e.g. "S, M, L"
        { name: "Szín", values: "" }   // e.g. "Piros, Kék"
    ]);
    const [generatedVariants, setGeneratedVariants] = React.useState([]);

    // --- LINKED PRODUCTS STATE ---
    const [linkedSearch, setLinkedSearch] = React.useState("");

    React.useEffect(() => {
        if (product) {
            setFormData(prev => ({ ...prev, ...product }));
        }
    }, [product]);

    const handleSubmit = (e) => {
        e.preventDefault();

        // Validate
        const validation = validateProduct({
            ...formData,
            price: parseInt(formData.price, 10) || 0,
            stock: parseInt(formData.stock, 10) || 0,
            minStock: parseInt(formData.minStock, 10) || 0
        });

        if (!validation.valid) {
            setValidationErrors(validation.errors);
            return;
        }

        setValidationErrors([]);
        onSave({
            ...formData,
            id: product?.id || Date.now(),
            price: parseInt(formData.retailPrice || formData.price, 10) || 0,
            stock: parseInt(formData.stock, 10) || 0,
            minStock: parseInt(formData.minStock, 10) || 0,
            vat: parseInt(formData.vat, 10) || 27,
            wholeSalePrice: parseInt(formData.wholeSalePrice, 10) || 0,
            retailPrice: parseInt(formData.retailPrice || formData.price, 10) || 0,
            salePrice: formData.salePrice ? parseInt(formData.salePrice, 10) : null,
            costPrice: parseInt(formData.costPrice, 10) || 0,
            updatedAt: Date.now(),
            createdAt: product?.createdAt || Date.now()
        });
    };

    const handleGenerateSKU = () => {
        const newSKU = generateSKU(formData.category, Date.now());
        setFormData({ ...formData, sku: newSKU });
    };

    const handleGenerateBarcode = () => {
        const newBarcode = generateBarcode(Date.now());
        setFormData({ ...formData, barcode: newBarcode });
    };

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Check file size (max 100KB)
        if (file.size > 100000) {
            alert("A kép mérete maximum 100KB lehet!");
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            setFormData({ ...formData, image: reader.result });
        };
        reader.readAsDataURL(file);
    };

    // Filter variants for this product
    const variants = React.useMemo(() => {
        if (!product?.id || !allProducts) return [];
        return allProducts.filter(p => p.parentId === product.id);
    }, [product, allProducts]);

    // --- VARIANT GENERATOR LOGIC ---
    const handleAddAttribute = () => {
        setGeneratorAttributes([...generatorAttributes, { name: "", values: "" }]);
    };

    const handleRemoveAttribute = (index) => {
        const newAttrs = [...generatorAttributes];
        newAttrs.splice(index, 1);
        setGeneratorAttributes(newAttrs);
    };

    const handleAttributeChange = (index, field, value) => {
        const newAttrs = [...generatorAttributes];
        newAttrs[index][field] = value;
        setGeneratorAttributes(newAttrs);
    };

    const handleGenerateVariants = () => {
        // 1. Parse attributes
        const validAttrs = generatorAttributes.filter(a => a.name && a.values);
        if (validAttrs.length === 0) {
            alert("Kérlek adj meg legalább egy attribútumot és értéket!");
            return;
        }

        const attrValues = validAttrs.map(a => ({
            name: a.name,
            values: a.values.split(',').map(v => v.trim()).filter(v => v)
        }));

        // 2. Cartesian Product
        const cartesian = (...a) => a.reduce((a, b) => a.flatMap(d => b.map(e => [d, e].flat())));
        const combinations = attrValues.length === 1
            ? attrValues[0].values.map(v => [v])
            : cartesian(...attrValues.map(a => a.values));

        // 3. Create Variant Objects
        const newVariants = combinations.map(combo => {
            const variantName = combo.join(" / ");
            return {
                id: Date.now() + Math.random(), // Temp ID
                parentId: product.id,
                isVariant: true,
                name: `${formData.name} (${variantName})`,
                variantType: validAttrs.map(a => a.name).join(" / "),
                variantValue: variantName,
                sku: `${formData.sku}-${variantName.replace(/[^a-zA-Z0-9]/g, '')}`,
                price: formData.price,
                retailPrice: formData.retailPrice,
                costPrice: formData.costPrice,
                stock: 0,
                isActive: true,
                createdAt: Date.now(),
                updatedAt: Date.now()
            };
        });

        if (confirm(`${newVariants.length} variáció generálása?`)) {
            newVariants.forEach(v => onSave(v, true)); // Save each variant
            alert("Variációk sikeresen létrehozva!");
        }
    };

    // --- LINKED PRODUCTS LOGIC ---
    const handleLinkProduct = (linkedId) => {
        if (formData.linkedProducts?.includes(linkedId)) return;
        setFormData(prev => ({
            ...prev,
            linkedProducts: [...(prev.linkedProducts || []), linkedId]
        }));
    };

    const handleUnlinkProduct = (linkedId) => {
        setFormData(prev => ({
            ...prev,
            linkedProducts: prev.linkedProducts.filter(id => id !== linkedId)
        }));
    };

    const getLinkedProductsList = () => {
        if (!formData.linkedProducts || !allProducts) return [];
        return formData.linkedProducts.map(id => allProducts.find(p => p.id === id)).filter(Boolean);
    };

    const searchResults = React.useMemo(() => {
        if (!linkedSearch || !allProducts) return [];
        const lower = linkedSearch.toLowerCase();
        return allProducts.filter(p =>
            p.id !== product?.id && // Not self
            !p.isVariant && // Not a variant (optional choice)
            (p.name.toLowerCase().includes(lower) || p.sku?.toLowerCase().includes(lower))
        ).slice(0, 5);
    }, [linkedSearch, allProducts, product]);

    // --- BULK VARIANT ACTIONS ---
    const [bulkPrice, setBulkPrice] = React.useState("");
    const [bulkStock, setBulkStock] = React.useState("");

    const handleBulkUpdate = (type) => {
        if (!variants.length) return;

        let confirmMsg = "";
        let updates = {};

        if (type === 'price') {
            if (!bulkPrice) return;
            confirmMsg = `Biztosan beállítod az összes variáció árát ${bulkPrice} Ft-ra?`;
            updates = { price: parseInt(bulkPrice) || 0, retailPrice: parseInt(bulkPrice) || 0 };
        } else if (type === 'stock') {
            if (!bulkStock) return;
            confirmMsg = `Biztosan beállítod az összes variáció készletét ${bulkStock} db-ra?`;
            updates = { stock: parseInt(bulkStock) || 0 };
        }

        if (confirm(confirmMsg)) {
            variants.forEach(v => {
                onSave({ ...v, ...updates, updatedAt: Date.now() }, true);
            });
            alert("Sikeres tömeges frissítés!");
        }
    };

    // --- UNSAVED PRODUCT HANDLING ---
    const handleSwitchToVariations = () => {
        if (!product?.id) {
            if (confirm("A variációk létrehozásához először menteni kell a terméket vázlatként. Szeretnéd menteni?")) {
                // Generate a temporary ID and save basic draft
                const tempId = Date.now();
                const draftProduct = {
                    ...formData,
                    id: tempId,
                    name: formData.name || "Névtelen Termék",
                    createdAt: Date.now(),
                    updatedAt: Date.now()
                };
                onSave(draftProduct, true);
            }
            return;
        }
        setActiveTab('variations');
    };


    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="w-full max-w-5xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl animate-slide-up my-8 flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="p-6 border-b border-slate-800 flex justify-between items-center shrink-0">
                    <h3 className="text-xl font-bold text-slate-100">
                        {product ? "Termék szerkesztése" : "Új termék hozzáadása"}
                    </h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition text-2xl">✕</button>
                </div>

                {/* Validation Errors */}
                {validationErrors.length > 0 && (
                    <div className="mx-6 mt-4 p-4 bg-red-500/10 border border-red-500/50 rounded-xl shrink-0">
                        {validationErrors.map((err, idx) => (
                            <div key={idx} className="text-red-400 text-sm">• {err}</div>
                        ))}
                    </div>
                )}

                {/* Tabs */}
                <div className="px-6 pt-4 flex gap-2 border-b border-slate-800 overflow-x-auto shrink-0">
                    {[
                        { id: 'basic', label: '📋 Alap Adatok' },
                        { id: 'inventory', label: '📦 Készlet' },
                        { id: 'pricing', label: '💰 Árak' },
                        { id: 'supplier', label: '🏪 Szállító' },
                        // Only show Variations tab if this is NOT a variant itself
                        ...(!formData.isVariant ? [{ id: 'variations', label: '🔢 Variációk (Pro)', onClick: handleSwitchToVariations }] : []),
                        { id: 'linked', label: '🔗 Kapcsolódó' }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={tab.onClick || (() => setActiveTab(tab.id))}
                            className={`px-4 py-2 font-medium transition rounded-t-xl whitespace-nowrap ${activeTab === tab.id
                                ? 'bg-slate-800 text-emerald-400 border-t border-x border-slate-700'
                                : 'text-slate-400 hover:text-slate-200'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* BASIC TAB */}
                        {activeTab === 'basic' && (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Termék neve *</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-400 mb-1">Cikkszám / SKU *</label>
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                required
                                                value={formData.sku}
                                                onChange={e => setFormData({ ...formData, sku: e.target.value })}
                                                className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                            />
                                            <button
                                                type="button"
                                                onClick={handleGenerateSKU}
                                                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-xl text-slate-200 font-medium transition"
                                                title="SKU generálás"
                                            >
                                                🔄
                                            </button>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-400 mb-1">Vonalkód (EAN-13)</label>
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                pattern="\d{13}"
                                                value={formData.barcode}
                                                onChange={e => setFormData({ ...formData, barcode: e.target.value })}
                                                placeholder="1234567890123"
                                                className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                            />
                                            <button
                                                type="button"
                                                onClick={handleGenerateBarcode}
                                                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-xl text-slate-200 font-medium transition"
                                                title="Vonalkód generálás"
                                            >
                                                🔄
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-400 mb-1">Kategória *</label>
                                        <select
                                            value={formData.category}
                                            onChange={e => setFormData({ ...formData, category: e.target.value })}
                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                        >
                                            {categories.map(cat => (
                                                <option key={cat.id} value={cat.name}>{cat.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-400 mb-1">ÁFA *</label>
                                        <select
                                            value={formData.vat}
                                            onChange={e => setFormData({ ...formData, vat: parseInt(e.target.value) })}
                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                        >
                                            <option value={5}>5%</option>
                                            <option value={18}>18%</option>
                                            <option value={27}>27%</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Beszállító</label>
                                    <select
                                        value={formData.supplierId}
                                        onChange={e => setFormData({ ...formData, supplierId: e.target.value })}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                    >
                                        <option value="">Nincs beszállító</option>
                                        {suppliers && suppliers.filter(s => s.isActive).map(s => (
                                            <option key={s.id} value={s.id}>{s.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Termék kép (URL vagy feltöltés)</label>
                                    <div className="space-y-2">
                                        <input
                                            type="text"
                                            value={formData.image && formData.image.startsWith('http') ? formData.image : ''}
                                            onChange={e => setFormData({ ...formData, image: e.target.value })}
                                            placeholder="https://example.com/kep.jpg"
                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                        />
                                        <div className="flex gap-2 items-center">
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={handleImageUpload}
                                                className="flex-1 text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-emerald-500 file:text-slate-950 hover:file:bg-emerald-400 file:cursor-pointer"
                                            />
                                            {formData.image && (
                                                <img src={formData.image} alt="Preview" className="h-12 w-12 object-cover rounded-lg border border-slate-700" />
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-500">Max. 100KB</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        id="isActive"
                                        checked={formData.isActive}
                                        onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                                        className="w-4 h-4 rounded bg-slate-800 border-slate-700 text-emerald-500 focus:ring-emerald-500"
                                    />
                                    <label htmlFor="isActive" className="text-sm text-slate-300">Aktív termék (látható az eladásban)</label>
                                </div>
                            </>
                        )}

                        {/* INVENTORY TAB */}
                        {activeTab === 'inventory' && (
                            <>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-400 mb-1">Aktuális készlet (db) *</label>
                                        <input
                                            type="number"
                                            required
                                            min="0"
                                            value={formData.stock}
                                            onChange={e => setFormData({ ...formData, stock: e.target.value })}
                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-400 mb-1">Minimum készlet (riasztás)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={formData.minStock}
                                            onChange={e => setFormData({ ...formData, minStock: e.target.value })}
                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                        />
                                        <p className="text-xs text-slate-500 mt-1">Figyelmeztetés, ha a készlet ez alá esik</p>
                                    </div>
                                </div>

                                <div className="p-4 bg-slate-800/50 rounded-xl">
                                    <div className="text-sm text-slate-400 mb-2">Készlet státusz:</div>
                                    <div className="text-lg font-bold">
                                        {parseInt(formData.stock || 0) === 0 ? (
                                            <span className="text-red-400">🔴 Nincs készleten</span>
                                        ) : parseInt(formData.stock || 0) <= parseInt(formData.minStock || 0) ? (
                                            <span className="text-yellow-400">🟡 Alacsony készlet</span>
                                        ) : (
                                            <span className="text-emerald-400">🟢 Készleten van</span>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}

                        {/* PRICING TAB */}
                        {activeTab === 'pricing' && (
                            <>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-400 mb-1">Beszerzési ár (nettó)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={formData.costPrice}
                                            onChange={e => setFormData({ ...formData, costPrice: e.target.value })}
                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                            placeholder="0"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-400 mb-1">Nagyker ár (bruttó)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={formData.wholeSalePrice}
                                            onChange={e => setFormData({ ...formData, wholeSalePrice: e.target.value })}
                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                            placeholder="0"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-400 mb-1">Kisker ár (bruttó) *</label>
                                        <input
                                            type="number"
                                            required
                                            min="0"
                                            value={formData.retailPrice || formData.price}
                                            onChange={e => setFormData({ ...formData, retailPrice: e.target.value, price: e.target.value })}
                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                        />
                                        <p className="text-xs text-slate-500 mt-1">Ez lesz az alapértelmezett ár</p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-400 mb-1">Akciós ár (opcionális)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={formData.salePrice || ''}
                                            onChange={e => setFormData({ ...formData, salePrice: e.target.value })}
                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                            placeholder="Nincs akció"
                                        />
                                    </div>
                                </div>

                                {formData.costPrice && formData.retailPrice && (
                                    <div className="p-4 bg-emerald-500/10 border border-emerald-500/50 rounded-xl">
                                        <div className="text-sm text-emerald-400 mb-1">Haszonkulcs:</div>
                                        <div className="text-2xl font-bold text-emerald-400">
                                            {Math.round(((parseInt(formData.retailPrice) - parseInt(formData.costPrice)) / parseInt(formData.costPrice)) * 100)}%
                                        </div>
                                    </div>
                                )}
                            </>
                        )}

                        {/* SUPPLIER TAB */}
                        {activeTab === 'supplier' && (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Szállító neve</label>
                                    <input
                                        type="text"
                                        value={formData.supplier}
                                        onChange={e => setFormData({ ...formData, supplier: e.target.value })}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                        placeholder="Pl: Agrár Kft."
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Szállítói cikkszám</label>
                                    <input
                                        type="text"
                                        value={formData.supplierCode}
                                        onChange={e => setFormData({ ...formData, supplierCode: e.target.value })}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                        placeholder="Pl: AGR-FG-10"
                                    />
                                </div>
                            </>
                        )}

                        {/* PRO VARIATIONS TAB */}
                        {activeTab === 'variations' && (
                            <div className="space-y-6">
                                {!product?.id ? (
                                    <div className="p-4 bg-yellow-500/10 border border-yellow-500/50 rounded-xl text-yellow-400 text-center">
                                        ⚠️ A variációk kezeléséhez először mentsd el a terméket!
                                    </div>
                                ) : (
                                    <>
                                        {/* Generator Section */}
                                        <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                                            <h4 className="text-lg font-bold text-slate-200 mb-3">Variáció Generátor</h4>
                                            <div className="space-y-3">
                                                {generatorAttributes.map((attr, idx) => (
                                                    <div key={idx} className="flex gap-2 items-start">
                                                        <input
                                                            type="text"
                                                            placeholder="Attribútum (pl. Méret)"
                                                            value={attr.name}
                                                            onChange={e => handleAttributeChange(idx, 'name', e.target.value)}
                                                            className="w-1/3 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 text-sm"
                                                        />
                                                        <input
                                                            type="text"
                                                            placeholder="Értékek vesszővel elválasztva (pl. S, M, L)"
                                                            value={attr.values}
                                                            onChange={e => handleAttributeChange(idx, 'values', e.target.value)}
                                                            className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 text-sm"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveAttribute(idx)}
                                                            className="p-2 text-slate-500 hover:text-red-400"
                                                            title="Törlés"
                                                        >
                                                            ✕
                                                        </button>
                                                    </div>
                                                ))}
                                                <div className="flex gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={handleAddAttribute}
                                                        className="text-sm text-emerald-400 hover:text-emerald-300 font-medium"
                                                    >
                                                        + Új attribútum
                                                    </button>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={handleGenerateVariants}
                                                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold transition mt-2"
                                                >
                                                    ⚡ Variációk Generálása
                                                </button>
                                            </div>
                                        </div>

                                        {/* Bulk Actions Toolbar */}
                                        <div className="bg-slate-800 p-3 rounded-xl border border-slate-700 flex gap-4 items-center flex-wrap">
                                            <div className="text-sm font-bold text-slate-300">Tömeges műveletek:</div>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="number"
                                                    placeholder="Ár (Ft)"
                                                    value={bulkPrice}
                                                    onChange={e => setBulkPrice(e.target.value)}
                                                    className="w-24 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-white"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => handleBulkUpdate('price')}
                                                    className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-sm"
                                                >
                                                    Ár beállítása
                                                </button>
                                            </div>
                                            <div className="w-px h-6 bg-slate-600"></div>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="number"
                                                    placeholder="Készlet"
                                                    value={bulkStock}
                                                    onChange={e => setBulkStock(e.target.value)}
                                                    className="w-24 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-white"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => handleBulkUpdate('stock')}
                                                    className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-sm"
                                                >
                                                    Készlet beállítása
                                                </button>
                                            </div>
                                        </div>

                                        {/* Variants List */}
                                        <div>
                                            <h4 className="text-lg font-bold text-slate-200 mb-3">Létrehozott Variációk ({variants.length})</h4>
                                            <div className="bg-slate-800/50 rounded-xl overflow-hidden border border-slate-700">
                                                <table className="w-full text-left text-sm">
                                                    <thead className="bg-slate-800 text-slate-400">
                                                        <tr>
                                                            <th className="p-3">Variáció</th>
                                                            <th className="p-3">SKU</th>
                                                            <th className="p-3 text-right">Készlet</th>
                                                            <th className="p-3 text-right">Ár</th>
                                                            <th className="p-3 text-center">Műveletek</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-700">
                                                        {variants.map(variant => (
                                                            <tr key={variant.id} className="hover:bg-slate-800/30">
                                                                <td className="p-3">
                                                                    <div className="font-medium text-slate-200">{variant.variantValue}</div>
                                                                    <div className="text-xs text-slate-500">{variant.variantType}</div>
                                                                </td>
                                                                <td className="p-3 text-slate-400 font-mono text-xs">{variant.sku}</td>
                                                                <td className="p-3 text-right">
                                                                    <input
                                                                        type="number"
                                                                        value={variant.stock}
                                                                        onChange={(e) => onSave({ ...variant, stock: parseInt(e.target.value) || 0 }, true)}
                                                                        className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-right text-slate-200 text-xs"
                                                                    />
                                                                </td>
                                                                <td className="p-3 text-right">
                                                                    <input
                                                                        type="number"
                                                                        value={variant.retailPrice || variant.price}
                                                                        onChange={(e) => onSave({ ...variant, retailPrice: parseInt(e.target.value) || 0, price: parseInt(e.target.value) || 0 }, true)}
                                                                        className="w-20 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-right text-emerald-400 font-bold text-xs"
                                                                    />
                                                                </td>
                                                                <td className="p-3 text-center">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => onDelete && onDelete(variant.id)}
                                                                        className="text-red-400 hover:text-red-300 transition"
                                                                        title="Törlés"
                                                                    >
                                                                        🗑️
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                        {variants.length === 0 && (
                                                            <tr>
                                                                <td colSpan="5" className="p-4 text-center text-slate-500">
                                                                    Nincsenek variációk. Használd a generátort fennebb!
                                                                </td>
                                                            </tr>
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        )}

                        {/* LINKED PRODUCTS TAB */}
                        {activeTab === 'linked' && (
                            <div className="space-y-6">
                                <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl">
                                    <p className="text-blue-400 text-sm">
                                        🔗 Itt adhatsz hozzá kapcsolódó termékeket (pl. Lapát nyél a Lapát fejhez).
                                        Ezek megjelenhetnek ajánlásként az eladásnál.
                                    </p>
                                </div>

                                {/* Search */}
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Termék keresése</label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={linkedSearch}
                                            onChange={e => setLinkedSearch(e.target.value)}
                                            placeholder="Keresés név vagy SKU alapján..."
                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                        />
                                        {searchResults.length > 0 && (
                                            <div className="absolute top-full left-0 right-0 mt-1 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-10 overflow-hidden">
                                                {searchResults.map(res => (
                                                    <button
                                                        key={res.id}
                                                        type="button"
                                                        onClick={() => { handleLinkProduct(res.id); setLinkedSearch(""); }}
                                                        className="w-full text-left px-4 py-3 hover:bg-slate-700 flex justify-between items-center group"
                                                    >
                                                        <div>
                                                            <div className="text-slate-200 font-medium">{res.name}</div>
                                                            <div className="text-xs text-slate-500">{res.sku}</div>
                                                        </div>
                                                        <span className="text-emerald-400 opacity-0 group-hover:opacity-100 transition">+ Hozzáadás</span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* List */}
                                <div>
                                    <h4 className="text-lg font-bold text-slate-200 mb-3">Kapcsolódó Termékek</h4>
                                    <div className="space-y-2">
                                        {getLinkedProductsList().map(linked => (
                                            <div key={linked.id} className="flex items-center justify-between p-3 bg-slate-800 rounded-xl border border-slate-700">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-lg bg-slate-700 flex items-center justify-center text-xl">
                                                        📦
                                                    </div>
                                                    <div>
                                                        <div className="font-medium text-slate-200">{linked.name}</div>
                                                        <div className="text-xs text-slate-500">{linked.sku} | {parseInt(linked.retailPrice || linked.price).toLocaleString('hu-HU')} Ft</div>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleUnlinkProduct(linked.id)}
                                                    className="p-2 text-slate-500 hover:text-red-400 transition"
                                                    title="Eltávolítás"
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        ))}
                                        {getLinkedProductsList().length === 0 && (
                                            <div className="text-center p-8 border-2 border-dashed border-slate-800 rounded-xl text-slate-500">
                                                Nincsenek kapcsolódó termékek hozzáadva.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Action Buttons */}
                        <div className="pt-4 flex gap-3 border-t border-slate-800 shrink-0">
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-medium hover:bg-slate-700 transition"
                            >
                                Mégse
                            </button>
                            <button
                                type="submit"
                                className="flex-1 py-3 rounded-xl bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 transition"
                            >
                                💾 Mentés
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}


// 📂 INTERAKTÍV KATEGÓRIA FA
function CategoryManager({ onClose, categories, setCategories, products }) {
    const [newCategoryName, setNewCategoryName] = React.useState("");
    const [selectedParent, setSelectedParent] = React.useState(null);
    const [selectedColor, setSelectedColor] = React.useState("#10b981");
    const [expandedNodes, setExpandedNodes] = React.useState(new Set());
    const [editingId, setEditingId] = React.useState(null);
    const [editForm, setEditForm] = React.useState({ name: "", parentId: null, color: "" });

    const colors = ["#10b981", "#3b82f6", "#ef4444", "#f59e0b", "#8b5cf6", "#ec4899", "#64748b"];

    // Calculate product counts for each category
    const getCategoryProductCount = React.useCallback((catName) => {
        if (!products) return 0;

        // Get all descendant categories
        const getDescendants = (name) => {
            const descendants = new Set([name]);
            const catObj = categories.find(c => c.name === name);
            if (catObj) {
                const children = categories.filter(c => c.parentId === catObj.id);
                children.forEach(child => {
                    getDescendants(child.name).forEach(d => descendants.add(d));
                });
            }
            return descendants;
        };

        const targetCats = getDescendants(catName);
        return products.filter(p => targetCats.has(p.category)).length;
    }, [products, categories]);

    const handleAdd = (e) => {
        e.preventDefault();
        if (!newCategoryName) return;

        const newCat = {
            id: Date.now().toString(),
            name: newCategoryName,
            parentId: selectedParent,
            color: selectedColor,
            icon: null
        };

        setCategories([...categories, newCat]);
        setNewCategoryName("");
    };

    const handleDelete = (catId) => {
        const hasChildren = categories.some(c => c.parentId === catId);
        if (hasChildren) {
            alert("Nem törölhető! Ez a kategória alkategóriákat tartalmaz.");
            return;
        }

        if (confirm(`Biztosan törölni szeretnéd ezt a kategóriát?`)) {
            setCategories(categories.filter(c => c.id !== catId));
        }
    };

    const startEdit = (cat) => {
        setEditingId(cat.id);
        setEditForm({ name: cat.name, parentId: cat.parentId, color: cat.color });
    };

    const saveEdit = () => {
        if (!editForm.name) return;

        setCategories(categories.map(c =>
            c.id === editingId
                ? { ...c, name: editForm.name, parentId: editForm.parentId, color: editForm.color }
                : c
        ));
        setEditingId(null);
    };

    const cancelEdit = () => {
        setEditingId(null);
    };

    const toggleNode = (catId) => {
        const newExpanded = new Set(expandedNodes);
        if (newExpanded.has(catId)) {
            newExpanded.delete(catId);
        } else {
            newExpanded.add(catId);
        }
        setExpandedNodes(newExpanded);
    };

    // Recursive tree node component
    const CategoryNode = ({ category, depth = 0 }) => {
        const children = categories.filter(c => c.parentId === category.id);
        const hasChildren = children.length > 0;
        const isExpanded = expandedNodes.has(category.id);
        const isEditing = editingId === category.id;
        const productCount = getCategoryProductCount(category.name);

        return (
            <>
                <div className="flex items-center gap-2 p-2 bg-slate-800/30 rounded-lg hover:bg-slate-800/50 transition group"
                    style={{ paddingLeft: `${depth * 20}px` }}>
                    {/* Expand/Collapse */}
                    {hasChildren && (
                        <button
                            onClick={() => toggleNode(category.id)}
                            className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-slate-200 transition"
                        >
                            {isExpanded ? '▼' : '▶'}
                        </button>
                    )}
                    {!hasChildren && <div className="w-5" />}

                    {/* Color indicator */}
                    <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: category.color }}></div>

                    {/* Content */}
                    {isEditing ? (
                        <div className="flex-1 flex gap-2 items-center">
                            <input
                                type="text"
                                value={editForm.name}
                                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                className="flex-1 bg-slate-900 border border-emerald-500 rounded px-2 py-1 text-sm text-slate-200 focus:outline-none"
                                autoFocus
                            />
                            <select
                                value={editForm.parentId || ""}
                                onChange={(e) => setEditForm({ ...editForm, parentId: e.target.value || null })}
                                className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-slate-300"
                            >
                                <option value="">Főkategória</option>
                                {categories.filter(c => c.id !== category.id).map(c => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                            <div className="flex gap-1">
                                {colors.map(color => (
                                    <button
                                        key={color}
                                        type="button"
                                        onClick={() => setEditForm({ ...editForm, color })}
                                        className={`w-4 h-4 rounded-full border ${editForm.color === color ? 'border-white' : 'border-transparent'}`}
                                        style={{ backgroundColor: color }}
                                    />
                                ))}
                            </div>
                            <button onClick={saveEdit} className="text-emerald-400 hover:text-emerald-300 text-sm px-2">✓</button>
                            <button onClick={cancelEdit} className="text-red-400 hover:text-red-300 text-sm px-2">✕</button>
                        </div>
                    ) : (
                        <>
                            <div className="flex-1">
                                <span className="font-medium text-slate-200" style={{ color: category.color }}>
                                    {category.name}
                                </span>
                                {productCount > 0 && (
                                    <span className="ml-2 text-xs text-slate-500">({productCount})</span>
                                )}
                            </div>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                                <button
                                    onClick={() => startEdit(category)}
                                    className="text-slate-500 hover:text-blue-400 transition p-1 text-sm"
                                    title="Szerkesztés"
                                >
                                    ✏️
                                </button>
                                <button
                                    onClick={() => handleDelete(category.id)}
                                    className="text-slate-500 hover:text-red-400 transition p-1 text-sm"
                                    title="Törlés"
                                >
                                    🗑️
                                </button>
                            </div>
                        </>
                    )}
                </div>

                {/* Children */}
                {hasChildren && isExpanded && (
                    <div className="ml-2">
                        {children.map(child => (
                            <CategoryNode key={child.id} category={child} depth={depth + 1} />
                        ))}
                    </div>
                )}
            </>
        );
    };

    const rootCategories = categories.filter(c => !c.parentId);

    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl animate-slide-up flex flex-col max-h-[90vh]">
                <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                    <div>
                        <h3 className="text-xl font-bold text-slate-100">Kategória Fa</h3>
                        <p className="text-sm text-slate-400 mt-1">Interaktív hierarchikus kategória kezelő</p>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition text-2xl">✕</button>
                </div>

                <div className="p-6 flex-1 overflow-auto flex gap-6">
                    {/* Add Form */}
                    <div className="w-1/3 space-y-4">
                        <h4 className="font-bold text-slate-300">Új kategória</h4>
                        <form onSubmit={handleAdd} className="space-y-3">
                            <div>
                                <label className="text-xs text-slate-500">Név</label>
                                <input
                                    type="text"
                                    value={newCategoryName}
                                    onChange={(e) => setNewCategoryName(e.target.value)}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                    placeholder="Kategória neve"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-slate-500">Szülő kategória</label>
                                <select
                                    value={selectedParent || ""}
                                    onChange={(e) => setSelectedParent(e.target.value || null)}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                                >
                                    <option value="">(Nincs - Főkategória)</option>
                                    {categories.map(c => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs text-slate-500">Szín</label>
                                <div className="flex flex-wrap gap-2 mt-1">
                                    {colors.map(color => (
                                        <button
                                            key={color}
                                            type="button"
                                            onClick={() => setSelectedColor(color)}
                                            className={`w-6 h-6 rounded-full border-2 ${selectedColor === color ? 'border-white' : 'border-transparent'}`}
                                            style={{ backgroundColor: color }}
                                        />
                                    ))}
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={!newCategoryName}
                                className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-700 disabled:text-slate-500 text-slate-950 font-bold py-2 rounded-xl transition"
                            >
                                + Hozzáadás
                            </button>
                        </form>
                    </div>

                    {/* Tree View */}
                    <div className="flex-1 space-y-2 overflow-y-auto pr-2">
                        <div className="flex justify-between items-center mb-2">
                            <h4 className="font-bold text-slate-300">Kategóriák ({categories.length})</h4>
                            <button
                                onClick={() => setExpandedNodes(new Set(categories.map(c => c.id)))}
                                className="text-xs text-slate-500 hover:text-slate-300 transition"
                            >
                                Összes kinyit
                            </button>
                        </div>
                        {rootCategories.map(cat => (
                            <CategoryNode key={cat.id} category={cat} depth={0} />
                        ))}
                        {categories.length === 0 && (
                            <div className="text-center text-slate-500 py-10">
                                Nincs még kategória létrehozva.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

// 💳 FIZETÉSI MODAL (MODERN)
function PaymentModal({ isOpen, onClose, cart, subtotal, formatHuf, clearCart }) {
    if (!isOpen) return null;

    // --- State ---
    const [step, setStep] = React.useState('payment'); // 'payment' | 'receipt'
    const [payments, setPayments] = React.useState([]);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = React.useState("cash");
    const [paymentAmount, setPaymentAmount] = React.useState("");
    const [discount, setDiscount] = React.useState({ type: null, value: 0 });
    const [selectedCustomer, setSelectedCustomer] = React.useState(null);
    const [customerSearch, setCustomerSearch] = React.useState("");

    // --- Mock Data ---
    const mockCustomers = [
        { id: 1, name: "Kovács János", email: "janos@example.com", points: 150 },
        { id: 2, name: "Nagy Éva", email: "eva@example.com", points: 320 },
        { id: 3, name: "Tóth Péter", email: "peter@example.com", points: 50 },
        { id: 4, name: "Szabó Anna", email: "anna@example.com", points: 1200 },
        { id: 5, name: "Varga Gábor", email: "gabor@example.com", points: 0 },
    ];

    // --- Calculations ---
    const vatRate = 0.27;

    const discountAmount = React.useMemo(() => {
        if (!discount.type || !discount.value) return 0;
        if (discount.type === 'percent') {
            return Math.round(subtotal * (discount.value / 100));
        }
        return discount.value;
    }, [subtotal, discount]);

    const totalAfterDiscount = subtotal - discountAmount;

    const applyHungarianRounding = (amount) => {
        const lastDigit = amount % 10;
        if (lastDigit === 0 || lastDigit === 5) return amount;
        if (lastDigit < 3) return amount - lastDigit;
        if (lastDigit < 8) return amount + (5 - lastDigit);
        return amount + (10 - lastDigit);
    };

    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
    const finalTotal = totalAfterDiscount;
    const remainingRaw = finalTotal - totalPaid;

    const remainingToPay = selectedPaymentMethod === 'cash'
        ? applyHungarianRounding(remainingRaw > 0 ? remainingRaw : 0)
        : (remainingRaw > 0 ? remainingRaw : 0);

    const currentRounding = selectedPaymentMethod === 'cash' ? remainingToPay - remainingRaw : 0;

    const inputAmount = parseFloat(paymentAmount) || 0;
    const changeAmount = (selectedPaymentMethod === 'cash' && inputAmount > remainingToPay)
        ? inputAmount - remainingToPay
        : 0;

    // --- Handlers ---

    const handleNumpadPress = (value) => {
        if (value === 'C') {
            setPaymentAmount("");
        } else if (value === 'backspace') {
            setPaymentAmount(prev => prev.slice(0, -1));
        } else if (value === '00') {
            setPaymentAmount(prev => prev + "00");
        } else if (value === '000') {
            setPaymentAmount(prev => prev + "000");
        } else {
            setPaymentAmount(prev => prev + value);
        }
    };

    const handleExactAmount = () => {
        setPaymentAmount(remainingToPay.toString());
    };

    const handleAddPayment = () => {
        const amount = parseFloat(paymentAmount);
        if (!amount || amount <= 0) return;

        let amountToRegister = amount;
        if (amount > remainingToPay) {
            amountToRegister = remainingToPay;
        }

        const newPayment = {
            method: selectedPaymentMethod,
            amount: amountToRegister,
            inputAmount: amount,
            rounding: selectedPaymentMethod === 'cash' ? currentRounding : 0
        };

        setPayments([...payments, newPayment]);
        setPaymentAmount("");
    };

    const handleRemovePayment = (index) => {
        const newPayments = [...payments];
        newPayments.splice(index, 1);
        setPayments(newPayments);
    };

    const handleCompleteTransaction = () => {
        const paymentDetails = {
            payments,
            subtotal,
            discount: discountAmount,
            total: finalTotal,
            customer: selectedCustomer,
            timestamp: Date.now(),
            items: cart.map(item => ({
                name: item.product.name,
                qty: item.qty,
                price: item.product.price
            }))
        };

        const history = JSON.parse(localStorage.getItem("gazda_payment_history") || "[]");
        history.push(paymentDetails);
        localStorage.setItem("gazda_payment_history", JSON.stringify(history));

        setStep('receipt');
        clearCart();
    };

    const handleClose = () => {
        setStep('payment');
        setPayments([]);
        setPaymentAmount("");
        setDiscount({ type: null, value: 0 });
        setSelectedCustomer(null);
        onClose();
    };

    // --- Render ---

    if (step === 'receipt') {
        return (
            <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
                <div className="w-full max-w-md bg-white text-slate-900 rounded-2xl shadow-2xl animate-slide-up flex flex-col max-h-[90vh] overflow-hidden">
                    <div className="p-6 bg-emerald-500 text-white text-center">
                        <div className="text-4xl mb-2">✅</div>
                        <h3 className="text-2xl font-bold">Sikeres Fizetés!</h3>
                    </div>

                    <div className="p-6 flex-1 overflow-auto space-y-4 text-sm">
                        <div className="text-center border-b border-slate-200 pb-4">
                            <div className="font-bold text-lg">Gazda Plusz</div>
                            <div className="text-slate-500">1234 Budapest, Fő utca 1.</div>
                            <div className="text-slate-500">{new Date().toLocaleString()}</div>
                        </div>

                        {selectedCustomer && (
                            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                                <div className="font-bold text-slate-700">Vevő: {selectedCustomer.name}</div>
                                <div className="text-slate-500">{selectedCustomer.email}</div>
                            </div>
                        )}

                        <div className="space-y-2">
                            {cart.map((item, i) => (
                                <div key={i} className="flex justify-between">
                                    <span>{item.qty}x {item.product.name}</span>
                                    <span className="font-medium">{formatHuf(item.product.price * item.qty)}</span>
                                </div>
                            ))}
                        </div>

                        <div className="border-t border-slate-200 pt-2 space-y-1">
                            <div className="flex justify-between text-slate-600">
                                <span>Részösszeg</span>
                                <span>{formatHuf(subtotal)}</span>
                            </div>
                            {discountAmount > 0 && (
                                <div className="flex justify-between text-emerald-600">
                                    <span>Kedvezmény</span>
                                    <span>-{formatHuf(discountAmount)}</span>
                                </div>
                            )}
                            <div className="flex justify-between text-xl font-bold pt-2 border-t border-slate-200">
                                <span>Végösszeg</span>
                                <span>{formatHuf(finalTotal)}</span>
                            </div>
                        </div>

                        <div className="bg-slate-100 p-3 rounded-lg space-y-1">
                            {payments.map((p, i) => (
                                <div key={i} className="flex justify-between text-slate-700">
                                    <span>{p.method === 'cash' ? 'Készpénz' : p.method === 'card' ? 'Bankkártya' : 'Egyéb'}</span>
                                    <span>{formatHuf(p.amount)}</span>
                                </div>
                            ))}
                            {payments.some(p => p.method === 'cash' && p.inputAmount > p.amount) && (
                                <div className="flex justify-between text-slate-500 pt-1 border-t border-slate-200 mt-1">
                                    <span>Visszajáró</span>
                                    <span>{formatHuf(payments.reduce((sum, p) => sum + (p.inputAmount - p.amount), 0))}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="p-6 border-t border-slate-100 bg-slate-50 flex gap-3">
                        <button
                            onClick={() => window.print()}
                            className="flex-1 py-3 rounded-xl bg-slate-200 text-slate-700 font-bold hover:bg-slate-300 transition"
                        >
                            🖨️ Nyomtatás
                        </button>
                        <button
                            onClick={handleClose}
                            className="flex-1 py-3 rounded-xl bg-emerald-500 text-white font-bold hover:bg-emerald-600 transition"
                        >
                            Új tranzakció
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            <div className="w-full max-w-7xl h-[90vh] bg-slate-900/90 border border-slate-700 rounded-3xl shadow-2xl animate-slide-up flex flex-col overflow-hidden">

                {/* Header */}
                <div className="px-8 py-5 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
                    <div>
                        <h3 className="text-2xl font-bold text-slate-100 flex items-center gap-3">
                            <span className="bg-emerald-500/20 text-emerald-400 p-2 rounded-lg">💳</span>
                            Fizetés
                        </h3>
                    </div>
                    <button onClick={onClose} className="h-10 w-10 rounded-full bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white transition flex items-center justify-center text-xl">✕</button>
                </div>

                {/* Main Content Grid */}
                <div className="flex-1 grid grid-cols-12 gap-0 overflow-hidden">

                    {/* LEFT COLUMN: Methods & Customer (3 cols) */}
                    <div className="col-span-3 border-r border-slate-800 p-6 flex flex-col gap-6 bg-slate-900/30 overflow-y-auto">

                        {/* Customer Selection */}
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Vevő</label>
                            {selectedCustomer ? (
                                <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl relative group">
                                    <div className="font-bold text-emerald-400 text-lg">{selectedCustomer.name}</div>
                                    <div className="text-sm text-emerald-300/70">{selectedCustomer.email}</div>
                                    <div className="mt-2 inline-block bg-emerald-500/20 text-emerald-300 text-xs px-2 py-1 rounded-md font-mono">
                                        {selectedCustomer.points} pont
                                    </div>
                                    <button
                                        onClick={() => setSelectedCustomer(null)}
                                        className="absolute top-2 right-2 text-emerald-500/50 hover:text-emerald-400 p-1"
                                    >✕</button>
                                </div>
                            ) : (
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-500">🔍</div>
                                    <input
                                        type="text"
                                        value={customerSearch}
                                        onChange={(e) => setCustomerSearch(e.target.value)}
                                        placeholder="Vevő keresése..."
                                        className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-4 py-3 text-slate-200 focus:outline-none focus:border-emerald-500 transition"
                                    />
                                    {customerSearch.length > 0 && (
                                        <div className="absolute top-full left-0 right-0 mt-2 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-20 max-h-48 overflow-y-auto">
                                            {mockCustomers.filter(c => c.name.toLowerCase().includes(customerSearch.toLowerCase())).map(c => (
                                                <button
                                                    key={c.id}
                                                    onClick={() => { setSelectedCustomer(c); setCustomerSearch(""); }}
                                                    className="w-full text-left px-4 py-3 hover:bg-slate-700 text-slate-300 border-b border-slate-700/50 last:border-0"
                                                >
                                                    <div className="font-bold text-slate-200">{c.name}</div>
                                                    <div className="text-xs text-slate-500">{c.email}</div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Payment Methods */}
                        <div className="flex-1 space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Fizetési mód</label>
                            <div className="space-y-2">
                                {[
                                    { id: "cash", icon: "💵", label: "Készpénz", color: "emerald" },
                                    { id: "card", icon: "💳", label: "Bankkártya", color: "blue" },
                                    { id: "transfer", icon: "🏦", label: "Átutalás", color: "purple" },
                                    { id: "szep", icon: "🎁", label: "Szép kártya", color: "amber" }
                                ].map(method => (
                                    <button
                                        key={method.id}
                                        onClick={() => { setSelectedPaymentMethod(method.id); setPaymentAmount(""); }}
                                        className={`w-full p-4 rounded-xl text-left transition flex items-center gap-4 border ${selectedPaymentMethod === method.id
                                            ? `bg-${method.color}-500/10 border-${method.color}-500/50 text-${method.color}-400 shadow-[0_0_20px_rgba(0,0,0,0.3)]`
                                            : "bg-slate-800 border-transparent text-slate-400 hover:bg-slate-700 hover:text-slate-200"
                                            }`}
                                    >
                                        <div className={`text-2xl ${selectedPaymentMethod === method.id ? "scale-110" : "grayscale opacity-50"} transition`}>{method.icon}</div>
                                        <div className="font-bold text-lg">{method.label}</div>
                                        {selectedPaymentMethod === method.id && <div className="ml-auto text-xl">●</div>}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Discount */}
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Kedvezmény</label>
                            <div className="flex gap-2">
                                <select
                                    value={discount.type || ""}
                                    onChange={(e) => setDiscount({ ...discount, type: e.target.value || null })}
                                    className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-300 text-sm focus:outline-none focus:border-emerald-500"
                                >
                                    <option value="">Nincs</option>
                                    <option value="percent">%</option>
                                    <option value="fixed">Ft</option>
                                </select>
                                {discount.type && (
                                    <input
                                        type="number"
                                        value={discount.value || ""}
                                        onChange={(e) => setDiscount({ ...discount, value: parseFloat(e.target.value) || 0 })}
                                        placeholder="0"
                                        className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                                    />
                                )}
                            </div>
                        </div>
                    </div>

                    {/* CENTER COLUMN: Numpad & Input (5 cols) */}
                    <div className="col-span-5 p-8 flex flex-col gap-6 bg-slate-950/30">

                        {/* Display */}
                        <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 text-right shadow-inner relative overflow-hidden">
                            <div className="text-slate-500 text-sm font-medium uppercase tracking-wider mb-1">
                                {remainingRaw <= 0 ? "Visszajáró számítás" : "Kapott összeg"}
                            </div>
                            <div className="text-5xl font-mono font-bold text-white tracking-tight">
                                {paymentAmount ? formatHuf(parseFloat(paymentAmount)).replace(' Ft', '') : <span className="text-slate-700">0</span>}
                                <span className="text-xl text-slate-500 ml-2">Ft</span>
                            </div>
                            {/* Visual indicator for remaining */}
                            {remainingRaw > 0 && (
                                <div className="absolute bottom-0 left-0 h-1 bg-slate-800 w-full">
                                    <div
                                        className="h-full bg-emerald-500 transition-all duration-500"
                                        style={{ width: `${Math.min(100, (parseFloat(paymentAmount || 0) / remainingToPay) * 100)}%` }}
                                    />
                                </div>
                            )}
                        </div>

                        {/* Exact Amount Button */}
                        {remainingRaw > 0 && (
                            <button
                                onClick={handleExactAmount}
                                className="w-full py-4 rounded-xl bg-slate-800 border border-slate-700 text-emerald-400 font-bold text-lg hover:bg-emerald-500/10 hover:border-emerald-500/50 transition flex items-center justify-center gap-2 group"
                            >
                                <span>Pontos összeg:</span>
                                <span className="text-white group-hover:scale-105 transition">{formatHuf(remainingToPay)}</span>
                            </button>
                        )}

                        {/* Quick Amounts - Banknote Images (2x3 Grid) */}
                        {selectedPaymentMethod === 'cash' && (
                            <div className="grid grid-cols-3 gap-2">
                                {[500, 1000, 2000, 5000, 10000, 20000].map(amount => (
                                    <button
                                        key={amount}
                                        onClick={() => setPaymentAmount(String(amount))}
                                        className="relative overflow-hidden rounded-lg border-2 border-slate-700 hover:border-emerald-400 transition-all hover:scale-105 active:scale-95 shadow-lg hover:shadow-emerald-500/20 bg-slate-800 p-1"
                                        style={{ aspectRatio: '2.5/1' }}
                                    >
                                        <img
                                            src={`images/banknotes/${amount}.png`}
                                            alt={`${amount} Ft`}
                                            className="w-full h-full object-contain rounded"
                                        />
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Numpad */}
                        <div className="flex-1 grid grid-cols-3 gap-3">
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                                <button
                                    key={n}
                                    onClick={() => handleNumpadPress(n.toString())}
                                    className="rounded-2xl bg-slate-800 text-3xl font-bold text-slate-200 hover:bg-slate-700 active:bg-slate-600 transition shadow-lg shadow-black/20"
                                >
                                    {n}
                                </button>
                            ))}
                            <button onClick={() => handleNumpadPress('00')} className="rounded-2xl bg-slate-800 text-xl font-bold text-slate-400 hover:bg-slate-700 active:bg-slate-600 transition">00</button>
                            <button onClick={() => handleNumpadPress('0')} className="rounded-2xl bg-slate-800 text-3xl font-bold text-slate-200 hover:bg-slate-700 active:bg-slate-600 transition">0</button>
                            <button onClick={() => handleNumpadPress('000')} className="rounded-2xl bg-slate-800 text-xl font-bold text-slate-400 hover:bg-slate-700 active:bg-slate-600 transition">000</button>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <button onClick={() => handleNumpadPress('C')} className="py-4 rounded-2xl bg-slate-800/50 text-xl font-bold text-amber-500 hover:bg-amber-500/10 transition border border-amber-500/20">TÖRLÉS</button>
                            <button onClick={() => handleNumpadPress('backspace')} className="py-4 rounded-2xl bg-slate-800/50 text-xl font-bold text-slate-400 hover:bg-slate-700 transition border border-slate-700">⌫</button>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Summary (4 cols) */}
                    <div className="col-span-4 bg-slate-900/80 border-l border-slate-800 flex flex-col">

                        {/* Cart Items (Scrollable) */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-4">
                            <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Kosár tartalom</h4>
                            {cart.map((item, i) => (
                                <div key={i} className="flex justify-between items-start group">
                                    <div className="flex-1">
                                        <div className="text-slate-300 font-medium group-hover:text-white transition">{item.product.name}</div>
                                        <div className="text-xs text-slate-500">{item.qty} x {formatHuf(item.product.price)}</div>
                                    </div>
                                    <div className="text-slate-300 font-mono">{formatHuf(item.product.price * item.qty)}</div>
                                </div>
                            ))}
                        </div>

                        {/* Totals & Actions (Pinned Bottom) */}
                        <div className="p-6 bg-slate-900 border-t border-slate-800 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] z-10">

                            {/* Financial Summary */}
                            <div className="space-y-2 mb-6">
                                <div className="flex justify-between text-slate-400 text-sm">
                                    <span>Részösszeg</span>
                                    <span>{formatHuf(subtotal)}</span>
                                </div>
                                {discountAmount > 0 && (
                                    <div className="flex justify-between text-amber-400 text-sm">
                                        <span>Kedvezmény</span>
                                        <span>-{formatHuf(discountAmount)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between items-end pt-2 border-t border-slate-800">
                                    <span className="text-slate-300 font-bold">Végösszeg</span>
                                    <span className="text-3xl font-bold text-emerald-400">{formatHuf(finalTotal)}</span>
                                </div>
                            </div>

                            {/* Payments List */}
                            {payments.length > 0 && (
                                <div className="mb-4 space-y-2 max-h-32 overflow-y-auto">
                                    {payments.map((p, i) => (
                                        <div key={i} className="flex justify-between items-center bg-slate-800/50 p-2 rounded-lg border border-slate-700/50 text-sm">
                                            <div className="flex items-center gap-2">
                                                <span>{p.method === 'cash' ? '💵' : p.method === 'card' ? '💳' : '🔹'}</span>
                                                <span className="text-slate-300">{formatHuf(p.amount)}</span>
                                            </div>
                                            <button onClick={() => handleRemovePayment(i)} className="text-red-400 hover:text-red-300 px-2">✕</button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Remaining / Change */}
                            <div className="mb-4 text-center">
                                {remainingRaw > 0 ? (
                                    <div className="text-red-500 font-bold text-xl">
                                        {payments.length > 0 ? "Még" : ""} Fizetendő: <span className="text-2xl text-red-400">{formatHuf(remainingToPay)}</span>
                                    </div>
                                ) : (
                                    <div className="text-emerald-400 font-bold text-xl">
                                        Fizetve ✓
                                    </div>
                                )}
                                {selectedPaymentMethod === "cash" && parseFloat(paymentAmount) > remainingToPay && remainingRaw > 0 && (
                                    <div className="text-sky-300 font-bold text-2xl mt-2 animate-pulse drop-shadow-[0_0_8px_rgba(125,211,252,0.6)]">
                                        💸 Visszajáró: {formatHuf(parseFloat(paymentAmount) - remainingToPay)}
                                    </div>
                                )}
                            </div>

                            {/* Main Action Button */}
                            {remainingRaw > 0 ? (
                                <button
                                    onClick={handleAddPayment}
                                    disabled={!paymentAmount || parseFloat(paymentAmount) <= 0}
                                    className="w-full py-4 rounded-xl bg-sky-500 text-slate-950 text-xl font-bold hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-600 transition shadow-lg shadow-sky-900/20"
                                >
                                    Hozzáadás
                                </button>
                            ) : (
                                <button
                                    onClick={handleCompleteTransaction}
                                    className="w-full py-4 rounded-xl bg-emerald-500 text-slate-950 text-xl font-bold hover:bg-emerald-400 transition shadow-lg shadow-emerald-900/20 animate-bounce-subtle"
                                >
                                    ✓ Fizetés lezárása
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div >
    );
}


// 🏷️ CÍMKESZERKESZTŐ MODAL
function LabelEditorModal({ isOpen, onClose, products }) {
    if (!isOpen) return null;

    const [settings, setSettings] = React.useState({
        width: 50, // mm
        height: 30, // mm
        showName: true,
        showPrice: true,
        showSKU: true,
        showBarcode: true,
        showSupplier: false,
        fontSizeName: 12, // pt
        fontSizePrice: 18, // pt
        // Pro Features
        showQR: false,
        badgeText: "",
        customText: "",
        fontFamily: "sans-serif",
        fontFamily: "sans-serif",
        borderStyle: "dashed",
        // Barcode Settings
        barcodeHeight: 10, // mm
        barcodeScale: 2,
    });

    const templates = {
        default: { width: 50, height: 30, showName: true, showPrice: true, showSKU: true, showBarcode: true, showSupplier: false, fontSizeName: 12, fontSizePrice: 18, showQR: false, badgeText: "", customText: "", fontFamily: "sans-serif", borderStyle: "dashed" },
        promo: { width: 60, height: 40, showName: true, showPrice: true, showSKU: false, showBarcode: false, showSupplier: false, fontSizeName: 14, fontSizePrice: 24, showQR: true, badgeText: "AKCIÓ", customText: "", fontFamily: "sans-serif", borderStyle: "double" },
        minimal: { width: 40, height: 20, showName: true, showPrice: true, showSKU: false, showBarcode: false, showSupplier: false, fontSizeName: 10, fontSizePrice: 14, showQR: false, badgeText: "", customText: "", fontFamily: "monospace", borderStyle: "none" },
        detailed: { width: 70, height: 50, showName: true, showPrice: true, showSKU: true, showBarcode: true, showSupplier: true, fontSizeName: 12, fontSizePrice: 16, showQR: true, badgeText: "", customText: "Minőségét megőrzi:", fontFamily: "serif", borderStyle: "solid" },
    };

    const applyTemplate = (key) => {
        setSettings({ ...settings, ...templates[key] });
    };

    const handlePrint = () => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            alert("A felugró ablakok tiltva vannak. Kérlek engedélyezd őket a nyomtatáshoz.");
            return;
        }

        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Címkék nyomtatása</title>
                <style>
                    body { font-family: ${settings.fontFamily}, sans-serif; margin: 0; padding: 10px; }
                    .labels-grid { display: flex; flex-wrap: wrap; gap: 2mm; }
                    .label {
                        width: ${settings.width}mm;
                        height: ${settings.height}mm;
                        border: 1px ${settings.borderStyle} #000;
                        padding: 2mm;
                        box-sizing: border-box;
                        display: flex;
                        flex-direction: column;
                        justify-content: space-between;
                        align-items: center;
                        text-align: center;
                        page-break-inside: avoid;
                        overflow: hidden;
                        position: relative;
                    }
                    .label-name { font-size: ${settings.fontSizeName}pt; font-weight: bold; line-height: 1.1; max-height: 40%; overflow: hidden; }
                    .label-price { font-size: ${settings.fontSizePrice}pt; font-weight: bold; }
                    .label-meta { font-size: 8pt; color: #000; display: flex; flex-direction: column; gap: 1px; }
                    .badge {
                        position: absolute;
                        top: 0;
                        right: 0;
                        background: black;
                        color: white;
                        font-size: 8px;
                        padding: 2px 4px;
                        font-weight: bold;
                        border-bottom-left-radius: 4px;
                    }
                    .qr-code { width: 25mm; height: 25mm; }
                    @media print {
                        @page { margin: 0; size: auto; }
                        body { padding: 0; }
                        .label { border: ${settings.borderStyle === 'none' ? 'none' : `1px ${settings.borderStyle} #000`}; }
                    }
                </style>
            </head>
            <body>
                <div class="labels-grid">
                    ${products.map(p => `
                        <div class="label">
                            ${settings.badgeText ? `<div class="badge">${settings.badgeText}</div>` : ''}
                            ${settings.showName ? `<div class="label-name">${p.name}</div>` : ''}
                            
                            <div style="display: flex; align-items: center; gap: 5px;">
                                ${settings.showQR
                ? `<img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(p.sku || p.name)}" class="qr-code" style="width: ${settings.height * 0.4}mm; height: ${settings.height * 0.4}mm;" />`
                : ''}
                                <div>
                                    ${settings.showPrice ? `<div class="label-price">${p.price.toLocaleString('hu-HU')} Ft</div>` : ''}
                                    ${settings.customText ? `<div style="font-size: 8pt; margin-top: 2px;">${settings.customText}</div>` : ''}
                                </div>
                            </div>

                            <div class="label-meta">
                                ${settings.showSKU ? `<div>SKU: ${p.sku || '-'}</div>` : ''}
                                ${settings.showBarcode && p.barcode
                ? `<img src="https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(p.barcode)}&scale=${settings.barcodeScale}&height=${settings.barcodeHeight}&incltext=true" style="max-width: 100%; margin-top: 2px;" />`
                : ''}
                                ${settings.showSupplier ? `<div>${p.supplier || ''}</div>` : ''}
                            </div>
                        </div>
                    `).join('')}
                </div>
                <script>
                    window.onload = () => {
                        // Wait for images to load before printing
                        setTimeout(() => {
                            window.print();
                            // window.onafterprint = () => window.close();
                        }, 500);
                    }
                </script>
            </body>
            </html>
        `;

        printWindow.document.write(htmlContent);
        printWindow.document.close();
    };

    return (
        <div className="fixed inset-0 z-[70] bg-black/80 flex items-center justify-center backdrop-blur-sm animate-fade-in">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-5xl h-[90vh] flex overflow-hidden shadow-2xl">
                {/* Sidebar - Settings */}
                <div className="w-80 bg-slate-950 border-r border-slate-800 p-6 overflow-y-auto flex flex-col gap-6">
                    <div>
                        <h3 className="text-lg font-bold text-slate-100 mb-1">Címke beállítások</h3>
                        <p className="text-sm text-slate-400">Testreszabhatod a nyomtatási képet.</p>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">Méretek (mm)</label>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <span className="text-xs text-slate-500">Szélesség</span>
                                    <input
                                        type="number"
                                        value={settings.width}
                                        onChange={(e) => setSettings({ ...settings, width: Number(e.target.value) })}
                                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200"
                                    />
                                </div>
                                <div>
                                    <span className="text-xs text-slate-500">Magasság</span>
                                    <input
                                        type="number"
                                        value={settings.height}
                                        onChange={(e) => setSettings({ ...settings, height: Number(e.target.value) })}
                                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200"
                                    />
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">Betűméretek (pt)</label>
                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-slate-400">Név</span>
                                    <input
                                        type="range" min="6" max="24"
                                        value={settings.fontSizeName}
                                        onChange={(e) => setSettings({ ...settings, fontSizeName: Number(e.target.value) })}
                                        className="w-24 accent-emerald-500"
                                    />
                                    <span className="text-xs text-slate-500 w-6 text-right">{settings.fontSizeName}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-slate-400">Ár</span>
                                    <input
                                        type="range" min="10" max="48"
                                        value={settings.fontSizePrice}
                                        onChange={(e) => setSettings({ ...settings, fontSizePrice: Number(e.target.value) })}
                                        className="w-24 accent-emerald-500"
                                    />
                                    <span className="text-xs text-slate-500 w-6 text-right">{settings.fontSizePrice}</span>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">Sablonok</label>
                            <div className="grid grid-cols-2 gap-2">
                                <button onClick={() => applyTemplate('default')} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-xs text-slate-300 border border-slate-700">Alapértelmezett</button>
                                <button onClick={() => applyTemplate('promo')} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-xs text-emerald-400 border border-emerald-500/30">🔥 Akciós</button>
                                <button onClick={() => applyTemplate('minimal')} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-xs text-slate-300 border border-slate-700">Minimal</button>
                                <button onClick={() => applyTemplate('detailed')} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-xs text-slate-300 border border-slate-700">Részletes</button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">Stílus & Extra</label>
                            <div className="space-y-3">
                                <div>
                                    <span className="text-xs text-slate-500 block mb-1">Betűtípus</span>
                                    <select
                                        value={settings.fontFamily}
                                        onChange={(e) => setSettings({ ...settings, fontFamily: e.target.value })}
                                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 text-sm"
                                    >
                                        <option value="sans-serif">Modern (Sans-serif)</option>
                                        <option value="serif">Klasszikus (Serif)</option>
                                        <option value="monospace">Írógép (Monospace)</option>
                                        <option value="cursive">Kézírásos</option>
                                    </select>
                                </div>
                                <div>
                                    <span className="text-xs text-slate-500 block mb-1">Keret stílus</span>
                                    <select
                                        value={settings.borderStyle}
                                        onChange={(e) => setSettings({ ...settings, borderStyle: e.target.value })}
                                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 text-sm"
                                    >
                                        <option value="dashed">Szaggatott (Vágáshoz)</option>
                                        <option value="solid">Vonal</option>
                                        <option value="double">Dupla</option>
                                        <option value="none">Nincs</option>
                                    </select>
                                </div>
                                <div>
                                    <span className="text-xs text-slate-500 block mb-1">Plecsni / Felirat</span>
                                    <select
                                        value={settings.badgeText}
                                        onChange={(e) => setSettings({ ...settings, badgeText: e.target.value })}
                                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 text-sm"
                                    >
                                        <option value="">- Nincs -</option>
                                        <option value="AKCIÓ">AKCIÓ</option>
                                        <option value="ÚJDONSÁG">ÚJDONSÁG</option>
                                        <option value="MAGYAR TERMÉK">MAGYAR TERMÉK</option>
                                        <option value="KIÁRUSÍTÁS">KIÁRUSÍTÁS</option>
                                    </select>
                                </div>
                                <div>
                                    <span className="text-xs text-slate-500 block mb-1">Egyedi szöveg</span>
                                    <input
                                        type="text"
                                        value={settings.customText}
                                        onChange={(e) => setSettings({ ...settings, customText: e.target.value })}
                                        placeholder="pl. Minőségét megőrzi..."
                                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 text-sm"
                                    />
                                </div>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={settings.showQR}
                                        onChange={(e) => setSettings({ ...settings, showQR: e.target.checked })}
                                        className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                                    />
                                    <span className="text-sm text-slate-300">QR Kód megjelenítése</span>
                                </label>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">Vonalkód beállítások</label>
                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-slate-400">Magasság</span>
                                    <input
                                        type="range" min="5" max="30"
                                        value={settings.barcodeHeight}
                                        onChange={(e) => setSettings({ ...settings, barcodeHeight: Number(e.target.value) })}
                                        className="w-24 accent-emerald-500"
                                    />
                                    <span className="text-xs text-slate-500 w-6 text-right">{settings.barcodeHeight}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-slate-400">Méretarány</span>
                                    <input
                                        type="range" min="1" max="4" step="1"
                                        value={settings.barcodeScale}
                                        onChange={(e) => setSettings({ ...settings, barcodeScale: Number(e.target.value) })}
                                        className="w-24 accent-emerald-500"
                                    />
                                    <span className="text-xs text-slate-500 w-6 text-right">{settings.barcodeScale}x</span>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">Adatok megjelenítése</label>
                            <div className="space-y-2">
                                {[
                                    { key: 'showName', label: 'Terméknév' },
                                    { key: 'showPrice', label: 'Ár' },
                                    { key: 'showSKU', label: 'SKU kód' },
                                    { key: 'showBarcode', label: 'Vonalkód (szám)' },
                                    { key: 'showSupplier', label: 'Beszállító' },
                                ].map(item => (
                                    <label key={item.key} className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={settings[item.key]}
                                            onChange={(e) => setSettings({ ...settings, [item.key]: e.target.checked })}
                                            className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                                        />
                                        <span className="text-sm text-slate-300">{item.label}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="mt-auto pt-6 border-t border-slate-800 flex flex-col gap-2">
                        <button
                            onClick={handlePrint}
                            className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3 rounded-xl transition flex items-center justify-center gap-2"
                        >
                            🖨️ Nyomtatás
                        </button>
                        <button
                            onClick={onClose}
                            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium py-3 rounded-xl transition"
                        >
                            Mégse
                        </button>
                    </div>
                </div >

                {/* Preview Area */}
                < div className="flex-1 bg-slate-800/50 p-8 overflow-auto flex items-start justify-center" >
                    <div className="bg-white p-8 shadow-xl min-h-[500px] w-full max-w-3xl rounded-lg">
                        <h4 className="text-slate-900 font-bold mb-4 border-b pb-2">Előnézet ({products.length} db címke)</h4>
                        <div className="flex flex-wrap gap-2 content-start">
                            {products.map((p, i) => (
                                <div
                                    key={i}
                                    style={{
                                        width: `${settings.width}mm`,
                                        height: `${settings.height}mm`,
                                        border: `1px ${settings.borderStyle} #ccc`,
                                        padding: '2mm',
                                        boxSizing: 'border-box',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        textAlign: 'center',
                                        overflow: 'hidden',
                                        backgroundColor: 'white',
                                        color: 'black',
                                        fontFamily: settings.fontFamily,
                                        position: 'relative'
                                    }}
                                >
                                    {settings.badgeText && (
                                        <div style={{
                                            position: 'absolute', top: 0, right: 0, background: 'black', color: 'white',
                                            fontSize: '8px', padding: '2px 4px', fontWeight: 'bold', borderBottomLeftRadius: '4px'
                                        }}>
                                            {settings.badgeText}
                                        </div>
                                    )}
                                    {settings.showName && (
                                        <div style={{ fontSize: `${settings.fontSizeName}pt`, fontWeight: 'bold', lineHeight: 1.1, maxHeight: '40%', overflow: 'hidden' }}>
                                            {p.name}
                                        </div>
                                    )}

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        {settings.showQR && (
                                            <img
                                                src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(p.sku || p.name)}`}
                                                alt="QR"
                                                style={{ width: `${settings.height * 0.4}mm`, height: `${settings.height * 0.4}mm` }}
                                            />
                                        )}
                                        <div>
                                            {settings.showPrice && (
                                                <div style={{ fontSize: `${settings.fontSizePrice}pt`, fontWeight: 'bold' }}>
                                                    {p.price.toLocaleString('hu-HU')} Ft
                                                </div>
                                            )}
                                            {settings.customText && (
                                                <div style={{ fontSize: '8pt', marginTop: '2px' }}>{settings.customText}</div>
                                            )}
                                        </div>
                                    </div>

                                    <div style={{ fontSize: '8pt', color: '#000', display: 'flex', flexDirection: 'column', gap: '1px', alignItems: 'center', width: '100%' }}>
                                        {settings.showSKU && <div>SKU: {p.sku || '-'}</div>}
                                        {settings.showBarcode && p.barcode && (
                                            <img
                                                src={`https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(p.barcode)}&scale=${settings.barcodeScale}&height=${settings.barcodeHeight}&incltext=true`}
                                                alt="Barcode"
                                                style={{ maxWidth: '100%', marginTop: '2px' }}
                                            />
                                        )}
                                        {settings.showSupplier && <div>{p.supplier || ''}</div>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div >
            </div >
        </div >
    );
}

// 📦 TERMÉKKEZELÉS KOMPONENS
function ProductManagement({ onClose, products, setProducts, categories, setCategories, suppliers }) {
    const [searchTerm, setSearchTerm] = React.useState("");
    const [selectedCategory, setSelectedCategory] = React.useState("all");
    const [showModal, setShowModal] = React.useState(false);
    const [showCategoryManager, setShowCategoryManager] = React.useState(false);
    const [editingProduct, setEditingProduct] = React.useState(null);
    const [activeOnly, setActiveOnly] = React.useState(true); // Show only active products by default
    const [lowStockOnly, setLowStockOnly] = React.useState(false); // New filter for low stock
    const [selectedSupplier, setSelectedSupplier] = React.useState("all"); // New filter for supplier
    const [selectedIds, setSelectedIds] = React.useState(new Set()); // Selection state

    // Label Editor State
    const [showLabelEditor, setShowLabelEditor] = React.useState(false);
    const [productsToPrint, setProductsToPrint] = React.useState([]);

    // Sorting & Pagination State
    const [sortConfig, setSortConfig] = React.useState({ key: null, direction: 'ascending' });
    const [currentPage, setCurrentPage] = React.useState(1);
    const itemsPerPage = 10;

    // Filter
    const filteredProducts = React.useMemo(() => {
        // Calculate target categories (including descendants) if a category is selected
        let targetCategories = null;
        if (selectedCategory !== "all") {
            targetCategories = new Set();
            const findDescendants = (catName) => {
                targetCategories.add(catName);
                // Find category object by name
                const catObj = categories.find(c => c.name === catName);
                if (catObj) {
                    // Find children by parentId
                    const children = categories.filter(c => c.parentId === catObj.id);
                    children.forEach(child => findDescendants(child.name));
                }
            };
            findDescendants(selectedCategory);
        }

        return products.filter(p => {
            const matchSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (p.sku && p.sku.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (p.barcode && p.barcode.toLowerCase().includes(searchTerm.toLowerCase()));

            // Check if product category is in the target set
            const matchCategory = selectedCategory === "all" || (targetCategories && targetCategories.has(p.category));

            const matchSupplier = selectedSupplier === "all" || p.supplier === selectedSupplier;
            const matchActive = !activeOnly || p.isActive !== false; // Show all if activeOnly is false, else only active
            const matchLowStock = !lowStockOnly || (p.stock <= (p.minStock || 5)); // Filter by low stock
            return matchSearch && matchCategory && matchSupplier && matchActive && matchLowStock;
        });
    }, [products, searchTerm, selectedCategory, selectedSupplier, activeOnly, lowStockOnly, categories]);

    // Sort
    const sortedProducts = React.useMemo(() => {
        let sortableItems = [...filteredProducts];
        if (sortConfig.key !== null) {
            sortableItems.sort((a, b) => {
                if (a[sortConfig.key] < b[sortConfig.key]) {
                    return sortConfig.direction === 'ascending' ? -1 : 1;
                }
                if (a[sortConfig.key] > b[sortConfig.key]) {
                    return sortConfig.direction === 'ascending' ? 1 : -1;
                }
                return 0;
            });
        }
        return sortableItems;
    }, [filteredProducts, sortConfig]);

    // Pagination
    const totalPages = Math.ceil(sortedProducts.length / itemsPerPage);
    const currentProducts = sortedProducts.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const requestSort = (key) => {
        let direction = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const getSortIcon = (name) => {
        if (sortConfig.key !== name) return "↕️";
        return sortConfig.direction === 'ascending' ? "↑" : "↓";
    };

    const handleSave = (productData, keepOpen = false) => {
        let savedProduct = productData;
        if (editingProduct && editingProduct.id) {
            // Edit existing
            setProducts(prev => prev.map(p => p.id === editingProduct.id ? productData : p));
        } else {
            // Add new - generate new ID
            // Check if productData has a temp ID (Date.now()) or needs a completely new one.
            // Simplified: Just generate a new sequential ID to be safe and consistent with legacy logic.
            const newId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
            savedProduct = { ...productData, id: newId };
            setProducts(prev => [...prev, savedProduct]);
        }

        if (!keepOpen) {
            setShowModal(false);
            setEditingProduct(null);
        } else {
            // UPDATE: If keeping open, switch context to this product so it's no longer "New"
            setEditingProduct(savedProduct);
        }
    };

    const handleCopy = (product) => {
        const copiedProduct = {
            ...product,
            id: undefined, // Will be assigned new ID in handleSave
            name: `${product.name} (másolat)`,
            sku: `${product.sku}-COPY-${Date.now()}`,
            barcode: "", // Clear barcode for copy
            createdAt: undefined,
            updatedAt: undefined
        };
        setEditingProduct(copiedProduct);
        setShowModal(true);
    };

    const handleToggleActive = (id) => {
        setProducts(prev => prev.map(p => {
            if (p.id === id) {
                return { ...p, isActive: !p.isActive, updatedAt: Date.now() };
            }
            return p;
        }));
    };

    const handleDelete = (id) => {
        if (confirm("Biztosan törölni szeretnéd ezt a terméket?")) {
            setProducts(prev => prev.filter(p => p.id !== id));
        }
    };

    const handleQuickStock = (id, delta) => {
        setProducts(prev => prev.map(p => {
            if (p.id === id) {
                const newStock = Math.max(0, (p.stock || 0) + delta);
                return { ...p, stock: newStock, updatedAt: Date.now() };
            }
            return p;
        }));
    };

    // 📦 TÖMEGES MŰVELETEK
    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedIds(new Set(currentProducts.map(p => p.id)));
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
        if (confirm(`Biztosan törölni szeretnéd a kijelölt ${selectedIds.size} terméket?`)) {
            setProducts(prev => prev.filter(p => !selectedIds.has(p.id)));
            setSelectedIds(new Set());
        }
    };

    const handleBulkCategory = () => {
        const newCat = prompt("Add meg az új kategória nevét:");
        if (newCat) {
            setProducts(prev => prev.map(p => {
                if (selectedIds.has(p.id)) {
                    return { ...p, category: newCat, updatedAt: Date.now() };
                }
                return p;
            }));
            // Add category if not exists
            if (!categories.some(c => c.name === newCat)) {
                const newCatObj = {
                    id: newCat.toLowerCase().replace(/\s+/g, '-'),
                    name: newCat,
                    parentId: null,
                    color: '#10b981',
                    icon: '📦'
                };
                setCategories(prev => [...prev, newCatObj]);
            }
            setSelectedIds(new Set());
        }
    };

    // 🖨️ CÍMKENYOMTATÁS
    const handlePrintLabels = (productsToPrintList) => {
        if (productsToPrintList.length === 0) return;
        setProductsToPrint(productsToPrintList);
        setShowLabelEditor(true);
    };

    // 📤 EXPORT / IMPORT
    const handleExportCSV = () => {
        const headers = ["id", "name", "sku", "barcode", "category", "price", "stock", "minStock", "supplier", "costPrice"];
        const csvContent = [
            headers.join(";"),
            ...filteredProducts.map(p => headers.map(h => {
                let val = p[h] || "";
                if (typeof val === 'string') val = `"${val.replace(/"/g, '""')}"`;
                return val;
            }).join(";"))
        ].join("\n");

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `termekek_export_${new Date().toISOString().slice(0, 10)}.csv`;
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
                <title>Terméklista Export</title>
                <style>
                    body { font-family: sans-serif; padding: 20px; }
                    table { width: 100%; border-collapse: collapse; }
                    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 12px; }
                    th { background-color: #f2f2f2; font-weight: bold; }
                    .header { margin-bottom: 20px; }
                    .header h1 { margin: 0; font-size: 24px; }
                    .header p { margin: 5px 0; color: #666; }
                    @media print {
                        @page { margin: 1cm; }
                        th { background-color: #eee !important; -webkit-print-color-adjust: exact; }
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>Terméklista</h1>
                    <p>Létrehozva: ${new Date().toLocaleString('hu-HU')}</p>
                    <p>Tételek száma: ${filteredProducts.length} db</p>
                    ${selectedCategory !== 'all' ? `<p>Kategória: ${selectedCategory}</p>` : ''}
                    ${selectedSupplier !== 'all' ? `<p>Beszállító: ${selectedSupplier}</p>` : ''}
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>Név</th>
                            <th>SKU</th>
                            <th>Vonalkód</th>
                            <th>Kategória</th>
                            <th>Beszállító</th>
                            <th style="text-align: right;">Ár</th>
                            <th style="text-align: center;">Készlet</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filteredProducts.map(p => `
                            <tr>
                                <td>${p.name}</td>
                                <td>${p.sku || '-'}</td>
                                <td>${p.barcode || '-'}</td>
                                <td>${p.category}</td>
                                <td>${p.supplier || '-'}</td>
                                <td style="text-align: right;">${p.price.toLocaleString('hu-HU')} Ft</td>
                                <td style="text-align: center;">${p.stock || 0}</td>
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

    const handleImportCSV = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
            const text = evt.target.result;
            const lines = text.split("\n");
            const headers = lines[0].split(";").map(h => h.trim());

            const newProducts = lines.slice(1).filter(l => l.trim()).map(line => {
                const values = line.split(";").map(v => v.replace(/^"|"$/g, '').replace(/""/g, '"'));
                const product = {};
                headers.forEach((h, i) => {
                    if (h === 'price' || h === 'stock' || h === 'minStock' || h === 'costPrice' || h === 'id') {
                        product[h] = parseFloat(values[i]) || 0;
                    } else {
                        product[h] = values[i];
                    }
                });
                return product;
            });

            if (confirm(`${newProducts.length} termék importálása? A meglévő azonosítójú termékek frissülnek.`)) {
                setProducts(prev => {
                    const productMap = new Map(prev.map(p => [p.id, p]));
                    newProducts.forEach(p => {
                        // Ensure required fields
                        const merged = {
                            ...p,
                            isActive: true,
                            updatedAt: Date.now(),
                            createdAt: p.createdAt || Date.now()
                        };
                        productMap.set(p.id, merged);
                    });
                    return Array.from(productMap.values());
                });
            }
        };
        reader.readAsText(file);
    };

    // 📊 STATISZTIKÁK SZÁMÍTÁSA
    const stats = React.useMemo(() => {
        const totalCount = products.length;
        const totalValueNet = products.reduce((sum, p) => sum + ((p.stock || 0) * (p.costPrice || 0)), 0);
        const totalValueRetail = products.reduce((sum, p) => sum + ((p.stock || 0) * (p.retailPrice || p.price || 0)), 0);
        const lowStockCount = products.filter(p => (p.stock || 0) <= (p.minStock || 5)).length;
        // Get unique suppliers
        const suppliers = [...new Set(products.map(p => p.supplier).filter(Boolean))].sort();

        return { totalCount, totalValueNet, totalValueRetail, lowStockCount, suppliers };
    }, [products]);

    const formatCurrency = (val) => new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF', maximumFractionDigits: 0 }).format(val);

    return (
        <div className="fixed inset-0 z-[60] bg-slate-950 flex flex-col animate-slide-up">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-900">
                <div className="flex items-center gap-4">
                    <div className="p-2 bg-emerald-500/10 rounded-lg">
                        <span className="text-2xl">📦</span>
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-slate-100">Termékkezelés</h2>
                        <div className="text-sm text-slate-400">Készlet, árak és kategóriák</div>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="p-2 hover:bg-slate-800 rounded-lg transition text-slate-400 hover:text-white"
                >
                    ✕ Bezárás
                </button>
            </div>

            {/* 📈 DASHBOARD STATS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-6 pb-2">
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center gap-4">
                    <div className="p-3 bg-blue-500/10 text-blue-400 rounded-lg text-2xl">📦</div>
                    <div>
                        <div className="text-sm text-slate-400">Összes termék</div>
                        <div className="text-xl font-bold text-slate-100">{stats.totalCount} db</div>
                    </div>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center gap-4">
                    <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-lg text-2xl">💰</div>
                    <div>
                        <div className="text-sm text-slate-400">Készletérték (Eladási)</div>
                        <div className="text-xl font-bold text-slate-100">{formatCurrency(stats.totalValueRetail)}</div>
                    </div>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center gap-4">
                    <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-lg text-2xl">📉</div>
                    <div>
                        <div className="text-sm text-slate-400">Készletérték (Beszerzési)</div>
                        <div className="text-xl font-bold text-slate-100">{formatCurrency(stats.totalValueNet)}</div>
                    </div>
                </div>
                <div className={`bg-slate-900 border p-4 rounded-xl flex items-center gap-4 transition-colors cursor-pointer hover:bg-slate-800 ${lowStockOnly ? 'border-red-500 bg-red-500/5' : 'border-slate-800'}`} onClick={() => setLowStockOnly(!lowStockOnly)}>
                    <div className="p-3 bg-red-500/10 text-red-400 rounded-lg text-2xl">⚠️</div>
                    <div>
                        <div className="text-sm text-slate-400">Készlethiány</div>
                        <div className="text-xl font-bold text-red-400">{stats.lowStockCount} db</div>
                    </div>
                </div>
            </div>

            {/* Toolbar */}
            <div className="px-6 py-4 flex flex-col sm:flex-row gap-4 justify-between items-center bg-slate-950 sticky top-0 z-10">
                <div className="flex-1 relative min-w-[200px]">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                        placeholder="Keresés név, SKU vagy vonalkód alapján..."
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 pl-10 pr-4 text-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                    />
                </div>
                <select
                    value={selectedCategory}
                    onChange={(e) => { setSelectedCategory(e.target.value); setCurrentPage(1); }}
                    className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-slate-300 focus:outline-none focus:border-emerald-500"
                >
                    <option value="all">Minden kategória</option>
                    {categories.map(cat => (
                        <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))}
                </select>

                <select
                    value={selectedSupplier}
                    onChange={(e) => { setSelectedSupplier(e.target.value); setCurrentPage(1); }}
                    className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-slate-300 focus:outline-none focus:border-emerald-500"
                >
                    <option value="all">Minden beszállító</option>
                    {stats.suppliers.map(sup => (
                        <option key={sup} value={sup}>{sup}</option>
                    ))}
                </select>

                <button
                    onClick={() => setLowStockOnly(!lowStockOnly)}
                    className={`px-4 py-2 rounded-xl border transition flex items-center gap-2 ${lowStockOnly
                        ? 'bg-red-500/20 border-red-500 text-red-400'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800'
                        }`}
                >
                    ⚠️ Készlethiány
                </button>

                <label className="flex items-center gap-2 text-sm text-slate-400 cursor-pointer select-none">
                    <input
                        type="checkbox"
                        checked={activeOnly}
                        onChange={(e) => setActiveOnly(e.target.checked)}
                        className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                    />
                    Csak aktívak
                </label>

                <button
                    onClick={() => setShowCategoryManager(true)}
                    className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-medium py-2 px-4 rounded-xl transition"
                >
                    📁 Kategóriák
                </button>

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
                    onClick={() => {
                        setEditingProduct(null);
                        setShowModal(true);
                    }}
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2 px-6 rounded-xl transition flex items-center gap-2"
                >
                    <span>+</span> Új termék
                </button>
            </div>

            {/* Bulk Actions Toolbar */}
            {selectedIds.size > 0 && (
                <div className="bg-emerald-500/10 border-y border-emerald-500/20 p-3 flex items-center justify-between animate-slide-in-left">
                    <div className="text-emerald-400 font-medium px-4">
                        {selectedIds.size} termék kijelölve
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={handleBulkCategory}
                            className="bg-slate-900 hover:bg-slate-800 text-slate-300 px-4 py-2 rounded-lg transition border border-slate-700"
                        >
                            📁 Áthelyezés
                        </button>
                        <button
                            onClick={handleBulkDelete}
                            className="bg-red-500 hover:bg-red-400 text-white px-4 py-2 rounded-lg transition"
                        >
                            🗑️ Törlés
                        </button>
                        <button
                            onClick={() => handlePrintLabels(currentProducts.filter(p => selectedIds.has(p.id)))}
                            className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg transition"
                        >
                            🖨️ Címkék
                        </button>
                    </div>
                </div>
            )
            }

            {/* Table */}
            <div className="flex-1 overflow-auto p-6">
                <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col h-full">
                    <div className="overflow-auto flex-1">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-800/50 text-slate-400 font-medium sticky top-0 z-10 backdrop-blur-sm">
                                <tr>
                                    <th className="px-6 py-3 w-10">
                                        <input
                                            type="checkbox"
                                            onChange={handleSelectAll}
                                            checked={currentProducts.length > 0 && currentProducts.every(p => selectedIds.has(p.id))}
                                            className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                                        />
                                    </th>
                                    <th
                                        className="px-6 py-3 cursor-pointer hover:text-emerald-400 transition select-none"
                                        onClick={() => requestSort('name')}
                                    >
                                        Termék neve <span className="text-xs ml-1 opacity-50">{getSortIcon('name')}</span>
                                    </th>
                                    <th
                                        className="px-6 py-3 cursor-pointer hover:text-emerald-400 transition select-none"
                                        onClick={() => requestSort('sku')}
                                    >
                                        SKU / Kód <span className="text-xs ml-1 opacity-50">{getSortIcon('sku')}</span>
                                    </th>
                                    <th
                                        className="px-6 py-3 cursor-pointer hover:text-emerald-400 transition select-none"
                                        onClick={() => requestSort('category')}
                                    >
                                        Kategória <span className="text-xs ml-1 opacity-50">{getSortIcon('category')}</span>
                                    </th>
                                    <th
                                        className="px-6 py-3 cursor-pointer hover:text-emerald-400 transition select-none"
                                        onClick={() => requestSort('supplier')}
                                    >
                                        Beszállító <span className="text-xs ml-1 opacity-50">{getSortIcon('supplier')}</span>
                                    </th>
                                    <th
                                        className="px-6 py-3 text-right cursor-pointer hover:text-emerald-400 transition select-none"
                                        onClick={() => requestSort('price')}
                                    >
                                        Ár (Bruttó) <span className="text-xs ml-1 opacity-50">{getSortIcon('price')}</span>
                                    </th>
                                    <th className="px-6 py-3 text-right">Árrés</th>
                                    <th
                                        className="px-6 py-3 text-center cursor-pointer hover:text-emerald-400 transition select-none"
                                        onClick={() => requestSort('stock')}
                                    >
                                        Készlet <span className="text-xs ml-1 opacity-50">{getSortIcon('stock')}</span>
                                    </th>
                                    <th className="px-6 py-3 text-center">Műveletek</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800">
                                {currentProducts.map(product => (
                                    <tr key={product.id} className={`hover:bg-slate-800/30 transition group ${selectedIds.has(product.id) ? 'bg-emerald-500/5' : ''}`}>
                                        <td className="px-6 py-3">
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.has(product.id)}
                                                onChange={() => handleSelectOne(product.id)}
                                                className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                                            />
                                        </td>
                                        <td className="px-6 py-3 font-medium text-slate-200">{product.name}</td>
                                        <td className="px-6 py-3 text-slate-400 font-mono">{product.sku}</td>
                                        <td className="px-6 py-3">
                                            <span className="px-2 py-1 rounded-md bg-slate-800 text-xs text-slate-300 border border-slate-700">
                                                {typeof product.category === 'object' ? product.category.name : product.category}
                                            </span>
                                        </td>
                                        <td className="px-6 py-3 text-slate-400 text-sm">{product.supplier}</td>
                                        <td className="px-6 py-3 text-right font-medium text-emerald-400">
                                            {product.price.toLocaleString('hu-HU')} Ft
                                        </td>
                                        <td className="px-6 py-3 text-right">
                                            {(() => {
                                                const cost = product.costPrice || 0;
                                                const price = product.retailPrice || product.price || 0;
                                                const profit = price - cost;
                                                const margin = price > 0 ? (profit / price) * 100 : 0;
                                                return (
                                                    <div>
                                                        <div className={`font-bold ${margin < 20 ? 'text-red-400' : 'text-emerald-400'}`}>
                                                            {margin.toFixed(1)}%
                                                        </div>
                                                        <div className="text-xs text-slate-500">
                                                            {profit.toLocaleString('hu-HU')} Ft
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </td>
                                        <td className="px-6 py-3 text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                <button
                                                    onClick={() => handlePrintLabels([product])}
                                                    className="w-8 h-8 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition"
                                                    title="Címke nyomtatása"
                                                >
                                                    🖨️
                                                </button>
                                                <button
                                                    onClick={() => handleQuickStock(product.id, -1)}
                                                    className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center"
                                                >
                                                    -
                                                </button>
                                                <span className={`font-mono font-bold w-12 text-center ${(product.stock || 0) === 0 ? 'text-red-400' :
                                                    (product.stock || 0) <= (product.minStock || 5) ? 'text-yellow-400' :
                                                        'text-emerald-400'
                                                    }`}>
                                                    {product.stock || 0}
                                                </span>
                                                <button
                                                    onClick={() => handleQuickStock(product.id, 1)}
                                                    className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </td>
                                        <td className="px-6 py-3 text-center">
                                            <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition">
                                                <button
                                                    onClick={() => {
                                                        setEditingProduct(product);
                                                        setShowModal(true);
                                                    }}
                                                    className="p-2 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-blue-400 transition"
                                                    title="Szerkesztés"
                                                >
                                                    ✏️
                                                </button>
                                                <button
                                                    onClick={() => handleCopy(product)}
                                                    className="p-2 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-emerald-400 transition"
                                                    title="Másolás"
                                                >
                                                    📋
                                                </button>
                                                <button
                                                    onClick={() => handleToggleActive(product.id)}
                                                    className={`p-2 rounded-lg hover:bg-slate-700 transition ${product.isActive === false ? 'text-slate-600 hover:text-emerald-400' : 'text-emerald-400 hover:text-slate-600'
                                                        }`}
                                                    title={product.isActive === false ? "Aktiválás" : "Inaktiválás"}
                                                >
                                                    {product.isActive === false ? '✗' : '✓'}
                                                </button>
                                                <button
                                                    onClick={() => alert("Címkenyomtatás funkció hamarosan elérhető!")}
                                                    className="p-2 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-purple-400 transition"
                                                    title="Címkenyomtatás"
                                                >
                                                    🏷️
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(product.id)}
                                                    className="p-2 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-red-400 transition"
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
                        {filteredProducts.length === 0 && (
                            <div className="p-12 text-center text-slate-500">
                                Nem található termék a keresési feltételekkel.
                            </div>
                        )}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="p-4 border-t border-slate-800 bg-slate-900/50 flex justify-between items-center">
                            <div className="text-sm text-slate-400">
                                {currentPage}. oldal / {totalPages}
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    disabled={currentPage === 1}
                                    className="px-3 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-50 hover:bg-slate-700 transition"
                                >
                                    ← Előző
                                </button>
                                <button
                                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                    disabled={currentPage === totalPages}
                                    className="px-3 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-50 hover:bg-slate-700 transition"
                                >
                                    Következő →
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div >

            {/* Label Editor Modal */}
            <LabelEditorModal
                isOpen={showLabelEditor}
                onClose={() => setShowLabelEditor(false)}
                products={productsToPrint}
            />

            {/* Modal */}
            {
                showModal && (
                    <ProductModal
                        product={editingProduct}
                        categories={categories}
                        onClose={() => setShowModal(false)}
                        onSave={handleSave}
                        onDelete={handleDelete}
                        allProducts={products}
                        suppliers={suppliers}
                    />
                )
            }

            {/* Category Manager Modal */}
            {
                showCategoryManager && (
                    <CategoryManager
                        categories={categories}
                        setCategories={setCategories}
                        products={products}
                        onClose={() => setShowCategoryManager(false)}
                    />
                )
            }
        </div >
    );
}

// ⚠️ FIGYELMEZTETŐ MODAL
function AlertModal({ message, onClose }) {
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-slate-900 border border-red-500/50 rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-scale-in">
                <div className="flex flex-col items-center text-center gap-4">
                    <div className="h-16 w-16 rounded-full bg-red-500/10 flex items-center justify-center text-3xl">
                        ⚠️
                    </div>
                    <h3 className="text-xl font-bold text-white">Figyelem!</h3>
                    <p className="text-slate-300">{message}</p>
                    <button
                        onClick={onClose}
                        className="w-full py-3 rounded-xl bg-red-500 hover:bg-red-400 text-white font-semibold transition"
                    >
                        Rendben
                    </button>
                </div>
            </div>
        </div>
    );
}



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
            <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">

                {/* Header */}
                <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                            <span className="bg-blue-500/20 text-blue-400 p-2 rounded-lg">📦</span>
                            {order ? "Rendelés szerkesztése" : "Új rendelés"}
                        </h2>
                        {formData.orderNumber && (
                            <span className="px-3 py-1 bg-slate-800 text-slate-300 rounded-lg font-mono text-sm">
                                {formData.orderNumber}
                            </span>
                        )}
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition text-2xl">✕</button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">

                    {/* Top Row: Supplier, Expected Date & Status */}
                    <div className="grid grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">Beszállító *</label>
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
                            <label className="block text-sm font-medium text-slate-400 mb-1">Várható érkezés</label>
                            <input
                                type="date"
                                value={formData.expectedDate || ''}
                                onChange={e => setFormData({ ...formData, expectedDate: e.target.value })}
                                disabled={isReadOnly}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 disabled:opacity-50"
                            />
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
                        <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 space-y-3">
                            <h3 className="font-bold text-slate-300">Termék hozzáadása</h3>
                            <div className="flex gap-3">
                                <div className="flex-[2]">
                                    <select
                                        value={selectedProduct}
                                        onChange={handleProductSelect}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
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
            <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col">

                {/* Header */}
                <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <span className="bg-blue-500/20 text-blue-400 p-2 rounded-lg">📦</span>
                        Beszerzési Rendelések
                    </h2>
                    <button onClick={onClose} className="h-10 w-10 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition">✕</button>
                </div>

                {/* Statistics */}
                <div className="px-6 py-3 border-b border-slate-800 grid grid-cols-4 gap-4">
                    <div className="bg-slate-800/50 rounded-xl p-3 text-center">
                        <div className="text-2xl font-bold text-white">{stats.total}</div>
                        <div className="text-xs text-slate-400">Összes rendelés</div>
                    </div>
                    <div className="bg-amber-500/10 rounded-xl p-3 text-center border border-amber-500/20">
                        <div className="text-2xl font-bold text-amber-400">{stats.pending}</div>
                        <div className="text-xs text-slate-400">Függőben</div>
                    </div>
                    <div className="bg-slate-800/50 rounded-xl p-3 text-center">
                        <div className="text-2xl font-bold text-slate-300">{stats.draft}</div>
                        <div className="text-xs text-slate-400">Vázlat</div>
                    </div>
                    <div className="bg-emerald-500/10 rounded-xl p-3 text-center border border-emerald-500/20">
                        <div className="text-2xl font-bold text-emerald-400">{stats.monthlySpend.toLocaleString()} Ft</div>
                        <div className="text-xs text-slate-400">Havi költés</div>
                    </div>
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
                                <th className="px-6 py-3 text-slate-400 font-semibold">Rendelés</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold">Beszállító</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold">Tételek</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold">Összeg</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold">Várható</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold">Státusz</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold text-right">Műveletek</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {filteredOrders.map(order => (
                                <tr key={order.id} className="hover:bg-slate-800/30 transition">
                                    <td className="px-6 py-4">
                                        <div className="font-mono text-sm text-blue-400">{order.orderNumber || '-'}</div>
                                        <div className="text-xs text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</div>
                                    </td>
                                    <td className="px-6 py-4 text-white font-medium">
                                        {getSupplierName(order.supplierId)}
                                    </td>
                                    <td className="px-6 py-4 text-slate-300">
                                        {order.items.length} db
                                    </td>
                                    <td className="px-6 py-4 text-emerald-400 font-mono">
                                        {(order.totalAmount || 0).toLocaleString()} Ft
                                    </td>
                                    <td className="px-6 py-4 text-slate-300">
                                        {order.expectedDate || '-'}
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
                                    <td colSpan="7" className="py-12 text-center text-slate-500">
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
                    existingOrders={orders}
                />
            )}
        </div>
    );
}

// 🧾 SZÁMLA MODAL - Számla + Áru bevételezés
function InvoiceModal({ invoice, onClose, onSave, suppliers, products, setProducts, invoices = [] }) {
    const [formData, setFormData] = React.useState(
        invoice ? { ...invoice, payments: invoice.payments || [] } : {
            invoiceNumber: "",
            supplierId: "",
            invoiceDate: new Date().toISOString().split('T')[0],
            dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            items: [],
            amount: 0,
            status: "pending",
            paymentMethod: "transfer", // transfer, cash, delayed
            payments: [], // Array of partial payments
            paidDate: "",
            paidAmount: 0,
            notes: ""
        }
    );

    // Product entry states
    const [selectedProduct, setSelectedProduct] = React.useState("");
    const [itemQty, setItemQty] = React.useState(1);
    const [itemPrice, setItemPrice] = React.useState(0);
    const [itemUnit, setItemUnit] = React.useState("db");
    const [itemExpiry, setItemExpiry] = React.useState("");
    const [productSearch, setProductSearch] = React.useState("");
    const [receiveStock, setReceiveStock] = React.useState(true);

    // Payment entry states
    const [paymentAmount, setPaymentAmount] = React.useState(0);
    const [paymentDate, setPaymentDate] = React.useState(new Date().toISOString().split('T')[0]);
    const [paymentNote, setPaymentNote] = React.useState("");

    // Phase 3: Import states
    const [showCopyModal, setShowCopyModal] = React.useState(false);
    const [csvImportText, setCsvImportText] = React.useState("");
    const [showCsvImport, setShowCsvImport] = React.useState(false);

    // Phase 4: Document states
    const [attachments, setAttachments] = React.useState(invoice?.attachments || []);
    const [barcodeInput, setBarcodeInput] = React.useState("");
    const [showBarcodeScanner, setShowBarcodeScanner] = React.useState(false);
    const barcodeInputRef = React.useRef(null);

    // Available units
    const units = [
        { value: "db", label: "db" },
        { value: "kg", label: "kg" },
        { value: "g", label: "g" },
        { value: "l", label: "liter" },
        { value: "csomag", label: "csomag" },
        { value: "karton", label: "karton" },
        { value: "zsák", label: "zsák" },
        { value: "tekercs", label: "tekercs" }
    ];

    // Payment methods
    const paymentMethods = [
        { value: "transfer", label: "Átutalás", icon: "🏦" },
        { value: "cash", label: "Készpénz", icon: "💵" },
        { value: "card", label: "Bankkártya", icon: "💳" },
        { value: "delayed", label: "Halasztott", icon: "📅" }
    ];

    const totalAmount = formData.items.reduce((sum, item) => sum + item.totalPrice, 0);
    const paidTotal = (formData.payments || []).reduce((sum, p) => sum + p.amount, 0);
    const remainingAmount = totalAmount - paidTotal;

    // Filter products by search
    const filteredProducts = React.useMemo(() => {
        if (!productSearch.trim()) return products;
        const search = productSearch.toLowerCase();
        return products.filter(p =>
            p.name.toLowerCase().includes(search) ||
            (p.sku && p.sku.toLowerCase().includes(search)) ||
            (p.barcode && p.barcode.includes(search))
        );
    }, [products, productSearch]);

    const lowStockProducts = React.useMemo(() => {
        return products.filter(p => (p.stock || 0) <= (p.minStock || 5));
    }, [products]);

    const handleProductSelect = (productId) => {
        setSelectedProduct(productId);
        const numericId = parseInt(productId) || productId;
        const product = products.find(p => p.id === numericId || String(p.id) === String(productId));
        if (product) {
            setItemPrice(product.costPrice || 0);
            setItemUnit(product.unit || "db");
        }
    };

    const handleAddItem = () => {
        if (!selectedProduct) return;
        const prodId = parseInt(selectedProduct) || selectedProduct;
        const product = products.find(p => p.id === prodId || String(p.id) === String(selectedProduct));
        if (!product) return;
        const qty = parseFloat(itemQty) || 1;
        const price = parseFloat(itemPrice) || 0;
        const newItem = {
            productId: product.id,
            name: product.name,
            quantity: qty,
            unit: itemUnit,
            unitPrice: price,
            totalPrice: qty * price,
            expiryDate: itemExpiry || null
        };
        setFormData({ ...formData, items: [...formData.items, newItem], amount: totalAmount + newItem.totalPrice });
        setSelectedProduct("");
        setProductSearch("");
        setItemQty(1);
        setItemPrice(0);
        setItemUnit("db");
        setItemExpiry("");
    };

    const handleRemoveItem = (index) => {
        const removedItem = formData.items[index];
        const newItems = [...formData.items];
        newItems.splice(index, 1);
        setFormData({ ...formData, items: newItems, amount: totalAmount - removedItem.totalPrice });
    };

    // Phase 3: Copy items from previous invoice
    const handleCopyFromInvoice = (invoiceId) => {
        const sourceInvoice = invoices.find(inv => inv.id === invoiceId);
        if (!sourceInvoice || !sourceInvoice.items) return;

        // Copy items but generate new IDs
        const copiedItems = sourceInvoice.items.map(item => ({
            ...item,
            expiryDate: null // Clear expiry dates - they need to be set fresh
        }));

        const newTotal = copiedItems.reduce((sum, item) => sum + item.totalPrice, 0);
        setFormData({
            ...formData,
            items: [...formData.items, ...copiedItems],
            amount: totalAmount + newTotal,
            supplierId: formData.supplierId || sourceInvoice.supplierId
        });
        setShowCopyModal(false);
    };

    // Phase 3: Import from CSV
    const handleCsvImport = () => {
        if (!csvImportText.trim()) return;

        const lines = csvImportText.trim().split('\n');
        const importedItems = [];

        for (const line of lines) {
            // Expected format: product_name;quantity;unit_price or product_name,quantity,unit_price
            const parts = line.split(/[;,\t]/).map(p => p.trim());
            if (parts.length < 3) continue;

            const [productName, qtyStr, priceStr] = parts;
            const qty = parseFloat(qtyStr) || 1;
            const price = parseFloat(priceStr) || 0;

            // Try to find product by name
            const product = products.find(p =>
                p.name.toLowerCase() === productName.toLowerCase() ||
                (p.sku && p.sku.toLowerCase() === productName.toLowerCase())
            );

            if (product) {
                importedItems.push({
                    productId: product.id,
                    name: product.name,
                    quantity: qty,
                    unit: product.unit || 'db',
                    unitPrice: price,
                    totalPrice: qty * price,
                    expiryDate: null
                });
            } else {
                // Create as unknown product
                importedItems.push({
                    productId: null,
                    name: productName,
                    quantity: qty,
                    unit: 'db',
                    unitPrice: price,
                    totalPrice: qty * price,
                    expiryDate: null
                });
            }
        }

        if (importedItems.length > 0) {
            const importTotal = importedItems.reduce((sum, item) => sum + item.totalPrice, 0);
            setFormData({
                ...formData,
                items: [...formData.items, ...importedItems],
                amount: totalAmount + importTotal
            });
        }

        setCsvImportText("");
        setShowCsvImport(false);
    };

    // Phase 4: Handle file attachment
    const handleFileAttach = (e) => {
        const files = Array.from(e.target.files);
        const newAttachments = files.map(file => ({
            id: `att_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            name: file.name,
            size: file.size,
            type: file.type,
            addedAt: new Date().toISOString(),
            // In a real app, you'd upload to server. Here we store as base64
            dataUrl: null
        }));

        // Read files as base64
        files.forEach((file, index) => {
            const reader = new FileReader();
            reader.onload = () => {
                setAttachments(prev => {
                    const updated = [...prev];
                    const attIndex = updated.findIndex(a => a.id === newAttachments[index].id);
                    if (attIndex > -1) {
                        updated[attIndex].dataUrl = reader.result;
                    }
                    return updated;
                });
            };
            reader.readAsDataURL(file);
        });

        setAttachments(prev => [...prev, ...newAttachments]);
    };

    const handleRemoveAttachment = (attachmentId) => {
        setAttachments(prev => prev.filter(a => a.id !== attachmentId));
    };

    // Phase 4: Barcode scanning
    const handleBarcodeSubmit = () => {
        if (!barcodeInput.trim()) return;

        const product = products.find(p => p.barcode === barcodeInput.trim());
        if (product) {
            setSelectedProduct(String(product.id));
            setItemPrice(product.costPrice || 0);
            setItemUnit(product.unit || 'db');
            setProductSearch(product.name);
            setBarcodeInput("");
            setShowBarcodeScanner(false);
        } else {
            alert(`Termék nem található ezzel a vonalkóddal: ${barcodeInput}`);
        }
    };

    // Phase 4: Print receipt
    const handlePrintReceipt = () => {
        const supplier = suppliers.find(s => s.id === formData.supplierId);
        const printWindow = window.open('', '_blank', 'width=400,height=600');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Bevételezési bizonylat - ${formData.invoiceNumber}</title>
                <style>
                    body { font-family: 'Courier New', monospace; font-size: 12px; padding: 20px; max-width: 380px; margin: 0 auto; }
                    h1 { text-align: center; font-size: 16px; border-bottom: 2px solid #000; padding-bottom: 10px; }
                    .header { text-align: center; margin-bottom: 15px; }
                    .info { margin-bottom: 15px; }
                    .info div { display: flex; justify-content: space-between; padding: 2px 0; }
                    table { width: 100%; border-collapse: collapse; margin: 15px 0; }
                    th, td { text-align: left; padding: 4px 2px; border-bottom: 1px dashed #ccc; }
                    th { border-bottom: 1px solid #000; }
                    .total { font-weight: bold; font-size: 14px; text-align: right; border-top: 2px solid #000; padding-top: 10px; margin-top: 10px; }
                    .footer { text-align: center; margin-top: 20px; font-size: 10px; color: #666; }
                    @media print { body { padding: 0; } }
                </style>
            </head>
            <body>
                <h1>BEVÉTELEZÉSI BIZONYLAT</h1>
                <div class="header">
                    <strong>GazdaBolt POS</strong>
                </div>
                <div class="info">
                    <div><span>Számlaszám:</span><span>${formData.invoiceNumber}</span></div>
                    <div><span>Beszállító:</span><span>${supplier?.name || 'N/A'}</span></div>
                    <div><span>Dátum:</span><span>${formData.invoiceDate}</span></div>
                    <div><span>Határidő:</span><span>${formData.dueDate}</span></div>
                </div>
                <table>
                    <thead>
                        <tr><th>Termék</th><th>Menny.</th><th>Ár</th><th>Össz.</th></tr>
                    </thead>
                    <tbody>
                        ${formData.items.map(item => `
                            <tr>
                                <td>${item.name}</td>
                                <td>${item.quantity} ${item.unit || 'db'}</td>
                                <td>${item.unitPrice.toLocaleString()}</td>
                                <td>${item.totalPrice.toLocaleString()}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                <div class="total">
                    ÖSSZESEN: ${totalAmount.toLocaleString()} Ft
                </div>
                <div class="footer">
                    <p>Nyomtatva: ${new Date().toLocaleString('hu-HU')}</p>
                    <p>--- Köszönjük! ---</p>
                </div>
                <script>window.onload = function() { window.print(); }</script>
            </body>
            </html>
        `);
        printWindow.document.close();
    };

    // Phase 4: Export to Excel/CSV
    const handleExportExcel = () => {
        const supplier = suppliers.find(s => s.id === formData.supplierId);

        // Create CSV content
        let csv = 'Számlaszám;Beszállító;Dátum;Határidő;Státusz\n';
        csv += `${formData.invoiceNumber};${supplier?.name || ''};${formData.invoiceDate};${formData.dueDate};${formData.status}\n\n`;
        csv += 'Termék;Mennyiség;Egység;Egységár;Összesen;Lejárat\n';

        formData.items.forEach(item => {
            csv += `${item.name};${item.quantity};${item.unit || 'db'};${item.unitPrice};${item.totalPrice};${item.expiryDate || ''}\n`;
        });

        csv += `\n;;ÖSSZESEN:;;${totalAmount};\n`;

        if ((formData.payments || []).length > 0) {
            csv += '\nFizetések;Dátum;Összeg;Mód;Megjegyzés\n';
            formData.payments.forEach(p => {
                const method = paymentMethods.find(m => m.value === p.method)?.label || p.method;
                csv += `;${p.date};${p.amount};${method};${p.note || ''}\n`;
            });
        }

        // Create and trigger download
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `szamla_${formData.invoiceNumber || 'uj'}_${formData.invoiceDate}.csv`;
        link.click();
    };

    // Add partial payment
    const handleAddPayment = () => {
        if (!paymentAmount || paymentAmount <= 0) return;
        const newPayment = {
            id: `pay_${Date.now()}`,
            amount: parseFloat(paymentAmount),
            date: paymentDate,
            method: formData.paymentMethod,
            note: paymentNote
        };
        const newPayments = [...(formData.payments || []), newPayment];
        const newPaidTotal = newPayments.reduce((s, p) => s + p.amount, 0);

        // Auto-update status if fully paid
        let newStatus = formData.status;
        if (newPaidTotal >= totalAmount && totalAmount > 0) {
            newStatus = 'paid';
        }

        setFormData({
            ...formData,
            payments: newPayments,
            paidAmount: newPaidTotal,
            status: newStatus,
            paidDate: newStatus === 'paid' ? paymentDate : formData.paidDate
        });
        setPaymentAmount(0);
        setPaymentNote("");
    };

    // Remove partial payment
    const handleRemovePayment = (index) => {
        const newPayments = [...(formData.payments || [])];
        newPayments.splice(index, 1);
        const newPaidTotal = newPayments.reduce((s, p) => s + p.amount, 0);

        // Update status if no longer fully paid
        let newStatus = formData.status;
        if (newPaidTotal < totalAmount && formData.status === 'paid') {
            newStatus = new Date(formData.dueDate) < new Date() ? 'overdue' : 'pending';
        }

        setFormData({
            ...formData,
            payments: newPayments,
            paidAmount: newPaidTotal,
            status: newStatus
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!formData.invoiceNumber || !formData.supplierId) {
            alert("Számlaszám és beszállító megadása kötelező!");
            return;
        }
        let status = formData.status;
        if (status === 'pending' && new Date(formData.dueDate) < new Date()) {
            status = 'overdue';
        }
        // Check if paid
        if (paidTotal >= totalAmount && totalAmount > 0) {
            status = 'paid';
        }
        if (receiveStock && formData.items.length > 0) {
            const updatedProducts = [...products];
            formData.items.forEach(item => {
                const productIndex = updatedProducts.findIndex(p => p.id === item.productId);
                if (productIndex > -1) {
                    updatedProducts[productIndex] = {
                        ...updatedProducts[productIndex],
                        stock: (updatedProducts[productIndex].stock || 0) + item.quantity,
                        costPrice: item.unitPrice,
                        updatedAt: Date.now()
                    };
                }
            });
            setProducts(updatedProducts);
        }
        onSave({
            ...formData,
            id: invoice?.id || `inv_${Date.now()}`,
            amount: totalAmount,
            paidAmount: paidTotal,
            status,
            stockReceived: receiveStock && formData.items.length > 0,
            attachments: attachments, // Phase 4: Include attachments
            createdAt: invoice?.createdAt || Date.now(),
            updatedAt: Date.now()
        });
    };

    // Mark as fully paid - adds a payment for remaining amount
    const handleMarkPaid = () => {
        if (remainingAmount <= 0) return;
        const fullPayment = {
            id: `pay_${Date.now()}`,
            amount: remainingAmount,
            date: new Date().toISOString().split('T')[0],
            method: formData.paymentMethod,
            note: "Teljes kifizetés"
        };
        setFormData({
            ...formData,
            status: 'paid',
            paidDate: new Date().toISOString().split('T')[0],
            paidAmount: totalAmount,
            payments: [...(formData.payments || []), fullPayment]
        });
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <span className="bg-purple-500/20 text-purple-400 p-2 rounded-lg">🧾</span>
                        {invoice ? "Számla szerkesztése" : "Számla + Áru bevételezés"}
                    </h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition text-2xl">✕</button>
                </div>
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    <form onSubmit={handleSubmit} id="invoiceForm">
                        <div className="grid grid-cols-4 gap-4 mb-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Számlaszám *</label>
                                <input type="text" value={formData.invoiceNumber} onChange={e => setFormData({ ...formData, invoiceNumber: e.target.value })} placeholder="pl. INV-2024-001" className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white" required />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Beszállító *</label>
                                <select value={formData.supplierId} onChange={e => setFormData({ ...formData, supplierId: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white" required>
                                    <option value="">Válassz...</option>
                                    {suppliers.filter(s => s.isActive).map(s => (<option key={s.id} value={s.id}>{s.name}</option>))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Számla dátuma</label>
                                <input type="date" value={formData.invoiceDate} onChange={e => setFormData({ ...formData, invoiceDate: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Fizetési határidő</label>
                                <input type="date" value={formData.dueDate} onChange={e => setFormData({ ...formData, dueDate: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white" />
                            </div>
                        </div>
                        {lowStockProducts.length > 0 && (
                            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 mb-4">
                                <div className="text-sm text-amber-400 font-semibold mb-2">⚠️ Alacsony készlet - gyors hozzáadás:</div>
                                <div className="flex flex-wrap gap-2">
                                    {lowStockProducts.slice(0, 8).map(p => (
                                        <button type="button" key={p.id} onClick={() => { setSelectedProduct(String(p.id)); setItemPrice(p.costPrice || 0); setItemQty(Math.max(1, (p.minStock || 5) - (p.stock || 0))); }} className="px-2 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded text-xs flex items-center gap-1">
                                            {p.name} <span className="bg-red-500/30 px-1 rounded text-red-300">{p.stock || 0}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                        <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 mb-4">
                            <div className="flex justify-between items-center mb-3">
                                <h3 className="font-bold text-slate-300">📦 Termék hozzáadása</h3>
                                <div className="flex gap-2">
                                    {invoices.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setShowCopyModal(true)}
                                            className="px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded-lg text-sm border border-blue-500/30 flex items-center gap-1"
                                        >
                                            📋 Előző számla
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setShowCsvImport(true)}
                                        className="px-3 py-1.5 bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 rounded-lg text-sm border border-amber-500/30 flex items-center gap-1"
                                    >
                                        📄 CSV Import
                                    </button>
                                </div>
                            </div>

                            {/* Copy from previous invoice modal */}
                            {showCopyModal && (
                                <div className="bg-slate-900/95 border border-blue-500/30 rounded-xl p-4 mb-4">
                                    <div className="flex justify-between items-center mb-3">
                                        <h4 className="text-blue-400 font-semibold">📋 Másolás előző számlából</h4>
                                        <button type="button" onClick={() => setShowCopyModal(false)} className="text-slate-400 hover:text-white">✕</button>
                                    </div>
                                    <div className="text-sm text-slate-400 mb-3">Válassz egy korábbi számlát, aminek a tételeit át szeretnéd másolni:</div>
                                    <div className="max-h-48 overflow-y-auto space-y-2">
                                        {invoices.filter(inv => inv.items && inv.items.length > 0).slice(0, 10).map(inv => (
                                            <button
                                                type="button"
                                                key={inv.id}
                                                onClick={() => handleCopyFromInvoice(inv.id)}
                                                className="w-full text-left p-3 bg-slate-800 hover:bg-slate-700 rounded-lg flex justify-between items-center"
                                            >
                                                <div>
                                                    <div className="text-white font-medium">{inv.invoiceNumber}</div>
                                                    <div className="text-xs text-slate-400">
                                                        {suppliers.find(s => s.id === inv.supplierId)?.name || 'Ismeretlen'} • {inv.invoiceDate}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-emerald-400 font-mono">{(inv.amount || 0).toLocaleString()} Ft</div>
                                                    <div className="text-xs text-slate-500">{inv.items.length} tétel</div>
                                                </div>
                                            </button>
                                        ))}
                                        {invoices.filter(inv => inv.items && inv.items.length > 0).length === 0 && (
                                            <div className="text-center text-slate-500 py-4">Nincs korábbi számla tételekkel</div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* CSV Import panel */}
                            {showCsvImport && (
                                <div className="bg-slate-900/95 border border-amber-500/30 rounded-xl p-4 mb-4">
                                    <div className="flex justify-between items-center mb-3">
                                        <h4 className="text-amber-400 font-semibold">📄 CSV Import</h4>
                                        <button type="button" onClick={() => setShowCsvImport(false)} className="text-slate-400 hover:text-white">✕</button>
                                    </div>
                                    <div className="text-sm text-slate-400 mb-2">
                                        Formátum: <code className="bg-slate-800 px-1 rounded">terméknév;mennyiség;egységár</code>
                                    </div>
                                    <div className="text-xs text-slate-500 mb-3">
                                        Példa: Kukorica;100;450 vagy Búza,50,380
                                    </div>
                                    <textarea
                                        value={csvImportText}
                                        onChange={e => setCsvImportText(e.target.value)}
                                        placeholder="Kukorica;100;450&#10;Búza;50;380&#10;Napraforgó;25;520"
                                        rows={5}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-sm mb-3"
                                    />
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={handleCsvImport}
                                            disabled={!csvImportText.trim()}
                                            className="px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg font-bold"
                                        >
                                            📥 Importálás
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => { setCsvImportText(""); setShowCsvImport(false); }}
                                            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                                        >
                                            Mégse
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Search and product select */}
                            <div className="flex gap-2 mb-3">
                                <div className="flex-1 relative">
                                    <input
                                        type="text"
                                        placeholder="🔍 Keresés név, cikkszám vagy vonalkód alapján..."
                                        value={productSearch}
                                        onChange={e => setProductSearch(e.target.value)}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white placeholder-slate-500"
                                    />
                                    {productSearch && (
                                        <button type="button" onClick={() => setProductSearch("")} className="absolute right-2 top-2 text-slate-400 hover:text-white">✕</button>
                                    )}
                                </div>
                            </div>

                            {/* Product dropdown - filtered */}
                            <div className="flex gap-2 mb-3">
                                <select
                                    value={selectedProduct}
                                    onChange={e => handleProductSelect(e.target.value)}
                                    className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
                                >
                                    <option value="">Válassz terméket... ({filteredProducts.length} találat)</option>
                                    {filteredProducts.map(p => (
                                        <option key={p.id} value={p.id}>
                                            {p.name} {(p.stock || 0) <= (p.minStock || 5) ? '⚠️' : ''} [{p.stock || 0} {p.unit || 'db'}]
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Quantity, Unit, Price row */}
                            <div className="flex gap-2 mb-3">
                                <div className="flex-1">
                                    <label className="block text-xs text-slate-400 mb-1">Mennyiség</label>
                                    <input type="number" step="any" placeholder="Menny." value={itemQty} onChange={e => setItemQty(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white" min="0.01" />
                                </div>
                                <div className="w-28">
                                    <label className="block text-xs text-slate-400 mb-1">Egység</label>
                                    <select value={itemUnit} onChange={e => setItemUnit(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white">
                                        {units.map(u => (<option key={u.value} value={u.value}>{u.label}</option>))}
                                    </select>
                                </div>
                                <div className="flex-1">
                                    <label className="block text-xs text-slate-400 mb-1">Egységár (Ft)</label>
                                    <input type="number" placeholder="Ár" value={itemPrice} onChange={e => setItemPrice(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white" />
                                </div>
                                <div className="w-36">
                                    <label className="block text-xs text-slate-400 mb-1">Lejárat</label>
                                    <input type="date" value={itemExpiry} onChange={e => setItemExpiry(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm" />
                                </div>
                                <div className="flex items-end">
                                    <button type="button" onClick={handleAddItem} disabled={!selectedProduct} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg font-bold h-10">+ Hozzáad</button>
                                </div>
                            </div>
                        </div>

                        {/* Items table with new columns */}
                        <div className="bg-slate-800/30 rounded-xl border border-slate-700 overflow-hidden mb-4">
                            <table className="w-full text-left">
                                <thead className="bg-slate-800/50">
                                    <tr className="text-slate-400 text-sm">
                                        <th className="px-4 py-3">Termék</th>
                                        <th className="px-4 py-3 text-center">Mennyiség</th>
                                        <th className="px-4 py-3 text-right">Egységár</th>
                                        <th className="px-4 py-3 text-right">Összesen</th>
                                        <th className="px-4 py-3 text-center">Lejárat</th>
                                        <th className="px-4 py-3 w-10"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-700/50">
                                    {formData.items.map((item, idx) => (
                                        <tr key={idx} className="text-slate-200">
                                            <td className="px-4 py-3">{item.name}</td>
                                            <td className="px-4 py-3 text-center">{item.quantity} {item.unit || 'db'}</td>
                                            <td className="px-4 py-3 text-right">{item.unitPrice.toLocaleString()} Ft/{item.unit || 'db'}</td>
                                            <td className="px-4 py-3 text-right font-medium text-emerald-400">{item.totalPrice.toLocaleString()} Ft</td>
                                            <td className="px-4 py-3 text-center">
                                                {item.expiryDate ? (
                                                    <span className={`text-xs px-2 py-1 rounded ${new Date(item.expiryDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) ? 'bg-red-500/20 text-red-400' : 'bg-slate-700 text-slate-300'}`}>
                                                        {item.expiryDate}
                                                    </span>
                                                ) : <span className="text-slate-500">-</span>}
                                            </td>
                                            <td className="px-4 py-3 text-right"><button type="button" onClick={() => handleRemoveItem(idx)} className="text-red-400 hover:text-red-300">🗑️</button></td>
                                        </tr>
                                    ))}
                                    {formData.items.length === 0 && (<tr><td colSpan="6" className="px-4 py-8 text-center text-slate-500 italic">Adj hozzá termékeket a bevételezéshez</td></tr>)}
                                </tbody>
                                <tfoot className="bg-slate-800/50 border-t border-slate-700">
                                    <tr className="text-lg font-bold">
                                        <td colSpan="3" className="px-4 py-3 text-right text-slate-300">Összesen:</td>
                                        <td className="px-4 py-3 text-right text-emerald-400">{totalAmount.toLocaleString()} Ft</td>
                                        <td colSpan="2"></td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                        {formData.items.length > 0 && (
                            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 mb-4">
                                <label className="flex items-center gap-3 cursor-pointer">
                                    <input type="checkbox" checked={receiveStock} onChange={e => setReceiveStock(e.target.checked)} className="w-5 h-5 rounded bg-slate-800 border-slate-600 text-emerald-500" />
                                    <div>
                                        <span className="text-emerald-400 font-semibold">📦 Készlet frissítése</span>
                                        <p className="text-sm text-slate-400">{formData.items.length} tétel ({formData.items.reduce((s, i) => s + i.quantity, 0)} db)</p>
                                    </div>
                                </label>
                            </div>
                        )}

                        {/* 💳 PAYMENT SECTION */}
                        <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 mb-4">
                            <h3 className="font-bold text-slate-300 mb-3">💳 Fizetés kezelése</h3>

                            {/* Payment summary */}
                            <div className="grid grid-cols-3 gap-4 mb-4">
                                <div className="bg-slate-900/50 rounded-lg p-3 text-center">
                                    <div className="text-xs text-slate-500 mb-1">Számla összege</div>
                                    <div className="text-lg font-bold text-white">{totalAmount.toLocaleString()} Ft</div>
                                </div>
                                <div className="bg-emerald-500/10 rounded-lg p-3 text-center border border-emerald-500/30">
                                    <div className="text-xs text-emerald-400 mb-1">Kifizetve</div>
                                    <div className="text-lg font-bold text-emerald-400">{paidTotal.toLocaleString()} Ft</div>
                                </div>
                                <div className={`rounded-lg p-3 text-center border ${remainingAmount > 0 ? 'bg-amber-500/10 border-amber-500/30' : 'bg-emerald-500/10 border-emerald-500/30'}`}>
                                    <div className={`text-xs mb-1 ${remainingAmount > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>Hátralék</div>
                                    <div className={`text-lg font-bold ${remainingAmount > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>{remainingAmount.toLocaleString()} Ft</div>
                                </div>
                            </div>

                            {/* Payment method selector */}
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-slate-400 mb-2">Fizetési mód</label>
                                <div className="flex gap-2 flex-wrap">
                                    {paymentMethods.map(m => (
                                        <button
                                            type="button"
                                            key={m.value}
                                            onClick={() => setFormData({ ...formData, paymentMethod: m.value })}
                                            className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-all ${formData.paymentMethod === m.value ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                                        >
                                            <span>{m.icon}</span>
                                            <span>{m.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Add payment form */}
                            {remainingAmount > 0 && (
                                <div className="bg-slate-900/50 rounded-lg p-3 mb-4">
                                    <div className="text-sm text-slate-400 mb-2">Új fizetés rögzítése</div>
                                    <div className="flex gap-2 flex-wrap">
                                        <div className="flex-1 min-w-[120px]">
                                            <input
                                                type="number"
                                                placeholder="Összeg (Ft)"
                                                value={paymentAmount}
                                                onChange={e => setPaymentAmount(e.target.value)}
                                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
                                            />
                                        </div>
                                        <div className="w-36">
                                            <input
                                                type="date"
                                                value={paymentDate}
                                                onChange={e => setPaymentDate(e.target.value)}
                                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
                                            />
                                        </div>
                                        <div className="flex-1 min-w-[150px]">
                                            <input
                                                type="text"
                                                placeholder="Megjegyzés (opcionális)"
                                                value={paymentNote}
                                                onChange={e => setPaymentNote(e.target.value)}
                                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
                                            />
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleAddPayment}
                                            disabled={!paymentAmount || parseFloat(paymentAmount) <= 0}
                                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg font-bold flex items-center gap-2"
                                        >
                                            💰 Rögzítés
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setPaymentAmount(remainingAmount)}
                                            className="px-3 py-2 bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 rounded-lg text-sm border border-amber-500/30"
                                        >
                                            Teljes hátralék
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Payment history */}
                            {(formData.payments || []).length > 0 && (
                                <div>
                                    <div className="text-sm text-slate-400 mb-2">Fizetési előzmények</div>
                                    <div className="bg-slate-900/50 rounded-lg overflow-hidden">
                                        <table className="w-full text-left text-sm">
                                            <thead className="bg-slate-800/50">
                                                <tr className="text-slate-400">
                                                    <th className="px-3 py-2">Dátum</th>
                                                    <th className="px-3 py-2">Összeg</th>
                                                    <th className="px-3 py-2">Mód</th>
                                                    <th className="px-3 py-2">Megjegyzés</th>
                                                    <th className="px-3 py-2 w-10"></th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-700/50">
                                                {(formData.payments || []).map((payment, idx) => (
                                                    <tr key={payment.id || idx} className="text-slate-200">
                                                        <td className="px-3 py-2">{payment.date}</td>
                                                        <td className="px-3 py-2 text-emerald-400 font-medium">{payment.amount.toLocaleString()} Ft</td>
                                                        <td className="px-3 py-2">
                                                            {paymentMethods.find(m => m.value === payment.method)?.icon || '💵'}{' '}
                                                            {paymentMethods.find(m => m.value === payment.method)?.label || payment.method}
                                                        </td>
                                                        <td className="px-3 py-2 text-slate-400">{payment.note || '-'}</td>
                                                        <td className="px-3 py-2">
                                                            <button type="button" onClick={() => handleRemovePayment(idx)} className="text-red-400 hover:text-red-300">🗑️</button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-slate-400 mb-1">Megjegyzés</label>
                            <textarea value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} rows="2" className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white" />
                        </div>

                        {/* Phase 4: Barcode Scanner */}
                        <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 mb-4">
                            <div className="flex justify-between items-center mb-3">
                                <h3 className="font-bold text-slate-300">📷 Vonalkód olvasó</h3>
                                <button
                                    type="button"
                                    onClick={() => { setShowBarcodeScanner(!showBarcodeScanner); setTimeout(() => barcodeInputRef.current?.focus(), 100); }}
                                    className={`px-3 py-1.5 rounded-lg text-sm ${showBarcodeScanner ? 'bg-cyan-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                                >
                                    {showBarcodeScanner ? '✕ Bezár' : '📷 Beolvasás'}
                                </button>
                            </div>
                            {showBarcodeScanner && (
                                <div className="flex gap-2">
                                    <input
                                        ref={barcodeInputRef}
                                        type="text"
                                        value={barcodeInput}
                                        onChange={e => setBarcodeInput(e.target.value)}
                                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleBarcodeSubmit(); } }}
                                        placeholder="Olvasd be a vonalkódot vagy írd be kézzel..."
                                        className="flex-1 bg-slate-800 border border-cyan-500/50 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-cyan-500"
                                        autoFocus
                                    />
                                    <button
                                        type="button"
                                        onClick={handleBarcodeSubmit}
                                        className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-bold"
                                    >
                                        🔍 Keresés
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Phase 4: Attachments */}
                        <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 mb-4">
                            <div className="flex justify-between items-center mb-3">
                                <h3 className="font-bold text-slate-300">📎 Csatolmányok</h3>
                                <label className="px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 rounded-lg text-sm border border-indigo-500/30 cursor-pointer flex items-center gap-1">
                                    📤 Fájl csatolása
                                    <input
                                        type="file"
                                        multiple
                                        accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                                        onChange={handleFileAttach}
                                        className="hidden"
                                    />
                                </label>
                            </div>
                            {attachments.length > 0 ? (
                                <div className="space-y-2">
                                    {attachments.map(att => (
                                        <div key={att.id} className="flex items-center justify-between bg-slate-900/50 rounded-lg p-2">
                                            <div className="flex items-center gap-2">
                                                <span className="text-2xl">
                                                    {att.type?.includes('image') ? '🖼️' :
                                                        att.type?.includes('pdf') ? '📕' :
                                                            att.type?.includes('sheet') || att.type?.includes('excel') ? '📊' : '📄'}
                                                </span>
                                                <div>
                                                    <div className="text-white text-sm">{att.name}</div>
                                                    <div className="text-xs text-slate-500">
                                                        {(att.size / 1024).toFixed(1)} KB
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                {att.dataUrl && att.type?.includes('image') && (
                                                    <a href={att.dataUrl} target="_blank" className="text-blue-400 hover:text-blue-300 text-sm">👁️</a>
                                                )}
                                                {att.dataUrl && (
                                                    <a href={att.dataUrl} download={att.name} className="text-emerald-400 hover:text-emerald-300 text-sm">⬇️</a>
                                                )}
                                                <button type="button" onClick={() => handleRemoveAttachment(att.id)} className="text-red-400 hover:text-red-300 text-sm">🗑️</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center text-slate-500 py-3 text-sm">Nincs csatolmány</div>
                            )}
                        </div>
                    </form>
                </div>
                <div className="p-6 border-t border-slate-800 flex justify-between">
                    <div className="flex gap-2">
                        <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold">Bezárás</button>
                        {/* Phase 4: Document action buttons */}
                        <button type="button" onClick={handlePrintReceipt} disabled={formData.items.length === 0} className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 font-semibold flex items-center gap-2" title="Bizonylat nyomtatása">
                            🖨️ Nyomtatás
                        </button>
                        <button type="button" onClick={handleExportExcel} disabled={formData.items.length === 0} className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 font-semibold flex items-center gap-2" title="Exportálás CSV-be">
                            📊 Export
                        </button>
                    </div>
                    <div className="flex gap-3">
                        {formData.status !== 'paid' && (<button type="button" onClick={handleMarkPaid} className="px-6 py-3 rounded-xl bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 font-semibold border border-emerald-500/50">✅ Kifizetve</button>)}
                        <button type="submit" form="invoiceForm" className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold">💾 Mentés {receiveStock && formData.items.length > 0 ? '+ Készlet' : ''}</button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// 🧾 SZÁMLA MENEDZSMENT
function InvoiceManagement({ onClose, invoices, setInvoices, suppliers, products, setProducts }) {
    const [showModal, setShowModal] = React.useState(false);
    const [editingInvoice, setEditingInvoice] = React.useState(null);
    const [filterStatus, setFilterStatus] = React.useState('all');

    // Auto-update overdue status
    React.useEffect(() => {
        const now = new Date();
        const updated = invoices.map(inv => {
            if (inv.status === 'pending' && new Date(inv.dueDate) < now) {
                return { ...inv, status: 'overdue', updatedAt: Date.now() };
            }
            return inv;
        });
        const hasChanges = updated.some((inv, i) => inv.status !== invoices[i].status);
        if (hasChanges) {
            setInvoices(updated);
        }
    }, [invoices]);

    // Statistics
    const stats = React.useMemo(() => {
        const now = new Date();
        const thisMonth = invoices.filter(inv => {
            const invDate = new Date(inv.invoiceDate);
            return invDate.getMonth() === now.getMonth() && invDate.getFullYear() === now.getFullYear();
        });

        return {
            total: invoices.length,
            pending: invoices.filter(i => i.status === 'pending').reduce((s, i) => s + (i.amount || 0), 0),
            overdue: invoices.filter(i => i.status === 'overdue').reduce((s, i) => s + (i.amount || 0), 0),
            overdueCount: invoices.filter(i => i.status === 'overdue').length,
            paidThisMonth: thisMonth.filter(i => i.status === 'paid').reduce((s, i) => s + (i.paidAmount || 0), 0)
        };
    }, [invoices]);

    const handleSaveInvoice = (invoiceData) => {
        if (editingInvoice) {
            setInvoices(invoices.map(i => i.id === invoiceData.id ? invoiceData : i));
        } else {
            setInvoices([...invoices, invoiceData]);
        }
        setShowModal(false);
        setEditingInvoice(null);
    };

    const handleDeleteInvoice = (id) => {
        if (!confirm("Biztosan törlöd a számlát?")) return;
        setInvoices(invoices.filter(i => i.id !== id));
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

    const getSupplierName = (id) => {
        const s = suppliers.find(sup => sup.id === id);
        return s ? s.name : "Ismeretlen";
    };

    const filteredInvoices = invoices
        .filter(i => filterStatus === 'all' || i.status === filterStatus)
        .sort((a, b) => new Date(b.invoiceDate) - new Date(a.invoiceDate));

    return (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col">

                {/* Header */}
                <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <span className="bg-purple-500/20 text-purple-400 p-2 rounded-lg">🧾</span>
                        Bejövő Számlák
                    </h2>
                    <button onClick={onClose} className="h-10 w-10 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition">✕</button>
                </div>

                {/* Statistics */}
                <div className="px-6 py-3 border-b border-slate-800 grid grid-cols-4 gap-4">
                    <div className="bg-slate-800/50 rounded-xl p-3 text-center">
                        <div className="text-2xl font-bold text-white">{stats.total}</div>
                        <div className="text-xs text-slate-400">Összes számla</div>
                    </div>
                    <div className="bg-amber-500/10 rounded-xl p-3 text-center border border-amber-500/20">
                        <div className="text-2xl font-bold text-amber-400">{stats.pending.toLocaleString()} Ft</div>
                        <div className="text-xs text-slate-400">Függő</div>
                    </div>
                    <div className="bg-red-500/10 rounded-xl p-3 text-center border border-red-500/20">
                        <div className="text-2xl font-bold text-red-400">{stats.overdue.toLocaleString()} Ft</div>
                        <div className="text-xs text-slate-400">Lejárt ({stats.overdueCount} db)</div>
                    </div>
                    <div className="bg-emerald-500/10 rounded-xl p-3 text-center border border-emerald-500/20">
                        <div className="text-2xl font-bold text-emerald-400">{stats.paidThisMonth.toLocaleString()} Ft</div>
                        <div className="text-xs text-slate-400">Havi kifizetés</div>
                    </div>
                </div>

                {/* Toolbar */}
                <div className="px-6 py-4 border-b border-slate-800 flex gap-4 items-center">
                    <button
                        onClick={() => { setEditingInvoice(null); setShowModal(true); }}
                        className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold transition flex items-center gap-2"
                    >
                        + Új számla
                    </button>

                    <div className="flex bg-slate-800 rounded-lg p-1">
                        {['all', 'pending', 'overdue', 'paid'].map(status => (
                            <button
                                key={status}
                                onClick={() => setFilterStatus(status)}
                                className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${filterStatus === status ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                                    }`}
                            >
                                {status === 'all' ? 'Mind' :
                                    status === 'pending' ? 'Függő' :
                                        status === 'overdue' ? '⚠️ Lejárt' : 'Kifizetve'}
                            </button>
                        ))}
                    </div>
                </div>

                {/* List */}
                <div className="flex-1 overflow-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-800/50 sticky top-0 z-10">
                            <tr>
                                <th className="px-6 py-3 text-slate-400 font-semibold">Számlaszám</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold">Beszállító</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold">Összeg</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold">Határidő</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold">Státusz</th>
                                <th className="px-6 py-3 text-slate-400 font-semibold text-right">Műveletek</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {filteredInvoices.map(invoice => (
                                <tr key={invoice.id} className={`hover:bg-slate-800/30 transition ${invoice.status === 'overdue' ? 'bg-red-500/5' : ''}`}>
                                    <td className="px-6 py-4">
                                        <div className="font-mono text-sm text-purple-400">{invoice.invoiceNumber}</div>
                                        <div className="text-xs text-slate-500">{invoice.invoiceDate}</div>
                                    </td>
                                    <td className="px-6 py-4 text-white font-medium">
                                        {getSupplierName(invoice.supplierId)}
                                    </td>
                                    <td className="px-6 py-4 text-emerald-400 font-mono">
                                        {(invoice.amount || 0).toLocaleString()} Ft
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={invoice.status === 'overdue' ? 'text-red-400 font-bold' : 'text-slate-300'}>
                                            {invoice.dueDate}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${invoice.status === 'paid' ? 'bg-emerald-500/20 text-emerald-400' :
                                            invoice.status === 'overdue' ? 'bg-red-500/20 text-red-400' :
                                                'bg-amber-500/20 text-amber-400'
                                            }`}>
                                            {invoice.status === 'paid' ? 'Kifizetve' :
                                                invoice.status === 'overdue' ? 'Lejárt' : 'Függő'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right flex justify-end gap-2">
                                        {invoice.status !== 'paid' && (
                                            <button
                                                onClick={() => handleMarkPaid(invoice)}
                                                className="p-2 rounded-lg bg-slate-800 hover:bg-emerald-600 text-emerald-400 hover:text-white transition"
                                                title="Kifizetve"
                                            >
                                                ✅
                                            </button>
                                        )}
                                        <button
                                            onClick={() => { setEditingInvoice(invoice); setShowModal(true); }}
                                            className="p-2 rounded-lg bg-slate-800 hover:bg-purple-600 text-slate-300 hover:text-white transition"
                                            title="Szerkesztés"
                                        >
                                            ✏️
                                        </button>
                                        <button
                                            onClick={() => handleDeleteInvoice(invoice.id)}
                                            className="p-2 rounded-lg bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white transition"
                                            title="Törlés"
                                        >
                                            🗑️
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {filteredInvoices.length === 0 && (
                                <tr>
                                    <td colSpan="6" className="py-12 text-center text-slate-500">
                                        Nincs megjeleníthető számla.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {showModal && (
                <InvoiceModal
                    invoice={editingInvoice}
                    onClose={() => setShowModal(false)}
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


function App() {
    const [activeCategory, setActiveCategory] = React.useState("Gazdabolt");
    const [search, setSearch] = React.useState("");
    const [cart, setCart] = React.useState([]);
    const [cashRegisterId] = React.useState("Kassza 1");
    const [cashierName] = React.useState("Bejelentkezett: Péter");

    // Product Management State
    const [showProductManagement, setShowProductManagement] = React.useState(false);

    // Products State
    const [products, setProducts] = React.useState(() => {
        const saved = localStorage.getItem('gazda-products');
        return saved ? JSON.parse(saved) : (typeof mockProducts !== 'undefined' ? mockProducts : []);
    });

    // Save products to localStorage
    React.useEffect(() => {
        localStorage.setItem('gazda-products', JSON.stringify(products));
    }, [products]);

    // Categories State
    const [categories, setCategories] = React.useState(() => {
        const saved = localStorage.getItem('gazda-categories');
        if (saved) return JSON.parse(saved);

        // Default hardcoded from data.js
        const defaults = ["Gazdabolt", "Festék", "Barkács", "Háztartás", "Kertészet"];
        return defaults.map(c => ({
            id: c.toLowerCase().replace(/\s+/g, '-'),
            name: c,
            parentId: null,
            color: '#10b981',
            icon: '📦'
        }));
    });

    // Save categories to localStorage
    React.useEffect(() => {
        localStorage.setItem('gazda-categories', JSON.stringify(categories));
    }, [categories]);

    // Supplier Management State
    const [suppliers, setSuppliers] = React.useState(() => {
        const saved = localStorage.getItem('gazda-suppliers');
        return saved ? JSON.parse(saved) : [];
    });
    const [showSupplierManagement, setShowSupplierManagement] = React.useState(false);

    // Order Management State
    const [orders, setOrders] = React.useState(() => {
        const saved = localStorage.getItem('gazda-orders');
        return saved ? JSON.parse(saved) : [];
    });
    const [showOrderManagement, setShowOrderManagement] = React.useState(false);

    // Save suppliers to localStorage
    React.useEffect(() => {
        localStorage.setItem('gazda-suppliers', JSON.stringify(suppliers));
    }, [suppliers]);

    // Save orders to localStorage
    React.useEffect(() => {
        localStorage.setItem('gazda-orders', JSON.stringify(orders));
    }, [orders]);

    // Invoice Management State
    const [invoices, setInvoices] = React.useState(() => {
        const saved = localStorage.getItem('gazda-invoices');
        return saved ? JSON.parse(saved) : [];
    });
    const [showInvoiceManagement, setShowInvoiceManagement] = React.useState(false);

    // Save invoices to localStorage
    React.useEffect(() => {
        localStorage.setItem('gazda-invoices', JSON.stringify(invoices));
    }, [invoices]);

    // Alert Modal State
    const [alertMessage, setAlertMessage] = React.useState(null);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = React.useState(false);

    // Refs for dynamic alignment
    const numpadRef = React.useRef(null);
    const firstButtonRef = React.useRef(null);
    const searchInputRef = React.useRef(null);

    // 🖥️ CUSTOMER DISPLAY SYNC
    const displayChannel = React.useRef(null);

    // Initialize BroadcastChannel for customer display
    React.useEffect(() => {
        displayChannel.current = new BroadcastChannel('pos-display');

        // Listen for state requests from customer display
        displayChannel.current.onmessage = (event) => {
            if (event.data.type === 'request-state') {
                sendToDisplay();
            }
        };

        return () => {
            if (displayChannel.current) {
                displayChannel.current.close();
            }
        };
    }, []);

    // Helper function to broadcast cart state to customer display
    const sendToDisplay = React.useCallback(() => {
        if (displayChannel.current) {
            const total = cart.reduce((sum, item) => sum + (item.product.price * item.qty), 0);
            displayChannel.current.postMessage({
                cart,
                subtotal: total,
                total
            });
        }
    }, [cart]);

    // Send updates whenever cart changes
    React.useEffect(() => {
        sendToDisplay();
    }, [cart, sendToDisplay]);

    // Dynamic alignment effect
    React.useLayoutEffect(() => {
        const alignPanels = () => {
            const numpad = numpadRef.current;
            const button = firstButtonRef.current;

            if (numpad && button) {
                // Reset to natural state first to measure correctly
                numpad.style.marginTop = '0px';
                numpad.style.paddingBottom = '0px';

                const numpadRect = numpad.getBoundingClientRect();
                const buttonRect = button.getBoundingClientRect();

                // Calculate difference (numpad is lower, so diff is positive)
                const diff = numpadRect.top - buttonRect.top;

                if (diff > 0) {
                    numpad.style.marginTop = `-${diff}px`;
                    numpad.style.paddingBottom = `${diff}px`;
                }
            }
        };

        // Run initially and on resize
        alignPanels();
        window.addEventListener('resize', alignPanels);

        // Small delay to ensure rendering is complete
        const timeoutId = setTimeout(alignPanels, 0);

        return () => {
            window.removeEventListener('resize', alignPanels);
            clearTimeout(timeoutId);
        };
    }, [mobileView, cart]); // Re-run on view or cart changes

    // Cart Panel Resize State
    const [cartWidth, setCartWidth] = React.useState(() => {
        const saved = localStorage.getItem("gazda_pos_cart_width");
        return saved ? parseInt(saved, 10) : 480;
    });
    const [isResizing, setIsResizing] = React.useState(false);

    // Save cart width to LocalStorage
    React.useEffect(() => {
        localStorage.setItem("gazda_pos_cart_width", cartWidth.toString());
    }, [cartWidth]);

    // Handle resize mouse events
    const handleResizeMouseDown = (e) => {
        e.preventDefault();
        setIsResizing(true);
    };

    React.useEffect(() => {
        const handleMouseMove = (e) => {
            if (!isResizing) return;

            const newWidth = e.clientX;
            const minWidth = 320;
            const maxWidth = window.innerWidth * 0.6;

            if (newWidth >= minWidth && newWidth <= maxWidth) {
                setCartWidth(newWidth);
            }
        };

        const handleMouseUp = () => {
            setIsResizing(false);
        };

        if (isResizing) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        };
    }, [isResizing]);



    // Mobile view state: 'cart' | 'products'
    const [mobileView, setMobileView] = React.useState("products");

    // Kijelölt tétel + numerikus billentyűzet értéke
    const [selectedItemId, setSelectedItemId] = React.useState(null);
    const [keypadValue, setKeypadValue] = React.useState("");
    const [shouldOverwriteKeypad, setShouldOverwriteKeypad] = React.useState(false);
    const [showKeypadModal, setShowKeypadModal] = React.useState(false);
    const [showManagementPanel, setShowManagementPanel] = React.useState(false);

    // Management menu items
    const managementMenuItems = [
        {
            id: 1,
            icon: "📦",
            label: "Termékkezelés",
            description: "Termékek, kategóriák, készlet",
            action: () => setShowProductManagement(true)
        },
        { id: 2, icon: "📊", label: "Jelentések", description: "Forgalom, statisztikák" },
        { id: 3, icon: "💰", label: "Kassza műveletek", description: "Nyitás/zárás, X/Z jelentés" },
        { id: 4, icon: "👥", label: "Felhasználók", description: "Kasszások, jogosultságok" },
        { id: 5, icon: "📄", label: "Dokumentumok", description: "Számlák, nyugták" },
        { id: 6, icon: "💲", label: "Árazás", description: "Árlisták, árrések" },
        { id: 7, icon: "🎯", label: "Akciók / Promóciók", description: "Kedvezmények, kampányok" },
        { id: 8, icon: "👤", label: "Ügyfelek", description: "Törzsvásárlók, hűségprogram" },
        { id: 9, icon: "🚚", label: "Beszállítók", description: "Partnerek, beszerzés", action: () => setShowSupplierManagement(true) },
        { id: 13, icon: "🧾", label: "Bejövő Számlák", description: "Számla és áru bevételezés", action: () => setShowInvoiceManagement(true) },
        { id: 10, icon: "🖨️", label: "Nyomtatók és Eszközök", description: "Nyomtatók, vonalkód olvasók" },
        { id: 11, icon: "⚙️", label: "Beállítások", description: "Cég adatok, áfa, általános" }
    ];

    // 🔢 NUMERIKUS BILLENTYŰZET LOGIKA
    const handleKeypadPress = (digit) => {
        if (shouldOverwriteKeypad) {
            setKeypadValue(String(digit));
            setShouldOverwriteKeypad(false);
        } else {
            setKeypadValue((prev) => {
                const str = String(prev || "");
                if (str.length >= 4) return str;
                if (str === "0") return String(digit);
                return str + String(digit);
            });
        }
    };

    const handleKeypadClear = () => {
        setKeypadValue("");
    };

    const handleKeypadBackspace = () => {
        setKeypadValue((prev) => String(prev || "").slice(0, -1));
    };

    const handleKeypadApply = () => {
        if (!selectedItemId || keypadValue === "") return;
        const qty = parseInt(keypadValue, 10);
        if (isNaN(qty) || qty <= 0) return;

        setCart((prev) =>
            prev
                .map((item) =>
                    item.product.id === selectedItemId
                        ? { ...item, qty }
                        : item
                )
                .filter((item) => item.qty > 0)
        );
        setShowKeypadModal(false);
    };

    const openKeypadForItem = (itemId, currentQty) => {
        setSelectedItemId(itemId);
        setKeypadValue(String(currentQty));
        setShouldOverwriteKeypad(true);
        setShowKeypadModal(true);
    };

    const filteredProducts = products.filter((p) => {
        const matchCategory = p.category === activeCategory;
        const searchTerm = search.trim().toLowerCase();
        const matchSearch =
            !searchTerm ||
            p.name.toLowerCase().includes(searchTerm) ||
            p.sku.toLowerCase().includes(searchTerm);
        return matchCategory && matchSearch;
    });



    // 🔍 KERESŐ ÉS FÓKUSZ LOGIKA
    const focusSearch = () => {
        if (searchInputRef.current) {
            searchInputRef.current.focus();
        }
    };

    // 🛒 ADD TO CART FUNCTION
    const addToCart = (product) => {
        // Determine quantity to add
        let qtyToAdd = 1;

        // If NO item is selected and we have a keypad value, use it as quantity
        if (selectedItemId === null && keypadValue && !isNaN(parseInt(keypadValue))) {
            const parsed = parseInt(keypadValue);
            if (parsed > 0) {
                qtyToAdd = parsed;
            }
        }

        setCart((prev) => {
            const existing = prev.find((item) => item.product.id === product.id);
            if (existing) {
                return prev.map((item) =>
                    item.product.id === product.id
                        ? { ...item, qty: item.qty + qtyToAdd }
                        : item
                );
            }
            return [...prev, { product, qty: qtyToAdd }];
        });

        // Reset state
        setKeypadValue("");
        setSelectedItemId(null);
        // Focus search
        focusSearch();
    };

    // --- CROSS SELL STATE ---
    const [crossSellProducts, setCrossSellProducts] = React.useState([]);

    const updateQty = (productId, delta) => {
        setCart((prev) =>
            prev
                .map((item) =>
                    item.product.id === productId
                        ? { ...item, qty: item.qty + delta }
                        : item
                )
                .filter((item) => item.qty > 0)
        );
    };

    const removeItem = (productId) => {
        setCart((prev) => prev.filter((item) => item.product.id !== productId));
        if (selectedItemId === productId) {
            setSelectedItemId(null);
            setKeypadValue("");
        }
    };

    const clearCart = () => {
        setCart([]);
        setSelectedItemId(null);
        setKeypadValue("");
    };

    const subtotal = cart.reduce(
        (sum, item) => sum + item.product.price * item.qty,
        0
    );
    const vatRate = 0.27;
    const vatAmount = Math.round(subtotal - subtotal / (1 + vatRate));
    const total = subtotal;

    const formatHuf = (value) =>
        value.toLocaleString("hu-HU", { style: "currency", currency: "HUF" });

    const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);

    const handlePayment = () => {
        if (!cart.length) return;
        setIsPaymentModalOpen(true);
    };

    const handleSearchKeyDown = (e) => {
        if (e.key === 'Enter') {
            const term = search.trim().toLowerCase();
            if (!term) return;

            // Keresés név, SKU vagy VONALKÓD alapján
            const matches = products.filter(p =>
                p.name.toLowerCase().includes(term) ||
                p.sku.toLowerCase().includes(term) ||
                (p.barcode && p.barcode.includes(term))
            );

            if (matches.length > 0) {
                // Első találat hozzáadása
                addToCart(matches[0]);
                setSearch(""); // Kereső ürítése
                // A fókusz a useEffect miatt automatikusan visszakerül
            } else {
                setAlertMessage("Nincs ilyen termék!");
                setSearch("");
                // A fókusz a modal bezárása után kerül vissza
            }
        }
    };

    // Automatikus fókusz logika
    React.useEffect(() => {
        // Csak akkor fókuszálunk, ha nincs nyitva semmilyen modal/panel
        if (!showManagementPanel && !showProductManagement && !showKeypadModal && !alertMessage) {
            focusSearch();
        }
    }, [cart, showManagementPanel, showProductManagement, showKeypadModal, keypadValue, mobileView, alertMessage]);

    return (
        <div className="h-screen bg-slate-950 text-slate-50 flex flex-col">
            {/* Header */}
            <header className="relative z-50 flex items-center justify-between px-3 sm:px-6 py-2 sm:py-3 border-b border-slate-800 bg-slate-900/70 backdrop-blur">
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    {/* Hamburger Menu Button */}
                    <button
                        onClick={() => setShowManagementPanel(true)}
                        className="h-10 w-10 flex items-center justify-center rounded-lg bg-slate-800 border border-slate-700 hover:bg-slate-700 hover:border-emerald-500 transition text-slate-300 hover:text-emerald-400"
                        title="Menedzsment panel"
                    >
                        ☰
                    </button>

                    <div className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-emerald-500 text-slate-900 font-bold text-lg sm:text-xl">
                        G+
                    </div>
                    <div>
                        <div className="text-sm sm:text-lg font-semibold tracking-wide">
                            Gazda Plusz – Kassza
                        </div>
                        <div className="hidden sm:block text-xs text-slate-400">
                            Gazdabolt • Festék • Barkács • Háztartás
                        </div>
                    </div>
                </div>

                {/* Customer Display Button */}
                <button
                    onClick={() => window.open('customer-display.html', 'CustomerDisplay', 'width=1920,height=1080')}
                    className="hidden md:flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 transition text-white font-medium shadow-lg"
                    title="Vevő kijelző megnyitása"
                >
                    <span className="text-xl">🖥️</span>
                    <span>Vevő kijelző</span>
                </button>

                {/* Kereső sáv */}
                <div className="flex-1 max-w-xl hidden sm:block mx-4">
                    <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                            🔍
                        </span>
                        <input
                            ref={searchInputRef}
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={handleSearchKeyDown}
                            placeholder="Keresés termékre vagy vonalkódra..."
                            className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2 pl-10 pr-4 text-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                            autoFocus
                        />

                        {/* Keresési Találatok Dropdown */}
                        {search.length > 0 && (
                            <div className="absolute top-full left-0 right-0 mt-2 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl overflow-hidden z-50 max-h-96 overflow-y-auto">
                                {products.filter(p =>
                                    p.name.toLowerCase().includes(search.toLowerCase()) ||
                                    p.sku.toLowerCase().includes(search.toLowerCase())
                                ).length === 0 ? (
                                    <div className="p-4 text-slate-400 text-center text-sm">
                                        Nincs találat
                                    </div>
                                ) : (
                                    products.filter(p =>
                                        p.name.toLowerCase().includes(search.toLowerCase()) ||
                                        p.sku.toLowerCase().includes(search.toLowerCase())
                                    ).map(product => (
                                        <button
                                            key={product.id}
                                            onClick={() => {
                                                addToCart(product);
                                                setSearch("");
                                                focusSearch();
                                            }}
                                            className="w-full text-left px-4 py-3 border-b border-slate-700/50 hover:bg-slate-700 transition flex justify-between items-center group"
                                        >
                                            <div>
                                                <div className="font-medium text-slate-200 group-hover:text-emerald-400 transition">{product.name}</div>
                                                <div className="text-xs text-slate-400">{product.sku}</div>
                                            </div>
                                            <div className="font-bold text-emerald-500">
                                                {formatHuf(product.price)}
                                            </div>
                                        </button>
                                    ))
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className="hidden sm:flex items-center gap-6 text-sm shrink-0">
                    <div className="px-3 py-1 rounded-full bg-slate-800 border border-slate-700">
                        {cashRegisterId}
                    </div>
                    <div className="text-slate-300">{cashierName}</div>
                </div>
            </header>

            {/* Management Panel */}
            {showManagementPanel && (
                <div className="fixed inset-0 z-50 flex">
                    {/* Overlay */}
                    <div
                        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                        onClick={() => setShowManagementPanel(false)}
                    />

                    {/* Slide-in Panel */}
                    <div className="relative w-80 h-full bg-slate-900 border-r border-slate-700 shadow-2xl overflow-y-auto animate-slide-in-left">
                        {/* Header */}
                        <div className="p-4 border-b border-slate-700 flex justify-between items-center sticky top-0 bg-slate-900 z-10">
                            <h2 className="text-xl font-bold">Menedzsment</h2>
                            <button
                                onClick={() => setShowManagementPanel(false)}
                                className="h-8 w-8 flex items-center justify-center rounded-lg  bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-red-400 transition text-xl"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Menu Items */}
                        <div className="p-3 space-y-2">
                            {managementMenuItems.map(item => (
                                <button
                                    key={item.id}
                                    onClick={() => {
                                        setShowManagementPanel(false);
                                        if (item.action) {
                                            item.action();
                                        } else {
                                            alert(`${item.label} - Hamarosan elérhető!`);
                                        }
                                    }}
                                    className="w-full text-left p-4 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 hover:border-emerald-500/50 transition group"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="text-2xl">{item.icon}</span>
                                        <div className="flex-1">
                                            <div className="font-medium text-slate-200 group-hover:text-emerald-400 transition">{item.label}</div>
                                            <div className="text-xs text-slate-400">{item.description}</div>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Product Management Modal */}
            {showProductManagement && (
                <ProductManagement
                    onClose={() => setShowProductManagement(false)}
                    products={products}
                    setProducts={setProducts}
                    categories={categories}
                    setCategories={setCategories}
                    suppliers={suppliers}
                />
            )}

            {/* Mobile tab navigation */}
            <div className="sm:hidden flex border-b border-slate-800 bg-slate-900/60">
                <button
                    onClick={() => setMobileView("products")}
                    className={`flex-1 py-3 text-sm font-medium transition ${mobileView === "products"
                        ? "text-emerald-400 border-b-2 border-emerald-500"
                        : "text-slate-400"
                        }`}
                >
                    Kassza
                </button>
                <button
                    onClick={() => setMobileView("cart")}
                    className={`flex-1 py-3 text-sm font-medium transition ${mobileView === "cart"
                        ? "text-emerald-400 border-b-2 border-emerald-500"
                        : "text-slate-400"
                        }`}
                >
                    Kosár {cart.length > 0 && `(${cart.length})`}
                </button>
            </div>

            {/* Cross-Sell / Recommendation Modal (Toast style) */}
            {crossSellProducts.length > 0 && (
                <div className="fixed bottom-24 right-4 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 z-[80] animate-slide-up">
                    <div className="bg-gradient-to-r from-indigo-600 to-blue-600 p-4 rounded-xl shadow-2xl border border-indigo-400/50 max-w-lg w-full">
                        <div className="flex justify-between items-start mb-2">
                            <h3 className="font-bold text-white flex items-center gap-2">
                                ✨ Ajánlott kiegészítők
                            </h3>
                            <button onClick={() => setCrossSellProducts([])} className="text-indigo-200 hover:text-white">✕</button>
                        </div>
                        <div className="flex overflow-x-auto gap-3 pb-1">
                            {crossSellProducts.map(p => (
                                <div key={p.id} className="min-w-[140px] bg-white/10 rounded-lg p-2 backdrop-blur-sm border border-white/10 hover:bg-white/20 transition cursor-pointer" onClick={() => { addToCart(p); setCrossSellProducts(prev => prev.filter(i => i.id !== p.id)); }}>
                                    <div className="font-medium text-white text-sm truncate">{p.name}</div>
                                    <div className="text-xs text-indigo-100">{formatHuf(p.price)}</div>
                                    <div className="mt-1 flex justify-center">
                                        <span className="bg-white/20 hover:bg-white/30 text-white text-xs px-2 py-1 rounded transition">+ Hozzáad</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Main content */}
            <main className="flex-1 flex flex-col sm:flex-row overflow-hidden">
                {/* Left: cart */}
                <section
                    className={`${mobileView === "cart" ? "flex" : "hidden"
                        } sm:flex w-full flex-col bg-slate-950/80 relative`}
                    style={{ width: window.innerWidth >= 640 ? `${cartWidth}px` : '100%' }}
                >
                    {/* Resize Handle - only visible on desktop */}
                    <div
                        onMouseDown={handleResizeMouseDown}
                        className="hidden sm:block absolute top-0 right-0 w-1 h-full bg-slate-800 hover:bg-emerald-500 cursor-col-resize z-10 transition-colors"
                        style={{
                            width: isResizing ? '3px' : '1px',
                            backgroundColor: isResizing ? 'rgb(16, 185, 129)' : ''
                        }}
                    />
                    {/* Cart header */}
                    <div className="p-3 sm:p-4 border-b border-slate-800 flex items-center justify-between">
                        <div>
                            <div className="text-sm font-semibold">Aktuális kosár</div>
                            <div className="text-xs text-slate-400">
                                {cart.length} tétel • {totalQty} db
                            </div>
                        </div>
                        <button
                            onClick={clearCart}
                            className="text-xs px-3 py-2 min-h-touch rounded-full border border-slate-700 text-slate-300 hover:bg-slate-800 hover:border-slate-500 transition"
                        >
                            Ürítés
                        </button>
                    </div>

                    {/* Cart items */}
                    <div className="flex-1 overflow-auto p-3 sm:p-4 space-y-2">
                        {cart.length === 0 ? (
                            <div className="text-sm text-slate-500">
                                A kosár üres. {window.innerWidth < 640 ? "Válts a Kassza fülre" : "Használd a jobb oldali panelt"} a műveletekhez.
                            </div>
                        ) : (
                            cart.map((item) => {
                                const isSelected = selectedItemId === item.product.id;
                                return (
                                    <div
                                        key={item.product.id}
                                        onClick={() => {
                                            setSelectedItemId(item.product.id);
                                            setKeypadValue(String(item.qty));
                                            setShouldOverwriteKeypad(true);
                                        }}
                                        className={
                                            "flex items-center justify-between rounded-xl bg-slate-900 px-3 py-3 sm:py-2 text-sm cursor-pointer border " +
                                            (isSelected
                                                ? "border-emerald-500/80 shadow-[0_0_0_1px_rgba(16,185,129,0.6)]"
                                                : "border-slate-800 hover:border-slate-700")
                                        }
                                    >
                                        <div className="flex-1 min-w-0">
                                            <div className="font-medium truncate">
                                                {item.product.name}
                                            </div>
                                            <div className="text-xs text-slate-400">
                                                {formatHuf(item.product.price)} / db
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 ml-2">
                                            {item.product.linkedProducts && item.product.linkedProducts.length > 0 && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        const recommended = products.filter(p => item.product.linkedProducts.includes(p.id));
                                                        setCrossSellProducts(recommended);
                                                    }}
                                                    className={`h-8 w-8 rounded-lg flex items-center justify-center transition border ${crossSellProducts.length > 0 && crossSellProducts.some(r => item.product.linkedProducts.includes(r.id))
                                                        ? "bg-indigo-500 text-white border-indigo-400"
                                                        : "bg-indigo-500/10 text-indigo-400 border-indigo-500/30 hover:bg-indigo-500/20"
                                                        }`}
                                                    title="Ajánlott kiegészítők megtekintése"
                                                >
                                                    🔗
                                                </button>
                                            )}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    updateQty(item.product.id, -1);
                                                }}
                                                className="h-11 w-11 min-h-touch min-w-touch rounded-full bg-slate-800 flex items-center justify-center text-xl leading-none hover:bg-slate-700 active:bg-slate-600"
                                            >
                                                –
                                            </button>
                                            <div
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    openKeypadForItem(item.product.id, item.qty);
                                                }}
                                                className="w-10 sm:w-8 text-center text-sm font-semibold cursor-pointer hover:text-emerald-400"
                                            >
                                                {item.qty}
                                            </div>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    updateQty(item.product.id, 1);
                                                }}
                                                className="h-11 w-11 min-h-touch min-w-touch rounded-full bg-emerald-500 flex items-center justify-center text-xl leading-none text-slate-950 hover:bg-emerald-400 active:bg-emerald-300"
                                            >
                                                +
                                            </button>
                                        </div>
                                        <div className="hidden sm:block w-24 text-right text-sm font-semibold ml-3">
                                            {formatHuf(item.product.price * item.qty)}
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                removeItem(item.product.id);
                                            }}
                                            className="ml-2 min-h-touch min-w-touch flex items-center justify-center text-lg text-slate-500 hover:text-red-400"
                                            title="Tétel eltávolítása"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                );
                            })
                        )}
                    </div>



                    {/* Mobile payment buttons */}
                    <div className="sm:hidden border-t border-slate-800 p-3 bg-slate-900/90 space-y-2">
                        <button
                            onClick={() => handlePayment("cash")}
                            className="w-full rounded-xl bg-emerald-500 text-slate-950 text-base font-semibold py-4 min-h-touch hover:bg-emerald-400 active:bg-emerald-300 disabled:bg-slate-600 disabled:text-slate-300 transition"
                            disabled={!cart.length}
                        >
                            💵 Készpénz
                        </button>
                        <button
                            onClick={() => handlePayment("card")}
                            className="w-full rounded-xl bg-sky-500 text-slate-950 text-base font-semibold py-4 min-h-touch hover:bg-sky-400 active:bg-sky-300 disabled:bg-slate-600 disabled:text-slate-300 transition"
                            disabled={!cart.length}
                        >
                            💳 Bankkártya
                        </button>
                        <button
                            onClick={() => handlePayment("invoice")}
                            className="w-full rounded-xl bg-amber-500 text-slate-950 text-base font-semibold py-4 min-h-touch hover:bg-amber-400 active:bg-amber-300 disabled:bg-slate-600 disabled:text-slate-300 transition"
                            disabled={!cart.length}
                        >
                            📄 Számla kiállítása
                        </button>
                    </div>
                </section>

                {/* Right: Two Column Layout */}
                <section className={`${mobileView === "products" ? "flex" : "hidden"} sm:flex flex-1 flex-col bg-slate-900/40`}>

                    {/* Totals - Moved to Top */}
                    <div className="border-b border-slate-800 p-4 space-y-3 bg-slate-900/60">
                        <div className="flex justify-between text-xs text-slate-400">
                            <span>Nettó (27% áfa mellett)</span>
                            <span>
                                {formatHuf(Math.round(subtotal / (1 + vatRate)))}
                            </span>
                        </div>
                        <div className="flex justify-between text-xs text-slate-400">
                            <span>Áfa (27%)</span>
                            <span>{formatHuf(vatAmount)}</span>
                        </div>
                        <div className="flex justify-between text-xl font-bold mt-1 text-emerald-400">
                            <span>Végösszeg</span>
                            <span>{formatHuf(total)}</span>
                        </div>
                    </div>

                    <div className="flex-1 flex flex-col sm:flex-row gap-4 p-4 h-full overflow-y-auto">

                        {/* Left Column: Numpad */}
                        <div className="flex-1 flex flex-col justify-end max-w-md mx-auto w-full">
                            <div ref={numpadRef} className="rounded-xl border border-slate-700 bg-slate-900/80 p-4 shadow-lg">
                                <div className="flex justify-between items-center mb-4">
                                    <div className="text-sm text-slate-400">
                                        Numerikus billentyűzet
                                    </div>
                                    <div className="text-xs text-slate-300">
                                        {selectedItemId
                                            ? "Kijelölt tétel mennyisége"
                                            : "Válassz egy tételt a kosárban"}
                                    </div>
                                </div>
                                <div className="mb-4 flex items-center justify-between gap-3">
                                    <div className="flex-1 text-2xl font-mono tracking-widest bg-slate-950 border border-slate-700 rounded-xl px-4 py-2 text-right text-emerald-400">
                                        {keypadValue || "0"}
                                    </div>
                                    <button
                                        onClick={handleKeypadApply}
                                        disabled={!selectedItemId || !keypadValue}
                                        className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold disabled:bg-slate-700 disabled:text-slate-400 hover:bg-emerald-400 transition"
                                    >
                                        OK
                                    </button>
                                </div>
                                <div className="grid grid-cols-3 gap-3 text-lg">
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                                        <button
                                            key={n}
                                            onClick={() => handleKeypadPress(n)}
                                            className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 transition font-medium border border-slate-700/50"
                                        >
                                            {n}
                                        </button>
                                    ))}
                                    <button
                                        onClick={handleKeypadClear}
                                        className="py-3 rounded-xl bg-slate-800 hover:bg-red-900/30 hover:text-red-400 active:bg-slate-600 transition font-medium border border-slate-700/50"
                                    >
                                        C
                                    </button>
                                    <button
                                        onClick={() => handleKeypadPress(0)}
                                        className="py-3 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 transition font-medium border border-slate-700/50"
                                    >
                                        0
                                    </button>
                                    <button
                                        onClick={handleKeypadBackspace}
                                        className="py-3 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 transition font-medium border border-slate-700/50"
                                    >
                                        ⌫
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Function Buttons + Invoice + Payment */}
                        <div className="flex-1 flex flex-col justify-end max-w-md mx-auto w-full gap-4">
                            <div className="grid grid-cols-2 gap-3">
                                <button ref={firstButtonRef} className="h-20 px-2 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 hover:border-emerald-500/50 transition flex flex-col items-center justify-center gap-1 text-slate-300 font-medium text-sm">
                                    <span className="text-2xl">💰</span> Kedvezmény
                                </button>
                                <button className="h-20 px-2 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 hover:border-emerald-500/50 transition flex flex-col items-center justify-center gap-1 text-slate-300 font-medium text-sm">
                                    <span className="text-2xl">👤</span> Vásárló
                                </button>
                                <button className="h-20 px-2 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 hover:border-emerald-500/50 transition flex flex-col items-center justify-center gap-1 text-slate-300 font-medium text-sm">
                                    <span className="text-2xl">📝</span> Megjegyzés
                                </button>
                                <button className="h-20 px-2 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 hover:border-emerald-500/50 transition flex flex-col items-center justify-center gap-1 text-slate-300 font-medium text-xs sm:text-sm">
                                    <span className="text-2xl">💾</span> <span className="text-center leading-tight">Mentés /<br />Visszahívás</span>
                                </button>
                                <button className="h-20 px-2 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 hover:border-emerald-500/50 transition flex flex-col items-center justify-center gap-1 text-slate-300 font-medium text-sm">
                                    <span className="text-2xl">↩️</span> Visszatérít
                                </button>
                                <button className="h-20 px-2 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 hover:border-emerald-500/50 transition flex flex-col items-center justify-center gap-1 text-slate-300 font-medium text-sm">
                                    <span className="text-2xl">⚙️</span> Beállítás
                                </button>
                            </div>

                            <button
                                onClick={() => handlePayment("invoice")}
                                className="w-full py-4 rounded-xl bg-amber-500 text-slate-950 text-xl font-bold hover:bg-amber-400 active:bg-amber-300 shadow-lg shadow-amber-900/20 transition flex items-center justify-center gap-3"
                                disabled={!cart.length}
                            >
                                <span>📄</span> Számla kiállítás
                            </button>

                            <button
                                onClick={() => handlePayment("cash")}
                                className="w-full py-5 rounded-xl bg-emerald-500 text-slate-950 text-2xl font-bold hover:bg-emerald-400 active:bg-emerald-300 shadow-lg shadow-emerald-900/20 transition flex items-center justify-center gap-3"
                                disabled={!cart.length}
                            >
                                <span>💳</span> Fizetés
                            </button>
                        </div>
                    </div>
                </section>
            </main>

            <PaymentModal
                isOpen={isPaymentModalOpen}
                onClose={() => setIsPaymentModalOpen(false)}
                cart={cart}
                subtotal={subtotal}
                formatHuf={formatHuf}
                clearCart={clearCart}
            />

            {/* Mobile Keypad Modal */}
            {showKeypadModal && (
                <div className="sm:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end">
                    <div className="w-full bg-slate-900 rounded-t-3xl border-t border-slate-700 p-4 animate-slide-up">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-semibold">Mennyiség megadása</h3>
                            <button
                                onClick={() => setShowKeypadModal(false)}
                                className="h-10 w-10 min-h-touch min-w-touch rounded-full bg-slate-800 flex items-center justify-center text-xl hover:bg-slate-700"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="mb-4">
                            <div className="text-2xl font-mono tracking-widest bg-slate-950 border border-slate-700 rounded-xl px-4 py-4 text-center">
                                {keypadValue || "0"}
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3 text-lg mb-4">
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                                <button
                                    key={n}
                                    onClick={() => handleKeypadPress(n)}
                                    className="py-4 min-h-touch rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 transition font-semibold"
                                >
                                    {n}
                                </button>
                            ))}
                            <button
                                onClick={handleKeypadClear}
                                className="py-4 min-h-touch rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 transition font-semibold"
                            >
                                C
                            </button>
                            <button
                                onClick={() => handleKeypadPress(0)}
                                className="py-4 min-h-touch rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 transition font-semibold"
                            >
                                0
                            </button>
                            <button
                                onClick={handleKeypadBackspace}
                                className="py-4 min-h-touch rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 transition font-semibold"
                            >
                                ⌫
                            </button>
                        </div>

                        <button
                            onClick={handleKeypadApply}
                            disabled={!selectedItemId || !keypadValue}
                            className="w-full py-4 min-h-touch rounded-xl bg-emerald-500 text-slate-950 text-base font-bold disabled:bg-slate-700 disabled:text-slate-400 hover:bg-emerald-400 transition"
                        >
                            Mennyiség beállítása
                        </button>
                    </div>
                </div>
            )}

            {/* Supplier Management Modal */}
            {showSupplierManagement && (
                <SupplierManagement
                    onClose={() => setShowSupplierManagement(false)}
                    suppliers={suppliers}
                    setSuppliers={setSuppliers}
                />
            )}

            {/* Order Management Modal */}
            {showOrderManagement && (
                <OrderManagement
                    onClose={() => setShowOrderManagement(false)}
                    orders={orders}
                    setOrders={setOrders}
                    suppliers={suppliers}
                    products={products}
                    setProducts={setProducts}
                />
            )}

            {/* Invoice Management Modal */}
            {showInvoiceManagement && (
                <InvoiceManagement
                    onClose={() => setShowInvoiceManagement(false)}
                    invoices={invoices}
                    setInvoices={setInvoices}
                    suppliers={suppliers}
                    products={products}
                    setProducts={setProducts}
                />
            )}
        </div>
    );
}

// Debug logging
console.log("App.js loading...");

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        console.error("React Error Boundary caught an error:", error, errorInfo);
        this.setState({ error, errorInfo });
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="p-10 text-white bg-red-900 h-screen overflow-auto">
                    <h1 className="text-3xl font-bold mb-4">⚠️ Something went wrong</h1>
                    <p className="text-xl mb-4">Please report this error:</p>
                    <pre className="bg-black p-4 rounded border border-red-500 font-mono text-sm whitespace-pre-wrap">
                        {this.state.error && this.state.error.toString()}
                        <br />
                        {this.state.errorInfo && this.state.errorInfo.componentStack}
                    </pre>
                    <button
                        onClick={() => {
                            localStorage.clear();
                            window.location.reload();
                        }}
                        className="mt-6 px-6 py-3 bg-red-600 hover:bg-red-500 rounded-xl font-bold text-white"
                    >
                        🗑️ CLEAR DATA & RESET (Fix Crash)
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
    <ErrorBoundary>
        <App />
    </ErrorBoundary>
);
