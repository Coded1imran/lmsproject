const page = window.location.pathname.split("/").filter(Boolean).pop()?.replace(/\.html$/, "") || "index";
const main = document.querySelector("main");
const editableSelector = "a, h1, h2, h3, h4, h5, h6, p, span, li, strong, em, small, label, time, figcaption, blockquote, summary, img, button, section, footer, header";
const editableElements = [...document.querySelectorAll(editableSelector)].filter((element) =>
  !element.closest("script, style, svg, .theme-control, .menu-toggle, [data-site-editor-ui]")
);
const sections = [...(main?.querySelectorAll(":scope > section") || [])];
const sectionMap = new Map(sections.map((section, index) => {
  const id = `section-${index}`;
  section.dataset.siteSectionId = id;
  return [id, section];
}));
const elementMap = new Map();
let editorMode = false;
let selectedElement;
let editorStateReceived = false;

function selectorFor(element) {
  const parts = [];
  let current = element;
  while (current && current !== document.documentElement) {
    const siblings = current.parentElement
      ? [...current.parentElement.children].filter((sibling) => sibling.tagName === current.tagName)
      : [current];
    parts.unshift(`${current.tagName.toLowerCase()}:nth-of-type(${siblings.indexOf(current) + 1})`);
    current = current.parentElement;
  }
  return parts.join(" > ");
}

for (const element of editableElements) {
  const id = selectorFor(element);
  element.dataset.siteEditorId = id;
  elementMap.set(id, element);
}

function safeWebUrl(value) {
  if (typeof value !== "string" || !value.trim() || /[\u0000-\u001f]/.test(value)) return false;
  try {
    const url = new URL(value, window.location.href);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function safeLinkUrl(value) {
  if (typeof value !== "string" || !value.trim() || /[\u0000-\u001f]/.test(value)) return false;
  if (/^(mailto:|tel:)/i.test(value)) return true;
  return safeWebUrl(value) || value.startsWith("#");
}

function applyState(state = {}) {
  const content = state.content && typeof state.content === "object" ? state.content : {};
  for (const [id, changes] of Object.entries(content)) {
    const element = elementMap.get(id);
    if (!element || !changes || typeof changes !== "object") continue;
    if (typeof changes.text === "string" && element.children.length === 0) {
      element.textContent = changes.text;
    }
    if (element instanceof HTMLImageElement) {
      if (safeWebUrl(changes.src)) element.src = changes.src;
      if (typeof changes.alt === "string") element.alt = changes.alt;
    }
    if (element instanceof HTMLAnchorElement && safeLinkUrl(changes.href)) {
      element.href = changes.href;
    }
    if (element instanceof HTMLElement && safeWebUrl(changes.background)) {
      element.style.backgroundImage = `url(${JSON.stringify(changes.background)})`;
    }
  }

  const order = Array.isArray(state.sectionOrder) ? state.sectionOrder : [];
  const orderedIds = [...order, ...[...sectionMap.keys()].filter((id) => !order.includes(id))];
  for (const id of orderedIds) {
    const section = sectionMap.get(id);
    if (section) main?.append(section);
  }
  const hidden = new Set(Array.isArray(state.hiddenSections) ? state.hiddenSections : []);
  for (const [id, section] of sectionMap) section.hidden = hidden.has(id);
}

function sendToEditor(type, data = {}) {
  if (window.parent === window) return;
  window.parent.postMessage({ type, page, ...data }, window.location.origin);
}

function sectionDetails() {
  return [...sectionMap].map(([id, section]) => ({
    id,
    title: section.querySelector("h1, h2, h3")?.textContent.trim() || `Section ${id.slice(8)}`,
    hidden: section.hidden,
  }));
}

function selectedDetails(element) {
  const section = element.matches("section") ? element : element.closest("main > section");
  return {
    id: element.dataset.siteEditorId,
    tag: element.tagName.toLowerCase(),
    label: element.textContent.trim().slice(0, 100) || element.tagName.toLowerCase(),
    text: element.matches("img, section, header, footer") ? "" : element.textContent,
    textEditable: element.children.length === 0,
    src: element instanceof HTMLImageElement ? element.getAttribute("src") || "" : "",
    alt: element instanceof HTMLImageElement ? element.alt : "",
    href: element instanceof HTMLAnchorElement ? element.getAttribute("href") || "" : "",
    background: element instanceof HTMLElement && getComputedStyle(element).backgroundImage.startsWith("url(")
      ? getComputedStyle(element).backgroundImage.slice(5, -2)
      : "",
    sectionId: section?.dataset.siteSectionId || "",
    hidden: section?.hidden || false,
  };
}

function setEditorMode(enabled) {
  editorMode = enabled;
  document.documentElement.classList.toggle("site-editor-mode", enabled);
  if (!enabled) {
    selectedElement?.removeAttribute("data-site-editor-selected");
    selectedElement = undefined;
  }
}

window.addEventListener("message", (event) => {
  if (event.origin !== window.location.origin || event.source !== window.parent) return;
  if (event.data?.type === "site-editor-start") {
    setEditorMode(true);
    sendToEditor("site-editor-ready", { sections: sectionDetails() });
  }
  if (event.data?.type === "site-editor-stop") setEditorMode(false);
  if (event.data?.type === "site-editor-state") {
    editorStateReceived = true;
    applyState(event.data.state);
  }
});

document.addEventListener("click", (event) => {
  if (!editorMode) return;
  const target = event.target instanceof Element ? event.target.closest(editableSelector) : null;
  if (!target || target.closest("script, style, svg, .theme-control, .menu-toggle, [data-site-editor-ui]")) return;
  event.preventDefault();
  event.stopPropagation();
  selectedElement?.removeAttribute("data-site-editor-selected");
  selectedElement = target;
  selectedElement.setAttribute("data-site-editor-selected", "true");
  sendToEditor("site-editor-selection", {
    element: selectedDetails(selectedElement),
    sections: sectionDetails(),
  });
}, true);

async function loadPublishedContent() {
  try {
    const { doc, getDoc, getFirebaseServices } = await import("./firebase.js");
    const { db } = getFirebaseServices();
    const snapshot = await getDoc(doc(db, "siteContent", page));
    if (snapshot.exists() && !editorStateReceived) applyState(snapshot.data());
  } catch (error) {
    console.error("Could not load published website content.", error);
    if (window.parent !== window) {
      sendToEditor("site-editor-error", {
        message: error instanceof Error ? error.message : "Could not load published website content.",
      });
    }
  }
}

void loadPublishedContent();
