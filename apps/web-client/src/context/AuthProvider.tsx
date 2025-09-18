import React, { createContext, useContext, ReactNode, useState, useEffect } from 'react';
import authService from '@/shared/services/authService';
import { errorService } from '@/shared/services/errorHandling/errorService';
import userDataService from '@/shared/services/userDataService';
import { tokenService } from '@/shared/services/tokenService';
import { setupInterceptors } from '@/shared/services/interceptors/setup';

// Create a context with a default value that includes all the properties from useAuthHook
// This prevents the "must be used within a provider" error when TypeScript checks the return type
const AuthContext = createContext<{
  user: null | {
    id: string;
    email: string;
    name: string;
    role: string;
    businessId: string | null;
    createdAt: string;
    lastLogin: string | null;
  };
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: { email: string; password: string; remember?: boolean }) => Promise<void>;
  logout: () => Promise<void>;
  register: (userData: { email: string; password: string; name: string; enterpriseId?: string }) => Promise<void>;
  getProfile: () => Promise<void>;
  isLoggingIn: boolean;
  isLoggingOut: boolean;
  isRegistering: boolean;
  rememberMe: boolean;
  setRememberMe: (value: boolean) => void;
  getLastLoginInfo: () => string | null;
  getUserRole: () => string | undefined;
  hasRole: (role: string) => boolean;
  refreshToken: () => Promise<boolean>;
  checkTokenStatus: () => Promise<boolean>;
}>({
  user: null,
  isLoading: false,
  isAuthenticated: false,
  login: async () => {},
  logout: async () => {},
  register: async () => {},
  getProfile: async () => {},
  isLoggingIn: false,
  isLoggingOut: false,
  isRegistering: false,
  rememberMe: false,
  setRememberMe: () => {},
  getLastLoginInfo: () => null,
  getUserRole: () => undefined,
  hasRole: () => false,
  refreshToken: async () => false,
  checkTokenStatus: async () => false,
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
  const [user, setUser] = useState<null | {
    id: string;
    email: string;
    name: string;
    role: string;
    businessId: string | null;
    createdAt: string;
    lastLogin: string | null;
  }>(null);
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const [isRegistering, setIsRegistering] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(false);

  // Initialize services and check for existing token on mount
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // Setup HTTP interceptors
        setupInterceptors();
        
        // Initialize user data service
        await userDataService.initialize();
        
        // Check for existing authentication using token service
        const tokenInfo = tokenService.getTokenInfo();
        const currentUser = userDataService.getUser();
        
        if (tokenInfo.isValid && !tokenInfo.isExpired && currentUser) {
          setUser(currentUser);
          setIsAuthenticated(true);
          
          // Check if token needs refresh
          if (tokenInfo.needsRefresh) {
            try {
              await tokenService.refreshAccessToken();
              console.log('Token refreshed during initialization');
            } catch (error) {
              console.error('Token refresh failed during initialization:', error);
              // Clear invalid tokens
              tokenService.clearAllTokens();
              userDataService.logout();
              setUser(null);
              setIsAuthenticated(false);
            }
          }
        } else if (tokenInfo.isExpired) {
          // Clear expired tokens
          tokenService.clearAllTokens();
          userDataService.logout();
          setUser(null);
          setIsAuthenticated(false);
        }
      } catch (error) {
        console.error('Failed to initialize authentication:', error);
        // Clear any corrupted data
        tokenService.clearAllTokens();
        userDataService.logout();
        setUser(null);
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (credentials: { email: string; password: string; remember?: boolean }) => {
    setIsLoggingIn(true);
    
    try {
      const response = await authService.login({
        email: credentials.email,
        password: credentials.password
      });
      
      if (response.success && response.data) {
        const { token, user } = response.data;
        
        // Store user data using userDataService with token service
        userDataService.setUser(user, token, credentials.remember || false);
        
        // Update remember me state
        setRememberMe(credentials.remember || false);
        
        setUser(user);
        setIsAuthenticated(true);
        
        console.log('Login successful:', { 
          userId: user.id, 
          email: user.email,
          rememberMe: credentials.remember 
        });
      } else {
        throw new Error(response.message || 'Login failed');
      }
    } catch (error) {
      const context = errorService.createErrorContext(
        '/auth/login',
        'POST',
        { email: credentials.email }
      );
      await errorService.handleError(error, context);
      throw error;
    } finally {
      setIsLoggingIn(false);
    }
  };

  const logout = async () => {
    setIsLoggingOut(true);
    
    try {
      // Clear all authentication data
      tokenService.clearAllTokens();
      userDataService.logout();
      
      // Reset state
      setUser(null);
      setIsAuthenticated(false);
      setRememberMe(false);
      
      console.log('Logout successful');
    } catch (error) {
      const context = errorService.createErrorContext(
        '/auth/logout',
        'POST'
      );
      await errorService.handleError(error, context);
      throw error;
    } finally {
      setIsLoggingOut(false);
    }
  };

  const register = async (userData: { email: string; password: string; name: string; enterpriseId?: string }) => {
    setIsRegistering(true);
    
    try {
      const response = await authService.register({
        email: userData.email,
        password: userData.password,
        name: userData.name,
        enterpriseId: userData.enterpriseId
      });
      
      if (response.success && response.data) {
        const { token, user } = response.data;
        
        // Store user data using userDataService with token service
        userDataService.setUser(user, token, rememberMe);
        
        setUser(user);
        setIsAuthenticated(true);
        
        console.log('Registration successful:', { 
          userId: user.id, 
          email: user.email,
          enterpriseId: userData.enterpriseId 
        });
      } else {
        throw new Error(response.message || 'Registration failed');
      }
    } catch (error) {
      const context = errorService.createErrorContext(
        '/auth/register',
        'POST',
        { email: userData.email, name: userData.name }
      );
      await errorService.handleError(error, context);
      throw error;
    } finally {
      setIsRegistering(false);
    }
  };

  const getProfile = async () => {
    try {
      const profile = await authService.getProfile();
      setUser(profile);
    } catch (error) {
      const context = errorService.createErrorContext(
        '/users/profile',
        'GET'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  };

  const getLastLoginInfo = () => {
    return user?.lastLogin || null;
  };

  const getUserRole = () => {
    return user?.role;
  };

  const hasRole = (role: string) => {
    return user?.role === role;
  };

  /**
   * Refresh authentication token
   */
  const refreshToken = async (): Promise<boolean> => {
    try {
      const newToken = await tokenService.refreshAccessToken();
      if (newToken) {
        console.log('Token refreshed successfully');
        return true;
      }
      return false;
    } catch (error) {
      console.error('Token refresh failed:', error);
      // Clear invalid tokens and logout user
      tokenService.clearAllTokens();
      userDataService.logout();
      setUser(null);
      setIsAuthenticated(false);
      return false;
    }
  };

  /**
   * Check token status and refresh if needed
   */
  const checkTokenStatus = async (): Promise<boolean> => {
    try {
      const tokenInfo = tokenService.getTokenInfo();
      
      if (!tokenInfo.isValid || tokenInfo.isExpired) {
        // Token is invalid or expired, clear authentication
        tokenService.clearAllTokens();
        userDataService.logout();
        setUser(null);
        setIsAuthenticated(false);
        return false;
      }
      
      if (tokenInfo.needsRefresh) {
        // Token needs refresh
        return await refreshToken();
      }
      
      return true;
    } catch (error) {
      console.error('Token status check failed:', error);
      return false;
    }
  };

  const auth = {
    user,
    isLoading,
    isAuthenticated,
    login,
    logout,
    register,
    getProfile,
    isLoggingIn,
    isLoggingOut,
    isRegistering,
    rememberMe,
    setRememberMe,
    getLastLoginInfo,
    getUserRole,
    hasRole,
    refreshToken,
    checkTokenStatus,
  };

  return (
    <AuthContext.Provider value={auth}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
