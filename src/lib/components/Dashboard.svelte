<script lang="ts">
  import { authStore } from '../stores/auth';
  import { tasksStore } from '../stores/tasks';
  import type { Task, TaskDraft } from '../types/task';
  import TaskItem from './TaskItem.svelte';
  import TaskForm from './TaskForm.svelte';

  let formOpen = $state(false);
  let editingTask = $state<Task | null>(null);

  function openAddForm(): void {
    editingTask = null;
    formOpen = true;
  }

  function openEditForm(task: Task): void {
    editingTask = task;
    formOpen = true;
  }

  function closeForm(): void {
    formOpen = false;
    editingTask = null;
  }

  async function handleSubmit(draft: TaskDraft): Promise<void> {
    if (editingTask) {
      await tasksStore.updateTask(editingTask.id, draft);
    } else {
      await tasksStore.addTask(draft);
    }
  }

  async function handleToggle(task: Task): Promise<void> {
    await tasksStore.toggleStatus(task);
  }

  async function handleDelete(task: Task): Promise<void> {
    const confirmed = confirm(`Delete "${task.title}"? This can't be undone.`);
    if (!confirmed) return;
    await tasksStore.deleteTask(task.id);
  }
</script>

<main class="app-shell">
  <nav>
    <ul>
      <li><strong>Homework Tracker</strong></li>
    </ul>
    <ul>
      <li>
        <span class="task-meta">{$authStore.user?.displayName ?? $authStore.user?.email}</span>
      </li>
      <li><button class="outline secondary" onclick={() => authStore.signOut()}>Sign out</button></li>
    </ul>
  </nav>

  <div style="display:flex; justify-content:space-between; align-items:center;">
    <h2>Your tasks</h2>
    <button onclick={openAddForm}>+ Add task</button>
  </div>

  {#if $tasksStore.error}
    <p class="error-banner" role="alert">{$tasksStore.error}</p>
  {/if}

  {#if $tasksStore.loading}
    <p aria-busy="true">Loading tasks…</p>
  {:else if $tasksStore.tasks.length === 0}
    <div class="empty-state">
      <p>No homework yet. Add your first task to get started.</p>
    </div>
  {:else}
    <ul class="task-list">
      {#each $tasksStore.tasks as task (task.id)}
        <TaskItem {task} onToggle={handleToggle} onEdit={openEditForm} onDelete={handleDelete} />
      {/each}
    </ul>
  {/if}

  <TaskForm bind:open={formOpen} {editingTask} onClose={closeForm} onSubmit={handleSubmit} />
</main>
