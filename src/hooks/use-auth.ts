import { useState, useCallback } from "react";

const ADMIN_PASSWORD = "12345";
const SESSION_KEY = "school-auth-session";
const ATTEMPTS_KEY = "school-auth-attempts";
const LOCKOUT_KEY = "school-auth-lockout";
const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION = 60000;

export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return sessionStorage.getItem(SESSION_KEY) === "true";
  });

  const isLockedOut = useCallback(() => {
    const lockoutUntil = Number(localStorage.getItem(LOCKOUT_KEY) || 0);
    if (lockoutUntil > Date.now()) return true;
    if (lockoutUntil > 0) {
      localStorage.removeItem(LOCKOUT_KEY);
      localStorage.removeItem(ATTEMPTS_KEY);
    }
    return false;
  }, []);

  const login = useCallback((password: string): { success: boolean; error?: string } => {
    if (isLockedOut()) {
      return { success: false, error: "تم قفل الحساب مؤقتاً. حاول بعد دقيقة." };
    }

    if (password === ADMIN_PASSWORD) {
      sessionStorage.setItem(SESSION_KEY, "true");
      localStorage.removeItem(ATTEMPTS_KEY);
      localStorage.removeItem(LOCKOUT_KEY);
      setIsAuthenticated(true);
      return { success: true };
    }

    const attempts = Number(localStorage.getItem(ATTEMPTS_KEY) || 0) + 1;
    localStorage.setItem(ATTEMPTS_KEY, String(attempts));

    if (attempts >= MAX_ATTEMPTS) {
      localStorage.setItem(LOCKOUT_KEY, String(Date.now() + LOCKOUT_DURATION));
      return { success: false, error: "تم تجاوز عدد المحاولات. تم قفل الحساب لمدة دقيقة." };
    }

    return { success: false, error: `كلمة المرور غير صحيحة. (${MAX_ATTEMPTS - attempts} محاولات متبقية)` };
  }, [isLockedOut]);

  const logout = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setIsAuthenticated(false);
  }, []);

  return { isAuthenticated, login, logout };
}
