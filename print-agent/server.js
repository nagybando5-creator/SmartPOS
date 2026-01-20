const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const app = express();

// MANUAL CORS WILDCARD - BRUTE FORCE
app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*"); // Allow ALL
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization, x-billingo-key");

    // Log every request
    console.log(`[${req.method}] ${req.url}`);

    if (req.method === 'OPTIONS') {
        return res.sendStatus(200); // Fast OK for preflight
    }
    next();
});

app.use(express.static(path.join(__dirname, '../'))); // Serve static files from root for display
app.use(express.json({ limit: '10mb' }));

const PORT = 8080;

// PRINTER NAME - must match Windows printer name exactly
const PRINTER_NAME = "RONGTA 80mm Series Printer";
const SHARE_NAME = "RONGTA_RAW";

// 80mm = 48 chars (Font A)
const CHARS_PER_LINE = 48;

// === CHARACTER ENCODING CONFIGURATION ===
// Try UTF-8 first (most modern printers support it)
// If that fails, fall back to CP852

// Option 1: Use UTF-8 (didn't work - printer doesn't support it)
const USE_UTF8 = false;  // DISABLED - using CP1250 instead

// Windows-1250 (CP1250) character mapping for Hungarian
// This is what Aronium POS uses - same encoding!
// ESC t 16 = Code Page 1250 (Windows Central European)
const CP1250_CHAR_MAP = {
    // Lowercase accented vowels
    'á': '\xE1',  // 225
    'é': '\xE9',  // 233
    'í': '\xED',  // 237
    'ó': '\xF3',  // 243
    'ö': '\xF6',  // 246
    'ő': '\xF5',  // 245 (o with double acute)
    'ú': '\xFA',  // 250
    'ü': '\xFC',  // 252
    'ű': '\xFB',  // 251 (u with double acute)
    // Uppercase accented vowels
    'Á': '\xC1',  // 193
    'É': '\xC9',  // 201
    'Í': '\xCD',  // 205
    'Ó': '\xD3',  // 211
    'Ö': '\xD6',  // 214
    'Ő': '\xD5',  // 213 (O with double acute)
    'Ú': '\xDA',  // 218
    'Ü': '\xDC',  // 220
    'Ű': '\xDB'   // 219 (U with double acute)
};

// Convert string for printer using Unicode code points
// This is more reliable than string matching for Hungarian characters
function convertForPrinter(str) {
    if (!str) return '';

    // Normalize Unicode to ensure consistent form (NFC = composed)
    const normalized = str.normalize('NFC');

    if (USE_UTF8) {
        return normalized;
    }

    // CP852 conversion using Unicode code points (Printer Default Page 18)
    // This maps Unicode chars to CP852 byte values
    const UNICODE_TO_CP852 = {
        // Lowercase
        0x00E1: 0xA0,  // á
        0x00E9: 0x82,  // é
        0x00ED: 0xA1,  // í
        0x00F3: 0xA2,  // ó
        0x00F6: 0x94,  // ö
        0x0151: 0x8B,  // ő (U+0151) -> 0x8B
        0x00FA: 0xA3,  // ú
        0x00FC: 0x81,  // ü
        0x0171: 0xFB,  // ű (U+0171) -> 0xFB

        // Uppercase
        0x00C1: 0xB5,  // Á
        0x00C9: 0x90,  // É
        0x00CD: 0xD6,  // Í
        0x00D3: 0xE0,  // Ó
        0x00D6: 0x99,  // Ö -> 0x99
        0x0150: 0x8A,  // Ő (U+0150) -> 0x8A
        0x00DA: 0xE9,  // Ú
        0x00DC: 0x9A,  // Ü
        0x0170: 0xEB   // Ű (U+0170) -> 0xEB
    };

    let result = '';
    for (const char of normalized) {
        const codePoint = char.codePointAt(0);

        if (codePoint < 128) {
            // ASCII - pass through
            result += char;
        } else if (UNICODE_TO_CP852[codePoint]) {
            // Known Hungarian character - convert to CP852
            result += String.fromCharCode(UNICODE_TO_CP852[codePoint]);
        } else {
            // Unknown high character - log and try to strip accent
            console.log(`⚠️ Unknown char: "${char}" (U+${codePoint.toString(16).toUpperCase().padStart(4, '0')})`);
            const stripped = char.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            result += stripped.charAt(0) || '?';
        }
    }
    return result;
}

// Format number with thousand separator
// Format number: 1234 -> 1.234,00
function formatNum(n) {
    if (typeof n !== 'number') n = parseFloat(n) || 0;
    return n.toFixed(2)
        .replace('.', ',') // decimal comma
        .replace(/\B(?=(\d{3})+(?!\d))/g, '.'); // thousands dot
}

// Helper: Word Wrap
function wordWrap(text, maxLength) {
    const result = [];
    const words = text.split(' ');
    let line = '';

    words.forEach(word => {
        if ((line + word).length > maxLength) {
            if (line) result.push(line.trim());
            line = word + ' ';
        } else {
            line += word + ' ';
        }
    });
    if (line) result.push(line.trim());
    return result;
}

// ESC/POS Receipt Builder
class ReceiptBuilder {
    constructor() {
        this.ESC = '\x1B';
        this.GS = '\x1D';
        this.LF = '\x0A';
        this.buffer = '';
    }

    init() {
        this.buffer += this.ESC + '@'; // Initialize
        if (USE_UTF8) {
            // ESC t 71 = UTF-8 mode (supported by most modern printers)
            this.buffer += this.ESC + 't\x47';
        } else {
            // ESC t 18 (0x12) = CP852 [Latina 2] - Printer Default
            this.buffer += this.ESC + 't\x12';
        }
        return this;
    }

    center() { this.buffer += this.ESC + 'a\x01'; return this; }
    left() { this.buffer += this.ESC + 'a\x00'; return this; }
    right() { this.buffer += this.ESC + 'a\x02'; return this; }

    bold(on = true) { this.buffer += this.ESC + 'E' + (on ? '\x01' : '\x00'); return this; }

    doubleHeight() { this.buffer += this.GS + '!\x10'; return this; }
    doubleWidth() { this.buffer += this.GS + '!\x20'; return this; }
    doubleSize() { this.buffer += this.GS + '!\x11'; return this; }
    normalSize() { this.buffer += this.GS + '!\x00'; return this; }

    text(str) { this.buffer += convertForPrinter(str); return this; }
    newline() { this.buffer += this.LF; return this; }
    line(str) { this.buffer += convertForPrinter(str) + this.LF; return this; }

    separator(char = '-') {
        this.buffer += char.repeat(CHARS_PER_LINE) + this.LF;
        return this;
    }

    feed(lines = 1) {
        for (let i = 0; i < lines; i++) this.buffer += this.LF;
        return this;
    }

    cut() { this.buffer += this.GS + 'V\x00'; return this; }
    drawer() { this.buffer += this.ESC + 'p\x00\x19\xFA'; return this; }

    // Print text left and right aligned in one line
    table(left, right) {
        const leftConv = convertForPrinter(left);
        const rightConv = convertForPrinter(right);
        // Estimate lengths (assuming 1 byte per char)
        const totalLen = leftConv.length + rightConv.length;
        const spaces = Math.max(0, CHARS_PER_LINE - totalLen);

        this.buffer += leftConv + ' '.repeat(spaces) + rightConv + this.LF;
        return this;
    }

    // Code 128 Barcode (using Code 39 fallback for simplicity/compatibility)
    barcode(data) {
        if (!data) return this;
        // GS H 2 (Text position: below)
        this.buffer += this.GS + 'H\x02';
        // GS w 2 (Module width)
        this.buffer += this.GS + 'w\x02';
        // GS h 60 (Height)
        this.buffer += this.GS + 'h\x3C'; // 60
        // GS k 4 [data] NUL (Code 39)
        this.buffer += this.GS + 'k\x04' + data + '\x00';
        return this;
    }

    // QR Code stub - real ESC/POS QR is complex, this prevents crash and prints label
    qrcode(data) {
        if (!data) return this;
        this.center();
        this.text(`[QR: ${data}]`);
        this.newline();
        return this;
    }

    build() { return this.buffer; }
}

// Generate receipt ESC/POS commands
// Generate receipt ESC/POS commands (Dynamic Sections)
function generateReceipt(data) {
    const { items, total, cashier, date, time, orderNumber, settings, discount, discountType, discountValue, payments, roundedTotal, change, itemsCount, customer } = data;
    const s = settings || {};

    console.log("📝 Generating receipt (Dynamic Layout)...");

    const r = new ReceiptBuilder();
    r.init();

    // Use dynamic sections if available, otherwise fallback is tricky so we assume sections exist
    // or we reconstruct basic sections from legacy settings for backward compat (omitted for now as App.js migrates it)
    const sections = s.sections || [];

    // Helper: Apply style to builder
    const applyStyle = (style) => {
        if (style?.align === 'center') r.center();
        else if (style?.align === 'right') r.right();
        else r.left();

        if (style?.size === 'large') r.doubleHeight();
        else r.normalSize();

        if (style?.bold) r.bold();
        else r.bold(false);
    };

    // Helper: Variable Substitution
    const processContent = (content) => {
        if (!content) return "";
        let text = content;
        const now = date ? new Date(date) : new Date(); // Ensure 'date' is parsed if string

        // Map of variables
        const vars = {
            '{datum}': date || new Date().toLocaleDateString('hu-HU'),
            '{ido}': time || new Date().toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' }),
            '{vevo_nev}': (customer && customer.name) ? customer.name : "Készpénzes Vevő",
            '{penztaros}': cashier || "Ismeretlen",
            '{vegosszeg}': formatNum(total || 0) + " Ft",
            '{bizonylatszam}': orderNumber || "POS-00000",
            '{cegnev}': "GAZDA PRO GAZDABOLT",
            '{vevo_pont}': (customer && customer.loyaltyPoints) ? customer.loyaltyPoints : "0"
        };

        for (const [key, val] of Object.entries(vars)) {
            text = text.replace(new RegExp(key, 'g'), val);
        }
        return text;
    };

    if (sections.length === 0) {
        // Fallback Layout - If no sections defined, print standard receipt
        r.center().bold().doubleHeight().line(s.headerTitle || "GAZDA POS").normalSize().bold(false).newline();
        r.left().line("Dátum: " + (date || new Date().toLocaleDateString()));
        r.separator();
        if (items && items.length) {
            items.forEach(i => {
                const unit = i.product?.unit || 'db';
                r.line(`${i.qty} ${unit} x ${i.name}`);
                r.right().line(formatNum(i.price * i.qty) + " Ft").left();
            });
        }
        r.separator();
        r.right().bold().doubleHeight().line("ÖSSZESEN: " + formatNum(total || 0) + " Ft");
        r.normalSize().bold(false).left();
        // r.cut(); // Removed to avoid double cut
    }

    sections.forEach(section => {
        if (section.isVisible === false) return; // Skip hidden sections

        applyStyle(section.style);

        switch (section.type) {
            case 'header':
            case 'text':
                if (section.content) {
                    if (section.logo) {
                        // Logo printing isn't fully implemented in this raw wrapper without image processing lib
                        // For now, we just print the text content. 
                        // To add logo support, we'd need 'escpos-image' or similar.
                    }
                    const processedText = processContent(section.content);
                    const lines = processedText.split('\n');
                    lines.forEach(line => r.line(line));
                }
                break;

            case 'meta':
                // Standard meta fields
                r.left().normalSize();
                const receiptNum = orderNumber ? `25-200-${orderNumber.replace(/[^0-9]/g, '').slice(-6)}` : '25-200-000000';
                r.line(`Nyugtaszám: ${receiptNum}`);
                const dateTime = (date || new Date().toLocaleDateString('hu-HU')) + ' ' + (time || '');
                r.line(`${dateTime}`);
                r.line(`Felhasználó: ${cashier || 'Pénztár'}`);
                r.line(`Rendelési szám : ${orderNumber ? orderNumber.replace('ORD-', '') : '---'}`);
                break;

            case 'customer':
                if (customer && customer.name) {
                    r.left().bold();
                    r.feed(1);

                    const pointLines = [];
                    if (customer.earnedPointsThisSale && customer.earnedPointsThisSale > 0) pointLines.push(`Szerzett: +${customer.earnedPointsThisSale}`);
                    if (customer.redeemedPointsThisSale && customer.redeemedPointsThisSale > 0) pointLines.push(`Beváltva: -${customer.redeemedPointsThisSale}`);
                    if (pointLines.length > 0 || (customer.loyaltyPoints && customer.loyaltyPoints > 0)) {
                        pointLines.push(`Egyenleg: ${customer.loyaltyPoints || 0} pont`);
                    }

                    const firstRight = pointLines.length > 0 ? pointLines.shift() : '';
                    r.table(`Vevő: ${customer.name}`, firstRight);
                    for (const line of pointLines) r.table("", line);

                    r.bold(false);
                    if (customer.phone) r.line(`Tel: ${customer.phone}`);
                    if (customer.discount > 0) r.line(`Törzsv. kedvezmény: ${customer.discount}%`);
                    if (customer.isVip) r.line(`⭐ VIP Vásárló`);
                }
                break;

            case 'divider':
                r.separator(section.style?.type === 'double' ? '=' : '-');
                break;

            case 'items':
                {
                    const l = section.labels || {};
                    r.left(); // Items always left aligned structure
                    const cartDiscount = discount || 0;
                    const itemsSubtotal = items.reduce((sum, item) => sum + ((item.product?.price || item.price || 0) * (item.qty || 1)), 0);
                    const cartDiscountPercent = itemsSubtotal > 0 ? cartDiscount / itemsSubtotal : 0;

                    if (items && items.length > 0) {
                        items.forEach((item) => {
                            const name = item.product ? item.product.name : (item.name || 'Tétel');
                            const price = item.product ? item.product.price : (item.price || 0);
                            const retailPrice = item.product ? (item.product.retailPrice || price) : price;
                            const qty = item.qty || 1;
                            const unit = item.unit || item.product?.unit || 'db';

                            const lineTotal = Math.round(qty * price);
                            const itemCartDiscount = Math.round(lineTotal * cartDiscountPercent);
                            const lineFinalTotal = lineTotal - itemCartDiscount;

                            // Name FIRST (as per user request "AGRO-COLORS" style)
                            // Word Wrap for long names (User Request: Move last word to next line if needed)
                            const wrappedName = wordWrap(name, CHARS_PER_LINE);
                            wrappedName.forEach(line => r.left().text(line).newline());

                            // Details SECOND
                            r.table(`${qty} ${unit} x ${formatNum(retailPrice)}`, `${formatNum(lineFinalTotal)} Ft`);

                            if (retailPrice > price || itemCartDiscount > 0) {
                                r.right().text(`${(l.discountLabel || '(Kedvezmény: -{amount})').replace('{amount}', formatNum((retailPrice * qty) - lineFinalTotal))}`).newline();
                            }
                        });
                    } else {
                        r.line(l.emptyLabel || '(Nincs tétel)');
                    }
                    r.separator('-');
                    r.line(`${l.countLabel || 'Tételek száma:'} ${itemsCount || items.length}`);
                }
                break;

            case 'totals':
                const l = section.labels || {};
                applyStyle(section.style);
                r.separator('-');

                // Special Large Total handling
                if (section.style?.largeTotal) r.doubleHeight().doubleWidth();
                r.table(l.totalLabel || 'ÖSSZESEN:', `${formatNum(total || 0)} Ft`);
                if (section.style?.largeTotal) r.normalSize();

                // Show rounded total if different
                if (roundedTotal && roundedTotal !== total) {
                    r.table(l.roundedLabel || 'Kerekítve:', `${formatNum(roundedTotal)} Ft`);
                }

                // Payment breakdown
                if (payments && payments.length > 0) {
                    r.separator('-');
                    payments.forEach(p => {
                        let methodLabel = p.method;
                        if (p.method === 'cash') methodLabel = l.cashLabel || 'Készpénz';
                        else if (p.method === 'card') methodLabel = l.cardLabel || 'Kártya';
                        else methodLabel = p.method; // Fallback for transfer/custom

                        r.table(methodLabel + ':', `${formatNum(p.amount || p.inputAmount || 0)} Ft`);
                    });

                    // Total received
                    const totalReceived = payments.reduce((sum, p) => sum + (p.inputAmount || p.amount || 0), 0);
                    if (totalReceived > 0) {
                        r.table(l.receivedLabel || 'Kapott:', `${formatNum(totalReceived)} Ft`);
                    }
                }

                // Change
                if (change && change > 0) {
                    r.bold().table(l.changeLabel || 'Visszajáró:', `${formatNum(change)} Ft`).bold(false);
                }
                break;

            case 'tax':
                const tl = section.labels || {};
                r.left().normalSize();
                r.table(tl.netLabel || 'Nettó:', `${formatNum(Math.round((total || 0) * 0.7874))} Ft`);
                r.table(tl.vatLabel || 'ÁFA (27%):', `${formatNum(Math.round((total || 0) * 0.2126))} Ft`);
                break;

            case 'barcode':
                r.feed(1);
                // Barcode usually needs raw numbers, but let's process content just in case user put a var there
                const barContent = processContent(section.content || orderNumber || "123456");
                if (barContent) r.barcode(barContent.replace(/[^0-9]/g, '').slice(-12));
                break;

            case 'qrcode':
                r.center();
                const qrContent = processContent(section.content);
                if (qrContent) {
                    r.qrcode(qrContent);
                }
                break;
        }

        // Reset styles for safety
        r.normalSize().left().bold(false);
    });

    // Feed and cut always at the end
    r.feed(4).cut().drawer();

    return r.build();
}

// Print using direct file copy
// Print using direct file copy
function printDirect(data, callback) {
    console.log("\n📄 Preparing print job...");
    console.log("   Received data keys:", Object.keys(data));

    const receiptContent = generateReceipt(data);
    const tempFile = path.join(__dirname, 'receipt_' + Date.now() + '.bin');

    fs.writeFileSync(tempFile, receiptContent, 'binary');
    console.log("   Temp file created:", tempFile);

    // Try methods in order
    const methods = [
        {
            name: 'Network Share',
            cmd: `copy /b "${tempFile}" "\\\\localhost\\${SHARE_NAME}"`
        },
        {
            name: 'Printer Share',
            cmd: `copy /b "${tempFile}" "\\\\localhost\\${PRINTER_NAME}"`
        }
    ];

    const tryMethod = (index) => {
        if (index >= methods.length) {
            // All methods failed, try PowerShell RAW API
            tryPowerShellRaw(tempFile, callback);
            return;
        }

        const method = methods[index];
        console.log(`   Trying: ${method.name}...`);

        exec(method.cmd, { windowsHide: true }, (err) => {
            if (!err) {
                console.log(`✅ Printed via ${method.name}`);
                try { fs.unlinkSync(tempFile); } catch (e) { }
                callback(null);
            } else {
                console.log(`   ${method.name} failed, trying next...`);
                tryMethod(index + 1);
            }
        });
    };

    tryMethod(0);
}

// PowerShell RAW printing via Windows API
function tryPowerShellRaw(tempFile, callback) {
    console.log("   Trying PowerShell RAW API...");

    const psScript = `
$bytes = [System.IO.File]::ReadAllBytes("${tempFile.replace(/\\/g, '\\\\')}")
$printerName = "${PRINTER_NAME}"

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

public class RawPrinterHelper {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct DOCINFOW {
        [MarshalAs(UnmanagedType.LPWStr)] public string pDocName;
        [MarshalAs(UnmanagedType.LPWStr)] public string pOutputFile;
        [MarshalAs(UnmanagedType.LPWStr)] public string pDataType;
    }

    [DllImport("winspool.drv", CharSet = CharSet.Unicode, SetLastError = true)]
    public static extern bool OpenPrinter(string pPrinterName, out IntPtr phPrinter, IntPtr pDefault);

    [DllImport("winspool.drv", SetLastError = true)]
    public static extern bool ClosePrinter(IntPtr hPrinter);

    [DllImport("winspool.drv", CharSet = CharSet.Unicode, SetLastError = true)]
    public static extern bool StartDocPrinter(IntPtr hPrinter, int Level, ref DOCINFOW pDocInfo);

    [DllImport("winspool.drv", SetLastError = true)]
    public static extern bool EndDocPrinter(IntPtr hPrinter);

    [DllImport("winspool.drv", SetLastError = true)]
    public static extern bool StartPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.drv", SetLastError = true)]
    public static extern bool EndPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.drv", SetLastError = true)]
    public static extern bool WritePrinter(IntPtr hPrinter, byte[] pBytes, int dwCount, out int dwWritten);

    public static bool SendBytesToPrinter(string printerName, byte[] bytes) {
        IntPtr hPrinter;
        if (!OpenPrinter(printerName, out hPrinter, IntPtr.Zero)) return false;
        
        var di = new DOCINFOW { pDocName = "Gazda POS", pDataType = "RAW" };
        
        if (!StartDocPrinter(hPrinter, 1, ref di)) {
            ClosePrinter(hPrinter);
            return false;
        }
        
        StartPagePrinter(hPrinter);
        int written;
        WritePrinter(hPrinter, bytes, bytes.Length, out written);
        EndPagePrinter(hPrinter);
        EndDocPrinter(hPrinter);
        ClosePrinter(hPrinter);
        
        return written == bytes.Length;
    }
}
"@

$result = [RawPrinterHelper]::SendBytesToPrinter($printerName, $bytes)
if ($result) { Write-Host "OK" } else { Write-Error "Failed" }
`;

    const psFile = path.join(__dirname, 'rawprint.ps1');
    fs.writeFileSync(psFile, psScript, 'utf8');

    exec(`powershell -ExecutionPolicy Bypass -File "${psFile}"`, { windowsHide: true }, (err, stdout, stderr) => {
        try { fs.unlinkSync(tempFile); } catch (e) { }
        try { fs.unlinkSync(psFile); } catch (e) { }

        if (stdout && stdout.includes('OK')) {
            console.log("✅ Printed via PowerShell RAW API");
            callback(null);
        } else {
            console.error("❌ All print methods failed");
            console.error("   Error:", stderr || err?.message);
            callback(new Error("Nyomtatas sikertelen. Oszd meg a nyomtatot (Share)!"));
        }
    });
}

// API Endpoints
app.get('/status', (req, res) => {
    exec(`powershell -Command "(Get-Printer -Name '${PRINTER_NAME}').Name"`, { windowsHide: true }, (err, stdout) => {
        const connected = !err && stdout.trim() === PRINTER_NAME;
        res.json({
            connected,
            printerName: PRINTER_NAME,
            shareName: SHARE_NAME,
            service: "Gazda POS Print Agent v2.3",
            version: "2.3.0"
        });
    });
});

app.post('/print', (req, res) => {
    console.log("\n" + "=".repeat(50));
    console.log("📥 PRINT REQUEST RECEIVED");
    console.log("=".repeat(50));
    console.log("Body:", JSON.stringify(req.body, null, 2).substring(0, 500) + "...");

    printDirect(req.body, (err) => {
        if (err) {
            console.error("Print failed:", err.message);
            res.status(500).json({ error: err.message });
        } else {
            console.log("✅ Print job completed successfully");
            res.json({ success: true });
        }
    });
});

app.get('/printers', (req, res) => {
    exec('powershell -Command "Get-Printer | Select-Object -ExpandProperty Name"', { windowsHide: true }, (err, stdout) => {
        const printers = stdout ? stdout.split('\n').map(p => p.trim()).filter(p => p) : [];
        res.json({ printers });
    });
});

// --- DISPLAY SERVER (SSE) ---
// Store connected clients
if (!global.sseClients) global.sseClients = [];
if (!global.lastCartState) global.lastCartState = null;

// 1. SSE Subscribe
app.get('/api/display/events', (req, res) => {
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*'
    });

    const clientId = Date.now();
    const newClient = {
        id: clientId,
        res
    };
    global.sseClients.push(newClient);
    console.log(`[Display] Client connected: ${clientId} (Total: ${global.sseClients.length})`);

    // Send latest state immediately
    try {
        if (global.lastCartState) {
            res.write(`data: ${JSON.stringify(global.lastCartState)}\n\n`);
        } else {
            res.write(`data: ${JSON.stringify({ cart: [], total: 0 })}\n\n`);
        }
    } catch (e) {
        console.error(`[Display] Initial send failed for ${clientId}`);
    }

    // Keep connection alive - Shortened to 10s for better mobile reliability
    const keepAlive = setInterval(() => {
        try {
            res.write(': keep-alive\n\n');
        } catch (e) {
            console.error(`[Display] Keep-alive failed for ${clientId}, closing.`);
            clearInterval(keepAlive);
        }
    }, 10000);

    req.on('close', () => {
        console.log(`[Display] Client disconnected: ${clientId}`);
        global.sseClients = global.sseClients.filter(c => c.id !== clientId);
        clearInterval(keepAlive);
    });
});

// 2. Update Display State (from POS)
app.post('/api/display/update', (req, res) => {
    const data = req.body;
    global.lastCartState = data;

    // Broadcast to all clients with error handling
    const deadClients = [];
    global.sseClients.forEach(client => {
        try {
            client.res.write(`data: ${JSON.stringify(data)}\n\n`);
        } catch (e) {
            console.error(`[Display] Broadcast failed for client ${client.id}`);
            deadClients.push(client.id);
        }
    });

    // Cleanup dead clients
    if (deadClients.length > 0) {
        global.sseClients = global.sseClients.filter(c => !deadClients.includes(c.id));
        console.log(`[Display] Cleaned up ${deadClients.length} dead clients`);
    }

    console.log(`[Display] Broadcasted update to ${global.sseClients.length} active clients`);
    res.json({ success: true, clients: global.sseClients.length });
});

// BILLINGO PROXY
const https = require('https');
app.post('/billingo/proxy', (req, res) => {
    const { url, method = 'GET', body } = req.body;
    const apiKey = req.headers['x-billingo-key'];

    if (!apiKey) return res.status(401).json({ error: "Missing API Key" });
    if (!url) return res.status(400).json({ error: "Missing URL" });

    console.log(`BILLINGO PROXY: ${method} ${url}`);

    const options = {
        hostname: 'api.billingo.hu',
        port: 443,
        path: `/v3${url}`,
        method: method,
        headers: {
            'X-API-KEY': apiKey,
            'Content-Type': 'application/json'
        }
    };

    const proxyReq = https.request(options, (proxyRes) => {
        let data = '';
        proxyRes.on('data', (chunk) => data += chunk);
        proxyRes.on('end', () => {
            console.log(`[Billingo Response] Status: ${proxyRes.statusCode}`);
            console.log(`[Billingo Response] Body: ${data.substring(0, 500)}`); // Log first 500 chars

            try {
                const json = JSON.parse(data);
                res.status(proxyRes.statusCode).json(json);
            } catch (e) {
                console.warn("[Billingo Proxy] Response is not JSON:", data);
                res.status(proxyRes.statusCode).send(data);
            }
        });
    });

    proxyReq.on('error', (e) => {
        console.error("Billingo Proxy Error:", e);
        res.status(500).json({ error: e.message });
    });

    if (body) {
        proxyReq.write(JSON.stringify(body));
    }
    proxyReq.end();
});

// SZAMLAZZ.HU PROXY
// Forwards XML requests to Számla Agent
app.post('/szamlazz/proxy', (req, res) => {
    const { xml } = req.body;

    if (!xml) return res.status(400).json({ error: "Missing XML content" });

    console.log(`SZAMLAZZ PROXY: Sending XML...`);
    console.log(`[XML Content]:\n${xml.substring(0, 1000)}\n`); // Log first 1000 chars of XML

    const boundary = '----GazdaPOSBoundary' + Date.now();
    const footer = `\r\n--${boundary}--\r\n`;
    const openBoundary = `--${boundary}\r\n`;

    // Construct Multipart Body
    // Field: xmlfile
    let payload = '';
    payload += openBoundary;
    payload += `Content-Disposition: form-data; name="action-xmlagentxmlfile"; filename="request.xml"\r\n`;
    payload += `Content-Type: text/xml\r\n\r\n`;
    payload += xml;
    payload += `\r\n`;
    payload += footer;

    const options = {
        hostname: 'www.szamlazz.hu',
        port: 443,
        path: '/szamla/',
        method: 'POST',
        headers: {
            'Content-Type': `multipart/form-data; boundary=${boundary}`,
            'Content-Length': Buffer.byteLength(payload)
        }
    };

    const proxyReq = https.request(options, (proxyRes) => {
        let data = '';
        proxyRes.on('data', (chunk) => data += chunk);
        proxyRes.on('end', () => {
            console.log(`[Szamlazz Response] Status: ${proxyRes.statusCode}`);
            console.log(`[Szamlazz Response] Body: ${data.substring(0, 500)}`); // Log first 500 chars

            // If HTML response detected, log error
            if (data.includes('<!DOCTYPE') || data.includes('<html')) {
                console.error("❌ SZAMLAZZ RETURNED HTML! This usually means:");
                console.error("   1. Invalid API key");
                console.error("   2. Wrong XML structure");
                console.error("   3. Wrong multipart field name");
            }

            // Forward raw XML/Text info back to client
            res.status(proxyRes.statusCode).send(data);
        });
    });

    proxyReq.on('error', (e) => {
        console.error("Szamlazz Proxy Error:", e);
        res.status(500).json({ error: e.message });
    });

    proxyReq.write(payload);
    proxyReq.end();
});

// NAV ONLINE SZÁMLA API PROXY
// Query taxpayer data by tax number
const crypto = require('crypto');

app.post('/nav/query-taxpayer', (req, res) => {
    const { taxNumber, credentials } = req.body;

    if (!taxNumber) return res.status(400).json({ error: "Missing tax number" });
    if (!credentials || !credentials.user || !credentials.password || !credentials.signKey || !credentials.taxNumber) {
        return res.status(400).json({ error: "Missing NAV credentials" });
    }

    // Clean tax numbers (remove hyphens)
    const cleanTaxNumberFull = taxNumber.replace(/-/g, '');
    const cleanTaxNumber8 = cleanTaxNumberFull.substring(0, 8); // NAV API expects 8 digits (core tax number)
    const cleanOwnTaxNumberFull = credentials.taxNumber.replace(/-/g, '');
    const cleanOwnTaxNumber8 = cleanOwnTaxNumberFull.substring(0, 8); // NAV API expects 8 digits for TaxpayerIdType

    console.log(`NAV QUERY: ${cleanTaxNumber8} (8-digit core from ${taxNumber})`);
    console.log(`Own Tax Number: ${cleanOwnTaxNumber8} (8-digit core from ${credentials.taxNumber})`);

    // Generate request ID and timestamp
    const requestId = 'RID' + Date.now() + Math.random().toString(36).substr(2, 9).toUpperCase();
    const now = new Date();
    const timestamp = now.toISOString().split('.')[0] + 'Z'; // For XML: 2026-01-06T12:00:00Z

    // For signature: YYYYMMDDhhmmss (compact format, no separators)
    const timestampForSignature = now.toISOString()
        .replace(/[-:]/g, '')  // Remove hyphens and colons
        .replace(/\.\d{3}Z/, '') // Remove milliseconds and Z
        .replace('T', '');       // Remove T

    console.log(`Timestamp for XML: ${timestamp}`);
    console.log(`Timestamp for signature: ${timestampForSignature}`);

    // Password hash: SHA512(password) - NAV API 3.0 spec
    const passwordHash = crypto.createHash('sha512')
        .update(credentials.password)
        .digest('hex')
        .toUpperCase();

    // Request signature: SHA3-512(requestId + timestampCompact + signKey)
    // Timestamp must be in YYYYMMDDhhmmss format (no separators!)
    // Official docs say "signature key" so trying signKey again
    const keyForSignature = credentials.signKey;
    console.log(`Using SIGNKEY for signature: ${keyForSignature ? keyForSignature.substring(0, 10) + '...' : 'MISSING'}`);

    const requestSignature = crypto.createHash('sha3-512')
        .update(requestId + timestampForSignature + keyForSignature)
        .digest('hex')
        .toUpperCase();

    // Construct XML request with proper namespaces
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<QueryTaxpayerRequest xmlns="http://schemas.nav.gov.hu/OSA/3.0/api" xmlns:common="http://schemas.nav.gov.hu/NTCA/1.0/common">
    <common:header>
        <common:requestId>${requestId}</common:requestId>
        <common:timestamp>${timestamp}</common:timestamp>
        <common:requestVersion>3.0</common:requestVersion>
        <common:headerVersion>1.0</common:headerVersion>
    </common:header>
    <common:user>
        <common:login>${credentials.user}</common:login>
        <common:passwordHash cryptoType="SHA-512">${passwordHash}</common:passwordHash>
        <common:taxNumber>${cleanOwnTaxNumber8}</common:taxNumber>
        <common:requestSignature cryptoType="SHA3-512">${requestSignature}</common:requestSignature>
    </common:user>
    <software>
        <softwareId>GAZDAPOS10-V1-0001</softwareId>
        <softwareName>Gazda POS</softwareName>
        <softwareOperation>LOCAL_SOFTWARE</softwareOperation>
        <softwareMainVersion>1.0</softwareMainVersion>
        <softwareDevName>Gazda</softwareDevName>
        <softwareDevContact>info@gazda.hu</softwareDevContact>
    </software>
    <taxNumber>${cleanTaxNumber8}</taxNumber>
</QueryTaxpayerRequest>`;

    console.log(`[NAV XML Request]:\n${xml.substring(0, 500)}...\n`);

    const options = {
        hostname: 'api.onlineszamla.nav.gov.hu', // PRODUCTION environment
        port: 443,
        path: '/invoiceService/v3/queryTaxpayer',
        method: 'POST',
        headers: {
            'Content-Type': 'application/xml',
            'Accept': 'application/xml',
            'Content-Length': Buffer.byteLength(xml)
        }
    };

    const proxyReq = https.request(options, (proxyRes) => {
        let data = '';
        proxyRes.on('data', (chunk) => data += chunk);
        proxyRes.on('end', () => {
            console.log(`[NAV Response] Status: ${proxyRes.statusCode}`);
            console.log(`[NAV Response] Body: ${data.substring(0, 1000)}`);

            // Parse XML response
            try {
                // Simple XML parsing (consider using xml2js for production)
                // Now supports namespaces (e.g. <common:funcCode>)
                const funcCodeMatch = data.match(/<(?:\w+:)?funcCode>([^<]+)<\/(?:\w+:)?funcCode>/);
                const funcCode = funcCodeMatch ? funcCodeMatch[1] : null;

                if (funcCode === 'OK') {
                    // Extract taxpayer data - use more flexible regex
                    const nameMatch = data.match(/<(?:\w+:)?taxpayerName>([^<]+)<\/(?:\w+:)?taxpayerName>/);
                    const addressMatch = data.match(/<(?:\w+:)?taxpayerAddress>[\s\S]*?<(?:\w+:)?postalCode>(\d+)<\/(?:\w+:)?postalCode>[\s\S]*?<(?:\w+:)?city>([^<]+)<\/(?:\w+:)?city>[\s\S]*?<(?:\w+:)?streetName>([^<]+)<\/(?:\w+:)?streetName>[\s\S]*?<(?:\w+:)?publicPlaceCategory>([^<]+)<\/(?:\w+:)?publicPlaceCategory>[\s\S]*?<(?:\w+:)?number>([^<]+)<\/(?:\w+:)?number>/);

                    if (nameMatch) {
                        const response = {
                            success: true,
                            data: {
                                name: nameMatch[1].trim(),
                                taxNumber: taxNumber
                            }
                        };

                        if (addressMatch) {
                            response.data.zip = addressMatch[1];
                            response.data.city = addressMatch[2];
                            response.data.address = `${addressMatch[3]} ${addressMatch[4]} ${addressMatch[5]}`;
                        }

                        console.log(`✅ NAV Query Success: ${response.data.name}`);
                        res.json(response);
                    } else {
                        throw new Error("Cannot parse taxpayer data from response");
                    }
                } else {
                    // Extract error message
                    const errorCodeMatch = data.match(/<(?:\w+:)?errorCode>([^<]+)<\/(?:\w+:)?errorCode>/);
                    const messageMatch = data.match(/<(?:\w+:)?message>([^<]+)<\/(?:\w+:)?message>/);

                    const errorMsg = messageMatch ? messageMatch[1] : 'Unknown NAV error (Parser failed)';
                    const errorCode = errorCodeMatch ? errorCodeMatch[1] : 'N/A';

                    console.error(`❌ NAV Query Error: ${errorMsg} (${errorCode})`);
                    res.status(400).json({
                        success: false,
                        error: errorMsg,
                        errorCode: errorCode
                    });
                }
            } catch (parseError) {
                console.error("NAV Response Parse Error:", parseError);
                res.status(500).json({
                    success: false,
                    error: "Failed to parse NAV response",
                    raw: data.substring(0, 500)
                });
            }
        });
    });

    proxyReq.on('error', (e) => {
        console.error("NAV Proxy Error:", e);
        res.status(500).json({
            success: false,
            error: "NAV API connection failed: " + e.message
        });
    });

    proxyReq.write(xml);
    proxyReq.end();
});

app.post('/open-drawer', (req, res) => {
    const r = new ReceiptBuilder();
    r.init().drawer();

    const tempFile = path.join(__dirname, 'drawer.bin');
    fs.writeFileSync(tempFile, r.build(), 'binary');

    exec(`copy /b "${tempFile}" "\\\\localhost\\${SHARE_NAME}"`, { windowsHide: true }, (err) => {
        // try { fs.unlinkSync(tempFile); } catch (e) { }
        res.json({ success: !err });
    });
});

// ----------------------------------------------------------------------
// 💳 TEYA POS TERMINAL INTEGRATION
// ----------------------------------------------------------------------
const TEYA_CONFIG_FILE = path.join(__dirname, 'teya.json');

// Memory Cache for Token
let _teyaToken = null;
let _teyaTokenExpiry = 0;

function getTeyaConfig() {
    if (!fs.existsSync(TEYA_CONFIG_FILE)) return null;
    try {
        return JSON.parse(fs.readFileSync(TEYA_CONFIG_FILE, 'utf8'));
    } catch (e) { return null; }
}

function getTeyaToken() {
    return new Promise((resolve, reject) => {
        if (_teyaToken && Date.now() < _teyaTokenExpiry) {
            return resolve(_teyaToken);
        }

        const config = getTeyaConfig();
        if (!config || !config.clientId || !config.clientSecret) {
            return reject(new Error("Teya credentials missing in teya.json"));
        }

        const postData = new URLSearchParams({
            grant_type: 'client_credentials',
            scope: 'poslink'
        }).toString();

        const req = https.request({
            hostname: 'identity.teya.com',
            path: '/connect/token',
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Authorization': 'Basic ' + Buffer.from(config.clientId + ':' + config.clientSecret).toString('base64'),
                'Content-Length': Buffer.byteLength(postData)
            }
        }, (res) => {
            let data = '';
            res.on('data', d => data += d);
            res.on('end', () => {
                if (res.statusCode === 200) {
                    try {
                        const json = JSON.parse(data);
                        _teyaToken = json.access_token;
                        _teyaTokenExpiry = Date.now() + (json.expires_in * 1000) - 30000; // Buffer 30s
                        resolve(_teyaToken);
                    } catch (e) { reject(e); }
                } else {
                    reject(new Error(`Auth Failed: ${res.statusCode} ${data}`));
                }
            });
        });

        req.on('error', reject);
        req.write(postData);
        req.end();
    });
}

// 1. INITIATE PAYMENT
app.post('/teya/pay', async (req, res) => {
    try {
        const { amount } = req.body;
        const config = getTeyaConfig();
        if (!config || !config.storeId || !config.terminalId) {
            return res.status(400).json({ error: "Missing Teya StoreID/TerminalID configuration" });
        }

        const token = await getTeyaToken();
        console.log(`[Teya] Initiating Payment: ${amount} HUF`);

        const teyaPayload = JSON.stringify({
            amount: { amount: Math.round(amount * 100), currency: 'HUF' }, // Minor units
            paymentOperation: 'Sale', // 'Sale' is standard for generic payments
            reference: `ORD-${Date.now()}`
        });

        const apiReq = https.request({
            hostname: 'api.teya.com',
            path: `/poslink/v1/stores/${config.storeId}/terminals/${config.terminalId}/payment_requests`,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'Content-Length': Buffer.byteLength(teyaPayload)
            }
        }, (apiRes) => {
            let data = '';
            apiRes.on('data', d => data += d);
            apiRes.on('end', () => {
                console.log(`[Teya] Pay Response: ${apiRes.statusCode} ${data}`);
                if (apiRes.statusCode >= 200 && apiRes.statusCode < 300) {
                    const json = JSON.parse(data);
                    // Return paymentId (might be 'id' or 'requestId')
                    res.json({ success: true, paymentId: json.id });
                } else {
                    res.status(apiRes.statusCode).json({ error: `Teya API Error: ${data}` });
                }
            });
        });

        apiReq.on('error', (e) => res.status(500).json({ error: "Teya API Request Error: " + e.message }));
        apiReq.write(teyaPayload);
        apiReq.end();

    } catch (e) {
        console.error("[Teya] Error:", e);
        res.status(500).json({ error: e.message });
    }
});

// 2. CHECK STATUS
app.get('/teya/status/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const config = getTeyaConfig();
        const token = await getTeyaToken();

        const apiReq = https.request({
            hostname: 'api.teya.com',
            path: `/poslink/v1/stores/${config.storeId}/terminals/${config.terminalId}/payment_requests/${id}`,
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        }, (apiRes) => {
            let data = '';
            apiRes.on('data', d => data += d);
            apiRes.on('end', () => {
                if (apiRes.statusCode === 200) {
                    res.json(JSON.parse(data));
                } else {
                    res.status(apiRes.statusCode).json({ error: data });
                }
            });
        });

        apiReq.on('error', (e) => res.status(500).json({ error: e.message }));
        apiReq.end();

    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Startup function
const startServer = (port, name) => {
    app.listen(port, () => {
        console.log(`✅ ${name} running on port ${port}`);
        if (port === 8080) { // Only log details for main port
            console.log("=".repeat(50));
            console.log("🖨️  GAZDA POS PRINT AGENT v2.3");
            console.log("=".repeat(50));
            console.log(`📍 Printer: "${PRINTER_NAME}"`);
            console.log(`📍 Share: "${SHARE_NAME}"`);
            console.log("");

            exec(`powershell -Command "(Get-Printer -Name '${PRINTER_NAME}').Name"`, { windowsHide: true }, (err, stdout) => {
                if (!err && stdout.trim() === PRINTER_NAME) {
                    console.log(`✅ Nyomtato megtalálva!`);
                } else {
                    console.warn(`⚠️  Nyomtato NEM talalhato: "${PRINTER_NAME}"`);
                }
                console.log("\n💡 Keszenpróbalj nyomtatni a webalkalmazásból!");
                console.log("=".repeat(50) + "\n");
            });
        }
    });
};

// Start on BOTH ports
startServer(8080, "Print Agent");
startServer(8000, "Customer Display");
