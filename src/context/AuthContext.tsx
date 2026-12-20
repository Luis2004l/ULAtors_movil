import { login } from '@/api/auth';
import { setAuthToken, setUnauthorizedHandler } from '@/api/client';
import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface AuthState {
  token: string | null;
  isLoading: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);
const TOKEN_KEY = 'ulators_auth_token';

/** Renderiza el componente AuthProvider. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  /** Ejecuta la lógica de sign out. */
  const signOut = useCallback(async () => {
    setAuthToken(null);
    setToken(null);
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(signOut);
  }, [signOut]);

  useEffect(() => {
    /** Ejecuta la lógica de restore session. */
    const restoreSession = async () => {
      const storedToken = await SecureStore.getItemAsync(TOKEN_KEY);
      if (storedToken) {
        setAuthToken(storedToken);
        setToken(storedToken);
      }
      setIsLoading(false);
    };

    restoreSession();
  }, []);

  /** Ejecuta la lógica de sign in. */
  const signIn = async (username: string, password: string) => {
    const { access_token } = await login(username, password);
    setAuthToken(access_token);
    await SecureStore.setItemAsync(TOKEN_KEY, access_token);
    setToken(access_token);
  };

  return (
    <AuthContext.Provider value={{ token, isLoading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

/** Configura el hook useAuth y expone su estado y acciones. */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth fuera de AuthProvider');
  }
  return context;
};
