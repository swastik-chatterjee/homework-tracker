import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GithubAuthProvider,
  setPersistence,
  browserLocalPersistence,
  type Auth
} from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';

// All values are injected via Vite env vars (see .env.example).
// Never hardcode secrets directly in source control.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

export const app: FirebaseApp = initializeApp(firebaseConfig);
export const auth: Auth = getAuth(app);
export const db: Database = getDatabase(app);
export const githubProvider = new GithubAuthProvider();

// Optional: request extra GitHub scopes here if you need them later, e.g.
// githubProvider.addScope('repo');

// Persist the session across browser restarts/tabs (not just per-tab).
// We call this once at module load; consumers await `authReady` if they
// need to be sure persistence is configured before signing in.
export const authReady: Promise<void> = setPersistence(auth, browserLocalPersistence).catch(
  (err) => {
    // Persistence failures are non-fatal (e.g. private browsing mode);
    // Firebase falls back to in-memory persistence automatically.
    console.warn('Failed to set auth persistence, falling back to default:', err);
  }
);
