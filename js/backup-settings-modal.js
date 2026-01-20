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
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl overflow-hidden">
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
