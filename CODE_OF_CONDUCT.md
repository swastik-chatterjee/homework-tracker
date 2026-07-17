<script lang="ts">
  import type { Task, TaskDraft } from "../types/task";

  interface Props {
    open: boolean;
    editingTask: Task | null;
    onClose: () => void;
    onSubmit: (draft: TaskDraft) => Promise<void>;
  }

  let {
    open = $bindable(),
    editingTask,
    onClose,
    onSubmit,
  }: Props = $props();

  let title = $state("");
  let description = $state("");
  let dueDate = $state("");
  let status = $state<"pending" | "completed">("pending");
  let submitting = $state(false);
  let formError = $state<string | null>(null);

  $effect(() => {
    if (!open) return;

    formError = null;

    if (editingTask) {
      title = editingTask.title;
      description = editingTask.description;
      dueDate = editingTask.dueDate.slice(0, 10);
      status = editingTask.status;
    } else {
      title = "";
      description = "";
      dueDate = "";
      status = "pending";
    }
  });

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();

    if (!title.trim()) {
      formError = "Title is required.";
      return;
    }

    if (!dueDate) {
      formError = "Due date is required.";
      return;
    }

    submitting = true;
    formError = null;

    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        dueDate: new Date(dueDate).toISOString(),
        status,
      });

      onClose();
    } catch (err) {
      formError =
        err instanceof Error ? err.message : "Something went wrong.";
    } finally {
      submitting = false;
    }
  }

  function backdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }
</script>

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div class="backdrop" onclick={backdropClick} role="dialog">
    <article class="modal">
      <header class="modal-header">
        <div>
          <h3 style="margin: 0;">{editingTask ? "Edit task" : "Add task"}</h3>
          <p style="margin: 0.25rem 0 0 0; font-size: 0.875rem; color: #666;">
            {editingTask ? "Update the task details." : "Create a new homework task."}
          </p>
        </div>

        <button
          type="button"
          class="close"
          onclick={onClose}
          aria-label="Close"
        >
          ✕
        </button>
      </header>

      <form onsubmit={handleSubmit} style="display: flex; flex-direction: column; overflow: hidden;">
        <div class="modal-body">
          {#if formError}
            <p class="error-banner" style="color: red; margin-bottom: 1rem;">{formError}</p>
          {/if}

          <label>
            Title
            <input
              type="text"
              bind:value={title}
              maxlength="120"
              placeholder="e.g. Complete Math Assignment"
              required
            />
          </label>

          <label>
            Description
            <textarea
              bind:value={description}
              rows="5"
              placeholder="Add any notes, instructions or links..."
            ></textarea>
          </label>

          <label>
            Due date
            <input
              type="date"
              bind:value={dueDate}
              required
            />
          </label>

          <label>
            Status
            <select bind:value={status}>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
            </select>
          </label>
        </div>

        <footer class="modal-footer">
          <button
            type="button"
            class="secondary"
            onclick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submitting}
            aria-busy={submitting}
          >
            {editingTask ? "Save changes" : "Add task"}
          </button>
        </footer>
      </form>
    </article>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 1000;

    display: grid;
    place-items: center;

    padding: 2rem;

    background: rgb(15 23 42 / 0.45);
    backdrop-filter: blur(6px);
  }

  .modal {
    width: min(42rem, 100%);
    max-height: min(90vh, 850px);

    display: flex;
    flex-direction: column;

    background: white;
    border-radius: 20px;

    overflow: hidden;

    box-shadow:
      0 8px 24px rgb(0 0 0 / 0.12),
      0 24px 64px rgb(0 0 0 / 0.22);
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;

    padding: 1.5rem 2rem;

    border-bottom: 1px solid #ececec;
  }

  .modal-body {
    flex: 1;

    overflow-y: auto;

    padding: 2rem;

    scrollbar-width: thin;
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 1rem;

    padding: 1.5rem 2rem;

    border-top: 1px solid #ececec;

    background: #fafafa;
  }

  .close {
    width: 40px;
    height: 40px;

    display: grid;
    place-items: center;

    border-radius: 999px;

    border: none;

    background: transparent;

    cursor: pointer;
  }

  .close:hover {
    background: #f2f2f2;
  }

  label {
    display: block;
    margin-bottom: 1.5rem;
    font-weight: 500;
  }

  label:last-child {
    margin-bottom: 0;
  }

  input,
  textarea,
  select {
    width: 100%;
    margin-top: 0.5rem;
    padding: 0.5rem;
    box-sizing: border-box;
  }

  textarea {
    min-height: 8rem;
    resize: vertical;
  }

  .modal-footer button {
    min-width: 8rem;
    padding: 0.5rem 1rem;
    cursor: pointer;
  }
</style>
