
// Default Receipt Sections Configuration
window.DEFAULT_RECEIPT_SECTIONS = [
    { id: 'header', type: 'header', label: 'Fejléc (Logo + Szöveg)', content: 'GAZDA PRO GAZDABOLT\n1234 Budapest, Fő utca 1.', style: { align: 'center', bold: true, size: 'normal' }, isVisible: true },
    { id: 'meta', type: 'meta', label: 'Adatok (Dátum, Kasszás)', style: { align: 'left', size: 'normal' }, isVisible: true },
    { id: 'customer', type: 'customer', label: 'Vevő adatok', style: { align: 'left', size: 'normal' }, isVisible: true },
    { id: 'divider1', type: 'divider', label: 'Elválasztó Vonal', style: { type: 'dashed' }, isVisible: true },
    { id: 'items', type: 'items', label: 'Tételek Lista', style: { size: 'normal' }, isVisible: true },
    { id: 'divider2', type: 'divider', label: 'Elválasztó Vonal', style: { type: 'dashed' }, isVisible: true },
    { id: 'totals', type: 'totals', label: 'Összesítő', style: { align: 'right', size: 'normal', bold: true }, isVisible: true },
    { id: 'tax', type: 'tax', label: 'ÁFA Összesítő', style: { align: 'left', size: 'small' }, isVisible: true },
    { id: 'footer', type: 'text', label: 'Lábléc Szöveg', content: 'Köszönjük a vásárlást!\nLátogasson el weblapunkra is!', style: { align: 'center', size: 'normal' }, isVisible: true },
    { id: 'barcode', type: 'barcode', label: 'Vonalkód', isVisible: false },
    { id: 'qrcode', type: 'qrcode', label: 'QR Kód (Link)', content: 'https://google.com', isVisible: false }
];

// Migration Logic for Receipt Settings
window.migrateReceiptSettings = (oldSettings) => {
    if (!oldSettings) return { sections: window.DEFAULT_RECEIPT_SECTIONS, fontScale: 1 };
    if (oldSettings.sections) return oldSettings; // Already migrated

    console.log("Migrating legacy receipt settings...", oldSettings);
    const baseSections = JSON.parse(JSON.stringify(window.DEFAULT_RECEIPT_SECTIONS));

    // 1. Migrate Header
    const header = baseSections.find(s => s.id === 'header');
    if (header) {
        if (oldSettings.headerText) header.content = oldSettings.headerText;
        if (oldSettings.logo) header.logo = oldSettings.logo;
    }

    // 2. Migrate Footer
    const footer = baseSections.find(s => s.id === 'footer');
    if (footer && oldSettings.footerText) {
        footer.content = oldSettings.footerText;
    }

    // 3. Migrate Toggles
    if (oldSettings.showDate !== undefined) {
        const meta = baseSections.find(s => s.id === 'meta');
        if (meta) meta.isVisible = oldSettings.showDate;
    }
    if (oldSettings.showTax !== undefined) {
        const tax = baseSections.find(s => s.id === 'tax');
        if (tax) tax.isVisible = oldSettings.showTax;
    }
    if (oldSettings.showBarcode !== undefined) {
        const barcode = baseSections.find(s => s.id === 'barcode');
        if (barcode) barcode.isVisible = oldSettings.showBarcode;
    }

    return {
        sections: baseSections,
        fontScale: oldSettings.fontScale || 1,
        ...oldSettings
    };
};

// BILLINGO API SERVICE
window.callBillingo = async function (path, method = 'GET', body = null) {
    const apiKey = localStorage.getItem('billingo_api_key');
    if (!apiKey) throw new Error("Nincs beállítva Billingo API kulcs!");

    try {
        const response = await fetch('http://localhost:3000/billingo/proxy', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-billingo-key': apiKey
            },
            body: JSON.stringify({
                url: path,
                method,
                body
            })
        });

        const data = await response.json();
        if (!response.ok) {
            console.error("Billingo API Error:", data);
            const errMsg = (typeof data.message === 'object') ? JSON.stringify(data.message) : (data.message || data.error || "Ismeretlen Billingo hiba");
            throw new Error(errMsg);
        }
        return data;
    } catch (err) {
        console.error("Billingo Network Error:", err);
        let displayMsg = "Hiba történt";
        try {
            if (err && err.error) displayMsg = JSON.stringify(err.error);
            else if (err && err.message) {
                displayMsg = (typeof err.message === 'object') ? JSON.stringify(err.message) : err.message;
            } else {
                displayMsg = JSON.stringify(err);
            }
        } catch (e) {
            displayMsg = "Ismeretlen hiba (JSON parse fail)";
        }
        throw new Error(displayMsg);
    }
};

// SZAMLAZZ.HU API SERVICE
window.callSzamlazz = async function (operation, data = {}, printAgentUrl) {
    const apiKey = localStorage.getItem('szamlazz_api_key');
    if (!apiKey) throw new Error("Hiányzó Számla Agent Kulcs! (Beállítások)");

    let xml = '';

    if (operation === 'query_taxpayer') {
        xml = `<?xml version="1.0" encoding="UTF-8"?><xmlszamlaagentkeres xmlns="http://www.szamlazz.hu/xmlszamlaagent"><beallitasok><szamlaagentkulcs>${apiKey}</szamlaagentkulcs><valaszverzio>2</valaszverzio></beallitasok><adazonosito>${data.taxNumber}</adazonosito></xmlszamlaagentkeres>`;
    } else if (operation === 'create_invoice') {
        // Compact XML Construction
        const itemsXml = data.items.map(item => `<tetel><megnevezes>${item.name}</megnevezes><mennyiseg>${item.quantity}</mennyiseg><mennyisegiEgyseg>${item.unit}</mennyisegiEgyseg><nettoEgysegAr>${item.netUnitPrice}</nettoEgysegAr><afakulcs>${item.vat}</afakulcs><nettoErtek>${item.netValue}</nettoErtek><afaErtek>${item.vatValue}</afaErtek><bruttoErtek>${item.grossValue}</bruttoErtek></tetel>`).join('');

        xml = `<?xml version="1.0" encoding="UTF-8"?><xmlszamla xmlns="http://www.szamlazz.hu/xmlszamla"><beallitasok><szamlaagentkulcs>${apiKey}</szamlaagentkulcs><eszamla>false</eszamla><szamlaLetoltes>true</szamlaLetoltes></beallitasok><fejlec><szamlaDatum>${data.header.date}</szamlaDatum><teljesitesDatum>${data.header.date}</teljesitesDatum><fizetesiHatarido>${data.header.dueDate}</fizetesiHatarido><fizmod>${data.header.paymentMethod}</fizmod><penznem>${data.header.currency || 'HUF'}</penznem><szamlaNyelve>hu</szamlaNyelve><megjegyzes>${data.header.comment || ''}</megjegyzes><rendelesSzam>${data.header.orderNumber || ''}</rendelesSzam></fejlec><elado><bank></bank><bankszamlaszam></bankszamlaszam></elado><vevo><nev>${data.buyer.name}</nev><irsz>${data.buyer.zip}</irsz><telepules>${data.buyer.city}</telepules><cim>${data.buyer.address}</cim>${data.buyer.taxNumber ? `<adoszam>${data.buyer.taxNumber}</adoszam>` : ''}${data.buyer.email ? `<email>${data.buyer.email}</email>` : ''}${data.buyer.sendEmail ? `<kuldEmail>true</kuldEmail>` : ''}</vevo><tetelek>${itemsXml}</tetelek></xmlszamla>`;
    }

    const response = await fetch(`${printAgentUrl}/szamlazz/proxy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ xml })
    });

    const text = await response.text();

    if (!response.ok) {
        console.error("Szamlazz Error:", text);
        throw new Error("Számlázz.hu Hiba: " + response.status);
    }

    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(text, "text/xml");

    const success = xmlDoc.getElementsByTagName("sikeres")[0]?.textContent === "true";
    if (!success) {
        const errorMsg = xmlDoc.getElementsByTagName("hibauzenet")[0]?.textContent || "Ismeretlen hiba";
        if (operation === 'query_taxpayer' && errorMsg.includes('Nincs találat')) return null;
        throw new Error(errorMsg);
    }

    return xmlDoc;
};
