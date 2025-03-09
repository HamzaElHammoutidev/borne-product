import fetchApi from './api';
import { User, UpdateUserInput } from '@bizsecure/shared';

// Get user profile
const getUserProfile = async (): Promise<User> => {
  return fetchApi('/users/profile');
};

// Update user profile
const updateUserProfile = async (data: UpdateUserInput): Promise<User> => {
  return fetchApi('/users/profile', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
};

export default {
  getUserProfile,
  updateUserProfile,
};
