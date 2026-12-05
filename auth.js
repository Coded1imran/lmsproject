import {
  createUserWithEmailAndPassword,
  doc,
  getFirebaseServices,
  serverTimestamp,
  setDoc,
  signInWithEmailAndPassword,
  updateProfile,
} from "./firebase.js";

try {
  localStorage.removeItem("lms-demo-accounts");
  sessionStorage.removeItem("lms-demo-session");
} catch (error) {
  console.warn("Could not clear deprecated demo authentication data.", error);
}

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

function setMessage(formName, message) {
  document.querySelector(`#${formName}-message`).textContent = message;
}

function redirectToDashboard() {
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
  if (!loginPanel.reportValidity()) return;

  try {
    const { auth } = getFirebaseServices();
    await signInWithEmailAndPassword(auth, email, password);
    redirectToDashboard();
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

  if (!signupPanel.reportValidity()) return;

  try {
    const { auth, db } = getFirebaseServices();
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: name });
    await setDoc(doc(db, "users", credential.user.uid), {
      name,
      email: credential.user.email,
      createdAt: serverTimestamp(),
    });
    redirectToDashboard();
  } catch (error) {
    setMessage("signup", error instanceof Error ? error.message : "Something went wrong. Please try again.");
  }
});
