// 🧾 KIMENŐ SZÁMLA (BILLINGO) MODAL
function BillingoInvoiceModal({ paymentData, onClose, onSave }) {
    const [customer, setCustomer] = React.useState({
        name: "",
        email: "",
        taxNumber: "",
        zip: "",
        city: "",
        street: ""
    });
    const [isSubmitting, setIsSubmitting] = React.useState(false);

    const totalAmount = paymentData.items.reduce((sum, item) => sum + (item.price * item.qty), 0);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const response = await fetch('/api/billingo/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...paymentData,
                    customer
                })
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || "Hiba történt a számlázás során.");
            }

            const invoiceData = await response.json();

            // Save Success Response
            onSave(invoiceData);
            alert(`✅ Számla sikeresen kiállítva!\nSzámlaszám: ${invoiceData.invoice_number}`);
        } catch (error) {
            console.error("Számlázási hiba:", error);
            alert("❌ Hiba történt: " + error.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-fade-in">
            <div className="w-full max-w-5xl bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-700 flex flex-col md:flex-row overflow-hidden h-auto max-h-[90vh]">

                {/* Left: Summary Panel */}
                <div className="w-full md:w-1/3 bg-zinc-950 p-6 border-r border-zinc-800 overflow-y-auto hidden md:block">
                    <h3 className="text-lg font-bold text-zinc-100 mb-6 flex items-center gap-2">
                        <span>🛒</span> Tétel összesítő
                    </h3>

                    <div className="space-y-4 mb-6">
                        {paymentData.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-sm">
                                <div>
                                    <div className="text-zinc-300">{item.name}</div>
                                    <div className="text-xs text-zinc-500">{item.qty} x {item.price.toLocaleString()} Ft</div>
                                </div>
                                <div className="text-zinc-300 font-medium">
                                    {(item.qty * item.price).toLocaleString()} Ft
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="border-t border-zinc-800 pt-4 space-y-2">
                        <div className="flex justify-between text-zinc-400">
                            <span>Nettó</span>
                            <span>{Math.round(totalAmount / 1.27).toLocaleString()} Ft</span>
                        </div>
                        <div className="flex justify-between text-zinc-400">
                            <span>ÁFA (27%)</span>
                            <span>{Math.round(totalAmount - (totalAmount / 1.27)).toLocaleString()} Ft</span>
                        </div>
                        <div className="flex justify-between text-xl font-bold text-emerald-400 pt-2 border-t border-zinc-800 mt-2">
                            <span>Összesen</span>
                            <span>{totalAmount.toLocaleString()} Ft</span>
                        </div>
                    </div>
                </div>

                {/* Right: Form Panel */}
                <div className="flex-1 p-6 md:p-8 overflow-y-auto">
                    <div className="flex justify-between items-start mb-8">
                        <div>
                            <h2 className="text-2xl font-bold text-white mb-1">Számla kiállítása</h2>
                            <p className="text-sm text-zinc-400">Billingo integráció</p>
                        </div>
                        <button onClick={onClose} className="p-2 bg-zinc-800 rounded-lg hover:bg-zinc-700 text-zinc-400 transition">
                            ✕
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Customer Info */}
                        <div className="space-y-4">
                            <h3 className="text-sm font-bold text-zinc-500 uppercase tracking-wider">Vevő adatok</h3>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-xs text-zinc-400">Vevő neve</label>
                                    <input
                                        required
                                        type="text"
                                        value={customer.name}
                                        onChange={e => setCustomer({ ...customer, name: e.target.value })}
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500 transition"
                                        placeholder="Példa Kft."
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs text-zinc-400">Adószám (opcionális)</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={customer.taxNumber}
                                            onChange={e => setCustomer({ ...customer, taxNumber: e.target.value })}
                                            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500 transition"
                                            placeholder="12345678-1-42"
                                        />
                                        <button
                                            type="button"
                                            onClick={async () => {
                                                if (!customer.taxNumber || customer.taxNumber.length < 8) {
                                                    alert("Kérlek adj meg legalább 8 karaktert az adószámból!");
                                                    return;
                                                }
                                                try {
                                                    const res = await fetch(`/api/billingo/taxcode?code=${customer.taxNumber}`);
                                                    if (!res.ok) throw new Error("Nem található cég ezzel az adószámmal.");
                                                    const data = await res.json();

                                                    if (data.name) {
                                                        setCustomer(prev => ({
                                                            ...prev,
                                                            name: data.name,
                                                            zip: data.address?.post_code || "",
                                                            city: data.address?.city || "",
                                                            street: data.address?.address || ""
                                                        }));
                                                    }
                                                } catch (err) {
                                                    alert(err.message);
                                                }
                                            }}
                                            className="px-3 py-2 bg-zinc-700 hover:bg-zinc-600 rounded-lg text-zinc-200 transition"
                                            title="Automatikus kitöltés"
                                        >
                                            🔍
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs text-zinc-400">Email cím</label>
                                <input
                                    required
                                    type="email"
                                    value={customer.email}
                                    onChange={e => setCustomer({ ...customer, email: e.target.value })}
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500 transition"
                                    placeholder="vevo@pelda.hu"
                                />
                            </div>

                            <div className="grid grid-cols-6 gap-4">
                                <div className="col-span-2 space-y-1">
                                    <label className="text-xs text-zinc-400">Irányítószám</label>
                                    <input
                                        required
                                        type="text"
                                        value={customer.zip}
                                        onChange={e => setCustomer({ ...customer, zip: e.target.value })}
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500 transition"
                                    />
                                </div>
                                <div className="col-span-4 space-y-1">
                                    <label className="text-xs text-zinc-400">Város</label>
                                    <input
                                        required
                                        type="text"
                                        value={customer.city}
                                        onChange={e => setCustomer({ ...customer, city: e.target.value })}
                                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500 transition"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs text-zinc-400">Utca, házszám</label>
                                <input
                                    required
                                    type="text"
                                    value={customer.street}
                                    onChange={e => setCustomer({ ...customer, street: e.target.value })}
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500 transition"
                                />
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="pt-6 border-t border-zinc-800 flex gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium transition"
                            >
                                Mégse
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-indigo-900/30 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? (
                                    <>
                                        <span className="animate-spin">⏳</span> Küldés...
                                    </>
                                ) : (
                                    <>
                                        <span>☁️</span> Számla beküldése
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
