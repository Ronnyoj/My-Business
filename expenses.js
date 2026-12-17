
const EXPENSES_KEY = "stationeryExpenses";

let expenses = JSON.parse(localStorage.getItem(EXPENSES_KEY) || "[]");

function saveExpenses() {
    localStorage.setItem(EXPENSES_KEY, JSON.stringify(expenses));
}

function formatUGX(amount) {
    return "UGX " + Number(amount).toLocaleString("en-UG");
}

function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function renderExpenses() {
    const table = document.getElementById("expensesTableBody");
    if (!table) return;

    table.innerHTML = "";

    if (expenses.length === 0) {
        table.innerHTML =
            '<tr><td colspan="7">No expenses recorded yet.</td></tr>';
        return;
    }

    expenses.forEach(expense => {
        const row = document.createElement("tr");

        const values = [
            expense.date,
            expense.category,
            expense.description,
            formatUGX(expense.amount),
            expense.paymentMethod,
            expense.reference || "—"
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.addEventListener("click", () => {
            deleteExpense(expense.id);
        });

        actionCell.appendChild(deleteButton);
        row.appendChild(actionCell);
        table.appendChild(row);
    });
}

function calculateTodayExpenses() {
    const today = getLocalDateString();

    const total = expenses
        .filter(expense => expense.date === today)
        .reduce((sum, expense) => sum + Number(expense.amount), 0);

    const display = document.getElementById("todayExpenseTotal");

    if (display) {
        display.textContent = formatUGX(total);
    }
}

function deleteExpense(id) {
    if (!confirm("Are you sure you want to delete this expense?")) {
        return;
    }

    expenses = expenses.filter(expense => expense.id !== id);

    saveExpenses();
    renderExpenses();
    calculateTodayExpenses();
}

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("expenseForm");
    const dateInput = document.getElementById("expenseDate");

    if (dateInput && !dateInput.value) {
        dateInput.value = getLocalDateString();
    }

    if (form) {
        form.addEventListener("submit", event => {
            event.preventDefault();

            const date = document.getElementById("expenseDate").value;
            const category = document.getElementById("expenseCategory").value;
            const description = document.getElementById("expenseDescription").value.trim();
            const amount = Number(document.getElementById("expenseAmount").value);
            const paymentMethod = document.getElementById("expensePayment").value;
            const reference = document.getElementById("expenseReference").value.trim();

            if (!date || !category || !description || !paymentMethod ||
                !Number.isFinite(amount) || amount <= 0) {
                alert("Please complete all required fields with valid information.");
                return;
            }

            const expense = {
                id: Date.now() + Math.random(),
                date,
                category,
                description,
                amount,
                paymentMethod,
                reference
            };

            expenses.unshift(expense);

            saveExpenses();
            renderExpenses();
            calculateTodayExpenses();

            form.reset();
            dateInput.value = getLocalDateString();

            alert("Expense recorded successfully!");
        });
    }

    renderExpenses();
    calculateTodayExpenses();
});
