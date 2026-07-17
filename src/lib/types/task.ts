export type TaskStatus = 'pending' | 'completed';

export interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string; // ISO 8601 string, e.g. "2026-07-20T00:00:00.000Z"
  status: TaskStatus;
  userId: string;
}

// Shape used when creating/editing a task, before an id is assigned by RTDB.
export type TaskDraft = Omit<Task, 'id' | 'userId'>;
