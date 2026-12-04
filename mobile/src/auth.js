import * as SecureStore from "expo-secure-store";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { request } from "./api";

const KEY = "gems_token";
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    SecureStore.getItemAsync(KEY).then((stored) => {
      setToken(stored);
      setReady(true);
    });
  }, []);

  const login = useCallback(async (candidate) => {
    try {
      const res = await request("/api/bookmarks", { token: candidate });
      if (res.status !== 200) return false;
    } catch {
      return false;
    }
    await SecureStore.setItemAsync(KEY, candidate);
    setToken(candidate);
    return true;
  }, []);

  const logout = useCallback(async () => {
    await SecureStore.deleteItemAsync(KEY);
    setToken(null);
  }, []);

  const value = useMemo(() => ({ token, ready, login, logout }), [token, ready, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
