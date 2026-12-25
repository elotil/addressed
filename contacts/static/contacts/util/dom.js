/**
 * @overload
 * @param {string} id
 * @returns {HTMLElement}
 */
/**
 * @template {HTMLElement} T
 * @overload
 * @param {string} id 
 * @param {new () => T} Element
 * @returns {T}
 */
/**
 * @param {string} id
 * @param {new () => HTMLElement} [ElementType]
 * @returns {HTMLElement}
 */
export function requiredId(id, ElementType = HTMLElement) {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`No ${id} id found on page.`);
  }
  if (!(element instanceof ElementType)) {
    throw new Error(`Id ${id} must belong to ${ElementType.name}.`);
  }
  return element;
}