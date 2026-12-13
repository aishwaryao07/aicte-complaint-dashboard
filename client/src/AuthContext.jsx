import { createContext, useContext, useState } from 'react';
import { api, saveSession, clearSession } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user'));
    } catch {
      return null;
    }
  });

  const finish = ({ token, user: u }) => {
    saveSession(token, u);
    setUser(u);
    return u;
  };

  const login = async (email, password) =>
    finish(await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }));

  const register = async (form) =>
    finish(await api('/api/auth/register', { method: 'POST', body: JSON.stringify(form) }));

  const logout = () => {
    clearSession();
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);