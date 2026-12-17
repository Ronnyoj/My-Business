
const PRODUCTS_KEY = "stationeryProducts";
const SALES_KEY = "stationerySales";

let products = JSON.parse(localStorage.getItem(PRODUCTS_KEY) || "[]");
let sales = JSON.parse(localStorage.getItem(SALES_KEY) || "[]");

const getElement = id => document.getElementById(id);

function saveSalesData() {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
    localStorage.setItem(SALES_KEY, JSON.stringify(sales));
}

function loadProducts() {
    products = JSON.parse(localStorage.getItem(PRODUCTS_KEY) || "[]");

    const select = getElement("saleProduct");
    if (!select) return;

    select.innerHTML = '<option value="">Select a product</option>';

    products.forEach(product => {
        const option = document.createElement("option");
        option.value = product.id;
        option.textContent = product.name;
        select.appendChild(option);
    });
}

function calculateSale() {
    const productId = getElement("saleProduct").value;
    const unit = getElement("saleUnit").value;
    const quantity = Number(getElement("saleQuantity").value);

    const product = products.find(p => String(p.id) === productId);

    if (!product || quantity <= 0) {
        getElement("saleUnitPrice").value = "";
        getElement("saleTotal").value = "";
        return;
    }

    const price = unit === "big"
        ? Number(product.sellingPriceBig)
        : Number(product.sellingPriceSmall);

    getElement("saleUnitPrice").value = price;
    getElement("saleTotal").value = (price * quantity).toFixed(2);
}

function recordSale(event) {
    event.preventDefault();

    const productId = getElement("saleProduct").value;
    const unit = getElement("saleUnit").value;
    const quantity = Number(getElement("saleQuantity").value);

    const product = products.find(p => String(p.id) === productId);

    if (!product) {
        alert("Please select a product.");
        return;
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
        alert("Enter a valid sale quantity.");
        return;
    }

    const conversionRate = Number(product.conversionRate);

    if (!Number.isFinite(conversionRate) || conversionRate <= 0) {
        alert("This product has an invalid unit conversion rate.");
        return;
    }

    const quantityInSmallUnits = unit === "big"
        ? quantity * conversionRate
        : quantity;

    const availableStock = Number(product.stockInSmallUnits) || 0;

    if (quantityInSmallUnits > availableStock) {
        alert("Insufficient stock. Available stock: " + availableStock +
            " " + product.smallUnit);
        return;
    }

    const unitPrice = unit === "big"
        ? Number(product.sellingPriceBig)
        : Number(product.sellingPriceSmall);

    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        alert("Invalid selling price.");
        return;
    }

    const total = quantity * unitPrice;

    product.stockInSmallUnits = availableStock - quantityInSmallUnits;

    const sale = {
        id: Date.now(),
        date: new Date().toISOString(),
        productId: product.id,
        productName: product.name,
        quantity,
        unit: unit === "big" ? product.bigUnit : product.smallUnit,
        quantityInSmallUnits,
        unitPrice,
        total,
        customer: getElement("saleCustomer").value.trim() || "Walk-in Customer",
        paymentMethod: getElement("paymentMethod").value
    };

    sales.unshift(sale);

    saveSalesData();

    alert("Sale recorded successfully!");

    getElement("salesForm").reset();
    getElement("saleUnitPrice").value = "";
    getElement("saleTotal").value = "";

    loadProducts();
    displaySales();
    calculateTodaySales();
}

function displaySales() {
    const table = getElement("salesTableBody");
    if (!table) return;

    table.innerHTML = "";

    sales.forEach(sale => {
        const row = document.createElement("tr");

        const date = new Date(sale.date).toLocaleDateString();

        [
            date,
            sale.productName,
            `${sale.quantity} ${sale.unit}`,
            `UGX ${Number(sale.total).toLocaleString()}`,
            sale.customer,
            sale.paymentMethod
        ].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}

function calculateTodaySales() {
    const today = new Date().toDateString();

    const total = sales
        .filter(sale => new Date(sale.date).toDateString() === today)
        .reduce((sum, sale) => sum + Number(sale.total), 0);

    const display = getElement("todaySalesTotal");

    if (display) {
        display.textContent = "UGX " + total.toLocaleString();
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadProducts();
    displaySales();
    calculateTodaySales();

    const form = getElement("salesForm");

    if (form) {
        form.addEventListener("submit", recordSale);
    }

    ["saleProduct", "saleUnit", "saleQuantity"].forEach(id => {
        const field = getElement(id);

        if (field) {
            field.addEventListener("change", calculateSale);
            field.addEventListener("input", calculateSale);
        }
    });
});
