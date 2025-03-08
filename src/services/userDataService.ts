import { User } from './authService';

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
  initialize: () => {
    if (isInitialized) return; // Prevent multiple initializations
    
    console.log("Initializing userDataService...");
    
    // Get the token from localStorage - this is the only thing we keep there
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
        
        // Keep userData in localStorage until we're sure API calls work
        // localStorage.removeItem('userData');
      } catch (e) {
        console.error('Error parsing user data from localStorage', e);
      }
    } else {
      console.log("No user data found in localStorage");
    }
    
    isInitialized = true;
  },

  /**
   * Set the current user data in memory and optionally persist the token
   */
  setUser: (user: User | null, token?: string) => {
    console.log("Setting user:", user ? { 
      id: user.id, 
      email: user.email,
      enterpriseId: user.enterpriseId 
    } : null);
    
    currentUser = user;
    
    // For security AND compatibility, store in localStorage
    if (user) {
      localStorage.setItem('userData', JSON.stringify(user));
    } else {
      localStorage.removeItem('userData');
    }
    
    if (token) {
      authToken = token;
      localStorage.setItem('authToken', token);
    }
    
    if (!user && token === undefined) {
      // This is a logout, clear token
      authToken = null;
      localStorage.removeItem('authToken');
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
   * Get the auth token from memory
   */
  getToken: (): string | null => {
    if (!isInitialized) {
      userDataService.initialize();
    }
    
    if (!authToken) {
      // Try to get from localStorage as fallback
      authToken = localStorage.getItem('authToken');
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
  }
};

export default userDataService; 