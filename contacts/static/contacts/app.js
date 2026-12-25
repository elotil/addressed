import { initializeContactList } from "./components/contact-list.js";
import { initializeContactDetailsForm } from "./components/contact-details-form.js";

initializeApp();

function initializeApp() {
  initializeContactList();
  initializeContactDetailsForm();
}