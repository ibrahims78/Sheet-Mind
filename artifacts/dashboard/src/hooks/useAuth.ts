import { useState, useCallback } from "react";

interface AuthState {
  token: string | null;
  user: { id: number; username: string; mustChangePassword: boolean } | null;
}

let _state: AuthState = { token: null, user: null };
const _listeners = new Set<() => void>();

function notify() { _listeners.forEach(fn => fn()); }

export function setAuth(token: string, user: AuthState["user"]) {
  _state = { token, user };
  notify();
}

export function clearAuth() {
  _state = { token: null, user: null };
  notify();
}

export function getToken(): string | null { return _state.token; }

export function useAuth() {
  const [, rerender] = useState(0);
  const subscribe = useCallback(() => {
    const fn = () => rerender(n => n + 1);
    _listeners.add(fn);
    return () => { _listeners.delete(fn); };
  }, []);

  // subscribe on first render
  useState(() => { subscribe(); });

  return {
    token: _state.token,
    user: _state.user,
    isAuthenticated: !!_state.token,
    logout: clearAuth,
  };
}
