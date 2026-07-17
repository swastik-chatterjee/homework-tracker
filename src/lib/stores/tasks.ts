import { writable, type Readable } from 'svelte/store';
import {
  ref,
  push,
  set,
  update as dbUpdate,
  remove,
  query,
  orderByChild,
  equalTo,
  onValue,
  off,
  type Unsubscribe
} from 'firebase/database';
import { db } from '../firebase';
import { authStore } from './auth';
import type { Task, TaskDraft } from '../types/task';

export interface TasksState {
  tasks: Task[];
  loading: boolean;
  error: string | null;
}

function sortByDueDate(tasks: Task[]): Task[] {
  return [...tasks].sort(
    (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
  );
}

function createTasksStore(): Readable<TasksState> & {
  addTask: (draft: TaskDraft) => Promise<void>;
  updateTask: (id: string, draft: TaskDraft) => Promise<void>;
  toggleStatus: (task: Task) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
} {
  const { subscribe, set: setState, update: updateState } = writable<TasksState>({
    tasks: [],
    loading: true,
    error: null
  });

  let detachListener: Unsubscribe | null = null;
  let currentUserId: string | null = null;

  // React to auth changes: attach a scoped RTDB listener for the signed-in
  // user, and detach it (and clear local state) on sign-out.
  authStore.subscribe(({ user, loading: authLoading }) => {
    if (authLoading) return;

    const uid = user?.uid ?? null;
    if (uid === currentUserId) return; // no change
    currentUserId = uid;

    // Tear down any previous listener before attaching a new one.
    if (detachListener) {
      detachListener();
      detachListener = null;
    }

    if (!uid) {
      setState({ tasks: [], loading: false, error: null });
      return;
    }

    setState({ tasks: [], loading: true, error: null });

    const tasksQuery = query(ref(db, 'tasks'), orderByChild('userId'), equalTo(uid));

    const handleValue = onValue(
      tasksQuery,
      (snapshot) => {
        const raw = snapshot.val() as Record<string, Omit<Task, 'id'>> | null;
        const tasks: Task[] = raw
          ? Object.entries(raw).map(([id, value]) => ({ id, ...value }))
          : [];
        setState({ tasks: sortByDueDate(tasks), loading: false, error: null });
      },
      (err) => {
        setState({ tasks: [], loading: false, error: err.message });
      }
    );

    detachListener = () => off(tasksQuery, 'value', handleValue);
  });

  async function addTask(draft: TaskDraft): Promise<void> {
    if (!currentUserId) throw new Error('You must be signed in to add a task.');
    try {
      const tasksRef = ref(db, 'tasks');
      const newRef = push(tasksRef);
      const task: Omit<Task, 'id'> = { ...draft, userId: currentUserId };
      await set(newRef, task);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add task.';
      updateState((state) => ({ ...state, error: message }));
      throw err;
    }
  }

  async function updateTask(id: string, draft: TaskDraft): Promise<void> {
    if (!currentUserId) throw new Error('You must be signed in to edit a task.');
    try {
      await dbUpdate(ref(db, `tasks/${id}`), { ...draft });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update task.';
      updateState((state) => ({ ...state, error: message }));
      throw err;
    }
  }

  async function toggleStatus(task: Task): Promise<void> {
    const nextStatus = task.status === 'pending' ? 'completed' : 'pending';
    try {
      await dbUpdate(ref(db, `tasks/${task.id}`), { status: nextStatus });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update task status.';
      updateState((state) => ({ ...state, error: message }));
      throw err;
    }
  }

  async function deleteTask(id: string): Promise<void> {
    try {
      await remove(ref(db, `tasks/${id}`));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete task.';
      updateState((state) => ({ ...state, error: message }));
      throw err;
    }
  }

  return { subscribe, addTask, updateTask, toggleStatus, deleteTask };
}

export const tasksStore = createTasksStore();
