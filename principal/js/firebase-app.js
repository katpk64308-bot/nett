import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

export const config = {
  apiKey: "AIzaSyA-dUlxRbAaFQwQ75xrAYmSgrZrr7CIgdc",
  authDomain: "pok-net.firebaseapp.com",
  databaseURL: "https://pok-net-default-rtdb.firebaseio.com",
  projectId: "pok-net", storageBucket: "pok-net.firebasestorage.app",
  messagingSenderId: "950177232956", appId: "1:950177232956:web:1c2d78eed6c0ffceffab39"
};

export const DOMINIO = "@pok-net.firebaseapp.com";

export const app = getApps().find((a) => a.name === "[DEFAULT]") || initializeApp(config);
export const auth = getAuth(app);

await Promise.race([
  typeof auth.authStateReady === "function"
    ? auth.authStateReady()
    : new Promise((ok) => { const off = onAuthStateChanged(auth, () => { off(); ok(); }); }),
  new Promise((ok) => setTimeout(ok, 8000))
]);
