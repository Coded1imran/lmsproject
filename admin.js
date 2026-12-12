import {
  doc,
  firebaseErrorMessage,
  getDoc,
  getFirebaseServices,
  onAuthStateChanged,
  serverTimestamp,
  signInWithEmailAndPassword,
  setDoc,
  signOut,
} from "./firebase.js";

const loginPanel = document.querySelector("#admin-login");
const loginForm = document.querySelector("#admin-login-form");
const loginMessage = document.querySelector("#admin-login-message");
const deniedPanel = document.querySelector("#admin-denied");
const deniedEyebrow = document.querySelector("#admin-denied-eyebrow");
const deniedTitle = document.querySelector("#admin-denied-title");
const deniedMessage = document.querySelector("#admin-denied-message");
const retryButton = document.querySelector("#admin-retry");
const dashboard = document.querySelector("#admin-dashboard");
const configMessage = document.querySelector("#admin-config-message");
const pagePicker = document.querySelector("#editor-page");
const preview = document.querySelector("#site-preview");
const openPreview = document.querySelector("#open-preview");
const saveButton = document.querySelector("#editor-save");
const message = document.querySelector("#editor-message");
const fields = document.querySelector("#editor-fields");
const selectionTitle = document.querySelector("#editor-selection-title");
const sectionList = document.querySelector("#editor-sections");
const textField = document.querySelector("#editor-text-field");
const imageField = document.querySelector("#editor-image-field");
const backgroundField = document.querySelector("#editor-background-field");
const linkField = document.querySelector("#editor-link-field");
const sectionControls = document.querySelector("#editor-section-controls");

let auth;
let db;
let activePage = "index";
let activeElement;
let sections = [];
let content = {};
let sectionOrder = [];
let hiddenSections = [];
let hasUnsavedChanges = false;

function showLogin() {
  loginPanel.hidden = false;
  deniedPanel.hidden = true;
  dashboard.hidden = true;
}

function showDenied(message) {
  loginPanel.hidden = true;
  deniedPanel.hidden = false;
  dashboard.hidden = true;
  deniedEyebrow.textContent = "ACCESS DENIED";
  deniedTitle.textContent = "This account is not an administrator";
  retryButton.hidden = true;
  deniedMessage.textContent = message;
}

function showFirestoreError(element, error, fallback) {
  const code = typeof error === "object" && error !== null && "code" in error ? error.code : "";
  const details = error instanceof Error ? error.message : "";
  if (code === "unavailable" || /client is offline|could not reach cloud firestore|backend didn't respond/i.test(details)) {
    element.textContent = "Can't connect to Cloud Firestore. Check your internet connection and try again. If it continues, verify Firestore is enabled and reachable for this Firebase project.";
    return;
  }
  if (code === "permission-denied") {
    element.textContent = "Firestore denied the request. Check that the latest firestore.rules are deployed to this Firebase project.";
    return;
  }
  showError(element, error, fallback);
}

function showVerificationError(error) {
  loginPanel.hidden = true;
  deniedPanel.hidden = false;
  dashboard.hidden = true;
  deniedEyebrow.textContent = "CONNECTION ISSUE";
  deniedTitle.textContent = "Could not verify administrator access";
  retryButton.hidden = false;
  showFirestoreError(deniedMessage, error, "We couldn't verify administrator access. Please try again.");
}

function showAdminDashboard() {
  loginPanel.hidden = true;
  deniedPanel.hidden = true;
  dashboard.hidden = false;
}

function showError(element, error, fallback) {
  element.textContent = error instanceof Error ? error.message : fallback;
}

function stateForPreview() {
  return { content, sectionOrder, hiddenSections };
}

function sendPreviewState() {
  preview.contentWindow?.postMessage({ type: "site-editor-state", state: stateForPreview() }, window.location.origin);
}

function showUnsavedChanges() {
  hasUnsavedChanges = true;
  saveButton.disabled = false;
  message.textContent = "Unsaved changes. Save to publish them to the website.";
}

function sectionIdForElement(element) {
  return element?.sectionId || "";
}

function updateSectionOrder(id, direction) {
  const index = sectionOrder.indexOf(id);
  const nextIndex = index + direction;
  if (index < 0 || nextIndex < 0 || nextIndex >= sectionOrder.length) return;
  [sectionOrder[index], sectionOrder[nextIndex]] = [sectionOrder[nextIndex], sectionOrder[index]];
  renderSectionList();
  showUnsavedChanges();
  sendPreviewState();
}

function updateSectionVisibility(id, visible) {
  hiddenSections = visible
    ? hiddenSections.filter((sectionId) => sectionId !== id)
    : [...new Set([...hiddenSections, id])];
  renderSectionList();
  showUnsavedChanges();
  sendPreviewState();
}

function renderSectionList() {
  sectionList.replaceChildren();
  for (const id of sectionOrder) {
    const section = sections.find((item) => item.id === id);
    if (!section) continue;

    const row = document.createElement("div");
    row.className = "editor-section-row";
    const title = document.createElement("span");
    title.textContent = section.title;
    const visibilityLabel = document.createElement("label");
    const visibility = document.createElement("input");
    visibility.type = "checkbox";
    visibility.checked = !hiddenSections.includes(id);
    visibility.setAttribute("aria-label", `Show ${section.title}`);
    visibility.addEventListener("change", () => updateSectionVisibility(id, visibility.checked));
    visibilityLabel.append(visibility, " Show");

    const moveUp = document.createElement("button");
    moveUp.className = "button button-outline";
    moveUp.type = "button";
    moveUp.textContent = "Up";
    moveUp.disabled = sectionOrder.indexOf(id) === 0;
    moveUp.setAttribute("aria-label", `Move ${section.title} up`);
    moveUp.addEventListener("click", () => updateSectionOrder(id, -1));

    const moveDown = document.createElement("button");
    moveDown.className = "button button-outline";
    moveDown.type = "button";
    moveDown.textContent = "Down";
    moveDown.disabled = sectionOrder.indexOf(id) === sectionOrder.length - 1;
    moveDown.setAttribute("aria-label", `Move ${section.title} down`);
    moveDown.addEventListener("click", () => updateSectionOrder(id, 1));

    row.append(title, visibilityLabel, moveUp, moveDown);
    sectionList.append(row);
  }
}

function updateElement(change) {
  if (!activeElement) return;
  content[activeElement.id] = { ...(content[activeElement.id] || {}), ...change };
  showUnsavedChanges();
  sendPreviewState();
}

function renderSelection(element) {
  activeElement = element;
  fields.hidden = false;
  selectionTitle.textContent = element.label || `Selected ${element.tag}`;
  textField.hidden = !element.textEditable;
  imageField.hidden = element.tag !== "img";
  backgroundField.hidden = !element.background && element.tag !== "section";
  linkField.hidden = element.tag !== "a";
  sectionControls.hidden = !sectionIdForElement(element);

  const changes = content[element.id] || {};
  document.querySelector("#editor-text").value = changes.text ?? element.text ?? "";
  document.querySelector("#editor-image-url").value = changes.src ?? element.src ?? "";
  document.querySelector("#editor-image-alt").value = changes.alt ?? element.alt ?? "";
  document.querySelector("#editor-background-url").value = changes.background ?? element.background ?? "";
  document.querySelector("#editor-link-url").value = changes.href ?? element.href ?? "";
  document.querySelector("#editor-section-visible").checked =
    !hiddenSections.includes(sectionIdForElement(element));
}

function updateSections(nextSections) {
  sections = nextSections;
  const validIds = new Set(sections.map((section) => section.id));
  sectionOrder = [...sectionOrder.filter((id) => validIds.has(id)), ...sections.map((section) => section.id).filter((id) => !sectionOrder.includes(id))];
  hiddenSections = hiddenSections.filter((id) => validIds.has(id));
  renderSectionList();
}

async function loadPage(page) {
  activePage = page;
  activeElement = undefined;
  sections = [];
  renderSectionList();
  content = {};
  sectionOrder = [];
  hiddenSections = [];
  hasUnsavedChanges = false;
  saveButton.disabled = true;
  fields.hidden = true;
  selectionTitle.textContent = "Select an item in the preview";
  message.textContent = "Loading page content…";
  const snapshot = await getDoc(doc(db, "siteContent", page));
  if (activePage !== page) return;
  if (snapshot.exists()) {
    const saved = snapshot.data();
    content = saved.content && typeof saved.content === "object" ? saved.content : {};
    sectionOrder = Array.isArray(saved.sectionOrder) ? saved.sectionOrder : [];
    hiddenSections = Array.isArray(saved.hiddenSections) ? saved.hiddenSections : [];
  }
  openPreview.href = `./${page === "index" ? "index" : page}.html`;
  preview.src = `./${page}.html?site-editor-preview=1`;
  message.textContent = "Select text, links, or images in the preview to edit them.";
}

async function saveChanges() {
  saveButton.disabled = true;
  message.textContent = "Saving changes…";
  try {
    await setDoc(doc(db, "siteContent", activePage), {
      content,
      sectionOrder,
      hiddenSections,
      updatedAt: serverTimestamp(),
    });
    hasUnsavedChanges = false;
    message.textContent = "Changes saved and published.";
  } catch (error) {
    saveButton.disabled = false;
    showError(message, error, "We couldn't save your website changes.");
  }
}

try {
  ({ auth, db } = getFirebaseServices());

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginMessage.textContent = "";
    if (!loginForm.reportValidity()) return;

    const formData = new FormData(loginForm);
    try {
      await signInWithEmailAndPassword(
        auth,
        String(formData.get("email")).trim().toLowerCase(),
        String(formData.get("password"))
      );
    } catch (error) {
      loginMessage.textContent = firebaseErrorMessage(error);
    }
  });

  const logOut = async () => {
    try {
      await signOut(auth);
      showLogin();
    } catch (error) {
      showError(configMessage, error, "We couldn't sign you out. Please try again.");
    }
  };
  document.querySelector("#admin-logout").addEventListener("click", logOut);
  document.querySelector("#admin-denied-logout").addEventListener("click", logOut);
  retryButton.addEventListener("click", () => {
    const user = auth.currentUser;
    if (user) void checkAdminAccess(user);
    else showLogin();
  });

  pagePicker.addEventListener("change", async () => {
    if (hasUnsavedChanges && !window.confirm("Discard your unsaved website changes?")) {
      pagePicker.value = activePage;
      return;
    }
    try {
      await loadPage(pagePicker.value);
    } catch (error) {
      showError(message, error, "We couldn't load this page's content.");
    }
  });
  preview.addEventListener("load", () => {
    preview.contentWindow?.postMessage({ type: "site-editor-start" }, window.location.origin);
  });
  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin || event.source !== preview.contentWindow) return;
    if (event.data?.page !== activePage) return;
    if (event.data.type === "site-editor-ready") {
      updateSections(event.data.sections || []);
      sendPreviewState();
    }
    if (event.data.type === "site-editor-selection") {
      updateSections(event.data.sections || []);
      renderSelection(event.data.element);
    }
    if (event.data.type === "site-editor-error") message.textContent = event.data.message;
  });
  document.querySelector("#editor-text").addEventListener("input", (event) => updateElement({ text: event.target.value }));
  document.querySelector("#editor-image-url").addEventListener("input", (event) => updateElement({ src: event.target.value }));
  document.querySelector("#editor-image-alt").addEventListener("input", (event) => updateElement({ alt: event.target.value }));
  document.querySelector("#editor-background-url").addEventListener("input", (event) => updateElement({ background: event.target.value }));
  document.querySelector("#editor-link-url").addEventListener("input", (event) => updateElement({ href: event.target.value }));
  document.querySelector("#editor-section-visible").addEventListener("change", (event) => {
    const id = sectionIdForElement(activeElement);
    updateSectionVisibility(id, event.target.checked);
  });
  document.querySelector("#editor-move-up").addEventListener("click", () => updateSectionOrder(sectionIdForElement(activeElement), -1));
  document.querySelector("#editor-move-down").addEventListener("click", () => updateSectionOrder(sectionIdForElement(activeElement), 1));
  saveButton.addEventListener("click", saveChanges);

  onAuthStateChanged(auth, (user) => {
    if (user) void checkAdminAccess(user);
    else showLogin();
  });
} catch (error) {
  loginPanel.hidden = true;
  showError(configMessage, error, "Firebase is not configured.");
}

async function checkAdminAccess(user) {
  try {
    const adminRecord = await getDoc(doc(db, "admins", user.uid));
    if (!adminRecord.exists()) {
      showDenied(
        `No admin record was found for this account in Firebase project "${auth.app.options.projectId}". ` +
        `Create a Firestore document at admins/${user.uid}; its document ID must exactly match this UID.`
      );
      return;
    }

    showAdminDashboard();
    pagePicker.value = activePage;
    await loadPage(activePage);
  } catch (error) {
    if (dashboard.hidden) showVerificationError(error);
    else showFirestoreError(message, error, "We couldn't load this page's content.");
  }
}
