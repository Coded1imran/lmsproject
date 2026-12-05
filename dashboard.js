import { doc, getDoc, getFirebaseServices, onAuthStateChanged, signOut } from "./firebase.js";

const message = document.querySelector("#dashboard-message");
const logoutButton = document.querySelector("#logout-button");

function showMessage(text) {
  message.textContent = text;
  message.hidden = false;
}

function displayName(name) {
  const cleanName = name.trim();
  document.querySelector("#user-name").textContent = cleanName;
  document.querySelector("#welcome-name").textContent = cleanName.split(/\s+/)[0];
  document.querySelector("#user-initials").textContent = cleanName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

try {
  const { auth, db } = getFirebaseServices();
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      window.location.replace("./auth.html?mode=login");
      return;
    }

    try {
      const profile = await getDoc(doc(db, "users", user.uid));
      const name = profile.exists() ? profile.data().name : user.displayName;
      if (typeof name !== "string" || !name.trim()) {
        showMessage("Your account profile is missing a name. Please contact the site administrator.");
        return;
      }
      displayName(name);
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "We couldn't load your account details.");
    }
  });
} catch (error) {
  showMessage(error instanceof Error ? error.message : "Firebase is not configured.");
}

logoutButton.addEventListener("click", async () => {
  try {
    const { auth } = getFirebaseServices();
    await signOut(auth);
    window.location.assign("./index.html");
  } catch (error) {
    showMessage(error instanceof Error ? error.message : "We couldn't log you out. Please try again.");
  }
});
