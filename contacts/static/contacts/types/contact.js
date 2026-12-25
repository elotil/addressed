/**
 * @typedef {Object} Contact
 * @property {number|undefined} id
 * @property {string} first_name
 * @property {string} last_name
 * @property {string[]} emails
 */

/**
 * @typedef {Object} ContactError
 * @property {string} [first_name]
 * @property {string} [last_name]
 * @property {Object.<number, string>} [emails]
 */

/**
 * 
 * @param {Object} obj 
 * @returns {boolean} true if obj has all fields needed for a Contact
 */
export function isContact(obj) {
  return typeof obj === "object" && obj !== null && !Array.isArray(obj)
    && "id" in obj && typeof obj.id === "number" && Number.isSafeInteger(obj.id)
    && "first_name" in obj && typeof obj.first_name === "string"
    && "last_name" in obj && typeof obj.last_name === "string"
    && "emails" in obj && typeof obj.emails === "object"
    && obj.emails != null && Array.isArray(obj.emails)
    && obj.emails.every(email => typeof email === "string");
}
