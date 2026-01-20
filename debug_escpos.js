const escpos = require('escpos');
console.log('escpos exports:', Object.keys(escpos));
if (escpos.Adapter) console.log('escpos.Adapter exists');
else console.log('escpos.Adapter is MISSING');
