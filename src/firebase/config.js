// Firebase initialization with Firestore & Fallback support
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// Default / fallback keys from environment variables
const getEnvConfig = () => {
  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
    appId: import.meta.env.VITE_FIREBASE_APP_ID || ""
  };
};

// Check if user saved custom config in localStorage
export const getStoredFirebaseConfig = () => {
  try {
    const saved = localStorage.getItem('trivia_toxica_firebase');
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.warn("Could not load stored Firebase config", e);
  }
  return getEnvConfig();
};

let app = null;
let db = null;

export const initFirebase = (configToUse = null) => {
  const config = configToUse || getStoredFirebaseConfig();
  
  if (config && config.projectId && config.apiKey && config.apiKey.length > 5) {
    try {
      app = getApps().length === 0 ? initializeApp(config) : getApp();
      db = getFirestore(app);
      console.log("🔥 Firebase Firestore connected successfully to project:", config.projectId);
      return { success: true, db, app };
    } catch (e) {
      console.error("Firebase init failed:", e);
      return { success: false, error: e.message };
    }
  }
  return { success: false, error: "No valid Firebase credentials found." };
};

// Initial attempt
initFirebase();

export { app, db };
export const isFirebaseConfigured = () => !!db;
