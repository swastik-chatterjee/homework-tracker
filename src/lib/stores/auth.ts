import { writable, type Readable } from 'svelte/store';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User
} from 'firebase/auth';
import { auth, authReady, githubProvider } from '../firebase';

export interface AuthState {
  user: User | null;
  loading: boolean; // true until the first onAuthStateChanged fires
  error: string | null;
}

function createAuthStore(): Readable<AuthState> & {
  signInWithGithub: () => Promise<void>;
  signOut: () => Promise<void>;
} {
  const { subscribe, update } = writable<AuthState>({
    user: null,
    loading: true,
    error: null
  });

  // Subscribe to Firebase's own auth state as soon as persistence is ready.
  // This is what gives us a "persistent session" across reloads: Firebase
  // restores the cached user before this listener fires.
  authReady.then(() => {
    onAuthStateChanged(
      auth,
      (user) => {
        update((state) => ({ ...state, user, loading: false, error: null }));
      },
      (err) => {
        update((state) => ({ ...state, loading: false, error: err.message }));
      }
    );
  });

  async function signInWithGithub(): Promise<void> {
    update((state) => ({ ...state, error: null }));
    try {
      await signInWithPopup(auth, githubProvider);
      // onAuthStateChanged will update `user` automatically.
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to sign in with GitHub.';
      update((state) => ({ ...state, error: message }));
      throw err;
    }
  }

  async function signOut(): Promise<void> {
    update((state) => ({ ...state, error: null }));
    try {
      await firebaseSignOut(auth);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to sign out.';
      update((state) => ({ ...state, error: message }));
      throw err;
    }
  }

  return { subscribe, signInWithGithub, signOut };
}

export const authStore = createAuthStore();
