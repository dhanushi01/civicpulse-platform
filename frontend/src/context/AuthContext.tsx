import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import type { ReactNode } from "react";
import { ApiError, request } from "../lib/api";
import type { User } from "../types";

interface AuthResult {
  user: User;
  accessToken: string;
}

interface AuthContextValue {
  user: User | null;
  accessToken: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateCurrentUser: (user: User) => void;
  api: <T>(path: string, init?: RequestInit) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const acceptSession = useCallback((result: AuthResult) => {
    setUser(result.user);
    setAccessToken(result.accessToken);
  }, []);

  useEffect(() => {
    let active = true;
    request<AuthResult>("/auth/refresh", undefined, { method: "POST" })
      .then((result) => {
        if (active) acceptSession(result);
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setAccessToken(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [acceptSession]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await request<AuthResult>("/auth/login", undefined, {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    acceptSession(result);
  }, [acceptSession]);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const result = await request<AuthResult>("/auth/register", undefined, {
      method: "POST",
      body: JSON.stringify({ name, email, password })
    });
    acceptSession(result);
  }, [acceptSession]);

  const logout = useCallback(async () => {
    try {
      await request("/auth/logout", accessToken ?? undefined, { method: "POST" });
    } finally {
      setUser(null);
      setAccessToken(null);
    }
  }, [accessToken]);

  const updateCurrentUser = useCallback((updatedUser: User) => {
    setUser(updatedUser);
  }, []);

  const api = useCallback(async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
    try {
      return await request<T>(path, accessToken ?? undefined, init);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;

      let refreshed: AuthResult;
      try {
        refreshed = await request<AuthResult>("/auth/refresh", undefined, { method: "POST" });
      } catch (refreshError) {
        setUser(null);
        setAccessToken(null);
        throw refreshError;
      }
      acceptSession(refreshed);
      return request<T>(path, refreshed.accessToken, init);
    }
  }, [accessToken, acceptSession]);

  const value = useMemo(
    () => ({ user, accessToken, loading, login, register, logout, updateCurrentUser, api }),
    [user, accessToken, loading, login, register, logout, updateCurrentUser, api]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
