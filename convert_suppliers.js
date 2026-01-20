const fs = require('fs');
const path = require('path');

const inputFile = path.join(__dirname, 'beszallitok_export.csv');
const outputFile = path.join(__dirname, 'beszallitok_import.csv');

try {
    const data = fs.readFileSync(inputFile, 'utf8');
    const lines = data.split('\n').filter(line => line.trim().length > 0);

    // Parse header to handle potential BOM or weird formatting
    // But since we know the structure, we can just skip header line 0
    // Header: cég neve,kapcsolattartó,telefon,email,irányítószám,Város,utca,házszám,notes

    const outputLines = [];
    // Add new header
    outputLines.push('name;contactPerson;phone;email;address;taxNumber;paymentTerms;isActive;notes');

    // Process data lines
    for (let i = 1; i < lines.length; i++) {
        // Handle CSV parsing simply (assuming no commas inside quotes for this specific file based on viewing)
        // If there are commas in values, this simple split matches the file view which didn't show quotes.
        // Actually line 2: "AGROMULTI Kereskedőház Kft.,,..." - seems standard CSV.

        let line = lines[i].trim();

        // Simple comma split might fail if address contains comma.
        // Let's use a regex or just split by comma if we trust the format.
        // The file viewing showed standard comma separation.

        const cols = line.split(',');

        // Map columns
        // 0: Name
        // 1: Contact
        // 2: Phone
        // 3: Email
        // 4: Zip
        // 5: City
        // 6: Street
        // 7: HouseNum
        // 8: Notes (might be undefined)

        const name = cols[0] || '';
        const contact = cols[1] || '';
        const phone = cols[2] || '';
        const email = cols[3] || '';

        const zip = cols[4] || '';
        const city = cols[5] || '';
        const street = cols[6] || '';
        const house = cols[7] || '';

        const address = `${zip} ${city}, ${street} ${house}`.trim().replace(/^, | , $/g, '').replace(/ , /g, ', ');

        const notes = cols[8] || '';

        // Defaults
        const taxNumber = ''; // Manual entry later
        const paymentTerms = '30';
        const isActive = 'true';

        // Construct new line with semicolons
        const newLine = [
            name,
            contact,
            phone,
            email,
            address,
            taxNumber,
            paymentTerms,
            isActive,
            notes
        ].join(';');

        outputLines.push(newLine);
    }

    fs.writeFileSync(outputFile, outputLines.join('\n'), 'utf8');
    console.log(`Successfully converted ${lines.length - 1} suppliers to ${outputFile}`);

} catch (err) {
    console.error('Error converting file:', err);
}
