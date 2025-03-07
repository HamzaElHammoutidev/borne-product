
import fetchApi from './api';
import { User, UserRole } from './authService';

export interface UserProfileUpdate {
  name?: string;
  email?: string;
  password?: string;
  role?: UserRole;
}

export interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

// Add this export type to ensure compatibility with ClientContext.tsx
export type Client = {
  id: string;
  name: string;
  createdAt: string | Date; // Accept both string and Date to resolve type conflicts
  ice?: string;
  rc?: string;
  address?: string;
  email?: string;
  phone?: string;
};

const userService = {
  // Get user profile
  getUserProfile: async (userId: string): Promise<User> => {
    return fetchApi(`/users/${userId}`);
  },

  // Update user profile
  updateUserProfile: async (userId: string, profileData: UserProfileUpdate): Promise<User> => {
    return fetchApi(`/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(profileData)
    });
  },

  // Get all users (admin only)
  getAllUsers: async (): Promise<User[]> => {
    try {
      return await fetchApi('/users');
    } catch (error) {
      console.error('Failed to fetch users:', error);
      return []; // Return empty array rather than crashing the app
    }
  },
  
  // Create a new user (admin only)
  createUser: async (userData: CreateUserRequest): Promise<User> => {
    return fetchApi('/users', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  },
  
  // Check if superadmin exists
  checkSuperAdminExists: async (): Promise<boolean> => {
    try {
      const response = await fetchApi('/users/check/superadmin');
      return response.exists;
    } catch (error) {
      console.error('Failed to check if superadmin exists:', error);
      return false;
    }
  },
  
  // Ensure superadmin exists, if not create one
  ensureSuperAdmin: async (email: string, password: string, name: string): Promise<void> => {
    try {
      // First check if there are any superadmin users
      const superadminExists = await userService.checkSuperAdminExists();
      
      if (!superadminExists) {
        // Create superadmin if no superadmin exists
        // Using the register endpoint from auth routes
        await fetchApi('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ 
            email, 
            password, 
            name,
            role: 'superadmin'
          })
        });
        console.log('Superadmin user created successfully');
      } else {
        console.log('Superadmin already exists');
      }
    } catch (error) {
      console.error('Failed to check or create superadmin:', error);
      // Don't throw the error further as this is a startup initialization
    }
  },

  // Delete user (admin only)
  deleteUser: async (userId: string): Promise<void> => {
    return fetchApi(`/users/${userId}`, {
      method: 'DELETE'
    });
  }
};

export default userService;
