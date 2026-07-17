<script lang="ts">
  import type { Task } from '../types/task';

  interface Props {
    task: Task;
    onToggle: (task: Task) => void;
    onEdit: (task: Task) => void;
    onDelete: (task: Task) => void;
  }

  let { task, onToggle, onEdit, onDelete }: Props = $props();

  const isOverdue = $derived(
    task.status === 'pending' && new Date(task.dueDate).getTime() < Date.now()
  );

  const formattedDate = $derived(
    new Date(task.dueDate).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    })
  );
</script>

<li class="task-card {task.status} {isOverdue ? 'overdue' : ''}">
  <div>
    <header style="display:flex; align-items:center; gap:0.5rem;">
      <strong>{task.title}</strong>
      <span class="status-badge {task.status}">{task.status}</span>
    </header>
    {#if task.description}
      <p>{task.description}</p>
    {/if}
    <p class="task-meta">
      Due {formattedDate}{isOverdue ? ' — overdue' : ''}
    </p>
  </div>

  <div class="task-actions">
    <button class="outline" onclick={() => onToggle(task)}>
      {task.status === 'pending' ? 'Mark done' : 'Reopen'}
    </button>
    <button class="outline secondary" onclick={() => onEdit(task)}>Edit</button>
    <button class="outline contrast" onclick={() => onDelete(task)}>Delete</button>
  </div>
</li>
