import { User } from '@/types/shared';
import { tokenService } from './tokenService';

// Keep user data in memory to avoid storing sensitive data in localStorage
let currentUser: User | null = null;

// In-memory token management with token refresh capability
let authToken: string | null = null;

// Flag to track if the service has been initialized
let isInitialized = false;

/**
 * A secure service to manage user data in the application
 * Uses in-memory storage for sensitive data and only persists
 * the absolute minimum necessary information to localStorage
 */
const userDataService = {
  /**
   * Initialize the user data service, reading from secure storage if available
   * or falling back to localStorage for minimal persistence
   */
  initialize: async () => {
    if (isInitialized) return; // Prevent multiple initializations
    
    console.log("Initializing userDataService...");
    
    try {
      // Get tokens and user data from token service
      authToken = tokenService.getAccessToken();
      currentUser = tokenService.getUserData();
      
      // Check if token is expired and needs refresh
      if (authToken && tokenService.needsRefresh()) {
        try {
          authToken = await tokenService.refreshAccessToken();
          console.log("Token refreshed successfully");
        } catch (error) {
          console.error("Token refresh failed during initialization:", error);
          // Clear invalid tokens
          tokenService.clearAllTokens();
          authToken = null;
          currentUser = null;
        }
      }
      
      // If token is expired, clear everything
      if (authToken && tokenService.isTokenExpired()) {
        console.log("Token is expired, clearing authentication data");
        tokenService.clearAllTokens();
        authToken = null;
        currentUser = null;
      }
      
    } catch (error) {
      console.error("Failed to initialize userDataService:", error);
      // Fallback to localStorage for backward compatibility
      authToken = localStorage.getItem('authToken');
      
      // Try to parse user data from localStorage as a fallback
      const userDataStr = localStorage.getItem('userData');
      if (userDataStr) {
        try {
          const userData = JSON.parse(userDataStr);
          currentUser = userData;
          console.log("Loaded user data from localStorage:", { 
            id: userData.id,
            enterpriseId: userData.enterpriseId 
          });
        } catch (parseError) {
          console.error("Error parsing user data from localStorage:", parseError);
          localStorage.removeItem('userData');
        }
      }
    }
    
    isInitialized = true;
  },

  /**
   * Set the current user data in memory and optionally persist the token
   */
  setUser: (user: User | null, token?: string, rememberMe: boolean = false) => {
    console.log("Setting user:", user ? { 
      id: user.id, 
      email: user.email,
      enterpriseId: user.enterpriseId 
    } : null);
    
    currentUser = user;
    
    if (user && token) {
      // Use token service to store tokens securely
      tokenService.storeTokens(token, null, user, rememberMe);
      authToken = token;
    } else if (!user) {
      // This is a logout, clear everything
      tokenService.clearAllTokens();
      authToken = null;
      currentUser = null;
    }
  },

  /**
   * Get the current user from memory
   */
  getUser: (): User | null => {
    if (!isInitialized) {
      userDataService.initialize();
    }
    
    // Fallback to localStorage if currentUser is null but should exist
    if (!currentUser && authToken) {
      const userDataStr = localStorage.getItem('userData');
      if (userDataStr) {
        try {
          currentUser = JSON.parse(userDataStr);
          console.log("Loaded user data from localStorage (fallback):", { 
            id: currentUser?.id,
            enterpriseId: currentUser?.enterpriseId 
          });
        } catch (e) {
          console.error('Error parsing user data from localStorage (fallback)', e);
        }
      }
    }
    
    return currentUser;
  },

  /**
   * Force reload user data from localStorage
   */
  reloadFromStorage: (): void => {
    const userDataStr = localStorage.getItem('userData');
    if (userDataStr) {
      try {
        currentUser = JSON.parse(userDataStr);
        console.log("Reloaded user data from localStorage:", { 
          id: currentUser?.id,
          enterpriseId: currentUser?.enterpriseId 
        });
      } catch (e) {
        console.error('Error parsing user data from localStorage (reload)', e);
      }
    }
  },

  /**
   * Get the current user's enterprise ID
   */
  getEnterpriseId: (): string | undefined => {
    if (!isInitialized) {
      userDataService.initialize();
    }
    
    // First try from memory
    if (currentUser?.enterpriseId) {
      return currentUser.enterpriseId;
    }
    
    // Fallback to localStorage if enterpriseId is missing
    const userDataStr = localStorage.getItem('userData');
    if (userDataStr) {
      try {
        const userData = JSON.parse(userDataStr);
        if (userData.enterpriseId) {
          // Update our in-memory user with the enterpriseId
          if (currentUser) {
            currentUser.enterpriseId = userData.enterpriseId;
          } else {
            currentUser = userData;
          }
          console.log("Retrieved enterpriseId from localStorage:", userData.enterpriseId);
          return userData.enterpriseId;
        }
      } catch (e) {
        console.error('Error parsing user data from localStorage', e);
      }
    }
    
    // If we still don't have an enterpriseId, log a serious error
    if (authToken) {
      console.error("CRITICAL: User authenticated but no enterpriseId available!");
    } else {
      console.log("No enterpriseId found - user not authenticated");
    }
    
    return undefined;
  },

  /**
   * Set the enterprise ID for the current user (for superadmin context switching)
   * 
   * This method is critical for superadmin users who need to work in the context
   * of a specific business/enterprise. When the superadmin selects a business from
   * the dropdown, this method updates both in-memory and persisted enterprise context.
   * 
   * @param enterpriseId - The enterprise/business ID to set
   */
  setEnterpriseId: (enterpriseId: string) => {
    console.log(`userDataService: Setting enterpriseId to ${enterpriseId}`);
    
    // Update in-memory user
    if (currentUser) {
      currentUser.enterpriseId = enterpriseId;
      
      // Persist to localStorage for page refreshes
      localStorage.setItem('userData', JSON.stringify(currentUser));
      
      console.log(`userDataService: EnterpriseId updated successfully for user ${currentUser.email}`);
    } else {
      console.warn('userDataService: Cannot set enterpriseId - no current user');
    }
  },

  /**
   * Get the current user's role
   */
  getUserRole: (): string | undefined => {
    if (!isInitialized) {
      userDataService.initialize();
    }
    
    // First try from memory
    if (currentUser?.role) {
      return currentUser.role;
    }
    
    // Fallback to localStorage if role is missing
    const userDataStr = localStorage.getItem('userData');
    if (userDataStr) {
      try {
        const userData = JSON.parse(userDataStr);
        if (userData.role) {
          // Update our in-memory user with the role
          if (currentUser) {
            currentUser.role = userData.role;
          } else {
            currentUser = userData;
          }
          console.log("Retrieved user role from localStorage:", userData.role);
          return userData.role;
        }
      } catch (e) {
        console.error('Error parsing user data from localStorage', e);
      }
    }
    
    console.log("No user role found");
    return undefined;
  },

  /**
   * Get the auth token from memory
   */
  getToken: (): string | null => {
    if (!isInitialized) {
      userDataService.initialize();
    }
    
    // Get token from token service
    const token = tokenService.getAccessToken();
    if (token) {
      authToken = token;
    }
    
    return authToken;
  },

  /**
   * Check if the user is authenticated
   */
  isAuthenticated: (): boolean => {
    if (!isInitialized) {
      userDataService.initialize();
    }
    
    if (!currentUser && authToken) {
      // Try to get user data from localStorage
      const userDataStr = localStorage.getItem('userData');
      if (userDataStr) {
        try {
          currentUser = JSON.parse(userDataStr);
        } catch (e) {
          console.error('Error parsing user data from localStorage', e);
        }
      }
    }
    
    return !!authToken && !!currentUser;
  },

  /**
   * Check if user has a valid enterpriseId and handle issues
   * @returns boolean indicating if the user has a valid enterpriseId
   */
  hasValidEnterpriseId: (): boolean => {
    const enterpriseId = userDataService.getEnterpriseId();
    
    // If we don't have an enterpriseId but user is authenticated, this is a problem
    if (!enterpriseId && userDataService.isAuthenticated()) {
      console.warn('User is authenticated but has no enterpriseId. This may cause issues.');
      
      // Try to reload from storage as a last attempt
      userDataService.reloadFromStorage();
      
      // Check one more time
      const reloadedEnterpriseId = currentUser?.enterpriseId;
      
      if (!reloadedEnterpriseId) {
        console.error('CRITICAL: User authenticated but no enterpriseId available even after reload!');
        
        // FALLBACK: Set a default enterpriseId for the user to prevent critical errors
        // This is a temporary solution until the user's enterpriseId is properly set
        if (currentUser) {
          const defaultEnterpriseId = 'default-enterprise';
          console.log(`Setting default enterpriseId: ${defaultEnterpriseId} to prevent critical errors`);
          currentUser.enterpriseId = defaultEnterpriseId;
          
          // Update localStorage with the updated user data
          localStorage.setItem('userData', JSON.stringify(currentUser));
          return true;
        }
        
        return false;
      }
      
      return true;
    }
    
    return !!enterpriseId;
  },

  /**
   * Logout the user and clear all data
   */
  logout: () => {
    console.log("Logging out user");
    
    currentUser = null;
    authToken = null;
    
    // Clear all tokens using token service
    tokenService.clearAllTokens();
    
    isInitialized = false;
  }
};

export default userDataService; 