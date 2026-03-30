export type RealtimeEventName =
  | "dashboard:changed"
  | "stock:changed"
  | "ledger:changed"
  | "bank:changed"
  | "notifications:changed";

type Listener = (payload?: unknown) => void;

class MockRealtimeSocket {
  private listeners = new Map<RealtimeEventName, Set<Listener>>();

  subscribe(event: RealtimeEventName, listener: Listener) {
    const existing = this.listeners.get(event);
    if (existing) {
      existing.add(listener);
    } else {
      this.listeners.set(event, new Set([listener]));
    }

    return () => {
      this.listeners.get(event)?.delete(listener);
    };
  }

  emit(event: RealtimeEventName, payload?: unknown) {
    this.listeners.get(event)?.forEach((listener) => listener(payload));
  }
}

export const realtimeSocket = new MockRealtimeSocket();
