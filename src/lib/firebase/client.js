import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";

// Firebase Client Config con Switch de Entorno (Sandbox vs Producción)
const devConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_DEV_API_KEY || "AIzaSyCkuw82zTqtiPDp3eS2qwGr8UUQFDBBglM",
  authDomain: import.meta.env.VITE_FIREBASE_DEV_AUTH_DOMAIN || "curso-svelte-58c5d.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_DEV_PROJECT_ID || "curso-svelte-58c5d",
  storageBucket: import.meta.env.VITE_FIREBASE_DEV_STORAGE_BUCKET || "curso-svelte-58c5d.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_DEV_MESSAGING_SENDER_ID || "1067367490239",
  appId: import.meta.env.VITE_FIREBASE_DEV_APP_ID || "1:1067367490239:web:8a8aeae384fa8319515c0a"
};

const prodConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_PROD_API_KEY || "AIzaSyCPSB4ynujCJ7B8TFmJQFEiXSj3LpGzE9A",
  authDomain: import.meta.env.VITE_FIREBASE_PROD_AUTH_DOMAIN || "matchhome-crm-46de4.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROD_PROJECT_ID || "matchhome-crm-46de4",
  storageBucket: import.meta.env.VITE_FIREBASE_PROD_STORAGE_BUCKET || "matchhome-crm-46de4.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_PROD_MESSAGING_SENDER_ID || "73269189317",
  appId: import.meta.env.VITE_FIREBASE_PROD_APP_ID || "1:73269189317:web:f90e43bb2806b813ddaeac"
};

// Determinar entorno activo:
// 1. Si VITE_FIREBASE_ENV está explícito, usarlo ('dev' o 'prod').
// 2. Si no está definido pero corre en localhost, usar 'dev' (Sandbox) por seguridad.
// 3. De lo contrario, usar 'prod'.
const isLocalhost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
const activeEnv = import.meta.env.VITE_FIREBASE_ENV || (isLocalhost ? 'dev' : 'prod');

export const isSandbox = activeEnv === 'dev';
const firebaseConfig = isSandbox ? devConfig : prodConfig;
export const currentProjectId = firebaseConfig.projectId;

console.log(`[Firebase] Conectado a: ${firebaseConfig.projectId} (${isSandbox ? '🧪 SANDBOX / PRUEBAS' : '🏢 PRODUCCIÓN OFICIAL'})`);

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
export { app };
