<script lang="ts">
  import { authStore } from '../stores/auth';

  let signingIn = $state(false);

  async function handleSignIn(): Promise<void> {
    signingIn = true;
    try {
      await authStore.signInWithGithub();
    } catch {
      // Error is already captured in the auth store's `error` field.
    } finally {
      signingIn = false;
    }
  }
</script>

<main class="app-shell">
  <article style="max-width: 420px; margin: 4rem auto;">
    <hgroup>
      <h1>Homework Tracker</h1>
      <p>Sign in to see and manage your assignments.</p>
    </hgroup>

    {#if $authStore.error}
      <p class="error-banner" role="alert">{$authStore.error}</p>
    {/if}

    <button onclick={handleSignIn} aria-busy={signingIn} disabled={signingIn}>
      {signingIn ? 'Signing in…' : 'Sign in with GitHub'}
    </button>
  </article>
</main>
