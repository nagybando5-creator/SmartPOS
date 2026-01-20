// 📦 IndexedDB Helper for handling File Handles
const idbHelper = {
    get: async () => {
        return new Promise((resolve) => {
            const req = indexedDB.open('gazda_pos_db_handles', 1);
            req.onupgradeneeded = (e) => {
                e.target.result.createObjectStore('handles');
            };
            req.onsuccess = (e) => {
                const db = e.target.result;
                const tx = db.transaction('handles', 'readonly');
                const store = tx.objectStore('handles');
                const getReq = store.get('main_db_handle');
                getReq.onsuccess = () => resolve(getReq.result);
                getReq.onerror = () => resolve(null);
            };
            req.onerror = () => resolve(null);
        });
    },
    set: async (handle) => {
        return new Promise((resolve) => {
            const req = indexedDB.open('gazda_pos_db_handles', 1);
            req.onsuccess = (e) => {
                const db = e.target.result;
                const tx = db.transaction('handles', 'readwrite');
                const store = tx.objectStore('handles');
                store.put(handle, 'main_db_handle');
                tx.oncomplete = () => resolve(true);
            };
        });
    }
};

// 💾 FILE SYSTEM DATABASE HOOK
const useFileSystemDatabase = () => {
    const [fileHandle, setFileHandle] = React.useState(null);
    const [isConnected, setIsConnected] = React.useState(false);
    const [lastSaved, setLastSaved] = React.useState(null);
    const [isSaving, setIsSaving] = React.useState(false);
    const [dbName, setDbName] = React.useState("");
    const [permissionNeeded, setPermissionNeeded] = React.useState(false);

    // Initialize from IndexedDB
    React.useEffect(() => {
        const checkPreviousConnection = async () => {
            const handle = await idbHelper.get();
            if (handle) {
                setFileHandle(handle);
                setDbName(handle.name);

                // Check permission
                const perm = await handle.queryPermission({ mode: 'readwrite' });
                if (perm === 'granted') {
                    setIsConnected(true);
                } else {
                    setPermissionNeeded(true);
                    // Note: We cannot requestPermission here automatically, requires gesture.
                }
            }
        };
        checkPreviousConnection();
    }, []);

    // Function to verify permission (must be called from click handler)
    const verifyPermission = async () => {
        if (!fileHandle) return false;
        const perm = await fileHandle.requestPermission({ mode: 'readwrite' });
        if (perm === 'granted') {
            setPermissionNeeded(false);
            setIsConnected(true);
            return true;
        }
        return false;
    };

    const connect = async () => {
        try {
            const pickerOpts = {
                types: [
                    {
                        description: 'JSON Database Files',
                        accept: {
                            'application/json': ['.json']
                        }
                    },
                ],
                excludeAcceptAllOption: true,
                multiple: false
            };

            // Open file picker
            const [handle] = await window.showOpenFilePicker(pickerOpts);
            setFileHandle(handle);
            setDbName(handle.name);

            // Persist handle
            await idbHelper.set(handle);


            // Request permission immediately (while we count as user gesture)
            // This prevents "User activation is required" when trying to save later
            const perm = await handle.queryPermission({ mode: 'readwrite' });
            if (perm !== 'granted') {
                await handle.requestPermission({ mode: 'readwrite' });
            }

            setIsConnected(true);

            // Initial load
            const file = await handle.getFile();
            const text = await file.text();

            try {
                const data = JSON.parse(text);
                return { success: true, data };
            } catch (jsonErr) {
                // If empty or invalid, ask to initialize
                if (confirm("A kiválasztott fájl üres vagy érvénytelen. Szeretnéd inicializálni egy üres adatbázissal?")) {
                    return { success: true, data: { products: [], categories: [] } };
                }
                throw new Error("Invalid JSON");
            }

        } catch (err) {
            console.error("Database connection failed:", err);
            if (err.name !== 'AbortError') {
                alert("Hiba a fájl megnyitásakor: " + err.message);
            }
            return { success: false, error: err };
        }
    };

    const save = React.useCallback(async (data) => {
        if (!fileHandle) return;

        try {
            setIsSaving(true);
            const writable = await fileHandle.createWritable();
            await writable.write(JSON.stringify(data, null, 2));
            await writable.close();
            setLastSaved(new Date());
        } catch (err) {
            console.error("Save failed:", err);
            alert("MENTÉSI HIBA! A változások nem lettek elmentve a fájlba. " + err.message);
        } finally {
            setIsSaving(false);
        }
    }, [fileHandle]);

    return { connect, save, isConnected, isSaving, lastSaved, dbName, verifyPermission, permissionNeeded, fileHandle };
};

// 💽 ADATBÁZIS KAPCSOLAT MODAL
function DatabaseConnectionModal({ onConnect, onClose }) {
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-zinc-950/90 backdrop-blur-sm p-4 animate-fade-in">
            <div className="w-full max-w-lg bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl p-8 text-center">
                <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <span className="text-4xl">💽</span>
                </div>

                <h2 className="text-2xl font-bold text-zinc-100 mb-2">Adatbázis Kapcsolat</h2>
                <p className="text-zinc-400 mb-8">
                    A nagy mennyiségű árucikk (7000+) miatt a böngésző tárolója már nem elegendő.
                    Kérlek válassz egy fájlt a számítógépeden, ahol biztonságosan tárolhatjuk az adatokat.
                </p>

                <div className="space-y-4">
                    <button
                        onClick={onConnect}
                        className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold rounded-xl transition flex items-center justify-center gap-3 text-lg"
                    >
                        <span>📂</span> Meglévő Adatbázis Megnyitása
                    </button>

                    <button
                        onClick={async () => {
                            try {
                                const handle = await window.showSaveFilePicker({
                                    suggestedName: 'gazda_db.json',
                                    types: [{
                                        description: 'JSON Database Files',
                                        accept: { 'application/json': ['.json'] },
                                    }],
                                });
                                // Initialize with empty structure
                                const writable = await handle.createWritable();
                                await writable.write(JSON.stringify({
                                    products: [],
                                    categories: [],
                                    orders: [],
                                    receipts: [],
                                    suppliers: []
                                }, null, 2));
                                await writable.close();

                                alert("Fájl létrehozva! Most nyisd meg a fenti (📂) gombbal.");
                            } catch (err) {
                                if (err.name !== 'AbortError') alert("Hiba: " + err.message);
                            }
                        }}
                        className="w-full py-3 bg-zinc-800 border border-zinc-600 hover:bg-zinc-700 text-zinc-300 font-bold rounded-xl transition flex items-center justify-center gap-3"
                    >
                        <span>✨</span> Új Adatbázis Létrehozása
                    </button>

                    <div className="text-xs text-zinc-500">
                        A "Létrehozás" gombbal készíthetsz egy újat, majd a "Megnyitás" gombbal töltheted be.
                    </div>
                </div>

                <button
                    onClick={onClose}
                    className="mt-6 text-zinc-500 hover:text-zinc-300 text-sm underline"
                >
                    Folytatás mentés nélkül (Nem ajánlott)
                </button>
            </div>
        </div>
    );
}


window.useFileSystemDatabase = useFileSystemDatabase;
window.DatabaseConnectionModal = DatabaseConnectionModal;
