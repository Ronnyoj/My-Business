
const PRODUCTS_KEY = "stationeryProducts";
const HISTORY_KEY = "stationeryStockHistory";

let products = JSON.parse(localStorage.getItem(PRODUCTS_KEY) || "[]");
let stockHistory = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
let editingProductId = null;

const getElement = id => document.getElementById(id);

// SAVE DATA
function saveProducts() {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
}

function saveHistory() {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(stockHistory));
}

// STOCK CALCULATIONS
function getMinimumStockInSmallUnits(product) {
    if (product.minimumStockInSmallUnits !== undefined) {
        return Number(product.minimumStockInSmallUnits) || 0;
    }

    const minimum = Number(product.minimumStock) || 0;
    const rate = Number(product.conversionRate) || 1;

    return product.minimumStockUnit === "big"
        ? minimum * rate
        : minimum;
}

function formatMoney(value) {
    return "UGX " + Number(value || 0).toLocaleString("en-UG");
}

function getStockStatus(product) {
    const stock = Number(product.stockInSmallUnits) || 0;
    const minimum = getMinimumStockInSmallUnits(product);

    return stock <= minimum ? "Low Stock" : "In Stock";
}

// PRODUCT FORMS
function showForm() {
    getElement("addProductForm").style.display = "block";
}

function hideForm() {
    getElement("addProductForm").style.display = "none";
    getElement("productEntryForm").reset();

    editingProductId = null;
    getElement("saveProductButton").textContent = "Save Product";
}

function showStockForm() {
    getElement("stockForm").style.display = "block";
    loadStockProductOptions();
}

function hideStockForm() {
    getElement("stockForm").style.display = "none";
    getElement("stockEntryForm").reset();
}

// PRODUCT ID GENERATION
function generateProductId() {
    const highest = products.reduce((max, product) => {
        const match = String(product.id).match(/^PRD-(\d+)$/);

        return match
            ? Math.max(max, Number(match[1]))
            : max;
    }, 0);

    return "PRD-" + String(highest + 1).padStart(4, "0");
}

// RECORD STOCK HISTORY
function recordStockHistory(product, movement, quantity, reason) {
    stockHistory.unshift({
        date: new Date().toISOString(),
        productName: product.name,
        movement: movement,
        quantity: quantity,
        reason: reason,
        balance: product.stockInSmallUnits
    });

    saveHistory();
}

// DISPLAY PRODUCTS
function displayProducts(searchTerm = "") {
    const table = getElement("productsTableBody");

    if (!table) return;

    table.innerHTML = "";

    const term = searchTerm.toLowerCase();

    const filtered = products.filter(product =>
        String(product.name || "").toLowerCase().includes(term) ||
        String(product.category || "").toLowerCase().includes(term)
    );

    if (filtered.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="9">No products found.</td>
            </tr>
        `;
        return;
    }

    filtered.forEach(product => {
        const row = document.createElement("tr");

        const stock = Number(product.stockInSmallUnits) || 0;
        const rate = Number(product.conversionRate) || 1;

        const bigStock = Math.floor(stock / rate);
        const smallStock = stock % rate;

        const values = [
            product.id,
            product.name,
            product.category,
            `${product.bigUnit} / ${product.smallUnit}`,
            `${formatMoney(product.buyingPriceBig)} / ${formatMoney(product.buyingPriceSmall)}`,
            `${formatMoney(product.sellingPriceBig)} / ${formatMoney(product.sellingPriceSmall)}`,
            `${bigStock} ${product.bigUnit} ${smallStock} ${product.smallUnit}`,
            getStockStatus(product)
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => editProduct(product.id));

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.addEventListener("click", () => deleteProduct(product.id));

        actionCell.appendChild(editButton);
        actionCell.appendChild(deleteButton);

        row.appendChild(actionCell);
        table.appendChild(row);
    });
}

// SEARCH PRODUCTS
function searchProducts() {
    displayProducts(getElement("searchInput").value);
}

// REGISTER OR EDIT PRODUCT
function saveProduct(event) {
    event.preventDefault();

    const name = getElement("productName").value.trim();
    const category = getElement("category").value.trim();
    const bigUnit = getElement("bigUnit").value.trim();
    const smallUnit = getElement("smallUnit").value.trim();

    const conversionRate = Number(getElement("conversionRate").value);

    const buyingPriceBig = Number(getElement("buyingPriceBig").value);
    const buyingPriceSmall = Number(getElement("buyingPriceSmall").value);

    const sellingPriceBig = Number(getElement("sellingPriceBig").value);
    const sellingPriceSmall = Number(getElement("sellingPriceSmall").value);

    const openingStock = Number(getElement("openingStock").value);
    const stockUnit = getElement("stockUnit").value;

    const minimumStock = Number(getElement("minimumStock").value);
    const minimumStockUnit = getElement("minimumStockUnit").value;

    if (!name || !category || !bigUnit || !smallUnit) {
        alert("Please complete all product details.");
        return;
    }

    if (!Number.isInteger(conversionRate) || conversionRate <= 0) {
        alert("Enter a valid conversion rate.");
        return;
    }

    if ([
        buyingPriceBig,
        buyingPriceSmall,
        sellingPriceBig,
        sellingPriceSmall,
        openingStock,
        minimumStock
    ].some(value => !Number.isFinite(value) || value < 0)) {
        alert("Please enter valid prices and stock quantities.");
        return;
    }

    if (!stockUnit || !minimumStockUnit) {
        alert("Please select the stock units.");
        return;
    }

    const openingStockInSmallUnits = stockUnit === "big"
        ? openingStock * conversionRate
        : openingStock;

    if (editingProductId !== null) {
        const product = products.find(p => p.id === editingProductId);

        if (!product) return;

        product.name = name;
        product.category = category;
        product.bigUnit = bigUnit;
        product.smallUnit = smallUnit;
        product.conversionRate = conversionRate;

        product.buyingPriceBig = buyingPriceBig;
        product.buyingPriceSmall = buyingPriceSmall;

        product.sellingPriceBig = sellingPriceBig;
        product.sellingPriceSmall = sellingPriceSmall;

        product.minimumStock = minimumStock;
        product.minimumStockUnit = minimumStockUnit;

        product.minimumStockInSmallUnits = minimumStockUnit === "big"
            ? minimumStock * conversionRate
            : minimumStock;

        alert("Product updated successfully!");

    } else {
        const product = {
            id: generateProductId(),
            name,
            category,
            bigUnit,
            smallUnit,
            conversionRate,

            buyingPriceBig,
            buyingPriceSmall,

            sellingPriceBig,
            sellingPriceSmall,

            stockInSmallUnits: openingStockInSmallUnits,

            minimumStock,
            minimumStockUnit,

            minimumStockInSmallUnits: minimumStockUnit === "big"
                ? minimumStock * conversionRate
                : minimumStock
        };

        products.push(product);

        if (openingStockInSmallUnits > 0) {
            recordStockHistory(
                product,
                "Opening Stock",
                openingStockInSmallUnits,
                "Initial product registration"
            );
        }

        alert("Product registered successfully!");
    }

    saveProducts();
    displayProducts();
    loadStockProductOptions();
    displayStockHistory();

    hideForm();
}

// EDIT PRODUCT
function editProduct(id) {
    const product = products.find(p => p.id === id);

    if (!product) return;

    editingProductId = id;

    getElement("productName").value = product.name;
    getElement("category").value = product.category;
    getElement("bigUnit").value = product.bigUnit;
    getElement("smallUnit").value = product.smallUnit;
    getElement("conversionRate").value = product.conversionRate;

    getElement("buyingPriceBig").value = product.buyingPriceBig;
    getElement("buyingPriceSmall").value = product.buyingPriceSmall;

    getElement("sellingPriceBig").value = product.sellingPriceBig;
    getElement("sellingPriceSmall").value = product.sellingPriceSmall;

    getElement("openingStock").value = 0;
    getElement("stockUnit").value = "small";

    getElement("minimumStock").value = product.minimumStock;
    getElement("minimumStockUnit").value = product.minimumStockUnit;

    getElement("saveProductButton").textContent = "Update Product";

    showForm();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// DELETE PRODUCT
function deleteProduct(id) {
    const product = products.find(p => p.id === id);

    if (!product) return;

    if (!confirm(`Delete ${product.name}?`)) return;

    products = products.filter(p => p.id !== id);

    saveProducts();
    displayProducts();
    loadStockProductOptions();

    alert("Product deleted successfully.");
}

// LOAD PRODUCTS INTO STOCK FORM
function loadStockProductOptions() {
    const select = getElement("stockProduct");

    if (!select) return;

    select.innerHTML = '<option value="">Select Product</option>';

    products.forEach(product => {
        const option = document.createElement("option");

        option.value = product.id;
        option.textContent = product.name;

        select.appendChild(option);
    });
}

// RECORD STOCK MOVEMENT
function recordStockMovement(event) {
    event.preventDefault();

    const productId = getElement("stockProduct").value;
    const movement = getElement("movementType").value;
    const quantity = Number(getElement("movementQuantity").value);
    const unit = getElement("movementUnit").value;
    const reason = getElement("movementReason").value.trim();

    const product = products.find(p => String(p.id) === productId);

    if (!product || !movement || !unit || !reason ||
        !Number.isFinite(quantity) || quantity <= 0) {
        alert("Please complete all stock movement details.");
        return;
    }

    const rate = Number(product.conversionRate) || 1;

    const quantityInSmallUnits = unit === "big"
        ? quantity * rate
        : quantity;

    const currentStock = Number(product.stockInSmallUnits) || 0;

    if (movement === "reduction" && quantityInSmallUnits > currentStock) {
        alert("Insufficient stock for this reduction.");
        return;
    }

    if (movement === "addition") {
        product.stockInSmallUnits = currentStock + quantityInSmallUnits;
    } else {
        product.stockInSmallUnits = currentStock - quantityInSmallUnits;
    }

    recordStockHistory(
        product,
        movement === "addition" ? "Stock Added" : "Stock Reduced",
        quantityInSmallUnits,
        reason
    );

    saveProducts();
    displayProducts();
    displayStockHistory();

    getElement("stockEntryForm").reset();

    alert("Stock movement recorded successfully!");
}

// DISPLAY STOCK MOVEMENT HISTORY
function displayStockHistory() {
    const table = getElement("stockHistoryTable");

    if (!table) return;

    table.innerHTML = "";

    if (!Array.isArray(stockHistory) || stockHistory.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6">No stock movements recorded.</td>
            </tr>
        `;
        return;
    }

    stockHistory.forEach(record => {
        const row = document.createElement("tr");

        const values = [
            record.date
                ? new Date(record.date).toLocaleString()
                : "Date unavailable",

            record.productName || "Unknown product",
            record.movement || "Movement unavailable",
            record.quantity ?? 0,
            record.reason || "-",
            record.balance ?? 0
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}

// MAKE FUNCTIONS AVAILABLE TO HTML
Object.assign(window, {
    showForm,
    hideForm,
    showStockForm,
    hideStockForm,
    searchProducts,
    editProduct,
    deleteProduct
});

// INITIALISE PAGE
document.addEventListener("DOMContentLoaded", () => {

    products = JSON.parse(localStorage.getItem(PRODUCTS_KEY) || "[]");
    stockHistory = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");

    const productForm = getElement("productEntryForm");

    if (productForm) {
        productForm.addEventListener("submit", saveProduct);
    }

    const stockForm = getElement("stockEntryForm");

    if (stockForm) {
        stockForm.addEventListener("submit", recordStockMovement);
    }

    displayProducts();
    loadStockProductOptions();
    displayStockHistory();
});
