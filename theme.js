const STORAGE_KEY = "lms-theme";
const themeSelect = document.querySelector("#theme-select");
const themeStatus = document.querySelector(".theme-status");
const systemPreference = window.matchMedia("(prefers-color-scheme: dark)");
const supportedThemes = new Set(["system", "light", "dark", "ocean"]);

let selectedTheme = "system";

function applyTheme() {
  const resolvedTheme = selectedTheme === "system"
    ? (systemPreference.matches ? "dark" : "light")
    : selectedTheme;
  document.documentElement.dataset.theme = resolvedTheme;
  themeSelect.value = selectedTheme;
}

try {
  const savedTheme = localStorage.getItem(STORAGE_KEY);
  if (savedTheme && supportedThemes.has(savedTheme)) {
    selectedTheme = savedTheme;
  }
} catch (error) {
  themeStatus.textContent = "Theme preference could not be loaded.";
}

applyTheme();

systemPreference.addEventListener("change", () => {
  if (selectedTheme === "system") applyTheme();
});

themeSelect.addEventListener("change", () => {
  selectedTheme = supportedThemes.has(themeSelect.value) ? themeSelect.value : "system";
  applyTheme();

  try {
    localStorage.setItem(STORAGE_KEY, selectedTheme);
    themeStatus.textContent = "";
  } catch (error) {
    themeStatus.textContent = "Theme changed, but your preference could not be saved.";
  }
});
