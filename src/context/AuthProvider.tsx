import React, { createContext, useContext, ReactNode } from 'react';
import { useAuth as useAuthHook } from '@/hooks/useAuth';

// Create a context with a default value that includes all the properties from useAuthHook
// This prevents the "must be used within a provider" error when TypeScript checks the return type
const AuthContext = createContext<ReturnType<typeof useAuthHook> | {
  user: null;
  isLoading: false;
  isAuthenticated: false;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  register: () => Promise<void>;
  resetPassword: () => Promise<void>;
  forgotPassword: () => Promise<void>;
  isLoggingIn: false;
  isLoggingOut: false;
  isRegistering: false;
  isResettingPassword: false;
  isForgettingPassword: false;
  rememberMe: false;
  setRememberMe: () => void;
  getLastLoginInfo: () => null;
  getUserRole: () => undefined;
  hasRole: () => false;
}>({
  user: null,
  isLoading: false,
  isAuthenticated: false,
  login: async () => {},
  logout: async () => {},
  register: async () => {},
  resetPassword: async () => {},
  forgotPassword: async () => {},
  isLoggingIn: false,
  isLoggingOut: false,
  isRegistering: false,
  isResettingPassword: false,
  isForgettingPassword: false,
  rememberMe: false,
  setRememberMe: () => {},
  getLastLoginInfo: () => null,
  getUserRole: () => undefined,
  hasRole: () => false,
});

/**
 * Custom hook to use the auth context
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
};

/**
 * Auth provider component
 */
export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Use the hook directly
  const auth = useAuthHook();
  
  return (
    <AuthContext.Provider value={auth}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider; 