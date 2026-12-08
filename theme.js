const STORAGE_KEY = "lms-theme";
const themeToggle = document.querySelector("#theme-toggle");
const themeStatus = document.querySelector(".theme-status");
const systemPreference = window.matchMedia("(prefers-color-scheme: dark)");

let selectedTheme = "light";

function applyTheme() {
  document.documentElement.dataset.theme = selectedTheme;
  const isDark = selectedTheme === "dark";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  const nextTheme = isDark ? "light" : "dark";
  themeToggle.setAttribute("aria-label", `Switch to ${nextTheme} theme`);
  themeToggle.title = `Switch to ${nextTheme} theme`;
}

try {
  const savedTheme = localStorage.getItem(STORAGE_KEY);
  if (savedTheme === "dark" || savedTheme === "light") {
    selectedTheme = savedTheme;
  } else {
    selectedTheme = systemPreference.matches ? "dark" : "light";
  }
} catch {
  selectedTheme = systemPreference.matches ? "dark" : "light";
}

applyTheme();

themeToggle.addEventListener("click", () => {
  selectedTheme = selectedTheme === "dark" ? "light" : "dark";
  applyTheme();

  try {
    localStorage.setItem(STORAGE_KEY, selectedTheme);
    themeStatus.textContent = "";
  } catch {
    themeStatus.textContent = "Theme changed, but your preference could not be saved.";
  }
});
