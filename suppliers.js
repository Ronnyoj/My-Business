
const SUPPLIER_KEY = "stationerySuppliers";

let suppliers = JSON.parse(
    localStorage.getItem(SUPPLIER_KEY) || "[]"
);

let editingSupplierId = null;

// Save suppliers to browser storage
function saveSuppliers() {
    localStorage.setItem(SUPPLIER_KEY, JSON.stringify(suppliers));
}

// Reset the form heading and editing state
function resetSupplierForm() {
    editingSupplierId = null;

    document.getElementById("formHeading").textContent =
        "Register New Supplier";

    document.getElementById("supplierSaveButton").textContent =
        "Register Supplier";
}

// Display suppliers
function displaySuppliers(searchTerm = "") {
    const table = document.getElementById("suppliersTableBody");
    table.innerHTML = "";

    const term = searchTerm.toLowerCase();

    const filteredSuppliers = suppliers.filter(supplier =>
        supplier.name.toLowerCase().includes(term) ||
        supplier.phone.toLowerCase().includes(term)
    );

    if (filteredSuppliers.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6">No suppliers found.</td>
            </tr>
        `;
        return;
    }

    filteredSuppliers.forEach(supplier => {
        const row = document.createElement("tr");

        [
            supplier.id,
            supplier.name,
            supplier.phone,
            supplier.email || "—",
            supplier.address || "—"
        ].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () =>
            editSupplier(supplier.id)
        );

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.addEventListener("click", () =>
            deleteSupplier(supplier.id)
        );

        actionCell.appendChild(editButton);
        actionCell.appendChild(deleteButton);

        row.appendChild(actionCell);
        table.appendChild(row);
    });
}

// Edit supplier
function editSupplier(id) {
    const supplier = suppliers.find(item => item.id === id);

    if (!supplier) return;

    editingSupplierId = id;

    document.getElementById("supplierName").value = supplier.name;
    document.getElementById("supplierPhone").value = supplier.phone;
    document.getElementById("supplierEmail").value = supplier.email;
    document.getElementById("supplierAddress").value = supplier.address;

    document.getElementById("formHeading").textContent =
        "Edit Supplier";

    document.getElementById("supplierSaveButton").textContent =
        "Update Supplier";

    window.scrollTo({ top: 0, behavior: "smooth" });
}

// Delete supplier
function deleteSupplier(id) {
    const supplier = suppliers.find(item => item.id === id);

    if (!supplier) return;

    if (!confirm(`Delete supplier ${supplier.name}?`)) return;

    suppliers = suppliers.filter(item => item.id !== id);

    saveSuppliers();

    displaySuppliers(
        document.getElementById("supplierSearch").value
    );

    if (editingSupplierId === id) {
        document.getElementById("supplierForm").reset();
        resetSupplierForm();
    }
}

// Register and update suppliers
document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("supplierForm");
    const search = document.getElementById("supplierSearch");

    form.addEventListener("submit", event => {
        event.preventDefault();

        const name = document.getElementById("supplierName").value.trim();
        const phone = document.getElementById("supplierPhone").value.trim();
        const email = document.getElementById("supplierEmail").value.trim();
        const address = document.getElementById("supplierAddress").value.trim();

        if (!name || !phone) {
            alert("Supplier name and telephone number are required.");
            return;
        }

        const duplicate = suppliers.find(supplier =>
            supplier.phone === phone &&
            supplier.id !== editingSupplierId
        );

        if (duplicate) {
            alert("This telephone number is already registered.");
            return;
        }

        if (editingSupplierId !== null) {

            const supplier = suppliers.find(
                item => item.id === editingSupplierId
            );

            if (!supplier) return;

            supplier.name = name;
            supplier.phone = phone;
            supplier.email = email;
            supplier.address = address;

            alert("Supplier updated successfully!");

        } else {

            const nextNumber = suppliers.reduce((max, supplier) => {
                const match = String(supplier.id).match(/^SUP-(\d+)$/);

                return match
                    ? Math.max(max, Number(match[1]))
                    : max;
            }, 0) + 1;

            suppliers.push({
                id: "SUP-" + String(nextNumber).padStart(4, "0"),
                name,
                phone,
                email,
                address
            });

            alert("Supplier registered successfully!");
        }

        saveSuppliers();
        displaySuppliers();

        form.reset();
        resetSupplierForm();
    });

    form.addEventListener("reset", () => {
        resetSupplierForm();
    });

    search.addEventListener("input", () => {
        displaySuppliers(search.value);
    });

    displaySuppliers();
});
