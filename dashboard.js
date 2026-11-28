const ACCOUNT_STORAGE_KEY = "lms-demo-accounts";
const SESSION_STORAGE_KEY = "lms-demo-session";

const email = sessionStorage.getItem(SESSION_STORAGE_KEY);
if (!email) {
  window.location.replace("./auth.html?mode=login");
} else {
  const storedAccounts = localStorage.getItem(ACCOUNT_STORAGE_KEY);
  const accounts = storedAccounts ? JSON.parse(storedAccounts) : [];
  const account = Array.isArray(accounts) ? accounts.find((item) => item.email === email) : null;

  if (!account || typeof account.name !== "string") {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    window.location.replace("./auth.html?mode=login");
  } else {
    const name = account.name.trim();
    document.querySelector("#user-name").textContent = name;
    document.querySelector("#welcome-name").textContent = name.split(/\s+/)[0];
    document.querySelector("#user-initials").textContent = name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");
  }
}

document.querySelector("#logout-button").addEventListener("click", () => {
  sessionStorage.removeItem(SESSION_STORAGE_KEY);
  window.location.assign("./index.html");
});
