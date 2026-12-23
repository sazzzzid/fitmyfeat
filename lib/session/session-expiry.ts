/**
 * Shared state for the "Your session ended" dialog. Requests that got a 401 wait here until the
 * user signs in again (they are then sent once more) or gives up (they fail with the 401).
 */
interface Waiter {
  resolve: () => void;
  reject: (reason: unknown) => void;
}

let open = false;
const waiters: Waiter[] = [];
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function isSessionDialogOpen(): boolean {
  return open;
}

/** For useSyncExternalStore. */
export function subscribeSessionDialog(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function openSessionDialog(): void {
  if (open) {
    return;
  }
  open = true;
  emit();
}

/** Opens the dialog once, however many requests wait. */
export function waitForSignIn(): Promise<void> {
  openSessionDialog();
  return new Promise<void>((resolve, reject) => {
    waiters.push({ resolve, reject });
  });
}

/** The same account signed in again. Waiting requests are sent once more. */
export function sessionRestored(): void {
  open = false;
  waiters.splice(0).forEach((waiter) => waiter.resolve());
  emit();
}

/** The user signed out or another account signed in. Waiting requests fail with `reason`. */
export function sessionAbandoned(reason: unknown): void {
  open = false;
  waiters.splice(0).forEach((waiter) => waiter.reject(reason));
  emit();
}
