// mock API used for testing
const API_URL = "https://jsonplaceholder.typicode.com/users";

const form = document.getElementById("contactForm");
const nameInput = document.getElementById("name");
const phoneInput = document.getElementById("phone");
const saveBtn = document.getElementById("saveBtn");
const cancelBtn = document.getElementById("cancelBtn");
const searchInput = document.getElementById("search");
const contactList = document.getElementById("contactList");
const message = document.getElementById("message");

let contacts = [];      // contacts shown on the page
let editingId = null;   // id of the contact being edited
let nextLocalId = 1000; // ids for contacts added by the user

// show a success or error message
function showMessage(text, isError = false) {
    message.textContent = text;
    message.className = isError ? "error" : "";
}

// common function for all requests
async function request(url, options) {
    const response = await fetch(url, options);

    // fetch does not throw for 404 or 500, so check it here
    if (!response.ok) {
        throw new Error("Request failed with status " + response.status);
    }
    return response.json();
}

// options for sending data (POST and PUT)
function sendOptions(method, data) {
    return {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    };
}

// view all contacts (GET)
async function loadContacts() {
    showMessage("Loading contacts...");
    saveBtn.disabled = true; // wait until the list is loaded
    try {
        const users = await request(API_URL);
        contacts = users.map(user => ({ id: user.id, name: user.name, phone: user.phone }));
        showMessage("");
        displayContacts();
    } catch (error) {
        showMessage("Could not load contacts. " + error.message, true);
    }
    saveBtn.disabled = false;
}

// show contacts that match the search box
function displayContacts() {
    const term = searchInput.value.trim().toLowerCase();
    const matches = contacts.filter(contact =>
        contact.name.toLowerCase().includes(term) || contact.phone.toLowerCase().includes(term)
    );

    contactList.innerHTML = "";

    if (matches.length === 0) {
        const li = document.createElement("li");
        li.textContent = "No contacts found";
        contactList.appendChild(li);
        return;
    }

    matches.forEach(contact => {
        const li = document.createElement("li");

        const details = document.createElement("span");
        details.textContent = contact.name + " - " + contact.phone;

        const editBtn = document.createElement("button");
        editBtn.textContent = "Edit";
        editBtn.addEventListener("click", () => startEdit(contact));

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Delete";
        deleteBtn.className = "red";
        deleteBtn.addEventListener("click", () => deleteContact(contact.id));

        const actions = document.createElement("span");
        actions.append(editBtn, deleteBtn);

        li.append(details, actions);
        contactList.appendChild(li);
    });
}

// add a new contact (POST)
async function addContact(data) {
    await request(API_URL, sendOptions("POST", data));
    // the mock API gives the same id every time, so we make our own
    contacts.unshift({ id: nextLocalId++, ...data });
}

// update a contact (PUT)
async function updateContact(id, data) {
    // contacts added by us do not exist on the mock server
    if (id < 1000) {
        await request(API_URL + "/" + id, sendOptions("PUT", data));
    }
    contacts = contacts.map(contact => contact.id === id ? { id, ...data } : contact);
}

// delete a contact (DELETE)
async function deleteContact(id) {
    if (!confirm("Delete this contact?")) {
        return;
    }
    try {
        if (id < 1000) {
            await request(API_URL + "/" + id, { method: "DELETE" });
        }
        contacts = contacts.filter(contact => contact.id !== id);
        if (editingId === id) {
            resetForm();
        }
        displayContacts();
        showMessage("Contact deleted");
    } catch (error) {
        showMessage("Could not delete contact. " + error.message, true);
    }
}

// fill the form with the contact to be edited
function startEdit(contact) {
    editingId = contact.id;
    nameInput.value = contact.name;
    phoneInput.value = contact.phone;
    saveBtn.textContent = "Update Contact";
    cancelBtn.hidden = false;
    nameInput.focus();
}

// go back to "add" mode
function resetForm() {
    editingId = null;
    form.reset();
    saveBtn.textContent = "Add Contact";
    cancelBtn.hidden = true;
}

// check user input, returns an error text or an empty string
function validate(name, phone) {
    if (name === "" || phone === "") {
        return "Please enter both name and phone number";
    }
    // digits, spaces and + - . ( ) with an optional extension like x123
    const allowed = /^[0-9+\-.() ]+( x[0-9]+)?$/;
    if (!allowed.test(phone) || phone.replace(/\D/g, "").length < 7) {
        return "Please enter a valid phone number";
    }
    return "";
}

form.addEventListener("submit", async event => {
    event.preventDefault();

    const data = { name: nameInput.value.trim(), phone: phoneInput.value.trim() };
    const problem = validate(data.name, data.phone);
    if (problem) {
        showMessage(problem, true);
        return;
    }

    saveBtn.disabled = true; // stops double clicking
    try {
        if (editingId === null) {
            await addContact(data);
            showMessage("Contact added");
        } else {
            await updateContact(editingId, data);
            showMessage("Contact updated");
        }
        resetForm();
        displayContacts();
    } catch (error) {
        showMessage("Could not save contact. " + error.message, true);
    }
    saveBtn.disabled = false;
});

cancelBtn.addEventListener("click", resetForm);
searchInput.addEventListener("input", displayContacts);

loadContacts();
