import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

export {
  collection,
  createUserWithEmailAndPassword,
  doc,
  getDoc,
  getDocs,
  onAuthStateChanged,
  serverTimestamp,
  setDoc,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
};

export function firebaseErrorMessage(error) {
  const code = typeof error === "object" && error !== null && "code" in error ? error.code : "";
  if (code === "auth/configuration-not-found" || code === "auth/operation-not-allowed") {
    return "Firebase Authentication is not configured for this project. In Firebase Console, open Authentication, click Get started, then enable Email/Password under Sign-in method.";
  }
  if (code === "auth/api-key-not-valid") {
    return "Firebase rejected this web app API key. Check that the Firebase web app settings match the selected Firebase project.";
  }
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCH785cnvE7HLfPMEBNT_BMNFIo7rXnZQ8",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "synopsixlmsproject.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "synopsixlmsproject",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "ynopsixlmsproject.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "661253112896",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:661253112896:web:da40af0d9b3888e898cba5",
};
const requiredConfigKeys = ["apiKey", "authDomain", "projectId", "appId"];

let services;

export function getFirebaseServices() {
  if (requiredConfigKeys.some((key) => !firebaseConfig[key]?.trim())) {
    throw new Error("Firebase is not configured. Add the Firebase web app settings to your environment variables.");
  }

  if (!services) {
    const app = initializeApp(firebaseConfig);
    services = { auth: getAuth(app), db: getFirestore(app) };
  }

  return services;
}
