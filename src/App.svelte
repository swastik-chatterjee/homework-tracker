<script lang="ts">
  import { authStore } from './lib/stores/auth';
  import Login from './lib/components/Login.svelte';
  import Dashboard from './lib/components/Dashboard.svelte';
</script>

{#if $authStore.loading}
  <main class="app-shell" style="padding-top: 4rem; text-align:center;">
    <p aria-busy="true">Checking your session…</p>
  </main>
{:else if $authStore.user}
  <Dashboard />
{:else}
  <Login />
{/if}
