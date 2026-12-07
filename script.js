

// DOM ELEMENTS
const form = document.getElementById("transactionForm");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const transactionList = document.getElementById("transactionList");
const filterType = document.getElementById("filterType");
const filterMonth = document.getElementById("filterMonth");

const submitButton = document.getElementById("submitButton");
const cancelEditButton = document.getElementById("cancelEdit");
const formHeading = document.getElementById("formHeading");
const formMessage = document.getElementById("formMessage");

// CATEGORY OPTIONS
const categories = {
    income: ["Salary", "Freelance", "Business", "Gift", "Other"],
    expense: ["Food", "Travel", "Shopping", "Bills", "Education", "Other"]
};

// APPLICATION DATA
let transactions = loadTransactions();
let editingId = null;

let incomeExpenseChart = null;
let categoryChart = null;


function getToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatMoney(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

function formatDate(date) {
    return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}


function loadTransactions() {
    try {
        const saved = JSON.parse(localStorage.getItem("transactions"));

        if (!Array.isArray(saved)) {
            return [];
        }

        return saved.filter(item =>
            item &&
            typeof item.description === "string" &&
            Number.isFinite(Number(item.amount)) &&
            Number(item.amount) > 0 &&
            ["income", "expense"].includes(item.type) &&
            typeof item.date === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(item.date)
        ).map(item => ({
            ...item,
            amount: Number(item.amount),
            category: item.category || "Uncategorized"
        }));
    } catch (error) {
        console.error("Unable to load transactions:", error);
        return [];
    }
}

function saveTransactions() {
    try {
        localStorage.setItem("transactions", JSON.stringify(transactions));
        return true;
    } catch (error) {
        console.error("Unable to save transactions:", error);
        showMessage("Unable to save data in this browser.", "error");
        return false;
    }
}


function showMessage(message, type) {
    formMessage.textContent = message;
    formMessage.className = `form-message ${type}`;
}

function clearMessage() {
    formMessage.textContent = "";
    formMessage.className = "form-message";
}


function updateCategories(selectedCategory = "") {
    categoryInput.innerHTML = "";

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select category";
    categoryInput.appendChild(defaultOption);

    const selectedType = typeInput.value;
    const availableCategories = categories[selectedType] || [];

    availableCategories.forEach(category => {
        const option = document.createElement("option");

        option.value = category;
        option.textContent = category;

        categoryInput.appendChild(option);
    });

    categoryInput.value = selectedCategory;
}

typeInput.addEventListener("change", function () {
    updateCategories();
});



form.addEventListener("submit", function (event) {
    event.preventDefault();
    clearMessage();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value || "Uncategorized";
    const date = dateInput.value;

    if (!description || description.length > 80) {
        showMessage("Enter a valid description.", "error");
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        showMessage("Enter an amount greater than zero.", "error");
        return;
    }

    if (!type || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        showMessage("Please complete all required fields.", "error");
        return;
    }

    const transaction = {
        id: editingId || (
            Date.now().toString() + Math.random().toString(16).slice(2)
        ),
        description,
        amount,
        type,
        category,
        date
    };

    if (editingId) {
        transactions = transactions.map(item =>
            item.id === editingId ? transaction : item
        );

        showMessage("Transaction updated successfully.", "success");
    } else {
        transactions.push(transaction);

        showMessage("Transaction added successfully.", "success");
    }

    if (!saveTransactions()) {
        return;
    }

    resetForm();
    refreshDashboard();
});



function resetForm() {
    form.reset();

    editingId = null;

    updateCategories();

    formHeading.textContent = "New Transaction";
    submitButton.textContent = "+ Add Transaction";
    cancelEditButton.hidden = true;

    dateInput.value = getToday();
}



function editTransaction(id) {
    const item = transactions.find(transaction => transaction.id === id);

    if (!item) {
        return;
    }

    editingId = id;

    descriptionInput.value = item.description;
    amountInput.value = item.amount;
    typeInput.value = item.type;

    updateCategories(
        item.category === "Uncategorized" ? "" : item.category
    );

    dateInput.value = item.date;

    formHeading.textContent = "Edit Transaction";
    submitButton.textContent = "Save Changes";
    cancelEditButton.hidden = false;

    clearMessage();

    document.querySelector(".form-panel").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}



cancelEditButton.addEventListener("click", function () {
    resetForm();
    showMessage("Editing cancelled.", "success");
});



function deleteTransaction(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) {
        return;
    }

    transactions = transactions.filter(item => item.id !== id);

    if (editingId === id) {
        resetForm();
    }

    if (!saveTransactions()) {
        return;
    }

    showMessage("Transaction deleted.", "success");
    refreshDashboard();
}



function displayTransactions() {
    transactionList.innerHTML = "";

    const selectedType = filterType.value;
    const selectedMonth = filterMonth.value;

    const filteredTransactions = transactions
        .filter(item => {
            const matchesType =
                selectedType === "all" || item.type === selectedType;

            const matchesMonth =
                !selectedMonth || item.date.startsWith(selectedMonth);

            return matchesType && matchesMonth;
        })
        .sort((a, b) => {
            return b.date.localeCompare(a.date);
        });

    if (filteredTransactions.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";

        const symbol = document.createElement("span");
        symbol.textContent = "↔";

        const heading = document.createElement("h3");
        heading.textContent = "No transactions found";

        const paragraph = document.createElement("p");
        paragraph.textContent = "Try changing your filters or add a transaction.";

        empty.append(symbol, heading, paragraph);
        transactionList.appendChild(empty);

        return;
    }

    filteredTransactions.forEach(item => {
        const card = document.createElement("div");
        card.className = `transaction-item ${item.type}`;

        const symbol = document.createElement("div");
        symbol.className = "transaction-symbol";
        symbol.textContent = item.type === "income" ? "↗" : "↘";

        const details = document.createElement("div");
        details.className = "transaction-details";

        const name = document.createElement("strong");
        name.textContent = item.description;

        const info = document.createElement("small");
        info.textContent =
            `${item.category} · ${formatDate(item.date)}`;

        details.append(name, info);

        const amount = document.createElement("strong");
        amount.className = "transaction-amount";

        amount.textContent =
            `${item.type === "income" ? "+" : "−"}${formatMoney(item.amount)}`;

        const actions = document.createElement("div");
        actions.className = "transaction-actions";

        const editButton = document.createElement("button");
        editButton.className = "action-button";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", function () {
            editTransaction(item.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "action-button delete-button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", function () {
            deleteTransaction(item.id);
        });

        actions.append(editButton, deleteButton);

        card.append(symbol, details, amount, actions);

        transactionList.appendChild(card);
    });
}



function updateSummary() {
    const totalIncome = transactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + item.amount, 0);

    const totalExpenses = transactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + item.amount, 0);

    const balance = totalIncome - totalExpenses;

    document.getElementById("income").textContent =
        formatMoney(totalIncome);

    document.getElementById("expenses").textContent =
        formatMoney(totalExpenses);

    document.getElementById("balance").textContent =
        formatMoney(balance);
}



function updateAnalytics() {
    if (typeof Chart === "undefined") {
        console.warn("Chart.js could not be loaded.");
        return;
    }

    updateMonthlyChart();
    updateCategoryChart();
}



function updateMonthlyChart() {
    const months = [];
    const today = new Date();

    for (let i = 5; i >= 0; i--) {
        const date = new Date(
            today.getFullYear(),
            today.getMonth() - i,
            1
        );

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");

        months.push({
            key: `${year}-${month}`,
            label: date.toLocaleDateString("en-IN", {
                month: "short",
                year: "2-digit"
            })
        });
    }

    const incomeData = months.map(month =>
        transactions
            .filter(item =>
                item.type === "income" &&
                item.date.startsWith(month.key)
            )
            .reduce((sum, item) => sum + item.amount, 0)
    );

    const expenseData = months.map(month =>
        transactions
            .filter(item =>
                item.type === "expense" &&
                item.date.startsWith(month.key)
            )
            .reduce((sum, item) => sum + item.amount, 0)
    );

    const canvas = document.getElementById("incomeExpenseChart");

    if (incomeExpenseChart) {
        incomeExpenseChart.destroy();
    }

    incomeExpenseChart = new Chart(canvas, {
        type: "bar",

        data: {
            labels: months.map(month => month.label),

            datasets: [
                {
                    label: "Income",
                    data: incomeData,
                    backgroundColor: "#8C75A7",
                    borderRadius: 6,
                    maxBarThickness: 35
                },
                {
                    label: "Expenses",
                    data: expenseData,
                    backgroundColor: "#D9A49B",
                    borderRadius: 6,
                    maxBarThickness: 35
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        usePointStyle: true,
                        padding: 18,
                        font: {
                            family: "DM Sans",
                            size: 11
                        }
                    }
                },

                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return `${context.dataset.label}: ${
                                formatMoney(context.raw)
                            }`;
                        }
                    }
                }
            },

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function (value) {
                            return "₹" + value.toLocaleString("en-IN");
                        }
                    },
                    grid: {
                        color: "#F0ECF2"
                    }
                },

                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}



function updateCategoryChart() {
    const today = new Date();

    const currentMonth =
        `${today.getFullYear()}-${String(
            today.getMonth() + 1
        ).padStart(2, "0")}`;

    const categoryTotals = {};

    transactions
        .filter(item =>
            item.type === "expense" &&
            item.date.startsWith(currentMonth)
        )
        .forEach(item => {
            categoryTotals[item.category] =
                (categoryTotals[item.category] || 0) + item.amount;
        });

    const labels = Object.keys(categoryTotals);
    const values = Object.values(categoryTotals);

    const canvas = document.getElementById("categoryChart");
    const emptyMessage = document.getElementById("categoryEmpty");

    if (categoryChart) {
        categoryChart.destroy();
        categoryChart = null;
    }

    if (labels.length === 0) {
        canvas.style.display = "none";
        emptyMessage.style.display = "block";
        return;
    }

    canvas.style.display = "block";
    emptyMessage.style.display = "none";

    categoryChart = new Chart(canvas, {
        type: "doughnut",

        data: {
            labels: labels,

            datasets: [{
                data: values,

                backgroundColor: [
                    "#705B87",
                    "#A58DBD",
                    "#D9A49B",
                    "#8EAD96",
                    "#D8C18B",
                    "#9BAFC6",
                    "#B6A0A9"
                ],

                borderWidth: 0,
                hoverOffset: 7
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "67%",

            plugins: {
                legend: {
                    position: "bottom",

                    labels: {
                        usePointStyle: true,
                        padding: 14,
                        font: {
                            family: "DM Sans",
                            size: 11
                        }
                    }
                },

                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return `${context.label}: ${
                                formatMoney(context.raw)
                            }`;
                        }
                    }
                }
            }
        }
    });
}

filterType.addEventListener("change", displayTransactions);
filterMonth.addEventListener("change", displayTransactions);


function refreshDashboard() {
    displayTransactions();
    updateSummary();
    updateAnalytics();
}

dateInput.value = getToday();

updateCategories();
refreshDashboard();
