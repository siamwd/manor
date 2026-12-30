import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api, { tokens } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const loadUser = useCallback(async () => {
    if (!tokens.access && !tokens.refresh) {
      setUser(null);
      setReady(true);
      return null;
    }
    try {
      const { data } = await api.get("/auth/me/");
      setUser(data);
      return data;
    } catch {
      tokens.clear();
      setUser(null);
      return null;
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    loadUser();
    const onLogout = () => setUser(null);
    window.addEventListener("auth:logout", onLogout);
    return () => window.removeEventListener("auth:logout", onLogout);
  }, [loadUser]);

  const login = useCallback(async (identifier, password) => {
    const { data } = await api.post("/auth/login/", { identifier, password }, { skipAuth: true });
    tokens.set(data.access, data.refresh);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (values) => {
    const { data } = await api.post("/auth/register/", values, { skipAuth: true });
    tokens.set(data.access, data.refresh);
    setUser(data.user);
    return data.user;
  }, []);

  const loginWithTokens = useCallback(
    async (access, refresh) => {
      tokens.set(access, refresh);
      return loadUser();
    },
    [loadUser],
  );

  const logout = useCallback(() => {
    tokens.clear();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, setUser, ready, login, register, logout, loginWithTokens, reload: loadUser }),
    [user, ready, login, register, logout, loginWithTokens, loadUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}

/** What the signed-in staff member may do in a dashboard area: { view, add, change, delete }. */
// eslint-disable-next-line react-refresh/only-export-components
export function useCan(area) {
  const allowed = useContext(AuthContext).user?.permissions || [];
  const can = (action) => allowed.includes(`${area}.${action}`);
  return { view: can("view"), add: can("add"), change: can("change"), delete: can("delete") };
}
