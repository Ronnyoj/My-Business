
const PURCHASE_KEY = "stationeryPurchases";
const PRODUCT_KEY = "stationeryProducts";
const SUPPLIER_KEY = "stationerySuppliers";

let purchases = JSON.parse(localStorage.getItem(PURCHASE_KEY) || "[]");
let products = JSON.parse(localStorage.getItem(PRODUCT_KEY) || "[]");
let suppliers = JSON.parse(localStorage.getItem(SUPPLIER_KEY) || "[]");

const money = amount => new Intl.NumberFormat("en-UG", {
    style: "currency",
    currency: "UGX",
    maximumFractionDigits: 0
}).format(amount);

function savePurchases() {
    localStorage.setItem(PURCHASE_KEY, JSON.stringify(purchases));
}

function saveProducts() {
    localStorage.setItem(PRODUCT_KEY, JSON.stringify(products));
}

function getLocalDate() {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    return new Date(now.getTime() - offset * 60000)
        .toISOString().split("T")[0];
}

function getSelectedProduct() {
    const id = document.getElementById("purchaseProduct").value;
    return products.find(product => String(product.id) === id);
}

// Load suppliers and products into the form
function loadPurchaseOptions() {
    const supplierSelect = document.getElementById("purchaseSupplier");
    const productSelect = document.getElementById("purchaseProduct");

    supplierSelect.innerHTML = '<option value="">Select Supplier</option>';
    productSelect.innerHTML = '<option value="">Select Product</option>';

    suppliers.forEach(supplier => {
        const option = document.createElement("option");
        option.value = supplier.id;
        option.textContent = supplier.name;
        supplierSelect.appendChild(option);
    });

    products.forEach(product => {
        const option = document.createElement("option");
        option.value = product.id;
        option.textContent = product.name;
        productSelect.appendChild(option);
    });
}

// Load the normal buying price for the selected product and unit
function updateBuyingPrice() {
    const product = getSelectedProduct();
    const unit = document.getElementById("purchaseUnit").value;
    const priceField = document.getElementById("purchaseUnitPrice");

    if (!product) {
        priceField.value = "";
        calculatePurchaseTotal();
        return;
    }

    const price = unit === "big"
        ? product.buyingPriceBig
        : product.buyingPriceSmall;

    priceField.value = Number(price) || 0;

    calculatePurchaseTotal();
}

// Calculate purchase total
function calculatePurchaseTotal() {
    const quantity = Number(
        document.getElementById("purchaseQuantity").value
    ) || 0;

    const price = Number(
        document.getElementById("purchaseUnitPrice").value
    ) || 0;

    document.getElementById("purchaseTotal").value =
        (quantity * price).toFixed(2);
}

// Display purchase history
function displayPurchases(searchTerm = "") {
    const table = document.getElementById("purchasesTableBody");
    const term = searchTerm.toLowerCase();

    table.innerHTML = "";

    const filtered = purchases.filter(purchase =>
        [
            purchase.id,
            purchase.supplierName,
            purchase.productName,
            purchase.reference
        ].some(value => String(value || "").toLowerCase().includes(term))
    );

    if (filtered.length === 0) {
        table.innerHTML = `
            <tr><td colspan="9">No purchase records found.</td></tr>
        `;
    } else {
        filtered.slice().reverse().forEach(purchase => {
            const row = document.createElement("tr");

            const values = [
                purchase.id,
                purchase.date,
                purchase.supplierName,
                purchase.productName,
                purchase.quantity,
                purchase.unitName,
                money(purchase.unitPrice),
                money(purchase.total),
                purchase.reference || "—"
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            table.appendChild(row);
        });
    }

    updatePurchaseSummary();
}

// Update purchase summary
function updatePurchaseSummary() {
    const today = getLocalDate();

    const todayTotal = purchases
        .filter(purchase => purchase.date === today)
        .reduce((sum, purchase) => sum + Number(purchase.total), 0);

    document.getElementById("todayPurchaseTotal").textContent =
        money(todayTotal);

    document.getElementById("purchaseCount").textContent =
        purchases.length;
}

// Generate purchase number
function generatePurchaseId() {
    const highest = purchases.reduce((max, purchase) => {
        const match = String(purchase.id).match(/^PUR-(\d+)$/);
        return match ? Math.max(max, Number(match[1])) : max;
    }, 0);

    return "PUR-" + String(highest + 1).padStart(4, "0");
}

// Record a purchase and increase stock
document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("purchaseForm");
    const productSelect = document.getElementById("purchaseProduct");
    const unitSelect = document.getElementById("purchaseUnit");
    const quantityField = document.getElementById("purchaseQuantity");
    const priceField = document.getElementById("purchaseUnitPrice");

    document.getElementById("purchaseDate").value = getLocalDate();

    loadPurchaseOptions();

    productSelect.addEventListener("change", updateBuyingPrice);
    unitSelect.addEventListener("change", updateBuyingPrice);
    quantityField.addEventListener("input", calculatePurchaseTotal);
    priceField.addEventListener("input", calculatePurchaseTotal);

    form.addEventListener("submit", event => {
        event.preventDefault();

        // Refresh stored data before recording
        products = JSON.parse(localStorage.getItem(PRODUCT_KEY) || "[]");
        suppliers = JSON.parse(localStorage.getItem(SUPPLIER_KEY) || "[]");

        const supplierId = document.getElementById("purchaseSupplier").value;
        const productId = productSelect.value;
        const date = document.getElementById("purchaseDate").value;
        const unit = unitSelect.value;
        const quantity = Number(quantityField.value);
        const unitPrice = Number(priceField.value);
        const reference = document.getElementById("purchaseReference").value.trim();

        const supplier = suppliers.find(item => String(item.id) === supplierId);
        const product = products.find(item => String(item.id) === productId);

        if (!supplier || !product) {
            alert("Please select a valid supplier and product.");
            return;
        }

        if (!date || !Number.isFinite(quantity) || quantity <= 0 ||
            !Number.isFinite(unitPrice) || unitPrice < 0) {
            alert("Please enter a valid date, quantity and buying price.");
            return;
        }

        const conversionRate = Number(product.conversionRate) || 1;

        const quantityInSmallUnits = unit === "big"
            ? quantity * conversionRate
            : quantity;

        if (!Number.isFinite(quantityInSmallUnits) || quantityInSmallUnits <= 0) {
            alert("The purchase quantity or unit conversion is invalid.");
            return;
        }

        const total = quantity * unitPrice;

        const confirmed = confirm(
            `Record this purchase?\n\n` +
            `Product: ${product.name}\n` +
            `Quantity: ${quantity} ${unit === "big" ? product.bigUnit : product.smallUnit}\n` +
            `Supplier: ${supplier.name}\n` +
            `Total: ${money(total)}\n\n` +
            `This will increase your inventory.`
        );

        if (!confirmed) return;

        // Increase inventory in the smallest unit
        product.stockInSmallUnits =
            (Number(product.stockInSmallUnits) || 0) + quantityInSmallUnits;

        // Update the product's current buying price
        if (unit === "big") {
            product.buyingPriceBig = unitPrice;
        } else {
            product.buyingPriceSmall = unitPrice;
        }

        const purchase = {
            id: generatePurchaseId(),
            date,
            supplierId,
            supplierName: supplier.name,
            productId,
            productName: product.name,
            quantity,
            unit,
            unitName: unit === "big" ? product.bigUnit : product.smallUnit,
            quantityInSmallUnits,
            unitPrice,
            total,
            reference
        };

        purchases.push(purchase);

        try {
            saveProducts();
            savePurchases();
        } catch (error) {
            // Roll back the in-memory changes if storage fails
            product.stockInSmallUnits -= quantityInSmallUnits;
            purchases.pop();

            alert("The purchase could not be saved. Check your browser storage.");
            return;
        }

        alert(
            "Purchase recorded successfully!\n" +
            "Your inventory has been increased."
        );

        form.reset();
        document.getElementById("purchaseDate").value = getLocalDate();
        document.getElementById("purchaseTotal").value = "";

        loadPurchaseOptions();
        displayPurchases(
            document.getElementById("purchaseSearch").value
        );
    });

    form.addEventListener("reset", () => {
        setTimeout(() => {
            document.getElementById("purchaseTotal").value = "";
        }, 0);
    });

    document.getElementById("purchaseSearch").addEventListener("input", event => {
        displayPurchases(event.target.value);
    });

    displayPurchases();
});
