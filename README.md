# Homework Tracker

Svelte 5 + Vite + Firebase (Auth + Realtime Database) + Pico.css + Ark UI.

## File structure

```
homework-tracker/
├── database.rules.json        # RTDB security rules (deploy separately, see below)
├── .env.example                # copy to .env and fill in Firebase config
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
└── src/
    ├── main.ts                 # mounts the app, imports Pico.css
    ├── app.css                 # small overrides layered on Pico
    ├── app.d.ts                 # ambient types for import.meta.env
    ├── App.svelte               # session guard: Login vs Dashboard
    └── lib/
        ├── firebase.ts          # single source of truth for app/auth/db instances
        ├── types/
        │   └── task.ts           # Task / TaskDraft interfaces
        ├── stores/
        │   ├── auth.ts           # authStore: user, loading, error + signIn/signOut
        │   └── tasks.ts          # tasksStore: real-time RTDB listener + CRUD
        └── components/
            ├── Login.svelte      # GitHub sign-in screen
            ├── Dashboard.svelte  # task list + "Add task" trigger
            ├── TaskForm.svelte   # Ark UI Dialog modal, add/edit
            └── TaskItem.svelte   # single task card (toggle/edit/delete)
```

## Why the code is organized this way

- **`lib/firebase.ts`** is the only file that touches `initializeApp`/`getAuth`/`getDatabase`. Everything else imports `auth`/`db` from here, so there's one config surface and one place to change providers.
- **Stores own all Firebase I/O.** `authStore` and `tasksStore` are the only places that call the Firebase SDK directly. Components only read store state (`$authStore`, `$tasksStore`) and call the small set of exposed methods (`signInWithGithub`, `addTask`, `toggleStatus`, ...). This keeps `.svelte` files purely presentational and makes the Firebase logic unit-testable in isolation.
- **`tasksStore` reacts to `authStore`.** It subscribes to auth state internally, attaches an RTDB listener scoped to the current `uid` on sign-in, and detaches it on sign-out — so you never get a leaked listener or a flash of another user's data.
- Every store method returns a `Promise` and updates an `error` field on failure, and `TasksState`/`AuthState` both carry a `loading` flag, so components can render loading/error UI declaratively (`{#if $tasksStore.loading}` / `{#if $tasksStore.error}`).

## Data model (RTDB)

```
tasks/
  -Nabc123.../
    title: "Physics problem set 4"
    description: "Chapters 6-7, show your work"
    dueDate: "2026-07-22T00:00:00.000Z"
    status: "pending"
    userId: "gh:8213931"
```

Flat `tasks` collection, keyed by RTDB push IDs. Each record carries its own `userId`, and the client queries with `orderByChild('userId').equalTo(uid)` (see `tasksStore`), sorting the result client-side by `dueDate`.

## Security rules — an important nuance vs. the "obvious" version

The rule shape given in most examples —

```json
{
  "rules": {
    "tasks": {
      "$task_id": {
        ".read": "auth != null && data.child('userId').val() === auth.uid",
        ".write": "auth != null && (!data.exists() || data.child('userId').val() === auth.uid)"
      }
    }
  }
}
```

only secures **direct** reads of a *known* task id (`tasks/-Nabc123`). Realtime Database evaluates `.read` at the exact path being requested; it does not walk into `$task_id` rules to filter a **list/query** read of the parent `tasks` node. Since the app needs to *query* `tasks` by `userId` to build the dashboard, that bare version would make the listener fail with `PERMISSION_DENIED`.

The `database.rules.json` in this project adds one thing on top: a **query-based rule** at the `tasks` level that only grants a list read when the client's query matches `orderByChild('userId').equalTo(auth.uid)` exactly — which is exactly what `tasksStore` does:

```json
".read": "auth != null && query.orderByChild == 'userId' && query.equalTo == auth.uid"
```

This means:
- A signed-in user can list *their own* tasks via the filtered query the app uses.
- They cannot fetch the entire `tasks` collection (no unfiltered `.read`, and no way to query for someone else's `uid`).
- Direct read/write of a specific `tasks/$task_id` still checks per-record ownership, and `.validate` rules enforce the required fields and that `userId` can't be spoofed to another user's uid.
- `.write` on `tasks` itself is `false` — writes always target a specific `tasks/$task_id` path (via `push()`/`set()`/`update()`/`remove()`), so the `$task_id` rule is what actually governs create/update/delete.
- Unauthenticated requests (`auth == null`) are denied everywhere; there's no fallback `.read`/`.write: true` at any level.

### Deploying the rules

**Firebase CLI (recommended, versionable):**

```bash
npm install -g firebase-tools
firebase login
firebase init database   # if you haven't already linked this project
# point database.rules.json at the file in this repo when prompted, or
# make sure firebase.json's "database.rules" field references it:
#   { "database": { "rules": "database.rules.json" } }
firebase deploy --only database
```

**Firebase Console (manual):**
1. Open your project → **Realtime Database** → **Rules** tab.
2. Paste the contents of `database.rules.json`.
3. Click **Publish**.

## Firebase project setup

1. In the [Firebase Console](https://console.firebase.google.com), create a project and add a Web app.
2. **Authentication** → Sign-in method → enable **GitHub**. You'll need a GitHub OAuth App (github.com → Settings → Developer settings → OAuth Apps) with the callback URL Firebase gives you (`https://<project>.firebaseapp.com/__/auth/handler`); paste the resulting Client ID/Secret back into the Firebase GitHub provider config.
3. **Realtime Database** → Create database → start in **locked mode** (rules default to no access), then deploy `database.rules.json` as above.
4. Copy the web app config values into a `.env` file (see `.env.example`) — `databaseURL` is the `https://<project>-default-rtdb.<region>.firebasedatabase.app` URL shown under Realtime Database.

## Run it

```bash
npm install
cp .env.example .env   # fill in your Firebase config
npm run dev
```

## Notes / things you'll likely want to extend

- `TaskForm.svelte` uses Ark UI's `Dialog` (`@ark-ui/svelte`) for the modal — it's headless, so all visible styling comes from Pico.css classes plus the small `.dialog-*` rules in `app.css`. Ark UI's Svelte package is younger than its React/Vue counterparts; pin an exact version and check its changelog if a prop name in `TaskForm.svelte` (`onOpenChange`, `bind:open`) doesn't match what you have installed.
- Delete currently uses `confirm()` for simplicity — swap in an Ark UI `AlertDialog` if you want a styled confirmation instead of the native browser prompt.
- There's no pagination — fine for a personal homework list, but if this ever needs to scale to hundreds of tasks, switch the RTDB query to `limitToFirst`/`limitToLast` with cursor-based paging.
