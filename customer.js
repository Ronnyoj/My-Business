
const CUSTOMER_KEY = "stationeryCustomers";

let customers = JSON.parse(
    localStorage.getItem(CUSTOMER_KEY) || "[]"
);

let editingCustomerId = null;

// Save customers permanently in browser storage
function saveCustomers() {
    localStorage.setItem(
        CUSTOMER_KEY,
        JSON.stringify(customers)
    );
}

// Reset editing mode and form labels
function resetCustomerForm() {
    editingCustomerId = null;

    document.getElementById("formHeading").textContent =
        "Register New Customer";

    document.getElementById("customerSaveButton").textContent =
        "Register Customer";
}

// Display customers
function displayCustomers(searchTerm = "") {
    const table = document.getElementById("customersTableBody");

    table.innerHTML = "";

    const filteredCustomers = customers.filter(customer =>
        customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.phone.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (filteredCustomers.length === 0) {
        table.innerHTML =
            '<tr><td colspan="6">No customers found.</td></tr>';
        return;
    }

    filteredCustomers.forEach(customer => {
        const row = document.createElement("tr");

        const values = [
            customer.id,
            customer.name,
            customer.phone,
            customer.email || "—",
            customer.address || "—"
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
        editButton.addEventListener("click", () => {
            editCustomer(customer.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.addEventListener("click", () => {
            deleteCustomer(customer.id);
        });

        actionCell.appendChild(editButton);
        actionCell.appendChild(deleteButton);

        row.appendChild(actionCell);
        table.appendChild(row);
    });
}

// Register or update customer
function editCustomer(id) {
    const customer = customers.find(c => c.id === id);

    if (!customer) {
        alert("Customer not found.");
        return;
    }

    editingCustomerId = id;

    document.getElementById("customerName").value = customer.name;
    document.getElementById("customerPhone").value = customer.phone;
    document.getElementById("customerEmail").value = customer.email;
    document.getElementById("customerAddress").value = customer.address;

    document.getElementById("formHeading").textContent =
        "Edit Customer";

    document.getElementById("customerSaveButton").textContent =
        "Update Customer";

    window.scrollTo({ top: 0, behavior: "smooth" });
}

// Delete customer
function deleteCustomer(id) {
    const customer = customers.find(c => c.id === id);

    if (!customer) return;

    if (!confirm("Delete customer " + customer.name + "?")) {
        return;
    }

    customers = customers.filter(c => c.id !== id);

    saveCustomers();
    displayCustomers(document.getElementById("customerSearch").value);

    if (editingCustomerId === id) {
        document.getElementById("customerForm").reset();
        resetCustomerForm();
    }
}

// Initialise customer management
document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("customerForm");
    const search = document.getElementById("customerSearch");

    form.addEventListener("submit", event => {
        event.preventDefault();

        const name = document.getElementById("customerName").value.trim();
        const phone = document.getElementById("customerPhone").value.trim();
        const email = document.getElementById("customerEmail").value.trim();
        const address = document.getElementById("customerAddress").value.trim();

        if (!name || !phone) {
            alert("Customer name and telephone number are required.");
            return;
        }

        const duplicate = customers.find(customer =>
            customer.phone === phone &&
            customer.id !== editingCustomerId
        );

        if (duplicate) {
            alert("This telephone number is already registered.");
            return;
        }

        if (editingCustomerId !== null) {

            const customer = customers.find(
                c => c.id === editingCustomerId
            );

            if (!customer) return;

            customer.name = name;
            customer.phone = phone;
            customer.email = email;
            customer.address = address;

            alert("Customer updated successfully!");

        } else {

            const nextNumber = customers.reduce((max, customer) => {
                const match = String(customer.id).match(/^CUS-(\d+)$/);
                return match ? Math.max(max, Number(match[1])) : max;
            }, 0) + 1;

            customers.push({
                id: "CUS-" + String(nextNumber).padStart(4, "0"),
                name,
                phone,
                email,
                address
            });

            alert("Customer registered successfully!");
        }

        // Save before clearing the form
        saveCustomers();

        displayCustomers();

        form.reset();
        resetCustomerForm();
    });

    // Clear button resets editing mode without triggering another reset
    form.addEventListener("reset", () => {
        editingCustomerId = null;

        document.getElementById("formHeading").textContent =
            "Register New Customer";

        document.getElementById("customerSaveButton").textContent =
            "Register Customer";
    });

    search.addEventListener("input", () => {
        displayCustomers(search.value);
    });

    displayCustomers();
});
