import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCPSB4ynujCJ7B8TFmJQFEiXSj3LpGzE9A",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "matchhome-crm-46de4.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "matchhome-crm-46de4",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "matchhome-crm-46de4.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "73269189317",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:73269189317:web:f90e43bb2806b813ddaeac"
};

// Initialize Firebase only once
let app;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);
