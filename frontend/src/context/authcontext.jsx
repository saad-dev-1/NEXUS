/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from "react";
import { authAPI } from "../services/api";
import { useToast } from "./toastcontext";

const AuthContext = createContext();

const readStoredUser = () => {
  try {
    const savedUser = localStorage.getItem("user");
    const token = localStorage.getItem("auth_token");
    if (savedUser && token) return JSON.parse(savedUser);
  } catch {
    localStorage.removeItem("user");
    localStorage.removeItem("auth_token");
  }
  return null;
};

const clearSession = () => {
  localStorage.removeItem("auth_token");
  localStorage.removeItem("user");
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const toast = useToast();

  // The API layer fires this when the server answers 401 (token expired/revoked).
  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      toast.info("Your session expired. Please log in again.");
    };
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, [toast]);

  // Keep tabs in sync: logging out in one tab logs out the others.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "auth_token" || e.key === "user") setUser(readStoredUser());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const startSession = ({ user, token }) => {
    localStorage.setItem("auth_token", token);
    localStorage.setItem("user", JSON.stringify(user));
    setUser(user);
    return { user, token };
  };

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    return startSession(res.data.data);
  };

  // One click into the read-only admin demo.
  const demoAdmin = async () => {
    const res = await authAPI.demoAdmin();
    return startSession(res.data.data);
  };

  const register = async (name, email, password, passwordConfirmation) => {
    const res = await authAPI.register({
      name,
      email,
      password,
      password_confirmation: passwordConfirmation,
    });
    return startSession(res.data.data);
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // Token may already be invalid; local logout still proceeds.
    } finally {
      clearSession();
      setUser(null);
    }
  };

  const updateUser = (newUser) => {
    setUser(newUser);
    localStorage.setItem("user", JSON.stringify(newUser));
  };

  const value = {
    user,
    loading: false,
    isAuthenticated: !!user,
    login,
    demoAdmin,
    register,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
