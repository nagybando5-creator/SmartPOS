const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const BILLINGO_API_KEY = 'afb5653a-d4ed-11f0-8d6e-02cdfb5103ff';
const BILLINGO_BASE_URL = 'api.billingo.hu';

const server = http.createServer((req, res) => {
    // CORS Headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Billingo-Token');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    console.log(`[Server] ${req.method} ${req.url}`);

    // API Route: Create Invoice
    if (req.url === '/api/billingo/create' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => body += chunk.toString());
        req.on('end', async () => {
            console.log("[Mock Mode] Creating Invoice...");
            setTimeout(() => {
                const mockInvoice = {
                    invoice_number: "TEST-BILL-" + Math.floor(Math.random() * 10000),
                    pdf_url: "#",
                    status: "paid"
                };
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify(mockInvoice));
            }, 1000);
        });
        return;
    }

    // API Route: Tax Number Lookup
    if (req.url.startsWith('/api/billingo/taxcode') && req.method === 'GET') {
        const urlParams = new URLSearchParams(req.url.split('?')[1]);
        const taxCode = urlParams.get('code');
        console.log(`[Mock Mode] Tax Lookup for: ${taxCode}`);

        // MOCK RESPONSE
        setTimeout(() => {
            const mockCompany = {
                name: "Teszt Cég Kft. (Demo)",
                address: {
                    post_code: "1234",
                    city: "Budapest",
                    address: "Teszt utca 42."
                },
                tax_number: taxCode || "12345678-1-42"
            };
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(mockCompany));
        }, 800);
        return;
    }

    // API Route: Partner Search
    if (req.url.startsWith('/api/billingo/partners') && req.method === 'GET') {
        console.log(`[Mock Mode] Partner Search`);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ data: [] }));
        return;
    }

    // Static File Serving
    let filePath = '.' + req.url;
    if (filePath === './') filePath = './index.html';

    const extname = path.extname(filePath);
    let contentType = 'text/html';
    switch (extname) {
        case '.js': contentType = 'text/javascript'; break;
        case '.css': contentType = 'text/css'; break;
        case '.json': contentType = 'application/json'; break;
        case '.png': contentType = 'image/png'; break;
        case '.jpg': contentType = 'image/jpg'; break;
    }

    fs.readFile(filePath, (error, content) => {
        if (error) {
            if (error.code == 'ENOENT') {
                res.writeHead(404);
                res.end('404 Not Found');
            } else {
                res.writeHead(500);
                res.end('500 Error: ' + error.code);
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

server.listen(8000, () => {
    console.log('Server running at http://localhost:8000/');
});
