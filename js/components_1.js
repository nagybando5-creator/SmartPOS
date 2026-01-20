// 🧬 MODULE-LEVEL SCANNER BUFFER (Persists across useEffect re-runs)
let _scannerBuffer = "";
let _scannerLastKeyTime = 0;

// 📝 TERMÉK SZERKESZTŐ MODAL
function ProductModal({ product, onClose, onSave, categories, allProducts, suppliers, onCreateVariant }) {
    const [activeTab, setActiveTab] = React.useState('basic');
    const [formData, setFormData] = React.useState(
        product ? {
            ...product,
            useDefaultQuantity: product.useDefaultQuantity !== undefined ? product.useDefaultQuantity : true
        } : {
            name: "",
            sku: "",
            barcode: "",
            category: categories[0],
            price: "",
            image: "",
            unit: "db",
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
            isActive: true,
            useDefaultQuantity: true, // Default to true for new products
            isFavorite: product?.isFavorite || false
        }
    );

    React.useEffect(() => {
        if (product) {
            setFormData({
                ...product,
                useDefaultQuantity: product.useDefaultQuantity !== undefined ? product.useDefaultQuantity : true
            });
        }
    }, [product]);
    const [validationErrors, setValidationErrors] = React.useState([]);
    // New state for variant form
    const [newVariant, setNewVariant] = React.useState({
        type: "Méret",
        value: "",
        price: ""
    });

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
            unit: formData.unit || "db",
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
            isActive: true,
            useDefaultQuantity: true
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

                <form
                    onSubmit={handleSubmit}
                    className="p-6 space-y-4"
                    onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
                >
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

                            <div className="grid grid-cols-3 gap-4">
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
                                    <label className="block text-sm font-medium text-zinc-400 mb-1">Mértékegység</label>
                                    <select
                                        value={formData.unit}
                                        onChange={e => setFormData({ ...formData, unit: e.target.value })}
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                    >
                                        {["db", "kg", "g", "l", "ml", "m", "cm", "csomag", "pár", "szett"].map(u => (
                                            <option key={u} value={u}>{u}</option>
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
                                        id="isActive"
                                        checked={formData.isActive}
                                        onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                                        className="w-4 h-4 rounded bg-zinc-800 border-zinc-700 text-emerald-500 focus:ring-emerald-500"
                                    />
                                    <label htmlFor="isActive" className="text-sm text-zinc-300">Aktív termék (látható az eladásban)</label>
                                </div>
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
                                        id="isFavorite"
                                        checked={formData.isFavorite}
                                        onChange={e => setFormData({ ...formData, isFavorite: e.target.checked })}
                                        className="w-4 h-4 rounded bg-zinc-800 border-zinc-700 text-amber-500 focus:ring-amber-500"
                                    />
                                    <label htmlFor="isFavorite" className="text-sm text-zinc-300">⭐ Gyorsgomb (Kedvenc)</label>
                                </div>
                            </div>
                        </>
                    )}

                    {/* INVENTORY TAB */}
                    {activeTab === 'inventory' && (
                        <>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-zinc-400 mb-1">Aktuális készlet ({formData.unit || "db"}) *</label>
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
                                <select
                                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-zinc-200 focus:outline-none focus:border-emerald-500"
                                    onChange={(e) => {
                                        if (e.target.value) {
                                            handleToggleLinkedProduct(parseInt(e.target.value));
                                            e.target.value = ""; // Reset select
                                        }
                                    }}
                                >
                                    <option value="">-- Válassz terméket --</option>
                                    {allProducts
                                        .filter(p => p.id !== (formData.id || -1) && !(formData.linkedProducts || []).includes(p.id))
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



// 🛒 PARKOLTATOTT KOSARAK MODAL
function ParkedCartsModal({ isOpen, onClose, parkedCarts, onRecall, onDelete, onParkCurrent, formatHuf }) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
            <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-700 rounded-3xl shadow-2xl animate-slide-up flex flex-col max-h-[80vh]">
                {/* Header */}
                <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50 rounded-t-3xl">
                    <div className="flex items-center gap-3">
                        <span className="text-3xl">💾</span>
                        <div>
                            <h3 className="text-xl font-bold text-zinc-100">Kosarak Parkoltatása</h3>
                            <p className="text-xs text-zinc-400">Mentsd el az aktuális kosarat vagy hívj vissza egy régebbit</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="h-10 w-10 flex items-center justify-center rounded-full bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700 transition text-2xl">✕</button>
                </div>

                <div className="p-6 flex-1 overflow-auto space-y-4">
                    {/* Action: Park Current */}
                    <button
                        onClick={onParkCurrent}
                        className="w-full p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 transition flex items-center justify-between group"
                    >
                        <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-xl bg-emerald-500 flex items-center justify-center text-zinc-950 text-2xl group-hover:scale-110 transition">📥</div>
                            <div className="text-left">
                                <div className="font-bold text-emerald-400 text-lg">Aktuális kosár mentése</div>
                                <div className="text-sm text-emerald-500/60">Parkoltasd a jelenlegi tételeket</div>
                            </div>
                        </div>
                        <span className="text-2xl text-emerald-500/40 group-hover:translate-x-1 transition">➜</span>
                    </button>

                    <div className="pt-4">
                        <div className="text-xs font-semibold text-zinc-500 uppercase tracking-widest mb-3 px-2">Korábbi parkoltatott kosarak ({parkedCarts.length})</div>

                        {parkedCarts.length === 0 ? (
                            <div className="text-center py-12 bg-zinc-800/20 rounded-2xl border border-dashed border-zinc-700">
                                <div className="text-4xl mb-3 opacity-20">🛒</div>
                                <div className="text-zinc-500 font-medium">Nincsenek parkoltatott kosarak</div>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {parkedCarts.map(cart => (
                                    <div
                                        key={cart.id}
                                        className="p-4 rounded-2xl bg-zinc-800/40 border border-zinc-700 hover:border-zinc-500 transition group flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                    >
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-zinc-100 font-bold">{new Date(cart.date).toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' })}</span>
                                                <span className="text-zinc-500 text-xs">• {new Date(cart.date).toLocaleDateString('hu-HU')}</span>
                                            </div>
                                            <div className="text-sm text-zinc-300 font-medium truncate">
                                                {cart.items.map(i => `${i.qty}x ${i.product.name}`).join(", ")}
                                            </div>
                                            <div className="text-xs text-amber-500 font-bold mt-1">
                                                Összesen: {formatHuf(cart.total)}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <button
                                                onClick={() => onRecall(cart)}
                                                className="px-4 py-2 rounded-xl bg-zinc-100 text-zinc-900 font-bold text-sm hover:bg-white transition shadow-lg"
                                            >
                                                Visszahívás
                                            </button>
                                            <button
                                                onClick={() => onDelete(cart.id)}
                                                className="h-10 w-10 flex items-center justify-center rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition"
                                                title="Törlés"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-zinc-800 text-center">
                    <button onClick={onClose} className="text-sm font-medium text-zinc-500 hover:text-zinc-300 transition">Bezárás</button>
                </div>
            </div>
        </div>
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

// 📈 SEGÉD KOMPONENSEK A JELENTÉSEKHEZ
const SimpleLineChart = ({ data, color = "#10b981", height = 60 }) => {
    if (!data || data.length < 2) return null;
    const max = Math.max(...data.map(d => d.value));
    const min = Math.min(...data.map(d => d.value));
    const range = max - min || 1;

    // Normalize points
    const points = data.map((d, i) => {
        const x = (i / (data.length - 1)) * 100;
        const y = 100 - ((d.value - min) / range) * 100;
        return `${x},${y}`;
    }).join(" ");

    return (
        <div className="relative w-full overflow-hidden" style={{ height: `${height}px` }}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full overflow-visible">
                <defs>
                    <linearGradient id={`grad-${color}`} x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor={color} stopOpacity="0.2" />
                        <stop offset="100%" stopColor={color} stopOpacity="0" />
                    </linearGradient>
                </defs>
                <path
                    d={`M0,100 L0,${100 - ((data[0].value - min) / range) * 100} ${points.replace(/,/g, ' ')} L100,100 Z`}
                    fill={`url(#grad-${color})`}
                />
                <polyline
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                    points={points}
                    vectorEffect="non-scaling-stroke"
                />
            </svg>
        </div>
    );
};

const SimpleBarChart = ({ data, color = "#3b82f6", height = 100 }) => {
    if (!data || data.length === 0) return null;
    const max = Math.max(...data.map(d => d.value)) || 1;

    return (
        <div className="flex items-end justify-between gap-1 w-full" style={{ height: `${height}px` }}>
            {data.map((d, i) => (
                <div key={i} className="flex flex-col items-center flex-1 group relative">
                    {/* Tooltip */}
<div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition bg-zinc-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap z-10 pointer-events-none border border-zinc-700">
    <div className="font-bold">{d.label}</div>
    <div>{d.value}</div>
</div>
{/* Bar */ }
<div
    className="w-full rounded-t-sm transition-all duration-500 hover:brightness-110"
    style={{ height: `${(d.value / max) * 100}%`, backgroundColor: color }}
></div>
{/* Label */ }
<div className="mt-1 text-[10px] text-zinc-500 truncate w-full text-center hidden sm:block">{d.label}</div>
                </div >
            ))}
        </div >
    );
};

// 📊 JELENTÉSEK MODAL (ÚJ, ÜZLETI INTELLIGENCIA)
function ReportsModal({ onClose, orders, products }) {
    const [activeTab, setActiveTab] = React.useState('dashboard');
    const [dateRange, setDateRange] = React.useState('today');
    const [biSettings, setBiSettings] = React.useState({
        profitMode: 'net-net',
        taxMode: 'estimated',
        customTaxRate: 0,
        showTestOrders: false
    });

    const [customStart, setCustomStart] = React.useState("");
    const [customEnd, setCustomEnd] = React.useState("");

    // --- Helpers ---
    const getDateFilter = () => {
        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay() + 1)).getTime(); // Monday
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
        const startOfYear = new Date(now.getFullYear(), 0, 1).getTime();

        if (dateRange === 'today') return { start: startOfDay, end: Infinity, label: 'Mai nap' };
        if (dateRange === 'week') return { start: startOfWeek, end: Infinity, label: 'Ezen a héten' };
        if (dateRange === 'month') return { start: startOfMonth, end: Infinity, label: 'Ebben a hónapban' };
        if (dateRange === 'year') return { start: startOfYear, end: Infinity, label: 'Ebben az évben' };
        if (dateRange === 'custom' && customStart && customEnd) {
            return {
                start: new Date(customStart).getTime(),
                end: new Date(customEnd).getTime() + 86400000,
                label: 'Egyéni időszak'
            };
        }
        return { start: startOfDay, end: Infinity, label: 'Mai nap' }; // Default
    };

    const getPreviousPeriodRange = (currentRange) => {
        const duration = currentRange.end === Infinity ? (Date.now() - currentRange.start) : (currentRange.end - currentRange.start);
        return {
            start: currentRange.start - duration,
            end: currentRange.start
        };
    };

    const filterOrders = (range) => {
        const { start, end } = range;
        return (orders || []).filter(o => {
            if (!biSettings.showTestOrders && o.isTest) return false;
            const ts = o.timestamp || new Date(o.date).getTime();
            return ts >= start && ts < end;
        });
    };

    // --- Core Metric Calculation ---
    const calculateMetrics = (periodOrders) => {
        let revenue = 0; // Bruttó bevétel
        let netRevenue = 0; // Nettó bevétel
        let cost = 0; // Beszerzési érték
        let tax = 0; // ÁFA tartalom
        let count = 0; // Tranzakciók száma
        let itemsSold = 0; // Eladott tételek száma
        let cash = 0;
        let card = 0;
        let transfer = 0;
        let discountsTotal = 0;

        periodOrders.forEach(o => {
            // Revenue & Payment Methods
            revenue += (o.total || 0);
            count++;
            if (o.paymentMethod === 'card') card += (o.total || 0);
            else if (o.paymentMethod === 'transfer') transfer += (o.total || 0);
            else cash += (o.total || 0);

            discountsTotal += (o.discount || 0);

            // Item-level Analysis (Profit, Tax, Cost)
            if (o.items) {
                o.items.forEach(item => {
                    itemsSold += item.qty;

                    // Cost Calculation
                    const itemCost = (item.product?.costPrice || item.costPrice || 0) * item.qty;
                    cost += itemCost;

                    // Tax Calculation
                    let itemTax = 0;
                    if (biSettings.taxMode === 'estimated') {
                        // Standard logic based on item VAT
                        const taxRate = (item.vat || 27) / 100;
                        const netPrice = (item.price * item.qty) / (1 + taxRate);
                        itemTax = (item.price * item.qty) - netPrice;
                    } else {
                        // Flat rate if configured (e.g. KATA 0% or custom)
                        const taxRate = biSettings.customTaxRate / 100;
                        const netPrice = (item.price * item.qty) / (1 + taxRate);
                        itemTax = (item.price * item.qty) - netPrice;
                    }
                    tax += itemTax;
                });
            } else {
                // Fallback for old orders without item details
                const taxRate = biSettings.taxMode === 'estimated' ? 0.27 : (biSettings.customTaxRate / 100);
                const net = o.total / (1 + taxRate);
                tax += o.total - net;
            }
        });

        netRevenue = revenue - tax;
        const profit = netRevenue - cost; // Gross Margin (bruttó árrés)

        return {
            revenue,
            netRevenue,
            cost,
            tax,
            profit, // 'profit' here essentially means Gross Margin (Nettó Árbevétel - ELÁBÉ)
            count,
            itemsSold,
            avgBasket: count > 0 ? revenue / count : 0,
            cash,
            card,
            transfer,
            discountsTotal
        };
    };

    // 1. DATA PREPARATION
    const currentRange = getDateFilter();
    const currentOrders = filterOrders(currentRange);
    const stats = calculateMetrics(currentOrders);

    const prevRange = getPreviousPeriodRange(currentRange);
    const prevOrders = filterOrders(prevRange);
    const prevStats = calculateMetrics(prevOrders);

    // 2. CHART DATA GENERATION
    const getChartData = React.useMemo(() => {
        // Group orders by hour (today) or day (longer periods)
        const isToday = dateRange === 'today';
        const dataMap = {};

        currentOrders.forEach(o => {
            const date = new Date(o.timestamp || o.date);
            const key = isToday ? date.getHours() : date.toLocaleDateString('hu-HU');

            if (!dataMap[key]) dataMap[key] = { label: isToday ? `${key}:00` : key, value: 0 };
            dataMap[key].value += o.total;
        });

        // Fill missing hours for today
        if (isToday) {
            for (let i = 8; i <= 20; i++) {
                if (!dataMap[i]) dataMap[i] = { label: `${i}:00`, value: 0 };
            }
        }

        return Object.values(dataMap).sort((a, b) => {
            if (isToday) return parseInt(a.label) - parseInt(b.label);
            return new Date(a.label) - new Date(b.label); // Approximate sort for dates
        });
    }, [currentOrders, dateRange]);


    const renderMetricCard = (title, value, prevValue, type = 'currency', color = 'zinc') => {
        const growth = prevValue > 0 ? ((value - prevValue) / prevValue) * 100 : 0;
        const isPositive = growth >= 0;

        // Formats
        const fmt = (v) => type === 'currency'
            ? Math.round(v).toLocaleString('hu-HU') + ' Ft'
            : type === 'count' ? v + ' db' : v;

        return (
            <div className={`p-4 rounded-2xl bg-zinc-900 border border-zinc-800 relative overflow-hidden group hover:border-${color}-500/50 transition`}>
                <div className="flex justify-between items-start mb-2">
                    <div className="text-xs font-bold text-zinc-500 uppercase tracking-wider">{title}</div>
                    <div className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isPositive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                        {isPositive ? '↗' : '↘'} {Math.abs(Math.round(growth))}%
                    </div>
                </div>
                <div className={`text-2xl font-bold text-white mb-1`}>{fmt(value)}</div>
                <div className="text-xs text-zinc-600">Előző: {fmt(prevValue)}</div>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-fade-in">
            <div className="w-full max-w-7xl h-[95vh] bg-zinc-950 border border-zinc-700 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
                {/* Header */}
                <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center text-2xl shadow-lg shadow-blue-900/20">
                            📊
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-zinc-100">Üzleti Jelentések</h2>
                            <div className="text-xs text-zinc-400 font-mono mt-0.5">
                                {currentRange.label} • {new Date(currentRange.start).toLocaleDateString('hu-HU')}
                            </div>
                        </div>
                    </div>

                    <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800">
                        {['dashboard', 'products', 'financials'].map(tab => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition ${activeTab === tab ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
                            >
                                {tab === 'dashboard' ? 'Áttekintés' : tab === 'products' ? 'Termékek' : 'Pénzügy'}
                            </button>
                        ))}
                    </div>

                    <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition">✕</button>
                </div>

                {/* Filters Bar */}
                <div className="p-3 border-b border-zinc-800 bg-zinc-900 flex justify-between items-center gap-4">
                    <div className="flex items-center gap-2">
                        <select
                            value={dateRange}
                            onChange={(e) => setDateRange(e.target.value)}
                            className="bg-zinc-950 border border-zinc-700 text-zinc-300 text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-blue-500"
                        >
                            <option value="today">Mai nap</option>
                            <option value="week">Ezen a héten</option>
                            <option value="month">Ebben a hónapban</option>
                            <option value="year">Ebben az évben</option>
                            <option value="custom">Egyéni időszak...</option>
                        </select>
                        {dateRange === 'custom' && (
                            <div className="flex gap-2">
                                <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="bg-zinc-950 border border-zinc-700 rounded-lg px-2 text-sm text-zinc-300" />
                                <span className="text-zinc-600">-</span>
                                <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="bg-zinc-950 border border-zinc-700 rounded-lg px-2 text-sm text-zinc-300" />
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-4">
                        <label className="flex items-center gap-2 text-xs text-zinc-400">
                            <input
                                type="checkbox"
                                checked={biSettings.showTestOrders}
                                onChange={e => setBiSettings({ ...biSettings, showTestOrders: e.target.checked })}
                                className="rounded bg-zinc-800 border-zinc-700 text-blue-500 focus:ring-blue-500/20"
                            />
                            Teszt rendelések
                        </label>
                        <select
                            value={biSettings.taxMode}
                            onChange={e => setBiSettings({ ...biSettings, taxMode: e.target.value })}
                            className="bg-zinc-950 border border-zinc-700 text-zinc-400 text-xs rounded-lg px-2 py-1 focus:outline-none"
                        >
                            <option value="estimated">Becsült ÁFA (Termékek alapján)</option>
                            <option value="flat">Átalányadó (fix %)</option>
                        </select>
                    </div>
                </div>

                {/* CONTENT */}
                <div className="flex-1 overflow-y-auto p-6 bg-zinc-950 custom-scrollbar">

                    {activeTab === 'dashboard' && (
                        <div className="space-y-6">
                            {/* KPI Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                {renderMetricCard('Bevétel', stats.revenue, prevStats.revenue, 'currency', 'emerald')}
                                {renderMetricCard('Profit (Becsült)', stats.profit, prevStats.profit, 'currency', 'blue')}
                                {renderMetricCard('Tranzakciók', stats.count, prevStats.count, 'count', 'purple')}
                                {renderMetricCard('Átlagos Kosár', stats.avgBasket, prevStats.avgBasket, 'currency', 'amber')}
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                {/* Chart Section */}
                                <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                                    <h3 className="font-bold text-zinc-200 mb-6 sticky top-0">📈 Forgalom alakulása</h3>
                                    <div className="h-64 flex items-end gap-2">
                                        <SimpleBarChart data={getChartData} color="#3b82f6" height={250} />
                                    </div>
                                </div>

                                {/* Payment Methods Pie-ish */}
                                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                                    <h3 className="font-bold text-zinc-200 mb-4">Fizetési Módok</h3>
                                    <div className="space-y-4">
                                        {[
                                            { label: 'Készpénz', value: stats.cash, color: 'bg-emerald-500' },
                                            { label: 'Bankkártya', value: stats.card, color: 'bg-blue-500' },
                                            { label: 'Átutalás', value: stats.transfer, color: 'bg-purple-500' }
                                        ].map(m => (
                                            <div key={m.label}>
                                                <div className="flex justify-between text-sm mb-1">
                                                    <span className="text-zinc-400">{m.label}</span>
                                                    <span className="font-bold text-zinc-200">{Math.round(m.value).toLocaleString()} Ft</span>
                                                </div>
                                                <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                                                    <div className={`${m.color} h-full`} style={{ width: `${(m.value / (stats.revenue || 1)) * 100}%` }}></div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="mt-8 pt-6 border-t border-zinc-800">
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs font-bold text-zinc-500 uppercase">Összes Kedvezmény</span>
                                            <span className="text-red-400 font-bold">-{Math.round(stats.discountsTotal).toLocaleString()} Ft</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'financials' && (
                        <div className="max-w-3xl mx-auto space-y-8">
                            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
                                <div className="p-6 bg-zinc-800/50 border-b border-zinc-800">
                                    <h3 className="font-bold text-white text-lg">Részletes Eredménykimutatás</h3>
                                    <p className="text-zinc-400 text-sm">Időszak: {currentRange.label}</p>
                                </div>
                                <div className="p-6 space-y-4">
                                    <div className="flex justify-between items-center text-zinc-400 text-sm">
                                        <span>Bruttó Bevétel</span>
                                        <span className="text-white font-mono">{Math.round(stats.revenue).toLocaleString()} Ft</span>
                                    </div>
                                    <div className="flex justify-between items-center text-zinc-400 text-sm">
                                        <span>- ÁFA tartalom ({biSettings.taxMode === 'estimated' ? 'Becsült' : 'Fix'})</span>
                                        <span className="text-red-400 font-mono">-{Math.round(stats.tax).toLocaleString()} Ft</span>
                                    </div>
                                    <div className="my-2 border-t border-dashed border-zinc-700"></div>
                                    <div className="flex justify-between items-center text-zinc-300 font-bold">
                                        <span>= Nettó Árbevétel</span>
                                        <span className="font-mono">{Math.round(stats.netRevenue).toLocaleString()} Ft</span>
                                    </div>
                                    <div className="flex justify-between items-center text-zinc-400 text-sm">
                                        <span>- ELÁBÉ (Beszerzési érték)</span>
                                        <span className="text-zinc-500 font-mono">-{Math.round(stats.cost).toLocaleString()} Ft</span>
                                    </div>
                                    <div className="my-4 border-t-2 border-zinc-700"></div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-lg font-bold text-emerald-400">FEDEZET (Gross Profit)</span>
                                        <span className="text-2xl font-bold text-emerald-400 font-mono">{Math.round(stats.profit).toLocaleString()} Ft</span>
                                    </div>
                                    <div className="text-right text-xs text-zinc-500">
                                        Fedezeti hányad: {Math.round((stats.profit / (stats.netRevenue || 1)) * 100)}%
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">

{/* Financial Grid Items Continued */ }
                                    <div className="text-xs uppercase text-zinc-500 mb-1">Átlagos Tranzakció</div>
                                    <div className="text-xl font-bold text-white">{Math.round(stats.avgBasket).toLocaleString()} Ft</div>
                                </div >
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <div className="text-xs uppercase text-zinc-500 mb-1">Tételek / Kosár</div>
        <div className="text-xl font-bold text-white">{(stats.itemsSold / stats.count || 0).toFixed(1)} db</div>
    </div>
                            </div >
                        </div >
                    )}
                </div >
            </div >
        </div >
    );
}

// 📊 JELENTÉSEK MODAL (OLD)
// 📊 üzleti intelligencia MODAL (BI PRO)
function ReportsModalOld({ onClose, orders }) {
    const [activeTab, setActiveTab] = React.useState('dashboard');
    const [dateRange, setDateRange] = React.useState('today'); // today, week, month, year, custom
    const [customStart, setCustomStart] = React.useState("");
    const [customEnd, setCustomEnd] = React.useState("");
    const [productSort, setProductSort] = React.useState('revenue'); // revenue, qty, profit
    const [customerSort, setCustomerSort] = React.useState('total'); // total, count

    // --- Helpers ---
    const getDateFilter = () => {
        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay() + 1)).getTime(); // Monday
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
        const startOfYear = new Date(now.getFullYear(), 0, 1).getTime();

        if (dateRange === 'today') return { start: startOfDay, end: Infinity, label: 'Mai nap' };
        if (dateRange === 'week') return { start: startOfWeek, end: Infinity, label: 'Ezen a héten' };
        if (dateRange === 'month') return { start: startOfMonth, end: Infinity, label: 'Ebben a hónapban' };
        if (dateRange === 'year') return { start: startOfYear, end: Infinity, label: 'Ebben az évben' };
        if (dateRange === 'custom' && customStart && customEnd) {
            return {
                start: new Date(customStart).getTime(),
                end: new Date(customEnd).getTime() + 86400000, // End of selected day
                label: 'Egyéni időszak'
            };
        }
        return { start: 0, end: Infinity, label: 'Teljes időszak' };
    };

    // Calculate previous period range for comparison
    const getPreviousPeriodRange = (currentRange) => {
        const duration = currentRange.end === Infinity ? (Date.now() - currentRange.start) : (currentRange.end - currentRange.start);
        return {
            start: currentRange.start - duration,
            end: currentRange.start
        };
    };

    const getOrdersInPeriod = (range) => {
        const { start, end } = range;
        return orders.filter(o => {
            const ts = o.timestamp || new Date(o.date).getTime();
            return ts >= start && ts < end;
        });
    };

    // --- Metric Calculation ---
    const calculateMetrics = (periodOrders) => {
        let revenue = 0, cost = 0, tax = 0, count = 0, cash = 0, card = 0, transfer = 0;

        periodOrders.forEach(o => {
            revenue += (o.total || 0);
            count++;
            if (o.paymentMethod === 'card') card += (o.total || 0);
            else if (o.paymentMethod === 'transfer') transfer += (o.total || 0);
            else cash += (o.total || 0);

            // Detailed Item Analysis
            if (o.items) {
                o.items.forEach(item => {
                    const itemCost = (item.product?.costPrice || item.costPrice || 0) * item.qty;
                    cost += itemCost;
                    const taxRate = (item.vat || 27) / 100;
                    const netPrice = (item.price * item.qty) / (1 + taxRate);
                    tax += (item.price * item.qty) - netPrice;
                });
            } else {
                // Fallback
                const taxRate = 0.27;
                const net = o.total / (1 + taxRate);
                tax += o.total - net;
            }
        });

        return { revenue, cost, profit: revenue - cost - tax, tax, count, avg: count > 0 ? revenue / count : 0, cash, card, transfer };
    };

    // 1. Current Period Data
    const currentRange = getDateFilter();
    const currentOrders = getOrdersInPeriod(currentRange);
    const stats = calculateMetrics(currentOrders);

    // 2. Previous Period Data (For comparison)
    const prevRange = getPreviousPeriodRange(currentRange);
    const prevOrders = getOrdersInPeriod(prevRange);
    const prevStats = calculateMetrics(prevOrders);

    // Percentage Change Helper
    const getGrowth = (current, previous) => {
        if (!previous || previous === 0) return current > 0 ? 100 : 0;
        return ((current - previous) / previous) * 100;
    };

    // 3. Detailed Product Analysis
    const productStats = React.useMemo(() => {
        const productsMap = {};
        currentOrders.forEach(o => {
            o.items.forEach(i => {
                const id = i.product?.id || i.id || i.name;
                if (!productsMap[id]) {
                    productsMap[id] = {
                        name: i.name,
                        sku: i.product?.sku,
                        category: i.product?.category || i.category,
                        qty: 0,
                        revenue: 0,
                        cost: 0,
                        profit: 0
                    };
                }
                const p = productsMap[id];
                const revenue = i.price * i.qty;
                const cost = (i.product?.costPrice || i.costPrice || 0) * i.qty;
                const net = revenue / 1.27; // Approx net for profit calc

                p.qty += i.qty;
                p.revenue += revenue;
                p.cost += cost;
                p.profit += (net - cost);
            });
        });
        return Object.values(productsMap);
    }, [currentOrders]);

    // 4. Customer Insights
    const customerStats = React.useMemo(() => {
        const custMap = {};
        currentOrders.forEach(o => {
            if (!o.customer) return; // Skip anonymous
            const id = o.customer.id || o.customer.name;
            if (!custMap[id]) {
                custMap[id] = {
                    name: o.customer.name,
                    count: 0,
                    total: 0,
                    lastDate: 0
                };
            }
            const c = custMap[id];
            c.count++;
            c.total += o.total;
            const docLat = o.timestamp || new Date(o.date).getTime();
            if (docLat > c.lastDate) c.lastDate = docLat;
        });
        return Object.values(custMap);
    }, [currentOrders]);

    // --- Tab Renderers ---

    const renderMetricCard = (title, value, prevValue, type = 'currency') => {
        const growth = getGrowth(value, prevValue);
        const isPositive = growth >= 0;
        const colorClass = isPositive ? 'text-emerald-400' : 'text-rose-400';
        const arrow = isPositive ? '↗' : '↘';

        const formattedValue = type === 'currency'
            ? new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF', maximumFractionDigits: 0 }).format(value)
            : `${value} db`;

        return (
            <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 relative overflow-hidden group hover:border-zinc-700 transition">
                <div className="text-zinc-500 text-xs font-bold uppercase tracking-wider mb-1 flex justify-between">
                    <span>{title}</span>
                    {prevValue > 0 && (
                        <span className={`text-xs ${colorClass} bg-zinc-800 px-1.5 py-0.5 rounded`}>
                            {arrow} {Math.abs(Math.round(growth))}%
                        </span>
                    )}
                </div>
                <div className="text-2xl font-bold text-white mb-2">{formattedValue}</div>
                {type === 'currency' && prevValue > 0 && (
                    <div className="text-xs text-zinc-600">Előző időszak: {new Intl.NumberFormat('hu-HU', { compact: 'short' }).format(prevValue)}</div>
                )}
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-fade-in">
            <div className="w-full max-w-7xl bg-zinc-950 border border-zinc-700 rounded-3xl shadow-2xl h-[95vh] flex flex-col overflow-hidden">
                {/* Header */}
                <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-2xl shadow-lg shadow-indigo-900/40">
                            🚀
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-zinc-100">Üzleti Intelligencia</h2>
                            <div className="text-xs text-zinc-400 font-mono mt-0.5">
                                {currentRange.label} • {new Date(currentRange.start).toLocaleDateString('hu-HU')} - {currentRange.end !== Infinity ? new Date(currentRange.end).toLocaleDateString('hu-HU') : 'Ma'}
                            </div>
                        </div>
                    </div>
                    <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800">
                        {[
                            { id: 'dashboard', label: 'Áttekintés', icon: '📊' },
                            { id: 'products', label: 'Termékek', icon: '📦' },
                            { id: 'customers', label: 'Vevők', icon: '👥' },
                            { id: 'financials', label: 'Pénzügy', icon: '💰' }
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${activeTab === tab.id ? 'bg-zinc-800 text-white shadow-sm border border-zinc-700' : 'text-zinc-500 hover:text-zinc-300'}`}
                            >
                                <span>{tab.icon}</span> {tab.label}
                            </button>
                        ))}
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition">✕</button>
                </div>

                {/* Toolbar */}
                <div className="p-3 border-b border-zinc-800 bg-zinc-900 flex justify-end gap-3 items-center">
                    <div className="flex items-center gap-2 bg-zinc-950 px-3 py-1.5 rounded-lg border border-zinc-800">
                        <span className="text-zinc-500 text-xs font-bold uppercase">Időszak:</span>
                        <select
                            value={dateRange}
                            onChange={(e) => setDateRange(e.target.value)}
                            className="bg-transparent text-zinc-200 text-sm font-medium focus:outline-none cursor-pointer"
                        >
                            <option value="today">Mai nap</option>
                            <option value="week">Ez a hét</option>
                            <option value="month">Ez a hónap</option>
                            <option value="year">Ez az év</option>
                            <option value="custom">Egyéni...</option>
                        </select>
                    </div>
                    {dateRange === 'custom' && (
                        <div className="flex gap-2 animate-fade-in">
                            <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 text-sm text-zinc-200" />
                            <span className="text-zinc-600">-</span>
                            <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 text-sm text-zinc-200" />
                        </div>
                    )}
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto p-6 bg-zinc-950 custom-scrollbar">

                    {/* 🚀 DASHBOARD */}
                    {activeTab === 'dashboard' && (
                        <div className="space-y-6">
                            {/* KPI Cards */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                {renderMetricCard('Bevétel', stats.revenue, prevStats.revenue)}
                                {renderMetricCard('Profit (Becsült)', stats.profit, prevStats.profit)}
                                {renderMetricCard('Tranzakciók', stats.count, prevStats.count, 'count')}
                                {renderMetricCard('Átlagos Kosár', stats.avg, prevStats.avg)}
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                {/* Top Products Mini Table */}
                                <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                                    <h3 className="font-bold text-zinc-200 mb-4 flex items-center gap-2">🔥 Top 5 Termék (Bevétel alapján)</h3>
                                    <div className="space-y-3">
                                        {productStats.sort((a, b) => b.revenue - a.revenue).slice(0, 5).map((p, i) => (
                                            <div key={i} className="flex items-center gap-3">
                                                <div className="w-6 text-zinc-500 font-mono text-xs">{i + 1}.</div>
                                                <div className="flex-1">
                                                    <div className="flex justify-between text-sm mb-1">
                                                        <span className="text-zinc-300 font-medium">{p.name}</span>
                                                        <span className="text-zinc-200 font-bold">{Math.round(p.revenue).toLocaleString()} Ft</span>
                                                    </div>
                                                    <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                                                        <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${(p.revenue / (stats.revenue || 1)) * 100}%` }}></div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                {/* Payment Methods */}
                                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                                    <h3 className="font-bold text-zinc-200 mb-4 flex items-center gap-2">💳 Fizetési Módok</h3>
                                    <div className="flex flex-col gap-4 text-sm mt-8">
                                        <div className="flex justify-between items-center">
                                            <span className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-emerald-500"></div> Készpénz</span>
                                            <span className="font-bold">{Math.round(stats.cash).toLocaleString()} Ft</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-blue-500"></div> Bankkártya</span>
                                            <span className="font-bold">{Math.round(stats.card).toLocaleString()} Ft</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-purple-500"></div> Utalás</span>
                                            <span className="font-bold">{Math.round(stats.transfer).toLocaleString()} Ft</span>
                                        </div>
                                        <div className="h-4 bg-zinc-800 rounded-full flex overflow-hidden mt-2">
                                            <div style={{ width: `${(stats.cash / (stats.revenue || 1)) * 100}%` }} className="bg-emerald-500"></div>
                                            <div style={{ width: `${(stats.card / (stats.revenue || 1)) * 100}%` }} className="bg-blue-500"></div>
                                            <div style={{ width: `${(stats.transfer / (stats.revenue || 1)) * 100}%` }} className="bg-purple-500"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* 📦 PRODUCTS ANALYSIS */}
                    {activeTab === 'products' && (
                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden flex flex-col h-full">
                            <div className="p-4 border-b border-zinc-800 flex justify-between items-center">
                                <h3 className="font-bold text-zinc-200">Termék Részletező</h3>
                                <div className="flex bg-zinc-950 p-1 rounded-lg">
                                    <button onClick={() => setProductSort('revenue')} className={`px-3 py-1 text-xs rounded-md ${productSort === 'revenue' ? 'bg-zinc-800 text-white' : 'text-zinc-500'}`}>Bevétel</button>
                                    <button onClick={() => setProductSort('qty')} className={`px-3 py-1 text-xs rounded-md ${productSort === 'qty' ? 'bg-zinc-800 text-white' : 'text-zinc-500'}`}>Mennyiség</button>
                                    <button onClick={() => setProductSort('profit')} className={`px-3 py-1 text-xs rounded-md ${productSort === 'profit' ? 'bg-zinc-800 text-white' : 'text-zinc-500'}`}>Profit</button>
                                </div>
                            </div>
                            <div className="overflow-auto flex-1 p-0">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-zinc-950 text-zinc-400 uppercase text-xs font-bold sticky top-0 z-10">
                                        <tr>
                                            <th className="p-4 bg-zinc-950">Termék</th>
                                            <th className="p-4 bg-zinc-950">Eladott db</th>
                                            <th className="p-4 bg-zinc-950">Bevétel</th>
                                            <th className="p-4 bg-zinc-950">Profit</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-zinc-800">
                                        {productStats.sort((a, b) => b[productSort] - a[productSort]).map((p, i) => (
                                            <tr key={i} className="hover:bg-zinc-800/50 transition font-mono">
                                                <td className="p-4 text-zinc-300">
                                                    <div className="font-sans font-medium text-white">{p.name}</div>
                                                    <div className="text-xs text-zinc-500">{p.sku || 'Nincs SKU'} • {p.category || 'Egyéb'}</div>
                                                </td>
                                                <td className="p-4 text-zinc-400">{p.qty}</td>
                                                <td className="p-4 text-white font-bold">
                                                    {Math.round(p.revenue).toLocaleString()} Ft
                                                    <div className="w-24 bg-zinc-800 h-1 rounded-full mt-1">
                                                        <div className="bg-emerald-500 h-full" style={{ width: `${(p.revenue / (productStats[0]?.revenue || 1)) * 100}%` }}></div>
                                                    </div>
                                                </td>
                                                <td className="p-4 text-green-400">{Math.round(p.profit).toLocaleString()} Ft</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* 👥 CUSTOMER INSIGHTS */}
                    {activeTab === 'customers' && (
                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden flex flex-col h-full">
                            <div className="p-4 border-b border-zinc-800">
                                <h3 className="font-bold text-zinc-200">Vevő Rangsor (Top Vásárlók)</h3>
                            </div>
                            <div className="overflow-auto flex-1 p-0">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-zinc-950 text-zinc-400 uppercase text-xs font-bold sticky top-0 z-10">
                                        <tr>
                                            <th className="p-4 bg-zinc-950">Vevő Neve</th>
                                            <th className="p-4 bg-zinc-950">Vásárlások száma</th>
                                            <th className="p-4 bg-zinc-950">Utolsó látogatás</th>
                                            <th className="p-4 bg-zinc-950 text-right">Összköltés</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-zinc-800">
                                        {customerStats.length > 0 ? customerStats.sort((a, b) => b.total - a.total).map((c, i) => (
                                            <tr key={i} className="hover:bg-zinc-800/50 transition">
                                                <td className="p-4 font-bold text-zinc-200">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-xs">{i + 1}</div>
                                                        {c.name}
                                                    </div>
                                                </td>
                                                <td className="p-4 text-zinc-400">{c.count} db</td>
                                                <td className="p-4 text-zinc-500">{new Date(c.lastDate).toLocaleDateString()}</td>
                                                <td className="p-4 text-right text-emerald-400 font-bold">{Math.round(c.total).toLocaleString()} Ft</td>
                                            </tr>
                                        )) : (
                                            <tr>
                                                <td colSpan="4" className="p-10 text-center text-zinc-500 italic">Nincs elérhető vevőadat ebben az időszakban.</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* 💰 FINANCIALS (Existing Table View) */}
                    {activeTab === 'financials' && (
                        <div className="bg-white text-black p-8 shadow-xl max-w-4xl mx-auto min-h-[500px] font-mono rounded-xl">
                            <div className="text-center mb-10 border-b-2 border-black pb-4">
                                <h1 className="text-2xl font-bold uppercase">Részletes Pénzügyi Jelentés</h1>
                                <p className="text-sm text-gray-500 mt-1">{new Date().toLocaleString()}</p>
                            </div>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center text-lg border-b border-gray-200 pb-2">
                                    <span>Bruttó Bevétel:</span>
                                    <span className="font-bold">{Math.round(stats.revenue).toLocaleString()} Ft</span>
                                </div>
                                <div className="flex justify-between items-center text-red-600 border-b border-gray-200 pb-2">
                                    <span>Becsült ÁFA tartalom:</span>
                                    <span>-{Math.round(stats.tax).toLocaleString()} Ft</span>
                                </div>
                                <div className="flex justify-between items-center text-sm text-gray-500 border-b border-gray-200 pb-2">
                                    <span>Nettó alap:</span>
                                    <span>{Math.round(stats.revenue - stats.tax).toLocaleString()} Ft</span>
                                </div>
                                <div className="pt-4 mt-4 bg-gray-50 p-4 rounded">
                                    <div className="font-bold uppercase text-xs text-gray-400 mb-2">Becsült Árrés (Profit)</div>
                                    <div className="text-3xl font-bold text-green-600">{Math.round(stats.profit).toLocaleString()} Ft</div>
                                </div>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
}

// 💰 KASSZAMŰVELETEK MODAL (PRO)
function CashOperationsModal({ onClose, session, setSession, orders, onCloseShift }) {
    const [step, setStep] = React.useState('menu'); // menu, open, close, deposit, withdraw
    const [amount, setAmount] = React.useState('');
    const [reason, setReason] = React.useState('');
    const [note, setNote] = React.useState('');
    const [denominations, setDenominations] = React.useState({});
    const [calculatedTotal, setCalculatedTotal] = React.useState(0);

    const DENS = [20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5];

    React.useEffect(() => {
        let sum = 0;
        Object.keys(denominations).forEach(d => {
            sum += (parseInt(d) * (denominations[d] || 0));
        });
        setCalculatedTotal(sum);
    }, [denominations]);

    const handleOpenShift = () => {
        const startAmount = parseInt(amount) || 0;
        setSession({
            isOpen: true,
            startTime: new Date().toISOString(),
            startAmount: startAmount,
            cashMoves: [],
            sales: 0
        });
        onClose();
        alert(`Műszak sikeresen megnyitva! Nyitó egyenleg: ${startAmount} Ft`);
    };

    const handleCloseShift = () => {
        // Calculate expected cash
        const expected = (session.startAmount || 0) + (session.sales || 0) +
            (session.cashMoves?.reduce((acc, m) => acc + (m.type === 'deposit' ? m.amount : -m.amount), 0) || 0);

        const diff = calculatedTotal - expected;

        const report = {
            startTime: session.startTime,
            endTime: new Date().toISOString(),
            startAmount: session.startAmount,
            endAmount: calculatedTotal,
            expectedAmount: expected,
            difference: diff,
            sales: session.sales,
            cashMoves: session.cashMoves
        };

        console.log("SHIFT CLOSED:", report);
        // In real app, save to DB here

        onCloseShift && onCloseShift(report);
        setSession(null);
        onClose();
    };

    const handleMove = (type) => {
        if (!amount || parseInt(amount) <= 0) return;
        const move = {
            type,
            amount: parseInt(amount),
            reason,
            timestamp: new Date().toISOString()
        };
        const updatedMoves = [...(session.cashMoves || []), move];
        setSession({ ...session, cashMoves: updatedMoves });
        setReason('');
        setAmount('');
        setStep('menu');
        alert(`${type === 'deposit' ? 'Befizetés' : 'Kifizetés'} rögzítve: ${move.amount} Ft`);
    };

    // --- Renders ---
    const renderDenomInput = () => (
        <div className="grid grid-cols-2 gap-4 max-h-[400px] overflow-y-auto p-2">
            {DENS.map(d => (
                <div key={d} className="flex items-center gap-2 bg-zinc-800 p-2 rounded">
                    <span className="font-bold w-16 text-right">{d}</span>
                    <input
                        type="number"
                        placeholder="0"
                        className="w-full bg-zinc-900 border border-zinc-700 rounded p-1 text-center"
                        value={denominations[d] || ''}
                        onChange={(e) => setDenominations({ ...denominations, [d]: parseInt(e.target.value) || 0 })}
                    />
                </div>
            ))}
        </div>
    );

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4">
            <div className="bg-zinc-900 border border-zinc-700 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl">
                <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-950">
                    <h2 className="text-xl font-bold text-white">💰 Kasszaműveletek</h2>
                    <button onClick={onClose} className="text-zinc-500 hover:text-white">✕</button>
                </div>

                <div className="p-6">
                    {/* MENU */}
                    {step === 'menu' && (
                        <div className="grid grid-cols-1 gap-4">
                            {!session?.isOpen ? (
                                <button onClick={() => setStep('open')} className="bg-emerald-600 hover:bg-emerald-500 text-white p-4 rounded-xl font-bold text-lg transition flex items-center justify-center gap-2">
                                    🔓 Műszak Nyitása
                                </button>
                            ) : (
                                <>
                                    <div className="bg-zinc-800 p-4 rounded-xl text-center mb-4">
                                        <div className="text-zinc-400 text-sm uppercase">Jelenlegi Kasszaegyenleg (Becsült)</div>
                                        <div className="text-3xl font-bold text-emerald-400 mt-2">
                                            {((session.startAmount || 0) + (session.sales || 0) + (session.cashMoves?.reduce((acc, m) => acc + (m.type === 'deposit' ? m.amount : -m.amount), 0) || 0)).toLocaleString()} Ft
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <button onClick={() => setStep('deposit')} className="bg-blue-600 hover:bg-blue-500 text-white p-4 rounded-xl font-bold transition">
                                            📥 Pénzbe
                                        </button>
                                        <button onClick={() => setStep('withdraw')} className="bg-rose-600 hover:bg-rose-500 text-white p-4 rounded-xl font-bold transition">
                                            📤 Pénzki
                                        </button>
                                    </div>
                                    <button onClick={() => setStep('close')} className="bg-zinc-700 hover:bg-zinc-600 text-white p-4 rounded-xl font-bold transition mt-4 w-full border border-zinc-600">
                                        🔒 Műszak Zárása (Zárás)
                                    </button>
                                </>
                            )}
                        </div>
                    )}

                    {/* OPEN SHIFT */}
                    {step === 'open' && (
                        <div>
                            <h3 className="text-lg text-white mb-4">Nyitó kassza megadása</h3>
                            <label className="text-zinc-400 text-xs uppercase block mb-1">Címletező (Opcionális)</label>
                            {renderDenomInput()}
                            <div className="mt-4 bg-zinc-800 p-3 rounded flex justify-between items-center mb-4">
                                <span>Összesen:</span>
                                <span className="font-bold text-xl">{calculatedTotal.toLocaleString()} Ft</span>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => { setAmount(calculatedTotal); handleOpenShift(); }} className="flex-1 bg-emerald-600 text-white py-3 rounded-lg font-bold">Nyitás ({calculatedTotal} Ft)</button>
                                <button onClick={() => setStep('menu')} className="px-4 bg-zinc-700 rounded-lg">Mégse</button>
                            </div>
                        </div>
                    )}

                    {/* DEPOSIT / WITHDRAW */}
                    {(step === 'deposit' || step === 'withdraw') && (
                        <div>
                            <h3 className="text-lg text-white mb-4">{step === 'deposit' ? 'Befizetés a kasszába' : 'Kivét a kasszából'}</h3>
                            <input
                                type="number"
                                placeholder="Összeg"
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                                className="w-full bg-black border border-zinc-700 rounded-xl p-4 text-2xl text-white font-mono mb-4 focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                            <input
                                type="text"
                                placeholder="Megjegyzés / Ok (pl. visszajáró feltöltés)"
                                value={reason}
                                onChange={e => setReason(e.target.value)}
                                className="w-full bg-zinc-800 border-none rounded-xl p-3 text-white mb-6"
                            />
                            <div className="flex gap-2">
                                <button onClick={() => handleMove(step)} className={`flex-1 py-3 rounded-lg font-bold text-white ${step === 'deposit' ? 'bg-blue-600' : 'bg-rose-600'}`}>Rögzítés</button>
                                <button onClick={() => setStep('menu')} className="px-4 bg-zinc-700 text-white rounded-lg">Mégse</button>
                            </div>
                        </div>
                    )}

                    {/* CLOSE SHIFT */}
                    {step === 'close' && (
                        <div>
                            <h3 className="text-lg text-white mb-2">Műszak Zárása (Leszámolás)</h3>
                            <p className="text-zinc-500 text-sm mb-4">Kérlek, számold meg a kasszában lévő készpénzt.</p>

                            {renderDenomInput()}

                            <div className="mt-4 bg-zinc-950 border border-zinc-800 p-4 rounded-xl mb-6">
                                <div className="flex justify-between items-center">
                                    <span className="text-zinc-400">Megszámolt összeg:</span>
                                    <span className="font-bold text-2xl text-white">{calculatedTotal.toLocaleString()} Ft</span>
                                </div>
                            </div>

                            <button onClick={handleCloseShift} className="w-full bg-red-600 hover:bg-red-500 text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-red-900/20">
                                🏁 Zárás Véglegesítése
                            </button>
                            <button onClick={() => setStep('menu')} className="w-full mt-2 py-3 text-zinc-500 hover:text-white">Mégse</button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// 📜 KORÁBBI DOKUMENTUMOK MODAL (LEGACY)
function DocumentsModal_Legacy({ onClose, receipts, setReceipts, onReprint }) {
    const [searchTerm, setSearchTerm] = React.useState("");

    const filtered = receipts.slice().reverse().filter(r =>
        r.id.includes(searchTerm) ||
        (r.items && r.items.some(i => i.name.toLowerCase().includes(searchTerm.toLowerCase())))
    );

    const handleStorno = (receipt) => {
        if (!confirm("Biztosan sztornózni szeretnéd ezt a nyugtát?")) return;
        const updated = receipts.map(r => r.id === receipt.id ? { ...r, storno: true } : r);
        setReceipts(updated);
        // Here you would also update the backend/orders list to reflect negative stock change if needed
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-zinc-900 w-full max-w-4xl h-[85vh] rounded-3xl border border-zinc-800 flex flex-col overflow-hidden shadow-2xl">
                <div className="p-5 border-b border-zinc-800 bg-zinc-950 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-zinc-100 flex items-center gap-2">📜 Előzmények (Nyugták)</h2>
                    <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-full transition">✕</button>
                </div>

                <div className="p-4 bg-zinc-900 border-b border-zinc-800">
                    <input
                        type="text"
                        placeholder="Keresés nyugtaszám vagy termék alapján..."
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-3 text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                    {filtered.map(r => (
                        <div key={r.id} className={`bg-black/40 border ${r.storno ? 'border-red-900/50' : 'border-zinc-800'} p-4 rounded-xl flex justify-between items-center hover:bg-black/60 transition group`}>
                            <div>
                                <div className="flex items-center gap-3">
                                    <span className="font-mono text-indigo-300 font-bold">{r.id}</span>
                                    {r.storno && <span className="bg-red-900/50 text-red-200 text-xs px-2 py-0.5 rounded uppercase font-bold">Sztornózva</span>}
                                </div>
                                <div className="text-xs text-zinc-500 mt-1">{new Date(r.timestamp).toLocaleString('hu-HU')}</div>
                                <div className="text-zinc-400 text-sm mt-2 limit-text-2">
                                    {r.items ? r.items.map(i => `${i.qty}x ${i.name}`).join(', ') : 'Ismeretlen tételek'}
                                </div>
                            </div>
                            <div className="text-right">
                                <div className={`text-xl font-bold ${r.storno ? 'text-zinc-600 line-through' : 'text-white'}`}>
                                    {Math.round(r.total).toLocaleString()} Ft
                                </div>
                                <div className="flex gap-2 mt-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition">
                                    <button onClick={() => onReprint(r)} className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 rounded text-xs text-zinc-300">
                                        🖨️
                                    </button>
                                    {!r.storno && (
                                        <button onClick={() => handleStorno(r)} className="px-3 py-1 bg-red-900/20 hover:bg-red-900/40 border border-red-900/30 text-red-400 rounded text-xs">
                                            Sztornó
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                    {filtered.length === 0 && (
                        <div className="text-center text-zinc-500 py-10 italic">Nincs találat.</div>
                    )}
                </div>
            </div>
        </div>
    );
}

// 💾 BACKUP SETTINGS MODAL
function BackupSettingsModal({ onClose, backupSettings, setBackupSettings, backupFolderName, selectBackupFolder, performBackup }) {

    // Auto-save effect
    React.useEffect(() => {
        localStorage.setItem('backupSettings', JSON.stringify(backupSettings));
    }, [backupSettings]);

    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="bg-zinc-900 border border-zinc-700 w-full max-w-lg rounded-2xl p-6 shadow-2xl">
                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">💾 Biztonsági Mentés Beállítások</h2>

                <div className="space-y-6">
                    <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800">
                        <label className="flex items-center gap-3 cursor-pointer mb-2">
                            <input
                                type="checkbox"
                                checked={backupSettings.enabled}
                                onChange={(e) => setBackupSettings({ ...backupSettings, enabled: e.target.checked })}
                                className="w-5 h-5 rounded bg-zinc-800 border-zinc-600 text-indigo-500"
                            />
                            <span className="font-bold text-zinc-200">Automatikus mentés engedélyezése</span>
                        </label>
                        <p className="text-xs text-zinc-500 ml-8">Ha be van kapcsolva, a rendszer rendszeresen menti az adatbázist a megadott mappába.</p>
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="text-zinc-400 text-sm">Mentés gyakorisága (perc)</label>
                        <input
                            type="number"
                            value={backupSettings.intervalMinutes}
                            onChange={(e) => setBackupSettings({ ...backupSettings, intervalMinutes: parseInt(e.target.value) || 30 })}
                            className="bg-black border border-zinc-700 rounded-lg p-3 text-white"
                            min="5"
                        />
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="text-zinc-400 text-sm">Mentési mappa</label>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={backupFolderName || "Nincs mappa kiválasztva"}
                                readOnly
                                className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg p-3 text-zinc-400 text-xs font-mono truncate"
                            />
                            <button onClick={selectBackupFolder} className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 rounded-lg font-bold text-sm">Mappa...</button>
                        </div>
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="text-zinc-400 text-sm">Megőrzött mentések száma (rotálás)</label>
                        <input
                            type="number"
                            value={backupSettings.maxBackups || 50}
                            onChange={(e) => setBackupSettings({ ...backupSettings, maxBackups: parseInt(e.target.value) || 50 })}
                            className="bg-black border border-zinc-700 rounded-lg p-3 text-white"
                        />
                    </div>
                </div>

                <div className="mt-8 flex gap-3">
                    <button onClick={performBackup} className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white py-3 rounded-xl font-bold border border-zinc-600">
                        Mentés Most
                    </button>
                    <button onClick={onClose} className="px-6 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-zinc-400 rounded-xl">
                        Bezárás
                    </button>
                </div>
            </div>
        </div>
    );
}

// 📂 KATEGÓRIA MENEDZSER (MODAL HELYETT INLINE IS HASZNÁLHATÓ, DE MOST MODAL)
function CategoryManager({ onClose, categories, setCategories, products }) {
    const [editForm, setEditForm] = React.useState(null); // { id, name, color, parentId }
    const [expandedNodes, setExpandedNodes] = React.useState({});

    // Default Colors
    const colors = ['#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#d946ef', '#f43f5e', '#71717a'];

    // Helper to build tree
    const buildTree = (cats) => {
        const map = {};
        cats.forEach(c => map[c.id] = { ...c, children: [] });
        const tree = [];
        cats.forEach(c => {
            if (c.parentId && map[c.parentId]) {
                map[c.parentId].children.push(map[c.id]);
            } else {
                tree.push(map[c.id]);
            }
        });
        return tree;
    };

    const treeData = React.useMemo(() => buildTree(categories), [categories]);

    // Actions
    const startEdit = (cat) => setEditForm({ ...cat });
    const cancelEdit = () => setEditForm(null);
    const saveEdit = () => {
        if (!editForm) return;
        setCategories(categories.map(c => c.id === editForm.id ? editForm : c));
        setEditForm(null);
    };

    const deleteCategory = (id) => {
        if (products.some(p => p.categoryId === id)) {
            alert("Nem törölheted: Van olyan termék, ami ehhez a kategóriához tartozik!");
            return;
        }
        if (categories.some(c => c.parentId === id)) {
            alert("Nem törölheted: Vannak alkategóriái!");
            return;
        }
        if (confirm("Biztosan törlöd?")) {
            setCategories(categories.filter(c => c.id !== id));
        }
    };

    const addCategory = (parentId = null) => {
        const name = prompt("Új kategória neve:");
        if (name) {
            const newCat = {
                id: 'cat_' + Date.now(),
                name,
                color: colors[Math.floor(Math.random() * colors.length)],
                parentId
            };
            setCategories([...categories, newCat]);
            // Auto expand parent
            if (parentId) setExpandedNodes(prev => ({ ...prev, [parentId]: true }));
        }
    };

    const toggleNode = (id) => {
        setExpandedNodes(prev => ({ ...prev, [id]: !prev[id] }));
    };

    // Recursive Render
    const renderNode = (category, depth = 0) => {
        const hasChildren = category.children && category.children.length > 0;
        const isExpanded = expandedNodes[category.id];
        const isEditing = editForm && editForm.id === category.id;
        const productCount = products.filter(p => p.categoryId === category.id).length;

        return (
            <>
                <div className="flex items-center gap-2 p-2 bg-zinc-800/30 rounded-lg hover:bg-zinc-800/50 transition group"
                    style={{ paddingLeft: `${depth * 20}px` }}>
                    {/* Expand/Collapse */}
                    {hasChildren && (
                        <button
                            onClick={() => toggleNode(category.id)}
                            className="w-5 h-5 flex items-center justify-center text-zinc-400 hover:text-zinc-200 transition"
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
                                className="flex-1 bg-zinc-900 border border-emerald-500 rounded px-2 py-1 text-sm text-zinc-200 focus:outline-none"
                                autoFocus
                            />
                            <select
                                value={editForm.parentId || ""}
                                onChange={(e) => setEditForm({ ...editForm, parentId: e.target.value || null })}
                                className="bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-300"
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
                                <span className="font-medium text-zinc-200" style={{ color: category.color }}>
                                    {category.name}
                                </span>
                                {productCount > 0 && (
                                    <span className="ml-2 text-xs text-zinc-500">({productCount})</span>
                                )}
                            </div>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                                <button
                                    onClick={() => startEdit(category)}
                                    className="text-zinc-500 hover:text-blue-400 transition p-1 text-sm"
                                    title="Szerkesztés"
                                >
                                    ✏️
                                </button>
                                <button
                                    onClick={() => addCategory(category.id)}
                                    className="text-zinc-500 hover:text-emerald-400 transition p-1 text-sm"
                                    title="Alkategória hozzáadása"
                                >
                                    ➕
                                </button>
                                <button
                                    onClick={() => deleteCategory(category.id)}
                                    className="text-zinc-500 hover:text-red-400 transition p-1 text-sm"
                                    title="Törlés"
                                >
                                    🗑️
                                </button>
                            </div>
                        </>
                    )}
                </div>

                {/* Recursion for children */}
                {isExpanded && category.children && (
                    <div className="mt-1 space-y-1">
                        {category.children.map(child => (
                            <div key={child.id}>{renderNode(child, depth + 1)}</div>
                        ))}
                    </div>
                )}
            </>
        );
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-zinc-950 w-full max-w-2xl h-[80vh] rounded-2xl border border-zinc-800 flex flex-col shadow-2xl">
                <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50 rounded-t-2xl">
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">📂 Kategóriák Kezelése</h2>
                    <button onClick={onClose} className="text-zinc-500 hover:text-white transition">✕</button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-1">
                    <button
                        onClick={() => addCategory()}
                        className="w-full py-3 border-2 border-dashed border-zinc-800 rounded-lg text-zinc-500 hover:text-emerald-400 hover:border-emerald-500/50 hover:bg-emerald-500/5 transition mb-4 font-bold text-sm"
                    >
                        + Új Főkategória
                    </button>

                    {treeData.map(node => (
                        <div key={node.id} className="mb-1">
                            {renderNode(node)}
                        </div>
                    ))}

                    {treeData.length === 0 && (
                        <div className="text-center text-zinc-600 py-10">Még nincsenek kategóriák.</div>
                    )}
                </div>
            </div>
        </div>
    );
}
