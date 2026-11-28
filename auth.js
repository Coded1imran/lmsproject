const ACCOUNT_STORAGE_KEY = "lms-demo-accounts";
const SESSION_STORAGE_KEY = "lms-demo-session";
const PBKDF2_ITERATIONS = 120000;

const loginPanel = document.querySelector("#login-panel");
const signupPanel = document.querySelector("#signup-panel");
const loginTab = document.querySelector("#login-tab");
const signupTab = document.querySelector("#signup-tab");

function showPanel(panelName) {
  const isSignup = panelName === "signup";
  loginPanel.hidden = isSignup;
  signupPanel.hidden = !isSignup;
  loginTab.classList.toggle("is-active", !isSignup);
  signupTab.classList.toggle("is-active", isSignup);
  loginTab.setAttribute("aria-pressed", String(!isSignup));
  signupTab.setAttribute("aria-pressed", String(isSignup));
  document.querySelector(`#${isSignup ? "signup-name" : "login-email"}`).focus();
}

function readAccounts() {
  const storedAccounts = localStorage.getItem(ACCOUNT_STORAGE_KEY);
  if (!storedAccounts) return [];

  const accounts = JSON.parse(storedAccounts);
  if (!Array.isArray(accounts)) {
    throw new Error("Saved demo accounts are invalid. Clear this site's local storage and try again.");
  }
  return accounts;
}

function makeSalt() {
  if (!globalThis.crypto?.subtle || !globalThis.crypto?.getRandomValues) {
    throw new Error("Secure browser cryptography is unavailable. Open this site through the local development server.");
  }
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password, salt) {
  if (!globalThis.crypto?.subtle || !globalThis.crypto?.getRandomValues) {
    throw new Error("Secure browser cryptography is unavailable. Open this site through the local development server.");
  }
  const encoder = new TextEncoder();
  const keyMaterial = await globalThis.crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const key = await globalThis.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: encoder.encode(salt), iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(key), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function setMessage(formName, message) {
  document.querySelector(`#${formName}-message`).textContent = message;
}

function startDemoSession(email) {
  sessionStorage.setItem(SESSION_STORAGE_KEY, email);
  window.location.assign("./dashboard.html");
}

loginTab.addEventListener("click", () => showPanel("login"));
signupTab.addEventListener("click", () => showPanel("signup"));

document.querySelectorAll("[data-show-panel]").forEach((button) => {
  button.addEventListener("click", () => showPanel(button.dataset.showPanel));
});

document.querySelectorAll(".account-switch-button").forEach((button, index, buttons) => {
  button.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const nextIndex = (index + (event.key === "ArrowRight" ? 1 : buttons.length - 1)) % buttons.length;
    buttons[nextIndex].focus();
    buttons[nextIndex].click();
  });
});

const mode = new URLSearchParams(window.location.search).get("mode");
if (mode === "signup") showPanel("signup");

loginPanel.addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage("login", "");

  const formData = new FormData(loginPanel);
  const email = String(formData.get("email")).trim().toLowerCase();
  const password = String(formData.get("password"));
  if (!email || !password) {
    setMessage("login", "Enter your email address and password.");
    return;
  }
  if (!loginPanel.reportValidity()) return;

  try {
    const account = readAccounts().find((item) => item.email === email);
    if (!account || typeof account.salt !== "string" || typeof account.passwordHash !== "string") {
      setMessage("login", "We couldn't find an account with those details.");
      return;
    }

    const passwordHash = await hashPassword(password, account.salt);
    if (passwordHash !== account.passwordHash) {
      setMessage("login", "We couldn't find an account with those details.");
      return;
    }
    startDemoSession(account.email);
  } catch (error) {
    setMessage("login", error instanceof Error ? error.message : "Something went wrong. Please try again.");
  }
});

signupPanel.addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage("signup", "");

  const formData = new FormData(signupPanel);
  const name = String(formData.get("name")).trim();
  const email = String(formData.get("email")).trim().toLowerCase();
  const password = String(formData.get("password"));

  if (!name || !email || !password) {
    setMessage("signup", "Complete each field to create your demo account.");
    return;
  }
  if (!signupPanel.reportValidity()) return;

  try {
    const accounts = readAccounts();
    if (accounts.some((account) => account.email === email)) {
      setMessage("signup", "An account with this email already exists. Try logging in instead.");
      return;
    }

    const salt = makeSalt();
    const passwordHash = await hashPassword(password, salt);
    accounts.push({ name, email, salt, passwordHash });
    localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(accounts));
    startDemoSession(email);
  } catch (error) {
    setMessage("signup", error instanceof Error ? error.message : "Something went wrong. Please try again.");
  }
});
