
import fetchApi from './api';
import { User, UserRole } from './authService';

export interface UserProfileUpdate {
  name?: string;
  email?: string;
  password?: string;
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
    return fetchApi('/users');
  },
};

export default userService;
