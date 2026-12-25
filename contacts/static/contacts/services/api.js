/**
 * @import {Contact, ContactError} from "../types/contact.js";
 */

/**
 * @typedef {Object} APIContact
 * @property {number} [id]
 * @property {string} first_name
 * @property {string} last_name
 * @property {APIEmail[]} emails
 */

/**
 * @typedef {Object} APIEmail
 * @property {string} address
 * @property {number} position
 */

/**
 * @typedef {Object} APIError
 * @property {string} [first_name]
 * @property {string} [last_name]
 * @property {Object.<string, {address: string}>} [emails]
 */

/**
 * Fetches the contact list.
 * @returns {Promise<Contact[]>}
 */
export async function fetchContacts() {
  return fetch("/api/contacts/").then(handleContactListResponse);
}

/**
 * 
 * @param {Response} response
 * @returns {Promise<Contact[]>}
 */
async function handleContactListResponse(response) {
  if (!response.ok) {
    throw new Error("Could not fetch contact list from server.");
  }
  const data = await response.json();
  if (typeof data !== "object" || data === null
    || !Array.isArray(data)
    || !data.every(contact => isApiContact(contact))) {
    console.log(data);
    throw new Error("Unexpected response from server.");
  }

  return data.map(contact => mapApiContact(contact));
}

/**
 * 
 * @param {Object} contact 
 * @returns {boolean} true if the object fits the API contact structure
 */
function isApiContact(contact) {
  return typeof contact === "object" && contact !== null
    && (!("id" in contact) || (typeof contact.id === "number" && Number.isSafeInteger(contact.id)))
    && "first_name" in contact && typeof contact.first_name === "string"
    && "last_name" in contact && typeof contact.last_name === "string"
    && "emails" in contact && typeof contact.emails === "object"
    && Array.isArray(contact.emails) && contact.emails.every(isApiEmail);
}

/**
 * 
 * @param {Object} email 
 * @returns {boolean} true if the object fits the API email structure
 */
function isApiEmail(email) {
  return typeof email === "object" && email !== null
    && "address" in email && typeof email.address === "string"
}

/**
 * Maps and API contact structure to a frontend contact structure
 * @param {APIContact} contact 
 * @returns {Contact}
 */
function mapApiContact(contact) {
  return {
    id: contact.id,
    first_name: contact.first_name,
    last_name: contact.last_name,
    emails: contact.emails.map(email => email.address)
  };
}

/**
 * @param {Contact} contact
 * @returns {APIContact}
 */
function unmapApiContact(contact) {
  return {
    first_name: contact.first_name,
    last_name: contact.last_name,
    emails: contact.emails.map((email, index) => ({
      address: email,
      position: index
    }))
  }
}

/**
 * @param {APIError} error
 * @return {ContactError}
 */
function mapApiError(error) {
  const mapped = {};
  if (error.first_name) mapped.first_name = error.first_name;
  if (error.last_name) mapped.last_name = error.first_name;
  if (error.emails) {
    /** @type Object.<number, string> */
    mapped.emails = {};
    for (const [key, val] of Object.entries(error.emails)) {
      mapped.emails[Number(key)] = val.address;
    }
  }
  return mapped;
}

/**
 * @param {number|undefined} id
 * @param {Contact} data
 * @return {Promise<Contact>}
 */
export async function fetchEditContact(id, data) {
  const url = "/api/contacts/" + (id ? `${id}/` : "");
  return fetch(url, {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(unmapApiContact(data))
  }).then(handleContactEditResponse);
}

/**
 * Handles the response from adding/updating a contact.
 * 
 * @param {Response} response the API response
 * @return {Promise<Contact>} the response data
 */
async function handleContactEditResponse(response) {
  const data = await response.json();
  if (!response.ok) {
    throw mapApiError(data);
  }
  return mapApiContact(data);
}

/**
 * @param {number} id
 */
export async function fetchDeleteContact(id) {
  return fetch(`/api/contacts/${id}/`, {
    method: "DELETE"
  });
}