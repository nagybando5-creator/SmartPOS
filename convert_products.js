const fs = require('fs');
const path = require('path');

const inputFile = path.join(__dirname, 'products.csv');
const outputFile = path.join(__dirname, 'products_import.csv');

try {
    const data = fs.readFileSync(inputFile, 'utf8');
    const lines = data.split('\n');

    // Header parsing not strictly needed as we know the index, but safer to find indices
    // Original Header: Name,ProductGroup,SKU,Barcode,MeasurementUnit,Cost,Markup,Price,Tax,IsTaxInclusivePrice,IsPriceChangeAllowed,IsUsingDefaultQuantity,IsService,IsEnabled,Description,Quantity,Supplier,ReorderPoint,PreferredQuantity,LowStockWarning,WarningQuantity

    // We need to parse CSV lines respecting quotes (e.g. "Domestos..., ...")
    function parseCSVLine(text) {
        const result = [];
        let cur = '';
        let inQuote = false;
        for (let i = 0; i < text.length; i++) {
            const c = text[i];
            if (c === '"') {
                inQuote = !inQuote;
            } else if (c === ',' && !inQuote) {
                result.push(cur);
                cur = '';
            } else {
                cur += c;
            }
        }
        result.push(cur);
        return result.map(s => s.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
    }

    const outputLines = [];
    const targetHeaders = [
        'id', 'name', 'category', 'price', 'stock', 'unit',
        'sku', 'barcode', 'costPrice', 'taxRate', 'minStock',
        'description', 'isActive', 'supplier', 'createdAt'
    ];
    outputLines.push(targetHeaders.join(';'));

    let count = 0;
    // Skip header line 0
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const cols = parseCSVLine(line);
        // Map based on inspected positions:
        // 0: Name, 1: ProductGroup, 2: SKU, 3: Barcode, 4: Unit, 5: Cost, 7: Price, 8: Tax, 13: IsEnabled, 14: Desc, 15: Qty, 16: Supplier, 19: LowStockWarning, 20: WarningQty

        if (cols.length < 5) continue; // Skip malformed

        const id = cols[2]; // SKU as ID
        const name = cols[0];
        // Category: "Háztartás/Wc..." -> "Háztartás"
        const categoryRaw = cols[1] || 'Egyéb';
        const category = categoryRaw.split(/[/\\]/)[0].trim() || 'Egyéb';

        const price = Math.round(parseFloat(cols[7]) || 0);
        const stock = parseFloat(cols[15]) || 0;
        const unit = cols[4] || 'db';
        const sku = cols[2];
        const barcode = cols[3];
        const costPrice = Math.round(parseFloat(cols[5]) || 0);
        const taxRate = parseFloat(cols[8]) || 27;

        const isLowStockEnabled = cols[19] === '1';
        const minStock = isLowStockEnabled ? (parseFloat(cols[20]) || 5) : 0;

        const description = cols[14] || '';
        const isActive = cols[13] === '1' ? 'true' : 'false';
        const supplier = cols[16] || '';
        const createdAt = Date.now();

        const newLine = [
            id, name, category, price, stock, unit,
            sku, barcode, costPrice, taxRate, minStock,
            description, isActive, supplier, createdAt
        ].map(v => String(v || '').replace(/;/g, ',')).join(';'); // Escape semi-colons

        outputLines.push(newLine);
        count++;
    }

    fs.writeFileSync(outputFile, outputLines.join('\n'), 'utf8');
    console.log(`Successfully converted ${count} products to ${outputFile}`);

} catch (err) {
    console.error('Error converting file:', err);
}
