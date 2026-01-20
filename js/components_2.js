
// 💳 FIZETÉSI MODAL (MODERN)

// 📝 FIZETÉSI MODAL
function PaymentModal({ isOpen, onClose, cart, subtotal, formatHuf, clearCart, isInvoiceMode, onProceedToInvoice, useDirectPrint, printAgentUrl, onNativePrint, receiptSettings, onPaymentUpdate, onPaymentComplete, customers, setCustomers, initialSelectedCustomer, loyaltySettings }) {
    if (!isOpen) return null;

    // --- State ---
    const [step, setStep] = React.useState('payment'); // 'payment' | 'receipt'
    const [payments, setPayments] = React.useState([]);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = React.useState("cash");
    const [paymentAmount, setPaymentAmount] = React.useState("");
    const [discount, setDiscount] = React.useState({ type: null, value: 0 });
    const [discountBase, setDiscountBase] = React.useState('gross'); // 'gross' or 'net'
    const [selectedCustomer, setSelectedCustomer] = React.useState(initialSelectedCustomer || null);
    const [customerSearch, setCustomerSearch] = React.useState("");
    const [isPrinting, setIsPrinting] = React.useState(false);
    const [savedCartForReceipt, setSavedCartForReceipt] = React.useState([]);
    const [savedTotalForReceipt, setSavedTotalForReceipt] = React.useState(0);
    const [savedSubtotalForReceipt, setSavedSubtotalForReceipt] = React.useState(0);
    const [savedDiscountForReceipt, setSavedDiscountForReceipt] = React.useState(0);
    const [savedDiscountTypeForReceipt, setSavedDiscountTypeForReceipt] = React.useState(null);
    const [savedPaymentsForReceipt, setSavedPaymentsForReceipt] = React.useState([]);
    const [redeemedPoints, setRedeemedPoints] = React.useState(0); // Loyalty points to redeem
    const [pointsInputMode, setPointsInputMode] = React.useState(false); // When true, numpad enters points
    const [savedCustomerForReceipt, setSavedCustomerForReceipt] = React.useState(null); // Customer with loyalty info for receipt
    // 🧾 Számlázz.hu Search State
    const [szamlazzSearchResults, setSzamlazzSearchResults] = React.useState([]);
    const [isSzamlazzSearching, setIsSzamlazzSearching] = React.useState(false);

    // Sync selectedCustomer with initialSelectedCustomer when modal opens
    React.useEffect(() => {
        if (isOpen && initialSelectedCustomer) {
            setSelectedCustomer(initialSelectedCustomer);
        }
    }, [isOpen, initialSelectedCustomer]);




    // --- Calculations ---
    const calculateTotals = () => {
        // Calculate base for percentage discount (net or gross)
        const baseForPercent = discountBase === 'net' ? Math.round(subtotal / 1.27) : subtotal;
        const discountAmountValue = (!discount.type || !discount.value) ? 0 :
            (discount.type === 'percent' ? Math.round(baseForPercent * (discount.value / 100)) : discount.value);

        // Also detect "baked-in" discounts from Smart Discount feature
        const bakedInDiscount = cart.reduce((sum, item) => {
            const retail = item.product.retailPrice || item.product.price;
            const current = item.product.price;
            return sum + (Math.max(0, retail - current) * item.qty);
        }, 0);

        const totalAfterDiscount = subtotal - discountAmountValue;
        const totalUnifiedDiscount = discountAmountValue + bakedInDiscount;
        const retailSubtotal = subtotal + bakedInDiscount;

        const applyHungarianRounding = (amount) => {
            const lastDigit = amount % 10;
            if (lastDigit === 0 || lastDigit === 5) return amount;
            if (lastDigit < 3) return amount - lastDigit;
            if (lastDigit < 8) return amount + (5 - lastDigit);
            return amount + (10 - lastDigit);
        };

        const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
        const remainingRaw = totalAfterDiscount - totalPaid;

        const remainingToPay = selectedPaymentMethod === 'cash'
            ? applyHungarianRounding(remainingRaw > 0 ? remainingRaw : 0)
            : (remainingRaw > 0 ? remainingRaw : 0);

        const inputAmountValue = parseFloat(paymentAmount) || 0;

        // Calculate change (visszajáró) strictly based on input amount vs remaining
        // Only valid if input is enough to cover remaining (or part of it if assuming typical cash flow)
        // But logic is: Change = (TotalPaidSoFar + CurrentInput) - TotalRequired

        const roundedTotal = selectedPaymentMethod === 'cash' ? applyHungarianRounding(totalAfterDiscount) : totalAfterDiscount;
        const storedOverpayment = payments.reduce((sum, p) => sum + ((p.inputAmount || p.amount) - p.amount), 0);

        let calculatedChange = 0;

        if (selectedPaymentMethod === 'cash') {
            const needed = roundedTotal - totalPaid;
            if (needed <= 0) {
                // Fully paid, just show the stored change
                calculatedChange = storedOverpayment;
            } else {
                // Still paying
                if (inputAmountValue > needed) {
                    calculatedChange = (inputAmountValue - needed) + storedOverpayment;
                } else {
                    calculatedChange = storedOverpayment;
                }
            }
        } else {
            // Non-Cash: standard logic (though usually 0 change)
            if (remainingRaw < 0) {
                calculatedChange = Math.abs(remainingRaw);
            } else if (inputAmountValue > remainingToPay) {
                calculatedChange = inputAmountValue - remainingToPay;
            }
        }

        const totalHandedOver = payments.reduce((sum, p) => sum + (p.inputAmount || p.amount), 0);

        return {
            total: totalAfterDiscount,
            roundedTotal: roundedTotal,
            paid: totalPaid,
            totalHandedOver: totalHandedOver,
            remaining: remainingToPay,
            change: calculatedChange,
            inputAmount: inputAmountValue,
            totalDiscount: totalUnifiedDiscount,
            retailSubtotal: retailSubtotal
        };
    };

    const totals = calculateTotals();

    // Broadcast payment state
    React.useEffect(() => {
        if (onPaymentUpdate) {
            onPaymentUpdate({
                total: totals.total,
                roundedTotal: totals.roundedTotal,
                paid: totals.totalHandedOver + totals.inputAmount, // Use actual handed over amount for display
                remaining: Math.max(0, totals.remaining - totals.inputAmount),
                change: totals.change,
                method: selectedPaymentMethod
            });
        }
    }, [totals.total, totals.paid, totals.inputAmount, totals.remaining, totals.change, selectedPaymentMethod, onPaymentUpdate]);

    // Clear display on close
    React.useEffect(() => {
        return () => {
            if (onPaymentUpdate) onPaymentUpdate(null);
        };
    }, []);

    // ... (rest of computations mostly replaced by totals object usage or kept for renders)

    // Derived values for render (backward compatibility with existing render code)
    const discountAmount = (!discount.type || !discount.value) ? 0 :
        (discount.type === 'percent' ? Math.round(subtotal * (discount.value / 100)) : discount.value);
    const totalAfterDiscount = subtotal - discountAmount;
    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
    // Calculate loyalty points discount
    const loyaltyDiscount = loyaltySettings && redeemedPoints > 0
        ? Math.round(redeemedPoints * (loyaltySettings.pointValue || 1))
        : 0;
    const finalTotal = Math.max(0, totalAfterDiscount - loyaltyDiscount);
    const remainingRaw = finalTotal - totalPaid;

    // For specific rounding logic used in handlers
    const applyHungarianRounding = (amount) => {
        const lastDigit = amount % 10;
        if (lastDigit === 0 || lastDigit === 5) return amount;
        if (lastDigit < 3) return amount - lastDigit;
        if (lastDigit < 8) return amount + (5 - lastDigit);
        return amount + (10 - lastDigit);
    };

    const remainingToPay = selectedPaymentMethod === 'cash'
        ? applyHungarianRounding(remainingRaw > 0 ? remainingRaw : 0)
        : (remainingRaw > 0 ? remainingRaw : 0);

    const currentRounding = selectedPaymentMethod === 'cash' ? remainingToPay - remainingRaw : 0;
    const inputAmount = parseFloat(paymentAmount) || 0;
    const changeAmount = (selectedPaymentMethod === 'cash' && inputAmount > remainingToPay)
        ? inputAmount - remainingToPay
        : 0;



    // --- Handlers ---

    // 🔍 SEARCH LOGIC WITH SZÁMLÁZZ.HU
    React.useEffect(() => {
        const handler = setTimeout(async () => {
            // 1. Reset if short
            if (customerSearch.length < 2) {
                setSzamlazzSearchResults([]);
                setIsSzamlazzSearching(false);
                return;
            }

            setIsSzamlazzSearching(true);

            // 2. Számlázz.hu Tax ID Lookup (if looks like Tax ID)
            // Tax IDs are usually 8 digits (+ checks) or 11 full. 
            // We trigger if it contains mainly numbers

            // Regex for Tax ID (simpler: at least 7 digits)
            const looksLikeTaxId = /[0-9]{7,}/.test(customerSearch);

            let remoteResults = [];

            if (looksLikeTaxId) {
                try {
                    const cleanTaxId = customerSearch.replace(/[^0-9]/g, '');
                    if (cleanTaxId.length >= 8) {
                        const xmlDoc = await callSzamlazz('query_taxpayer', {
                            taxNumber: cleanTaxId.substring(0, 8)
                        });

                        if (xmlDoc) {
                            // Parse Taxpayer Data
                            // Note: 'query_taxpayer' logic in callSzamlazz returns the full XML doc
                            // We need to extract data.

                            const name = xmlDoc.getElementsByTagName("nev")[0]?.textContent;

                            if (name) {
                                const taxCode = xmlDoc.getElementsByTagName("adazonosito")[0]?.textContent || customerSearch;
                                const city = xmlDoc.getElementsByTagName("telepules")[0]?.textContent || "";
                                const address = xmlDoc.getElementsByTagName("cim")[0]?.textContent || "";
                                const zip = xmlDoc.getElementsByTagName("irsz")[0]?.textContent || "";

                                remoteResults.push({
                                    id: 'sz_' + taxCode,
                                    name: name,
                                    taxcode: taxCode,
                                    address: {
                                        city, address, post_code: zip
                                    },
                                    email: '',
                                    phone: ''
                                });
                            }
                        }
                    }
                } catch (e) {
                    console.warn("Számlázz Search Error:", e);
                }
            }

            setSzamlazzSearchResults(remoteResults);
            setIsSzamlazzSearching(false);

        }, 500); // Debounce 500ms

        return () => clearTimeout(handler);
    }, [customerSearch]);

    // OLD Handler Removed - logic moved to effect

    const handleNumpadPress = (value) => {
        // If in points input mode, modify redeemedPoints instead
        if (pointsInputMode) {
            const maxPoints = selectedCustomer?.loyaltyPoints || 0;
            if (value === 'C') {
                setRedeemedPoints(0);
            } else if (value === 'backspace') {
                setRedeemedPoints(prev => Math.floor(prev / 10));
            } else if (value === '00') {
                setRedeemedPoints(prev => Math.min(maxPoints, prev * 100));
            } else if (value === '000') {
                setRedeemedPoints(prev => Math.min(maxPoints, prev * 1000));
            } else {
                const digit = parseInt(value);
                if (!isNaN(digit)) {
                    setRedeemedPoints(prev => Math.min(maxPoints, prev * 10 + digit));
                }
            }
            return;
        }

        // Normal payment amount mode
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
        // Validation removed to allow manual entry in Billingo Modal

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
                price: item.product.price,
                retailPrice: item.product.retailPrice || item.product.price,
                costPrice: item.product.costPrice,
                sku: item.product.sku,
                unit: item.product.unit || 'db',
                vat: item.product.vat || 27
            }))
        };

        const history = JSON.parse(localStorage.getItem("gazda_payment_history") || "[]");
        history.push(paymentDetails);
        localStorage.setItem("gazda_payment_history", JSON.stringify(history));

        // 🔥 Notify App
        if (onPaymentComplete) {
            onPaymentComplete(paymentDetails);
        }

        if (isInvoiceMode) {
            onProceedToInvoice(paymentDetails);
        } else {
            // IMPORTANT: Save cart and total BEFORE clearing for receipt printing
            setSavedCartForReceipt([...cart]);
            setSavedTotalForReceipt(finalTotal);
            setSavedSubtotalForReceipt(subtotal);
            setSavedDiscountForReceipt(discountAmount);
            setSavedDiscountTypeForReceipt(discount.type); // Save discount type (percent or fixed)
            setSavedPaymentsForReceipt([...payments]); // Save payments

            // 🎁 LOYALTY POINTS: Award points to customer & subtract redeemed points
            if (selectedCustomer && loyaltySettings && loyaltySettings.pointsPerAmount > 0) {
                const earnedPoints = Math.floor(finalTotal / loyaltySettings.pointsPerAmount);
                const netPoints = earnedPoints - redeemedPoints; // Can be negative if redeeming more than earning
                const newBalance = Math.max(0, (selectedCustomer.loyaltyPoints || 0) + netPoints);

                // Save customer with loyalty info for receipt (synchronous, before async state updates)
                setSavedCustomerForReceipt({
                    ...selectedCustomer,
                    loyaltyPoints: newBalance,
                    earnedPointsThisSale: earnedPoints,
                    redeemedPointsThisSale: redeemedPoints
                });

                setCustomers(prev => prev.map(c => {
                    if (c.id === selectedCustomer.id) {
                        return {
                            ...c,
                            loyaltyPoints: newBalance,
                            totalPurchases: (c.totalPurchases || 0) + finalTotal,
                            lastPurchaseAt: new Date().toISOString()
                        };
                    }
                    return c;
                }));
                // Update local selectedCustomer for receipt display
                setSelectedCustomer(prev => prev ? {
                    ...prev,
                    loyaltyPoints: newBalance,
                    earnedPointsThisSale: earnedPoints,
                    redeemedPointsThisSale: redeemedPoints
                } : null);
            } else if (selectedCustomer) {
                // Save customer without loyalty changes for receipt
                setSavedCustomerForReceipt(selectedCustomer);
            }

            setStep('receipt');
            clearCart();
        }
    };

    const handleClose = () => {
        setStep('payment');
        setPayments([]);
        setPaymentAmount("");
        setDiscount({ type: null, value: 0 });
        setRedeemedPoints(0); // Reset redeemed loyalty points
        setPointsInputMode(false); // Reset points input mode
        setSelectedCustomer(null);
        onClose();
    };

    const handlePrintReceipt = async () => {
        // Use saved values which were preserved before clearCart
        const itemsForReceipt = savedCartForReceipt.length > 0 ? savedCartForReceipt : cart;
        const totalForReceipt = savedTotalForReceipt > 0 ? savedTotalForReceipt : finalTotal;
        const paymentsForReceipt = savedPaymentsForReceipt.length > 0 ? savedPaymentsForReceipt : payments;

        // Calculate totals for receipt
        const totalInput = paymentsForReceipt.reduce((sum, p) => sum + (p.inputAmount || p.amount), 0);
        // Hungarian rounding logic
        const roundHUF = (amount) => {
            const lastDigit = amount % 10;
            if (lastDigit === 0 || lastDigit === 5) return amount;
            if (lastDigit < 3) return amount - lastDigit;
            if (lastDigit < 8) return amount + (5 - lastDigit);
            return amount + (10 - lastDigit);
        };
        const roundedTotal = roundHUF(totalForReceipt);
        const change = Math.max(0, totalInput - (paymentsForReceipt.some(p => p.method === 'cash') ? roundedTotal : totalForReceipt));

        const receiptData = {
            items: itemsForReceipt,
            total: totalForReceipt,
            itemsCount: itemsForReceipt.reduce((sum, item) => sum + (item.qty || 1), 0),
            discount: savedDiscountForReceipt > 0 ? savedDiscountForReceipt : discountAmount,
            discountType: savedDiscountTypeForReceipt || discount.type, // 'percent' or 'fixed'
            discountValue: discount.value, // Original discount value (e.g., 5 for 5% or 500 for 500 Ft)
            payments: paymentsForReceipt,
            roundedTotal: roundedTotal,
            change: change,
            cashier: "Péter", // TODO: Get from context
            date: new Date().toLocaleDateString('hu-HU'),
            time: new Date().toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' }),
            orderNumber: `ORD-${Date.now().toString().slice(-6)}`,
            settings: receiptSettings,
            customer: savedCustomerForReceipt || selectedCustomer // Pass customer with loyalty info to print agent
        };

        setIsPrinting(true);

        // PRIORITY 1: Try ESC/POS Print Agent (best for thermal printers)
        if (useDirectPrint && printAgentUrl) {
            try {
                const response = await fetch(`${printAgentUrl}/print`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(receiptData)
                });

                if (response.ok) {
                    console.log("✅ ESC/POS Print Agent - Success!");
                    setIsPrinting(false);
                    return; // Done!
                } else {
                    const err = await response.json();
                    console.warn("Print Agent error:", err.error);
                    // Fall through to Iframe fallback
                }
            } catch (error) {
                console.warn("Print Agent unreachable, using Iframe fallback:", error.message);
                // Fall through to Iframe fallback
            }
        }

        // PRIORITY 2: Iframe Native Printing (fallback)
        if (onNativePrint) {
            onNativePrint(receiptData);
        } else {
            // Last resort: standard window.print()
            window.print();
        }

        setIsPrinting(false);
    };

    // --- Render ---

    if (step === 'receipt') {
        const displayCart = savedCartForReceipt.length > 0 ? savedCartForReceipt : cart;
        const displaySubtotal = savedSubtotalForReceipt > 0 ? savedSubtotalForReceipt : subtotal;
        const displayTotal = savedTotalForReceipt > 0 ? savedTotalForReceipt : finalTotal;
        const displayDiscount = savedDiscountForReceipt > 0 ? savedDiscountForReceipt : discountAmount;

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
                            {displayCart.map((item, i) => (
                                <div key={i} className="flex justify-between">
                                    <span>{item.qty}x {item.product.name}</span>
                                    <span className="font-medium">{formatHuf(item.product.price * item.qty)}</span>
                                </div>
                            ))}
                        </div>

                        <div className="border-t border-zinc-200 pt-2 space-y-1">
                            <div className="flex justify-between text-zinc-600">
                                <span>Részösszeg</span>
                                <span>{formatHuf(displaySubtotal)}</span>
                            </div>
                            {displayDiscount > 0 && (
                                <div className="flex justify-between text-emerald-600">
                                    <span>Kedvezmény</span>
                                    <span>-{formatHuf(displayDiscount)}</span>
                                </div>
                            )}
                            <div className="flex justify-between text-xl font-bold pt-2 border-t border-zinc-200">
                                <span>Végösszeg</span>
                                <span>{formatHuf(displayTotal)}</span>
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
                            onClick={handlePrintReceipt}
                            className="flex-1 py-3 rounded-xl bg-zinc-200 text-zinc-700 font-bold hover:bg-zinc-300 transition"
                        >
                            {isPrinting ? "Nyomtatás..." : "🖨️ Nyomtatás"}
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

                        {selectedCustomer ? (
                            <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl relative group">
                                <div className="font-bold text-emerald-400 text-lg">{selectedCustomer.name}</div>
                                <div className="text-sm text-emerald-300/70">{selectedCustomer.email}</div>
                                <div className="mt-2 inline-block bg-amber-500/20 text-amber-300 text-xs px-2 py-1 rounded-md font-mono">
                                    🎁 {selectedCustomer.loyaltyPoints || 0} pont
                                </div>
                                <button
                                    onClick={() => setSelectedCustomer(null)}
                                    className="absolute top-2 right-2 text-emerald-500/50 hover:text-emerald-400 p-1"
                                >✕</button>
                            </div>
                        ) : (
                            <div className="relative z-50">
                                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-zinc-500">
                                    {isSzamlazzSearching ? (
                                        <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        <span>🔍</span>
                                    )}
                                </div>
                                <input
                                    type="text"
                                    value={customerSearch}
                                    onChange={(e) => setCustomerSearch(e.target.value)}
                                    placeholder="Vevő keresése (Számlázz.hu - Adószám)..."
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl pl-10 pr-4 py-3 text-zinc-200 focus:outline-none focus:border-blue-500 transition"
                                />

                                {/* Unified Results Dropdown */}
                                {customerSearch.length >= 2 && (
                                    <div className="absolute top-full left-0 right-0 mt-2 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden max-h-80 overflow-y-auto">
                                        {/* Local Results */}
                                        {(customers || []).filter(c =>
                                            c.isActive && (
                                                c.name?.toLowerCase().includes(customerSearch.toLowerCase()) ||
                                                c.phone?.toLowerCase().includes(customerSearch.toLowerCase()) ||
                                                c.address?.toLowerCase().includes(customerSearch.toLowerCase())
                                            )
                                        ).map(c => (
                                            <button
                                                key={c.id}
                                                onClick={() => { setSelectedCustomer(c); setCustomerSearch(""); }}
                                                className="w-full text-left px-4 py-3 hover:bg-zinc-800 border-b border-zinc-700/50 flex justify-between items-center"
                                            >
                                                <div>
                                                    <div className="font-bold text-zinc-200">{c.name}</div>
                                                    <div className="text-xs text-zinc-500">{c.phone || c.email}</div>
                                                </div>
                                                {c.isVip && <span>👑</span>}
                                            </button>
                                        ))}

                                        {/* Számlázz.hu Results */}
                                        {szamlazzSearchResults.length > 0 && (
                                            <div className="border-t border-blue-500/30">
                                                <div className="bg-blue-500/10 px-4 py-1 text-[10px] font-bold text-blue-400 uppercase tracking-wider">
                                                    Számlázz.hu Találatok
                                                </div>
                                                {szamlazzSearchResults.map(bp => (
                                                    <button
                                                        key={bp.id}
                                                        onClick={() => {
                                                            // Convert to local customer
                                                            const newLocalCustomer = {
                                                                id: Date.now(),
                                                                szamlazzId: bp.id,
                                                                name: bp.name,
                                                                email: bp.email || '',
                                                                phone: bp.phone || '',
                                                                taxNumber: bp.taxcode || '',
                                                                zip: bp.address?.post_code || '',
                                                                city: bp.address?.city || '',
                                                                address: bp.address?.address || '',
                                                                isVip: false,
                                                                isActive: true,
                                                                discount: 0
                                                            };
                                                            setSelectedCustomer(newLocalCustomer);
                                                            setCustomerSearch("");
                                                            setSzamlazzSearchResults([]);
                                                        }}
                                                        className="w-full text-left px-4 py-3 hover:bg-blue-500/10 border-b border-zinc-700/50 flex justify-between items-center group"
                                                    >
                                                        <div>
                                                            <div className="font-bold text-blue-200 group-hover:text-white">{bp.name}</div>
                                                            <div className="text-xs text-blue-300/60">
                                                                {[bp.taxcode, bp.address?.city].filter(Boolean).join(' • ')}
                                                            </div>
                                                        </div>
                                                        <div className="text-blue-400">🧾</div>
                                                    </button>
                                                ))}
                                            </div>
                                        )}

                                        {/* No Results Action */}
                                        {!isSzamlazzSearching && szamlazzSearchResults.length === 0 && (customers || []).filter(c => c.name?.toLowerCase().includes(customerSearch.toLowerCase())).length === 0 && (
                                            <div className="p-2">
                                                <div className="text-center text-zinc-500 text-sm py-4">Nincs találat.</div>
                                                {/* Placeholder for "Create New" - handled by CustomerSelectorModal typically, but user asked for option here */}
                                                <button className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-sm font-bold border border-zinc-700 border-dashed">
                                                    + Új vevő
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}


                        {/* Payment Methods */}
                        <div className="flex-1 space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Fizetési mód</label>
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
                                            : "bg-zinc-800 border-transparent text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200"
                                            }`}
                                    >
                                        <div className={`text-2xl ${selectedPaymentMethod === method.id ? "scale-110" : "zincscale opacity-50"} transition`}>{method.icon}</div>
                                        <div className="font-bold text-lg">{method.label}</div>
                                        {selectedPaymentMethod === method.id && <div className="ml-auto text-xl">●</div>}
                                    </button>
                                ))}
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
                            {/* Net/Gross toggle - only for percentage discounts */}
                            {discount.type === 'percent' && (
                                <div className="flex gap-1 mt-2">
                                    <button
                                        onClick={() => setDiscountBase('gross')}
                                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition ${discountBase === 'gross' ? 'bg-emerald-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}`}
                                    >
                                        Bruttó
                                    </button>
                                    <button
                                        onClick={() => setDiscountBase('net')}
                                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition ${discountBase === 'net' ? 'bg-sky-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}`}
                                    >
                                        Nettó
                                    </button>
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
                            <div className="text-5xl font-mono font-bold text-white tracking-tight">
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
                        {
                            remainingRaw > 0 && (
                                <button
                                    onClick={handleExactAmount}
                                    className="w-full py-4 rounded-xl bg-zinc-800 border border-zinc-700 text-emerald-400 font-bold text-lg hover:bg-emerald-500/10 hover:border-emerald-500/50 transition flex items-center justify-center gap-2 group"
                                >
                                    <span>Pontos összeg:</span>
                                    <span className="text-white group-hover:scale-105 transition">{formatHuf(remainingToPay)}</span>
                                </button>
                            )
                        }

                        {/* Quick Amounts - Banknote Images (2x3 Grid) */}
                        {
                            selectedPaymentMethod === 'cash' && (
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
                            )
                        }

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
                    </div >

                    {/* RIGHT COLUMN: Summary (4 cols) */}
                    < div className="col-span-4 bg-zinc-900/80 border-l border-zinc-800 flex flex-col h-full overflow-hidden" >

                        {/* Cart Items (Scrollable) */}
                        < div className="flex-1 overflow-y-auto p-6 space-y-4 min-h-0" >
                            <h4 className="text-sm font-bold text-zinc-500 uppercase tracking-wider mb-4">Kosár tartalom</h4>
                            {
                                cart.map((item, i) => (
                                    <div key={i} className="flex justify-between items-start group py-2">
                                        <div className="flex-1">
                                            <div className="text-zinc-200 font-semibold text-base group-hover:text-white transition flex items-center gap-2.5 flex-wrap mb-1.5">
                                                <span>{item.product.name}</span>
                                                {item.product.salePrice && (
                                                    <span className="text-sm px-2.5 py-1 rounded-md bg-red-500/40 text-red-300 border border-red-500/50 font-black inline-flex items-center gap-1.5 shadow-sm">
                                                        {item.product.discountInfo ? (
                                                            <>
                                                                <span>-{item.product.discountInfo.value}{item.product.discountInfo.type === 'percent' ? '%' : ' Ft'}</span>
                                                                {item.product.discountInfo.base === 'net' && (
                                                                    <span className="text-zinc-300 font-normal text-xs">Net.</span>
                                                                )}
                                                            </>
                                                        ) : (
                                                            <span>-{Math.round((1 - item.product.price / item.product.retailPrice) * 100)}%</span>
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-sm text-zinc-400 flex items-center gap-2 mt-1">
                                                <span className="font-medium">{item.qty} x</span>
                                                {item.product.salePrice ? (
                                                    <>
                                                        <span className="text-zinc-400 font-semibold">{formatHuf(item.product.retailPrice)}</span>
                                                        <span className="text-zinc-500 text-base">→</span>
                                                        <span className="text-emerald-400 font-bold">{formatHuf(item.product.price)}</span>
                                                    </>
                                                ) : (
                                                    <span className="font-semibold">{formatHuf(item.product.price)}</span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="text-emerald-400 font-mono font-bold text-xl ml-4">{formatHuf(item.product.price * item.qty)}</div>
                                    </div>
                                ))
                            }
                        </div >

                        {/* Totals & Actions (Pinned Bottom) */}
                        < div className="p-6 bg-zinc-900 border-t border-zinc-800 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] z-10" >

                            {/* Financial Summary */}
                            < div className="space-y-2 mb-6" >
                                <div className="flex justify-between text-zinc-400 text-sm">
                                    <span>Részösszeg</span>
                                    <span>{formatHuf(totals.retailSubtotal || subtotal)}</span>
                                </div>
                                {
                                    (totals.totalDiscount || 0) > 0 && (
                                        <div className="flex justify-between text-amber-400 text-sm">
                                            <span>Kedvezmény {discount.type === 'percent' ? `(${discount.value}%)` : discount.type === 'fixed' ? `(${formatHuf(discount.value)})` : ''}</span>
                                            <span>-{formatHuf(totals.totalDiscount)}</span>
                                        </div>
                                    )
                                }
                                {/* Loyalty Points Redemption */}
                                {
                                    selectedCustomer && loyaltySettings && (selectedCustomer.loyaltyPoints || 0) > 0 && (
                                        <div className={`rounded-lg p-3 border mt-2 transition-all ${pointsInputMode ? 'bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/50' : 'bg-amber-500/10 border-amber-500/30'}`}>
                                            <div className="flex justify-between items-center mb-2">
                                                <span className="text-amber-300 text-sm flex items-center gap-1">
                                                    🎁 Hűségpontok {pointsInputMode && <span className="text-xs bg-amber-500 text-black px-1 rounded">BEVITEL</span>}
                                                </span>
                                                <span className="text-amber-300 text-sm font-bold">
                                                    {selectedCustomer.loyaltyPoints || 0} pont = {formatHuf((selectedCustomer.loyaltyPoints || 0) * (loyaltySettings.pointValue || 1))}
                                                </span>
                                            </div>
                                            {pointsInputMode ? (
                                                <div className="space-y-2">
                                                    <div className="flex items-center gap-2">
                                                        <div className="flex-1 px-4 py-3 bg-zinc-900 border-2 border-amber-400 rounded-lg text-center">
                                                            <span className="text-2xl font-bold text-amber-300">{redeemedPoints}</span>
                                                            <span className="text-amber-300/70 ml-2">pont</span>
                                                        </div>
                                                    </div>
                                                    <div className="text-center text-emerald-400 text-sm font-bold">
                                                        = -{formatHuf(loyaltyDiscount)} kedvezmény
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => { setPointsInputMode(false); setRedeemedPoints(0); }}
                                                            className="flex-1 py-2 bg-zinc-700 hover:bg-zinc-600 rounded-lg text-white font-bold text-sm transition"
                                                        >
                                                            Mégse
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setPointsInputMode(false)}
                                                            className="flex-1 py-2 bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 rounded-lg text-white font-bold text-sm transition"
                                                        >
                                                            ✓ OK
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : redeemedPoints > 0 ? (
                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-emerald-400 font-bold">{redeemedPoints} pont = -{formatHuf(loyaltyDiscount)}</span>
                                                        <div className="flex gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => setPointsInputMode(true)}
                                                                className="px-3 py-1 text-xs bg-amber-600 hover:bg-amber-500 rounded-lg text-white transition"
                                                            >
                                                                Módosít
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setRedeemedPoints(0)}
                                                                className="px-3 py-1 text-xs bg-zinc-700 hover:bg-zinc-600 rounded-lg text-white transition"
                                                            >
                                                                Mégse
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            ) : (selectedCustomer.loyaltyPoints || 0) >= (loyaltySettings.minRedemption || 0) ? (
                                                <div className="flex gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => { setRedeemedPoints(0); setPointsInputMode(true); }}
                                                        className="flex-1 py-2 bg-zinc-700 hover:bg-zinc-600 rounded-lg text-white font-bold text-sm transition flex items-center justify-center gap-1"
                                                    >
                                                        ⌨️ Egyedi
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const maxPointsToUse = selectedCustomer.loyaltyPoints || 0;
                                                            const maxValueNeeded = totalAfterDiscount;
                                                            const pointsNeededForTotal = Math.ceil(maxValueNeeded / (loyaltySettings.pointValue || 1));
                                                            const pointsToRedeem = Math.min(maxPointsToUse, pointsNeededForTotal);
                                                            setRedeemedPoints(pointsToRedeem);
                                                        }}
                                                        className="flex-1 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-lg text-white font-bold text-sm transition"
                                                    >
                                                        🎁 Összes
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="text-center text-zinc-400 text-xs py-2">
                                                    Még {(loyaltySettings.minRedemption || 100) - (selectedCustomer.loyaltyPoints || 0)} pont kell a beváltáshoz
                                                </div>
                                            )}
                                        </div>
                                    )
                                }
                                {
                                    loyaltyDiscount > 0 && (
                                        <div className="flex justify-between text-emerald-400 text-sm mt-1">
                                            <span>🎁 Pont beváltás ({redeemedPoints} pont)</span>
                                            <span>-{formatHuf(loyaltyDiscount)}</span>
                                        </div>
                                    )
                                }
                                <div className="flex justify-between items-end pt-2 border-t border-zinc-800">
                                    <span className="text-zinc-300 font-bold">Végösszeg</span>
                                    <span className="text-3xl font-bold text-emerald-400">{formatHuf(finalTotal)}</span>
                                </div>
                            </div >

                            {/* Payments List */}
                            {
                                payments.length > 0 && (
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
                                )
                            }

                            {/* Remaining / Change */}
                            <div className="mb-4 text-center">
                                {remainingToPay > 0 ? (
                                    <div className="text-red-500 font-bold text-xl">
                                        {payments.length > 0 ? "Még" : ""} Fizetendő: <span className="text-2xl text-red-400">{formatHuf(remainingToPay)}</span>
                                    </div>
                                ) : (
                                    <div className="text-emerald-400 font-bold text-xl">
                                        Fizetve ✓
                                    </div>
                                )}
                                {selectedPaymentMethod === "cash" && parseFloat(paymentAmount) > remainingToPay && remainingToPay > 0 && (
                                    <div className="text-sky-300 font-bold text-2xl mt-2 animate-pulse drop-shadow-[0_0_8px_rgba(125,211,252,0.6)]">
                                        💸 Visszajáró: {formatHuf(parseFloat(paymentAmount) - remainingToPay)}
                                    </div>
                                )}
                            </div>

                            {/* Main Action Button */}
                            {
                                remainingToPay > 0 ? (
                                    <button
                                        onClick={handleAddPayment}
                                        disabled={!paymentAmount || parseFloat(paymentAmount) <= 0}
                                        className="w-full py-4 rounded-xl bg-sky-500 text-zinc-950 text-xl font-bold hover:bg-sky-400 disabled:bg-zinc-800 disabled:text-zinc-600 transition shadow-lg shadow-sky-900/20"
                                    >
                                        Hozzáadás
                                    </button>
                                ) : (
                                    <button
                                        onClick={handleCompleteTransaction}
                                        className="w-full py-4 rounded-xl bg-emerald-500 text-zinc-950 text-xl font-bold hover:bg-emerald-400 transition shadow-lg shadow-emerald-900/20 animate-bounce-subtle"
                                    >
                                        ✓ Fizetés lezárása
                                    </button>
                                )
                            }
                        </div >
                    </div >
                </div >
            </div >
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

                        .content - wrapper { border: none; }
                    }
                </style >
            </head >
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
            </html >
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
                                className={`px - 3 py - 2 rounded - lg text - sm border transition ${settings.template === 'standard' ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-zinc-900 border-zinc-700 text-zinc-400'} `}
                            >
                                Normál
                            </button>
                            <button
                                onClick={() => setSettings({ ...settings, template: 'promo' })}
                                className={`px - 3 py - 2 rounded - lg text - sm border transition ${settings.template === 'promo' ? 'bg-red-500/20 border-red-500 text-red-400' : 'bg-zinc-900 border-zinc-700 text-zinc-400'} `}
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
                                className={`flex - 1 py - 1.5 rounded - md text - xs font - medium transition ${settings.orientation === 'portrait' ? 'bg-zinc-700 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'} `}
                            >
                                Álló
                            </button>
                            <button
                                onClick={() => setSettings({ ...settings, orientation: 'landscape' })}
                                className={`flex - 1 py - 1.5 rounded - md text - xs font - medium transition ${settings.orientation === 'landscape' ? 'bg-zinc-700 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'} `}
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
                            width: `${dimensions.w} mm`,
                            height: `${dimensions.h} mm`,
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
            sku: `${product.sku} -COPY - ${Date.now()} `,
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
            setSelectedIds(new Set(filteredProducts.map(p => p.id)));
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
        if (confirm(`Biztosan törölni szeretnéd a kijelölt ${selectedIds.size} terméket ? `)) {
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

                // Parse headers using robust parser
                const headers = parseLine(firstLine).map(h => h.trim());

                const newProducts = lines.slice(1).map((line, lineIdx) => {
                    const values = parseLine(line);
                    const product = {};

                    // MAPPING LOGIC
                    // Check if we have external headers
                    // Check if we have external headers (Any header with 'nett', 'price', 'ár', 'név')
                    const isExternal = headers.some(h => {
                        const low = h.toLowerCase();
                        return ['nam', 'név', 'sku', 'cikksz', 'nett', 'pric', 'ár', 'qty', 'menny', 'nagyk', 'whole'].some(k => low.includes(k));
                    });

                    if (isExternal) {
                        const getVal = (colName) => {
                            // Try exact match, then case-insensitive, then Hungarian mapping
                            let idx = headers.indexOf(colName);
                            if (idx === -1) idx = headers.findIndex(h => h.toLowerCase() === colName.toLowerCase());
                            if (idx === -1 && colName === 'Name') idx = headers.findIndex(h => h.toLowerCase() === 'név');
                            if (idx === -1 && colName === 'SKU') idx = headers.findIndex(h => h.toLowerCase() === 'cikkszám');
                            if (idx === -1 && colName === 'Barcode') idx = headers.findIndex(h => h.toLowerCase() === 'vonalkód');
                            if (idx === -1 && colName === 'ProductGroup') idx = headers.findIndex(h => h.toLowerCase() === 'kategória');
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

                        // Ensure ID is unique - usage of random ensures no collisions if fast processing
                        product.id = getVal('SKU') || getVal('Barcode') || (Date.now() + Math.random().toString(36).substr(2, 9));
                        product.name = getVal('Name') || getVal('Név') || 'Névtelen';
                        product.sku = getVal('SKU') || getVal('Cikkszám') || '';
                        product.barcode = getVal('Barcode') || getVal('Vonalkód') || '';
                        product.category = getVal('ProductGroup') || getVal('Kategória') || 'Egyéb';
                        product.unit = getVal('MeasurementUnit') || getVal('Mértékegység') || getVal('Unit') || 'db';

                        // Price Logic: Handle Net Price -> Gross Price
                        // Price Logic: Handle Net Price -> Gross Price
                        const rawNet = getVal('NetPrice') || getVal('Nettó ár') || getVal('Netto ar');
                        const rawGross = getVal('Price') || getVal('Ár');

                        product.vat = parseFloat(getVal('Tax') || getVal('Áfa') || 27);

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


                        product.stock = parseFloat(getVal('Quantity') || getVal('Mennyiség') || 0);
                        product.minStock = parseFloat(getVal('LowStockWarning') || 0);
                        product.costPrice = parseFloat(getVal('Cost') || getVal('Beszerzési ár') || 0);
                        product.wholeSalePrice = parseFloat(getVal('WholeSalePrice') || getVal('Nagyker ár') || 0);

                        // Auto-calculate WholeSale Gross from Cost Net if missing
                        if (product.wholeSalePrice === 0 && product.costPrice > 0) {
                            product.wholeSalePrice = Number((product.costPrice * (1 + product.vat / 100)).toFixed(2));
                        }

                        product.supplier = getVal('Supplier') || getVal('Beszállító') || '';
                        product.description = getVal('Description') || getVal('Leírás') || '';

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
                    }

                    return product;
                });

                if (confirm(`${newProducts.length} termék importálása? A meglévő azonosítójú termékek frissülnek.`)) {
                    setProducts(prev => {
                        const productMap = new Map(prev.map(p => [p.id, p]));
                        newProducts.forEach(p => {
                            const existing = productMap.get(p.id);
                            const merged = {
                                ...(existing || {}),
                                ...p,
                                isActive: true,
                                updatedAt: Date.now(),
                                createdAt: existing?.createdAt || p.createdAt || Date.now()
                            };
                            productMap.set(p.id, merged);
                        });
                        return Array.from(productMap.values());
                    });

                    // Safe category update
                    if (typeof setCategories === 'function') {
                        const uniqueCategories = [...new Set(newProducts.map(p => p.category).filter(Boolean))];
                        setCategories(prev => {
                            if (!Array.isArray(prev)) return prev; // Safety check
                            const newCats = [...prev];
                            // Logic to add new categories could go here, for now just keeping safe
                            return newCats;
                        });
                    }

                    alert("Sikeres importálás!");
                }
            } catch (error) {
                console.error("Import error:", error);
                alert("Hiba történt az importálás során: " + error.message);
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
            <div className="px-6 py-4 flex flex-col sm:flex-row gap-4 justify-between items-center bg-zinc-950 sticky top-0 z-10">
                <div className="flex-1 relative min-w-[200px]">
                    <span className="absolute left-3 top-1/2 -tranzinc-y-1/2 text-zinc-400">🔍</span>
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
                </select >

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
                    <label className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-blue-400 font-medium py-2 px-4 rounded-xl transition cursor-pointer" title="Importálás CSV-ből">
                        📥 Import
                        <input type="file" accept=".csv" onChange={handleImportCSV} className="hidden" />
                    </label>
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
            </div >

            {/* Bulk Actions Toolbar */}
            {
                selectedIds.size > 0 && (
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
                    <div className="overflow-auto flex-1">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-zinc-800/50 text-zinc-400 font-medium sticky top-0 z-10 backdrop-blur-sm">
                                <tr>
                                    <th className="px-6 py-3 w-10">
                                        <input
                                            type="checkbox"
                                            onChange={handleSelectAll}
                                            checked={currentProducts.length > 0 && currentProducts.every(p => selectedIds.has(p.id))}
                                            className="rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-emerald-500"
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
                            <tbody className="divide-y divide-zinc-800">
                                {currentProducts.map(product => (
                                    <tr key={product.id} className={`hover:bg-zinc-800/30 transition group ${selectedIds.has(product.id) ? 'bg-emerald-500/5' : ''}`}>
                                        <td className="px-6 py-3">
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.has(product.id)}
                                                onChange={() => handleSelectOne(product.id)}
                                                className="rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-emerald-500"
                                            />
                                        </td>
                                        <td className="px-6 py-3 font-medium text-zinc-200">{product.name}</td>
                                        <td className="px-6 py-3 text-zinc-400 font-mono">{product.sku}</td>
                                        <td className="px-6 py-3">
                                            <span className="px-2 py-1 rounded-md bg-zinc-800 text-xs text-zinc-300 border border-zinc-700">
                                                {product.category}
                                            </span>
                                        </td>
                                        <td className="px-6 py-3 text-zinc-400 text-sm">{product.supplier}</td>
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
                                                        <div className="text-xs text-zinc-500">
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
                                                    {product.stock || 0} {product.unit || 'db'}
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
                                            <div className="flex items-center justify-center gap-2">
                                                <button
                                                    onClick={() => {
                                                        setEditingProduct(product);
                                                        setShowModal(true);
                                                    }}
                                                    className="p-3 rounded-xl hover:bg-zinc-700 text-zinc-400 hover:text-blue-400 transition text-xl"
                                                    title="Szerkesztés"
                                                >
                                                    ✏️
                                                </button>
                                                <button
                                                    onClick={() => handleCopy(product)}
                                                    className="p-3 rounded-xl hover:bg-zinc-700 text-zinc-400 hover:text-emerald-400 transition text-xl"
                                                    title="Másolás"
                                                >
                                                    📋
                                                </button>
                                                <button
                                                    onClick={() => handleToggleActive(product.id)}
                                                    className={`p-3 rounded-xl hover:bg-zinc-700 transition text-xl ${product.isActive === false ? 'text-zinc-600 hover:text-emerald-400' : 'text-emerald-400 hover:text-zinc-600'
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
                                                    className="p-3 rounded-xl hover:bg-zinc-700 text-zinc-400 hover:text-purple-400 transition text-xl"
                                                    title="Brother Címkenyomtatás"
                                                >
                                                    🏷️
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(product.id)}
                                                    className="p-3 rounded-xl hover:bg-zinc-700 text-zinc-400 hover:text-red-400 transition text-xl"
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
                                <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-emerald-500 rounded-full peer peer-checked:after:tranzinc-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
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



// 👤 VÁSÁRLÓ VÁLASZTÓ MODAL (FŐKÉPERNYŐ)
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
                                        {[c.phone, c.address].filter(Boolean).join(' • ') || 'Nincs további adat'}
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



// 👤 VÁSÁRLÓ MODAL
function CustomerModal({ customer, onClose, onSave, existingCustomers = [] }) {
    const [formData, setFormData] = React.useState({
        name: customer?.name || "",
        companyName: customer?.companyName || "",
        phone: customer?.phone || "",
        email: customer?.email || "",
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
                            <input
                                type="text"
                                value={formData.address}
                                onChange={(e) => handleChange("address", e.target.value)}
                                className="w-full px-4 py-3 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-emerald-500"
                                placeholder="Város, Utca, Házszám"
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

    // Format currency
    const formatHuf = (amount) => {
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

                // Detect delimiter (comma or semicolon)
                const firstLine = lines[0];
                const delimiter = firstLine.includes(";") ? ";" : ",";

                // Improved CSV Parser (handles quotes and empty fields robustly)
                const parseLine = (line) => {
                    // Remove BOM and trim whitespace
                    const cleanLine = line.replace(/^\uFEFF/, '').trim();
                    if (!cleanLine) return [];

                    const result = [];
                    let current = '';
                    let inQuotes = false;

                    for (let i = 0; i < cleanLine.length; i++) {
                        const char = cleanLine[i];
                        if (char === '"') {
                            inQuotes = !inQuotes;
                        } else if (char === delimiter && !inQuotes) {
                            result.push(current.trim());
                            current = '';
                        } else {
                            current += char;
                        }
                    }
                    result.push(current.trim());
                    // Clean up quotes from values
                    return result.map(v => v.replace(/^"|"$/g, '').replace(/""/g, '"').trim());
                };

                // Parse headers
                const headers = parseLine(firstLine).map(h => h.toLowerCase());
                console.log('📋 Detected headers:', headers);

                // Column name mapping (Hungarian and English + Számlázz.hu)
                const getVal = (values, ...possibleNames) => {
                    for (const name of possibleNames) {
                        const target = name.toLowerCase();
                        // Exact match first
                        let idx = headers.indexOf(target);
                        if (idx !== -1) return values[idx];

                        // Try matching without extra quotes if present in header
                        idx = headers.findIndex(h => h.replace(/"/g, '') === target);
                        if (idx !== -1) return values[idx];
                    }
                    return undefined;
                };

                // Parse number with comma or point decimal
                const parseNum = (val) => {
                    if (!val) return 0;
                    // Replace comma with point for parsing
                    return parseFloat(String(val).replace(',', '.').replace(/[^\d.-]/g, '')) || 0;
                };

                // Parse boolean
                const parseBool = (val) => {
                    if (!val) return false;
                    const v = String(val).toLowerCase().trim();
                    return v === 'igen' || v === 'true' || v === '1' || v === 'yes';
                };

                const newCustomers = lines.slice(1).map(line => {
                    const values = parseLine(line);
                    const now = Date.now();

                    const customer = {
                        id: `customer_${now}_${Math.random().toString(36).substr(2, 9)}`,
                        name: getVal(values, 'name', 'név', 'nev', 'partner neve') || 'Névtelen',
                        companyName: getVal(values, 'companyname', 'company', 'cégnév', 'cegnev', 'cég', 'partner neve') || '',
                        phone: getVal(values, 'phone', 'telefon', 'telefonszám', 'tel') || '',
                        email: getVal(values, 'email', 'e-mail', 'emailcím', 'email cím') || '',
                        address: getVal(values, 'address', 'cím', 'cim', 'lakcím', 'utca és házszám', 'utca', 'település') || '',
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

                    return customer;
                }).filter(c => c.name && c.name !== 'Névtelen');

                console.log('📊 Total rows after parsing:', lines.length - 1);
                console.log('📊 First parsed row values:', lines.length > 1 ? parseLine(lines[1]) : 'N/A');
                console.log('📊 Customers after filter:', newCustomers.length);
                console.log('📊 Sample imported customer:', newCustomers[0]);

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
        e.target.value = ''; // Reset input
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
                        <div className="text-xl font-bold text-cyan-400">{formatHuf(stats.avgSpent)}</div>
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
                    <div className="mt-3 text-sm text-amber-300/60 flex items-center gap-3">
                        <span>📊 Jelenlegi szabály:</span>
                        <span className="bg-amber-500/20 px-3 py-1 rounded-full">
                            {Math.floor(10000 / loyaltySettings.pointsPerAmount)} pont jár 10.000 Ft vásárlás után
                        </span>
                        <span className="bg-emerald-500/20 px-3 py-1 rounded-full text-emerald-300">
                            = {Math.floor((10000 / loyaltySettings.pointsPerAmount) * loyaltySettings.pointValue)} Ft beváltható kedvezmény
                        </span>
                    </div>
                </div>

                {/* Toolbar */}
                <div className="p-4 border-b border-zinc-800 flex flex-wrap gap-3">
                    {/* Search */}
                    <div className="flex-1 min-w-[200px]">
                        <input
                            type="text"
                            placeholder="🔍 Keresés (név, telefon, email, cég...)"
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                            className="w-full px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:border-emerald-500"
                        />
                    </div>

                    {/* Filters */}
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

                    {/* Actions */}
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
                                    <td className="p-3 text-cyan-400 font-mono">{formatHuf(customer.totalPurchases)}</td>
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

