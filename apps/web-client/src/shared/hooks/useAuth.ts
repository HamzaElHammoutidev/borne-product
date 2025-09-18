import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useCallback } from 'react';
import userDataService from '@/services/userDataService';
import storage from '@/lib/storage';
import usePersistentState from './usePersistentState';
import { getAuthService } from '@/services/serviceConfig';

const authService = getAuthService();

// For use with React Query
const QUERY_KEYS = {
  user: ['user'] as const,
  auth: ['auth'] as const,
  permissions: ['permissions'] as const,
};

// Storage keys for persistent state
const STORAGE_KEYS = {
  lastLoginInfo: 'last_login_info',
  rememberMe: 'remember_me_settings',
  sessionHistory: 'session_history',
};

// Assuming authService handles authentication API calls 
// Import or create this service
const authApiService = {
  login: async (credentials: { email: string; password: string }) => {
    try {
      // Call the login API through authService
      const data = await authService.login({
        email: credentials.email,
        password: credentials.password
      });
      
      // Store in userDataService
      userDataService.setUser(data.user, data.token);
      
      return data;
    } catch (error) {
      console.error('Login error:', error);
      
      // Enhanced error handling
      if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
        throw new Error('Could not connect to the server. Please check your network connection or contact support.');
      }
      
      // Handle HTML responses that might occur with proxy issues
      if (error instanceof SyntaxError && error.message.includes('Unexpected token')) {
        throw new Error('Server returned an invalid response. This might be due to a configuration issue. Please contact support.');
      }
      
      throw error;
    }
  },
  
  logout: async () => {
    // Clear user data first to prevent further API calls with the token
    userDataService.setUser(null);
    return { success: true };
  },
  
  register: async (userData: any) => {
    try {
      const data = await authService.register(userData);
      return data;
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  },
  
  resetPassword: async (data: { token: string; password: string }) => {
    try {
      return await authService.resetPassword(data.token, data.password);
    } catch (error) {
      console.error('Password reset error:', error);
      throw error;
    }
  },
  
  forgotPassword: async (email: string) => {
    try {
      return await authService.requestPasswordReset(email);
    } catch (error) {
      console.error('Forgot password error:', error);
      throw error;
    }
  },
  
  // Get current user profile - uses the token from userDataService
  getProfile: async () => {
    try {
      return await authService.verifyToken();
    } catch (error) {
      console.error('Get profile error:', error);
      throw error;
    }
  }
};

/**
 * Custom hook for authentication state
 */
export function useAuth() {
  const queryClient = useQueryClient();
  
  // Use a persistent state for "Remember Me" settings
  const [rememberMe, setRememberMe, rememberMeStatus] = usePersistentState({
    key: STORAGE_KEYS.rememberMe,
    initialValue: false,
    storageType: 'local'
  });

  // Query for current user
  const userQuery = useQuery({
    queryKey: QUERY_KEYS.user,
    queryFn: async () => {
      try {
        // First try to get from userDataService
        const user = userDataService.getUser();
        
        if (user) {
          return user;
        }
        
        // If no user in memory but we have a token, try to fetch profile
        const token = userDataService.getToken();
        
        if (token) {
          try {
            // Fetch fresh user data using the authService
            return await authService.verifyToken();
          } catch (error) {
            console.error('Error fetching user profile:', error);
            // If error, clear the token and throw
            userDataService.setUser(null);
            return null; // Return null instead of throwing
          }
        }
        
        // If no token, return null
        return null;
      } catch (error) {
        console.error('Error in auth query:', error);
        return null; // Return null instead of throwing
      }
    },
    // Don't refetch too often - check once per hour max
    staleTime: 1000 * 60 * 60,
    // Don't retry on 401/403 errors
    retry: (failureCount, error: any) => {
      if (error?.status === 401 || error?.status === 403) {
        return false;
      }
      return failureCount < 3;
    },
    // Initialize with null to avoid undefined
    initialData: null
  });

  // Login mutation
  const loginMutation = useMutation({
    mutationFn: (credentials: { email: string; password: string; remember?: boolean }) => {
      // Store remember me preference
      setRememberMe(!!credentials.remember);
      
      // If remember me is enabled, store the email (but never password)
      if (credentials.remember) {
        storage.setItem(STORAGE_KEYS.lastLoginInfo, { 
          email: credentials.email,
          timestamp: new Date().toISOString()
        }, { 
          storageType: 'local',
          expiry: 1000 * 60 * 60 * 24 * 30 // 30 days
        });
      }
      
      return authApiService.login({
        email: credentials.email,
        password: credentials.password
      });
    },
    onSuccess: (data) => {
      // Add session to history
      const now = new Date().toISOString();
      const sessionHistory = storage.getItem<{ timestamp: string; userId: string }[]>(
        STORAGE_KEYS.sessionHistory
      ) || [];
      
      sessionHistory.push({
        timestamp: now,
        userId: data.user.id
      });
      
      // Limit to last 10 sessions
      while (sessionHistory.length > 10) {
        sessionHistory.shift();
      }
      
      storage.setItem(STORAGE_KEYS.sessionHistory, sessionHistory, {
        encrypt: true,
        storageType: 'local'
      });
      
      // Update user query cache
      queryClient.setQueryData(QUERY_KEYS.user, data.user);
      
      toast.success('Connexion réussie', {
        description: `Bienvenue, ${data.user.name || data.user.email}`
      });
    },
    onError: (error) => {
      console.error('Login error:', error);
      toast.error('Erreur de connexion', {
        description: error instanceof Error ? error.message : 'Identifiants invalides'
      });
    }
  });

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: authApiService.logout,
    onSuccess: () => {
      // Clear React Query cache
      queryClient.clear();
      
      // Reset user state
      queryClient.setQueryData(QUERY_KEYS.user, null);
      
      toast.success('Déconnexion réussie', {
        description: 'Vous avez été déconnecté avec succès'
      });
    },
    onError: (error) => {
      console.error('Logout error:', error);
      
      // Even if API logout fails, clear local state
      userDataService.setUser(null);
      queryClient.setQueryData(QUERY_KEYS.user, null);
      
      toast.error('Erreur lors de la déconnexion', {
        description: 'Vous avez tout de même été déconnecté localement'
      });
    }
  });

  // Register mutation
  const registerMutation = useMutation({
    mutationFn: authApiService.register,
    onSuccess: (data) => {
      toast.success('Inscription réussie', {
        description: 'Votre compte a été créé avec succès'
      });
    },
    onError: (error) => {
      console.error('Registration error:', error);
      toast.error('Erreur d\'inscription', {
        description: error instanceof Error ? error.message : 'Impossible de créer le compte'
      });
    }
  });

  // Reset password mutation
  const resetPasswordMutation = useMutation({
    mutationFn: authApiService.resetPassword,
    onSuccess: () => {
      toast.success('Mot de passe réinitialisé', {
        description: 'Votre mot de passe a été réinitialisé avec succès'
      });
    },
    onError: (error) => {
      console.error('Reset password error:', error);
      toast.error('Erreur de réinitialisation', {
        description: error instanceof Error ? error.message : 'Impossible de réinitialiser le mot de passe'
      });
    }
  });

  // Forgot password mutation
  const forgotPasswordMutation = useMutation({
    mutationFn: authApiService.forgotPassword,
    onSuccess: () => {
      toast.success('Demande envoyée', {
        description: 'Les instructions de réinitialisation ont été envoyées à votre adresse email'
      });
    },
    onError: (error) => {
      console.error('Forgot password error:', error);
      toast.error('Erreur', {
        description: error instanceof Error ? error.message : 'Impossible d\'envoyer les instructions'
      });
    }
  });

  // Get the last login info (for remember me)
  const getLastLoginInfo = useCallback(() => {
    return storage.getItem<{ email: string; timestamp: string }>(STORAGE_KEYS.lastLoginInfo);
  }, []);

  // Check if user is authenticated
  const isAuthenticated = userQuery.data !== null && userDataService.isAuthenticated();
  
  // Get user role
  const getUserRole = useCallback(() => {
    return userQuery.data?.role || userDataService.getUserRole();
  }, [userQuery.data]);
  
  // Check if user has a specific role
  const hasRole = useCallback((role: string | string[]) => {
    const userRole = getUserRole();
    
    if (!userRole) return false;
    
    if (Array.isArray(role)) {
      return role.includes(userRole);
    }
    
    return userRole === role;
  }, [getUserRole]);

  return {
    // User data
    user: userQuery.data,
    isLoading: userQuery.isLoading,
    isAuthenticated,
    
    // Auth operations
    login: loginMutation.mutate,
    logout: logoutMutation.mutate,
    register: registerMutation.mutate,
    resetPassword: resetPasswordMutation.mutate,
    forgotPassword: forgotPasswordMutation.mutate,
    
    // Auth states
    isLoggingIn: loginMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
    isRegistering: registerMutation.isPending,
    isResettingPassword: resetPasswordMutation.isPending,
    isForgettingPassword: forgotPasswordMutation.isPending,
    
    // Remember me
    rememberMe,
    setRememberMe,
    getLastLoginInfo,
    
    // Role management
    getUserRole,
    hasRole,
  };
} 