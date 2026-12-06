
const API_URL = "/api/users";


const userForm = document.getElementById("userForm");

const userId = document.getElementById("userId");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const phoneInput = document.getElementById("phone");
const addressInput = document.getElementById("address");

const userList = document.getElementById("userList");
const searchInput = document.getElementById("searchInput");

const totalRecords = document.getElementById("totalRecords");
const uniqueEmails = document.getElementById("uniqueEmails");
const recordCount = document.getElementById("recordCount");

const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const resetBtn = document.getElementById("resetBtn");
const formTitle = document.getElementById("formTitle");

let editingId = null;
let searchTimer = null;


async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Request failed");
    }

    return data;
}


function showMessage(messageText, type = "success") {
    let messageBox = document.getElementById("message");

    if (!messageBox) {
        messageBox = document.createElement("div");
        messageBox.id = "message";
        messageBox.className = "toast-message";
        document.body.appendChild(messageBox);
    }

    messageBox.textContent = messageText;
    messageBox.className = `toast-message ${type}`;

    setTimeout(() => {
        messageBox.classList.add("d-none");
    }, 3000);
}

function resetForm() {
    userForm.reset();

    editingId = null;
    userId.value = "";

    formTitle.textContent = "Create New Record";
    submitBtn.innerHTML = 'Save Record <span>→</span>';

    cancelBtn.hidden = true;
}

cancelBtn.addEventListener("click", () => {
    resetForm();
});


userForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const userData = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        phone: phoneInput.value.trim(),
        address: addressInput.value.trim()
    };

    if (
        !userData.name ||
        !userData.email ||
        !userData.phone ||
        !userData.address
    ) {
        showMessage("Please fill in all fields.", "danger");
        return;
    }

    try {
        submitBtn.disabled = true;

        if (editingId !== null) {

            await apiRequest(`${API_URL}/${editingId}`, {
                method: "PUT",
                body: JSON.stringify(userData)
            });

            showMessage("Record updated successfully!");

        } else {

            await apiRequest(API_URL, {
                method: "POST",
                body: JSON.stringify(userData)
            });

            showMessage("Record saved successfully!");
        }

        resetForm();

        await loadUsers(searchInput.value.trim());
        await loadStats();

    } catch (error) {
        console.error(error);
        showMessage(error.message, "danger");

    } finally {
        submitBtn.disabled = false;
    }
});


async function loadUsers(search = "") {
    try {
        const users = await apiRequest(
            `${API_URL}?search=${encodeURIComponent(search)}`
        );

        userList.replaceChildren();

        recordCount.textContent = users.length;

        if (users.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 7;
            cell.className = "empty-state";
            cell.textContent = "No records found.";

            row.appendChild(cell);
            userList.appendChild(row);

            return;
        }

        users.forEach((user) => {

            const row = document.createElement("tr");

            // ID
            addCell(row, user.id);

            // Name
            addCell(row, user.name);

            // Email
            addCell(row, user.email);

            // Phone
            addCell(row, user.phone || "-");

            // Address
            addCell(row, user.address || "-");

            // Date
            const dateCell = document.createElement("td");

            if (user.created_at) {
                const date = new Date(
                    user.created_at.replace(" ", "T") + "Z"
                );

                dateCell.textContent = isNaN(date.getTime())
                    ? user.created_at
                    : date.toLocaleDateString();
            } else {
                dateCell.textContent = "-";
            }

            row.appendChild(dateCell);

            
            const actionCell = document.createElement("td");

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";
            editButton.className = "btn btn-sm btn-primary me-2";

            editButton.addEventListener("click", () => {
                editUser(user);
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";
            deleteButton.className = "btn btn-sm btn-danger";

            deleteButton.addEventListener("click", () => {
                deleteUser(user.id);
            });

            actionCell.appendChild(editButton);
            actionCell.appendChild(deleteButton);

            row.appendChild(actionCell);

            userList.appendChild(row);
        });

    } catch (error) {
        console.error("Loading records error:", error);

        userList.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    Unable to load records. Check your server.
                </td>
            </tr>
        `;

        showMessage(error.message, "danger");
    }
}

// Create table cell safely
function addCell(row, value) {
    const cell = document.createElement("td");
    cell.textContent = value;
    row.appendChild(cell);
}

// Edit Record
function editUser(user) {
    editingId = user.id;

    userId.value = user.id;
    nameInput.value = user.name;
    emailInput.value = user.email;
    phoneInput.value = user.phone || "";
    addressInput.value = user.address || "";

    formTitle.textContent = "Update Record";
    submitBtn.innerHTML = 'Update Record <span>→</span>';

    cancelBtn.hidden = false;

    document.getElementById("registration").scrollIntoView({
        behavior: "smooth"
    });
}


async function deleteUser(id) {
    const confirmDelete = confirm(
        "Are you sure you want to delete this record?"
    );

    if (!confirmDelete) return;

    try {
        await apiRequest(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        showMessage("Record deleted successfully!");

        if (editingId === id) {
            resetForm();
        }

        await loadUsers(searchInput.value.trim());
        await loadStats();

    } catch (error) {
        console.error(error);
        showMessage(error.message, "danger");
    }
}


searchInput.addEventListener("input", function () {
    clearTimeout(searchTimer);

    searchTimer = setTimeout(() => {
        loadUsers(searchInput.value.trim());
    }, 300);
});


async function loadStats() {
    try {
        const users = await apiRequest(API_URL);

        // Total records
        totalRecords.textContent = users.length;

        // Unique emails
        const emailSet = new Set(
            users.map(user => user.email.toLowerCase())
        );

        uniqueEmails.textContent = emailSet.size;

    } catch (error) {
        console.error("Statistics error:", error);
    }
}


resetBtn.addEventListener("click", () => {
    setTimeout(() => {
        if (editingId !== null) {
            resetForm();
        }
    }, 0);
});




document.addEventListener("DOMContentLoaded", async () => {
    await loadUsers();
    await loadStats();

    console.log("DataFlow Dashboard Loaded Successfully!");
});
