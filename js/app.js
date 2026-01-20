// 🔧 HELPER FUNCTIONS

// Validate product data
function validateProduct(product) {
    const errors = [];
    if (!product.name || product.name.trim() === '') {
        errors.push('A termék neve kötelező!');
    }
    if (!product.sku || product.sku.trim() === '') {
        errors.push('A cikkszám (SKU) kötelező!');
    }
    if (!product.category) {
        errors.push('Kategória kötelező!');
    }
    if (product.price <= 0) {
        errors.push('Az árnak pozitív számnak kell lennie!');
    }
    return {
        valid: errors.length === 0,
        errors
    };
}

// Generate SKU code
function generateSKU(category, timestamp) {
    const categoryPrefix = category ? category.substring(0, 3).toUpperCase() : 'PRD';
    const timeCode = timestamp.toString().slice(-6);
    return `${categoryPrefix}-${timeCode}`;
}

// Generate EAN-13 barcode
function generateBarcode(timestamp) {
    // Simple 13-digit generation (not a real EAN-13 algorithm)
    const base = '200' + timestamp.toString().slice(-9);
    return base.padEnd(13, '0');
}

// Migrate products to ensure all fields exist
function migrateProducts(products) {
    return products.map(p => ({
        id: p.id,
        name: p.name || 'Névtelen termék',
        sku: p.sku || `SKU-${p.id}`,
        barcode: p.barcode || '',
        category: p.category || 'Gazdabolt',
        price: p.price || 0,
        image: p.image || '',
        vat: p.vat || 27,
        stock: p.stock !== undefined ? p.stock : 0,
        minStock: p.minStock || 5,
        isVariant: p.isVariant || false,
        parentId: p.parentId || null,
        variantType: p.variantType || '',
        variantValue: p.variantValue || '',
        wholeSalePrice: p.wholeSalePrice || 0,
        retailPrice: p.retailPrice || p.price || 0,
        salePrice: p.salePrice || null,
        costPrice: p.costPrice || 0,
        supplier: p.supplier || '',
        supplierCode: p.supplierCode || '',
        supplierId: p.supplierId || '',
        linkedProducts: p.linkedProducts || [],
        unit: p.unit || 'db',
        useDefaultQuantity: p.useDefaultQuantity !== false, // Default: true (Simplify Quantity)
        isActive: p.isActive !== false,
        createdAt: p.createdAt || Date.now(),
        updatedAt: p.updatedAt || Date.now()
    }));
}

// Default receipt sections for settings
const DEFAULT_RECEIPT_SECTIONS = [
    { id: 'header', type: 'header', label: 'Fejléc', content: 'GAZDA PLUSZ', isVisible: true, logo: '' },
    { id: 'meta', type: 'meta', label: 'Meta információk', isVisible: true },
    { id: 'items', type: 'items', label: 'Tételek', isVisible: true },
    { id: 'tax', type: 'tax', label: 'ÁFA bontás', isVisible: true },
    { id: 'total', type: 'total', label: 'Végösszeg', isVisible: true },
    { id: 'payment', type: 'payment', label: 'Fizetés', isVisible: true },
    { id: 'barcode', type: 'barcode', label: 'Vonalkód', isVisible: false },
    { id: 'footer', type: 'footer', label: 'Lábléc', content: 'Köszönjük a vásárlást!', isVisible: true }
];

// 📝 TERMÉK SZERKESZTŐ MODAL
function ProductModal({ product, onClose, onSave, categories, allProducts, suppliers, onCreateVariant }) {
    const [activeTab, setActiveTab] = React.useState('basic');
    const [formData, setFormData] = React.useState(
        product ? {
            ...product,
            useDefaultQuantity: product.useDefaultQuantity !== undefined ? product.useDefaultQuantity : true
        } : {
            name: "",
            useDefaultQuantity: true, // Default: Enable quick add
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
            linkedProducts: product?.linkedProducts || [],
            unit: (product?.unit || "db").toLowerCase(),
            isActive: true
        }
    );
    const [validationErrors, setValidationErrors] = React.useState([]);
    // New state for variant form
    const [newVariant, setNewVariant] = React.useState({
        type: "Méret",
        value: "",
        price: ""
    });
    const [linkedSearchTerm, setLinkedSearchTerm] = React.useState("");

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
            unit: formData.unit || "db",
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

    const handleToggleLinkedProduct = (targetId) => {
        let currentLinks = formData.linkedProducts || [];
        if (currentLinks.includes(targetId)) {
            currentLinks = currentLinks.filter(id => id !== targetId);
        } else {
            currentLinks = [...currentLinks, targetId];
        }
        setFormData({ ...formData, linkedProducts: currentLinks });
    };


    const handleAddVariant = (e) => {
        e.preventDefault();

        if (!newVariant.value) return;

        onCreateVariant({
            ...product, // Inherit base properties
            id: undefined, // New ID will be generated
            parentId: product.id,
            isVariant: true,
            variantType: newVariant.type,
            variantValue: newVariant.value,
            name: `${product.name} (${newVariant.value})`,
            price: parseInt(newVariant.price, 10) || product.price,
            retailPrice: parseInt(newVariant.price, 10) || product.price,
            sku: `${product.sku}-${newVariant.value.toUpperCase().replace(/\s+/g, '')}`,
            stock: 0, // Start with 0 stock
            linkedProducts: [],
            isActive: true
        });

        // Reset form
        setNewVariant({
            type: "Méret",
            value: "",
            price: ""
        });
    };

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="w-full max-w-4xl bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl animate-slide-up my-8">
                {/* Header */}
                <div className="p-6 border-b border-zinc-800 flex justify-between items-center">
                    <h3 className="text-xl font-bold text-zinc-100">
                        {product ? "Termék szerkesztése" : "Új termék hozzáadása"}
                    </h3>
                    <div className="flex items-center gap-4">
                        {/* DEBUG: Show linked count */}
                        {formData.linkedProducts?.length > 0 && (
                            <span className="text-xs px-2 py-1 rounded bg-zinc-800 text-emerald-400 border border-emerald-500/30">
                                {formData.linkedProducts.length} kapcsolódó
                            </span>
                        )}
                        {allProducts.filter(p => p.parentId === product?.id).length > 0 && (
                            <span className="text-xs px-2 py-1 rounded bg-zinc-800 text-blue-400 border border-blue-500/30">
                                {allProducts.filter(p => p.parentId === product.id).length} variáció
                            </span>
                        )}
                        <button onClick={onClose} className="text-zinc-400 hover:text-white transition text-2xl">✕</button>
                    </div>
                </div>

                {/* Validation Errors */}
                {validationErrors.length > 0 && (
                    <div className="mx-6 mt-4 p-4 bg-red-500/10 border border-red-500/50 rounded-xl">
                        {validationErrors.map((err, idx) => (
                            <div key={idx} className="text-red-400 text-sm">• {err}</div>
                        ))}
                    </div>
                )}

                {/* Tabs */}
                <div className="px-6 pt-4 flex gap-2 border-b border-zinc-800 flex-wrap">
                    {[
                        { id: 'basic', label: '📋 Alap Adatok' },
                        { id: 'inventory', label: '📦 Készlet' },
                        { id: 'pricing', label: '💰 Árak' },
                        { id: 'supplier', label: '🏪 Szállító' },
                        { id: 'linked', label: '🔗 Kapcsolódó' },
                        { id: 'variants', label: '🎨 Variációk' }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-4 py-2 font-medium transition rounded-t-xl ${activeTab === tab.id
                                ? 'bg-zinc-800 text-emerald-400 border-t border-x border-zinc-700'
                                : 'text-zinc-400 hover:text-zinc-200'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* BASIC TAB */}
                    {activeTab === 'basic' && (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-zinc-400 mb-1">Termék neve *</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-1">Cikkszám / SKU *</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            required
                                            value={formData.sku}
                                            onChange={e => setFormData({ ...formData, sku: e.target.value })}
                                            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleGenerateSKU}
                                            className="px-4 py-2 bg-zinc-700 hover:bg-zinc-600 rounded-xl text-zinc-200 font-medium transition"
                                            title="SKU generálás"
                                        >
                                            🔄
                                        </button>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-1">Vonalkód (EAN-13)</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            pattern="\d{13}"
                                            value={formData.barcode}
                                            onChange={e => setFormData({ ...formData, barcode: e.target.value })}
                                            placeholder="1234567890123"
                                            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleGenerateBarcode}
                                            className="px-4 py-2 bg-zinc-700 hover:bg-zinc-600 rounded-xl text-zinc-200 font-medium transition"
                                            title="Vonalkód generálás"
                                        >
                                            🔄
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-1">Kategória *</label>
                                    <select
                                        value={formData.category}
                                        onChange={e => setFormData({ ...formData, category: e.target.value })}
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                    >
                                        {categories.map(cat => (
                                            <option key={cat.id} value={cat.name}>{cat.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-1">ÁFA *</label>
                                    <select
                                        value={formData.vat}
                                        onChange={e => setFormData({ ...formData, vat: parseInt(e.target.value) })}
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                    >
                                        <option value={5}>5%</option>
                                        <option value={18}>18%</option>
                                        <option value={27}>27%</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-zinc-400 mb-1">Beszállító</label>
                                <select
                                    value={formData.supplierId}
                                    onChange={e => setFormData({ ...formData, supplierId: e.target.value })}
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                >
                                    <option value="">Nincs beszállító</option>
                                    {suppliers && suppliers.filter(s => s.isActive).map(s => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-zinc-400 mb-1">Mértékegység</label>
                                <select
                                    value={(formData.unit || "db").toLowerCase()}
                                    onChange={e => setFormData({ ...formData, unit: e.target.value })}
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                >
                                    {["db", "kg", "g", "l", "ml", "m", "cm", "csomag", "pár", "szett"].map(u => (
                                        <option key={u} value={u}>{u}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-zinc-400 mb-1">Termék kép (URL vagy feltöltés)</label>
                                <div className="space-y-2">
                                    <input
                                        type="text"
                                        value={formData.image && formData.image.startsWith('http') ? formData.image : ''}
                                        onChange={e => setFormData({ ...formData, image: e.target.value })}
                                        placeholder="https://example.com/kep.jpg"
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                    />
                                    <div className="flex gap-2 items-center">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageUpload}
                                            className="flex-1 text-sm text-zinc-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-emerald-500 file:text-zinc-950 hover:file:bg-emerald-400 file:cursor-pointer"
                                        />
                                        {formData.image && (
                                            <img src={formData.image} alt="Preview" className="h-12 w-12 object-cover rounded-lg border border-zinc-700" />
                                        )}
                                    </div>
                                    <p className="text-xs text-zinc-500">Max. 100KB</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-6">
                                <div className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        id="useDefaultQuantity"
                                        checked={formData.useDefaultQuantity}
                                        onChange={e => setFormData({ ...formData, useDefaultQuantity: e.target.checked })}
                                        className="w-4 h-4 rounded bg-zinc-800 border-zinc-700 text-emerald-500 focus:ring-emerald-500"
                                    />
                                    <label htmlFor="useDefaultQuantity" className="text-sm text-zinc-300">Alapértelmezett mennyiség</label>
                                </div>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        id="isActive"
                                        checked={formData.isActive}
                                        onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                                        className="w-4 h-4 rounded bg-zinc-800 border-zinc-700 text-emerald-500 focus:ring-emerald-500"
                                    />
                                    <label htmlFor="isActive" className="text-sm text-zinc-300">Aktív termék</label>
                                </div>
                            </div>
                        </>
                    )}

                    {/* INVENTORY TAB */}
                    {activeTab === 'inventory' && (
                        <>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-1">Aktuális készlet (db) *</label>
                                    <input
                                        type="number"
                                        required
                                        min="0"
                                        value={formData.stock}
                                        onChange={e => setFormData({ ...formData, stock: e.target.value })}
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-1">Minimum készlet (riasztás)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formData.minStock}
                                        onChange={e => setFormData({ ...formData, minStock: e.target.value })}
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                    />
                                    <p className="text-xs text-zinc-500 mt-1">Figyelmeztetés, ha a készlet ez alá esik</p>
                                </div>
                            </div>

                            <div className="p-4 bg-zinc-800/50 rounded-xl">
                                <div className="text-sm text-zinc-400 mb-2">Készlet státusz:</div>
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
                                    <label className="block text-sm font-medium text-zinc-400 mb-1">Beszerzési ár (nettó)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formData.costPrice}
                                        onChange={e => setFormData({ ...formData, costPrice: e.target.value })}
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                        placeholder="0"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-1">Nagyker ár (bruttó)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formData.wholeSalePrice}
                                        onChange={e => setFormData({ ...formData, wholeSalePrice: e.target.value })}
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                        placeholder="0"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-1">Kisker ár (bruttó) *</label>
                                    <input
                                        type="number"
                                        required
                                        min="0"
                                        value={formData.retailPrice || formData.price}
                                        onChange={e => setFormData({ ...formData, retailPrice: e.target.value, price: e.target.value })}
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                    />
                                    <p className="text-xs text-zinc-500 mt-1">Ez lesz az alapértelmezett ár</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-1">Akciós ár (opcionális)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formData.salePrice || ''}
                                        onChange={e => setFormData({ ...formData, salePrice: e.target.value })}
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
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
                                <label className="block text-sm font-medium text-zinc-400 mb-1">Szállító neve</label>
                                <input
                                    type="text"
                                    value={formData.supplier}
                                    onChange={e => setFormData({ ...formData, supplier: e.target.value })}
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                    placeholder="Pl: Agrár Kft."
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-zinc-400 mb-1">Szállítói cikkszám</label>
                                <input
                                    type="text"
                                    value={formData.supplierCode}
                                    onChange={e => setFormData({ ...formData, supplierCode: e.target.value })}
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                    placeholder="Pl: AGR-FG-10"
                                />
                            </div>
                        </>
                    )}

                    {/* LINKED PRODUCTS TAB */}
                    {activeTab === 'linked' && (
                        <div className="space-y-4">
                            <div className="bg-zinc-800/50 p-4 rounded-xl border border-zinc-700">
                                <h4 className="font-semibold text-emerald-400 mb-2">Kapcsolódó termékek hozzáadása</h4>
                                <p className="text-sm text-zinc-400 mb-3">Válassz a listából egy terméket, amit össze szeretnél kapcsolni ezzel (pl. Lapát fejhez a nyelet).</p>

                                {/* Search Input */}
                                <div className="mb-3 relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">🔍</span>
                                    <input
                                        type="text"
                                        placeholder="Keresés név vagy cikkszám alapján..."
                                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl py-2 pl-10 pr-4 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                        onChange={(e) => setLinkedSearchTerm(e.target.value)}
                                    />
                                </div>

                                <select
                                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                    onChange={(e) => {
                                        const selectedValue = e.target.value;
                                        if (selectedValue) {
                                            // Find the product to get the correct ID type (number or string)
                                            const selectedProduct = allProducts.find(p => String(p.id) === selectedValue);
                                            if (selectedProduct) {
                                                handleToggleLinkedProduct(selectedProduct.id);
                                            }
                                            e.target.value = ""; // Reset select
                                        }
                                    }}
                                >
                                    <option value="">-- Válassz terméket --</option>
                                    {allProducts
                                        .filter(p => p.id !== (formData.id || -1) && !(formData.linkedProducts || []).includes(p.id))
                                        .filter(p => {
                                            if (!linkedSearchTerm) return true;
                                            const term = linkedSearchTerm.toLowerCase();
                                            return p.name.toLowerCase().includes(term) || (p.sku && p.sku.toLowerCase().includes(term));
                                        })
                                        .map(p => (
                                            <option key={p.id} value={p.id}>
                                                {p.name} ({formatHuf(p.price)})
                                            </option>
                                        ))
                                    }
                                </select>
                            </div>

                            <div className="space-y-2">
                                <h4 className="font-semibold text-zinc-300">Jelenlegi kapcsolatok:</h4>
                                {!formData.linkedProducts || formData.linkedProducts.length === 0 ? (
                                    <div className="text-zinc-500 italic text-sm">Nincs összekapcsolt termék.</div>
                                ) : (
                                    formData.linkedProducts.map(linkedId => {
                                        const linkedProduct = allProducts.find(p => p.id === linkedId);
                                        if (!linkedProduct) return null;
                                        return (
                                            <div key={linkedId} className="flex items-center justify-between p-3 bg-zinc-800 border border-zinc-700 rounded-xl">
                                                <div>
                                                    <div className="font-medium text-zinc-200">{linkedProduct.name}</div>
                                                    <div className="text-xs text-zinc-400">{linkedProduct.sku} • {formatHuf(linkedProduct.price)}</div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleLinkedProduct(linkedId)}
                                                    className="text-red-400 hover:text-red-300 text-sm font-medium px-3 py-1 rounded-lg hover:bg-red-400/10 transition"
                                                >
                                                    Leválasztás
                                                </button>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    )}

                    {/* VARIATIONS TAB - NEW */}
                    {activeTab === 'variants' && (
                        <div className="space-y-6">
                            {/* Warning if new product */}
                            {(!product || !product.id) && (
                                <div className="p-4 bg-yellow-500/10 border border-yellow-500/50 rounded-xl text-yellow-500">
                                    ⚠️ A variációk hozzáadásához először mentsd el a terméket!
                                </div>
                            )}

                            {product && product.id && (
                                <>
                                    {/* Existing Variants List */}
                                    <div>
                                        <h4 className="font-semibold text-zinc-300 mb-2">Jelenlegi Variációk</h4>
                                        <div className="space-y-2">
                                            {allProducts.filter(p => p.parentId === product.id).length === 0 ? (
                                                <div className="text-zinc-500 italic text-sm p-4 bg-zinc-800/30 rounded-xl border border-dashed border-zinc-700">
                                                    Nincsenek létrehozott variációk. Használd az űrlapot új létrehozásához.
                                                </div>
                                            ) : (
                                                allProducts.filter(p => p.parentId === product.id).map(variant => (
                                                    <div key={variant.id} className="flex items-center justify-between p-3 bg-zinc-800 border border-purple-500/20 rounded-xl">
                                                        <div className="flex flex-col">
                                                            <div className="font-medium text-zinc-200">
                                                                <span className="text-purple-400 font-bold mr-2">[{variant.variantType}: {variant.variantValue}]</span>
                                                                {variant.name}
                                                            </div>
                                                            <div className="text-xs text-zinc-400">
                                                                SKU: {variant.sku} • Ár: {formatHuf(variant.price)} • Készlet: {variant.stock} db
                                                            </div>
                                                        </div>
                                                        <span className="text-xs px-2 py-1 bg-zinc-700 rounded text-zinc-300">
                                                            ID: {variant.id}
                                                        </span>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>

                                    {/* Create New Variant Form */}
                                    <div className="bg-zinc-800/50 p-4 rounded-xl border border-zinc-700">
                                        <h4 className="font-semibold text-emerald-400 mb-3">Új variáció hozzáadása</h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                                            <div>
                                                <label className="block text-xs font-medium text-zinc-400 mb-1">Típus</label>
                                                <select
                                                    value={newVariant.type}
                                                    onChange={e => setNewVariant({ ...newVariant, type: e.target.value })}
                                                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                                >
                                                    <option value="Méret">Méret</option>
                                                    <option value="Szín">Szín</option>
                                                    <option value="Kiszerelés">Kiszerelés</option>
                                                    <option value="Anyag">Anyag</option>
                                                    <option value="Egyéb">Egyéb</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-zinc-400 mb-1">Érték (pl. XL, Piros)</label>
                                                <input
                                                    value={newVariant.value}
                                                    onChange={e => setNewVariant({ ...newVariant, value: e.target.value })}
                                                    type="text"
                                                    required
                                                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                                    placeholder="Érték..."
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-zinc-400 mb-1">Ár (Ha eltér)</label>
                                                <input
                                                    value={newVariant.price}
                                                    onChange={e => setNewVariant({ ...newVariant, price: e.target.value })}
                                                    type="number"
                                                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                                    placeholder={formData.price}
                                                />
                                            </div>
                                            <div className="sm:col-span-3 pt-2">
                                                <button
                                                    onClick={handleAddVariant}
                                                    type="button"
                                                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold py-2 px-4 rounded-lg transition"
                                                >
                                                    + Variáció létrehozása
                                                </button>
                                                <p className="text-xs text-zinc-500 mt-2 text-center">
                                                    Ez azonnal létrehoz egy új "gyerek" terméket a fenti adatokkal.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    )}


                    {/* Action Buttons */}
                    <div className="pt-4 flex gap-3 border-t border-zinc-800">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-3 rounded-xl bg-zinc-800 text-zinc-300 font-medium hover:bg-zinc-700 transition"
                        >
                            Mégse
                        </button>
                        <button
                            type="submit"
                            className="flex-1 py-3 rounded-xl bg-emerald-500 text-zinc-950 font-bold hover:bg-emerald-400 transition"
                        >
                            💾 Mentés
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}


// 📂 INTERAKTÍV KATEGÓRIA FA
// Moved to js/components/CategoryManager.js




// 🗂️ PARTNER DATABASE UTILITIES
const PartnerDB = {
    STORAGE_KEY: 'pos_partners',

    // Get all partners
    getAll() {
        const data = localStorage.getItem(this.STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    },

    // Search partners by name or tax number
    search(query) {
        if (!query || query.length < 2) return [];
        const partners = this.getAll();
        const q = query.toLowerCase();
        return partners.filter(p =>
            p.name.toLowerCase().includes(q) ||
            (p.taxNumber && p.taxNumber.includes(q))
        ).sort((a, b) => new Date(b.lastUsed) - new Date(a.lastUsed)).slice(0, 10);
    },

    // Get partner by tax number
    getByTaxNumber(taxNumber) {
        if (!taxNumber) return null;
        const partners = this.getAll();
        return partners.find(p => p.taxNumber === taxNumber);
    },

    // Add or update partner
    addOrUpdate(partnerData) {
        const partners = this.getAll();
        const existingIndex = partnerData.taxNumber
            ? partners.findIndex(p => p.taxNumber === partnerData.taxNumber)
            : partners.findIndex(p => p.name === partnerData.name);

        const partner = {
            id: existingIndex >= 0 ? partners[existingIndex].id : this._generateId(),
            name: partnerData.name,
            taxNumber: partnerData.taxNumber || '',
            zip: partnerData.zip || '',
            city: partnerData.city || '',
            address: partnerData.address || '',
            email: partnerData.email || '',
            lastUsed: new Date().toISOString(),
            createdAt: existingIndex >= 0 ? partners[existingIndex].createdAt : new Date().toISOString()
        };

        if (existingIndex >= 0) {
            partners[existingIndex] = partner;
        } else {
            partners.push(partner);
        }

        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(partners));
        return partner;
    },

    // Delete partner
    delete(id) {
        const partners = this.getAll();
        const filtered = partners.filter(p => p.id !== id);
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filtered));
    },

    // Generate unique ID
    _generateId() {
        return 'partner_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
};

// 🧾 SZÁMLÁZZ.HU UTILITY
window.callSzamlazz = async (action, data, printAgentUrl) => {
    if (action !== 'create_invoice') throw new Error(`Unsupported action: ${action}`);

    const apiKey = localStorage.getItem('szamlazz_api_key');
    if (!apiKey) throw new Error("Nincs beállítva Számla Agent kulcs! (Beállítások)");

    const escapeXml = (unsafe) => {
        if (typeof unsafe !== 'string') return unsafe;
        return unsafe.replace(/[<>&'"]/g, c => {
            switch (c) {
                case '<': return '&lt;';
                case '>': return '&gt;';
                case '&': return '&amp;';
                case '\'': return '&apos;';
                case '"': return '&quot;';
            }
        });
    };

    // Construct XML
    // Note: 'elado' block is omitted to use Számlázz.hu account defaults
    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<xmlszamla xmlns="http://www.szamlazz.hu/xmlszamla" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.szamlazz.hu/xmlszamla https://www.szamlazz.hu/szamla/docs/xsds/agent/xmlszamla.xsd">
    <beallitasok>
        <szamlaagentkulcs>${escapeXml(apiKey)}</szamlaagentkulcs>
        <eszamla>true</eszamla>
        <szamlaLetoltes>true</szamlaLetoltes>
        <valaszVerzio>2</valaszVerzio>
    </beallitasok>
    <fejlec>
        <keltDatum>${escapeXml(data.header.date)}</keltDatum>
        <teljesitesDatum>${escapeXml(data.header.date)}</teljesitesDatum>
        <fizetesiHataridoDatum>${escapeXml(data.header.dueDate)}</fizetesiHataridoDatum>
        <fizmod>${escapeXml(data.header.paymentMethod)}</fizmod>
        <penznem>${escapeXml(data.header.currency)}</penznem>
        <szamlaNyelve>hu</szamlaNyelve>
        <megjegyzes>${escapeXml(data.header.comment || "")}</megjegyzes>
        <rendelesSzam>${escapeXml(data.header.orderNumber)}</rendelesSzam>
        <fizetve>true</fizetve>
    </fejlec>
    <elado>
        <bank></bank>
        <bankszamlaszam></bankszamlaszam>
        <emailReplyto></emailReplyto>
        <emailTargy>Számla értesítő</emailTargy>
        <emailSzoveg>Mellékelten küldjük a számlát.</emailSzoveg>
        <alairoNeve>Gazdabolt</alairoNeve>
    </elado>
    <vevo>
        <nev>${escapeXml(data.buyer.name)}</nev>
        <irsz>${escapeXml(data.buyer.zip)}</irsz>
        <telepules>${escapeXml(data.buyer.city)}</telepules>
        <cim>${escapeXml(data.buyer.address)}</cim>
        <email>${escapeXml(data.buyer.email)}</email>
        <sendEmail>${data.buyer.sendEmail ? 'true' : 'false'}</sendEmail>
        <adoszam>${escapeXml(data.buyer.taxNumber)}</adoszam>
    </vevo>
    <tetelek>
`;

    data.items.forEach(item => {
        xml += `        <tetel>
            <megnevezes>${escapeXml(item.name)}</megnevezes>
            <mennyiseg>${item.quantity}</mennyiseg>
            <mennyisegiEgyseg>${escapeXml(item.unit)}</mennyisegiEgyseg>
            <nettoEgysegar>${item.netUnitPrice}</nettoEgysegar>
            <afakulcs>${item.vat}</afakulcs>
            <nettoErtek>${item.netValue}</nettoErtek>
            <afaErtek>${item.vatValue}</afaErtek>
            <bruttoErtek>${item.grossValue}</bruttoErtek>
        </tetel>
`;
    });

    xml += `    </tetelek>
</xmlszamla>`;

    console.log("Sending XML to Agent:", xml);

    const response = await fetch(`${printAgentUrl}/szamlazz/proxy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ xml })
    });

    if (!response.ok) {
        const txt = await response.text();
        throw new Error(`Print Agent Proxy Hiba (${response.status}): ${txt}`);
    }

    const responseText = await response.text();
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(responseText, "text/xml");

    // Check Agent generated error
    const success = xmlDoc.getElementsByTagName("sikeres")[0]?.textContent === "true";
    if (!success) {
        const errorMsg = xmlDoc.getElementsByTagName("hibauzenet")[0]?.textContent || "Ismeretlen Számlázz.hu hiba (XML válaszban)";
        const errorCode = xmlDoc.getElementsByTagName("hibakod")[0]?.textContent;
        throw new Error(`${errorMsg} (Kód: ${errorCode})`);
    }

    return xmlDoc;
};

// 🧾 SZÁMLÁZZ.HU MODAL
function SzamlazzInvoiceModal({ isOpen, onClose, transactionData, onSuccess, customers = [] }) {
    if (!isOpen || !transactionData) return null;

    const [buyer, setBuyer] = React.useState({
        name: "",
        zip: "",
        city: "",
        address: "",
        taxNumber: "",
        email: "",
        sendEmail: true
    });
    const [isCompany, setIsCompany] = React.useState(false);
    const [paymentMethod, setPaymentMethod] = React.useState(null);
    const [comment, setComment] = React.useState("");
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [error, setError] = React.useState(null);
    const [successData, setSuccessData] = React.useState(null);

    // Partner autocomplete states
    const [partnerQuery, setPartnerQuery] = React.useState('');
    const [partnerSuggestions, setPartnerSuggestions] = React.useState([]);
    const [showSuggestions, setShowSuggestions] = React.useState(false);
    const [savePartner, setSavePartner] = React.useState(true);

    // NAV query states
    const [isLoadingNAV, setIsLoadingNAV] = React.useState(false);
    const [navError, setNavError] = React.useState(null);

    // Effect: Load buyer from transaction if available
    React.useEffect(() => {
        if (transactionData.customer) {
            setBuyer({
                name: transactionData.customer.name || "",
                zip: transactionData.customer.zip || "",
                city: transactionData.customer.city || "",
                address: transactionData.customer.address || "",
                taxNumber: transactionData.customer.taxNumber || "",
                email: transactionData.customer.email || "",
                sendEmail: !!transactionData.customer.email
            });
            setIsCompany(!!transactionData.customer.taxNumber);
        }
    }, [transactionData]);

    // Debounced partner search
    React.useEffect(() => {
        if (!partnerQuery || partnerQuery.length < 2) {
            setPartnerSuggestions([]);
            return;
        }

        const timer = setTimeout(() => {
            if (!customers) return;
            const term = partnerQuery.toLowerCase();
            const results = customers.filter(c =>
                c.name && c.name.toLowerCase().includes(term)
            ).slice(0, 5); // Limit to 5 results
            setPartnerSuggestions(results);
        }, 300);

        return () => clearTimeout(timer);
    }, [partnerQuery, customers]);

    // Select partner from suggestions
    const selectPartner = (partner) => {
        // Address Parsing Logic (Legacy Fallback)
        let { zip, city, address } = partner;

        // If zip or city is missing but address is set, try to parse it
        if ((!zip || !city) && address && address.length > 5) {
            // Regex: 1234 City, Street 1.
            const match = address.match(/^(\d{4})\s+([^\d,]+)[,]*\s*(.+)$/);
            if (match) {
                zip = match[1];
                city = match[2].trim();
                address = match[3].trim();
            }
        }

        setBuyer({
            name: partner.name,
            zip: zip || "",
            city: city || "",
            address: address || "",
            taxNumber: partner.taxNumber,
            email: partner.email,
            sendEmail: !!partner.email
        });
        setPartnerQuery(partner.name);
        setIsCompany(!!partner.taxNumber);
        setShowSuggestions(false);
        setSavePartner(false); // Already in DB
    };

    // NAV Query Handler
    const handleNAVQuery = async () => {
        if (!buyer.taxNumber) {
            setNavError("Adószám megadása kötelező!");
            return;
        }

        setNavError(null);
        setIsLoadingNAV(true);

        try {
            const printAgentUrl = localStorage.getItem('print_agent_url') || 'http://localhost:8080';
            const credentials = {
                user: localStorage.getItem('nav_api_user'),
                password: localStorage.getItem('nav_api_password'),
                signKey: localStorage.getItem('nav_api_sign_key'),
                taxNumber: localStorage.getItem('nav_own_tax_number')
            };

            if (!credentials.user || !credentials.password || !credentials.signKey || !credentials.taxNumber) {
                setNavError("NAV API konfiguráció hiányzik! Ellenőrizd a Beállításokat.");
                return;
            }

            const response = await fetch(`${printAgentUrl}/nav/query-taxpayer`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ taxNumber: buyer.taxNumber, credentials })
            });

            const result = await response.json();

            if (result.success && result.data) {
                setBuyer(prev => ({
                    ...prev,
                    name: result.data.name,
                    zip: result.data.zip || prev.zip,
                    city: result.data.city || prev.city,
                    address: result.data.address || prev.address
                }));
                setPartnerQuery(result.data.name);
                setSavePartner(true); // New NAV data, save it
                setNavError(null);
            } else {
                setNavError(result.error || "NAV lekérdezés sikertelen");
            }
        } catch (err) {
            console.error('NAV Query Error:', err);
            setNavError("Hiba történt a NAV lekérdezés során: " + err.message);
        } finally {
            setIsLoadingNAV(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        // Validation
        if (!paymentMethod) {
            setError("Kérlek válassz fizetési módot (Készpénz vagy Bankkártya)!");
            return;
        }

        if (isCompany && !buyer.taxNumber) {
            setError("Céges számlához kötelező az adószám!");
            return;
        }
        if (!buyer.name || !buyer.zip || !buyer.city || !buyer.address) {
            setError("Minden cím adat kötelező!");
            return;
        }

        setIsSubmitting(true);

        try {
            const printAgentUrl = localStorage.getItem('print_agent_url') || 'http://localhost:8080';

            // Prepare items
            // Prepare items
            let items = transactionData.items.map(item => {
                const netPrice = Math.round(item.price / 1.27); // Assuming 27% VAT
                const vatAmount = item.price - netPrice;
                return {
                    name: item.name,
                    quantity: item.qty || 1,
                    unit: item.unit || 'db',
                    netUnitPrice: netPrice,
                    vat: '27',
                    netValue: netPrice * (item.qty || 1),
                    vatValue: vatAmount * (item.qty || 1),
                    grossValue: item.price * (item.qty || 1)
                };
            });

            // 🪙 Rounding for Cash payments (Hungarian 5 Ft rule)
            if (paymentMethod === 'cash') {
                const currentTotal = items.reduce((sum, item) => sum + item.grossValue, 0);
                const roundedTotal = Math.round(currentTotal / 5) * 5;
                const diff = roundedTotal - currentTotal;

                if (diff !== 0) {
                    items.push({
                        name: 'Kerekítési különbözet',
                        quantity: 1,
                        unit: 'db',
                        netUnitPrice: diff,
                        vat: 'AAM', // Tax free rounding diff
                        netValue: diff,
                        vatValue: 0,
                        grossValue: diff
                    });
                    console.log(`🪙 Kerekítés: ${currentTotal} -> ${roundedTotal} (Diff: ${diff})`);
                }
            }

            const invoiceData = {
                header: {
                    date: new Date().toISOString().split('T')[0],
                    dueDate: new Date().toISOString().split('T')[0],
                    paymentMethod: paymentMethod === 'card' ? 'Bankkártya' : 'Készpénz',
                    currency: 'HUF',
                    comment: comment,
                    orderNumber: transactionData.orderNumber
                },
                buyer: { ...buyer },
                items: items
            };

            const result = await window.callSzamlazz('create_invoice', invoiceData, printAgentUrl);

            if (result) {
                // Save partner to database if checkbox was checked
                if (savePartner && buyer.name) {
                    PartnerDB.addOrUpdate(buyer);
                    console.log('✅ Partner saved to local database');
                }

                // Parse success response for PDF link if needed
                const pdfBase64 = result.getElementsByTagName("pdf")[0]?.textContent;

                // DEBUG: checking if PDF found
                if (pdfBase64) {
                    setSuccessData({ pdfBase64 });
                } else {
                    // Start Debug capture
                    const serializer = new XMLSerializer();
                    const xmlString = serializer.serializeToString(result);
                    console.warn("Számla sikeres, de nincs PDF:", xmlString);
                    setSuccessData({ success: true, debugXml: xmlString });
                }

                if (onSuccess) onSuccess();
            }

        } catch (err) {
            console.error(err);
            setError(err.message || "Hiba történt a számla kiállításakor.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handlePrint = () => {
        if (successData?.pdfBase64) {
            try {
                const byteCharacters = atob(successData.pdfBase64);
                const byteNumbers = new Array(byteCharacters.length);
                for (let i = 0; i < byteCharacters.length; i++) {
                    byteNumbers[i] = byteCharacters.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                const blob = new Blob([byteArray], { type: 'application/pdf' });
                const blobUrl = URL.createObjectURL(blob);

                // Open in new window for printing
                window.open(blobUrl, '_blank');
            } catch (e) {
                console.error("Print error:", e);
                alert("Hiba a nyomtatás előkészítésekor.");
            }
        }
    };

    const handleDownload = () => {
        if (successData?.pdfBase64) {
            const link = document.createElement('a');
            link.href = `data:application/pdf;base64,${successData.pdfBase64}`;
            link.download = `szamla_${new Date().getTime()}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    if (successData) {
        return (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
                <div className="bg-zinc-900 border border-emerald-500 rounded-2xl shadow-2xl w-full max-w-md p-8 text-center ring-4 ring-emerald-500/20">
                    <div className="text-6xl mb-4">✅</div>
                    <h2 className="text-2xl font-bold text-white mb-2">Számla Sikeresen Kiállítva!</h2>
                    <p className="text-zinc-400 mb-6 font-medium">A számla elkészült és elküldésre került a Számlázz.hu rendszerébe.</p>

                    <div className="flex flex-col gap-3">
                        {successData.pdfBase64 ? (
                            <>
                                <button onClick={handlePrint} className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20">
                                    <span>🖨️</span> Nyomtatás
                                </button>
                                <button onClick={handleDownload} className="w-full px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl font-bold transition flex items-center justify-center gap-2">
                                    <span>📥</span> PDF Letöltése
                                </button>
                            </>
                        ) : (
                            <div className="bg-orange-500/10 border border-orange-500/30 p-4 rounded-xl text-left">
                                <p className="text-orange-400 font-bold mb-1">⚠️ A PDF nem elérhető</p>
                                <p className="text-zinc-400 text-sm mb-2">A számla elkészült, de a Számlázz.hu nem küldte vissza a PDF-et.</p>
                                {successData.debugXml && (
                                    <details className="text-xs text-zinc-500 mt-2">
                                        <summary className="cursor-pointer hover:text-zinc-300">Technikai részletek (kattints)</summary>
                                        <pre className="mt-2 p-2 bg-black/50 rounded overflow-auto max-h-40 whitespace-pre-wrap font-mono">
                                            {successData.debugXml}
                                        </pre>
                                    </details>
                                )}
                            </div>
                        )}
                        <button onClick={onClose} className="w-full px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 rounded-xl font-bold transition mt-2">
                            Bezárás
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
            <div className="bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col">
                <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-800/30 rounded-t-2xl">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <span className="text-[#0055ff] bg-blue-900/20 p-2 rounded-lg">🧾</span>
                        <span>Számlázz.hu Számla</span>
                    </h2>
                    <button onClick={onClose} className="text-zinc-400 hover:text-white transition text-2xl w-8 h-8 rounded-full hover:bg-zinc-800 flex items-center justify-center">✕</button>
                </div>

                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-3 custom-scroll">
                    {error && (
                        <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded-lg text-sm font-medium flex items-center gap-3">
                            <span>⚠️</span> {error}
                        </div>
                    )}

                    {/* Buyer Name & Type */}
                    {/* Payment Method Selector */}
                    {/* Payment Method Selector */}
                    <div className="p-4 rounded-xl border border-zinc-700/50 bg-zinc-800/30">
                        <label className="block text-sm font-bold text-zinc-300 uppercase tracking-wider mb-3">Fizetési mód</label>
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                type="button"
                                onClick={() => setPaymentMethod('cash')}
                                className={`p-4 rounded-xl border flex items-center justify-center gap-3 transition ${paymentMethod === 'cash'
                                    ? "bg-emerald-500/10 border-emerald-500 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
                                    : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:border-zinc-600"
                                    }`}
                            >
                                <span className="text-3xl">💵</span> <span className="font-bold text-lg">Készpénz</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setPaymentMethod('card')}
                                className={`p-4 rounded-xl border flex items-center justify-center gap-3 transition ${paymentMethod === 'card'
                                    ? "bg-blue-500/10 border-blue-500 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.15)]"
                                    : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:border-zinc-600"
                                    }`}
                            >
                                <span className="text-3xl">💳</span> <span className="font-bold text-lg">Bankkártya</span>
                            </button>
                        </div>
                    </div>

                    {/* Buyer Name & Type */}
                    <div className="space-y-2">
                        <div className="flex justify-between items-center">
                            <label className="text-base font-bold text-zinc-300">Vevő Neve *</label>
                            <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer bg-zinc-800/50 px-3 py-1 rounded select-none border border-zinc-700/50 hover:bg-zinc-800 hover:border-zinc-600 transition">
                                <input type="checkbox" checked={isCompany} onChange={(e) => setIsCompany(e.target.checked)} className="rounded bg-zinc-700 border-zinc-600 text-blue-500 focus:ring-blue-500 w-4 h-4" />
                                <span className="font-semibold">Céges vásárló</span>
                            </label>
                        </div>

                        {/* Partner Autocomplete */}
                        <div className="relative">
                            <input
                                type="text"
                                value={partnerQuery || buyer.name}
                                onChange={e => {
                                    setPartnerQuery(e.target.value);
                                    setBuyer({ ...buyer, name: e.target.value });
                                    setShowSuggestions(true);
                                }}
                                onFocus={() => setShowSuggestions(true)}
                                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                                placeholder="Kezdj gépelni vagy válassz a listából..."
                                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-lg text-white placeholder-zinc-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition shadow-sm font-semibold"
                                required
                            />

                            {/* Autocomplete Dropdown */}
                            {showSuggestions && partnerSuggestions.length > 0 && (
                                <div className="absolute z-10 w-full mt-1 bg-zinc-800 border border-zinc-700 rounded-xl shadow-xl max-h-64 overflow-y-auto custom-scroll">
                                    {partnerSuggestions.map(partner => (
                                        <div
                                            key={partner.id}
                                            onClick={() => selectPartner(partner)}
                                            className="px-4 py-3 hover:bg-zinc-700 cursor-pointer border-b border-zinc-700/50 last:border-0 transition"
                                        >
                                            <div className="font-bold text-zinc-100 text-base">{partner.name}</div>
                                            <div className="text-sm text-zinc-400 mt-0.5">{partner.zip} {partner.city}, {partner.address}</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Address Row (Compact 3-col) */}
                    <div className="grid grid-cols-12 gap-4">
                        <div className="col-span-3">
                            <label className="block text-sm font-bold text-zinc-300 mb-1.5">Irsz. *</label>
                            <input type="text" value={buyer.zip} onChange={e => setBuyer({ ...buyer, zip: e.target.value })} className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-lg text-white focus:ring-2 focus:ring-blue-500 outline-none transition font-semibold" required />
                        </div>
                        <div className="col-span-4">
                            <label className="block text-sm font-bold text-zinc-300 mb-1.5">Település *</label>
                            <input type="text" value={buyer.city} onChange={e => setBuyer({ ...buyer, city: e.target.value })} className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-lg text-white focus:ring-2 focus:ring-blue-500 outline-none transition font-semibold" required />
                        </div>
                        <div className="col-span-5">
                            <label className="block text-sm font-bold text-zinc-300 mb-1.5">Utca, házszám *</label>
                            <input type="text" value={buyer.address} onChange={e => setBuyer({ ...buyer, address: e.target.value })} className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-lg text-white focus:ring-2 focus:ring-blue-500 outline-none transition font-semibold" required />
                        </div>
                    </div>

                    {/* Company Details (Side-by-Side Tax ID & Email) */}
                    {/* Company Details (Side-by-Side Tax ID & Email) */}
                    {isCompany ? (
                        <div className="bg-zinc-800/30 p-4 rounded-xl border border-zinc-700/30 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-1">
                                    <label className="block text-sm font-bold text-zinc-300 mb-1.5">Adószám *</label>
                                    <input type="text" value={buyer.taxNumber} onChange={e => setBuyer({ ...buyer, taxNumber: e.target.value })} placeholder="12345678-1-12" className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-lg text-white font-mono focus:ring-2 focus:ring-blue-500 outline-none transition" required={isCompany} />
                                </div>
                                <div className="col-span-1">
                                    <label className="block text-sm font-bold text-zinc-300 mb-1.5">Email cím</label>
                                    <input type="email" value={buyer.email} onChange={e => setBuyer({ ...buyer, email: e.target.value })} className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-lg text-white focus:ring-2 focus:ring-blue-500 outline-none transition" />
                                </div>
                            </div>

                            {/* Compact NAV Button */}
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={handleNAVQuery}
                                    disabled={isLoadingNAV || !buyer.taxNumber}
                                    className="w-full py-3 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/50 text-emerald-400 hover:text-emerald-300 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/10"
                                >
                                    {isLoadingNAV ? <span className="animate-spin text-lg">⏳</span> : <span className="text-lg">🔍</span>}
                                    NAV Adatok Betöltése
                                </button>
                                {navError && <p className="text-sm text-red-400 mt-2 text-center font-medium bg-red-500/10 p-2 rounded-lg border border-red-500/20">{navError}</p>}
                            </div>
                        </div>
                    ) : (
                        // Regular Mode: Full width Email
                        <div>
                            <label className="block text-sm font-bold text-zinc-300 mb-1.5">Email cím (Számla küldéséhez)</label>
                            <input type="email" value={buyer.email} onChange={e => setBuyer({ ...buyer, email: e.target.value })} className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-lg text-white focus:ring-2 focus:ring-blue-500 outline-none transition" />
                        </div>
                    )}

                    {/* Save Partner & Footer Stats */}
                    <div className="pt-2 border-t border-zinc-800 flex justify-between items-center">
                        <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer select-none hover:text-zinc-300 transition">
                            <input
                                type="checkbox"
                                checked={savePartner}
                                onChange={(e) => setSavePartner(e.target.checked)}
                                className="rounded bg-zinc-700 border-zinc-600 text-blue-500 focus:ring-blue-500 w-3.5 h-3.5"
                            />
                            <span className="flex items-center gap-1">💾 Partner mentése</span>
                        </label>


                        <div className="flex gap-6 text-right">
                            <div className="flex flex-col">
                                <span className="text-xs text-zinc-500">Termékek száma:</span>
                                <span className="text-sm font-bold text-zinc-300">{transactionData.items.length} db</span>
                            </div>
                            <div className="flex flex-col">
                                <span className="text-xs text-zinc-500">Végösszeg:</span>
                                <span className="text-sm font-bold text-zinc-300">
                                    {new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF', maximumFractionDigits: 0 }).format(
                                        transactionData.items.reduce((s, i) => s + i.price * i.qty, 0)
                                    )}
                                </span>
                            </div>
                            <div className="flex flex-col">
                                <span className="text-xs text-zinc-500">Fizetendő:</span>
                                <span className="text-lg font-bold text-white leading-none">
                                    {new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF', maximumFractionDigits: 0 }).format(
                                        paymentMethod === 'cash' && transactionData.items.length > 0
                                            ? Math.round(transactionData.items.reduce((s, i) => s + i.price * i.qty, 0) / 5) * 5
                                            : transactionData.items.reduce((s, i) => s + i.price * i.qty, 0)
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>


                </form>
                <div className="p-6 border-t border-zinc-800 flex gap-4 bg-zinc-900/95 rounded-b-2xl">
                    <button type="button" onClick={onClose} className="flex-1 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl font-bold transition">Mégse</button>
                    <button
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="flex-[2] py-3 bg-[#0055ff] hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold transition shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2"
                    >
                        {isSubmitting ? (
                            <>
                                <span className="animate-spin">⏳</span>
                                <span>Kapcsolódás...</span>
                            </>
                        ) : (
                            <span>🧾 Számla Kiállítása</span>
                        )}
                    </button>
                </div>

            </div>
        </div>

    );
}

// 💳 FIZETÉSI MODAL (MODERN)


function PaymentModal({
    isOpen,
    onClose,
    cart,
    subtotal,
    formatHuf,
    clearCart,
    isInvoiceMode,
    onProceedToInvoice,
    selectedCartCustomer,
    customers,
    setCustomers,
    loyaltySettings,
    onPaymentSuccess,
    onOpenSzamlazz,
    onPaymentUpdate // NEW Prop
}) {
    if (!isOpen) return null;

    // --- State ---
    const [step, setStep] = React.useState('payment'); // 'payment' | 'receipt'
    const [payments, setPayments] = React.useState([]);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = React.useState("cash");
    const [paymentAmount, setPaymentAmount] = React.useState("");
    const [discount, setDiscount] = React.useState({ type: null, value: 0 });
    const [discountBase, setDiscountBase] = React.useState('gross'); // NEW: 'gross' or 'net' for % discounts
    const [selectedCustomer, setSelectedCustomer] = React.useState(selectedCartCustomer || null);
    const [customerSearch, setCustomerSearch] = React.useState("");
    // NEW: Saved cart data for receipt (prevents data loss after clearCart)
    const [savedCartForReceipt, setSavedCartForReceipt] = React.useState([]);
    const [savedTotalForReceipt, setSavedTotalForReceipt] = React.useState(0);
    const [savedSubtotalForReceipt, setSavedSubtotalForReceipt] = React.useState(0);
    const [savedDiscountForReceipt, setSavedDiscountForReceipt] = React.useState(0);
    const [savedPaymentsForReceipt, setSavedPaymentsForReceipt] = React.useState([]);

    // --- Teya Integration State ---
    const [teyaStatus, setTeyaStatus] = React.useState(null); // null, { status: 'PENDING' | 'SUCCESS' | 'FAILED', message: '' }
    const teyaPollInterval = React.useRef(null);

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

    // NEW: Calculate discount with net/gross base support
    const discountAmount = React.useMemo(() => {
        if (!discount.type || !discount.value) return 0;
        if (discount.type === 'percent') {
            // Calculate base for percentage discount (net or gross)
            const baseForPercent = discountBase === 'net' ? Math.round(subtotal / 1.27) : subtotal;
            return Math.round(baseForPercent * (discount.value / 100));
        }
        return discount.value;
    }, [subtotal, discount, discountBase]);

    // NEW: Smart Discount - detect "baked-in" discounts from retailPrice vs. current price
    const bakedInDiscount = React.useMemo(() => {
        return cart.reduce((sum, item) => {
            const retail = item.product.retailPrice || item.product.price;
            const current = item.product.price;
            return sum + (Math.max(0, retail - current) * item.qty);
        }, 0);
    }, [cart]);

    const totalAfterDiscount = subtotal - discountAmount;
    const totalUnifiedDiscount = discountAmount + bakedInDiscount;
    const retailSubtotal = subtotal + bakedInDiscount;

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

    // --- Display Sync ---
    React.useEffect(() => {
        if (onPaymentUpdate) {
            onPaymentUpdate({
                total: finalTotal,
                paid: totalPaid + (parseFloat(paymentAmount) || 0),
                remaining: remainingToPay > 0 ? remainingToPay : 0,
                change: changeAmount,
                method: selectedPaymentMethod,
                roundedTotal: selectedPaymentMethod === 'cash' ? applyHungarianRounding(finalTotal) : finalTotal
            });
        }
    }, [finalTotal, totalPaid, remainingToPay, changeAmount, selectedPaymentMethod, paymentAmount]); // Deps ensure update on any change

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
            bakedInDiscount, // NEW: Include smart discount
            totalDiscount: totalUnifiedDiscount, // NEW: Total of all discounts
            total: finalTotal,
            customer: selectedCustomer,
            timestamp: Date.now(),
            items: cart.map(item => ({
                name: item.product.name,
                qty: item.qty,
                price: item.product.price,
                retailPrice: item.product.retailPrice, // NEW: Include retail price
                unit: item.product.unit || 'db',
                vat: item.product.vat || 27
            }))
        };

        // --- Loyalty Points & Customer Stats ---
        if (selectedCustomer && setCustomers) {
            setCustomers(prev => prev.map(c => {
                if (c.id === selectedCustomer.id) {
                    // Calculate points
                    const pointsToAward = loyaltySettings?.pointsPerAmount > 0
                        ? Math.floor(finalTotal / loyaltySettings.pointsPerAmount)
                        : 0;

                    return {
                        ...c,
                        loyaltyPoints: (c.loyaltyPoints || 0) + pointsToAward,
                        totalPurchases: (c.totalPurchases || 0) + finalTotal,
                        lastPurchase: new Date().toISOString()
                    };
                }
                return c;
            }));
        }

        const history = JSON.parse(localStorage.getItem("gazda_payment_history") || "[]");
        history.push(paymentDetails);
        localStorage.setItem("gazda_payment_history", JSON.stringify(history));

        // NEW: Save cart data before clearing (for receipt)
        setSavedCartForReceipt([...cart]);
        setSavedTotalForReceipt(finalTotal);
        setSavedSubtotalForReceipt(subtotal);
        setSavedDiscountForReceipt(totalUnifiedDiscount);
        setSavedPaymentsForReceipt([...payments]);

        if (isInvoiceMode) {
            onProceedToInvoice(paymentDetails);
        } else {
            // REMOVED: if (onPaymentSuccess) onPaymentSuccess(paymentDetails); // Don't print automatically
            setStep('receipt');
            clearCart();
        }
    };

    const handleClose = () => {
        setStep('payment');
        setPayments([]);
        setPaymentAmount("");
        setDiscount({ type: null, value: 0 });
        setDiscountBase('gross'); // NEW: Reset discount base
        setSelectedCustomer(null);
        // NEW: Clear saved receipt data
        setSavedCartForReceipt([]);
        setSavedTotalForReceipt(0);
        setSavedSubtotalForReceipt(0);
        setSavedDiscountForReceipt(0);
        setSavedPaymentsForReceipt([]);

        // Clear Teya
        if (teyaPollInterval.current) clearInterval(teyaPollInterval.current);
        setTeyaStatus(null);

        onClose();
    };

    // --- Teya Logic ---
    React.useEffect(() => {
        return () => {
            if (teyaPollInterval.current) clearInterval(teyaPollInterval.current);
        };
    }, []);

    const handleStartTeyaPayment = async () => {
        const amount = parseFloat(paymentAmount);
        if (!amount || amount <= 0) return;

        setTeyaStatus({ status: 'PENDING', message: 'Terminál indítása...' });

        try {
            const agentUrl = localStorage.getItem('print_agent_url') || "http://localhost:8080";

            // 1. Init Payment
            const res = await fetch(`${agentUrl}/teya/pay`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ amount: amount })
            });
            const data = await res.json();

            if (data.success && data.paymentId) {
                setTeyaStatus({ status: 'PENDING', message: 'Kérlek érintsd a terminálhoz a kártyát...' });

                // 2. Start Polling
                teyaPollInterval.current = setInterval(async () => {
                    try {
                        const statusRes = await fetch(`${agentUrl}/teya/status/${data.paymentId}`);
                        const statusData = await statusRes.json();

                        // Map Teya Status to UI
                        // Common statuses: 'Created', 'InProgress', 'Completed', 'Failed', 'Cancelled'
                        if (statusData.status === 'Completed' || (statusData.status === 'InProgress' && statusData.result === 'Success')) { // Adapting to possible variations
                            clearInterval(teyaPollInterval.current);
                            setTeyaStatus({ status: 'SUCCESS', message: 'Sikeres fizetés!' });

                            // Add Payment
                            setTimeout(() => {
                                const newPayment = {
                                    method: 'card',
                                    subMethod: 'teya', // Marker for Teya
                                    amount: amount,
                                    inputAmount: amount,
                                    rounding: 0
                                };
                                setPayments(prev => [...prev, newPayment]);
                                setPaymentAmount("");
                                setTeyaStatus(null);
                            }, 1000);

                        } else if (statusData.status === 'Failed' || statusData.status === 'Cancelled' || statusData.status === 'Declined') {
                            clearInterval(teyaPollInterval.current);
                            setTeyaStatus({ status: 'FAILED', message: `Hiba: ${statusData.message || statusData.status}` });
                        } else {
                            // Still pending
                            setTeyaStatus({ status: 'PENDING', message: `Fizetés folyamatban... (${statusData.status})` });
                        }
                    } catch (err) {
                        console.error("Teya poll error:", err);
                    }
                }, 1000);

            } else {
                setTeyaStatus({ status: 'FAILED', message: data.error || 'Nem sikerült indítani a terminált.' });
            }

        } catch (e) {
            console.error("Teya start error:", e);
            setTeyaStatus({ status: 'FAILED', message: 'Nem érhető el a Print Agent.' });
        }
    };

    // --- Render ---

    if (step === 'receipt') {
        return (
            <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
                <div className="w-full max-w-md bg-white text-zinc-900 rounded-2xl shadow-2xl animate-slide-up flex flex-col max-h-[90vh] overflow-hidden">
                    <div className="p-6 bg-emerald-500 text-white text-center">
                        <div className="text-4xl mb-2">✅</div>
                        <h3 className="text-2xl font-bold">Sikeres Fizetés!</h3>
                    </div>

                    <div className="p-6 flex-1 overflow-auto space-y-4 text-sm">
                        <div className="text-center border-b border-zinc-200 pb-4">
                            <div className="font-bold text-lg">Gazda Plusz</div>
                            <div className="text-zinc-500">1234 Budapest, Fő utca 1.</div>
                            <div className="text-zinc-500">{new Date().toLocaleString()}</div>
                        </div>

                        {selectedCustomer && (
                            <div className="bg-zinc-50 p-3 rounded-lg border border-zinc-200">
                                <div className="font-bold text-zinc-700">Vevő: {selectedCustomer.name}</div>
                                <div className="text-zinc-500">{selectedCustomer.email}</div>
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

                        <div className="border-t border-zinc-200 pt-2 space-y-1">
                            <div className="flex justify-between text-zinc-600">
                                <span>Részösszeg</span>
                                <span>{formatHuf(subtotal)}</span>
                            </div>
                            {discountAmount > 0 && (
                                <div className="flex justify-between text-emerald-600">
                                    <span>Kedvezmény</span>
                                    <span>-{formatHuf(discountAmount)}</span>
                                </div>
                            )}
                            <div className="flex justify-between text-xl font-bold pt-2 border-t border-zinc-200">
                                <span>Végösszeg</span>
                                <span>{formatHuf(finalTotal)}</span>
                            </div>
                        </div>

                        <div className="bg-zinc-100 p-3 rounded-lg space-y-1">
                            {payments.map((p, i) => (
                                <div key={i} className="flex justify-between text-zinc-700">
                                    <span>{p.method === 'cash' ? 'Készpénz' : p.method === 'card' ? 'Bankkártya' : 'Egyéb'}</span>
                                    <span>{formatHuf(p.amount)}</span>
                                </div>
                            ))}
                            {payments.some(p => p.method === 'cash' && p.inputAmount > p.amount) && (
                                <div className="flex justify-between text-zinc-500 pt-1 border-t border-zinc-200 mt-1">
                                    <span>Visszajáró</span>
                                    <span>{formatHuf(payments.reduce((sum, p) => sum + (p.inputAmount - p.amount), 0))}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="p-6 border-t border-zinc-100 bg-zinc-50 flex gap-3">
                        <button
                            onClick={() => {
                                const details = {
                                    payments: savedPaymentsForReceipt,
                                    subtotal: savedSubtotalForReceipt,
                                    discount: savedDiscountForReceipt,
                                    total: savedTotalForReceipt,
                                    customer: selectedCustomer,
                                    timestamp: Date.now(),
                                    items: savedCartForReceipt.map(item => ({
                                        name: item.product.name,
                                        qty: item.qty,
                                        price: item.product.price,
                                        retailPrice: item.product.retailPrice,
                                        unit: item.product.unit || 'db',
                                        vat: item.product.vat || 27
                                    })),
                                    change: savedPaymentsForReceipt.reduce((sum, p) => sum + ((p.inputAmount || p.amount) - p.amount), 0)
                                };
                                if (onPaymentSuccess) onPaymentSuccess(details);
                            }}
                            className="flex-1 py-3 rounded-xl bg-zinc-200 text-zinc-700 font-bold hover:bg-zinc-300 transition"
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
            <div className="w-full max-w-7xl h-[90vh] bg-zinc-900/90 border border-zinc-700 rounded-3xl shadow-2xl animate-slide-up flex flex-col overflow-hidden">

                {/* Header */}
                <div className="px-8 py-5 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
                    <div>
                        <h3 className="text-2xl font-bold text-zinc-100 flex items-center gap-3">
                            <span className="bg-emerald-500/20 text-emerald-400 p-2 rounded-lg">💳</span>
                            Fizetés
                        </h3>
                    </div>
                    <button onClick={onClose} className="h-10 w-10 rounded-full bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white transition flex items-center justify-center text-xl">✕</button>
                </div>

                {/* Main Content Grid */}
                <div className="flex-1 grid grid-cols-12 gap-0 overflow-hidden">

                    {/* LEFT COLUMN: Methods & Customer (3 cols) */}
                    <div className="col-span-3 border-r border-zinc-800 p-6 flex flex-col gap-6 bg-zinc-900/30 overflow-y-auto">

                        {/* Customer Selection */}
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Vevő</label>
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
                                    <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-zinc-500">🔍</div>
                                    <input
                                        type="text"
                                        value={customerSearch}
                                        onChange={(e) => setCustomerSearch(e.target.value)}
                                        placeholder="Vevő keresése..."
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl pl-10 pr-4 py-3 text-zinc-200 focus:outline-none focus:border-emerald-500 transition"
                                    />
                                    {customerSearch.length > 0 && (
                                        <div className="absolute top-full left-0 right-0 mt-2 bg-zinc-800 border border-zinc-700 rounded-xl shadow-xl z-20 max-h-48 overflow-y-auto">
                                            {(customers || []).filter(c => c.name.toLowerCase().includes(customerSearch.toLowerCase())).slice(0, 10).map(c => (
                                                <button
                                                    key={c.id}
                                                    onClick={() => { setSelectedCustomer(c); setCustomerSearch(""); }}
                                                    className="w-full text-left px-4 py-3 hover:bg-zinc-700 text-zinc-300 border-b border-zinc-700/50 last:border-0"
                                                >
                                                    <div className="font-bold text-zinc-200">{c.name}</div>
                                                    <div className="text-xs text-zinc-500">{c.phone || c.email || "Nincs adat"}</div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Payment Methods */}
                        <div className="flex-1 space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Fizetési mód</label>
                            <div className="space-y-2">
                                {[
                                    { id: "cash", icon: "💵", label: "Készpénz", color: "emerald" },
                                    { id: "card", icon: "💳", label: "Bankkártya (Sim)", color: "blue" },
                                    { id: "teya", icon: "📟", label: "Bankkártya (Teya)", color: "rose" },
                                    { id: "transfer", icon: "🏦", label: "Átutalás", color: "purple" },
                                    { id: "szep", icon: "🎁", label: "Szép kártya", color: "amber" }
                                ].map(method => (
                                    <button
                                        key={method.id}
                                        onClick={() => { setSelectedPaymentMethod(method.id); setPaymentAmount(""); }}
                                        className={`w-full p-4 rounded-xl text-left transition flex items-center gap-4 border ${selectedPaymentMethod === method.id
                                            ? `bg-${method.color}-500/10 border-${method.color}-500/50 text-${method.color}-400 shadow-[0_0_20px_rgba(0,0,0,0.3)]`
                                            : "bg-zinc-800 border-transparent text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200"
                                            }`}
                                    >
                                        <div className={`text-2xl ${selectedPaymentMethod === method.id ? "scale-110" : "zincscale opacity-50"} transition`}>{method.icon}</div>
                                        <div className="font-bold text-lg">{method.label}</div>
                                        {selectedPaymentMethod === method.id && <div className="ml-auto text-xl">●</div>}
                                    </button>

                                ))}
                            </div>

                            {/* MOVED: Invoice and Pay Buttons */}
                            <div className="space-y-3 pt-4 border-t border-zinc-700/50 mt-auto">
                                {remainingRaw > 0 && payments.length === 0 && (
                                    <button
                                        onClick={() => {
                                            if (onOpenSzamlazz) {
                                                onOpenSzamlazz({
                                                    items: cart.map(item => ({
                                                        name: item.product.name,
                                                        qty: item.qty,
                                                        price: item.product.price,
                                                        unit: item.product.unit || 'db',
                                                        vat: item.product.vat || 27
                                                    })),
                                                    total: finalTotal,
                                                    customer: selectedCustomer,
                                                    orderNumber: `POS-${Date.now()}`,
                                                    paymentMethod: selectedPaymentMethod
                                                });
                                            } else {
                                                alert("A számlázás funkció nincs beállítva!");
                                            }
                                        }}
                                        className="w-full py-3 rounded-xl bg-blue-900/40 text-blue-300 border border-blue-500/30 text-lg font-bold hover:bg-blue-800/50 hover:text-blue-200 transition flex items-center justify-center gap-2"
                                    >
                                        <span>🧾</span> Számla és Fizetés
                                    </button>
                                )}

                            </div>
                        </div>

                        {/* Discount */}
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Kedvezmény</label>
                            <div className="flex gap-2">
                                <select
                                    value={discount.type || ""}
                                    onChange={(e) => setDiscount({ ...discount, type: e.target.value || null })}
                                    className="bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-zinc-300 text-sm focus:outline-none focus:border-emerald-500"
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
                                        className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-zinc-200 text-sm focus:outline-none focus:border-emerald-500"
                                    />
                                )}
                            </div>

                            {/* NEW: Discount Base Toggle (only for percentage discounts) */}
                            {discount.type === 'percent' && discount.value > 0 && (
                                <div className="flex gap-1 mt-2">
                                    <button
                                        onClick={() => setDiscountBase('gross')}
                                        className={`flex-1 px-2 py-1 rounded-lg text-xs font-medium transition ${discountBase === 'gross'
                                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50'
                                            : 'bg-zinc-800 text-zinc-500 border border-zinc-700 hover:bg-zinc-750'
                                            }`}
                                    >
                                        Bruttó
                                    </button>
                                    <button
                                        onClick={() => setDiscountBase('net')}
                                        className={`flex-1 px-2 py-1 rounded-lg text-xs font-medium transition ${discountBase === 'net'
                                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50'
                                            : 'bg-zinc-800 text-zinc-500 border border-zinc-700 hover:bg-zinc-750'
                                            }`}
                                    >
                                        Nettó
                                    </button>
                                </div>
                            )}

                            {/* NEW: Smart Discount Display */}
                            {bakedInDiscount > 0 && (
                                <div className="mt-2 px-3 py-2 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                                    <div className="text-xs text-amber-400 font-medium">
                                        🏷️ Termékenk: -{formatHuf(bakedInDiscount)}
                                    </div>
                                    <div className="text-xs text-zinc-500 mt-0.5">
                                        Retail árhoz képest
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* CENTER COLUMN: Numpad & Input (5 cols) */}
                    <div className="col-span-5 p-8 flex flex-col gap-6 bg-zinc-950/30">

                        {/* Display */}
                        <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-6 text-right shadow-inner relative overflow-hidden">
                            <div className="text-zinc-500 text-sm font-medium uppercase tracking-wider mb-1">
                                {remainingRaw <= 0 ? "Visszajáró számítás" : "Kapott összeg"}
                            </div>
                            <div className="text-5xl font-bold text-white tracking-tight">
                                {paymentAmount ? formatHuf(parseFloat(paymentAmount)).replace(' Ft', '') : <span className="text-zinc-700">0</span>}
                                <span className="text-xl text-zinc-500 ml-2">Ft</span>
                            </div>
                            {/* Visual indicator for remaining */}
                            {remainingRaw > 0 && (
                                <div className="absolute bottom-0 left-0 h-1 bg-zinc-800 w-full">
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
                                className="w-full py-4 rounded-xl bg-zinc-800 border border-zinc-700 text-emerald-400 font-bold text-lg hover:bg-emerald-500/10 hover:border-emerald-500/50 transition flex items-center justify-center gap-2 group"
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
                                        className="relative overflow-hidden rounded-lg border-2 border-zinc-700 hover:border-emerald-400 transition-all hover:scale-105 active:scale-95 shadow-lg hover:shadow-emerald-500/20 bg-zinc-800 p-1"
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
                                    className="rounded-2xl bg-zinc-800 text-3xl font-bold text-zinc-200 hover:bg-zinc-700 active:bg-zinc-600 transition shadow-lg shadow-black/20"
                                >
                                    {n}
                                </button>
                            ))}
                            <button onClick={() => handleNumpadPress('00')} className="rounded-2xl bg-zinc-800 text-xl font-bold text-zinc-400 hover:bg-zinc-700 active:bg-zinc-600 transition">00</button>
                            <button onClick={() => handleNumpadPress('0')} className="rounded-2xl bg-zinc-800 text-3xl font-bold text-zinc-200 hover:bg-zinc-700 active:bg-zinc-600 transition">0</button>
                            <button onClick={() => handleNumpadPress('000')} className="rounded-2xl bg-zinc-800 text-xl font-bold text-zinc-400 hover:bg-zinc-700 active:bg-zinc-600 transition">000</button>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <button onClick={() => handleNumpadPress('C')} className="py-4 rounded-2xl bg-zinc-800/50 text-xl font-bold text-amber-500 hover:bg-amber-500/10 transition border border-amber-500/20">TÖRLÉS</button>
                            <button onClick={() => handleNumpadPress('backspace')} className="py-4 rounded-2xl bg-zinc-800/50 text-xl font-bold text-zinc-400 hover:bg-zinc-700 transition border border-zinc-700">⌫</button>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Summary (4 cols) */}
                    <div className="col-span-4 bg-zinc-900/80 border-l border-zinc-800 flex flex-col">

                        {/* Cart Items (Scrollable) */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-4">
                            <h4 className="text-sm font-bold text-zinc-500 uppercase tracking-wider mb-4">Kosár tartalom</h4>
                            {cart.map((item, i) => (
                                <div key={i} className="flex justify-between items-start group">
                                    <div className="flex-1">
                                        <div className="text-zinc-300 font-medium group-hover:text-white transition">{item.product.name}</div>
                                        <div className="text-xs text-zinc-500">{item.qty} x {formatHuf(item.product.price)}</div>
                                    </div>
                                    <div className="text-zinc-300 font-mono">{formatHuf(item.product.price * item.qty)}</div>
                                </div>
                            ))}
                        </div>

                        {/* Totals & Actions (Pinned Bottom) */}
                        <div className="p-6 bg-zinc-900 border-t border-zinc-800 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] z-10">

                            {/* Financial Summary */}
                            <div className="space-y-2 mb-6">
                                <div className="flex justify-between text-zinc-400 text-sm">
                                    <span>Részösszeg</span>
                                    <span>{formatHuf(subtotal)}</span>
                                </div>
                                {discountAmount > 0 && (
                                    <div className="flex justify-between text-amber-400 text-sm">
                                        <span>Kedvezmény</span>
                                        <span>-{formatHuf(discountAmount)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between items-end pt-2 border-t border-zinc-800">
                                    <span className="text-zinc-300 font-bold">Végösszeg</span>
                                    <span className="text-3xl font-bold text-emerald-400">{formatHuf(finalTotal)}</span>
                                </div>
                            </div>

                            {/* Payments List */}
                            {payments.length > 0 && (
                                <div className="mb-4 space-y-2 max-h-32 overflow-y-auto">
                                    {payments.map((p, i) => (
                                        <div key={i} className="flex justify-between items-center bg-zinc-800/50 p-2 rounded-lg border border-zinc-700/50 text-sm">
                                            <div className="flex items-center gap-2">
                                                <span>{p.method === 'cash' ? '💵' : p.method === 'card' ? '💳' : '🔹'}</span>
                                                <span className="text-zinc-300">{formatHuf(p.amount)}</span>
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
                                selectedPaymentMethod === 'teya' ? (
                                    teyaStatus ? (
                                        <div className={`w-full py-4 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all ${teyaStatus.status === 'FAILED' ? 'bg-red-500/10 border-red-500 text-red-500' : 'bg-rose-500/10 border-rose-500 text-rose-500'}`}>
                                            <div className="font-bold text-lg animate-pulse">{teyaStatus.message}</div>
                                            {teyaStatus.status === 'FAILED' && (
                                                <button
                                                    onClick={() => setTeyaStatus(null)}
                                                    className="text-xs underline hover:text-white"
                                                >
                                                    Újrapóbálkozás
                                                </button>
                                            )}
                                        </div>
                                    ) : (
                                        <button
                                            onClick={handleStartTeyaPayment}
                                            disabled={!paymentAmount || parseFloat(paymentAmount) <= 0}
                                            className="w-full py-4 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 text-white text-xl font-bold hover:from-rose-500 hover:to-pink-500 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-lg shadow-rose-900/20 flex items-center justify-center gap-2"
                                        >
                                            <span>📟</span> Terminál Küldés
                                        </button>
                                    )
                                ) : (
                                    <button
                                        onClick={handleAddPayment}
                                        disabled={!paymentAmount || parseFloat(paymentAmount) <= 0}
                                        className="w-full py-4 rounded-xl bg-sky-500 text-zinc-950 text-xl font-bold hover:bg-sky-400 disabled:bg-zinc-800 disabled:text-zinc-600 transition shadow-lg shadow-sky-900/20"
                                    >
                                        Hozzáadás
                                    </button>
                                )
                            ) : (
                                <button
                                    onClick={handleCompleteTransaction}
                                    className="w-full py-4 rounded-xl bg-emerald-500 text-zinc-950 text-xl font-bold hover:bg-emerald-400 transition shadow-lg shadow-emerald-900/20 animate-bounce-subtle"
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

// 💰 KEDVEZMÉNY MODAL (SMART)
function DiscountModal({ isOpen, onClose, onApplyDiscount, selectedItemName }) {
    const [scope, setScope] = React.useState('cart'); // 'cart' | 'item'
    const [type, setType] = React.useState('percent'); // 'percent' | 'amount'
    const [value, setValue] = React.useState('');
    const [discountBase, setDiscountBase] = React.useState('gross'); // 'gross' | 'net'

    if (!isOpen) return null;

    const presets = type === 'percent'
        ? [5, 10, 15, 20, 50]
        : [100, 200, 500, 1000, 2000];

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
            <div className="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-3xl shadow-2xl animate-bounce-in overflow-hidden">
                {/* Header */}
                <div className="p-6 border-b border-zinc-800 bg-zinc-900/50 flex justify-between items-center">
                    <h3 className="text-xl font-bold text-zinc-100 flex items-center gap-2">
                        <span className="text-2xl">💰</span> Kedvezmény
                    </h3>
                    <button onClick={onClose} className="text-zinc-400 hover:text-white transition">✕</button>
                </div>

                <div className="p-6 space-y-6">
                    {/* Scope Selector */}
                    <div className="flex bg-zinc-800 p-1 rounded-2xl border border-zinc-700">
                        <button
                            onClick={() => setScope('cart')}
                            className={`flex-1 py-2 px-4 rounded-xl font-bold transition-all ${scope === 'cart' ? 'bg-emerald-500 text-zinc-950 shadow-lg' : 'text-zinc-400 hover:text-zinc-200'}`}
                        >
                            🛒 Teljes kosár
                        </button>
                        <button
                            disabled={!selectedItemName}
                            onClick={() => setScope('item')}
                            className={`flex-1 py-2 px-4 rounded-xl font-bold transition-all ${scope === 'item' ? 'bg-emerald-500 text-zinc-950 shadow-lg' : 'text-zinc-400 hover:text-zinc-200'} disabled:opacity-30 disabled:cursor-not-allowed`}
                        >
                            📦 Tétel
                        </button>
                    </div>

                    {scope === 'item' && selectedItemName && (
                        <div className="text-center text-xs text-emerald-400 font-medium">
                            Aktuális tétel: <span className="text-zinc-200">{selectedItemName}</span>
                        </div>
                    )}

                    {/* Type Selector */}
                    <div className="flex justify-center gap-8">
                        <label className="flex items-center gap-2 cursor-pointer group">
                            <input type="radio" name="discType" checked={type === 'percent'} onChange={() => setType('percent')} className="hidden" />
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition ${type === 'percent' ? 'border-emerald-500' : 'border-zinc-600'}`}>
                                {type === 'percent' && <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full" />}
                            </div>
                            <span className={`font-bold transition ${type === 'percent' ? 'text-emerald-400' : 'text-zinc-500'}`}>% Százalék</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer group">
                            <input type="radio" name="discType" checked={type === 'amount'} onChange={() => setType('amount')} className="hidden" />
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition ${type === 'amount' ? 'border-emerald-500' : 'border-zinc-600'}`}>
                                {type === 'amount' && <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full" />}
                            </div>
                            <span className={`font-bold transition ${type === 'amount' ? 'text-emerald-400' : 'text-zinc-500'}`}>Ft Összeg</span>
                        </label>
                    </div>

                    {/* Bruttó/Nettó Toggle - only for percentage discounts */}
                    {type === 'percent' && (
                        <div className="flex gap-2 justify-center">
                            <button
                                onClick={() => setDiscountBase('gross')}
                                className={`py-2 px-6 rounded-xl font-bold text-sm transition ${discountBase === 'gross' ? 'bg-emerald-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 border border-zinc-700'}`}
                            >
                                Bruttó
                            </button>
                            <button
                                onClick={() => setDiscountBase('net')}
                                className={`py-2 px-6 rounded-xl font-bold text-sm transition ${discountBase === 'net' ? 'bg-sky-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 border border-zinc-700'}`}
                            >
                                Nettó
                            </button>
                        </div>
                    )}

                    {/* Presets */}
                    <div className="grid grid-cols-5 gap-2">
                        {presets.map(v => (
                            <button
                                key={v}
                                onClick={() => {
                                    setValue(v);
                                    onApplyDiscount({ scope, type, value: v, base: discountBase });
                                }}
                                className="py-3 rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold hover:bg-zinc-700 hover:border-emerald-500 transition"
                            >
                                {v}{type === 'percent' ? '%' : ''}
                            </button>
                        ))}
                    </div>

                    {/* Custom Value */}
                    <div className="space-y-2">
                        <div className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold ml-1">Egyedi érték</div>
                        <div className="flex gap-2">
                            <div className="relative flex-1">
                                <input
                                    type="number"
                                    value={value}
                                    onChange={e => setValue(e.target.value)}
                                    placeholder="0"
                                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-5 py-4 text-2xl font-mono text-emerald-400 focus:outline-none focus:border-emerald-500 transition"
                                />
                                <div className="absolute right-5 top-1/2 -translate-y-1/2 text-zinc-600 font-bold text-xl">
                                    {type === 'percent' ? '%' : 'Ft'}
                                </div>
                            </div>
                            <button
                                onClick={() => onApplyDiscount({ scope, type, value: parseFloat(value) || 0, base: discountBase })}
                                className="px-6 rounded-2xl bg-emerald-500 text-zinc-950 font-black hover:bg-emerald-400 transition shadow-lg"
                            >
                                OK
                            </button>
                        </div>
                    </div>

                    <button
                        onClick={() => onApplyDiscount({ scope, type, value: 0, base: discountBase })}
                        className="w-full py-3 rounded-xl bg-zinc-800/50 border border-dashed border-zinc-700 text-zinc-500 hover:text-red-400 hover:border-red-500/50 transition font-bold"
                    >
                        Kedvezmény törlése
                    </button>
                </div>
            </div>
        </div>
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
            <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-5xl h-[90vh] flex overflow-hidden shadow-2xl">
                {/* Sidebar - Settings */}
                <div className="w-80 bg-zinc-950 border-r border-zinc-800 p-6 overflow-y-auto flex flex-col gap-6">
                    <div>
                        <h3 className="text-lg font-bold text-zinc-100 mb-1">Címke beállítások</h3>
                        <p className="text-sm text-zinc-400">Testreszabhatod a nyomtatási képet.</p>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-zinc-300 mb-2">Méretek (mm)</label>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <span className="text-xs text-zinc-500">Szélesség</span>
                                    <input
                                        type="number"
                                        value={settings.width}
                                        onChange={(e) => setSettings({ ...settings, width: Number(e.target.value) })}
                                        className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-zinc-200"
                                    />
                                </div>
                                <div>
                                    <span className="text-xs text-zinc-500">Magasság</span>
                                    <input
                                        type="number"
                                        value={settings.height}
                                        onChange={(e) => setSettings({ ...settings, height: Number(e.target.value) })}
                                        className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-zinc-200"
                                    />
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-zinc-300 mb-2">Betűméretek (pt)</label>
                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-zinc-400">Név</span>
                                    <input
                                        type="range" min="6" max="24"
                                        value={settings.fontSizeName}
                                        onChange={(e) => setSettings({ ...settings, fontSizeName: Number(e.target.value) })}
                                        className="w-24 accent-emerald-500"
                                    />
                                    <span className="text-xs text-zinc-500 w-6 text-right">{settings.fontSizeName}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-zinc-400">Ár</span>
                                    <input
                                        type="range" min="10" max="48"
                                        value={settings.fontSizePrice}
                                        onChange={(e) => setSettings({ ...settings, fontSizePrice: Number(e.target.value) })}
                                        className="w-24 accent-emerald-500"
                                    />
                                    <span className="text-xs text-zinc-500 w-6 text-right">{settings.fontSizePrice}</span>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-zinc-300 mb-2">Sablonok</label>
                            <div className="grid grid-cols-2 gap-2">
                                <button onClick={() => applyTemplate('default')} className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 rounded text-xs text-zinc-300 border border-zinc-700">Alapértelmezett</button>
                                <button onClick={() => applyTemplate('promo')} className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 rounded text-xs text-emerald-400 border border-emerald-500/30">🔥 Akciós</button>
                                <button onClick={() => applyTemplate('minimal')} className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 rounded text-xs text-zinc-300 border border-zinc-700">Minimal</button>
                                <button onClick={() => applyTemplate('detailed')} className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 rounded text-xs text-zinc-300 border border-zinc-700">Részletes</button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-zinc-300 mb-2">Stílus & Extra</label>
                            <div className="space-y-3">
                                <div>
                                    <span className="text-xs text-zinc-500 block mb-1">Betűtípus</span>
                                    <select
                                        value={settings.fontFamily}
                                        onChange={(e) => setSettings({ ...settings, fontFamily: e.target.value })}
                                        className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-zinc-200 text-sm"
                                    >
                                        <option value="sans-serif">Modern (Sans-serif)</option>
                                        <option value="serif">Klasszikus (Serif)</option>
                                        <option value="monospace">Írógép (Monospace)</option>
                                        <option value="cursive">Kézírásos</option>
                                    </select>
                                </div>
                                <div>
                                    <span className="text-xs text-zinc-500 block mb-1">Keret stílus</span>
                                    <select
                                        value={settings.borderStyle}
                                        onChange={(e) => setSettings({ ...settings, borderStyle: e.target.value })}
                                        className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-zinc-200 text-sm"
                                    >
                                        <option value="dashed">Szaggatott (Vágáshoz)</option>
                                        <option value="solid">Vonal</option>
                                        <option value="double">Dupla</option>
                                        <option value="none">Nincs</option>
                                    </select>
                                </div>
                                <div>
                                    <span className="text-xs text-zinc-500 block mb-1">Plecsni / Felirat</span>
                                    <select
                                        value={settings.badgeText}
                                        onChange={(e) => setSettings({ ...settings, badgeText: e.target.value })}
                                        className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-zinc-200 text-sm"
                                    >
                                        <option value="">- Nincs -</option>
                                        <option value="AKCIÓ">AKCIÓ</option>
                                        <option value="ÚJDONSÁG">ÚJDONSÁG</option>
                                        <option value="MAGYAR TERMÉK">MAGYAR TERMÉK</option>
                                        <option value="KIÁRUSÍTÁS">KIÁRUSÍTÁS</option>
                                    </select>
                                </div>
                                <div>
                                    <span className="text-xs text-zinc-500 block mb-1">Egyedi szöveg</span>
                                    <input
                                        type="text"
                                        value={settings.customText}
                                        onChange={(e) => setSettings({ ...settings, customText: e.target.value })}
                                        placeholder="pl. Minőségét megőrzi..."
                                        className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-zinc-200 text-sm"
                                    />
                                </div>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={settings.showQR}
                                        onChange={(e) => setSettings({ ...settings, showQR: e.target.checked })}
                                        className="rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-emerald-500"
                                    />
                                    <span className="text-sm text-zinc-300">QR Kód megjelenítése</span>
                                </label>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-zinc-300 mb-2">Vonalkód beállítások</label>
                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-zinc-400">Magasság</span>
                                    <input
                                        type="range" min="5" max="30"
                                        value={settings.barcodeHeight}
                                        onChange={(e) => setSettings({ ...settings, barcodeHeight: Number(e.target.value) })}
                                        className="w-24 accent-emerald-500"
                                    />
                                    <span className="text-xs text-zinc-500 w-6 text-right">{settings.barcodeHeight}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-zinc-400">Méretarány</span>
                                    <input
                                        type="range" min="1" max="4" step="1"
                                        value={settings.barcodeScale}
                                        onChange={(e) => setSettings({ ...settings, barcodeScale: Number(e.target.value) })}
                                        className="w-24 accent-emerald-500"
                                    />
                                    <span className="text-xs text-zinc-500 w-6 text-right">{settings.barcodeScale}x</span>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-zinc-300 mb-2">Adatok megjelenítése</label>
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
                                            className="rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-emerald-500"
                                        />
                                        <span className="text-sm text-zinc-300">{item.label}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="mt-auto pt-6 border-t border-zinc-800 flex flex-col gap-2">
                        <button
                            onClick={handlePrint}
                            className="w-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold py-3 rounded-xl transition flex items-center justify-center gap-2"
                        >
                            🖨️ Nyomtatás
                        </button>
                        <button
                            onClick={onClose}
                            className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium py-3 rounded-xl transition"
                        >
                            Mégse
                        </button>
                    </div>
                </div >

                {/* Preview Area */}
                < div className="flex-1 bg-zinc-800/50 p-8 overflow-auto flex items-start justify-center" >
                    <div className="bg-white p-8 shadow-xl min-h-[500px] w-full max-w-3xl rounded-lg">
                        <h4 className="text-zinc-900 font-bold mb-4 border-b pb-2">Előnézet ({products.length} db címke)</h4>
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

// 🖨️ BROTHER QL-800 CÍMKENYOMTATÓ SPECIÁLIS MODAL
function BrotherLabelPrinterModal({ isOpen, onClose, product }) {
    if (!isOpen || !product) return null;

    // Brother DK Tape Definitions
    const tapeSizes = {
        '62mm': { name: '62mm Folytonos', width: 62, height: null, continuous: true }, // Height auto
        '29mm': { name: '29mm Folytonos', width: 29, height: null, continuous: true },
        '29x90mm': { name: '29mm x 90mm', width: 29, height: 90, continuous: false },
        '38x90mm': { name: '38mm x 90mm', width: 38, height: 90, continuous: false },
        '62x100mm': { name: '62mm x 100mm', width: 62, height: 100, continuous: false },
        '17x87mm': { name: '17mm x 87mm', width: 17, height: 87, continuous: false },
        '23x23mm': { name: '23mm x 23mm', width: 23, height: 23, continuous: false },
    };

    const [settings, setSettings] = React.useState({
        tape: '62mm',
        orientation: 'landscape', // portrait, landscape
        height: 40, // for continuous tapes (mm)
        count: 1,
        template: 'standard', // standard, promo, barcode, compact
        showDate: false,
        customText: "",
        swapDimensions: false // New: Force swap W/H
    });

    const currentTape = tapeSizes[settings.tape];

    // Calculate actual dimensions for preview and print
    const dimensions = React.useMemo(() => {
        let w = currentTape.width;
        let h = currentTape.continuous ? settings.height : currentTape.height;

        return { w, h };
    }, [settings.tape, settings.height, currentTape]);

    const handlePrint = () => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            alert("A felugró ablakok tiltva vannak.");
            return;
        }

        // Determine CSS @page size
        let pageSizeCSS = "";
        if (currentTape.continuous) {
            // For continuous, logical width is the tape width.
            pageSizeCSS = `${currentTape.width}mm auto`;
        } else {
            // For die-cut, use exact dimensions
            // Some drivers expect Width x Height, others (if rotated) Height x Width.
            // We allow the user to swap if the default doesn't match.
            if (settings.swapDimensions) {
                pageSizeCSS = `${currentTape.height}mm ${currentTape.width}mm`;
            } else {
                pageSizeCSS = `${currentTape.width}mm ${currentTape.height}mm`;
            }
        }

        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Brother QL Print</title>
                <style>
                    @page {
                        size: ${pageSizeCSS} portrait; /* Enforce portrait to prevent browser auto-rotation logic interfering with explicit dims */
                        margin: 0;
                    }
                    body {
                        margin: 0;
                        padding: 0;
                        font-family: sans-serif;
                    }
                    .label-container {
                        width: ${settings.swapDimensions ? dimensions.h : dimensions.w}mm;
                        height: ${settings.swapDimensions ? dimensions.w : dimensions.h}mm;
                        position: relative;
                        overflow: hidden;
                        display: flex;
                        flex-direction: ${settings.orientation === 'portrait' ? 'column' : 'row'};
                        box-sizing: border-box;
                        background: white;
                        page-break-after: always;
                    }
                    
                    /* Rotation logic for Landscape on narrow tapes if needed - relying on flex-direction for content flow for now */

                    .content-wrapper {
                        width: 100%;
                        height: 100%;
                        padding: 1mm;
                        box-sizing: border-box;
                        display: flex;
                        flex-direction: column;
                        justify-content: space-between;
                        align-items: center;
                        text-align: center;
                    }
                    
                    /* Templates */
                    .tmpl-standard .name { font-size: ${settings.orientation === 'portrait' ? '8pt' : '10pt'}; font-weight: bold; max-height: 40%; overflow: hidden; line-height: 1.1; }
                    .tmpl-standard .price { font-size: ${settings.orientation === 'portrait' ? '12pt' : '16pt'}; font-weight: bold; margin: 1mm 0; }
                    .tmpl-standard .meta { font-size: 6pt; }

                    .tmpl-promo .name { font-size: 9pt; }
                    .tmpl-promo .price { font-size: ${settings.orientation === 'portrait' ? '18pt' : '24pt'}; font-weight: 900; }
                    .tmpl-promo .badge { background: black; color: white; padding: 2px 6px; font-weight: bold; font-size: 8pt; border-radius: 4px; margin-bottom: 2px; }

                    @media print {

                        .content-wrapper { border: none; }
                    }
                </style>
            </head>
    <body>
        ${Array(settings.count).fill(0).map(() => `
                    <div class="label-container">
                        <div class="content-wrapper tmpl-${settings.template}">
                            ${settings.template === 'promo' ? `<div class="badge">AKCIÓ</div>` : ''}
                            
                            <div class="name">${product.name}</div>
                            
                            <div class="price">${product.price.toLocaleString('hu-HU')} Ft</div>

                            ${settings.template !== 'promo' && product.barcode ? `
                                <img src="https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(product.barcode)}&scale=2&height=4&incltext=false" style="max-width: 90%; height: 8mm; object-fit: contain;" />
                            ` : ''}
                            
                            <div class="meta">
                                ${product.sku ? `SKU: ${product.sku}` : ''} <br/>
                                ${settings.customText}
                            </div>
                        </div>
                    </div>
                `).join('')}
        <script>
                    window.onload = () => {
                setTimeout(() => window.print(), 500);
                    }
        </script>
    </body>
            </html>
    `;
        printWindow.document.write(htmlContent);
        printWindow.document.close();
    };

    return (
        <div className="fixed inset-0 z-[80] bg-black/80 flex items-center justify-center backdrop-blur-sm animate-fade-in">
            <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-4xl h-[85vh] flex overflow-hidden shadow-2xl">
                {/* Settings Sidebar */}
                <div className="w-80 bg-zinc-950 border-r border-zinc-800 p-6 overflow-y-auto flex flex-col gap-6">
                    <div>
                        <h3 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
                            <span>🖨️</span> Brother QL-800
                        </h3>
                        <p className="text-xs text-zinc-500">Speciális nyomtató panel</p>
                    </div>

                    {/* Tape Size Selector */}
                    <div>
                        <label className="block text-sm font-medium text-zinc-300 mb-2">Szalag Méret (DK)</label>
                        <select
                            value={settings.tape}
                            onChange={(e) => setSettings({ ...settings, tape: e.target.value })}
                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white focus:ring-emerald-500 focus:border-emerald-500"
                        >
                            {Object.entries(tapeSizes).map(([key, size]) => (
                                <option key={key} value={key}>{size.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Height (only for continuous) */}
                    {currentTape.continuous && (
                        <div>
                            <label className="block text-sm font-medium text-zinc-300 mb-2">Hosszúság (mm)</label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="range" min="25" max="200" step="5"
                                    value={settings.height}
                                    onChange={(e) => setSettings({ ...settings, height: Number(e.target.value) })}
                                    className="flex-1 accent-emerald-500"
                                />
                                <span className="text-sm font-mono text-zinc-400 w-12 text-right">{settings.height}mm</span>
                            </div>
                        </div>
                    )}

                    {/* Template */}
                    <div>
                        <label className="block text-sm font-medium text-zinc-300 mb-2">Sablon</label>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                onClick={() => setSettings({ ...settings, template: 'standard' })}
                                className={`px-3 py-2 rounded-lg text-sm border transition ${settings.template === 'standard' ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-zinc-900 border-zinc-700 text-zinc-400'}`}
                            >
                                Normál
                            </button>
                            <button
                                onClick={() => setSettings({ ...settings, template: 'promo' })}
                                className={`px-3 py-2 rounded-lg text-sm border transition ${settings.template === 'promo' ? 'bg-red-500/20 border-red-500 text-red-400' : 'bg-zinc-900 border-zinc-700 text-zinc-400'}`}
                            >
                                Akciós
                            </button>
                        </div>
                    </div>

                    {/* Orientation */}
                    <div>
                        <label className="block text-sm font-medium text-zinc-300 mb-2">Tájolás</label>
                        <div className="flex bg-zinc-900 rounded-lg p-1 border border-zinc-700">
                            <button
                                onClick={() => setSettings({ ...settings, orientation: 'portrait' })}
                                className={`flex-1 py-1.5 rounded-md text-xs font-medium transition ${settings.orientation === 'portrait' ? 'bg-zinc-700 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'}`}
                            >
                                Álló
                            </button>
                            <button
                                onClick={() => setSettings({ ...settings, orientation: 'landscape' })}
                                className={`flex-1 py-1.5 rounded-md text-xs font-medium transition ${settings.orientation === 'landscape' ? 'bg-zinc-700 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'}`}
                            >
                                Fekvő
                            </button>
                        </div>
                    </div>

                    {/* Custom Text */}
                    <div>
                        <label className="block text-sm font-medium text-zinc-300 mb-2">Extra Szöveg</label>
                        <input
                            type="text"
                            value={settings.customText}
                            onChange={(e) => setSettings({ ...settings, customText: e.target.value })}
                            placeholder="pl. Lejárat: 2024..."
                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm"
                        />
                    </div>

                    {/* Count */}
                    <div>
                        <label className="block text-sm font-medium text-zinc-300 mb-2">Darabszám</label>
                        <div className="flex items-center gap-2">
                            <button onClick={() => setSettings(s => ({ ...s, count: Math.max(1, s.count - 1) }))} className="w-8 h-8 rounded bg-zinc-800 text-white">-</button>
                            <span className="flex-1 text-center font-bold text-white">{settings.count}</span>
                            <button onClick={() => setSettings(s => ({ ...s, count: s.count + 1 }))} className="w-8 h-8 rounded bg-zinc-800 text-white">+</button>
                        </div>
                    </div>

                    {/* Advanced Settings */}
                    {!currentTape.continuous && (
                        <label className="flex items-center gap-2 cursor-pointer mt-2 bg-zinc-900 border border-zinc-700 p-2 rounded-lg">
                            <input
                                type="checkbox"
                                checked={settings.swapDimensions}
                                onChange={(e) => setSettings({ ...settings, swapDimensions: e.target.checked })}
                                className="w-4 h-4 rounded border-zinc-600 bg-zinc-900 text-yellow-500 focus:ring-yellow-500"
                            />
                            <div className="flex flex-col">
                                <span className="text-xs font-bold text-zinc-300">Méret csere (Pl. 29x90 ↔ 90x29)</span>
                                <span className="text-[10px] text-zinc-500">Ha a nyomtató rosszul érzékeli a méretet</span>
                            </div>
                        </label>
                    )}

                    <div className="mt-auto pt-6 border-t border-zinc-800">
                        <button
                            onClick={handlePrint}
                            className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-3 rounded-xl transition flex items-center justify-center gap-2"
                        >
                            🖨️ Nyomtatás
                        </button>
                        <button
                            onClick={onClose}
                            className="w-full mt-3 bg-zinc-800 hover:bg-zinc-700 text-white font-medium py-3 rounded-xl transition"
                        >
                            Mégse
                        </button>
                    </div>
                </div>

                {/* Preview Area */}
                <div className="flex-1 bg-zinc-800/50 p-12 flex items-center justify-center overflow-auto">
                    <div
                        className="bg-white shadow-2xl transition-all duration-300 relative"
                        style={{
                            width: `${dimensions.w}mm`,
                            height: `${dimensions.h}mm`,
                            transform: 'scale(1.5)',
                            transformOrigin: 'center center'
                        }}
                    >
                        {/* Preview Content */}
                        <div className="w-full h-full p-[1mm] flex flex-col justify-between items-center text-center border overflow-hidden box-border bg-white">
                            {settings.template === 'promo' && (
                                <div className="bg-black text-white px-2 py-0.5 text-[6px] font-bold rounded mb-1">AKCIÓ</div>
                            )}

                            <div className="text-black font-bold leading-tight" style={{ fontSize: settings.template === 'promo' ? '7px' : '10px' }}>
                                {product.name}
                            </div>

                            <div className="text-black font-bold my-1" style={{ fontSize: settings.template === 'promo' ? '16px' : '12px' }}>
                                {product.price.toLocaleString('hu-HU')}
                            </div>

                            {settings.template !== 'promo' && product.barcode && (
                                <div className="w-full h-6 bg-zinc-200 text-[6px] flex items-center justify-center text-zinc-500">
                                    [Vonalkód]
                                </div>
                            )}

                            <div className="text-[6px] text-zinc-600 leading-tight">
                                {product.sku} <br />
                                {settings.customText}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// 📦 TERMÉKKEZELÉS KOMPONENS
function ProductManagement({ onClose, products, setProducts, categories, setCategories, suppliers, cart, setCart }) {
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
    // Brother QL-800 State
    const [showBrotherModal, setShowBrotherModal] = React.useState(false);
    const [brotherProduct, setBrotherProduct] = React.useState(null);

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

    const handleSave = (productData) => {
        if (editingProduct && editingProduct.id) {
            // Edit existing
            setProducts(prev => prev.map(p => p.id === editingProduct.id ? productData : p));

            // Sync with Cart
            if (setCart) {
                setCart(prev => prev.map(item =>
                    item.product.id === editingProduct.id
                        ? { ...item, product: productData }
                        : item
                ));
            }
        } else {
            // Add new - generate new ID
            const newId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
            setProducts(prev => [...prev, { ...productData, id: newId }]);
        }
        setShowModal(false);
        setEditingProduct(null);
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

    const handleCreateVariant = (variantData) => {
        // Generate new ID safely
        const numericIds = products.map(p => parseInt(p.id)).filter(n => !isNaN(n));
        const newId = numericIds.length > 0 ? Math.max(...numericIds) + 1 : Date.now();

        const newVariant = {
            ...variantData,
            id: newId,
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        setProducts(prev => [...prev, newVariant]);
        return newVariant;
    };

    // 📦 TÖMEGES MŰVELETEK
    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedIds(new Set(currentProducts.map(p => p.id)));
        } else {
            setSelectedIds(new Set());
        }
    };

    const handleDeleteAll = () => {
        const confirmFirst = confirm(`⚠️ FIGYELEM! Biztosan törölni szeretnéd az ÖSSZES (${products.length}) terméket?\n\nEz a művelet NEM VISSZAVONHATÓ!`);
        if (!confirmFirst) return;

        const confirmSecond = confirm(`🚨 UTOLSÓ FIGYELMEZTETÉS!\n\nValóban törölni akarod az ÖSSZES terméket?\n\nEz véglegesen törli a teljes terméklistát!`);
        if (confirmSecond) {
            setProducts([]);
            setSelectedIds(new Set());
            alert('Minden termék törölve.');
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
        const headers = ["id", "name", "sku", "barcode", "category", "unit", "price", "stock", "minStock", "supplier", "costPrice"];
        const csvContent = [
            headers.join(";"),
            ...filteredProducts.map(p => headers.map(h => {
                let val = h === 'unit' ? (p.unit || 'db') : (p[h] || "");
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
                            <th>M.egység</th>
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
                                <td>${p.unit || 'db'}</td>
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

    const handleImport = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const processData = (headers, rows) => {
            // Check if we have external headers (Any header with 'nett', 'price', 'ár', 'név')
            const isExternal = headers.some(h => {
                const low = h.toLowerCase();
                return ['nam', 'név', 'sku', 'cikksz', 'nett', 'pric', 'ár', 'qty', 'menny', 'nagyk', 'whole', 'kat', 'group'].some(k => low.includes(k));
            });

            // Define getVal function ONCE, outside the loop
            const getVal = (colName, values) => {
                // Try exact match, then case-insensitive, then Hungarian mapping
                let idx = headers.indexOf(colName);
                if (idx === -1) idx = headers.findIndex(h => h.toLowerCase() === colName.toLowerCase());
                if (idx === -1 && colName === 'Name') idx = headers.findIndex(h => h.toLowerCase() === 'név');
                if (idx === -1 && colName === 'SKU') idx = headers.findIndex(h => h.toLowerCase() === 'cikkszám');
                if (idx === -1 && colName === 'Barcode') idx = headers.findIndex(h => h.toLowerCase() === 'vonalkód');
                if (idx === -1 && colName === 'ProductGroup') idx = headers.findIndex(h => h.toLowerCase() === 'kategória' || h.toLowerCase() === 'csoport');
                if (idx === -1 && colName === 'MeasurementUnit') idx = headers.findIndex(h => h.toLowerCase() === 'mértékegység');
                if (idx === -1 && colName === 'Unit') idx = headers.findIndex(h => h.toLowerCase() === 'egység');
                if (idx === -1 && colName === 'Price') idx = headers.findIndex(h => h.toLowerCase() === 'ár');
                if (idx === -1 && colName === 'NetPrice') idx = headers.findIndex(h => h.toLowerCase().includes('nett') && !h.toLowerCase().includes('brutt'));
                // Wholesale Price Mapping
                if (idx === -1 && colName === 'WholeSalePrice') idx = headers.findIndex(h => h.toLowerCase() === 'nagyker ár' || h.toLowerCase() === 'wholesale');
                if (idx === -1 && colName === 'Tax') idx = headers.findIndex(h => h.toLowerCase() === 'áfa');
                if (idx === -1 && colName === 'Quantity') idx = headers.findIndex(h => h.toLowerCase() === 'mennyiség');
                if (idx === -1 && colName === 'LowStockWarning') idx = headers.findIndex(h => h.toLowerCase() === 'minimumkészlet');
                if (idx === -1 && colName === 'Cost') idx = headers.findIndex(h => h.toLowerCase() === 'beszerzési ár');
                if (idx === -1 && colName === 'Supplier') idx = headers.findIndex(h => h.toLowerCase() === 'beszállító');
                if (idx === -1 && colName === 'Description') idx = headers.findIndex(h => h.toLowerCase() === 'leírás');
                return idx !== -1 ? values[idx] : undefined;
            };

            const productsWithRawCategory = rows.map((values, lineIdx) => {
                const product = {};

                if (isExternal) {
                    // Ensure ID is unique - usage of random ensures no collisions if fast processing
                    product.id = getVal('SKU', values) || getVal('Barcode', values) || (Date.now() + Math.random().toString(36).substr(2, 9));
                    product.name = getVal('Name', values) || getVal('Név', values) || 'Névtelen';
                    product.sku = getVal('SKU', values) || getVal('Cikkszám', values) || '';
                    product.barcode = getVal('Barcode', values) || getVal('Vonalkód', values) || '';

                    // Capture full raw category path
                    const rawCat = getVal('ProductGroup', values) || getVal('Kategória', values) || 'Egyéb';
                    product._rawCategory = rawCat;
                    // Assign leaf category name to the product
                    const catParts = rawCat.split('/');
                    product.category = catParts[catParts.length - 1].trim();

                    product.unit = getVal('MeasurementUnit', values) || getVal('Mértékegység', values) || getVal('Unit', values) || 'db';

                    // Price Logic: Handle Net Price -> Gross Price
                    const rawNet = getVal('NetPrice', values) || getVal('Nettó ár', values) || getVal('Netto ar', values);
                    const rawGross = getVal('Price', values) || getVal('Ár', values);

                    product.vat = parseFloat(getVal('Tax', values) || getVal('Áfa', values) || 27);

                    let finalPrice;

                    if (rawGross !== undefined && rawGross !== "") {
                        const parsed = parseFloat(rawGross);
                        if (!isNaN(parsed)) finalPrice = parsed;
                    }

                    if (typeof finalPrice !== 'number' && rawNet !== undefined && rawNet !== "") {
                        const net = parseFloat(rawNet);
                        if (!isNaN(net)) {
                            finalPrice = Math.round(net * (1 + product.vat / 100));
                        }
                    }

                    if (typeof finalPrice === 'number') {
                        product.price = finalPrice;
                    }

                    product.stock = parseFloat(getVal('Quantity', values) || getVal('Mennyiség', values) || 0);
                    product.minStock = parseFloat(getVal('LowStockWarning', values) || 0);
                    product.costPrice = parseFloat(getVal('Cost', values) || getVal('Beszerzési ár', values) || 0);
                    product.wholeSalePrice = parseFloat(getVal('WholeSalePrice', values) || getVal('Nagyker ár', values) || 0);

                    // Auto-calculate WholeSale Gross from Cost Net if missing
                    if (product.wholeSalePrice === 0 && product.costPrice > 0) {
                        product.wholeSalePrice = Number((product.costPrice * (1 + product.vat / 100)).toFixed(2));
                    }

                    product.supplier = getVal('Supplier', values) || getVal('Beszállító', values) || '';
                    product.description = getVal('Description', values) || getVal('Leírás', values) || '';

                } else {
                    // Internal format
                    headers.forEach((h, i) => {
                        if (['price', 'stock', 'minStock', 'costPrice', 'vat'].includes(h)) {
                            product[h] = parseFloat(values[i]) || 0;
                        } else {
                            product[h] = values[i];
                        }
                    });
                    if (!product.unit) product.unit = 'db';
                    // Fallback ID if missing
                    if (!product.id) product.id = Date.now() + Math.random().toString(36).substr(2, 9);

                    // Handle hierarchy in internal format too if present
                    const rawCat = product.category || 'Egyéb';
                    product._rawCategory = rawCat;
                    if (rawCat.includes('/')) {
                        const catParts = rawCat.split('/');
                        product.category = catParts[catParts.length - 1].trim();
                    }
                }

                return product;
            });

            if (confirm(`${productsWithRawCategory.length} termék importálása?\n${isExternal ? 'Kategória hierarchia automatikus létrehozása (/ jel alapján).' : ''}`)) {

                // 1. Process Categories (Tree Building)
                if (typeof setCategories === 'function') {
                    const uniquePaths = [...new Set(productsWithRawCategory.map(p => p._rawCategory).filter(Boolean))];

                    setCategories(prev => {
                        if (!Array.isArray(prev)) return prev;
                        const newCats = [...prev];

                        uniquePaths.forEach(fullPath => {
                            // Split "Parent/Child" -> ["Parent", "Child"]
                            const parts = fullPath.split('/').map(s => s.trim()).filter(Boolean);
                            let currentParentId = null;

                            parts.forEach((partName) => {
                                // Find existing category logic
                                // We match by name AND parentId to build correct tree
                                let existing = newCats.find(c =>
                                    c.name.toLowerCase() === partName.toLowerCase() &&
                                    ((c.parentId === currentParentId) || (currentParentId === null && !c.parentId))
                                );

                                if (existing) {
                                    currentParentId = existing.id;
                                } else {
                                    // Create new category
                                    const newId = `cat-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
                                    newCats.push({
                                        id: newId,
                                        name: partName,
                                        parentId: currentParentId,
                                        color: '#10b981',
                                        icon: '📦'
                                    });
                                    currentParentId = newId;
                                }
                            });
                        });
                        return newCats;
                    });
                }

                // 2. Process Products
                setProducts(prev => {
                    const productMap = new Map(prev.map(p => [p.id, p]));
                    productsWithRawCategory.forEach(p => {
                        // Remove temporary property
                        const { _rawCategory, ...cleanProduct } = p;

                        const existing = productMap.get(cleanProduct.id);
                        const merged = {
                            ...(existing || {}),
                            ...cleanProduct,
                            isActive: true, // Auto-activate imported products
                            updatedAt: Date.now(),
                            createdAt: existing?.createdAt || cleanProduct.createdAt || Date.now()
                        };
                        productMap.set(cleanProduct.id, merged);
                    });
                    return Array.from(productMap.values());
                });

                alert("Sikeres importálás!");
            }
        };

        if (file.name.match(/\.xls(x)?$/i)) {
            // XLSX Import
            const reader = new FileReader();
            reader.onload = (evt) => {
                try {
                    const bstr = evt.target.result;
                    const wb = XLSX.read(bstr, { type: 'binary' });
                    const wsname = wb.SheetNames[0];
                    const ws = wb.Sheets[wsname];
                    const data = XLSX.utils.sheet_to_json(ws, { header: 1 }); // Array of arrays

                    if (data.length > 0) {
                        const headers = data[0].map(h => String(h).trim());
                        const rows = data.slice(1);
                        processData(headers, rows);
                    }
                } catch (err) {
                    console.error("XLSX Read Error:", err);
                    alert("Hiba a fájl olvasásakor: " + err.message);
                }
            };
            reader.readAsBinaryString(file);
        } else {
            // CSV Import
            const reader = new FileReader();
            reader.onload = (evt) => {
                try {
                    const text = evt.target.result;
                    const lines = text.split("\n").filter(l => l.trim());
                    if (lines.length === 0) return;

                    // Detect delimiter
                    const firstLine = lines[0];
                    const delimiter = firstLine.includes(";") ? ";" : ",";

                    // Helper to parse a CSV line respecting quotes
                    const parseLine = (line) => {
                        const values = [];
                        let current = '';
                        let inQuote = false;
                        for (let i = 0; i < line.length; i++) {
                            const char = line[i];
                            if (char === '"') {
                                inQuote = !inQuote;
                            } else if (char === delimiter && !inQuote) {
                                values.push(current.replace(/^"|"$/g, '').replace(/""/g, '"').trim());
                                current = '';
                            } else {
                                current += char;
                            }
                        }
                        values.push(current.replace(/^"|"$/g, '').replace(/""/g, '"').trim());
                        return values;
                    };

                    const headers = parseLine(firstLine).map(h => h.trim());
                    const rows = lines.slice(1).map(line => parseLine(line));

                    processData(headers, rows);

                } catch (err) {
                    console.error("CSV Read Error:", err);
                    alert("Hiba a CSV olvasásakor: " + err.message);
                }
            };
            reader.readAsText(file);
        }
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
        <div className="fixed inset-0 z-[60] bg-zinc-950 flex flex-col animate-slide-up">
            {/* Header */}
            <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-900">
                <div className="flex items-center gap-4">
                    <div className="p-2 bg-emerald-500/10 rounded-lg">
                        <span className="text-2xl">📦</span>
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-zinc-100">Termékkezelés</h2>
                        <div className="text-sm text-zinc-400">Készlet, árak és kategóriák</div>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="p-2 hover:bg-zinc-800 rounded-lg transition text-zinc-400 hover:text-white"
                >
                    ✕ Bezárás
                </button>
            </div>

            {/* 📈 DASHBOARD STATS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-6 pb-2">
                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center gap-4">
                    <div className="p-3 bg-blue-500/10 text-blue-400 rounded-lg text-2xl">📦</div>
                    <div>
                        <div className="text-sm text-zinc-400">Összes termék</div>
                        <div className="text-xl font-bold text-zinc-100">{stats.totalCount} db</div>
                    </div>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center gap-4">
                    <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-lg text-2xl">💰</div>
                    <div>
                        <div className="text-sm text-zinc-400">Készletérték (Eladási)</div>
                        <div className="text-xl font-bold text-zinc-100">{formatCurrency(stats.totalValueRetail)}</div>
                    </div>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center gap-4">
                    <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-lg text-2xl">📉</div>
                    <div>
                        <div className="text-sm text-zinc-400">Készletérték (Beszerzési)</div>
                        <div className="text-xl font-bold text-zinc-100">{formatCurrency(stats.totalValueNet)}</div>
                    </div>
                </div>
                <div className={`bg-zinc-900 border p-4 rounded-xl flex items-center gap-4 transition-colors cursor-pointer hover:bg-zinc-800 ${lowStockOnly ? 'border-red-500 bg-red-500/5' : 'border-zinc-800'}`} onClick={() => setLowStockOnly(!lowStockOnly)}>
                    <div className="p-3 bg-red-500/10 text-red-400 rounded-lg text-2xl">⚠️</div>
                    <div>
                        <div className="text-sm text-zinc-400">Készlethiány</div>
                        <div className="text-xl font-bold text-red-400">{stats.lowStockCount} db</div>
                    </div>
                </div>
            </div>

            {/* Toolbar */}
            <div className="px-6 py-4 flex flex-col sm:flex-row flex-wrap gap-4 justify-between items-center bg-zinc-950 sticky top-0 z-10">
                <div className="flex-1 relative min-w-[200px] max-w-md">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">🔍</span>
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                        placeholder="Keresés név, SKU vagy vonalkód alapján..."
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl py-2.5 pl-10 pr-4 text-zinc-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                    />
                </div>
                <select
                    value={selectedCategory}
                    onChange={(e) => { setSelectedCategory(e.target.value); setCurrentPage(1); }}
                    className="bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-300 focus:outline-none focus:border-emerald-500"
                >
                    <option value="all">Minden kategória</option>
                    {categories.map(cat => (
                        <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))}
                </select>

                <select
                    value={selectedSupplier}
                    onChange={(e) => { setSelectedSupplier(e.target.value); setCurrentPage(1); }}
                    className="bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-300 focus:outline-none focus:border-emerald-500"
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
                        : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:bg-zinc-800'
                        }`}
                >
                    ⚠️ Készlethiány
                </button>

                <label className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer select-none">
                    <input
                        type="checkbox"
                        checked={activeOnly}
                        onChange={(e) => setActiveOnly(e.target.checked)}
                        className="rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-emerald-500"
                    />
                    Csak aktívak
                </label>

                <button
                    onClick={() => setShowCategoryManager(true)}
                    className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-medium py-2 px-4 rounded-xl transition"
                >
                    📁 Kategóriák
                </button>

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
                    <label className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-blue-400 font-medium py-2 px-4 rounded-xl transition cursor-pointer" title="Importálás XLSX/CSV-ből">
                        📥 Import
                        <input type="file" accept=".csv, .xlsx, .xls" onChange={handleImport} className="hidden" />
                    </label>
                    <button
                        onClick={handleDeleteAll}
                        className="bg-red-600 hover:bg-red-500 border border-red-500 text-white font-bold py-2 px-4 rounded-xl transition flex items-center gap-2"
                        title="ÖSSZES termék törlése (VESZÉLYES!)"
                    >
                        🗑️ Összes törlése
                    </button>
                </div>

                <button
                    onClick={() => {
                        setEditingProduct(null);
                        setShowModal(true);
                    }}
                    className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold py-2 px-6 rounded-xl transition flex items-center gap-2"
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
                            className="bg-zinc-900 hover:bg-zinc-800 text-zinc-300 px-4 py-2 rounded-lg transition border border-zinc-700"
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
                            className="bg-zinc-700 hover:bg-zinc-600 text-white px-4 py-2 rounded-lg transition"
                        >
                            🖨️ Címkék
                        </button>
                    </div>
                </div>
            )
            }

            {/* Table */}
            <div className="flex-1 overflow-auto p-6">
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden flex flex-col h-full">
                    <div className="overflow-y-auto overflow-x-hidden flex-1">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-zinc-800/50 text-zinc-400 font-medium sticky top-0 z-10 backdrop-blur-sm">
                                <tr>
                                    <th className="px-2 py-3 w-10">
                                        <input
                                            type="checkbox"
                                            onChange={handleSelectAll}
                                            checked={currentProducts.length > 0 && currentProducts.every(p => selectedIds.has(p.id))}
                                            className="rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-emerald-500"
                                        />
                                    </th>
                                    <th
                                        className="px-2 py-3 cursor-pointer hover:text-emerald-400 transition select-none"
                                        onClick={() => requestSort('name')}
                                    >
                                        Termék neve <span className="text-xs ml-1 opacity-50">{getSortIcon('name')}</span>
                                    </th>
                                    <th
                                        className="px-2 py-3 cursor-pointer hover:text-emerald-400 transition select-none"
                                        onClick={() => requestSort('sku')}
                                    >
                                        SKU / Kód <span className="text-xs ml-1 opacity-50">{getSortIcon('sku')}</span>
                                    </th>
                                    <th
                                        className="px-2 py-3 cursor-pointer hover:text-emerald-400 transition select-none"
                                        onClick={() => requestSort('category')}
                                    >
                                        Kategória <span className="text-xs ml-1 opacity-50">{getSortIcon('category')}</span>
                                    </th>
                                    <th
                                        className="px-2 py-3 cursor-pointer hover:text-emerald-400 transition select-none"
                                        onClick={() => requestSort('supplier')}
                                    >
                                        Beszállító <span className="text-xs ml-1 opacity-50">{getSortIcon('supplier')}</span>
                                    </th>
                                    <th
                                        className="px-2 py-3 text-right cursor-pointer hover:text-emerald-400 transition select-none"
                                        onClick={() => requestSort('price')}
                                    >
                                        Ár (Bruttó) <span className="text-xs ml-1 opacity-50">{getSortIcon('price')}</span>
                                    </th>
                                    <th className="px-2 py-3 text-right">Árrés</th>
                                    <th
                                        className="px-2 py-3 text-center cursor-pointer hover:text-emerald-400 transition select-none"
                                        onClick={() => requestSort('stock')}
                                    >
                                        Készlet <span className="text-xs ml-1 opacity-50">{getSortIcon('stock')}</span>
                                    </th>
                                    <th className="px-2 py-3 text-center">Műveletek</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-800">
                                {currentProducts.map(product => (
                                    <tr key={product.id} className={`hover:bg-zinc-800/30 transition group ${selectedIds.has(product.id) ? 'bg-emerald-500/5' : ''}`}>
                                        <td className="px-2 py-3">
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.has(product.id)}
                                                onChange={() => handleSelectOne(product.id)}
                                                className="rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-emerald-500"
                                            />
                                        </td>
                                        <td className="px-2 py-3 font-medium text-zinc-200">{product.name}</td>
                                        <td className="px-2 py-3 text-zinc-400 font-mono">{product.sku}</td>
                                        <td className="px-2 py-3">
                                            <span className="px-2 py-1 rounded-md bg-zinc-800 text-xs text-zinc-300 border border-zinc-700">
                                                {product.category}
                                            </span>
                                        </td>
                                        <td className="px-2 py-3 text-zinc-400 text-sm">{product.supplier}</td>
                                        <td className="px-2 py-3 text-right font-medium text-emerald-400">
                                            {product.price.toLocaleString('hu-HU')} Ft
                                            <span className="text-zinc-500 text-xs ml-1">/ {product.unit || 'db'}</span>
                                        </td>
                                        <td className="px-2 py-3 text-right">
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
                                                        <div className="text-xs text-zinc-500">
                                                            {profit.toLocaleString('hu-HU')} Ft
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </td>
                                        <td className="px-2 py-3 text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                <button
                                                    onClick={() => handlePrintLabels([product])}
                                                    className="w-8 h-8 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center transition"
                                                    title="Címke nyomtatása"
                                                >
                                                    🖨️
                                                </button>
                                                <button
                                                    onClick={() => handleQuickStock(product.id, -1)}
                                                    className="w-6 h-6 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center"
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
                                                    className="w-6 h-6 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center"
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
                                                    className="p-2 rounded-lg hover:bg-zinc-700 text-zinc-400 hover:text-blue-400 transition"
                                                    title="Szerkesztés"
                                                >
                                                    ✏️
                                                </button>
                                                <button
                                                    onClick={() => handleCopy(product)}
                                                    className="p-2 rounded-lg hover:bg-zinc-700 text-zinc-400 hover:text-emerald-400 transition"
                                                    title="Másolás"
                                                >
                                                    📋
                                                </button>
                                                <button
                                                    onClick={() => handleToggleActive(product.id)}
                                                    className={`p-2 rounded-lg hover:bg-zinc-700 transition ${product.isActive === false ? 'text-zinc-600 hover:text-emerald-400' : 'text-emerald-400 hover:text-zinc-600'
                                                        }`}
                                                    title={product.isActive === false ? "Aktiválás" : "Inaktiválás"}
                                                >
                                                    {product.isActive === false ? '✗' : '✓'}
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setBrotherProduct(product);
                                                        setShowBrotherModal(true);
                                                    }}
                                                    className="p-2 rounded-lg hover:bg-zinc-700 text-zinc-400 hover:text-purple-400 transition"
                                                    title="Brother Címkenyomtatás"
                                                >
                                                    🏷️
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(product.id)}
                                                    className="p-2 rounded-lg hover:bg-zinc-700 text-zinc-400 hover:text-red-400 transition"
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
                            <div className="p-12 text-center text-zinc-500">
                                Nem található termék a keresési feltételekkel.
                            </div>
                        )}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="p-4 border-t border-zinc-800 bg-zinc-900/50 flex justify-between items-center">
                            <div className="text-sm text-zinc-400">
                                {currentPage}. oldal / {totalPages}
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    disabled={currentPage === 1}
                                    className="px-3 py-1 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300 disabled:opacity-50 hover:bg-zinc-700 transition"
                                >
                                    ← Előző
                                </button>
                                <button
                                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                    disabled={currentPage === totalPages}
                                    className="px-3 py-1 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300 disabled:opacity-50 hover:bg-zinc-700 transition"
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

            {/* Brother QL-800 Modal */}
            <BrotherLabelPrinterModal
                isOpen={showBrotherModal}
                onClose={() => setShowBrotherModal(false)}
                product={brotherProduct}
            />

            {/* Modal */}
            {
                showModal && (
                    <ProductModal
                        product={editingProduct}
                        categories={categories}
                        onClose={() => setShowModal(false)}
                        onSave={handleSave}
                        onCreateVariant={handleCreateVariant}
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
            <div className="relative bg-zinc-900 border border-red-500/50 rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-scale-in">
                <div className="flex flex-col items-center text-center gap-4">
                    <div className="h-16 w-16 rounded-full bg-red-500/10 flex items-center justify-center text-3xl">
                        ⚠️
                    </div>
                    <h3 className="text-xl font-bold text-white">Figyelem!</h3>
                    <p className="text-zinc-300">{message}</p>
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
            <div className="relative bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-slide-up">

                {/* Header */}
                <div className="bg-zinc-900/95 backdrop-blur border-b border-zinc-800 px-6 py-4 flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <span className="bg-emerald-500/20 text-emerald-400 p-2 rounded-lg">🏭</span>
                        {supplier ? "Beszállító szerkesztése" : "Új beszállító"}
                    </h2>
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-zinc-500">Ctrl+S mentés</span>
                        <button
                            onClick={onClose}
                            className="h-10 w-10 rounded-full bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white transition flex items-center justify-center"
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
                        <h3 className="text-lg font-bold text-emerald-400 border-b border-zinc-800 pb-2 flex items-center gap-2">
                            <span>📋</span> Alapadatok
                        </h3>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-zinc-400 mb-1">
                                    Név <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => handleChange('name', e.target.value)}
                                    className={`w-full bg-zinc-800 border rounded-lg px-3 py-2.5 text-white focus:outline-none focus:ring-2 transition ${errors.name ? 'border-red-500 focus:ring-red-500' :
                                        isDuplicate ? 'border-amber-500 focus:ring-amber-500' :
                                            'border-zinc-700 focus:ring-emerald-500 focus:border-emerald-500'
                                        }`}
                                    placeholder="pl. ABC Nagyker Kft."
                                    autoFocus
                                />
                                {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-zinc-400 mb-1">Kapcsolattartó</label>
                                <input
                                    type="text"
                                    value={formData.contactPerson}
                                    onChange={(e) => handleChange('contactPerson', e.target.value)}
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                                    placeholder="Nagy János"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-zinc-400 mb-1">Telefon</label>
                                <input
                                    type="tel"
                                    value={formData.phone}
                                    onChange={(e) => handleChange('phone', e.target.value)}
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                                    placeholder="+36 30 123 4567"
                                />
                            </div>

                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-zinc-400 mb-1">Email</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => handleChange('email', e.target.value)}
                                    className={`w-full bg-zinc-800 border rounded-lg px-3 py-2.5 text-white focus:outline-none focus:ring-1 transition ${errors.email ? 'border-red-500 focus:ring-red-500' : 'border-zinc-700 focus:ring-emerald-500 focus:border-emerald-500'
                                        }`}
                                    placeholder="info@beszallito.hu"
                                />
                                {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
                            </div>

                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-zinc-400 mb-1">Cím</label>
                                <textarea
                                    value={formData.address}
                                    onChange={(e) => handleChange('address', e.target.value)}
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 resize-none"
                                    rows="2"
                                    placeholder="1234 Budapest, Példa utca 12."
                                />
                            </div>

                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-zinc-400 mb-1">Adószám</label>
                                <input
                                    type="text"
                                    value={formData.taxNumber}
                                    onChange={(e) => handleChange('taxNumber', e.target.value)}
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white font-mono focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                                    placeholder="12345678-2-42"
                                />
                                <p className="text-xs text-zinc-500 mt-1">Formátum: 12345678-2-42</p>
                            </div>
                        </div>
                    </div>

                    {/* Fizetési feltételek */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold text-emerald-400 border-b border-zinc-800 pb-2 flex items-center gap-2">
                            <span>💳</span> Fizetési feltételek
                        </h3>

                        <div>
                            <label className="block text-sm font-medium text-zinc-400 mb-2">Fizetési határidő</label>

                            {/* Preset gombok */}
                            <div className="flex flex-wrap gap-2 mb-3">
                                {paymentPresets.map(preset => (
                                    <button
                                        key={preset.value}
                                        type="button"
                                        onClick={() => handleChange('paymentTerms', preset.value)}
                                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${formData.paymentTerms === preset.value
                                            ? `bg-${preset.color}-500/20 text-${preset.color}-400 border-${preset.color}-500/50 border`
                                            : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 border border-zinc-700'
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
                                    className="w-24 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-center focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                                    min="0"
                                    max="365"
                                />
                                <span className="text-zinc-400">nap</span>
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
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Egyéb */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold text-emerald-400 border-b border-zinc-800 pb-2 flex items-center gap-2">
                            <span>📝</span> Egyéb
                        </h3>

                        <div>
                            <label className="block text-sm font-medium text-zinc-400 mb-1">Megjegyzések</label>
                            <textarea
                                value={formData.notes}
                                onChange={(e) => handleChange('notes', e.target.value)}
                                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 resize-none"
                                rows="3"
                                placeholder="További információk a beszállítóról..."
                            />
                        </div>

                        <div className="flex items-center gap-3 p-3 bg-zinc-800/50 rounded-lg">
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.isActive}
                                    onChange={(e) => handleChange('isActive', e.target.checked)}
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-emerald-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                            </label>
                            <div>
                                <span className="text-sm font-medium text-zinc-200">Aktív beszállító</span>
                                <p className="text-xs text-zinc-500">Inaktív beszállítók nem jelennek meg a választólistákon</p>
                            </div>
                        </div>
                    </div>
                </form>

                {/* Footer Buttons */}
                <div className="border-t border-zinc-800 px-6 py-4 flex gap-3 bg-zinc-900/95">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold transition"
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
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">🔍</span>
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

// 🧾 BEJÖVŐ SZÁMLA (KÉSZLET BEVÉTELEZÉS) MODAL

// 🧾 ADVANCED STOCK RECEIPT MODAL (3-PANE LAYOUT)
function AdvancedStockReceiptModal({ invoice, onClose, onSave, suppliers, products, setProducts, invoices = [] }) {
    // --- STATE ---
    const [formData, setFormData] = React.useState(invoice ? { ...invoice } : {
        invoiceNumber: "",
        supplierId: "",
        invoiceDate: new Date().toISOString().split('T')[0],
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        stockDate: new Date().toISOString().split('T')[0],
        items: [],
        status: "pending",
        amount: 0
    });

    // Left Panel: Product List
    const [productSearch, setProductSearch] = React.useState("");
    const [selectedProduct, setSelectedProduct] = React.useState(null);

    // Right Panel: Item Editor
    const [editingItem, setEditingItem] = React.useState(null); // { ...item, isNew: bool }

    // Constants
    const units = [
        { value: "db", label: "db" }, { value: "kg", label: "kg" }, { value: "l", label: "liter" },
        { value: "m", label: "méter" }, { value: "m2", label: "m²" }, { value: "csomag", label: "csomag" },
        { value: "karton", label: "karton" }
    ];

    // Derived
    const filteredProducts = React.useMemo(() => {
        if (!productSearch) return products.slice(0, 50);
        const lower = productSearch.toLowerCase();
        return products.filter(p =>
            p.name.toLowerCase().includes(lower) ||
            (p.sku && p.sku.toLowerCase().includes(lower)) ||
            (p.barcode && p.barcode.includes(lower))
        ).slice(0, 50);
    }, [products, productSearch]);

    const totals = React.useMemo(() => {
        return formData.items.reduce((acc, item) => {
            acc.net += (item.quantity * item.unitPrice);
            acc.gross += item.totalPrice;
            acc.tax += (item.totalPrice - (item.quantity * item.unitPrice));
            return acc;
        }, { net: 0, tax: 0, gross: 0 });
    }, [formData.items]);

    // --- HANDLERS ---

    // 1. Select Product from Left (Create New Item Draft)
    const handleProductSelect = (product) => {
        setSelectedProduct(product);
        // Pre-fill editor with new item
        setEditingItem({
            id: `item_${Date.now()}`,
            productId: product.id,
            code: product.sku || product.barcode || 'N/A',
            name: product.name,
            unit: product.unit || 'db',
            quantity: 1,
            unitPrice: product.costPrice || 0,
            taxRate: 27, // Default
            discountPercent: 0,
            expiryDate: "", // Added Expiration Date
            grossPrice: (product.costPrice || 0) * 1.27, // Explicit Gross Price
            totalPrice: (product.costPrice || 0) * 1.27, // Approx gross
            isNew: true
        });
    };

    // 2. Select Item from Grid (Edit Existing)
    const handleGridItemClick = (item, index) => {
        setSelectedProduct(products.find(p => p.id === item.productId));
        setEditingItem({ ...item, index, isNew: false });
    };

    // 3. Save Item (Right Panel -> Grid)
    const handleSaveItem = () => {
        if (!editingItem) return;

        // Calculate precise totals
        const qty = parseFloat(editingItem.quantity) || 0;
        const netPr = parseFloat(editingItem.unitPrice) || 0;
        const tax = parseFloat(editingItem.taxRate) || 0;
        const disc = parseFloat(editingItem.discountPercent) || 0;

        const netTotal = qty * netPr;
        const discountedNet = netTotal * (1 - disc / 100);
        const grossTotal = discountedNet * (1 + tax / 100);

        const finalItem = {
            ...editingItem,
            quantity: qty,
            unitPrice: netPr,
            taxRate: tax,
            discountPercent: disc,
            totalPrice: grossTotal
            // isNew removed
        };
        delete finalItem.isNew;
        delete finalItem.index;

        const newItems = [...formData.items];
        if (editingItem.isNew) {
            newItems.push(finalItem);
        } else {
            newItems[editingItem.index] = finalItem;
        }

        setFormData({ ...formData, items: newItems, amount: totals.gross + grossTotal /* approx update, real calc in memo */ });
        setEditingItem(null); // Clear editor logic? or keep open? User request implies continuous editing.
        // Let's keep editor open but switch to "New" mode? No, better clear to signal save.
        setEditingItem(null);
        setSelectedProduct(null);
    };

    const handleDeleteItem = () => {
        if (!editingItem || editingItem.isNew) return;
        const newItems = [...formData.items];
        newItems.splice(editingItem.index, 1);
        setFormData({ ...formData, items: newItems });
        setEditingItem(null);
    };

    const handleSubmit = () => {
        onSave({
            ...formData,
            amount: totals.gross
        });
    };

    // --- RENDER ---
    return (
        <div className="fixed inset-0 z-[100] bg-zinc-950 flex flex-col font-sans text-zinc-100 animate-fade-in">
            {/* 1. HEADER */}
            <div className="h-16 border-b border-zinc-800 bg-zinc-900 flex items-center justify-between px-4 shrink-0">
                <div className="flex items-center gap-6">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <span className="text-2xl">📦</span> {invoice ? "Számla szerkesztése" : "Bevételezés"}
                    </h2>
                    {/* Header Fields */}
                    <div className="flex gap-2 items-center">
                        <div className="flex flex-col">
                            <label className="text-[10px] text-zinc-500 uppercase font-bold">Szám</label>
                            <input type="text" value={formData.invoiceNumber} onChange={e => setFormData({ ...formData, invoiceNumber: e.target.value })} className="bg-zinc-800 border-none rounded px-2 py-1 text-sm w-32 focus:ring-1 focus:ring-red-500" placeholder="2024/..." />
                        </div>
                        <div className="flex flex-col">
                            <label className="text-[10px] text-zinc-500 uppercase font-bold">Beszállító</label>
                            <select value={formData.supplierId} onChange={e => setFormData({ ...formData, supplierId: e.target.value })} className="bg-zinc-800 border-none rounded px-2 py-1 text-sm w-48 focus:ring-1 focus:ring-red-500">
                                <option value="">Válassz...</option>
                                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>
                        <div className="flex flex-col">
                            <label className="text-[10px] text-zinc-500 uppercase font-bold">Dátum</label>
                            <input type="date" value={formData.invoiceDate} onChange={e => setFormData({ ...formData, invoiceDate: e.target.value })} className="bg-zinc-800 border-none rounded px-2 py-1 text-sm w-32" />
                        </div>
                        <div className="flex flex-col">
                            <label className="text-[10px] text-zinc-500 uppercase font-bold">Készlet Dátum</label>
                            <input type="date" value={formData.stockDate} onChange={e => setFormData({ ...formData, stockDate: e.target.value })} className="bg-zinc-800 border-none rounded px-2 py-1 text-sm w-32" />
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <div className="text-right mr-4">
                        <div className="text-[10px] text-zinc-500 uppercase font-bold">Összesen (Bruttó)</div>
                        <div className="text-xl font-mono text-emerald-400 font-bold">{totals.gross.toLocaleString()} Ft</div>
                    </div>
                    <button onClick={handleSubmit} className="px-6 py-2 bg-red-700 hover:bg-red-600 text-white font-bold rounded shadow-lg shadow-red-900/20 transition-all flex items-center gap-2">
                        💾 Mentés
                    </button>
                    <button onClick={onClose} className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold rounded transition-all">
                        Bezárás
                    </button>
                </div>
            </div>

            {/* 2. BODY - 3 COLUMNS */}
            <div className="flex flex-1 overflow-hidden">
                {/* LEFT: PRODUCTS */}
                <div className="w-1/4 min-w-[300px] border-r border-zinc-800 flex flex-col bg-zinc-900/50">
                    <div className="p-3 border-b border-zinc-800">
                        <div className="relative">
                            <span className="absolute left-3 top-2.5 text-zinc-500">🔍</span>
                            <input
                                type="text"
                                placeholder="Termék keresése..."
                                value={productSearch}
                                onChange={e => setProductSearch(e.target.value)}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-sm focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none transition-all"
                                autoFocus
                            />
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto custom-scrollbar">
                        {filteredProducts.map(p => (
                            <div
                                key={p.id}
                                onClick={() => handleProductSelect(p)}
                                className={`px-4 py-3 border-b border-zinc-800/50 cursor-pointer hover:bg-zinc-800/50 transition-colors ${selectedProduct?.id === p.id ? 'bg-red-900/20 border-l-4 border-l-red-500' : 'border-l-4 border-l-transparent'}`}
                            >
                                <div className="font-bold text-sm text-zinc-200">{p.name}</div>
                                <div className="flex justify-between mt-1">
                                    <span className="text-xs text-zinc-500 font-mono">{p.sku || p.barcode}</span>
                                    <span className="text-xs text-zinc-400 bg-zinc-800 px-1.5 rounded">{p.stock || 0} {p.unit}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* CENTER: GRID */}
                <div className="flex-1 flex flex-col bg-zinc-950">
                    <div className="flex-1 overflow-auto">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-zinc-900 sticky top-0 z-10 shadow-sm">
                                <tr className="text-xs text-zinc-500 uppercase tracking-wider">
                                    <th className="px-4 py-3 font-semibold border-b border-zinc-800">Kód</th>
                                    <th className="px-4 py-3 font-semibold border-b border-zinc-800">Név</th>
                                    <th className="px-4 py-3 font-semibold border-b border-zinc-800 text-right">Menny.</th>
                                    <th className="px-4 py-3 font-semibold border-b border-zinc-800 text-right">Egységár</th>
                                    <th className="px-4 py-3 font-semibold border-b border-zinc-800 text-right">Áfa %</th>
                                    <th className="px-4 py-3 font-semibold border-b border-zinc-800 text-right">Net. Össz</th>
                                    <th className="px-4 py-3 font-semibold border-b border-zinc-800 text-right">Br. Össz</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-900">
                                {formData.items.map((item, idx) => (
                                    <tr
                                        key={idx}
                                        onClick={() => handleGridItemClick(item, idx)}
                                        className={`group cursor-pointer hover:bg-zinc-900/80 transition-colors text-sm ${editingItem?.index === idx && !editingItem?.isNew ? 'bg-zinc-800' : ''}`}
                                    >
                                        <td className="px-4 py-2 font-mono text-zinc-400">{item.code}</td>
                                        <td className="px-4 py-2 font-medium text-zinc-200">{item.name}</td>
                                        <td className="px-4 py-2 text-right text-zinc-300">{item.quantity} {item.unit}</td>
                                        <td className="px-4 py-2 text-right text-zinc-400">{(item.unitPrice || 0).toLocaleString()}</td>
                                        <td className="px-4 py-2 text-right text-zinc-500">{item.taxRate}%</td>
                                        <td className="px-4 py-2 text-right text-zinc-400">{((item.quantity * item.unitPrice) || 0).toLocaleString()}</td>
                                        <td className="px-4 py-2 text-right font-bold text-emerald-400">{(item.totalPrice || 0).toLocaleString()}</td>
                                    </tr>
                                ))}
                                {formData.items.length === 0 && (
                                    <tr>
                                        <td colSpan="7" className="text-center py-20 text-zinc-600">
                                            <div className="text-4xl mb-2">⬅️</div>
                                            <div>Válassz terméket a bal oldali listából</div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    {/* Grid Footer */}
                    <div className="h-12 bg-zinc-900 border-t border-zinc-800 flex items-center justify-between px-4 text-sm">
                        <span className="text-zinc-500">{formData.items.length} tétel</span>
                        <div className="flex gap-4">
                            <span className="text-zinc-400">Nettó: <span className="text-white font-mono">{totals.net.toLocaleString()}</span></span>
                            <span className="text-zinc-400">Áfa: <span className="text-white font-mono">{totals.tax.toLocaleString()}</span></span>
                            <span className="text-emerald-500 font-bold">Bruttó: <span className="font-mono">{totals.gross.toLocaleString()} Ft</span></span>
                        </div>
                    </div>
                </div>

                {/* RIGHT: EDITOR */}
                <div className="w-1/3 min-w-[350px] max-w-[400px] border-l border-zinc-800 bg-zinc-900 flex flex-col p-6 shadow-xl">
                    {editingItem ? (
                        <>
                            {/* Header */}
                            <div className="mb-6 pb-4 border-b border-zinc-800">
                                <h3 className="text-xl font-bold text-white mb-1">{editingItem.name}</h3>
                                <div className="text-sm text-zinc-500 font-mono">{editingItem.code || "Cikkszám nélkül"}</div>
                            </div>

                            {/* Form */}
                            <div className="space-y-4 flex-1 overflow-y-auto pr-2 custom-scrollbar">
                                {/* Row 1: Quantity + Unit */}
                                <div className="flex gap-4">
                                    <div className="w-2/3 space-y-1">
                                        <label className="text-xs text-zinc-500 uppercase font-bold">Mennyiség</label>
                                        <input
                                            type="number"
                                            value={editingItem.quantity}
                                            onChange={e => setEditingItem({ ...editingItem, quantity: e.target.value })}
                                            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2.5 text-white font-bold text-lg focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none"
                                            onFocus={e => e.target.select()}
                                            autoFocus
                                        />
                                    </div>
                                    <div className="w-1/3 space-y-1">
                                        <label className="text-xs text-zinc-500 uppercase font-bold">Egység</label>
                                        <select
                                            value={editingItem.unit}
                                            onChange={e => setEditingItem({ ...editingItem, unit: e.target.value })}
                                            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-3 text-white focus:border-red-500 outline-none appearance-none"
                                        >
                                            {units.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
                                        </select>
                                    </div>
                                </div>

                                {/* Row 2: Net Price */}
                                <div className="space-y-1">
                                    <label className="text-xs text-zinc-500 uppercase font-bold">Nettó Egységár</label>
                                    <input
                                        type="number"
                                        value={editingItem.unitPrice}
                                        onChange={e => {
                                            const val = e.target.value;
                                            const net = parseFloat(val);
                                            // Update Net (raw)
                                            let newGross = editingItem.grossPrice;
                                            if (!isNaN(net)) {
                                                const tax = 1 + (parseFloat(editingItem.taxRate) || 0) / 100;
                                                newGross = (net * tax).toFixed(2);
                                            }
                                            setEditingItem({
                                                ...editingItem,
                                                unitPrice: val,
                                                grossPrice: !isNaN(net) ? newGross : editingItem.grossPrice
                                            });
                                        }}
                                        className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2.5 text-white font-mono text-lg focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none"
                                    />
                                </div>

                                {/* Row 2b: Gross Price (Reverse Calc) */}
                                <div className="space-y-1">
                                    <label className="text-xs text-zinc-500 uppercase font-bold">Bruttó Egységár</label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            value={editingItem.grossPrice || ""}
                                            onChange={e => {
                                                const val = e.target.value;
                                                const gross = parseFloat(val);

                                                // Update Gross (raw)
                                                let newNet = editingItem.unitPrice;
                                                if (!isNaN(gross)) {
                                                    const tax = 1 + (parseFloat(editingItem.taxRate) || 0) / 100;
                                                    newNet = (gross / tax).toFixed(4); // Keep precision for calc
                                                }

                                                setEditingItem({
                                                    ...editingItem,
                                                    grossPrice: val,
                                                    unitPrice: !isNaN(gross) ? newNet : editingItem.unitPrice
                                                });
                                            }}
                                            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2.5 text-emerald-400 font-mono text-lg focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
                                        />
                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 text-sm">Ft</span>
                                    </div>
                                </div>

                                {/* Row 3: Tax + Discount */}
                                <div className="flex gap-4">
                                    <div className="w-1/2 space-y-1">
                                        <label className="text-xs text-zinc-500 uppercase font-bold">Áfa %</label>
                                        <select
                                            value={editingItem.taxRate}
                                            onChange={e => setEditingItem({ ...editingItem, taxRate: e.target.value })}
                                            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2.5 text-white focus:border-red-500 outline-none"
                                        >
                                            {[0, 5, 27].map(r => <option key={r} value={r}>{r}%</option>)}
                                        </select>
                                    </div>
                                    <div className="w-1/2 space-y-1">
                                        <label className="text-xs text-zinc-500 uppercase font-bold">Kedvezmény %</label>
                                        <input
                                            type="number"
                                            value={editingItem.discountPercent}
                                            onChange={e => setEditingItem({ ...editingItem, discountPercent: e.target.value })}
                                            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2.5 text-white focus:border-red-500 outline-none"
                                        />
                                    </div>
                                </div>

                                {/* Calculated Totals Display */}
                                <div className="mt-8 pt-4 border-t border-zinc-800 space-y-2">
                                    <div className="flex justify-between items-center">
                                        <span className="text-zinc-400">Nettó összesen:</span>
                                        <span className="text-zinc-200 font-mono text-lg">
                                            {((parseFloat(editingItem.quantity) || 0) * (parseFloat(editingItem.unitPrice) || 0) * (1 - (parseFloat(editingItem.discountPercent) || 0) / 100)).toLocaleString('hu-HU', { maximumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-emerald-500 font-bold text-lg">Bruttó összesen:</span>
                                        <span className="text-emerald-400 font-bold font-mono text-xl">
                                            {(((parseFloat(editingItem.quantity) || 0) * (parseFloat(editingItem.unitPrice) || 0) * (1 - (parseFloat(editingItem.discountPercent) || 0) / 100)) * (1 + (parseFloat(editingItem.taxRate) || 0) / 100)).toLocaleString('hu-HU', { maximumFractionDigits: 2 })} Ft
                                        </span>
                                    </div>
                                </div>

                                {/* Expiration Date - New! */}
                                <div className="mt-6 pt-4 border-t border-zinc-800 space-y-1">
                                    <label className="text-xs text-zinc-500 uppercase font-bold">Lejárati dátum</label>
                                    <input
                                        type="date"
                                        value={editingItem.expiryDate || ""}
                                        onChange={e => setEditingItem({ ...editingItem, expiryDate: e.target.value })}
                                        className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-300 focus:border-red-500 outline-none"
                                    />
                                </div>
                            </div>

                            {/* Footer Buttons */}
                            <div className="pt-6 mt-4 border-t border-zinc-800 flex gap-3">
                                {!editingItem.isNew && (
                                    <button
                                        onClick={handleDeleteItem}
                                        className="p-3 bg-zinc-800 hover:bg-red-900/30 text-zinc-400 hover:text-red-400 rounded-xl transition"
                                        title="Törlés"
                                    >
                                        🗑️
                                    </button>
                                )}
                                <button
                                    onClick={() => setEditingItem(null)}
                                    className="flex-1 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold rounded-xl transition"
                                >
                                    Mégse
                                </button>
                                <button
                                    onClick={handleSaveItem}
                                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition flex items-center justify-center gap-2"
                                >
                                    ✅ {editingItem.isNew ? "Hozzáad" : "Frissít"}
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-zinc-600 gap-4">
                            <div className="text-6xl text-zinc-800">✏️</div>
                            <div className="text-center">
                                <div className="font-bold text-zinc-500">Nincs kiválasztott tétel</div>
                                <div className="text-sm">Válassz a listából vagy a táblázatból</div>
                            </div>
                        </div>
                    )}
                </div>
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
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => { setEditingInvoice(null); setShowModal(true); }}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-bold flex items-center gap-2 transition-colors"
                    >
                        <span>➕</span> Termékek bevételezése
                    </button>
                    <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-lg transition text-zinc-400 hover:text-white">
                        ✕ Bezárás
                    </button>
                </div>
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
                <AdvancedStockReceiptModal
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


// 👤 VÁSÁRLÓ MODAL
function CustomerModal({ customer, onClose, onSave, existingCustomers = [] }) {
    const [formData, setFormData] = React.useState({
        name: customer?.name || "",
        companyName: customer?.companyName || "",
        phone: customer?.phone || "",
        email: customer?.email || "",
        zip: customer?.zip || "",
        city: customer?.city || "",
        address: customer?.address || "",
        taxNumber: customer?.taxNumber || "",
        loyaltyPoints: customer?.loyaltyPoints || 0,
        discount: customer?.discount || 0,
        birthday: customer?.birthday || "",
        notes: customer?.notes || "",
        isVip: customer?.isVip ?? false,
        isActive: customer?.isActive ?? true
    });
    const [errors, setErrors] = React.useState({});

    const validate = () => {
        const newErrors = {};
        if (!formData.name.trim()) newErrors.name = "A név megadása kötelező";
        if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = "Érvénytelen email cím";
        }
        if (formData.discount < 0 || formData.discount > 100) {
            newErrors.discount = "A kedvezmény 0-100 között lehet";
        }
        if (formData.loyaltyPoints < 0) {
            newErrors.loyaltyPoints = "A pontok nem lehetnek negatívak";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!validate()) return;

        const now = Date.now();
        const customerData = {
            ...formData,
            id: customer?.id || `customer_${now}_${Math.random().toString(36).substr(2, 9)}`,
            createdAt: customer?.createdAt || now,
            updatedAt: now,
            totalPurchases: customer?.totalPurchases || 0,
            purchaseCount: customer?.purchaseCount || 0,
            lastPurchaseAt: customer?.lastPurchaseAt || null
        };
        onSave(customerData);
    };

    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
    };

    return (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
            <div className="bg-zinc-900 rounded-2xl border border-zinc-700 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="sticky top-0 bg-zinc-900 border-b border-zinc-800 p-6 flex justify-between items-center z-10">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <span className="text-3xl">👤</span>
                        {customer ? "Vásárló szerkesztése" : "Új vásárló"}
                    </h2>
                    <button onClick={onClose} className="text-zinc-400 hover:text-white text-3xl">&times;</button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {/* Alapadatok */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-zinc-400 mb-2">Név *</label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => handleChange("name", e.target.value)}
                                className={`w-full px-4 py-3 rounded-xl bg-zinc-800 border ${errors.name ? 'border-red-500' : 'border-zinc-700'} text-white focus:outline-none focus:border-emerald-500`}
                                placeholder="Vásárló neve"
                            />
                            {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-zinc-400 mb-2">Cégnév</label>
                            <input
                                type="text"
                                value={formData.companyName}
                                onChange={(e) => handleChange("companyName", e.target.value)}
                                className="w-full px-4 py-3 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-emerald-500"
                                placeholder="Cég neve (opcionális)"
                            />
                        </div>
                    </div>

                    {/* Elérhetőségek */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-zinc-400 mb-2">Telefonszám</label>
                            <input
                                type="tel"
                                value={formData.phone}
                                onChange={(e) => handleChange("phone", e.target.value)}
                                className="w-full px-4 py-3 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-emerald-500"
                                placeholder="+36 20 123 4567"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-zinc-400 mb-2">Email</label>
                            <input
                                type="email"
                                value={formData.email}
                                onChange={(e) => handleChange("email", e.target.value)}
                                className={`w-full px-4 py-3 rounded-xl bg-zinc-800 border ${errors.email ? 'border-red-500' : 'border-zinc-700'} text-white focus:outline-none focus:border-emerald-500`}
                                placeholder="pelda@email.hu"
                            />
                            {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
                        </div>
                    </div>

                    {/* Cím és adószám */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-zinc-400 mb-2">Cím</label>
                            <div className="grid grid-cols-2 gap-2 mb-2">
                                <input
                                    type="text"
                                    value={formData.zip}
                                    onChange={(e) => handleChange("zip", e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-emerald-500"
                                    placeholder="Irsz."
                                />
                                <input
                                    type="text"
                                    value={formData.city}
                                    onChange={(e) => handleChange("city", e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-emerald-500"
                                    placeholder="Település"
                                />
                            </div>
                            <input
                                type="text"
                                value={formData.address}
                                onChange={(e) => handleChange("address", e.target.value)}
                                className="w-full px-4 py-3 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-emerald-500"
                                placeholder="Utca, Házszám"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-zinc-400 mb-2">Adószám</label>
                            <input
                                type="text"
                                value={formData.taxNumber}
                                onChange={(e) => handleChange("taxNumber", e.target.value)}
                                className="w-full px-4 py-3 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-emerald-500"
                                placeholder="12345678-1-23 (számlázáshoz)"
                            />
                        </div>
                    </div>

                    {/* Hűségprogram és kedvezmény */}
                    <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-xl p-4">
                        <h3 className="text-lg font-bold text-purple-400 mb-4 flex items-center gap-2">
                            <span>⭐</span> Hűségprogram és kedvezmény
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-semibold text-zinc-400 mb-2">Hűségpontok</label>
                                <input
                                    type="number"
                                    min="0"
                                    value={formData.loyaltyPoints}
                                    onChange={(e) => handleChange("loyaltyPoints", parseInt(e.target.value) || 0)}
                                    className={`w-full px-4 py-3 rounded-xl bg-zinc-800 border ${errors.loyaltyPoints ? 'border-red-500' : 'border-zinc-700'} text-white focus:outline-none focus:border-emerald-500`}
                                />
                                {errors.loyaltyPoints && <p className="text-red-400 text-xs mt-1">{errors.loyaltyPoints}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-zinc-400 mb-2">Kedvezmény (%)</label>
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={formData.discount}
                                    onChange={(e) => handleChange("discount", parseFloat(e.target.value) || 0)}
                                    className={`w-full px-4 py-3 rounded-xl bg-zinc-800 border ${errors.discount ? 'border-red-500' : 'border-zinc-700'} text-white focus:outline-none focus:border-emerald-500`}
                                />
                                {errors.discount && <p className="text-red-400 text-xs mt-1">{errors.discount}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-zinc-400 mb-2">Születésnap</label>
                                <input
                                    type="date"
                                    value={formData.birthday}
                                    onChange={(e) => handleChange("birthday", e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-emerald-500"
                                />
                            </div>
                        </div>
                    </div>

                    {/* VIP státusz */}
                    <div className="flex items-center gap-4 p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl">
                        <label className="flex items-center gap-3 cursor-pointer flex-1">
                            <input
                                type="checkbox"
                                checked={formData.isVip}
                                onChange={(e) => handleChange("isVip", e.target.checked)}
                                className="w-5 h-5 rounded border-zinc-600 text-amber-500 focus:ring-amber-500"
                            />
                            <span className="text-amber-400 font-bold text-lg flex items-center gap-2">
                                <span>👑</span> VIP Vásárló
                            </span>
                        </label>
                        <span className="text-amber-400/70 text-sm">Kiemelt kezelés, különleges ajánlatok</span>
                    </div>

                    {/* Aktív státusz */}
                    <div className="flex items-center gap-4 p-4 bg-zinc-800 rounded-xl">
                        <label className="flex items-center gap-3 cursor-pointer flex-1">
                            <input
                                type="checkbox"
                                checked={formData.isActive}
                                onChange={(e) => handleChange("isActive", e.target.checked)}
                                className="w-5 h-5 rounded border-zinc-600 text-emerald-500 focus:ring-emerald-500"
                            />
                            <span className="text-zinc-300 font-semibold">Aktív vásárló</span>
                        </label>
                    </div>

                    {/* Megjegyzések */}
                    <div>
                        <label className="block text-sm font-semibold text-zinc-400 mb-2">Megjegyzések</label>
                        <textarea
                            value={formData.notes}
                            onChange={(e) => handleChange("notes", e.target.value)}
                            rows="3"
                            className="w-full px-4 py-3 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-emerald-500 resize-none"
                            placeholder="Belső megjegyzések a vásárlóról..."
                        />
                    </div>

                    {/* Buttons */}
                    <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-3 rounded-xl bg-zinc-800 text-zinc-300 font-semibold hover:bg-zinc-700 transition"
                        >
                            Mégse
                        </button>
                        <button
                            type="submit"
                            className="px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-500 transition flex items-center gap-2"
                        >
                            <span>💾</span> Mentés
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function CustomerSelectorModal({ isOpen, onClose, customers, setCustomers, selectedCustomer, onSelectCustomer }) {
    const [search, setSearch] = React.useState("");
    const [showQuickAdd, setShowQuickAdd] = React.useState(false);
    const [quickAddData, setQuickAddData] = React.useState({ name: "", phone: "", discount: 0 });

    if (!isOpen) return null;

    // Filter customers by name, phone, address
    const filteredCustomers = (customers || []).filter(c =>
        c.isActive && (
            c.name?.toLowerCase().includes(search.toLowerCase()) ||
            c.phone?.toLowerCase().includes(search.toLowerCase()) ||
            c.address?.toLowerCase().includes(search.toLowerCase())
        )
    );

    // Quick add customer
    const handleQuickAdd = () => {
        if (!quickAddData.name.trim()) return;

        const now = Date.now();
        const newCustomer = {
            id: `customer_${now}_${Math.random().toString(36).substr(2, 9)}`,
            name: quickAddData.name.trim(),
            phone: quickAddData.phone.trim(),
            discount: parseFloat(quickAddData.discount) || 0,
            email: "",
            address: "",
            companyName: "",
            taxNumber: "",
            loyaltyPoints: 0,
            birthday: "",
            notes: "",
            isVip: false,
            isActive: true,
            totalPurchases: 0,
            purchaseCount: 0,
            createdAt: now,
            updatedAt: now,
            lastPurchaseAt: null
        };

        setCustomers(prev => [...prev, newCustomer]);
        onSelectCustomer(newCustomer);
        setQuickAddData({ name: "", phone: "", discount: 0 });
        setShowQuickAdd(false);
        onClose();
    };

    const handleSelect = (customer) => {
        onSelectCustomer(customer);
        onClose();
    };

    const handleRemove = () => {
        onSelectCustomer(null);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
            <div className="bg-zinc-900 rounded-2xl border border-zinc-700 w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden shadow-2xl">
                {/* Header */}
                <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 border-b border-zinc-800 p-5 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <span className="text-2xl">👤</span>
                        Vásárló kiválasztása
                    </h2>
                    <button onClick={onClose} className="text-zinc-400 hover:text-white text-3xl">&times;</button>
                </div>

                {/* Selected customer banner */}
                {selectedCustomer && (
                    <div className="bg-emerald-500/20 border-b border-emerald-500/30 p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            {selectedCustomer.isVip && <span className="text-xl">👑</span>}
                            <div>
                                <div className="font-bold text-emerald-300">{selectedCustomer.name}</div>
                                <div className="text-xs text-emerald-400/70">
                                    {selectedCustomer.discount > 0 && `${selectedCustomer.discount}% kedvezmény`}
                                    {selectedCustomer.phone && ` • ${selectedCustomer.phone}`}
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={handleRemove}
                            className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 text-sm font-semibold transition"
                        >
                            ✕ Eltávolít
                        </button>
                    </div>
                )}

                {/* Search */}
                <div className="p-4 border-b border-zinc-800">
                    <div className="relative">
                        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-zinc-500">
                            <span>🔍</span>
                        </div>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Keresés név, telefon, cím..."
                            className="w-full bg-zinc-800 border border-zinc-700 rounded-xl pl-12 pr-4 py-3 text-zinc-200 focus:outline-none focus:border-emerald-500 transition"
                            autoFocus
                        />
                    </div>
                </div>

                {/* Customer list */}
                <div className="flex-1 overflow-y-auto">
                    {filteredCustomers.length === 0 ? (
                        <div className="p-8 text-center text-zinc-500">
                            {(customers || []).length === 0
                                ? "Még nincsenek vásárlók. Adj hozzá egyet!"
                                : "Nincs találat a keresésre."}
                        </div>
                    ) : (
                        <div className="divide-y divide-zinc-800">
                            {filteredCustomers.slice(0, 20).map(c => (
                                <button
                                    key={c.id}
                                    onClick={() => handleSelect(c)}
                                    className={`w-full text-left p-4 hover:bg-zinc-800/50 transition ${selectedCustomer?.id === c.id ? 'bg-emerald-500/10' : ''
                                        }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            {c.isVip && <span title="VIP">👑</span>}
                                            <span className="font-semibold text-zinc-200">{c.name}</span>
                                            {c.discount > 0 && (
                                                <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">
                                                    {c.discount}%
                                                </span>
                                            )}
                                        </div>
                                        {c.loyaltyPoints > 0 && (
                                            <span className="text-xs text-purple-400">{c.loyaltyPoints} ⭐</span>
                                        )}
                                    </div>
                                    <div className="text-xs text-zinc-500 mt-1">
                                        {[c.phone, c.zip, c.city, c.address].filter(Boolean).join(' • ') || 'Nincs további adat'}
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Quick Add Form */}
                {showQuickAdd ? (
                    <div className="border-t border-zinc-800 p-4 bg-zinc-800/50 space-y-3">
                        <div className="text-sm font-bold text-zinc-300 mb-2">➕ Gyors hozzáadás</div>
                        <input
                            type="text"
                            value={quickAddData.name}
                            onChange={(e) => setQuickAddData(prev => ({ ...prev, name: e.target.value }))}
                            placeholder="Név *"
                            className="w-full px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-emerald-500"
                        />
                        <div className="grid grid-cols-2 gap-3">
                            <input
                                type="tel"
                                value={quickAddData.phone}
                                onChange={(e) => setQuickAddData(prev => ({ ...prev, phone: e.target.value }))}
                                placeholder="Telefon"
                                className="w-full px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-emerald-500"
                            />
                            <div className="relative">
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={quickAddData.discount}
                                    onChange={(e) => setQuickAddData(prev => ({ ...prev, discount: e.target.value }))}
                                    placeholder="Kedv. %"
                                    className="w-full px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-emerald-500 pr-10"
                                />
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500">%</span>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setShowQuickAdd(false)}
                                className="flex-1 py-2.5 rounded-xl bg-zinc-700 text-zinc-300 font-semibold hover:bg-zinc-600 transition"
                            >
                                Mégse
                            </button>
                            <button
                                onClick={handleQuickAdd}
                                disabled={!quickAddData.name.trim()}
                                className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-500 transition disabled:opacity-50"
                            >
                                ✅ Hozzáadás
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="border-t border-zinc-800 p-4 flex gap-3">
                        <button
                            onClick={() => setShowQuickAdd(true)}
                            className="flex-1 py-3 rounded-xl bg-purple-500/20 text-purple-300 font-semibold hover:bg-purple-500/30 transition flex items-center justify-center gap-2"
                        >
                            <span>➕</span> Új vásárló
                        </button>
                        <button
                            onClick={onClose}
                            className="px-6 py-3 rounded-xl bg-zinc-800 text-zinc-300 font-semibold hover:bg-zinc-700 transition"
                        >
                            Bezárás
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

// 👤 VÁSÁRLÓ MENEDZSMENT KOMPONENS
function CustomerManagement({ onClose, customers, setCustomers, loyaltySettings, setLoyaltySettings }) {
    const [search, setSearch] = React.useState("");
    const [statusFilter, setStatusFilter] = React.useState("active");
    const [vipFilter, setVipFilter] = React.useState("all");
    const [sortConfig, setSortConfig] = React.useState({ key: "name", direction: "asc" });
    const [editingCustomer, setEditingCustomer] = React.useState(null);
    const [showModal, setShowModal] = React.useState(false);

    // Pagination
    const [currentPage, setCurrentPage] = React.useState(1);
    const itemsPerPage = 10;

    // Bulk selection
    const [selectedIds, setSelectedIds] = React.useState(new Set());

    // VIP suggestion threshold (50.000 Ft)
    const VIP_THRESHOLD = 50000;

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
        const total = customers.length;
        const active = customers.filter(c => c.isActive).length;
        const inactive = total - active;
        const vip = customers.filter(c => c.isVip).length;
        const totalSpent = customers.reduce((sum, c) => sum + (c.totalPurchases || 0), 0);
        const avgSpent = total > 0 ? Math.round(totalSpent / total) : 0;
        const totalPoints = customers.reduce((sum, c) => sum + (c.loyaltyPoints || 0), 0);
        const vipSuggestions = customers.filter(c => !c.isVip && (c.totalPurchases || 0) >= VIP_THRESHOLD).length;
        return { total, active, inactive, vip, avgSpent, totalPoints, vipSuggestions };
    }, [customers]);

    // Filter & Sort
    const filteredCustomers = React.useMemo(() => {
        let result = [...customers];

        // Status filter
        if (statusFilter === "active") result = result.filter(c => c.isActive);
        else if (statusFilter === "inactive") result = result.filter(c => !c.isActive);

        // VIP filter
        if (vipFilter === "vip") result = result.filter(c => c.isVip);
        else if (vipFilter === "suggest") result = result.filter(c => !c.isVip && (c.totalPurchases || 0) >= VIP_THRESHOLD);

        // Search
        if (search.trim()) {
            const q = search.toLowerCase();
            result = result.filter(c =>
                c.name?.toLowerCase().includes(q) ||
                c.phone?.toLowerCase().includes(q) ||
                c.email?.toLowerCase().includes(q) ||
                c.companyName?.toLowerCase().includes(q)
            );
        }

        // Sort
        result.sort((a, b) => {
            let aVal = a[sortConfig.key];
            let bVal = b[sortConfig.key];
            if (typeof aVal === 'string') aVal = aVal.toLowerCase();
            if (typeof bVal === 'string') bVal = bVal.toLowerCase();
            if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
            if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
            return 0;
        });

        return result;
    }, [customers, statusFilter, vipFilter, search, sortConfig]);

    // Pagination
    const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage);
    const currentCustomers = filteredCustomers.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    // CRUD Operations
    const handleSave = (customerData) => {
        if (editingCustomer) {
            setCustomers(customers.map(c => c.id === customerData.id ? customerData : c));
        } else {
            setCustomers([...customers, customerData]);
        }
        setShowModal(false);
        setEditingCustomer(null);
    };

    const handleEdit = (customer) => {
        setEditingCustomer(customer);
        setShowModal(true);
    };

    const handleDelete = (id) => {
        if (confirm("Biztosan törölni szeretnéd ezt a vásárlót?")) {
            setCustomers(customers.filter(c => c.id !== id));
            setSelectedIds(prev => {
                const newSet = new Set(prev);
                newSet.delete(id);
                return newSet;
            });
        }
    };

    const handleDeleteAll = () => {
        if (customers.length === 0) return;
        if (confirm("⚠️ FIGYELEM!\n\nBiztosan törölni szeretnéd az ÖSSZES vásárlót?\nEz a művelet nem vonható vissza!")) {
            if (confirm("Még egyszer: Tényleg törölni akarod a teljes adatbázist?")) {
                setCustomers([]);
                setSelectedIds(new Set());
            }
        }
    };

    const handleToggleActive = (id) => {
        setCustomers(customers.map(c =>
            c.id === id ? { ...c, isActive: !c.isActive, updatedAt: Date.now() } : c
        ));
    };

    const handleToggleVip = (id) => {
        setCustomers(customers.map(c =>
            c.id === id ? { ...c, isVip: !c.isVip, updatedAt: Date.now() } : c
        ));
    };

    const handleAddNew = () => {
        setEditingCustomer(null);
        setShowModal(true);
    };

    // Format currency (local helper)
    const formatHufLocal = (amount) => {
        return new Intl.NumberFormat('hu-HU').format(amount || 0) + ' Ft';
    };

    // 📤 EXPORT
    const handleExportCSV = () => {
        const headers = ["name", "companyName", "phone", "email", "address", "taxNumber", "loyaltyPoints", "discount", "totalPurchases", "isVip", "isActive", "notes"];
        const csvContent = [
            headers.join(";"),
            ...filteredCustomers.map(c => headers.map(h => {
                let val = c[h] ?? "";
                if (typeof val === 'string') val = `"${val.replace(/"/g, '""')}"`;
                if (typeof val === 'boolean') val = val ? "Igen" : "Nem";
                return val;
            }).join(";"))
        ].join("\n");

        const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `vasarlok_export_${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
    };

    // 📥 IMPORT
    const handleImportCSV = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const text = evt.target.result;
                const lines = text.split("\n").filter(l => l.trim());
                if (lines.length === 0) return;

                const firstLine = lines[0];
                const delimiter = firstLine.includes(";") ? ";" : ",";

                const parseLine = (line) => {
                    const values = [];
                    let current = '';
                    let inQuote = false;
                    for (let i = 0; i < line.length; i++) {
                        const char = line[i];
                        if (char === '"') {
                            inQuote = !inQuote;
                        } else if (char === delimiter && !inQuote) {
                            values.push(current.replace(/^"|"$/g, '').replace(/""/g, '"').trim());
                            current = '';
                        } else {
                            current += char;
                        }
                    }
                    values.push(current.replace(/^"|"$/g, '').replace(/""/g, '"').trim());
                    return values;
                };

                // Remove BOM from first line just in case
                const cleanFirstLine = firstLine.replace(/^\uFEFF/, '');
                const rawHeaders = parseLine(cleanFirstLine);
                const headers = rawHeaders.map(h => h.trim().toLowerCase());

                console.log('Detected CSV Headers:', headers);

                const getVal = (values, ...possibleNames) => {
                    for (const name of possibleNames) {
                        const target = name.toLowerCase();
                        let idx = headers.indexOf(target);
                        if (idx !== -1 && values[idx] !== undefined) return values[idx];

                        // Robust match for headers with extra quotes
                        idx = headers.findIndex(h => h.replace(/"/g, '') === target);
                        if (idx !== -1 && values[idx] !== undefined) return values[idx];
                    }
                    return undefined;
                };

                const parseNum = (val) => {
                    if (!val) return 0;
                    return parseFloat(String(val).replace(',', '.').replace(/[^\d.-]/g, '')) || 0;
                };

                const parseBool = (val) => {
                    if (!val) return false;
                    const v = String(val).toLowerCase().trim();
                    return v === 'igen' || v === 'true' || v === '1' || v === 'yes';
                };

                const newCustomers = lines.slice(1).map(line => {
                    const values = parseLine(line);
                    // Skip empty lines or lines with mismatching columns
                    if (values.length < 1) return null;

                    const now = Date.now();
                    const name = getVal(values, 'name', 'név', 'nev', 'partner neve') || 'Névtelen';

                    // Skip invalid customers
                    if (name === 'Névtelen' && !values.some(v => v)) return null;

                    return {
                        id: `customer_${now}_${Math.random().toString(36).substr(2, 9)}`,
                        name: name,
                        companyName: getVal(values, 'companyname', 'company', 'cégnév', 'cegnev', 'cég', 'partner neve') || '',
                        phone: getVal(values, 'phone', 'telefon', 'telefonszám', 'tel') || '',
                        email: getVal(values, 'email', 'e-mail', 'emailcím', 'email cím') || '',
                        zip: getVal(values, 'zip', 'irsz', 'irányítószám', 'postal code') || '',
                        city: getVal(values, 'city', 'város', 'varos', 'település', 'town') || '',
                        address: getVal(values, 'address', 'cím', 'cim', 'lakcím', 'utca és házszám', 'utca') || '',
                        taxNumber: getVal(values, 'taxnumber', 'adószám', 'adoszam', 'tax') || '',
                        loyaltyPoints: parseNum(getVal(values, 'loyaltypoints', 'hűségpontok', 'husegpontok', 'pontok', 'points')),
                        discount: parseNum(getVal(values, 'discount', 'kedvezmény', 'kedvezmeny')),
                        birthday: getVal(values, 'birthday', 'születésnap', 'szuletesnap') || '',
                        notes: getVal(values, 'notes', 'megjegyzés', 'megjegyzes', 'note') || '',
                        isVip: parseBool(getVal(values, 'isvip', 'vip')),
                        isActive: parseBool(getVal(values, 'isactive', 'aktív', 'aktiv', 'active')) ?? true,
                        totalPurchases: parseNum(getVal(values, 'totalpurchases', 'összes költés', 'osszes koltes', 'költés')),
                        purchaseCount: parseNum(getVal(values, 'purchasecount', 'vásárlások száma', 'vasarlasok')),
                        createdAt: now,
                        updatedAt: now,
                        lastPurchaseAt: null
                    };
                }).filter(c => c !== null && c.name && c.name !== 'Névtelen');

                if (newCustomers.length === 0) {
                    alert(`Hiba: Nem sikerült vásárlókat betölteni!\n\nDetektált oszlopok:\n${headers.join(', ')}\n\nKeresett oszlopok: "name", "név", "partner neve"`);
                    return;
                }

                setCustomers(prev => [...prev, ...newCustomers]);
                alert(`✅ Sikeresen importálva: ${newCustomers.length} vásárló`);
            } catch (err) {
                console.error('Import error:', err);
                alert('Hiba az importálás során: ' + err.message);
            }
        };
        reader.readAsText(file, 'UTF-8');
        e.target.value = '';
    };

    return (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
            <div className="bg-zinc-900 rounded-2xl border border-zinc-700 w-full max-w-7xl max-h-[95vh] flex flex-col overflow-hidden shadow-2xl">
                {/* Header */}
                <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 border-b border-zinc-800 p-6 flex justify-between items-center">
                    <h2 className="text-3xl font-bold text-white flex items-center gap-3">
                        <span className="text-4xl">👤</span>
                        Vásárlók kezelése
                        <span className="text-sm font-normal text-zinc-400 ml-2">({stats.total} vásárló)</span>
                    </h2>
                    <button onClick={onClose} className="text-zinc-400 hover:text-white text-4xl font-light">&times;</button>
                </div>

                {/* Statistics Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 p-4 bg-zinc-800/50">
                    <div className="bg-zinc-800 rounded-xl p-3 text-center border border-zinc-700">
                        <div className="text-2xl font-bold text-white">{stats.total}</div>
                        <div className="text-xs text-zinc-400">Összes</div>
                    </div>
                    <div className="bg-emerald-500/20 rounded-xl p-3 text-center border border-emerald-500/30">
                        <div className="text-2xl font-bold text-emerald-400">{stats.active}</div>
                        <div className="text-xs text-emerald-400/70">Aktív</div>
                    </div>
                    <div className="bg-zinc-700/50 rounded-xl p-3 text-center border border-zinc-600">
                        <div className="text-2xl font-bold text-zinc-400">{stats.inactive}</div>
                        <div className="text-xs text-zinc-500">Inaktív</div>
                    </div>
                    <div className="bg-amber-500/20 rounded-xl p-3 text-center border border-amber-500/30">
                        <div className="text-2xl font-bold text-amber-400">{stats.vip}</div>
                        <div className="text-xs text-amber-400/70">VIP 👑</div>
                    </div>
                    <div className="bg-purple-500/20 rounded-xl p-3 text-center border border-purple-500/30">
                        <div className="text-2xl font-bold text-purple-400">{stats.totalPoints}</div>
                        <div className="text-xs text-purple-400/70">Pontok ⭐</div>
                    </div>
                    <div className="bg-cyan-500/20 rounded-xl p-3 text-center border border-cyan-500/30">
                        <div className="text-xl font-bold text-cyan-400">{formatHufLocal(stats.avgSpent)}</div>
                        <div className="text-xs text-cyan-400/70">Átl. költés</div>
                    </div>
                    {stats.vipSuggestions > 0 && (
                        <div
                            className="bg-gradient-to-r from-amber-500/30 to-orange-500/30 rounded-xl p-3 text-center border border-amber-500/50 cursor-pointer hover:from-amber-500/40 hover:to-orange-500/40 transition"
                            onClick={() => setVipFilter("suggest")}
                        >
                            <div className="text-2xl font-bold text-amber-300">{stats.vipSuggestions}</div>
                            <div className="text-xs text-amber-300/80">VIP jelölt 🔔</div>
                        </div>
                    )}
                </div>

                {/* 🎁 Loyalty Program Settings */}
                <div className="p-4 bg-gradient-to-r from-amber-500/10 to-orange-500/10 border-b border-amber-500/30">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-lg font-bold text-amber-300 flex items-center gap-2">
                            🎁 Hűségprogram beállítások
                        </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-zinc-800/80 rounded-xl p-4 border border-amber-500/30">
                            <label className="block text-sm text-amber-300/80 mb-2">Pontok vásárlás után</label>
                            <div className="flex items-center gap-2">
                                <span className="text-white text-lg">1 pont /</span>
                                <input
                                    type="number"
                                    value={loyaltySettings.pointsPerAmount}
                                    onChange={(e) => setLoyaltySettings(prev => ({
                                        ...prev,
                                        pointsPerAmount: parseInt(e.target.value) || 100
                                    }))}
                                    className="w-24 px-3 py-2 rounded-lg bg-zinc-700 border border-zinc-600 text-white text-center font-bold focus:outline-none focus:border-amber-500"
                                    min="1"
                                />
                                <span className="text-white text-lg">Ft</span>
                            </div>
                            <div className="text-xs text-zinc-400 mt-2">Pl: 1 pont jár minden 100 Ft után</div>
                        </div>
                        <div className="bg-zinc-800/80 rounded-xl p-4 border border-amber-500/30">
                            <label className="block text-sm text-amber-300/80 mb-2">Pont értéke kedvezményre</label>
                            <div className="flex items-center gap-2">
                                <span className="text-white text-lg">1 pont =</span>
                                <input
                                    type="number"
                                    value={loyaltySettings.pointValue}
                                    onChange={(e) => setLoyaltySettings(prev => ({
                                        ...prev,
                                        pointValue: parseFloat(e.target.value) || 1
                                    }))}
                                    className="w-20 px-3 py-2 rounded-lg bg-zinc-700 border border-zinc-600 text-white text-center font-bold focus:outline-none focus:border-amber-500"
                                    min="0.1"
                                    step="0.1"
                                />
                                <span className="text-white text-lg">Ft</span>
                            </div>
                            <div className="text-xs text-zinc-400 mt-2">Pl: 100 pont = 100 Ft kedvezmény</div>
                        </div>
                        <div className="bg-zinc-800/80 rounded-xl p-4 border border-amber-500/30">
                            <label className="block text-sm text-amber-300/80 mb-2">Minimum beváltáshoz</label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="number"
                                    value={loyaltySettings.minRedemption}
                                    onChange={(e) => setLoyaltySettings(prev => ({
                                        ...prev,
                                        minRedemption: parseInt(e.target.value) || 100
                                    }))}
                                    className="w-24 px-3 py-2 rounded-lg bg-zinc-700 border border-zinc-600 text-white text-center font-bold focus:outline-none focus:border-amber-500"
                                    min="0"
                                />
                                <span className="text-white text-lg">pont</span>
                            </div>
                            <div className="text-xs text-zinc-400 mt-2">Legalább ennyi pont kell a beváltáshoz</div>
                        </div>
                    </div>
                </div>

                {/* Toolbar */}
                <div className="p-4 border-b border-zinc-800 flex flex-wrap gap-3">
                    <div className="flex-1 min-w-[200px]">
                        <input
                            type="text"
                            placeholder="🔍 Keresés (név, telefon, email, cég...)"
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                            className="w-full px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-emerald-500"
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                        className="px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none"
                    >
                        <option value="active">Aktív</option>
                        <option value="inactive">Inaktív</option>
                        <option value="all">Összes</option>
                    </select>

                    <select
                        value={vipFilter}
                        onChange={(e) => { setVipFilter(e.target.value); setCurrentPage(1); }}
                        className="px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none"
                    >
                        <option value="all">Mind (VIP is)</option>
                        <option value="vip">Csak VIP 👑</option>
                        <option value="suggest">VIP jelöltek 🔔</option>
                    </select>

                    <button
                        onClick={handleExportCSV}
                        className="px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-300 hover:bg-zinc-700 transition flex items-center gap-2"
                    >
                        <span>📤</span> CSV Export
                    </button>

                    <label className="px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-300 hover:bg-zinc-700 transition flex items-center gap-2 cursor-pointer">
                        <span>📥</span> CSV Import
                        <input type="file" accept=".csv" onChange={handleImportCSV} className="hidden" />
                    </label>

                    {customers.length > 0 && (
                        <button
                            onClick={handleDeleteAll}
                            className="px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 hover:bg-red-500/20 transition flex items-center gap-2 font-semibold"
                            title="Összes törlése"
                        >
                            <span>🗑️</span>
                        </button>
                    )}

                    <button
                        onClick={handleAddNew}
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-500 transition flex items-center gap-2"
                    >
                        <span>➕</span> Új vásárló
                    </button>
                </div>

                {/* Table */}
                <div className="flex-1 overflow-auto">
                    <table className="w-full">
                        <thead className="bg-zinc-800 sticky top-0">
                            <tr>
                                <th className="p-3 text-left text-xs font-bold text-zinc-400 uppercase tracking-wider w-10">
                                    <input
                                        type="checkbox"
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                setSelectedIds(new Set(currentCustomers.map(c => c.id)));
                                            } else {
                                                setSelectedIds(new Set());
                                            }
                                        }}
                                        checked={currentCustomers.length > 0 && currentCustomers.every(c => selectedIds.has(c.id))}
                                        className="rounded"
                                    />
                                </th>
                                <th className="p-3 text-left text-xs font-bold text-zinc-400 uppercase tracking-wider cursor-pointer hover:text-white" onClick={() => requestSort("name")}>
                                    Név {getSortIcon("name")}
                                </th>
                                <th className="p-3 text-left text-xs font-bold text-zinc-400 uppercase tracking-wider cursor-pointer hover:text-white" onClick={() => requestSort("phone")}>
                                    Telefon {getSortIcon("phone")}
                                </th>
                                <th className="p-3 text-left text-xs font-bold text-zinc-400 uppercase tracking-wider cursor-pointer hover:text-white" onClick={() => requestSort("loyaltyPoints")}>
                                    Pontok {getSortIcon("loyaltyPoints")}
                                </th>
                                <th className="p-3 text-left text-xs font-bold text-zinc-400 uppercase tracking-wider cursor-pointer hover:text-white" onClick={() => requestSort("discount")}>
                                    Kedv. {getSortIcon("discount")}
                                </th>
                                <th className="p-3 text-left text-xs font-bold text-zinc-400 uppercase tracking-wider cursor-pointer hover:text-white" onClick={() => requestSort("totalPurchases")}>
                                    Költés {getSortIcon("totalPurchases")}
                                </th>
                                <th className="p-3 text-left text-xs font-bold text-zinc-400 uppercase tracking-wider">Státusz</th>
                                <th className="p-3 text-right text-xs font-bold text-zinc-400 uppercase tracking-wider">Műveletek</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800">
                            {currentCustomers.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="p-8 text-center text-zinc-500">
                                        {customers.length === 0 ? (
                                            <div className="space-y-2">
                                                <div className="text-4xl">👤</div>
                                                <div>Még nincsenek vásárlók</div>
                                                <button onClick={handleAddNew} className="text-emerald-400 hover:underline">Adj hozzá egyet!</button>
                                            </div>
                                        ) : (
                                            "Nincs találat a keresési feltételeknek megfelelően."
                                        )}
                                    </td>
                                </tr>
                            ) : currentCustomers.map(customer => (
                                <tr key={customer.id} className="hover:bg-zinc-800/50 transition">
                                    <td className="p-3">
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.has(customer.id)}
                                            onChange={() => {
                                                const newSet = new Set(selectedIds);
                                                if (newSet.has(customer.id)) {
                                                    newSet.delete(customer.id);
                                                } else {
                                                    newSet.add(customer.id);
                                                }
                                                setSelectedIds(newSet);
                                            }}
                                            className="rounded"
                                        />
                                    </td>
                                    <td className="p-3">
                                        <div className="flex items-center gap-2">
                                            {customer.isVip && <span title="VIP">👑</span>}
                                            {!customer.isVip && (customer.totalPurchases || 0) >= VIP_THRESHOLD && (
                                                <span title="VIP jelölt" className="animate-pulse">🔔</span>
                                            )}
                                            <div>
                                                <div className="font-semibold text-white">{customer.name}</div>
                                                {customer.companyName && <div className="text-xs text-zinc-500">{customer.companyName}</div>}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-3 text-zinc-300">{customer.phone || "-"}</td>
                                    <td className="p-3">
                                        <span className="text-purple-400 font-semibold">{customer.loyaltyPoints || 0}</span>
                                        <span className="text-zinc-500 ml-1">⭐</span>
                                    </td>
                                    <td className="p-3">
                                        {customer.discount > 0 ? (
                                            <span className="text-emerald-400 font-semibold">{customer.discount}%</span>
                                        ) : (
                                            <span className="text-zinc-500">-</span>
                                        )}
                                    </td>
                                    <td className="p-3 text-cyan-400 font-mono">{formatHufLocal(customer.totalPurchases)}</td>
                                    <td className="p-3">
                                        <div className="flex items-center gap-2">
                                            <span className={`px-2 py-1 rounded-full text-xs font-bold ${customer.isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-700 text-zinc-400'}`}>
                                                {customer.isActive ? 'Aktív' : 'Inaktív'}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="p-3 text-right">
                                        <div className="flex justify-end gap-1">
                                            <button
                                                onClick={() => handleToggleVip(customer.id)}
                                                title={customer.isVip ? "VIP eltávolítása" : "VIP státusz megadása"}
                                                className={`p-2 rounded-lg transition ${customer.isVip ? 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}`}
                                            >
                                                👑
                                            </button>
                                            <button
                                                onClick={() => handleEdit(customer)}
                                                className="p-2 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700 transition"
                                                title="Szerkesztés"
                                            >
                                                ✏️
                                            </button>
                                            <button
                                                onClick={() => handleToggleActive(customer.id)}
                                                className={`p-2 rounded-lg transition ${customer.isActive ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700' : 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'}`}
                                                title={customer.isActive ? "Deaktiválás" : "Aktiválás"}
                                            >
                                                {customer.isActive ? '🚫' : '✅'}
                                            </button>
                                            <button
                                                onClick={() => handleDelete(customer.id)}
                                                className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition"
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
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="p-4 border-t border-zinc-800 flex justify-between items-center">
                        <div className="text-sm text-zinc-400">
                            {filteredCustomers.length} találat, {currentPage}. / {totalPages}. oldal
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 disabled:opacity-50 hover:bg-zinc-700 transition"
                            >
                                ← Előző
                            </button>
                            <button
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 disabled:opacity-50 hover:bg-zinc-700 transition"
                            >
                                Következő →
                            </button>
                        </div>
                    </div>
                )}

                {/* Footer Buttons */}
                <div className="p-4 bg-zinc-800 border-t border-zinc-700 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-8 py-3 rounded-xl bg-zinc-700 text-white font-bold hover:bg-zinc-600 transition"
                    >
                        Bezárás
                    </button>
                </div>
            </div>

            {/* Customer Modal */}
            {showModal && (
                <CustomerModal
                    customer={editingCustomer}
                    onClose={() => { setShowModal(false); setEditingCustomer(null); }}
                    onSave={handleSave}
                    existingCustomers={customers}
                />
            )}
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

// ⚙️ BEÁLLÍTÁSOK MODAL (Számlázz.hu + Print Agent + Backup)
function SettingsModal({ isOpen, onClose, useDirectPrint, setUseDirectPrint, printAgentUrl, setPrintAgentUrl, onOpenDesign, onOpenBackup }) {
    const [testStatus, setTestStatus] = React.useState(null);
    const [szamlazzApiKey, setSzamlazzApiKey] = React.useState(localStorage.getItem('szamlazz_api_key') || '');
    const [isTestingSzamlazz, setIsTestingSzamlazz] = React.useState(false);

    // NAV API States
    const [navUser, setNavUser] = React.useState(localStorage.getItem('nav_api_user') || '');
    const [navPassword, setNavPassword] = React.useState(localStorage.getItem('nav_api_password') || '');
    const [navSignKey, setNavSignKey] = React.useState(localStorage.getItem('nav_api_sign_key') || '');
    const [navExchangeKey, setNavExchangeKey] = React.useState(localStorage.getItem('nav_api_exchange_key') || '');
    const [navOwnTaxNumber, setNavOwnTaxNumber] = React.useState(localStorage.getItem('nav_own_tax_number') || '');
    const [isTestingNAV, setIsTestingNAV] = React.useState(false);
    const [navTestResult, setNavTestResult] = React.useState(null);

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

    const handleSaveNAV = () => {
        localStorage.setItem('nav_api_user', navUser);
        localStorage.setItem('nav_api_password', navPassword);
        localStorage.setItem('nav_api_sign_key', navSignKey);
        localStorage.setItem('nav_api_exchange_key', navExchangeKey);
        localStorage.setItem('nav_own_tax_number', navOwnTaxNumber);
        setNavTestResult('✅ NAV beállítások mentve!');
        setTimeout(() => setNavTestResult(null), 3000);
    };

    const testNAVConnection = async () => {
        if (!navUser || !navPassword || !navSignKey || !navExchangeKey || !navOwnTaxNumber) {
            setNavTestResult('❌ Minden NAV mező kitöltése kötelező!');
            return;
        }

        setIsTestingNAV(true);
        setNavTestResult('⏳ NAV kapcsolat tesztelése...');

        try {
            const response = await fetch(`${printAgentUrl}/nav/query-taxpayer`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    taxNumber: navOwnTaxNumber,
                    credentials: {
                        user: navUser,
                        password: navPassword,
                        signKey: navSignKey,
                        exchangeKey: navExchangeKey,
                        taxNumber: navOwnTaxNumber
                    }
                })
            });

            const result = await response.json();

            if (result.success) {
                setNavTestResult(`✅ NAV kapcsolat sikeres! Cég: ${result.data.name}`);
            } else {
                setNavTestResult(`❌ NAV hiba: ${result.error}`);
            }
        } catch (err) {
            setNavTestResult(`❌ Kapcsolódási hiba: ${err.message}`);
        } finally {
            setIsTestingNAV(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col animate-scale-in">

                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b border-zinc-800">
                    <h3 className="text-xl font-bold text-zinc-100 flex items-center gap-2">
                        <span>⚙️</span> Rendszer Beállítások
                    </h3>
                    <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition">✕</button>
                </div>

                {/* Scrollable Content */}
                <div className="p-6 overflow-y-auto custom-scrollbar">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                        {/* LEFT COLUMN: General Settings & Integrations */}
                        <div className="space-y-4">

                            {/* Visual Editor & Backup - Compact Grid */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 bg-emerald-900/20 border border-emerald-500/20 rounded-xl hover:bg-emerald-900/30 transition group cursor-pointer" onClick={onOpenDesign}>
                                    <div className="text-2xl mb-2">🧾</div>
                                    <h4 className="font-bold text-emerald-400 text-sm">Nyugta Szerkesztő</h4>
                                    <p className="text-xs text-emerald-200/50 mt-1">Blokk dizájn</p>
                                </div>
                                <div className="p-4 bg-blue-900/20 border border-blue-500/20 rounded-xl hover:bg-blue-900/30 transition group cursor-pointer" onClick={onOpenBackup}>
                                    <div className="text-2xl mb-2">💾</div>
                                    <h4 className="font-bold text-blue-400 text-sm">Biztonsági Mentés</h4>
                                    <p className="text-xs text-blue-200/50 mt-1">Adatvédelem</p>
                                </div>
                            </div>

                            {/* Printing Mode */}
                            <div className="p-5 bg-zinc-800/40 rounded-xl border border-zinc-700/50">
                                <h4 className="font-semibold text-zinc-300 mb-3 flex items-center gap-2">
                                    <span>🖨️</span> Nyomtatási Mód
                                </h4>

                                <div className="flex items-start gap-3 mb-4">
                                    <div className="relative flex items-center">
                                        <input
                                            type="checkbox"
                                            id="useDirect"
                                            checked={useDirectPrint}
                                            onChange={e => setUseDirectPrint(e.target.checked)}
                                            className="w-5 h-5 rounded border-zinc-600 bg-zinc-900 text-emerald-500 focus:ring-emerald-500 appearance-none checked:bg-emerald-500 checked:border-emerald-500 transition cursor-pointer"
                                        />
                                        {useDirectPrint && <span className="absolute inset-0 flex items-center justify-center text-black font-bold text-xs pointer-events-none">✓</span>}
                                    </div>
                                    <div className="flex flex-col">
                                        <label htmlFor="useDirect" className="text-zinc-200 font-medium cursor-pointer">Közvetlen nyomtatás (Print Agent)</label>
                                        <span className="text-xs text-zinc-500 mt-0.5">Csak akkor használd, ha a Windows nyomtatás nem megfelelő.</span>
                                    </div>
                                </div>

                                {useDirectPrint && (
                                    <div className="space-y-3 pl-8 animate-slide-up">
                                        <div>
                                            <label className="block text-xs font-medium text-zinc-400 mb-1">Print Agent URL</label>
                                            <div className="flex gap-2">
                                                <input
                                                    type="text"
                                                    value={printAgentUrl}
                                                    onChange={e => setPrintAgentUrl(e.target.value)}
                                                    className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 text-sm focus:outline-none focus:border-emerald-500"
                                                />
                                                <button
                                                    onClick={checkConnection}
                                                    className="px-3 py-2 bg-zinc-700 hover:bg-zinc-600 text-zinc-200 rounded-lg text-xs font-medium transition whitespace-nowrap"
                                                >
                                                    Teszt
                                                </button>
                                            </div>
                                        </div>
                                        {testStatus && <div className="text-xs font-medium p-2 bg-zinc-900/50 rounded border border-zinc-800">{testStatus}</div>}
                                    </div>
                                )}
                            </div>

                            {/* Szamlazz.hu */}
                            <div className="p-5 bg-zinc-800/40 rounded-xl border border-zinc-700/50">
                                <h4 className="font-semibold text-emerald-400 mb-3 flex items-center gap-2">
                                    <span>🧾</span> Számlázz.hu Integráció
                                </h4>

                                <div>
                                    <label className="block text-xs font-medium text-zinc-400 mb-1">Számla Agent Kulcs</label>
                                    <div className="flex gap-2 mb-2">
                                        <input
                                            type="password"
                                            value={szamlazzApiKey}
                                            onChange={e => handleSaveSzamlazz(e.target.value)}
                                            placeholder="Másold ide a kulcsot..."
                                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500 text-sm font-mono"
                                        />
                                        <button
                                            onClick={testSzamlazzConnection}
                                            disabled={isTestingSzamlazz}
                                            className="px-3 py-2 bg-zinc-700 hover:bg-zinc-600 text-white rounded-lg transition text-xs font-bold"
                                        >
                                            {isTestingSzamlazz ? '⏳' : 'Teszt'}
                                        </button>
                                    </div>
                                    <p className="text-[10px] text-zinc-500">
                                        A Számlázz.hu fiókodban generálhatsz kulcsot az <b>Agent letöltése</b> menüpont alatt.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* RIGHT COLUMN: NAV API */}
                        <div className="space-y-4">
                            {/* NAV Online Számla API Section */}
                            <div className="p-5 bg-zinc-800/40 rounded-xl border border-zinc-700/50 h-full flex flex-col">
                                <h4 className="font-semibold text-blue-400 mb-4 flex items-center gap-2">
                                    <span>🏛️</span>
                                    <span>NAV Online Számla API</span>
                                </h4>

                                <div className="space-y-4 flex-1">
                                    <div>
                                        <label className="block text-xs font-medium text-zinc-400 mb-1">Felhasználónév (Technikai)</label>
                                        <input
                                            type="text"
                                            value={navUser}
                                            onChange={e => setNavUser(e.target.value)}
                                            onBlur={handleSaveNAV}
                                            placeholder="39ikasp5rzf4qsr"
                                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 font-mono text-sm focus:outline-none focus:border-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-zinc-400 mb-1">Jelszó</label>
                                        <input
                                            type="password"
                                            value={navPassword}
                                            onChange={e => setNavPassword(e.target.value)}
                                            onBlur={handleSaveNAV}
                                            placeholder="••••••••"
                                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 font-mono text-sm focus:outline-none focus:border-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-zinc-400 mb-1">XML Aláírókulcs (signKey)</label>
                                        <input
                                            type="password"
                                            value={navSignKey}
                                            onChange={e => setNavSignKey(e.target.value)}
                                            onBlur={handleSaveNAV}
                                            placeholder="c3-b735-5e493c826cf15808B08ZWX1P"
                                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 font-mono text-sm focus:outline-none focus:border-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-zinc-400 mb-1">XML Cserekulcs (exchangeKey)</label>
                                        <input
                                            type="password"
                                            value={navExchangeKey}
                                            onChange={e => setNavExchangeKey(e.target.value)}
                                            onBlur={handleSaveNAV}
                                            placeholder="06e958O8BO8ZV7T9"
                                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 font-mono text-sm focus:outline-none focus:border-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-zinc-400 mb-1">Saját Adószám</label>
                                        <input
                                            type="text"
                                            value={navOwnTaxNumber}
                                            onChange={e => setNavOwnTaxNumber(e.target.value)}
                                            onBlur={handleSaveNAV}
                                            placeholder="12345678-1-11"
                                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 font-mono text-sm focus:outline-none focus:border-blue-500"
                                        />
                                    </div>

                                    <div className="pt-4 mt-auto">
                                        <button
                                            onClick={testNAVConnection}
                                            disabled={isTestingNAV}
                                            className="w-full py-2.5 bg-blue-600/20 hover:bg-blue-600/40 border border-blue-500/50 disabled:opacity-50 disabled:cursor-not-allowed text-blue-300 hover:text-white rounded-lg text-sm font-bold transition flex items-center justify-center gap-2"
                                        >
                                            {isTestingNAV ? '⏳ Kapcsolódás...' : '⚡ NAV Összekötés Tesztelése'}
                                        </button>
                                        {navTestResult && (
                                            <div className="mt-3 text-xs font-medium p-2 bg-zinc-900/50 rounded border border-zinc-800 text-center">
                                                {navTestResult}
                                            </div>
                                        )}
                                    </div>

                                    <p className="text-[10px] text-zinc-500 text-center mt-2">
                                        💡 A NAV API segítségével automatikusan lekérdezzük a partnerek adatait.
                                    </p>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-zinc-800 flex justify-end bg-zinc-900/50 rounded-b-2xl">
                    <button onClick={onClose} className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition shadow-lg shadow-emerald-900/20">
                        Bezárás
                    </button>
                </div>
            </div>
        </div>
    );

}

// 💾 BACKUP SETTINGS MODAL
function BackupSettingsModal({ onClose, backupSettings, setBackupSettings, backupFolderName, selectBackupFolder, performBackup }) {
    const [localSettings, setLocalSettings] = React.useState(backupSettings);

    const handleSave = () => {
        setBackupSettings(localSettings);
        onClose();
    };

    const formatTime = (ms) => {
        if (!ms) return 'Még nem volt mentés';
        const now = Date.now();
        const diff = now - ms;
        const minutes = Math.floor(diff / (60 * 1000));
        if (minutes < 1) return 'Kevesebb mint 1 perce';
        if (minutes < 60) return `${minutes} perce`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours} órája`;
        const days = Math.floor(hours / 24);
        return `${days} napja`;
    };

    return (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
                {/* Header */}
                <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center bg-gradient-to-r from-zinc-900 to-zinc-800">
                    <div>
                        <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                            💾 Automatikus Mentés
                        </h2>
                        <p className="text-zinc-400 text-sm mt-1">Adatbiztonság - Backup beállítások</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="h-10 w-10 rounded-full bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white transition flex items-center justify-center"
                    >
                        ✕
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">

                    {/* Status Card */}
                    <div className={`p-4 rounded-xl border-2 ${localSettings.enabled ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-zinc-800/50 border-zinc-700'}`}>
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                                <div className={`h-3 w-3 rounded-full ${localSettings.enabled ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-500'}`}></div>
                                <span className="font-bold text-white text-lg">
                                    {localSettings.enabled ? '✅ Auto-mentés Aktív' : '⏸️ Auto-mentés Inaktív'}
                                </span>
                            </div>
                            <button
                                onClick={() => setLocalSettings(prev => ({ ...prev, enabled: !prev.enabled }))}
                                className={`px-4 py-2 rounded-lg font-bold transition ${localSettings.enabled ? 'bg-zinc-700 hover:bg-zinc-600 text-white' : 'bg-emerald-500 hover:bg-emerald-400 text-white'}`}
                            >
                                {localSettings.enabled ? 'Kikapcsolás' : 'Bekapcsolás'}
                            </button>
                        </div>
                        <div className="text-sm text-zinc-400 space-y-1">
                            <div>📁 Mappa: <span className="text-white font-mono">{backupFolderName}</span></div>
                            <div>🕐 Utolsó mentés: <span className="text-white">{formatTime(backupSettings.lastBackup)}</span></div>
                            <div>⏱️ Következő mentés: <span className="text-white">{localSettings.enabled ? `${localSettings.intervalMinutes} perc múlva` : '-'}</span></div>
                        </div>
                    </div>

                    {/* Folder Selection */}
                    <div className="space-y-3">
                        <label className="block text-sm font-bold text-zinc-300">📂 Mentési Hely</label>
                        <button
                            onClick={selectBackupFolder}
                            className="w-full px-4 py-3 bg-zinc-800 hover:bg-zinc-700 border-2 border-zinc-700 hover:border-emerald-500 rounded-xl text-white font-medium transition flex items-center justify-between"
                        >
                            <span>{backupFolderName === 'Nincs kiválasztva' ? '🗂️ Mappa kiválasztása' : `📁 ${backupFolderName}`}</span>
                            <span className="text-zinc-400">→</span>
                        </button>
                        <p className="text-xs text-zinc-500">
                            Válaszd ki, hogy hova mentse a rendszer az automatikus backup fájlokat. (Csak egyszer kell!)
                        </p>
                    </div>

                    {/* Interval Setting */}
                    <div className="space-y-3">
                        <label className="block text-sm font-bold text-zinc-300">⏱️ Mentési Gyakoriság</label>
                        <div className="flex gap-2">
                            {[15, 30, 60, 120].map(minutes => (
                                <button
                                    key={minutes}
                                    onClick={() => setLocalSettings(prev => ({ ...prev, intervalMinutes: minutes }))}
                                    className={`flex-1 px-4 py-3 rounded-xl font-bold transition ${localSettings.intervalMinutes === minutes
                                        ? 'bg-emerald-500 text-white'
                                        : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                                        }`}
                                >
                                    {minutes < 60 ? `${minutes} perc` : `${minutes / 60} óra`}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Max Files Setting */}
                    <div className="space-y-3">
                        <label className="block text-sm font-bold text-zinc-300">🔄 Fájl Rotáció (Max. backup fájlok)</label>
                        <div className="flex gap-2">
                            {[3, 5, 10].map(count => (
                                <button
                                    key={count}
                                    onClick={() => setLocalSettings(prev => ({ ...prev, maxFiles: count }))}
                                    className={`flex-1 px-4 py-3 rounded-xl font-bold transition ${localSettings.maxFiles === count
                                        ? 'bg-blue-500 text-white'
                                        : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                                        }`}
                                >
                                    {count} darab
                                </button>
                            ))}
                        </div>
                        <p className="text-xs text-zinc-500">
                            A rendszer {localSettings.maxFiles} fájlt fog rotálni (gazda_backup_1.json ... gazda_backup_{localSettings.maxFiles}.json).
                            A legrégebbi automatikusan felül lesz írva.
                        </p>
                    </div>

                    {/* Manual Backup Button */}
                    <div className="pt-4 border-t border-zinc-800">
                        <button
                            onClick={() => performBackup(true)}
                            disabled={!backupSettings.folderHandle}
                            className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold rounded-xl transition disabled:from-zinc-700 disabled:to-zinc-700 disabled:text-zinc-500 disabled:cursor-not-allowed"
                        >
                            🚀 Mentés Most (Manuális)
                        </button>
                    </div>

                </div>

                {/* Footer */}
                <div className="px-6 py-4 bg-zinc-950 border-t border-zinc-800 flex justify-between">
                    <button
                        onClick={onClose}
                        className="px-6 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl transition"
                    >
                        Mégse
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-6 py-2 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-xl transition"
                    >
                        Mentés
                    </button>
                </div>

            </div>
        </div>
    );
}
// 🔗 BESZÁLLÍTÓ PÁROSÍTÓ MODAL (XLSX)
// 🔗 BESZÁLLÍTÓ PÁROSÍTÓ MODAL (XLSX)
function SupplierMatcherModal({ onClose, products, setProducts, suppliers }) {
    const [step, setStep] = React.useState(1); // 1: Select Supplier & File, 2: Column Mapping, 3: Preview/Confirm
    const [selectedSupplier, setSelectedSupplier] = React.useState("");
    const [fileData, setFileData] = React.useState(null); // Array of objects
    const [headers, setHeaders] = React.useState([]);
    const [fileName, setFileName] = React.useState("");

    // Mapping State
    const [mapping, setMapping] = React.useState({
        idColumn: "", // Column for SKU/Barcode/Name
        idType: "sku", // 'sku', 'barcode', 'name'
        costPriceColumn: "", // NEW
        priceColumn: "", // NEW
        stockColumn: "" // NEW (Optional)
    });

    const [matchResult, setMatchResult] = React.useState(null);

    // File Upload Handler
    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setFileName(file.name);

        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const bstr = evt.target.result;
                const wb = XLSX.read(bstr, { type: 'binary' });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];
                const data = XLSX.utils.sheet_to_json(ws, { header: 1 }); // Array of arrays

                if (data.length > 0) {
                    setHeaders(data[0].map(h => String(h).trim()));
                    const rows = XLSX.utils.sheet_to_json(ws); // Objects with header keys
                    setFileData(rows);
                }
            } catch (err) {
                console.error("XLSX Read Error:", err);
                alert("Hiba a fájl olvasásakor: " + err.message);
            }
        };
        reader.readAsBinaryString(file);
    };

    const parsePrice = (val) => {
        if (!val) return null;
        // Handle numbers directly
        if (typeof val === 'number') return val;
        // Clean string: remove spaces, currency symbols
        const clean = String(val).replace(/[^0-9.,-]/g, "");
        // If contains comma and dot, assume dot is thousands separator if it comes before comma
        // Simple heuristic: replace comma with dot for decimal
        return parseFloat(clean.replace(',', '.')) || 0;
    };

    // Analyze / Preview Matches
    const analyzeMatches = () => {
        if (!selectedSupplier || !mapping.idColumn) {
            alert("Kérlek válassz beszállítót és azonosító oszlopot!");
            return;
        }

        let found = 0;
        let notFound = 0;
        let details = [];
        let missingItems = []; // Track missing items

        // 🛠️ Level 1: Normalization (Quotes, Spaces)
        const normalizeStr = (str) => {
            return String(str || "")
                .toLowerCase()
                .replace(/\s+/g, ' ')       // Collapse multiple spaces
                .replace(/["”″]/g, '"')     // Normalize double quotes
                .replace(/['’′]/g, "'")     // Normalize single quotes
                .replace(/–/g, '-')         // Normalize dashes
                .trim();
        };

        // 🛠️ Level 2: Simplification (Alphanumeric only)
        const simplifyStr = (str) => {
            return String(str || "")
                .toLowerCase()
                .replace(/[^a-z0-9áéíóöőúüű]/g, ""); // Keep Hungarian chars, remove everything else
        };

        fileData.forEach(row => {
            const rawIdVal = String(row[mapping.idColumn] || "");
            const normId = normalizeStr(rawIdVal);
            const simpleId = simplifyStr(rawIdVal);

            if (!normId) return;

            const product = products.find(p => {
                // SKU / Barcode Matching
                if (mapping.idType === 'sku') return normalizeStr(p.sku) === normId;
                if (mapping.idType === 'barcode') return normalizeStr(p.barcode) === normId;

                // Name Matching (Multi-level)
                if (mapping.idType === 'name') {
                    const normName = normalizeStr(p.name);
                    const simpleName = simplifyStr(p.name);

                    // 1. Exact Normal Match
                    if (normName === normId) return true;

                    // 2. Inclusion (If long enough to be safe)
                    if (normName.length > 3) {
                        // File contains DB Name (e.g. "Muta Termék 123" contains "Termék")
                        if (normId.includes(normName)) return true;
                        // DB Name contains File Name (e.g. "Termék (Extra)" contains "Termék")
                        if (normId.length > 3 && normName.includes(normId)) return true;
                    }

                    // 3. Simplified Match (Ignore all formatting/punctuation)
                    if (simpleName.length > 3 && simpleId.length > 3) {
                        if (simpleId === simpleName) return true;
                        // Simplified Inclusion
                        if (simpleId.includes(simpleName)) return true;
                        if (simpleName.includes(simpleId)) return true;
                    }

                    return false;
                }
                return false;
            });

            if (product) {
                found++;
                const newCost = mapping.costPriceColumn ? parsePrice(row[mapping.costPriceColumn]) : null;
                const newPrice = mapping.priceColumn ? parsePrice(row[mapping.priceColumn]) : null;
                const newStock = mapping.stockColumn ? parsePrice(row[mapping.stockColumn]) : null;

                details.push({
                    ...product,
                    _newSupplier: selectedSupplier,
                    _newCost: newCost,
                    _newPrice: newPrice,
                    _newStock: newStock
                });
            } else {
                notFound++;
                missingItems.push(rawIdVal); // Store original value for easier identification
            }
        });

        setMatchResult({ found, notFound, details, missingItems });
        setStep(3);
    };

    // Apply Changes
    const applyChanges = () => {
        const matchMap = new Map(matchResult.details.map(d => [d.id, d]));

        const updatedProducts = products.map(p => {
            if (matchMap.has(p.id)) {
                const match = matchMap.get(p.id);
                const updates = { supplier: selectedSupplier };
                if (match._newCost !== null) updates.costPrice = match._newCost;
                if (match._newPrice !== null) updates.price = match._newPrice;
                if (match._newStock !== null) updates.stock = match._newStock;
                return { ...p, ...updates };
            }
            return p;
        });

        setProducts(updatedProducts);
        alert(`✅ Sikeresen frissítve ${matchResult.found} termék!`);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-2xl flex flex-col shadow-2xl overflow-hidden max-h-[90vh]">
                <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-800/50">
                    <div>
                        <h3 className="text-xl font-bold text-white">🔗 Termék - Beszállító Párosítás</h3>
                        <p className="text-zinc-400 text-sm">XLSX fájl alapján beszállító és árak frissítése</p>
                    </div>
                    <button onClick={onClose} className="h-8 w-8 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition flex items-center justify-center">✕</button>
                </div>

                <div className="p-8 flex-1 overflow-auto">
                    {step === 1 && (
                        <div className="space-y-6">
                            {/* 1. Select Supplier */}
                            <div>
                                <label className="block text-zinc-400 text-sm font-medium mb-2">1. Válaszd ki a beszállítót</label>
                                <select
                                    value={selectedSupplier}
                                    onChange={e => setSelectedSupplier(e.target.value)}
                                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition"
                                >
                                    <option value="">-- Válassz --</option>
                                    {suppliers.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                                </select>
                            </div>

                            {/* 2. Select File */}
                            <div>
                                <label className="block text-zinc-400 text-sm font-medium mb-2">2. Töltsd be az XLSX fájlt</label>
                                <div className="border-2 border-dashed border-zinc-700 rounded-xl p-8 text-center hover:bg-zinc-800/30 transition cursor-pointer relative">
                                    <input
                                        type="file"
                                        accept=".xlsx, .xls, .csv"
                                        onChange={handleFileUpload}
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                    />
                                    <div className="text-4xl mb-3">📄</div>
                                    <div className="text-zinc-300 font-medium">{fileName || "Kattints vagy húzd ide a fájlt"}</div>
                                    <div className="text-zinc-500 text-xs mt-1">.xlsx, .xls, .csv formátum</div>
                                </div>
                            </div>

                            <button
                                onClick={() => {
                                    if (!selectedSupplier || !fileData) {
                                        alert("Kérlek tölts ki mindent!");
                                        return;
                                    }
                                    setStep(2);
                                }}
                                disabled={!selectedSupplier || !fileData}
                                className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold transition shadow-lg shadow-blue-900/20"
                            >
                                Tovább a térképezéshez →
                            </button>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-6">
                            <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 flex gap-3 text-blue-300">
                                <span className="text-2xl">ℹ️</span>
                                <div className="text-sm">
                                    Válaszd ki, melyik oszlop mit jelent a fájlban. Csak a kitöltött oszlopokat frissítjük.
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-zinc-400 text-sm font-bold mb-2 text-emerald-400">KÖTELEZŐ: Azonosítás</label>
                                </div>

                                <div>
                                    <label className="block text-zinc-400 text-sm font-medium mb-1">Azonosító Oszlop (Fájlból)</label>
                                    <select
                                        value={mapping.idColumn}
                                        onChange={e => setMapping({ ...mapping, idColumn: e.target.value })}
                                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                                    >
                                        <option value="">-- Válassz --</option>
                                        {headers.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-zinc-400 text-sm font-medium mb-1">Azonosító Típusa</label>
                                    <select
                                        value={mapping.idType}
                                        onChange={e => setMapping({ ...mapping, idType: e.target.value })}
                                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-emerald-500"
                                    >
                                        <option value="sku">Cikkszám (SKU)</option>
                                        <option value="barcode">Vonalkód</option>
                                        <option value="name">Név (Pontos egyezés)</option>
                                    </select>
                                </div>

                                <div className="col-span-2 border-t border-zinc-800 pt-4 mt-2">
                                    <label className="block text-zinc-400 text-sm font-bold mb-2 text-blue-400">OPCIONÁLIS: Adatfrissítés</label>
                                </div>

                                <div>
                                    <label className="block text-zinc-400 text-sm font-medium mb-1">Beszerzési Ár (Nettó)</label>
                                    <select
                                        value={mapping.costPriceColumn}
                                        onChange={e => setMapping({ ...mapping, costPriceColumn: e.target.value })}
                                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-300 focus:outline-none focus:border-blue-500"
                                    >
                                        <option value="">-- Ne frissítse --</option>
                                        {headers.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-zinc-400 text-sm font-medium mb-1">Eladási Ár (Bruttó)</label>
                                    <select
                                        value={mapping.priceColumn}
                                        onChange={e => setMapping({ ...mapping, priceColumn: e.target.value })}
                                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-300 focus:outline-none focus:border-blue-500"
                                    >
                                        <option value="">-- Ne frissítse --</option>
                                        {headers.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-zinc-400 text-sm font-medium mb-1">Raktárkészlet (Opcionális)</label>
                                    <select
                                        value={mapping.stockColumn}
                                        onChange={e => setMapping({ ...mapping, stockColumn: e.target.value })}
                                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-300 focus:outline-none focus:border-blue-500"
                                    >
                                        <option value="">-- Ne frissítse --</option>
                                        {headers.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button onClick={() => setStep(1)} className="px-6 py-3 bg-zinc-800 rounded-xl">Vissza</button>
                                <button
                                    onClick={analyzeMatches}
                                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold transition shadow-lg shadow-emerald-900/20"
                                >
                                    🔍 Elemzés futtatása
                                </button>
                            </div>
                        </div>
                    )}

                    {step === 3 && matchResult && (
                        <div className="text-center space-y-6">
                            <div className="flex justify-center gap-8">
                                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-6 w-40">
                                    <div className="text-3xl font-bold text-emerald-400 mb-1">{matchResult.found}</div>
                                    <div className="text-xs text-emerald-300 uppercase font-bold tracking-wider">Találat</div>
                                </div>
                                <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 w-40">
                                    <div className="text-3xl font-bold text-red-400 mb-1">{matchResult.notFound}</div>
                                    <div className="text-xs text-red-300 uppercase font-bold tracking-wider">Nem Talált</div>
                                    {matchResult.missingItems && matchResult.missingItems.length > 0 && (
                                        <button
                                            onClick={() => alert("Nem talált azonosítók:\n" + matchResult.missingItems.join("\n"))}
                                            className="mt-2 text-[10px] bg-red-500/20 hover:bg-red-500/30 text-red-200 px-2 py-1 rounded transition"
                                        >
                                            Lista mutatása
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="bg-zinc-800/50 rounded-xl p-4 text-left max-h-40 overflow-auto text-sm font-mono">
                                <div className="font-bold text-zinc-400 mb-2">Minta változások:</div>
                                {matchResult.details.slice(0, 5).map((p, i) => (
                                    <div key={i} className="mb-1 text-zinc-500">
                                        {p.name}:
                                        {p._newCost && <span className="text-emerald-400 ml-2">Beszerzési: {p._newCost}</span>}
                                        {p._newPrice && <span className="text-blue-400 ml-2">Eladási: {p._newPrice}</span>}
                                    </div>
                                ))}
                                {matchResult.details.length > 5 && <div className="text-zinc-600 italic">... és még {matchResult.details.length - 5} termék</div>}
                            </div>

                            <div className="text-zinc-300 text-sm">
                                A {matchResult.found} megtalált termékhez beállítjuk a következő beszállítót: <br />
                                <span className="text-white font-bold text-lg mt-2 inline-block">{selectedSupplier}</span>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setStep(2)}
                                    className="flex-1 py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl font-bold transition"
                                >
                                    Vissza
                                </button>
                                <button
                                    onClick={applyChanges}
                                    className="flex-[2] py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-bold transition shadow-lg shadow-purple-900/20"
                                >
                                    🚀 Frissítés Végrehajtása
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// 📊 KÉSZLETKEZELŐ KOMPONENS
function StockManagement({ onClose, products, setProducts, categories = [], suppliers = [], ...props }) {
    const [searchTerm, setSearchTerm] = React.useState("");
    const [selectedCategory, setSelectedCategory] = React.useState("all");
    const [selectedSupplier, setSelectedSupplier] = React.useState("all");
    const [stockFilter, setStockFilter] = React.useState("all"); // 'all', 'low_all', 'low_positive', 'zero'
    const [showNetValue, setShowNetValue] = React.useState(false); // Toggle Net/Gross Value
    const [showSupplierMatcher, setShowSupplierMatcher] = React.useState(false); // NEW: Supplier Matcher Modal
    const [quickEditId, setQuickEditId] = React.useState(null); // ID of row being quick edited

    const [quickEditValue, setQuickEditValue] = React.useState(""); // Value buffer for quick edit
    const [sortConfig, setSortConfig] = React.useState({ key: null, direction: 'asc' }); // Sorting state

    // Pagination State
    const [currentPage, setCurrentPage] = React.useState(1);
    const itemsPerPage = 50;

    // --- Metrics ---
    const metrics = React.useMemo(() => {
        const totalItems = products.length;
        const totalStock = products.reduce((sum, p) => sum + (parseFloat(p.stock) || 0), 0);

        let totalValueNet = 0;
        let totalValueGross = 0;
        let lowStockCount = 0;

        products.forEach(p => {
            const stock = parseFloat(p.stock) || 0;
            const cost = parseFloat(p.costPrice) || 0; // Beszerzési (Nettó)
            const retail = parseFloat(p.price) || 0;   // Eladási (Bruttó)

            totalValueNet += stock * cost;
            totalValueGross += stock * retail;

            if (stock <= (p.minStock || 5)) {
                lowStockCount++;
            }
        });

        return { totalItems, totalStock, totalValueNet, totalValueGross, lowStockCount };
    }, [products]);

    const filteredStock = React.useMemo(() => {
        return products.filter(p => {
            const matchSearch =
                p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (p.sku && p.sku.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (p.barcode && p.barcode.toLowerCase().includes(searchTerm.toLowerCase()));

            const matchCategory = selectedCategory === "all" || p.category === selectedCategory; // (Ideally use recursive check but simple match for now)
            const matchSupplier = selectedSupplier === "all" || p.supplier === selectedSupplier;

            // Stock Filter Logic
            const currentStock = parseFloat(p.stock) || 0;
            const minStock = p.minStock || 5;
            let matchStock = true;

            if (stockFilter === 'low_all') {
                matchStock = currentStock <= minStock;
            } else if (stockFilter === 'low_positive') {
                matchStock = currentStock > 0 && currentStock <= minStock;
            } else if (stockFilter === 'zero') {
                matchStock = currentStock <= 0;
            }

            return matchSearch && matchCategory && matchSupplier && matchStock;
        });
    }, [products, searchTerm, selectedCategory, selectedSupplier, stockFilter]);

    const sortedStock = React.useMemo(() => {
        let sortableItems = [...filteredStock];
        if (sortConfig.key !== null) {
            sortableItems.sort((a, b) => {
                let aValue = a[sortConfig.key];
                let bValue = b[sortConfig.key];

                if (['stock', 'price', 'costPrice'].includes(sortConfig.key)) {
                    aValue = parseFloat(aValue) || 0;
                    bValue = parseFloat(bValue) || 0;
                }

                // String sorting
                if (typeof aValue === 'string') {
                    aValue = aValue.toLowerCase();
                    bValue = bValue.toLowerCase();
                }

                if (aValue < bValue) {
                    return sortConfig.direction === 'asc' ? -1 : 1;
                }
                if (aValue > bValue) {
                    return sortConfig.direction === 'asc' ? 1 : -1;
                }
                return 0;
            });
        }
        return sortableItems;
    }, [filteredStock, sortConfig]);

    // Reset page when filters change
    React.useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedCategory, selectedSupplier, stockFilter, sortConfig]);

    const paginatedStock = React.useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        return sortedStock.slice(start, start + itemsPerPage);
    }, [sortedStock, currentPage]);

    const handleSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    // --- Actions ---
    const handleUpdateStock = (id, newStock) => {
        const stockVal = parseFloat(newStock);
        if (isNaN(stockVal)) return;

        setProducts(prev => prev.map(p => {
            if (p.id === id) {
                const diff = stockVal - (parseFloat(p.stock) || 0);
                if (diff !== 0 && props.addStockMovement) {
                    props.addStockMovement(p.id, diff, 'adjustment', 'Kézi korrekció', stockVal);
                }
                return { ...p, stock: stockVal, updatedAt: Date.now() };
            }
            return p;
        }));
        setQuickEditId(null);
    };

    const handleDeltaStock = (id, delta) => {
        setProducts(prev => prev.map(p => {
            if (p.id === id) {
                const current = parseFloat(p.stock) || 0;
                const next = Math.max(0, current + delta);
                if (delta !== 0 && props.addStockMovement) {
                    props.addStockMovement(p.id, delta, 'adjustment', 'Gyors korrekció', next);
                }
                return { ...p, stock: next, updatedAt: Date.now() };
            }
            return p;
        }));
    };

    // --- Advanced Features State ---
    const [showHistory, setShowHistory] = React.useState(false);
    const [showOrderList, setShowOrderList] = React.useState(false);
    const [inventoryMode, setInventoryMode] = React.useState(false);
    const [inventoryScanInput, setInventoryScanInput] = React.useState("");

    // CSV Export Utility
    const exportToCSV = () => {
        const headers = ["Név", "Cikkszám", "Vonalkód", "Kategória", "Beszállító", "Készlet", "Min Készlet", "Bes zerzési Ár", "Eladási Ár", "Érték (Nettó)"];
        const rows = filteredStock.map(p => [
            p.name,
            p.sku || "",
            p.barcode || "",
            p.category || "",
            p.supplier || "",
            p.stock || 0,
            p.minStock || 0,
            p.costPrice || 0,
            p.price || 0,
            (parseFloat(p.stock) || 0) * (parseFloat(p.costPrice) || 0)
        ]);

        const csvContent = [
            headers.join(","),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(","))
        ].join("\n");

        const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `keszlet_export_${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
    };

    // PDF Export Utility
    const exportToPDF = () => {
        if (!window.jspdf) {
            alert("A PDF generáló könyvtár még töltődik. Kérlek próbáld újra pár másodperc múlva.");
            return;
        }
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Add font
        doc.setFont("helvetica");

        doc.setFontSize(18);
        doc.text("Készlet Lista", 14, 22);
        doc.setFontSize(10);
        doc.text(`Készítve: ${new Date().toLocaleString('hu-HU')}`, 14, 28);

        const tableColumn = ["Termék", "Cikkszám", "Kategória", "Beszállító", "Készlet", "Besz. Ár", "Eladási Ár"];
        const tableRows = [];

        filteredStock.forEach(p => {
            const stockData = [
                p.name,
                p.sku || "",
                p.category || "",
                p.supplier || "",
                String(p.stock || 0),
                p.costPrice ? new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF', maximumFractionDigits: 0 }).format(p.costPrice) : '-',
                p.price ? new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF', maximumFractionDigits: 0 }).format(p.price) : '-',
            ];
            tableRows.push(stockData);
        });

        doc.autoTable({
            head: [tableColumn],
            body: tableRows,
            startY: 32,
            styles: { fontSize: 8, font: "helvetica" }, // Use standard font to avoid issues
            headStyles: { fillColor: [22, 160, 133] },
            theme: 'grid'
        });

        doc.save(`keszlet_export_${new Date().toISOString().slice(0, 10)}.pdf`);
    };

    return (
        <div className="fixed inset-0 z-50 bg-zinc-950 flex flex-col animate-fade-in text-zinc-200">
            {/* Header & Dashboard */}
            {/* Header & Dashboard */}
            <div className="p-4 border-b border-zinc-900 bg-zinc-950">
                <div className="flex justify-between items-center mb-6 w-full px-8">
                    <div>
                        <h2 className="text-3xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                            📦 Készletkezelő
                        </h2>
                        <p className="text-zinc-400 mt-1">
                            Raktárkészlet áttekintése és gyors korrekciója
                        </p>
                    </div>
                    <div className="flex gap-2 items-center">
                        <button
                            onClick={() => setShowHistory(true)}
                            className="px-4 py-2 rounded-lg bg-blue-600/20 border border-blue-500/50 text-blue-300 hover:bg-blue-600/40 transition flex items-center gap-2"
                        >
                            📜 Napló
                        </button>
                        <button
                            onClick={() => setShowOrderList(true)}
                            className="px-4 py-2 rounded-lg bg-amber-600/20 border border-amber-500/50 text-amb er-300 hover:bg-amber-600/40 transition flex items-center gap-2"
                        >
                            📋 Beszerzés
                        </button>
                        <button
                            onClick={() => setShowSupplierMatcher(true)}
                            className="px-4 py-2 rounded-lg bg-cyan-600/20 border border-cyan-500/50 text-cyan-300 hover:bg-cyan-600/40 transition flex items-center gap-2"
                        >
                            🔗 Beszállító Párosítás
                        </button>
                        <button
                            onClick={exportToCSV}
                            className="px-4 py-2 rounded-lg bg-emerald-600/20 border border-emerald-500/50 text-emerald-300 hover:bg-emerald-600/40 transition flex items-center gap-2"
                        >
                            💾 Export CSV
                        </button>
                        <button
                            onClick={exportToPDF}
                            className="px-4 py-2 rounded-lg bg-red-600/20 border border-red-500/50 text-red-300 hover:bg-red-600/40 transition flex items-center gap-2"
                        >
                            📄 Export PDF
                        </button>
                        <button
                            onClick={() => setInventoryMode(!inventoryMode)}
                            className={`px-4 py-2 rounded-lg border transition flex items-center gap-2 ${inventoryMode ? 'bg-purple-600 border-purple-500 text-white' : 'bg-purple-600/20 border-purple-500/50 text-purple-300 hover:bg-purple-600/40'}`}
                        >
                            📦 Leltár Mód
                        </button>
                        <button
                            onClick={onClose}
                            className="h-10 w-10 flex items-center justify-center rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition"
                        >
                            ✕
                        </button>
                    </div>
                </div>

                {/* Metrics Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 w-full px-8">
                    <div className="bg-zinc-800/50 p-4 rounded-xl border border-zinc-700">
                        <div className="text-zinc-400 text-sm font-medium">Összes Termék</div>
                        <div className="text-2xl font-bold text-white">{metrics.totalItems} db</div>
                    </div>
                    <div className="bg-zinc-800/50 p-4 rounded-xl border border-zinc-700">
                        <div className="text-zinc-400 text-sm font-medium">Összesen Raktáron</div>
                        <div className="text-2xl font-bold text-blue-400">{parseFloat(metrics.totalStock).toLocaleString('hu-HU', { maximumFractionDigits: 2 })} db</div>
                    </div>
                    <div className="bg-zinc-800/50 p-4 rounded-xl border border-zinc-700 relative group cursor-pointer" onClick={() => setShowNetValue(!showNetValue)}>
                        <div className="flex items-center gap-2">
                            <div className="text-zinc-400 text-sm font-medium">Készlet Érték ({showNetValue ? 'Nettó' : 'Bruttó'})</div>
                            <span className="text-xs text-zinc-500">↻</span>
                        </div>
                        <div className="text-2xl font-bold text-emerald-400">
                            {new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF', maximumFractionDigits: 0 }).format(showNetValue ? metrics.totalValueNet : metrics.totalValueGross)}
                        </div>
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition text-xs bg-zinc-700 px-2 py-1 rounded text-white pointer-events-none">
                            Kattints a váltáshoz
                        </div>
                    </div>
                    <div className={`p-4 rounded-xl border ${metrics.lowStockCount > 0 ? 'bg-red-500/10 border-red-500/50' : 'bg-zinc-800/50 border-zinc-700'}`}>
                        <div className={`text-sm font-medium ${metrics.lowStockCount > 0 ? 'text-red-400' : 'text-zinc-400'}`}>Készlethiány</div>
                        <div className={`text-2xl font-bold ${metrics.lowStockCount > 0 ? 'text-red-500' : 'text-white'}`}>{metrics.lowStockCount} db</div>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="p-4 border-b border-zinc-800 bg-zinc-900 flex flex-wrap gap-4 items-center justify-center shadow-lg z-20 sticky top-0">
                <div className="flex flex-wrap gap-4 items-center w-full px-8">
                    <div className="relative flex-1 min-w-[300px]">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">🔍</span>
                        <input
                            type="text"
                            placeholder="Keresés név, cikkszám, vonalkód..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full bg-zinc-950 border border-zinc-700 rounded-xl py-2 pl-10 pr-4 text-zinc-200 focus:outline-none focus:border-emerald-500"
                        />
                    </div>
                    <select
                        value={selectedCategory}
                        onChange={e => setSelectedCategory(e.target.value)}
                        className="bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-300 focus:outline-none focus:border-emerald-500"
                    >
                        <option value="all">Minden kategória</option>
                        {categories.map((c, idx) => (
                            <option key={idx} value={c.name || c}>{c.name || c}</option>
                        ))}
                    </select>
                    <select
                        value={selectedSupplier}
                        onChange={e => setSelectedSupplier(e.target.value)}
                        className="bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-300 focus:outline-none focus:border-emerald-500"
                    >
                        <option value="all">Minden beszállító</option>
                        {suppliers.map(s => (
                            <option key={s.id} value={s.name}>{s.name}</option>
                        ))}
                    </select>

                    {/* Stock Status Filter */}
                    <select
                        value={stockFilter}
                        onChange={e => setStockFilter(e.target.value)}
                        className={`bg-zinc-950 border rounded-xl px-4 py-2 focus:outline-none focus:border-red-500 transition ${stockFilter !== 'all' ? 'border-red-500 text-red-400' : 'border-zinc-700 text-zinc-300'}`}
                    >
                        <option value="all">Szűrés: Minden termék</option>
                        <option value="low_all">⚠️ Készlethiány</option>
                        <option value="low_positive">📉 Csak Alacsony (!= 0)</option>
                        <option value="zero">❌ Csak Nulla (0)</option>
                    </select>

                    <button
                        onClick={() => setShowSupplierMatcher(true)}
                        className="px-4 py-2 bg-blue-600/20 border border-blue-500/50 text-blue-300 hover:bg-blue-600/40 rounded-xl transition font-medium flex items-center gap-2"
                    >
                        🔗 Import / Ár
                    </button>
                </div>
            </div>

            {/* Table */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden bg-zinc-950 w-full">
                <div className="w-full h-full px-8">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-zinc-900/90 backdrop-blur text-zinc-500 text-xs uppercase font-bold sticky top-0 z-10 shadow-sm">
                            <tr>
                                <th onClick={() => handleSort('name')} className="px-2 py-3 border-b border-zinc-800 cursor-pointer hover:text-white transition group">
                                    Termék / Cikkszám {sortConfig.key === 'name' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                </th>
                                <th onClick={() => handleSort('category')} className="px-2 py-3 border-b border-zinc-800 cursor-pointer hover:text-white transition">
                                    Kategória {sortConfig.key === 'category' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                </th>
                                <th className="px-2 py-3 border-b border-zinc-800 text-right cursor-pointer hover:text-white transition" onClick={() => handleSort('costPrice')}>
                                    Beszerzési Ár {sortConfig.key === 'costPrice' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                </th>
                                <th className="px-2 py-3 border-b border-zinc-800 text-right cursor-pointer hover:text-white transition" onClick={() => handleSort('price')}>
                                    Eladási Ár {sortConfig.key === 'price' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                </th>
                                <th className="px-2 py-3 border-b border-zinc-800 text-center cursor-pointer hover:text-white transition" onClick={() => handleSort('stock')}>
                                    Raktárkészlet {sortConfig.key === 'stock' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                </th>
                                <th className="px-2 py-3 border-b border-zinc-800 text-right">Készlet Érték</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800 text-sm">
                            {paginatedStock.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="p-8 text-center text-zinc-500 italic">
                                        Nincs a szűrésnek megfelelő termék.
                                    </td>
                                </tr>
                            ) : (
                                paginatedStock.map(p => {
                                    const isLowStock = p.stock <= (p.minStock || 5);
                                    const stockValue = (parseFloat(p.stock) || 0) * (showNetValue ? (parseFloat(p.costPrice) || 0) : (parseFloat(p.price) || 0));

                                    return (
                                        <tr key={p.id} className="hover:bg-zinc-900/50 transition group">
                                            <td className="px-2 py-3">
                                                <div className="font-bold text-zinc-200">{p.name}</div>
                                                <div className="text-xs text-zinc-500 font-mono">{p.sku}</div>
                                                {isLowStock && <span className="text-xs text-red-500 font-bold bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20 mt-1 inline-block">LOW STOCK</span>}
                                            </td>
                                            <td className="px-2 py-3 text-zinc-400">
                                                <span className="px-2 py-1 bg-zinc-800 rounded text-xs">
                                                    {p.category}
                                                </span>
                                            </td>
                                            <td className="px-2 py-3 text-right font-mono text-zinc-400">
                                                {p.costPrice ? new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF' }).format(p.costPrice) : '-'}
                                            </td>
                                            <td className="px-2 py-3 text-right font-mono text-zinc-200">
                                                {new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF' }).format(p.price)}
                                            </td>
                                            <td className="px-2 py-3">
                                                <div className="flex flex-col items-center gap-2">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button
                                                            onClick={() => handleDeltaStock(p.id, -1)}
                                                            className="w-8 h-8 flex items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-red-400 transition"
                                                        >
                                                            -
                                                        </button>

                                                        {quickEditId === p.id ? (
                                                            <input
                                                                type="number"
                                                                autoFocus
                                                                value={quickEditValue}
                                                                onChange={e => setQuickEditValue(e.target.value)}
                                                                onBlur={() => handleUpdateStock(p.id, quickEditValue)}
                                                                onKeyDown={e => {
                                                                    if (e.key === 'Enter') handleUpdateStock(p.id, quickEditValue);
                                                                    if (e.key === 'Escape') setQuickEditId(null);
                                                                }}
                                                                className="w-20 bg-black border border-emerald-500 rounded px-2 py-1 text-center font-bold text-white outline-none"
                                                            />
                                                        ) : (
                                                            <div
                                                                onClick={() => {
                                                                    setQuickEditId(p.id);
                                                                    setQuickEditValue(p.stock);
                                                                }}
                                                                className={`w-20 text-center font-bold cursor-pointer hover:text-emerald-400 transition ${isLowStock ? 'text-red-500' : 'text-blue-400'}`}
                                                            >
                                                                {p.stock} db
                                                            </div>
                                                        )}

                                                        <button
                                                            onClick={() => handleDeltaStock(p.id, 1)}
                                                            className="w-8 h-8 flex items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-emerald-400 transition"
                                                        >
                                                            +
                                                        </button>
                                                    </div>

                                                    {/* Stock Visualization Bar */}
                                                    <div className="w-32 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                                                        <div
                                                            className={`h-full rounded-full ${isLowStock ? 'bg-red-500' : 'bg-emerald-500'}`}
                                                            style={{ width: `${Math.min(100, ((parseFloat(p.stock) || 0) / (p.minStock ? p.minStock * 3 : 20)) * 100)}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-4 text-right">
                                                <div className="font-bold text-zinc-300">
                                                    {new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF', maximumFractionDigits: 0 }).format(stockValue)}
                                                </div>
                                                {isLowStock && (
                                                    <div className="text-[10px] text-red-500 font-mono mt-1">HIÁNY</div>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Footer with Pagination */}
            <div className="p-4 bg-zinc-900 border-t border-zinc-800 flex justify-between items-center text-sm z-20 shadow-[-10px_0_20px_rgba(0,0,0,0.5)]">
                <div className="w-full px-8 flex justify-between items-center">
                    <div className="text-zinc-500">
                        Mutatva: {Math.min((currentPage - 1) * itemsPerPage + 1, filteredStock.length)} - {Math.min(currentPage * itemsPerPage, filteredStock.length)} / {filteredStock.length}
                    </div>

                    <div className="flex gap-2">
                        <button
                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                            disabled={currentPage === 1}
                            className="px-4 py-2 bg-zinc-800 rounded-lg hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-300"
                        >
                            ⬅️ Előző
                        </button>
                        <span className="flex items-center px-4 font-mono text-zinc-400">
                            {currentPage} / {Math.ceil(filteredStock.length / itemsPerPage)}
                        </span>
                        <button
                            onClick={() => setCurrentPage(prev => Math.min(Math.ceil(filteredStock.length / itemsPerPage), prev + 1))}
                            disabled={currentPage >= Math.ceil(filteredStock.length / itemsPerPage)}
                            className="px-4 py-2 bg-zinc-800 rounded-lg hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-300"
                        >
                            Következő ➡️
                        </button>
                    </div>

                    <div className="text-zinc-500 text-xs text-right">
                        Tipp: Kattints a darabszámra a szerkesztéshez! | Oszlopfejlécre kattintva rendezés
                    </div>
                </div>
            </div>

            {/* ======================  MODALS ====================== */}

            {/* STOCK HISTORY MODAL */}
            {showHistory && props.stockMovements && <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"><div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl"><div className="p-6 border-b border-zinc-800 flex justify-between items-center"><div><h3 className="text-2xl font-bold text-white">📜 Készletmozgás Napló</h3><p className="text-zinc-400 text-sm mt-1">Részletes előzmények a készlet változásairól</p></div><button onClick={() => setShowHistory(false)} className="h-10 w-10 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition flex items-center justify-center">✕</button></div><div className="flex-1 overflow-auto p-6">{props.stockMovements.length === 0 ? <div className="text-center text-zinc-500 py-12"><div className="text-6xl mb-4">📜</div><div className="text-lg font-medium">Még nincs rögzített mozgás</div></div> : <table className="w-full text-sm"><thead className="sticky top-0 bg-zinc-900 border-b border-zinc-700"><tr className="text-left text-zinc-400"><th className="p-3">Dátum</th><th className="p-3">Termék</th><th className="p-3">Cikkszám</th><th className="p-3 text-center">Változás</th><th className="p-3">Ok</th><th className="p-3">Megjegyzés</th><th className="p-3 text-center">Készlet Utána</th></tr></thead><tbody>{props.stockMovements.map((m, idx) => <tr key={m.id} className={`border-b border-zinc-800 hover:bg-zinc-800/50 ${idx < 5 ? 'bg-zinc-800/20' : ''}`}><td className="p-3 text-zinc-400 font-mono text-xs">{new Date(m.date).toLocaleString('hu-HU')}</td><td className="p-3 text-white font-medium">{m.productName}</td><td className="p-3 text-zinc-400 text-xs">{m.sku || '-'}</td><td className={`p-3 text-center font-bold ${m.type === 'out' ? 'text-red-400' : 'text-emerald-400'}`}>{m.delta > 0 ? '+' : ''}{m.delta}</td><td className="p-3"><span className={`px-2 py-1 rounded text-xs ${m.reason === 'sale' ? 'bg-blue-500/20 text-blue-300' : m.reason === 'adjustment' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>{m.reason === 'sale' ? '💰 Eladás' : m.reason === 'adjustment' ? '✏️ Korrekció' : '📦 Bevételezés'}</span></td><td className="p-3 text-zinc-400 text-xs">{m.note || '-'}</td><td className="p-3 text-center font-mono text-white font-bold">{m.stockAfter}</td></tr>)}</tbody></table>}</div></div></div>}

            {/* SUPPLIER MATCHER MODAL */}
            {showSupplierMatcher && (
                <SupplierMatcherModal
                    onClose={() => setShowSupplierMatcher(false)}
                    products={products}
                    setProducts={setProducts}
                    suppliers={suppliers}
                />
            )}

            {/* ORDER LIST MODAL */}
            {showOrderList && (() => { const lowStockItems = products.filter(p => (parseFloat(p.stock) || 0) <= (p.minStock || 5)); const totalCost = lowStockItems.reduce((sum, p) => { const needed = Math.max(0, (p.minStock || 5) - (parseFloat(p.stock) || 0)); const cost = parseFloat(p.costPrice) || 0; return sum + (needed * cost); }, 0); return <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"><div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl"><div className="p-6 border-b border-zinc-800 flex justify-between items-center"><div><h3 className="text-2xl font-bold text-white">📋 Beszerzési Lista</h3><p className="text-zinc-400 text-sm mt-1">Alacsony készletű termékek - {lowStockItems.length} db</p></div><div className="flex gap-2 items-center"><button onClick={() => window.print()} className="px-4 py-2 bg-blue-600/20 border border-blue-500/50 text-blue-300 hover:bg-blue-600/40 rounded-lg transition">🖨️ Nyomtatás</button><button onClick={() => setShowOrderList(false)} className="h-10 w-10 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition flex items-center justify-center">✕</button></div></div><div className="flex-1 overflow-auto p-6">{lowStockItems.length === 0 ? <div className="text-center text-zinc-500 py-12"><div className="text-6xl mb-4">✅</div><div className="text-lg font-medium">Minden termék megfelelő mennyiségben van raktáron!</div></div> : <><table className="w-full text-sm mb-6"><thead className="sticky top-0 bg-zinc-900 border-b border-zinc-700"><tr className="text-left text-zinc-400"><th className="p-3">Termék</th><th className="p-3">Beszállító</th><th className="p-3 text-center">Aktuális</th><th className="p-3 text-center">Minimum</th><th className="p-3 text-center">Hiány</th><th className="p-3 text-right">Egységár</th><th className="p-3 text-right">Összesen</th></tr></thead><tbody>{lowStockItems.map(p => { const current = parseFloat(p.stock) || 0; const min = p.minStock || 5; const needed = Math.max(0, min - current); const cost = parseFloat(p.costPrice) || 0; const totalItem = needed * cost; return <tr key={p.id} className="border-b border-zinc-800 hover:bg-zinc-800/50"><td className="p-3 text-white font-medium">{p.name}</td><td className="p-3 text-zinc-400">{p.supplier || '-'}</td><td className="p-3 text-center text-red-400 font-bold">{current}</td><td className="p-3 text-center text-zinc-400">{min}</td><td className="p-3 text-center text-emerald-400 font-bold">{needed}</td><td className="p-3 text-right font-mono text-zinc-300">{new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF' }).format(cost)}</td><td className="p-3 text-right font-mono text-white font-bold">{new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF' }).format(totalItem)}</td></tr> })}</tbody></table><div className="flex justify-end"><div className="bg-emerald-500/20 border border-emerald-500/50 rounded-xl p-4"><div className="text-sm text-emerald-300 mb-1">Becsült beszerzési költség:</div><div className="text-3xl font-bold text-emerald-400">{new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF' }).format(totalCost)}</div></div></div></>}</div></div></div> })()}

            {/* INVENTORY MODE */}
            {inventoryMode && <div className="fixed inset-0 z-[90] bg-zinc-950/95 flex flex-col p-8"><div className="mb-6 flex justify-between items-center"><div><h2 className="text-4xl font-bold text-purple-400">📦 Leltár Mód</h2><p className="text-zinc-400 mt-2">Szkennelj vagy keress terméket, majd adj meg új mennyiséget</p></div><button onClick={() => setInventoryMode(false)} className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl transition text-lg font-bold">Kilépés</button></div><div className="flex flex-col gap-6 max-w-4xl mx-auto w-full"><div className="relative"><input type="text" value={inventoryScanInput} onChange={e => setInventoryScanInput(e.target.value)} placeholder="Szkenneld be a vonalkódot vagy keresd meg a terméket..." className="w-full bg-zinc-900 border-4 border-purple-500 rounded-2xl px-8 py-6 text-3xl text-white font-bold focus:outline-none focus:border-purple-400 transition" autoFocus /><span className="absolute right-6 top-1/2 -translate-y-1/2 text-4xl">🔍</span></div>{inventoryScanInput && (() => { const matches = products.filter(p => p.name.toLowerCase().includes(inventoryScanInput.toLowerCase()) || (p.sku && p.sku.toLowerCase().includes(inventoryScanInput.toLowerCase())) || (p.barcode && p.barcode.toLowerCase().includes(inventoryScanInput.toLowerCase()))); if (matches.length === 0) { return <div className="text-center text-zinc-500 text-xl py-12">Nincs találat</div> } return <div className="grid gap-4">{matches.slice(0, 5).map(p => <div key={p.id} className="bg-zinc-900 border-2 border-zinc-700 hover:border-purple-500 rounded-xl p-6 transition"><div className="flex justify-between items-start mb-4"><div><h3 className="text-2xl font-bold text-white mb-1">{p.name}</h3><p className="text-zinc-400">Cikkszám: {p.sku || '-'} | Vonalkód: {p.barcode || '-'}</p></div><div className="text-right"><div className="text-sm text-zinc-500">Jelenlegi készlet:</div><div className="text-5xl font-bold text-purple-400">{parseFloat(p.stock) || 0}</div></div></div><div className="flex gap-3"><input type="number" placeholder="Új mennyiség..." className="flex-1 bg-black border-2 border-purple-500 rounded-xl px-6 py-4 text-2xl text-white font-bold focus:outline-none" onKeyDown={e => { if (e.key === 'Enter') { const newVal = parseFloat(e.target.value); if (!isNaN(newVal)) { handleUpdateStock(p.id, newVal); setInventoryScanInput("") } } }} /><button onClick={e => { const input = e.target.previousElementSibling; if (input) { const newVal = parseFloat(input.value); if (!isNaN(newVal)) { handleUpdateStock(p.id, newVal); setInventoryScanInput("") } } }} className="px-8 py-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xl font-bold transition">✓ Mentés</button></div></div>)}</div> })()}</div></div>}

        </div>
    );
}



function App() {
    // 🧾 RECEIPT & BACKUP SETTINGS STATE
    const [showSettingsModal, setShowSettingsModal] = React.useState(false);
    const [showReceiptDesign, setShowReceiptDesign] = React.useState(false);
    const [showBackupSettings, setShowBackupSettings] = React.useState(false);

    // Számlázz.hu State
    const [showSzamlazzModal, setShowSzamlazzModal] = React.useState(false);
    const [pendingInvoiceData, setPendingInvoiceData] = React.useState(null);

    // Receipt Settings
    const [receiptSettings, setReceiptSettings] = React.useState(() => {
        const saved = localStorage.getItem('gazda_receipt_settings');
        return saved ? JSON.parse(saved) : null;
    });

    React.useEffect(() => {
        if (receiptSettings) localStorage.setItem('gazda_receipt_settings', JSON.stringify(receiptSettings));
    }, [receiptSettings]);

    // Print & Backup Configuration
    const [useDirectPrint, setUseDirectPrint] = React.useState(() => {
        return localStorage.getItem('gazda_use_direct_print') === 'true';
    });
    const [printAgentUrl, setPrintAgentUrl] = React.useState(() => {
        return localStorage.getItem('print_agent_url') || "http://localhost:8080";
    });

    // Save print settings
    React.useEffect(() => {
        localStorage.setItem('gazda_use_direct_print', useDirectPrint);
    }, [useDirectPrint]);

    React.useEffect(() => {
        localStorage.setItem('print_agent_url', printAgentUrl);
    }, [printAgentUrl]);

    // Backup Configuration
    const [backupSettings, setBackupSettings] = React.useState(() => {
        const saved = localStorage.getItem('gazda_backup_settings');
        return saved ? JSON.parse(saved) : {
            enabled: false,
            intervalMinutes: 60,
            maxFiles: 5,
            folderHandle: null,
            lastBackup: null
        };
    });

    React.useEffect(() => {
        // Persist non-handle parts
        const toSave = { ...backupSettings, folderHandle: null };
        localStorage.setItem('gazda_backup_settings', JSON.stringify(toSave));
    }, [backupSettings]);

    // BACKUP LOGIC (Using Ref to access latest state in closure)
    const backupStateRef = React.useRef(null);

    React.useEffect(() => {
        backupStateRef.current = { customers, products, orders, suppliers, supplierInvoices, loyaltySettings, backupSettings };
    }, [customers, products, orders, suppliers, supplierInvoices, loyaltySettings, backupSettings]);

    const performBackup = async (skipPrompt = false) => {
        try {
            const currentState = backupStateRef.current;
            if (!currentState.backupSettings.folderHandle && !skipPrompt) {
                alert("Kérlek először válaszd ki a mentési mappát a beállításokban!");
                setShowBackupSettings(true);
                return;
            }

            const dataToSave = {
                ...currentState,
                backupSettings: { ...currentState.backupSettings, folderHandle: null },
                timestamp: Date.now(),
                version: "1.0.0"
            };

            const fileName = `gazda_backup_${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.json`;

            if (currentState.backupSettings.folderHandle) {
                try {
                    const handle = currentState.backupSettings.folderHandle;
                    if ((await handle.queryPermission({ mode: 'readwrite' })) !== 'granted') {
                        if ((await handle.requestPermission({ mode: 'readwrite' })) !== 'granted') {
                            throw new Error("Nincs írási jogosultság a mappához.");
                        }
                    }

                    const fileHandle = await handle.getFileHandle(fileName, { create: true });
                    const writable = await fileHandle.createWritable();
                    await writable.write(JSON.stringify(dataToSave, null, 2));
                    await writable.close();

                    setBackupSettings(prev => ({ ...prev, lastBackup: Date.now() }));
                    if (!skipPrompt) alert("✅ Biztonsági mentés sikeresen elkészült!");
                } catch (e) {
                    throw e;
                }

            } else {
                const blob = new Blob([JSON.stringify(dataToSave, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }

        } catch (err) {
            console.error("Backup error:", err);
            alert("❌ Hiba a mentés során: " + err.message);
        }
    };

    // Handler for opening Szamlazz Modal
    const handleOpenSzamlazz = (data) => {
        setPendingInvoiceData(data);
        setShowSzamlazzModal(true);
    };

    // Auto-backup interval
    React.useEffect(() => {
        if (!backupSettings.enabled || !backupSettings.folderHandle) return;

        const interval = setInterval(() => {
            const last = backupSettings.lastBackup || 0;
            const diff = Date.now() - last;
            const intervalMs = backupSettings.intervalMinutes * 60 * 1000;

            if (diff >= intervalMs) {
                performBackup(true);
            }
        }, 60000);

        return () => clearInterval(interval);
    }, [backupSettings]);

    const selectBackupFolder = async () => {
        try {
            const handle = await window.showDirectoryPicker();
            setBackupSettings(prev => ({ ...prev, folderHandle: handle }));
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error("Folder selection failed:", err);
                alert("Nem sikerült megnyitni a mappaválasztót.");
            }
        }
    };

    // Customer Management State
    const [customers, setCustomers] = React.useState(() => {
        const saved = localStorage.getItem('gazda-customers');
        return saved ? JSON.parse(saved) : [];
    });
    const [showCustomerManagement, setShowCustomerManagement] = React.useState(false);
    const [showCustomerSelector, setShowCustomerSelector] = React.useState(false);
    const [selectedCartCustomer, setSelectedCartCustomer] = React.useState(null);

    // Loyalty Program Settings
    const [loyaltySettings, setLoyaltySettings] = React.useState(() => {
        const saved = localStorage.getItem('gazda-loyalty-settings');
        return saved ? JSON.parse(saved) : {
            pointsPerAmount: 100,    // 1 pont minden 100 Ft után
            pointValue: 1,           // 1 pont = 1 Ft kedvezmény
            minRedemption: 100       // Minimum 100 pont a beváltáshoz
        };
    });

    // Persist loyalty settings
    React.useEffect(() => {
        localStorage.setItem('gazda-loyalty-settings', JSON.stringify(loyaltySettings));
    }, [loyaltySettings]);

    // Persist customers
    React.useEffect(() => {
        localStorage.setItem('gazda-customers', JSON.stringify(customers));
    }, [customers]);
    const [activeCategory, setActiveCategory] = React.useState("Gazdabolt");
    const [search, setSearch] = React.useState("");
    const [cart, setCart] = React.useState([]);
    const [cashRegisterId] = React.useState("Kassza 1");
    const [cashierName] = React.useState("Bejelentkezett: Péter");

    // Product Management State
    const [showProductManagement, setShowProductManagement] = React.useState(false);

    // Supplier Management State
    const [suppliers, setSuppliers] = React.useState(() => {
        const saved = localStorage.getItem('gazda-suppliers');
        return saved ? JSON.parse(saved) : [];
    });
    const [showSupplierManagement, setShowSupplierManagement] = React.useState(false);

    // Linked Products State
    const [showLinkedProductsModal, setShowLinkedProductsModal] = React.useState(false);
    const [currentLinkedParent, setCurrentLinkedParent] = React.useState(null);

    // Variant Selection State
    const [showVariantSelector, setShowVariantSelector] = React.useState(false);
    const [variantParent, setVariantParent] = React.useState(null);




    // Stock Management State
    const [showStockManagement, setShowStockManagement] = React.useState(false);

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

    // Stock Receipt (Incoming Invoice) Management State
    const [supplierInvoices, setSupplierInvoices] = React.useState(() => {
        const saved = localStorage.getItem('gazda-supplier-invoices');
        return saved ? JSON.parse(saved) : [];
    });
    const [showStockReceiptManagement, setShowStockReceiptManagement] = React.useState(false);

    // Save supplier invoices to localStorage
    React.useEffect(() => {
        localStorage.setItem('gazda-supplier-invoices', JSON.stringify(supplierInvoices));
    }, [supplierInvoices]);

    // Alert Modal State
    const [alertMessage, setAlertMessage] = React.useState(null);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = React.useState(false);

    // Refs for dynamic alignment
    const searchInputRef = React.useRef(null);
    const numpadRef = React.useRef(null);
    const lastKeyTimeRef = React.useRef(0); // Scanner Detection Ref
    const scannerLockoutRef = React.useRef(0); // Scanner Lockout Ref

    // 🖥️ CUSTOMER DISPLAY SYNC (Updated to use Print Agent API)
    // Send cart data to Customer Display via Agent
    const sendToDisplay = React.useCallback((cartData = cart, totalData, paymentState = null) => {
        // Calculate total if not provided
        const currentTotal = totalData !== undefined ? totalData : cartData.reduce((sum, item) => sum + (item.product.retailPrice || item.product.price) * item.qty, 0);

        const payload = {
            cart: cartData,
            total: currentTotal,
            paymentState: paymentState
        };

        const agent = printAgentUrl || "http://localhost:8080";
        fetch(`${agent}/api/display/update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        }).catch(() => { });
    }, [cart, printAgentUrl]);

    // Send updates whenever cart changes
    React.useEffect(() => {
        if (!isPaymentModalOpen) {
            sendToDisplay();
        }
    }, [cart, isPaymentModalOpen, sendToDisplay]);

    // Cart Panel Resize State
    const [cartWidth, setCartWidth] = React.useState(() => {
        const saved = localStorage.getItem("gazda_pos_cart_width");
        return saved ? parseInt(saved, 10) : 480;
    });

    const [isResizing, setIsResizing] = React.useState(false);
    const [transactionMode, setTransactionMode] = React.useState('receipt'); // 'receipt' | 'invoice'

    const [showBillingoInvoiceModal, setShowBillingoInvoiceModal] = React.useState(false);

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

    // Initialize products from LocalStorage or mock data
    const [products, setProducts] = React.useState(() => {
        const saved = localStorage.getItem("gazda_pos_products");
        const loadedProducts = saved ? JSON.parse(saved) : mockProducts;
        // Migrate products to ensure all fields are present
        return migrateProducts(loadedProducts);
    });

    // Save products to LocalStorage whenever they change
    React.useEffect(() => {
        localStorage.setItem("gazda_pos_products", JSON.stringify(products));
    }, [products]);

    // Initialize categories from LocalStorage or mock data
    const [categories, setCategories] = React.useState(() => {
        const saved = localStorage.getItem("gazda_pos_categories");
        const loaded = saved ? JSON.parse(saved) : ["Gazdabolt", "Festék", "Barkács", "Háztartás", "Kertészet"];

        // Migration: Convert strings to objects
        return loaded.map(c => {
            if (typeof c === 'string') {
                return {
                    id: c.toLowerCase().replace(/\s+/g, '-'),
                    name: c,
                    parentId: null,
                    color: '#10b981',
                    icon: '📦'
                };
            }
            return c;
        });
    });

    // Save categories to LocalStorage whenever they change
    React.useEffect(() => {
        localStorage.setItem("gazda_pos_categories", JSON.stringify(categories));
    }, [categories]);

    // Mobile view state: 'cart' | 'products'
    const [mobileView, setMobileView] = React.useState("products");

    // Kijelölt tétel + numerikus billentyűzet értéke
    const [selectedItemId, setSelectedItemId] = React.useState(null);
    const [keypadValue, setKeypadValue] = React.useState("");
    const [shouldOverwriteKeypad, setShouldOverwriteKeypad] = React.useState(false);
    const [showKeypadModal, setShowKeypadModal] = React.useState(false);
    const [showManagementPanel, setShowManagementPanel] = React.useState(false);
    const [isForcedQuantity, setIsForcedQuantity] = React.useState(false); // Default Quantity Logic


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
        { id: 5, icon: "📄", label: "Dokumentumok", description: "Számlák, nyugták", action: () => setShowStockReceiptManagement(true) },
        { id: 6, icon: "💲", label: "Árazás", description: "Árlisták, árrések" },
        { id: 7, icon: "🎯", label: "Akciók / Promóciók", description: "Kedvezmények, kampányok" },
        { id: 8, icon: "👤", label: "Ügyfelek", description: "Törzsvásárlók, hűségprogram", action: () => setShowCustomerManagement(true) },
        { id: 9, icon: "🚚", label: "Beszállítók", description: "Partnerek, beszerzés", action: () => setShowSupplierManagement(true) },
        { id: 13, icon: "📥", label: "Bejövő Számlák", description: "Készlet Bevételezés, Bejövő számlák", action: () => setShowStockReceiptManagement(true) },
        {
            id: 14,
            icon: "📦",
            label: "Készletkezelő",
            description: "Raktárkészlet, leltár, készletérték",
            action: () => setShowStockManagement(true)
        },
        { id: 10, icon: "🖨️", label: "Nyomtatók és Eszközök", description: "Nyomtatók, vonalkód olvasók" },
        { id: 11, icon: "⚙️", label: "Beállítások", description: "Cég adatok, áfa, általános" }
    ];

    // Stock History State
    const [stockMovements, setStockMovements] = React.useState(() => {
        const saved = localStorage.getItem("gazda_pos_stock_movements");
        return saved ? JSON.parse(saved) : [];
    });

    React.useEffect(() => {
        localStorage.setItem("gazda_pos_stock_movements", JSON.stringify(stockMovements));
    }, [stockMovements]);

    // Helper to log stock movements
    const addStockMovement = (productId, delta, reason, note = "", currentStock = 0) => {
        const product = products.find(p => p.id === productId);
        if (!product) return;

        const newMovement = {
            id: Date.now() + Math.random().toString(),
            date: Date.now(),
            productId: productId,
            productName: product.name,
            sku: product.sku,
            type: delta < 0 ? 'out' : 'in', // 'in' or 'out'
            delta: delta,
            reason: reason, // 'sale', 'adjustment', 'restock'
            note: note,
            stockAfter: (currentStock || 0) + delta,
            user: "Admin" // Placeholder for user system
        };

        setStockMovements(prev => [newMovement, ...prev].slice(0, 1000)); // Keep last 1000 main events
    };

    // 🔢 NUMERIKUS BILLENTYŰZET LOGIKA
    const handleKeypadPress = (digit) => {
        if (shouldOverwriteKeypad) {
            setKeypadValue(String(digit));
            setShouldOverwriteKeypad(false);
        } else {
            setKeypadValue((prev) => {
                const str = String(prev || "");
                if (str.length >= 8) return str; // Increased limit for decimals

                // Handle Decimal
                if (digit === '.') {
                    if (str.includes('.')) return str; // Prevent multiple dots
                    return str === "" ? "0." : str + ".";
                }

                // Handle Double Zero
                if (digit === '00') {
                    if (str === "0" || str === "") return "0";
                    return str + "00";
                }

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
        setIsForcedQuantity(false); // Reset forced quantity state
        if (!selectedItemId || keypadValue === "") return;
        const qty = parseFloat(keypadValue); // Changed to parseFloat for decimals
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

    const addToCart = (product, bypassVariantCheck = false) => {
        // BLOCK: If waiting for quantity input, prevent adding new items
        if (isForcedQuantity) {
            return;
        }

        // Check for variants
        if (!bypassVariantCheck) {
            const variants = products.filter(p => p.parentId === product.id && p.isActive !== false);
            if (variants.length > 0) {
                setVariantParent(product);
                setShowVariantSelector(true);
                return;
            }
        }

        // Determine quantity to add
        let qtyToAdd = 1;
        let usedKeypadValue = false;

        // If NO item is selected and we have a keypad value, use it as quantity
        if (selectedItemId === null && keypadValue && !isNaN(parseFloat(keypadValue))) {
            const parsed = parseFloat(keypadValue);
            if (parsed > 0) {
                qtyToAdd = parsed;
                usedKeypadValue = true;
            }
        }

        // DEFAULT QUANTITY LOGIC
        if (product.useDefaultQuantity === false && !usedKeypadValue) {
            // Force Quantity Input
            setCart((prev) => {
                const existing = prev.find((item) => item.product.id === product.id);
                if (existing) return prev; // Don't change qty yet
                return [...prev, { product, qty: 0 }]; // Add placeholder
            });

            // Setup Numpad interaction
            const existingItem = cart.find(i => i.product.id === product.id);
            setSelectedItemId(product.id);
            setKeypadValue(existingItem && existingItem.qty > 0 ? String(existingItem.qty) : "");
            setIsForcedQuantity(true);
            setShouldOverwriteKeypad(true);

            // Blur search to prevent interference
            if (searchInputRef.current) searchInputRef.current.blur();
            return; // Stop here, wait for keypad input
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
        setShouldOverwriteKeypad(false);

        // Focus search
        focusSearch();
    };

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
        setSelectedCartCustomer(null);
    };

    // 💰 KEDVEZMÉNY KEZELÉS
    const [showDiscountModal, setShowDiscountModal] = React.useState(false);

    const applySmartDiscount = ({ scope, type, value, base }) => {
        if (cart.length === 0) return;

        if (scope === 'cart') {
            setCart(prev => prev.map(item => {
                const basePrice = item.product.retailPrice || item.product.price;
                let discountedPrice = basePrice;

                if (type === 'percent') {
                    // Use net or gross base for percentage calculation
                    const priceBase = base === 'net' ? Math.round(basePrice / 1.27) : basePrice;
                    const discountAmount = Math.round(priceBase * (value / 100));
                    discountedPrice = basePrice - discountAmount;
                } else if (type === 'amount') {
                    // One way to handle cart amount is pro-rata
                    const totalCartValue = prev.reduce((sum, i) => sum + (i.product.retailPrice || i.product.price) * i.qty, 0);
                    if (totalCartValue > 0) {
                        const ratio = value / totalCartValue;
                        discountedPrice = Math.round(basePrice * (1 - ratio));
                    }
                }

                const isReset = value === 0 || value === "" || isNaN(value);

                return {
                    ...item,
                    product: {
                        ...item.product,
                        retailPrice: basePrice,
                        price: isReset ? basePrice : discountedPrice,
                        salePrice: isReset ? null : discountedPrice,
                        discountInfo: isReset ? null : { type, value, base: base || 'gross' }
                    }
                };
            }));
        } else if (scope === 'item' && selectedItemId) {
            setCart(prev => prev.map(item => {
                if (item.product.id !== selectedItemId) return item;

                const basePrice = item.product.retailPrice || item.product.price;
                let discountedPrice = basePrice;

                if (type === 'percent') {
                    // Use net or gross base for percentage calculation
                    const priceBase = base === 'net' ? Math.round(basePrice / 1.27) : basePrice;
                    const discountAmount = Math.round(priceBase * (value / 100));
                    discountedPrice = basePrice - discountAmount;
                } else if (type === 'amount') {
                    discountedPrice = Math.max(0, basePrice - value);
                }

                const isReset = value === 0 || value === "" || isNaN(value);

                return {
                    ...item,
                    product: {
                        ...item.product,
                        retailPrice: basePrice,
                        price: isReset ? basePrice : discountedPrice,
                        salePrice: isReset ? null : discountedPrice,
                        discountInfo: isReset ? null : { type, value, base: base || 'gross' }
                    }
                };
            }));
        }

        setShowDiscountModal(false);
    };

    // Auto-apply customer's discount when selected
    React.useEffect(() => {
        if (cart.length === 0) return;

        if (selectedCartCustomer && selectedCartCustomer.discount > 0) {
            // Apply customer's percentage discount to cart
            applySmartDiscount({
                scope: 'cart',
                type: 'percent',
                value: selectedCartCustomer.discount,
                base: 'gross'
            });
        } else if (!selectedCartCustomer) {
            // Remove discount when customer is deselected - reset prices
            applySmartDiscount({
                scope: 'cart',
                type: 'percent',
                value: 0,
                base: 'gross'
            });
        }
    }, [selectedCartCustomer]);

    const subtotal = cart.reduce(
        (sum, item) => sum + item.product.price * item.qty,
        0
    );
    const vatRate = 0.27;
    const vatAmount = Math.round(subtotal - subtotal / (1 + vatRate));
    const total = subtotal;

    const formatHuf = (value) => {
        if (typeof value !== 'number' || isNaN(value)) return "0 Ft";
        try {
            return value.toLocaleString("hu-HU", { style: "currency", currency: "HUF" });
        } catch (e) {
            return value + " Ft";
        }
    };

    const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);

    const handlePayment = (mode = 'receipt') => {
        if (!cart.length) return;
        setTransactionMode(mode);
        setIsPaymentModalOpen(true);
    };

    const handleProceedToInvoice = (paymentData) => {
        setIsPaymentModalOpen(false);
        setPendingInvoiceData(paymentData);
        setShowBillingoInvoiceModal(true);
    };

    const handleBillingoInvoiceCreated = (newInvoice) => {
        setPendingInvoiceData(null);
        setShowBillingoInvoiceModal(false);
        clearCart();
        setAlertMessage("✅ Számla sikeresen beküldve a Billingo-ba!");
    };

    // 🖨️ NYOMTATÁS LOGIKA
    const printReceipt = async (transactionData) => {
        if (!useDirectPrint) {
            console.log("Direct print disabled, skipping.");
            setAlertMessage("⚠️ A közvetlen nyomtatás ki van kapcsolva a Beállításokban!");
            return;
        }

        const payload = {
            items: (transactionData.items || cart).map(item => ({
                name: item.product?.name || item.name || "Ismeretlen termék",
                qty: item.qty || 1,
                price: item.product?.price || item.price || 0,
                unit: (item.product?.unit || item.unit || "db").toLowerCase(), // Normalize unit
                sku: item.product?.sku || item.sku || "",
                product: item.product // Keep original for reference if needed
            })),
            total: transactionData.total || total,
            discount: 0, // Calculate if needed
            payments: transactionData.payments || [],
            cashier: cashierName,
            date: new Date().toISOString(),
            orderNumber: `ORD-${Date.now().toString().slice(-6)}`,
            // Use saved settings OR defaults if null (Fixes "No Receipt Sections Found")
            settings: (receiptSettings && receiptSettings.sections) ? receiptSettings : { sections: DEFAULT_RECEIPT_SECTIONS, fontScale: 1 },
            roundedTotal: transactionData.roundedTotal || transactionData.total || total,
            change: transactionData.change || 0,
            customer: selectedCartCustomer
        };

        try {
            console.log("🖨️ Sending print job...", payload);
            const res = await fetch(`${printAgentUrl}/print`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error("Print agent error");
            console.log("✅ Print job sent!");
        } catch (err) {
            console.error("Printing failed:", err);
            setAlertMessage("⚠️ Nyomtatási hiba: " + err.message);
        }
    };

    // 🎹 GLOBAL KEYBOARD LISTENER (Forced Quantity Logic)
    React.useEffect(() => {
        const handleGlobalKeyDown = (e) => {
            if (isForcedQuantity) {
                // Allow F-keys
                if (e.key.startsWith('F')) return;

                const now = Date.now();
                const timeDiff = now - lastKeyTimeRef.current;
                lastKeyTimeRef.current = now;

                // 1. LOCKOUT CHECK: If scanner was detected recently, BLOCK EVERYTHING
                if (now < scannerLockoutRef.current) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }

                // 2. SPEED CHECK: Detect Scanner
                // If ANY key arrives too fast (< 75ms), trigger Lockout and WIPE input
                if (timeDiff < 75) {
                    // Activate Lockout for 500ms
                    scannerLockoutRef.current = now + 500;

                    // WIPE existing input (removes the first digit that might have slipped through)
                    setKeypadValue("");

                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }

                // Intercept Numeric Keys
                if (/^[0-9.]$/.test(e.key)) {
                    e.preventDefault();
                    e.stopPropagation();
                    handleKeypadPress(e.key);
                    return;
                }
                // Intercept Backspace
                if (e.key === 'Backspace') {
                    e.preventDefault();
                    e.stopPropagation();
                    handleKeypadBackspace();
                    return;
                }
                // Intercept Enter
                if (e.key === 'Enter') {
                    e.preventDefault();
                    e.stopPropagation();
                    handleKeypadApply();
                    return;
                }

                // Block other keys
                e.preventDefault();
                e.stopPropagation();
            }
        };

        window.addEventListener('keydown', handleGlobalKeyDown, true);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown, true);
    }, [isForcedQuantity, keypadValue, shouldOverwriteKeypad]);

    // 🔍 KERESŐ ÉS FÓKUSZ LOGIKA
    const focusSearch = () => {
        if (searchInputRef.current) {
            searchInputRef.current.focus();
        }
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
            } else {
                setAlertMessage("Nincs ilyen termék!");
                setSearch("");
            }
        }
    };

    // Automatikus fókusz logika
    React.useEffect(() => {
        const isAnyModalOpen =
            showManagementPanel ||
            showProductManagement ||
            showKeypadModal ||
            alertMessage ||
            showCustomerManagement ||
            showCustomerSelector ||
            showDiscountModal ||
            showSupplierManagement ||
            showStockReceiptManagement ||
            showOrderManagement ||
            showBillingoInvoiceModal ||
            showSzamlazzModal ||
            showLinkedProductsModal ||
            showVariantSelector ||
            isForcedQuantity ||
            isPaymentModalOpen;

        if (!isAnyModalOpen) {
            focusSearch();
        }
    }, [
        cart,
        mobileView,
        keypadValue,
        showManagementPanel,
        showProductManagement,
        showKeypadModal,
        alertMessage,
        showCustomerManagement,
        showCustomerSelector,
        showDiscountModal,
        showSupplierManagement,
        showStockReceiptManagement,
        showOrderManagement,
        showBillingoInvoiceModal,
        showSzamlazzModal,
        showLinkedProductsModal,
        showVariantSelector,
        isPaymentModalOpen
    ]);

    return (
        <div className="h-screen bg-zinc-950 text-zinc-50 flex flex-col">
            {/* Header */}
            <header className="relative z-50 flex items-center justify-between px-3 sm:px-6 py-2 sm:py-3 border-b border-zinc-800 bg-zinc-900/70 backdrop-blur">
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    {/* Hamburger Menu Button */}
                    <button
                        onClick={() => setShowManagementPanel(true)}
                        className="h-10 w-10 flex items-center justify-center rounded-lg bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 hover:border-emerald-500 transition text-zinc-300 hover:text-emerald-400"
                        title="Menedzsment panel"
                    >
                        ☰
                    </button>

                    <div className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-emerald-500 text-zinc-900 font-bold text-lg sm:text-xl">
                        G+
                    </div>
                    <div>
                        <div className="text-sm sm:text-lg font-semibold tracking-wide">
                            Gazda Plusz – Kassza
                        </div>
                        <div className="hidden sm:block text-xs text-zinc-400">
                            Gazdabolt • Festék • Barkács • Háztartás
                        </div>
                    </div>
                </div>

                {/* Customer Display Button */}
                <button
                    onClick={() => window.open('customer-display.html', 'CustomerDisplay', 'width=1920,height=1080')
                    }
                    className="hidden md:flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 transition text-white font-medium shadow-lg"
                    title="Vevő kijelző megnyitása"
                >
                    <span className="text-xl">🖥️</span>
                    <span>Vevő kijelző</span>
                </button >

                {/* Kereső sáv */}
                < div className="flex-1 max-w-xl hidden sm:block mx-4" >
                    <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">
                            🔍
                        </span>
                        <input
                            ref={searchInputRef}
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={handleSearchKeyDown}
                            placeholder="Keresés termékre vagy vonalkódra..."
                            className="w-full bg-zinc-800 border border-zinc-700 rounded-xl py-2 pl-10 pr-4 text-zinc-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                            autoFocus
                        />

                        {/* Keresési Találatok Dropdown */}
                        {search.length > 0 && (
                            <div className="absolute top-full left-0 right-0 mt-2 bg-zinc-800 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden z-50 max-h-96 overflow-y-auto">
                                {products.filter(p =>
                                    p.name.toLowerCase().includes(search.toLowerCase()) ||
                                    p.sku.toLowerCase().includes(search.toLowerCase())
                                ).length === 0 ? (
                                    <div className="p-4 text-zinc-400 text-center text-sm">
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
                                            className="w-full text-left px-4 py-3 border-b border-zinc-700/50 hover:bg-zinc-700 transition flex justify-between items-center group"
                                        >
                                            <div>
                                                <div className="font-medium text-zinc-200 group-hover:text-emerald-400 transition">{product.name}</div>
                                                <div className="text-xs text-zinc-400">{product.sku}</div>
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
                </div >

                <div className="hidden sm:flex items-center gap-6 text-sm shrink-0">
                    <div className="px-3 py-1 rounded-full bg-zinc-800 border border-zinc-700">
                        {cashRegisterId}
                    </div>
                    <div className="text-zinc-300">{cashierName}</div>
                </div>
            </header >

            {/* Management Panel */}
            {
                showManagementPanel && (
                    <div className="fixed inset-0 z-50 flex">

                        {/* Overlay */}
                        <div
                            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                            onClick={() => setShowManagementPanel(false)}
                        />

                        {/* Slide-in Panel */}
                        <div className="relative w-80 h-full bg-zinc-900 border-r border-zinc-700 shadow-2xl overflow-y-auto animate-slide-in-left">
                            {/* Header */}
                            <div className="p-4 border-b border-zinc-700 flex justify-between items-center sticky top-0 bg-zinc-900 z-10">
                                <h2 className="text-xl font-bold">Menedzsment</h2>
                                <button
                                    onClick={() => setShowManagementPanel(false)}
                                    className="h-8 w-8 flex items-center justify-center rounded-lg  bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-red-400 transition text-xl"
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
                                        className="w-full text-left p-4 rounded-xl bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 hover:border-emerald-500/50 transition group"
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="text-2xl">{item.icon}</span>
                                            <div className="flex-1">
                                                <div className="font-medium text-zinc-200 group-hover:text-emerald-400 transition">{item.label}</div>
                                                <div className="text-xs text-zinc-400">{item.description}</div>
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Product Management Modal */}
            {
                showProductManagement && (
                    <ProductManagement
                        onClose={() => setShowProductManagement(false)}
                        products={products}
                        setProducts={setProducts}
                        categories={categories}
                        setCategories={setCategories}
                        suppliers={suppliers}
                        cart={cart}
                        setCart={setCart}
                    />
                )
            }

            {/* Mobile tab navigation */}
            <div className="sm:hidden flex border-b border-zinc-800 bg-zinc-900/60">
                <button
                    onClick={() => setMobileView("products")}
                    className={`flex-1 py-3 text-sm font-medium transition ${mobileView === "products"
                        ? "text-emerald-400 border-b-2 border-emerald-500"
                        : "text-zinc-400"
                        }`}
                >
                    Kassza
                </button>
                <button
                    onClick={() => setMobileView("cart")}
                    className={`flex-1 py-3 text-sm font-medium transition ${mobileView === "cart"
                        ? "text-emerald-400 border-b-2 border-emerald-500"
                        : "text-zinc-400"
                        }`}
                >
                    Kosár {cart.length > 0 && `(${cart.length})`}
                </button>
            </div>

            {/* Main content */}
            <main className="flex-1 flex flex-col sm:flex-row overflow-hidden">
                {/* Left: cart */}
                <section
                    className={`${mobileView === "cart" ? "flex" : "hidden"
                        } sm:flex w-full flex-col bg-zinc-950/80 relative`}
                    style={{ width: window.innerWidth >= 640 ? `${cartWidth}px` : '100%' }}
                >
                    {/* Resize Handle - only visible on desktop */}
                    <div
                        onMouseDown={handleResizeMouseDown}
                        className="hidden sm:block absolute top-0 right-0 w-1 h-full bg-zinc-800 hover:bg-emerald-500 cursor-col-resize z-10 transition-colors"
                        style={{
                            width: isResizing ? '3px' : '1px',
                            backgroundColor: isResizing ? 'rgb(16, 185, 129)' : ''
                        }}
                    />
                    {/* Cart header */}
                    <div className="p-3 sm:p-4 border-b border-zinc-800 flex items-center justify-between">
                        <div>
                            <div className="text-sm font-semibold">Aktuális kosár</div>
                            <div className="text-xs text-zinc-400">
                                {cart.length} tétel • {totalQty} db
                            </div>
                        </div>
                        <button
                            onClick={clearCart}
                            className="text-xs px-3 py-2 min-h-touch rounded-full border border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:border-zinc-500 transition"
                        >
                            Ürítés
                        </button>
                    </div>

                    {/* Cart items */}
                    <div className="flex-1 overflow-auto p-3 sm:p-4 space-y-2">
                        {cart.length === 0 ? (
                            <div className="text-sm text-zinc-500">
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
                                            "flex items-center justify-between rounded-xl bg-zinc-900 px-3 py-3 sm:py-2 text-sm cursor-pointer border " +
                                            (isSelected
                                                ? "border-emerald-500/80 shadow-[0_0_0_1px_rgba(16,185,129,0.6)]"
                                                : "border-zinc-800 hover:border-zinc-700")
                                        }
                                    >
                                        <div className="flex-1 min-w-0">
                                            <div className="font-bold text-base text-zinc-100 truncate pb-1 flex items-center gap-2">
                                                {item.product.name}
                                                {item.product.salePrice && (
                                                    <span className="text-xs px-2 py-1 rounded-md bg-red-500/30 text-red-400 border border-red-500/40 font-black flex items-center gap-1">
                                                        {item.product.discountInfo ? (
                                                            <>
                                                                <span>-{item.product.discountInfo.value}{item.product.discountInfo.type === 'percent' ? '%' : ' Ft'}</span>
                                                                {item.product.discountInfo.base === 'net' && (
                                                                    <span className="text-zinc-400 font-normal text-[10px]">Net.</span>
                                                                )}
                                                            </>
                                                        ) : (
                                                            <span>-{Math.round((1 - item.product.price / item.product.retailPrice) * 100)}%</span>
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-sm font-medium flex flex-wrap items-center gap-2">
                                                {item.product.salePrice ? (
                                                    <>
                                                        <span className="text-zinc-400 font-semibold line-through opacity-50">{formatHuf(item.product.retailPrice)}</span>
                                                        <span className="text-zinc-500 text-xs">→</span>
                                                        <span className="text-emerald-400 font-bold">{formatHuf(item.product.price)}</span>
                                                        <span className="text-zinc-500 text-[10px]">/ {item.product.unit || 'db'}</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <span className="text-zinc-300">{formatHuf(item.product.price)}</span>
                                                        <span className="text-zinc-500 text-[10px]">/ {item.product.unit || 'db'}</span>
                                                    </>
                                                )}
                                            </div>
                                            {item.product.linkedProducts?.length > 0 && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setCurrentLinkedParent(item.product);
                                                        setShowLinkedProductsModal(true);
                                                    }}
                                                    className="mt-1 text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30 transition flex items-center gap-1 w-fit"
                                                >
                                                    🔗 Kapcsolódó: {item.product.linkedProducts.length} db
                                                </button>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2 ml-2">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    updateQty(item.product.id, -1);
                                                }}
                                                className="h-11 w-11 min-h-touch min-w-touch rounded-full bg-zinc-800 flex items-center justify-center text-xl leading-none hover:bg-zinc-700 active:bg-zinc-600"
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
                                                className="h-11 w-11 min-h-touch min-w-touch rounded-full bg-emerald-500 flex items-center justify-center text-xl leading-none text-zinc-950 hover:bg-emerald-400 active:bg-emerald-300"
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
                                            className="ml-2 min-h-touch min-w-touch flex items-center justify-center text-lg text-zinc-500 hover:text-red-400"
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
                    <div className="sm:hidden border-t border-zinc-800 p-3 bg-zinc-900/90 space-y-2">
                        <button
                            onClick={() => handlePayment("cash")}
                            className="w-full rounded-xl bg-emerald-500 text-zinc-950 text-base font-semibold py-4 min-h-touch hover:bg-emerald-400 active:bg-emerald-300 disabled:bg-zinc-600 disabled:text-zinc-300 transition"
                            disabled={!cart.length}
                        >
                            💵 Készpénz
                        </button>
                        <button
                            onClick={() => handlePayment("card")}
                            className="w-full rounded-xl bg-sky-500 text-zinc-950 text-base font-semibold py-4 min-h-touch hover:bg-sky-400 active:bg-sky-300 disabled:bg-zinc-600 disabled:text-zinc-300 transition"
                            disabled={!cart.length}
                        >
                            💳 Bankkártya
                        </button>
                        <button
                            onClick={() => handlePayment("invoice")}
                            className="w-full rounded-xl bg-amber-500 text-zinc-950 text-base font-semibold py-4 min-h-touch hover:bg-amber-400 active:bg-amber-300 disabled:bg-zinc-600 disabled:text-zinc-300 transition"
                            disabled={!cart.length}
                        >
                            📄 Számla kiállítása
                        </button>
                    </div>
                </section>

                {/* Right: Two Column Layout */}
                <section className={`${mobileView === "products" ? "flex" : "hidden"} sm:flex flex-1 flex-col bg-zinc-900/40`}>

                    {/* Totals - Moved to Top */}
                    <div className="border-b border-zinc-800 p-4 space-y-3 bg-zinc-900/60">
                        <div className="flex justify-between text-xs text-zinc-400">
                            <span>Nettó (27% áfa mellett)</span>
                            <span>
                                {formatHuf(Math.round(subtotal / (1 + vatRate)))}
                            </span>
                        </div>
                        <div className="flex justify-between text-xs text-zinc-400">
                            <span>Áfa (27%)</span>
                            <span>{formatHuf(vatAmount)}</span>
                        </div>
                        <div className="flex justify-between text-xl font-bold mt-1 text-emerald-400">
                            <span>Végösszeg</span>
                            <span>{formatHuf(total)}</span>
                        </div>
                    </div>

                    <div className="flex-1 flex flex-col sm:flex-row gap-4 p-4 overflow-y-auto">

                        {/* Left Column: Numpad */}
                        <div className="flex-1 flex flex-col justify-end max-w-md mx-auto w-full">
                            <div className="rounded-xl border border-zinc-700 bg-zinc-900/80 p-4 shadow-lg flex flex-col">
                                <div className="flex justify-between items-center mb-4 shrink-0">
                                    <div className="text-sm text-zinc-400">
                                        Numerikus billentyűzet
                                    </div>
                                    <div className="text-xs text-zinc-300">
                                        {selectedItemId
                                            ? "Kijelölt tétel mennyisége"
                                            : "Válassz egy tételt a kosárban"}
                                    </div>
                                </div>
                                {isForcedQuantity && (
                                    <div className="text-red-500 font-bold text-center mb-2 animate-pulse bg-red-500/10 py-1 rounded-lg border border-red-500/20">
                                        ⚠️ Kérlek adj meg mennyiséget!
                                    </div>
                                )}
                                <div className="mb-4 flex items-center justify-between gap-3 shrink-0">
                                    <div className={`flex-1 text-2xl font-mono tracking-widest bg-zinc-950 border rounded-xl px-4 py-2 text-right transition-all ${isForcedQuantity
                                        ? 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)] text-red-400'
                                        : 'border-zinc-700 text-emerald-400'
                                        }`}>
                                        {keypadValue || "0"}
                                    </div>
                                    <button
                                        onClick={handleKeypadApply}
                                        disabled={!selectedItemId || !keypadValue}
                                        className="px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 font-bold disabled:bg-zinc-700 disabled:text-zinc-400 hover:bg-emerald-400 transition"
                                    >
                                        OK
                                    </button>
                                </div>
                                <div className="grid grid-cols-3 gap-3 text-lg">
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                                        <button
                                            key={n}
                                            onClick={() => handleKeypadPress(n)}
                                            className="h-20 rounded-xl bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 transition font-medium border border-zinc-700/50"
                                        >
                                            {n}
                                        </button>
                                    ))}
                                    <button
                                        onClick={() => handleKeypadPress("00")}
                                        className="h-20 rounded-xl bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 transition font-medium border border-zinc-700/50"
                                    >
                                        00
                                    </button>
                                    <button
                                        onClick={() => handleKeypadPress(0)}
                                        className="h-20 rounded-xl bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 transition font-medium border border-zinc-700/50"
                                    >
                                        0
                                    </button>
                                    <button
                                        onClick={handleKeypadBackspace}
                                        className="h-20 rounded-xl bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 transition font-medium border border-amber-500/30 text-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.15)] hover:shadow-[0_0_20px_rgba(251,191,36,0.3)]"
                                    >
                                        ⌫
                                    </button>

                                    {/* New Row: 00, ., Enter */}
                                    <button
                                        onClick={handleKeypadClear}
                                        className="h-20 rounded-xl bg-red-900/20 text-red-500 hover:bg-red-900/40 active:bg-red-900/50 transition font-bold border border-red-900/30"
                                    >
                                        C
                                    </button>
                                    <button
                                        onClick={() => handleKeypadPress(".")}
                                        className="h-20 rounded-xl bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 transition font-medium border border-zinc-700/50"
                                    >
                                        .
                                    </button>
                                    <button
                                        onClick={handleKeypadApply}
                                        className="h-20 rounded-xl bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 active:bg-emerald-500/40 transition font-bold border border-emerald-500/30"
                                    >
                                        ↵
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Function Buttons + Invoice + Payment */}
                        <div className="flex-1 flex flex-col justify-end max-w-md mx-auto w-full gap-4">
                            <div className="grid grid-cols-2 gap-3 shrink-0">
                                <button
                                    onClick={() => setShowDiscountModal(true)}
                                    className="h-24 px-2 rounded-xl bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 hover:border-emerald-500/50 transition flex flex-col items-center justify-center gap-1 text-zinc-300 font-medium text-sm"
                                >
                                    <span className="text-2xl">💰</span> Kedvezmény
                                </button>
                                <button
                                    onClick={() => setShowCustomerSelector(true)}
                                    className={`h-24 px-2 rounded-xl border transition flex flex-col items-center justify-center gap-1 font-medium text-sm ${selectedCartCustomer
                                        ? 'bg-purple-500/20 border-purple-500/50 text-purple-300'
                                        : 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700 hover:border-emerald-500/50 text-zinc-300'
                                        } `}
                                >
                                    <span className="text-2xl">{selectedCartCustomer?.isVip ? '👑' : '👤'}</span>
                                    {selectedCartCustomer ? (
                                        <span className="text-xs text-center leading-tight truncate w-full px-1">
                                            {selectedCartCustomer.name}
                                            {selectedCartCustomer.discount > 0 && <span className="text-emerald-400"> ({selectedCartCustomer.discount}%)</span>}
                                        </span>
                                    ) : (
                                        <span>Vásárló</span>
                                    )}
                                </button>
                                <button className="h-24 px-2 rounded-xl bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 hover:border-emerald-500/50 transition flex flex-col items-center justify-center gap-1 text-zinc-300 font-medium text-sm">
                                    <span className="text-2xl">📝</span> Megjegyzés
                                </button>
                                <button className="h-24 px-2 rounded-xl bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 hover:border-emerald-500/50 transition flex flex-col items-center justify-center gap-1 text-zinc-300 font-medium text-xs sm:text-sm">
                                    <span className="text-2xl">💾</span> <span className="text-center leading-tight">Mentés /<br />Visszahívás</span>
                                </button>
                                <button className="h-24 px-2 rounded-xl bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 hover:border-emerald-500/50 transition flex flex-col items-center justify-center gap-1 text-zinc-300 font-medium text-sm">
                                    <span className="text-2xl">↩️</span> Visszatérít
                                </button>
                                <button
                                    onClick={() => setShowSettingsModal(true)}
                                    className="h-24 px-2 rounded-xl bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 hover:border-emerald-500/50 transition flex flex-col items-center justify-center gap-1 text-zinc-300 font-medium text-sm"
                                >
                                    <span className="text-2xl">⚙️</span> Beállítás
                                </button>
                            </div>



                            <button
                                onClick={() => handlePayment("cash")}
                                className="w-full h-32 rounded-xl bg-emerald-500 text-zinc-950 text-2xl font-bold hover:bg-emerald-400 active:bg-emerald-300 shadow-lg shadow-emerald-900/20 transition flex items-center justify-center gap-3"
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
                selectedCartCustomer={selectedCartCustomer}
                customers={customers}
                setCustomers={setCustomers}
                loyaltySettings={loyaltySettings}
            />

            <DiscountModal
                isOpen={showDiscountModal}
                onClose={() => setShowDiscountModal(false)}
                onApplyDiscount={applySmartDiscount}
                selectedItemName={selectedItemId ? (cart.find(i => i.product.id === selectedItemId)?.product.name || null) : null}
            />

            {/* Mobile Keypad Modal */}
            {
                showKeypadModal && (
                    <div className="sm:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end">
                        <div className="w-full bg-zinc-900 rounded-t-3xl border-t border-zinc-700 p-4 animate-slide-up">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-lg font-semibold">Mennyiség megadása</h3>
                                <button
                                    onClick={() => setShowKeypadModal(false)}
                                    className="h-10 w-10 min-h-touch min-w-touch rounded-full bg-zinc-800 flex items-center justify-center text-xl hover:bg-zinc-700"
                                >
                                    ✕
                                </button>
                            </div>

                            <div className="mb-4">
                                <div className="text-2xl font-mono tracking-widest bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-4 text-center">
                                    {keypadValue || "0"}
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-3 text-lg mb-4">
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                                    <button
                                        key={n}
                                        onClick={() => handleKeypadPress(n)}
                                        className="py-4 min-h-touch rounded-xl bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 transition font-semibold"
                                    >
                                        {n}
                                    </button>
                                ))}
                                <button
                                    onClick={handleKeypadClear}
                                    className="py-4 min-h-touch rounded-xl bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 transition font-semibold"
                                >
                                    C
                                </button>
                                <button
                                    onClick={() => handleKeypadPress(0)}
                                    className="py-4 min-h-touch rounded-xl bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 transition font-semibold"
                                >
                                    0
                                </button>
                                <button
                                    onClick={handleKeypadBackspace}
                                    className="py-4 min-h-touch rounded-xl bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 transition font-semibold"
                                >
                                    ⌫
                                </button>
                            </div>

                            <button
                                onClick={handleKeypadApply}
                                disabled={!selectedItemId || !keypadValue}
                                className="w-full py-4 min-h-touch rounded-xl bg-emerald-500 text-zinc-950 text-base font-bold disabled:bg-zinc-700 disabled:text-zinc-400 hover:bg-emerald-400 transition"
                            >
                                Mennyiség beállítása
                            </button>
                        </div>
                    </div>
                )
            }

            <PaymentModal
                isOpen={isPaymentModalOpen}
                onClose={() => setIsPaymentModalOpen(false)}
                cart={cart}
                subtotal={subtotal}
                formatHuf={formatHuf}
                clearCart={clearCart}
                isInvoiceMode={transactionMode === 'invoice'}
                onProceedToInvoice={handleProceedToInvoice}
                selectedCartCustomer={selectedCartCustomer}
                customers={customers}
                setCustomers={setCustomers}
                loyaltySettings={loyaltySettings}
                onPaymentSuccess={printReceipt}
                onOpenSzamlazz={handleOpenSzamlazz}
                onPaymentUpdate={(details) => {
                    const currentTotal = details.total;
                    sendToDisplay(cart, currentTotal, details);
                }}
            />



            {/* Customer Selector Modal */}
            <CustomerSelectorModal
                isOpen={showCustomerSelector}
                onClose={() => setShowCustomerSelector(false)}
                customers={customers}
                setCustomers={setCustomers}
                selectedCustomer={selectedCartCustomer}
                onSelectCustomer={(c) => {
                    setSelectedCartCustomer(c);
                    setShowCustomerSelector(false);
                }}
            />

            {/* Customer Management Modal */}
            {showCustomerManagement && (
                <CustomerManagement
                    onClose={() => setShowCustomerManagement(false)}
                    customers={customers}
                    setCustomers={setCustomers}
                    loyaltySettings={loyaltySettings}
                    setLoyaltySettings={setLoyaltySettings}
                />
            )}

            {/* Supplier Management Modal */}
            {
                showSupplierManagement && (
                    <SupplierManagement
                        onClose={() => setShowSupplierManagement(false)}
                        suppliers={suppliers}
                        setSuppliers={setSuppliers}
                    />
                )
            }

            {/* Order Management Modal */}
            {
                showOrderManagement && (
                    <OrderManagement
                        onClose={() => setShowOrderManagement(false)}
                        orders={orders}
                        setOrders={setOrders}
                        suppliers={suppliers}
                        products={products}
                        setProducts={setProducts}
                    />
                )
            }

            {/* Stock Receipt (Incoming Invoice) Management Modal */}
            {
                showStockReceiptManagement && (
                    <StockReceiptManagement
                        onClose={() => setShowStockReceiptManagement(false)}
                        invoices={supplierInvoices}
                        setInvoices={setSupplierInvoices}
                        suppliers={suppliers}
                        products={products}
                        setProducts={setProducts}
                    />
                )
            }

            {/* Stock Management Panel with Advanced Features */}
            {
                showStockManagement && (
                    <StockManagement
                        onClose={() => setShowStockManagement(false)}
                        products={products}
                        setProducts={setProducts}
                        stockMovements={stockMovements}
                        addStockMovement={addStockMovement}
                    />
                )
            }

            {/* Számlázz.hu (Outgoing) Invoice Modal */}
            {
                showSzamlazzModal && pendingInvoiceData && (
                    <SzamlazzInvoiceModal
                        isOpen={showSzamlazzModal}
                        transactionData={pendingInvoiceData}
                        onClose={() => setShowSzamlazzModal(false)}
                        customers={customers}
                        onSuccess={() => {
                            // Don't close immediately! Let the modal show success UI
                            // setShowSzamlazzModal(false); 

                            // Optional: Refresh data if needed
                        }}
                    />
                )
            }

            {/* Billingo (Outgoing) Invoice Modal - KEPT FOR REFERENCE/BACKUP (Disabled: Component Undefined)
            {
                showBillingoInvoiceModal && pendingInvoiceData && (
                    <BillingoInvoiceModal
                        paymentData={pendingInvoiceData}
                        onClose={() => setShowBillingoInvoiceModal(false)}
                        onSave={handleBillingoInvoiceCreated}
                    />
                )
            }
            */}

            {/* Linked Products Modal */}
            {
                showLinkedProductsModal && currentLinkedParent && (
                    <LinkedProductsModal
                        parentProduct={currentLinkedParent}
                        onClose={() => {
                            setShowLinkedProductsModal(false);
                            setCurrentLinkedParent(null);
                        }}
                        onAddToCart={(product) => {
                            addToCart(product);
                        }}
                        allProducts={products}
                    />
                )
            }
            {/* Variant Selector Modal */}
            {
                showVariantSelector && variantParent && (
                    <VariantSelectorModal
                        parentProduct={variantParent}
                        variants={products.filter(p => p.parentId === variantParent.id && p.isActive !== false)}
                        onClose={() => {
                            setShowVariantSelector(false);
                            setVariantParent(null);
                        }}
                        onSelect={(variant) => {
                            addToCart(variant, true);
                            setShowVariantSelector(false);
                            setVariantParent(null);
                        }}
                        onSelectParent={() => {
                            addToCart(variantParent, true);
                            setShowVariantSelector(false);
                            setVariantParent(null);
                        }}
                    />
                )
            }
            {/* 🧾 SETTINGS & RECEIPT MODALS */}
            {showBackupSettings && (
                <BackupSettingsModal
                    onClose={() => setShowBackupSettings(false)}
                    backupSettings={backupSettings}
                    setBackupSettings={setBackupSettings}
                    backupFolderName={backupSettings.folderHandle ? (backupSettings.folderHandle.name || 'Mappa') : 'Nincs kiválasztva'}
                    selectBackupFolder={selectBackupFolder}
                    performBackup={performBackup}
                />
            )}

            {showSettingsModal && (
                <SettingsModal
                    isOpen={showSettingsModal}
                    onClose={() => setShowSettingsModal(false)}
                    useDirectPrint={useDirectPrint}
                    setUseDirectPrint={setUseDirectPrint}
                    printAgentUrl={printAgentUrl}
                    setPrintAgentUrl={setPrintAgentUrl}
                    onOpenDesign={() => {
                        setShowSettingsModal(false);
                        setShowReceiptDesign(true);
                    }}
                    onOpenBackup={() => {
                        setShowSettingsModal(false);
                        setShowBackupSettings(true);
                    }}
                />
            )}

            {showReceiptDesign && (
                <ReceiptDesignModal
                    isOpen={showReceiptDesign}
                    onClose={() => setShowReceiptDesign(false)}
                    settings={receiptSettings}
                    onSave={(newSettings) => setReceiptSettings(newSettings)}
                />
            )}

            {showStockReceiptManagement && (
                <StockReceiptManagement
                    onClose={() => setShowStockReceiptManagement(false)}
                    invoices={supplierInvoices}
                    setInvoices={setSupplierInvoices}
                    suppliers={suppliers}
                    products={products}
                    setProducts={setProducts}
                />
            )}

            {showStockManagement && (
                <StockManagement
                    onClose={() => setShowStockManagement(false)}
                    products={products}
                    setProducts={setProducts}
                    categories={categories}
                    suppliers={suppliers}
                    stockMovements={stockMovements}
                    addStockMovement={addStockMovement}
                />
            )}

        </div >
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

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);

