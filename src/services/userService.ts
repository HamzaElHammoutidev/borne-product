
import fetchApi from './api';
import { User } from './authService';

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
};

export default userService;
