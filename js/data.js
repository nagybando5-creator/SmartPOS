const mockProducts = [
    {
        id: 1,
        name: "Fűmag keverék 10kg",
        price: 12990,
        category: "Gazdabolt",
        sku: "FG-001",
        barcode: "5998800001018",
        image: "",
        vat: 27,
        stock: 25,
        minStock: 5,
        isVariant: false,
        parentId: null,
        variantType: "",
        variantValue: "",
        wholeSalePrice: 10990,
        retailPrice: 12990,
        salePrice: null,
        costPrice: 9500,
        supplier: "Agrár Kft.",
        supplierCode: "AGR-FG-10",
        linkedProducts: [],
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
    },
    {
        id: 2,
        name: "Műtrágya univerzális 5kg",
        price: 6990,
        category: "Gazdabolt",
        sku: "MT-010",
        barcode: "5998800002015",
        image: "",
        vat: 27,
        stock: 30,
        minStock: 10,
        isVariant: false,
        parentId: null,
        variantType: "",
        variantValue: "",
        wholeSalePrice: 5990,
        retailPrice: 6990,
        salePrice: null,
        costPrice: 4800,
        supplier: "Agrár Kft.",
        supplierCode: "AGR-MT-05",
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
    },
    {
        id: 3,
        name: "Beltéri falfesték fehér 15L",
        price: 18990,
        category: "Festék",
        sku: "FT-100",
        barcode: "5998800003012",
        image: "",
        vat: 27,
        stock: 12,
        minStock: 3,
        isVariant: false,
        parentId: null,
        variantType: "",
        variantValue: "",
        wholeSalePrice: 16990,
        retailPrice: 18990,
        salePrice: 15990,
        costPrice: 14500,
        supplier: "Színkeverő Zrt.",
        supplierCode: "SZK-BEL-15",
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
    },
    {
        id: 4,
        name: "Ecset készlet 5db",
        price: 3990,
        category: "Festék",
        sku: "EC-005",
        barcode: "5998800004019",
        image: "",
        vat: 27,
        stock: 40,
        minStock: 10,
        isVariant: false,
        parentId: null,
        variantType: "",
        variantValue: "",
        wholeSalePrice: 3490,
        retailPrice: 3990,
        salePrice: null,
        costPrice: 2500,
        supplier: "Festék Bolt Kft.",
        supplierCode: "FB-EC-005",
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
    },
    {
        id: 5,
        name: "Csavarkészlet 300db",
        price: 2490,
        category: "Barkács",
        sku: "CS-300",
        barcode: "5998800005016",
        image: "",
        vat: 27,
        stock: 50,
        minStock: 15,
        isVariant: false,
        parentId: null,
        variantType: "",
        variantValue: "",
        wholeSalePrice: 1990,
        retailPrice: 2490,
        salePrice: null,
        costPrice: 1500,
        supplier: "Vas-Bolt Zrt.",
        supplierCode: "VB-CS-300",
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
    },
    {
        id: 6,
        name: "Kalapács 500g",
        price: 3490,
        category: "Barkács",
        sku: "KL-500",
        barcode: "5998800006013",
        image: "",
        vat: 27,
        stock: 18,
        minStock: 5,
        isVariant: false,
        parentId: null,
        variantType: "",
        variantValue: "",
        wholeSalePrice: 2990,
        retailPrice: 3490,
        salePrice: null,
        costPrice: 2200,
        supplier: "Szerszám Centrum",
        supplierCode: "SC-KAL-500",
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
    },
    {
        id: 7,
        name: "Műanyag tárolódoboz 20L",
        price: 1990,
        category: "Háztartás",
        sku: "HT-020",
        barcode: "5998800007010",
        image: "",
        vat: 27,
        stock: 60,
        minStock: 20,
        isVariant: false,
        parentId: null,
        variantType: "",
        variantValue: "",
        wholeSalePrice: 1590,
        retailPrice: 1990,
        salePrice: null,
        costPrice: 1200,
        supplier: "Plasztik Ház Kft.",
        supplierCode: "PL-TAR-020",
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
    },
    {
        id: 8,
        name: "Rozsdamentes lábas 24cm",
        price: 9990,
        category: "Háztartás",
        sku: "LA-024",
        barcode: "5998800008017",
        image: "",
        vat: 27,
        stock: 8,
        minStock: 3,
        isVariant: false,
        parentId: null,
        variantType: "",
        variantValue: "",
        wholeSalePrice: 8490,
        retailPrice: 9990,
        salePrice: null,
        costPrice: 7000,
        supplier: "Konyha Király Zrt.",
        supplierCode: "KK-LAB-24",
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
    },
];

// Helper for formatting HUF currency - Global scope
const formatHuf = (val) => new Intl.NumberFormat('hu-HU', { style: 'currency', currency: 'HUF', maximumFractionDigits: 0 }).format(val || 0);

const categories = ["Gazdabolt", "Festék", "Barkács", "Háztartás", "Kertészet"];

// Migration function - extends existing products with new fields
function migrateProducts(oldProducts) {
    return oldProducts.map(product => ({
        // Keep existing
        id: product.id || Date.now() + Math.random(),
        name: product.name || "Új termék",
        price: product.price || 0,
        category: product.category || "Gazdabolt",
        sku: product.sku || generateSKU(product.category, product.id),

        // Add new fields with defaults
        barcode: product.barcode || generateBarcode(product.id),
        image: product.image || "",
        vat: product.vat || 27,

        // Inventory
        stock: product.stock !== undefined ? product.stock : 0,
        minStock: product.minStock !== undefined ? product.minStock : 5,

        // Variants
        isVariant: product.isVariant || false,
        parentId: product.parentId || null,
        variantType: product.variantType || "",
        variantValue: product.variantValue || "",

        // Pricing
        wholeSalePrice: product.wholeSalePrice || Math.round(product.price * 0.85),
        retailPrice: product.retailPrice || product.price,
        salePrice: product.salePrice || null,
        costPrice: product.costPrice || Math.round(product.price * 0.70),

        // Supplier
        supplier: product.supplier || "",
        supplierCode: product.supplierCode || "",

        // Linked Products / Relations
        linkedProducts: product.linkedProducts || [],

        // Status
        isActive: product.isActive !== undefined ? product.isActive : true,

        // Metadata
        createdAt: product.createdAt || Date.now(),
        updatedAt: Date.now()
    }));
}

// SKU Generator
function generateSKU(category, id) {
    const prefix = {
        "Gazdabolt": "GZD",
        "Festék": "FST",
        "Barkács": "BRK",
        "Háztartás": "HZT",
        "Kertészet": "KRT"
    }[category] || "PRD";

    return `${prefix}-${String(id).padStart(4, '0')}`;
}

// EAN-13 Barcode Generator
function generateBarcode(id) {
    // Hungarian company prefix: 599
    const prefix = "5998";
    // Generate unique 8-digit product code
    const productCode = String(id).padStart(4, '0') + String(Date.now()).slice(-4);

    // Calculate checksum
    const code = prefix + productCode;
    let sum = 0;
    for (let i = 0; i < code.length; i++) {
        sum += parseInt(code[i]) * (i % 2 === 0 ? 1 : 3);
    }
    const checksum = (10 - (sum % 10)) % 10;

    return code + checksum;
}

// Validation function
function validateProduct(product) {
    const errors = [];

    if (!product.name || product.name.trim().length < 2) {
        errors.push("A termék nevének legalább 2 karakter hosszúnak kell lennie");
    }

    if (!product.category) {
        errors.push("Kategória megadása kötelező");
    }

    if (product.price < 0) {
        errors.push("Az ár nem lehet negatív");
    }

    if (product.stock < 0) {
        errors.push("A készlet nem lehet negatív");
    }

    if (product.vat && ![5, 18, 27].includes(product.vat)) {
        errors.push("Az ÁFA csak 5%, 18% vagy 27% lehet");
    }

    if (product.barcode && !/^\d{13}$/.test(product.barcode)) {
        errors.push("A vonalkód 13 számjegyből kell álljon");
    }

    return {
        valid: errors.length === 0,
        errors
    };
}
