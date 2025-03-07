
import fetchApi from './api';
import { User, UserRole } from './authService';

export interface UserProfileUpdate {
  name?: string;
  email?: string;
  password?: string;
  role?: UserRole;
}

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
      return await fetchApi('/auth/users');
    } catch (error) {
      console.error('Failed to fetch users:', error);
      return []; // Return empty array rather than crashing the app
    }
  },
  
  // Check if superadmin exists, if not create one
  ensureSuperAdmin: async (email: string, password: string, name: string): Promise<void> => {
    try {
      // First check if there are any users at all
      const users = await fetchApi('/auth/users');
      
      if (!users || users.length === 0 || !users.some(user => user.role === 'superadmin')) {
        // Create superadmin if no superadmin exists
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
    return fetchApi(`/auth/users/${userId}`, {
      method: 'DELETE'
    });
  }
};

export default userService;
