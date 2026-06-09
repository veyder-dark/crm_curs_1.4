import { createContext, useContext, useState, type ReactNode } from 'react';
import { hashPassword } from '../utils/hash';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  avatar: string;
  passwordHash: string;
  employeeId?: number;
  roleId?: number;
}

interface AuthContextType {
  user: UserProfile | null;
  login: (email: string, password: string) => boolean;
  register: (name: string, email: string, password: string) => boolean;
  logout: () => void;
  updateProfile: (data: Partial<Pick<UserProfile, 'name' | 'phone' | 'avatar'>>) => void;
  changePassword: (oldPassword: string, newPassword: string) => { success: boolean; error?: string };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const PROFILE_KEY = 'upcrm-user-profile';

function loadProfile(): UserProfile | null {
  try {
    const s = localStorage.getItem(PROFILE_KEY);
    if (s) return JSON.parse(s);
  } catch {}
  return null;
}

function saveProfile(profile: UserProfile) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => loadProfile());

  const syncUser = (updated: UserProfile) => {
    setUser(updated);
    saveProfile(updated);
  };

  const login = (email: string, password: string): boolean => {
    const passwordHash = hashPassword(password);
    const saved = loadProfile();
    if (saved && saved.email === email && saved.passwordHash === passwordHash) {
      setUser(saved);
      return true;
    }
    try {
      const empRaw = localStorage.getItem('upcrm-employees');
      if (empRaw) {
        const employees = JSON.parse(empRaw) as Array<{ id: number; name: string; email: string; passwordHash?: string; roleId?: number; archive?: boolean }>;
        const emp = employees.find(e => e.email?.toLowerCase() === email.toLowerCase() && !e.archive);
        if (emp && emp.passwordHash && emp.passwordHash === passwordHash) {
          const newUser: UserProfile = {
            id: `emp-${emp.id}`,
            name: emp.name,
            email: emp.email,
            phone: '',
            role: 'Сотрудник',
            avatar: '',
            passwordHash,
            employeeId: emp.id,
            roleId: emp.roleId,
          };
          setUser(newUser);
          saveProfile(newUser);
          return true;
        }
      }
    } catch {}
    if (email && password) {
      const newUser: UserProfile = {
        id: Date.now().toString(),
        name: email.split('@')[0],
        email,
        phone: '',
        role: 'admin',
        avatar: '',
        passwordHash,
      };
      setUser(newUser);
      saveProfile(newUser);
      return true;
    }
    return false;
  };

  const register = (name: string, email: string, password: string): boolean => {
    if (name && email && password) {
      const newUser: UserProfile = {
        id: Date.now().toString(),
        name,
        email,
        phone: '',
        role: 'user',
        avatar: '',
        passwordHash: hashPassword(password),
      };
      setUser(newUser);
      saveProfile(newUser);
      return true;
    }
    return false;
  };

  const logout = () => setUser(null);

  const updateProfile = (data: Partial<Pick<UserProfile, 'name' | 'phone' | 'avatar'>>) => {
    if (!user) return;
    syncUser({ ...user, ...data });
  };

  const changePassword = (oldPassword: string, newPassword: string): { success: boolean; error?: string } => {
    if (!user) return { success: false, error: 'Не авторизован' };
    if (user.passwordHash !== hashPassword(oldPassword)) return { success: false, error: 'Неверный текущий пароль' };
    if (newPassword.length < 4) return { success: false, error: 'Пароль слишком короткий (минимум 4 символа)' };
    syncUser({ ...user, passwordHash: hashPassword(newPassword) });
    return { success: true };
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateProfile, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}