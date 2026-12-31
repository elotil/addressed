import { fetchContacts } from "../services/api.js";
import { requiredId } from "../util/dom.js";
import { confirmDiscardChanges, setCurrentContact } from "./contact-details-form.js";
/** @import { Contact } from "../types/contact.js" */
import { isContact } from "../types/contact.js";

const contactContainer = requiredId("contacts");

const addContactButton = requiredId("add-contact-button");

const searchContacts = requiredId("search-contacts", HTMLInputElement);
const sortField = requiredId("sort-field", HTMLSelectElement);
const sortOrder = requiredId("sort-order", HTMLSelectElement);

const contactsEmptyMessage = requiredId("contacts-empty-message");
const contactsCount = requiredId("contacts-count");

/**
 * @type number|null
 */
let selectedContactId = null;

export function initializeContactList() {
  addContactButton.addEventListener("click", () => {
    confirmDiscardChanges(() => setSelected(null, true));
  });

  searchContacts.addEventListener("input", () => {
    searchContactsList();
  });
  sortField.addEventListener("change", () => {
    sortContactsList();
  });
  sortOrder.addEventListener("change", () => {
    sortContactsList();
  });

  fetchContacts().then(displayContactList);
}

/**
 * 
 * @param {Contact|null} contact
 */
export function setSelected(contact, showBlankForm = true) {
  const prevSelected = selectedContactId;
  if (contact !== null && isContact(contact))
    selectedContactId = contact.id ?? null;
  else selectedContactId = null;
  setCurrentContact(contact, showBlankForm);
  if (prevSelected !== selectedContactId) {
    contactContainer.querySelectorAll(".contact button.selected-contact").forEach(button => {
      button.classList.remove("selected-contact");
    });
    if (contact?.id) {
      contactContainer.querySelector(`[data-contact-id="${contact.id}"] button`)?.classList.add("selected-contact");
    }
  }
}

/**
 * 
 * @param {Contact[]} contacts 
 */
function displayContactList(contacts) {
  contacts.forEach(contact => displayContact(contact));
  sortContactsList();
  updateCountMessage(contacts.length, contacts.length);
}

/**
 * @param {number} id
 */
export function removeContact(id) {
  const listItem = contactContainer.querySelector(`[data-contact-id="${id}"]`);
  if (!listItem) return;
  listItem.remove();
}

/**
 * Shows the appropriate contacts count message.
 * @param {number} shown the number of contacts currently being shown
 * @param {number} total the total number of contacts
 */
function updateCountMessage(shown, total) {
  if (shown < total) {
    contactsCount.textContent = `Showing ${shown} contact${shown !== 1 ? 's' : ''} of ${total}.`;
  } else {
    contactsCount.textContent = `Showing ${total} contact${total !== 1 ? 's' : ''}.`;
  }

  contactsEmptyMessage.hidden = !(total === 0);
  contactsCount.hidden = total === 0;
}

/**
 * Displays a contact in the contact list.
 * 
 * @param {Contact} contact the contact to display
 */
export function displayContact(contact) {
  console.log(`Displaying contact with id ${contact.id} (${contact.first_name} ${contact.last_name})`);
  /** @type HTMLElement|null */
  let contactElement = contactContainer.querySelector(`[data-contact-id="${contact.id}"]`);
  if (!contactElement) {
    console.log(`Adding contact ${contact.first_name} ${contact.last_name} to list.`);
    contactElement = document.createElement("div");
    contactElement.classList.add("contact");
    contactElement.dataset.contactId = String(contact.id);
    contactContainer.appendChild(contactElement);
  }

  contactElement.dataset.firstName = contact.first_name;
  contactElement.dataset.lastName = contact.last_name;
  contactElement.dataset.searchText = [
    contact.first_name,
    contact.last_name,
    ...contact.emails
  ].join(" ").toLowerCase();
  contactElement.replaceChildren();

  const nameElement = document.createElement("button");
  nameElement.textContent = `${contact.first_name} ${contact.last_name}`;
  nameElement.addEventListener("click", () => {
    confirmDiscardChanges(() => setSelected(contact));
  });
  contactElement.appendChild(nameElement);
}

/**
 * Filters the contact list based on the search field.
 */
function searchContactsList() {
  const searchText = searchContacts.value.trim().toLowerCase();

  let shown = 0;
  const contacts = contactContainer.querySelectorAll(".contact");
  contacts.forEach(contact => {
    if (!(contact instanceof HTMLElement)) return;
    contact.hidden = !(contact.dataset.searchText
      && contact.dataset.searchText.includes(searchText));
    if (!contact.hidden) shown++;
  });
  updateCountMessage(shown, contacts.length);
}

/**
 * Sorts the contact list based on the selected field and order.
 */
export function sortContactsList() {
  const contacts = [...contactContainer.querySelectorAll(".contact")];
  const field = sortField.value;
  const order = sortOrder.value;

  contacts.sort((a, b) => {
    if (!(a instanceof HTMLElement && b instanceof HTMLElement
      && a.dataset[field] && b.dataset[field])) return 0;
    const comparison = a.dataset[field].localeCompare(b.dataset[field]);
    return order === "asc" ? comparison : -comparison;
  });

  contacts.forEach(contact => {
    contactContainer.appendChild(contact);
  });
}