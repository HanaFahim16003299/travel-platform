'use client';
// Auth context: Habiba Karim (F3, ACC-04, ACC-06, ACC-19)
//
// Holds the logged-in user for the whole app. The login cookies are httpOnly,
// so the browser cannot read them: the only way to know who is logged in is to
// ask the backend (GET /api/auth/me).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { UserRole } from '@/lib/navigation';
import { useToast } from '@/components/ui/Toast';

export interface SessionUser {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  status: string;
  mustChangePassword: boolean;
  assignedProvider?: { type: 'hotel' | 'airline'; providerId: string };
  preferences?: { currency: string; language: string };
}

interface AuthContextValue {
  /** The logged-in user, or null for a guest. */
  user: SessionUser | null;
  /** True until the first "who am I?" answer arrives. */
  loading: boolean;
  login: (email: string, password: string) => Promise<SessionUser>;
  logout: () => Promise<void>;
  /** Ask the backend again (for example after the password changed). */
  refresh: () => Promise<SessionUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ACC-06: the session ends after 30 minutes without activity.
const IDLE_MS = 30 * 60 * 1000;
// While the person is active, tell the backend every 4 minutes so its own 30-minute
// timer does not run out under someone who is still reading or typing.
const KEEPALIVE_MS = 4 * 60 * 1000;
const CHECK_EVERY_MS = 30 * 1000;
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;

// 401 or 403 means "not logged in", which is a normal answer, not an error.
async function fetchMe(): Promise<SessionUser | null> {
  try {
    return await api<SessionUser>('/auth/me');
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return null;
    throw error;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { showToast } = useToast();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const lastActivity = useRef(0);
  const lastPing = useRef(0);

  // First load: find out whether a valid session cookie exists.
  useEffect(() => {
    let cancelled = false;
    fetchMe()
      .then((found) => {
        if (!cancelled) setUser(found);
      })
      .catch(() => {
        // Backend unreachable: treat as a guest. The pages show their own errors.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const refresh = useCallback(async () => {
    lastPing.current = Date.now();
    const found = await fetchMe();
    setUser(found);
    return found;
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api<{ user: SessionUser }>('/auth/login', {
      method: 'POST',
      json: { email: email.trim(), password },
    });
    lastActivity.current = Date.now();
    lastPing.current = Date.now();
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      // Even if the call fails, the person asked to leave: clear the screen state.
    }
    setUser(null);
    router.push('/');
    router.refresh();
  }, [router]);

  const endSession = useCallback(() => {
    setUser(null);
    showToast('Your session expired. Please log in again.', 'info');
    router.replace('/login?expired=1');
  }, [router, showToast]);

  // ACC-06: log out after 30 idle minutes, and keep the backend session alive while active.
  const signedIn = user !== null;
  useEffect(() => {
    if (!signedIn) return;
    lastActivity.current = Date.now();
    const mark = () => {
      lastActivity.current = Date.now();
    };
    const check = () => {
      const now = Date.now();
      if (now - lastActivity.current > IDLE_MS) {
        // Idle too long: end it on the server too, then on screen.
        api('/auth/logout', { method: 'POST' }).catch(() => {});
        endSession();
        return;
      }
      if (lastActivity.current > lastPing.current && now - lastPing.current > KEEPALIVE_MS) {
        refresh()
          .then((found) => {
            if (!found) endSession(); // the backend already ended it
          })
          .catch(() => {
            // Network hiccup: try again at the next check.
          });
      }
    };
    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, mark, { passive: true }));
    const timer = setInterval(check, CHECK_EVERY_MS);
    // A laptop that slept comes back with stale timers: check as soon as the tab is visible.
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, mark));
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [signedIn, endSession, refresh]);

  // ACC-07a / ACC-13: with a temporary password, the only page allowed is "change password".
  useEffect(() => {
    if (user?.mustChangePassword && pathname !== '/change-password') {
      router.replace('/change-password');
    }
  }, [user, pathname, router]);

  const value = useMemo(
    () => ({ user, loading, login, logout, refresh }),
    [user, loading, login, logout, refresh],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside an <AuthProvider>');
  return context;
}
