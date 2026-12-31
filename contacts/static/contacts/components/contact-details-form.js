import { fetchEditContact, fetchDeleteContact } from "../services/api.js";
/** @import {Contact, ContactError} from "../types/contact.js" */
import { isContact } from "../types/contact.js";
import { requiredId } from "../util/dom.js";
import * as ContactList from "./contact-list.js";

const contactForm = requiredId("contact-form", HTMLFormElement);

const firstNameField = requiredId("first-name", HTMLInputElement);
const lastNameField = requiredId("last-name", HTMLInputElement)
const emailFields = requiredId("email-fields");
const addEmailButton = requiredId("add-email-button");

const deleteContactButton = requiredId("delete-contact-button");
const saveButton = requiredId("save-button");
const cancelButton = requiredId("cancel-button");

const firstNameError = requiredId("first-name-error");
const lastNameError = requiredId("last-name-error");
const emailError = requiredId("email-error");
const emailDuplicate = requiredId("email-duplicate");

const deleteDialog = requiredId("delete-dialog", HTMLDialogElement);
const confirmDeleteButton = requiredId("confirm-delete-button");
const cancelDeleteButton = requiredId("cancel-delete-button");

const discardDialog = requiredId("discard-dialog", HTMLDialogElement);
const confirmDiscardButton = requiredId("confirm-discard-button");
const cancelDiscardButton = requiredId("cancel-discard-button");

/**
 * @type {Contact|null}
 */
let currentContact = null;
/**
 * @type {boolean}
 */
let unsavedChanges = false;
/**
 * @type {(function():void)|null}
 */
let pendingAction = null;

export function initializeContactDetailsForm() {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    submitContactForm();
  });
  contactForm.addEventListener("input", () => {
    setUnsavedChanges(true);
  });

  addEmailButton.addEventListener("click", () => {
    setUnsavedChanges(true);
    addEmailField().focus();
  });

  cancelButton.addEventListener("click", () => {
    if (unsavedChanges) {
      setCurrentContact(currentContact);
    } else {
      ContactList.setSelected(null, false);
    }
  });
  deleteContactButton.addEventListener("click", () => {
    deleteDialog.showModal();
  });

  confirmDeleteButton.addEventListener("click", () => {
    deleteContact();
  });
  cancelDeleteButton.addEventListener("click", () => {
    deleteDialog.close();
  });

  confirmDiscardButton.addEventListener("click", () => {
    setUnsavedChanges(false);
    discardDialog.close();

    if (pendingAction) {
      pendingAction();
      pendingAction = null;
    }
  });
  cancelDiscardButton.addEventListener("click", () => {
    discardDialog.close();
    pendingAction = null;
  });
}

/**
 * 
 * @param {Contact|null} contact 
 * @param {boolean} showBlank true if we should show the empty contact form if contact is null
 * @returns {void}
 */
export function setCurrentContact(contact, showBlank = true) {
  if (contact !== null && isContact(contact))
    currentContact = contact;
  else currentContact = null;
  if (currentContact || showBlank) showContactForm();
  else hideContactForm();
}

/**
 * Submits the contact form to the API.
 */
function submitContactForm() {
  const contact = buildContactFromForm();

  clearErrors();
  if (!contact || !validateContact(contact)) return;

  fetchEditContact(currentContact?.id, contact).then((contact) => {
    setUnsavedChanges(false);
    ContactList.displayContact(contact);
    ContactList.sortContactsList();
    ContactList.setSelected(contact);
  }, displayContactErrors);
}

/**
 * Builds a contact structure from the content of the form.
 * 
 * @returns {Contact|null} the contact represented by the form
 */
function buildContactFromForm() {
  const formData = new FormData(contactForm);
  if (!formData) return null;
  return {
    id: currentContact?.id,
    first_name: formData.get("first_name")?.toString().trim() ?? "",
    last_name: formData.get("last_name")?.toString().trim() ?? "",
    emails: Array.from(emailFields.querySelectorAll(".email"))
      .map(emailElement => {
        // TODO update this after fixing email form inconsistency
        const email = emailElement.querySelector("input, span");
        if (email === null) throw new Error("Missing email field.");
        return (email instanceof HTMLInputElement ? email.value : email.textContent).trim();
      }).filter(email => email.length > 0)
  };
}

/**
 * Displays validation errors returned by an API call.
 * 
 * @param {ContactError} data the error data
 */
function displayContactErrors(data) {
  if (data.first_name) {
    firstNameError.hidden = false;
  }

  if (data.last_name) {
    lastNameError.hidden = false;
  }

  if (data.emails) {
    const emailElements = emailFields.querySelectorAll(".email");
    for (let [index, errors] of Object.entries(data.emails)) {
      const emailElement = emailElements[Number(index)];
      if (!emailElement) throw new Error(`Missing email field at index ${index}.`);

      const errorElement = emailElement.querySelector(".email-error");
      if (!errorElement || !(errorElement instanceof HTMLElement))
        throw new Error(`Missing error element for email at index ${index}.`);
      if (errors.length > 0) {
        errorElement.textContent = errors[0];
        errorElement.hidden = false;
      }
    }
  }
}

/**
 * Shows the contact form, optionally pre-filling it with the current contact.
 */
function showContactForm() {
  clearErrors();
  setUnsavedChanges(false);
  contactForm.hidden = false;

  if (currentContact) {
    deleteContactButton.classList.remove("hidden-button");

    firstNameField.value = currentContact.first_name;
    lastNameField.value = currentContact.last_name;

    emailFields.replaceChildren();
    if (currentContact.emails.length > 0) {
      for (const email of currentContact.emails) {
        addEmailField(email);
      }
    } else {
      addEmailField();
    }
  } else {
    deleteContactButton.classList.add("hidden-button");
    contactForm.reset();
    emailFields.replaceChildren();
    addEmailField();
  }
}

/**
 * Hides and clears the contact form.
 */
function hideContactForm() {
  contactForm.hidden = true;
  contactForm.reset();
  setUnsavedChanges(false);
}

/**
 * Clears all error messages from the page.
 */
function clearErrors() {
  firstNameError.hidden = true;
  lastNameError.hidden = true;
  emailError.hidden = true;
  emailDuplicate.hidden = true;

  emailFields.querySelectorAll(".email-error").forEach(errorElement => {
    if (!(errorElement instanceof HTMLElement)) return;
    errorElement.hidden = true;
    errorElement.textContent = "";
  });
}

/**
 * Deletes the contact we are currently editing.
 */
function deleteContact() {
  if (!currentContact || !currentContact.id) {
    throw new Error("No contact selected.");
  }
  const id = currentContact.id;
  fetchDeleteContact(id).then(response => {
    if (!response.ok) {
      throw new Error(`Could not delete contact with id ${id}.`);
    }
    ContactList.removeContact(id);
    ContactList.setSelected(null, false);
    deleteDialog.close();
  });
}

/**
 * Either executes the action if no changes have been made, or queues it and displays
 * a confirmation dialog.
 * 
 * @param {function(): void} action the action to be executed or queued
 */
export function confirmDiscardChanges(action) {
  if (!unsavedChanges) {
    action();
    return;
  }

  pendingAction = action;
  discardDialog.showModal();
}

/**
 * Sets whether the form has unsaved changes and updates the form buttons.
 * 
 * @param {boolean} value whether there are unsaved changes
 */
function setUnsavedChanges(value) {
  unsavedChanges = value;
  saveButton.hidden = !value;
  cancelButton.textContent = value || !currentContact ? "Cancel" : "Close";
}

/**
 * Checks if the contact's data is valid. Displays appropriate error messages.
 * 
 * @param {Contact} contact the contact to validate
 * @returns {boolean} whether the contact is valid
 */
function validateContact(contact) {
  let isValid = true;
  if (contact.first_name.length === 0) {
    firstNameError.hidden = false;
    isValid = false;
  }
  if (contact.last_name.length === 0) {
    lastNameError.hidden = false;
    isValid = false;
  }
  if (contact.emails.length === 0) {
    emailError.hidden = false;
    isValid = false;
  }

  const emailSet = new Set(contact.emails.map(email => email.trim().toLowerCase()));
  if (emailSet.size !== contact.emails.length) {
    emailDuplicate.hidden = false;
    isValid = false;
  }

  return isValid;
}

/**
 * Adds an email field to the form, optionally pre-filled.
 * 
 * @param {string} emailAddress an existing email address, or null to create an empty field
 */
function addEmailField(emailAddress = "") {
  const emailElement = document.createElement("div");
  emailElement.classList.add("email");

  const newEmail = document.createElement("input");
  emailElement.appendChild(newEmail);

  const errorElement = document.createElement("div");
  errorElement.classList.add("email-error");
  errorElement.hidden = true;
  emailElement.appendChild(errorElement);

  if (emailAddress) {
    newEmail.value = emailAddress;
    newEmail.classList.add("saved-email");
    newEmail.addEventListener("input", () => {
      newEmail.classList.remove("saved-email");
    });
  } else {
    newEmail.name = "email";
    newEmail.type = "email";
    newEmail.placeholder = "Enter email address";
  }

  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.textContent = "-";
  removeButton.classList.add("delete-email-button");
  removeButton.setAttribute("aria-label", "Delete email");
  removeButton.addEventListener("mousedown", (event) => {
    event.preventDefault();
  });
  removeButton.addEventListener("click", () => {
    if (emailFields.querySelectorAll('.email').length > 1) {
      emailElement.remove();
    } else {
      emailError.hidden = false;
    }
    setUnsavedChanges(true);
  });
  emailElement.appendChild(removeButton);

  emailFields.appendChild(emailElement);
  return newEmail;
}