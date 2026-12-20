
let form = document.querySelector("form");
let description = document.getElementById("description");
let amount = document.getElementById("amount");
let type = document.getElementById("type");
let category = document.getElementById("category");
let date = document.getElementById("date");
date.value = new Date().toISOString().split("T")[0];
let transactionList = document.getElementById("transactionList");
let totalIncome = document.getElementById("totalIncome");
let totalExpenses = document.getElementById("totalExpenses");
let balance = document.getElementById("balance");
let exportBtn = document.getElementById("exportBtn");
let convertBtn = document.getElementById("convertBtn");
let fromCurrency = document.getElementById("fromCurrency");
let toCurrency = document.getElementById("toCurrency");
let convertAmount = document.getElementById("convertAmount");
let filterType = document.getElementById("filterType");
let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
let editingId = null;
function saveTransactions() {
    localStorage.setItem("transactions", JSON.stringify(transactions));
}
form.addEventListener("submit", function(e) {
    e.preventDefault();

    let newDescription = description.value.trim();
    let newAmount = Number(amount.value);
    let newType = type.value;
    let newCategory = category.value;
    let newDate = date.value;

    if (
        newDescription === "" ||
        amount.value === "" ||
        newType === "" ||
        newCategory === "" ||
        newDate === ""
    ) {
        alert("Please fill all the fields!");
        return;
    }

    if (!Number.isFinite(newAmount) || newAmount <= 0) {
        alert("Please enter a valid positive amount!");
        return;
    }

    if (editingId !== null) {

        let transaction = transactions.find(function(item) {
            return item.id === editingId;
        });

        transaction.description = newDescription;
        transaction.amount = newAmount;
        transaction.type = newType;
        transaction.category = newCategory;
        transaction.date = newDate;

        editingId = null;

        alert("Transaction updated successfully!");

    } else {

        let transaction = {
            id: Date.now(),
            description: newDescription,
            amount: newAmount,
            type: newType,
            category: newCategory,
            date: newDate
        };

        transactions.push(transaction);

        alert("Transaction added successfully!");
    }

    saveTransactions();
    displayTransactions();
    updateSummary();
    updateChart();
    form.reset();
    date.value = new Date().toISOString().split("T")[0];
});
function displayTransactions() {
    transactionList.innerHTML = "";

    let selectedType = filterType.value;

    let filteredTransactions = transactions.filter(function(transaction) {
        if (selectedType === "all") {
            return true;
        }

        return transaction.type === selectedType;
    });
    filteredTransactions.forEach(function(transaction) {

    let row = document.createElement("tr");

    let descCell = document.createElement("td");
    descCell.textContent = transaction.description;

    let typeCell = document.createElement("td");
    typeCell.textContent = transaction.type;

    let categoryCell = document.createElement("td");
    categoryCell.textContent = transaction.category;

    let dateCell = document.createElement("td");
    dateCell.textContent = transaction.date;

    let amountCell = document.createElement("td");
    amountCell.textContent = "₹" + transaction.amount.toFixed(2);

    let actionCell = document.createElement("td");

    let editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", function() {
        editTransaction(transaction.id);
    });

    let deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", function() {
        deleteTransaction(transaction.id);
    });

    actionCell.appendChild(editBtn);
    actionCell.appendChild(deleteBtn);

    row.appendChild(descCell);
    row.appendChild(typeCell);
    row.appendChild(categoryCell);
    row.appendChild(dateCell);
    row.appendChild(amountCell);
    row.appendChild(actionCell);

    row.style.color = transaction.type === "income" ? "green" : "red";

    transactionList.appendChild(row);
});
    
    if (filteredTransactions.length === 0) {
    transactionList.innerHTML = `
        <tr>
            <td colspan="6">No transactions found.</td>
        </tr>
    `;
    return;
}
}
function deleteTransaction(id) {
    transactions = transactions.filter(function(transaction) {
        return transaction.id !== id;
    });

    saveTransactions();
    displayTransactions();
    updateSummary();
    updateChart();
}
function updateSummary() {
    let income = 0;
    let expenses = 0;

    transactions.forEach(function(transaction) {
        if (transaction.type === "income") {
            income += transaction.amount;
        } else {
            expenses += transaction.amount;
        }
    });

    let remainingBalance = income - expenses;

    totalIncome.innerText = "₹" + income.toFixed(2);
    totalExpenses.innerText = "₹" + expenses.toFixed(2);
    balance.innerText = "₹" + remainingBalance.toFixed(2);
}
let categoryChart;

function updateChart() {
    let categoryData = {};

    transactions.forEach(function(transaction) {
        if (transaction.type === "expense") {
            if (categoryData[transaction.category]) {
                categoryData[transaction.category] += transaction.amount;
            } else {
                categoryData[transaction.category] = transaction.amount;
            }
        }
    });

    let labels = Object.keys(categoryData);
    let values = Object.values(categoryData);

    if (categoryChart) {
        categoryChart.destroy();
    }

    categoryChart = new Chart(
        document.getElementById("categoryChart"),
        {
            type: "doughnut",
            data: {
                labels: labels,
                datasets: [{
                    data: values
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        }
    );
}
exportBtn.addEventListener("click", function() {

    if (transactions.length === 0) {
        alert("No transactions available to export!");
        return;
    }

    let csv = "Description,Type,Category,Date,Amount\n";

    transactions.forEach(function(transaction) {
    let safeDescription = transaction.description.replace(/"/g, '""');

    csv += `"${safeDescription}","${transaction.type}","${transaction.category}","${transaction.date}",${transaction.amount}\n`;
    });

    let blob = new Blob([csv], { type: "text/csv" });

    let link = document.createElement("a");

    link.href = URL.createObjectURL(blob);
    link.download = "MoneyMate_Transactions.csv";

    link.click();

    URL.revokeObjectURL(link.href);
});
convertBtn.addEventListener("click", async function() {

    let value = Number(convertAmount.value);

    if (convertAmount.value === "" || !Number.isFinite(value) || value <= 0) {
        alert("Please enter a valid amount!");
        return;
    }

    let from = fromCurrency.value;
    let to = toCurrency.value;
    if (from === to) {
    alert(value + " " + from + " = " + value.toFixed(2) + " " + to);
    return;
   }

    try {
        let response = await fetch(
            `https://api.frankfurter.dev/v1/latest?base=${from}&symbols=${to}`
        );

        if (!response.ok) {
            throw new Error("Currency conversion failed");
        }

        let data = await response.json();

        let rate = data.rates[to];
        let result = value * rate;

        alert(
            value + " " + from + " = " +
            result.toFixed(2) + " " + to
        );

    } catch (error) {
        alert("Unable to convert currency. Please try again.");
    }
});
displayTransactions();
updateSummary();
updateChart();
filterType.addEventListener("change", displayTransactions);
function editTransaction(id) {

    let transaction = transactions.find(function(item) {
        return item.id === id;
    });

    editingId = id;

    description.value = transaction.description;
    amount.value = transaction.amount;
    type.value = transaction.type;
    category.value = transaction.category;
    date.value = transaction.date;

    form.scrollIntoView({ behavior: "smooth" });
}