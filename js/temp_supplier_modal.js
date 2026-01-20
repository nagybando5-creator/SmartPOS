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

    // Analyze / Preview Matches
    const analyzeMatches = () => {
        if (!selectedSupplier || !mapping.idColumn) {
            alert("Kérlek válassz beszállítót és azonosító oszlopot!");
            return;
        }

        let found = 0;
        let notFound = 0;
        let details = [];

        fileData.forEach(row => {
            const idVal = String(row[mapping.idColumn] || "").trim().toLowerCase();
            if (!idVal) return;

            const product = products.find(p => {
                if (mapping.idType === 'sku') return (p.sku || "").toLowerCase() === idVal;
                if (mapping.idType === 'barcode') return (p.barcode || "").toLowerCase() === idVal;
                if (mapping.idType === 'name') return (p.name || "").toLowerCase() === idVal;
                return false;
            });

            if (product) {
                found++;
                details.push({ ...product, _newSupplier: selectedSupplier });
            } else {
                notFound++;
            }
        });

        setMatchResult({ found, notFound, details });
        setStep(3);
    };

    // Apply Changes
    const applyChanges = () => {
        const matchedIds = new Set(matchResult.details.map(d => d.id));
        const updatedProducts = products.map(p => {
            if (matchedIds.has(p.id)) {
                return { ...p, supplier: selectedSupplier };
            }
            return p;
        });

        setProducts(updatedProducts);
        alert(`✅ Sikeresen frissítve ${matchResult.found} termék beszállítója: ${selectedSupplier}`);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-2xl flex flex-col shadow-2xl overflow-hidden">
                <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-800/50">
                    <div>
                        <h3 className="text-xl font-bold text-white">🔗 Termék - Beszállító Párosítás</h3>
                        <p className="text-zinc-400 text-sm">XLSX fájl alapján beszállító hozzárendelése</p>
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
                                        accept=".xlsx, .xls"
                                        onChange={handleFileUpload}
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                    />
                                    <div className="text-4xl mb-3">📄</div>
                                    <div className="text-zinc-300 font-medium">{fileName || "Kattints vagy húzd ide a fájlt"}</div>
                                    <div className="text-zinc-500 text-xs mt-1">.xlsx, .xls formátum</div>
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
                                Tovább a párosításhoz →
                            </button>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-6">
                            <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 flex gap-3 text-blue-300">
                                <span className="text-2xl">ℹ️</span>
                                <div className="text-sm">
                                    A fájlban talált oszlopok közül válaszd ki azt, amelyik alapján azonosítani tudjuk a termékeket (pl. Cikkszám vagy Vonalkód).
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-zinc-400 text-sm font-medium mb-2">Azonosító Oszlop (Fájlból)</label>
                                    <select
                                        value={mapping.idColumn}
                                        onChange={e => setMapping({ ...mapping, idColumn: e.target.value })}
                                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
                                    >
                                        <option value="">-- Válassz oszlopot --</option>
                                        {headers.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-zinc-400 text-sm font-medium mb-2">Azonosító Típusa (Rendszerben)</label>
                                    <select
                                        value={mapping.idType}
                                        onChange={e => setMapping({ ...mapping, idType: e.target.value })}
                                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500"
                                    >
                                        <option value="sku">Cikkszám (SKU)</option>
                                        <option value="barcode">Vonalkód</option>
                                        <option value="name">Név (Pontos egyezés)</option>
                                    </select>
                                </div>
                            </div>

                            <button
                                onClick={analyzeMatches}
                                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold transition shadow-lg shadow-emerald-900/20"
                            >
                                🔍 Elemzés futtatása
                            </button>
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
                                </div>
                            </div>

                            <div className="text-zinc-300 text-sm">
                                A {matchResult.found} megtalált termékhez beállítjuk a következő beszállítót: <br />
                                <span className="text-white font-bold text-lg mt-2 inline-block">{selectedSupplier}</span>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setStep(1)}
                                    className="flex-1 py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl font-bold transition"
                                >
                                    Újra
                                </button>
                                <button
                                    onClick={applyChanges}
                                    className="flex-[2] py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-bold transition shadow-lg shadow-purple-900/20"
                                >
                                    🚀 Módosítások Alkalmazása
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
