import {
  collection,
  doc,
  firebaseErrorMessage,
  getDoc,
  getFirebaseServices,
  getDocs,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "./firebase.js";

const loginPanel = document.querySelector("#admin-login");
const loginForm = document.querySelector("#admin-login-form");
const loginMessage = document.querySelector("#admin-login-message");
const deniedPanel = document.querySelector("#admin-denied");
const deniedMessage = document.querySelector("#admin-denied-message");
const dashboard = document.querySelector("#admin-dashboard");
const dataMessage = document.querySelector("#admin-data-message");
const configMessage = document.querySelector("#admin-config-message");
const usersTable = document.querySelector("#admin-users");

function showLogin() {
  loginPanel.hidden = false;
  deniedPanel.hidden = true;
  dashboard.hidden = true;
}

function showDenied(message) {
  loginPanel.hidden = true;
  deniedPanel.hidden = false;
  dashboard.hidden = true;
  deniedMessage.textContent = message;
}

function showAdminDashboard() {
  loginPanel.hidden = true;
  deniedPanel.hidden = true;
  dashboard.hidden = false;
}

function showError(element, error, fallback) {
  element.textContent = error instanceof Error ? error.message : fallback;
}

async function loadUsers(db) {
  usersTable.replaceChildren();
  dataMessage.textContent = "";
  const snapshot = await getDocs(collection(db, "users"));
  const users = snapshot.docs
    .map((userDoc) => ({ id: userDoc.id, ...userDoc.data() }))
    .sort((left, right) => {
      const leftTime = left.createdAt?.toMillis?.() ?? 0;
      const rightTime = right.createdAt?.toMillis?.() ?? 0;
      return rightTime - leftTime;
    });

  if (!users.length) {
    dataMessage.textContent = "No accounts have been registered yet.";
    return;
  }

  for (const user of users) {
    const row = document.createElement("tr");
    const nameCell = document.createElement("td");
    const emailCell = document.createElement("td");
    const dateCell = document.createElement("td");
    nameCell.textContent = typeof user.name === "string" ? user.name : "—";
    emailCell.textContent = typeof user.email === "string" ? user.email : "—";
    dateCell.textContent = user.createdAt?.toDate
      ? user.createdAt.toDate().toLocaleDateString()
      : "—";
    row.append(nameCell, emailCell, dateCell);
    usersTable.append(row);
  }
}

try {
  const { auth, db } = getFirebaseServices();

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

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      showLogin();
      return;
    }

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
      await loadUsers(db);
    } catch (error) {
      showDenied("We couldn't verify administrator access. Check that the Firestore security rules are deployed.");
      showError(configMessage, error, "We couldn't load the admin dashboard.");
    }
  });
} catch (error) {
  loginPanel.hidden = true;
  showError(configMessage, error, "Firebase is not configured.");
}
