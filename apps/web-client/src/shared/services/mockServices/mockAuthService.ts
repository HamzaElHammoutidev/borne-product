import { v4 as uuidv4 } from 'uuid';
import { User } from '../../types/shared';
import { mockUsers } from '../mockData/users';
import userDataService from '../userDataService';

// Clone the users array to avoid mutating the original
let users = [...mockUsers];

// Login
const login = async (email: string, password: string): Promise<{ user: User, token: string }> => {
  // In mock mode, accept any password but require a valid email
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  
  if (!user) {
    throw new Error('Invalid email or password');
  }
  
  // Generate a mock token
  const token = `mock-token-${uuidv4()}`;
  
  // Store user data in the service
  userDataService.setUser(user, token);
  
  return { user, token };
};

// Register
const register = async (email: string, password: string, name?: string): Promise<{ user: User, token: string }> => {
  // Check if user already exists
  const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  
  if (existingUser) {
    throw new Error('Email already in use');
  }
  
  // Create a new user (default to regular user role)
  const newUser: User = {
    id: `usr-${uuidv4().substring(0, 8)}`,
    email,
    name: name || email.split('@')[0],
    role: 'user',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  users.push(newUser);
  
  // Generate a mock token
  const token = `mock-token-${uuidv4()}`;
  
  // Store user data in the service
  userDataService.setUser(newUser, token);
  
  return { user: newUser, token };
};

// Logout
const logout = async (): Promise<void> => {
  // Clear user data from the service
  userDataService.setUser(null);
};

// Check if user is authenticated
const isAuthenticated = async (): Promise<boolean> => {
  return userDataService.isAuthenticated();
};

// Get current user
const getCurrentUser = async (): Promise<User | null> => {
  const user = userDataService.getUser();
  
  if (!user) {
    return null;
  }
  
  return { ...user };
};

// Update user
const updateUser = async (userId: string, userData: Partial<User>): Promise<User> => {
  const currentUser = userDataService.getUser();
  
  // Only allow users to update their own data or admins to update any user
  if (!currentUser || (currentUser.id !== userId && currentUser.role !== 'admin' && currentUser.role !== 'superadmin')) {
    throw new Error('You do not have permission to update this user');
  }
  
  const userIndex = users.findIndex(u => u.id === userId);
  
  if (userIndex === -1) {
    throw new Error(`User with ID ${userId} not found`);
  }
  
  const user = users[userIndex];
  
  // Don't allow changing role unless current user is admin or superadmin
  if (userData.role && currentUser.role !== 'admin' && currentUser.role !== 'superadmin') {
    delete userData.role;
  }
  
  const updatedUser = {
    ...user,
    ...userData,
    updatedAt: new Date().toISOString(),
  };
  
  users[userIndex] = updatedUser;
  
  // Update current user data if updating self
  if (currentUser.id === userId) {
    userDataService.setUser(updatedUser);
  }
  
  return { ...updatedUser };
};

// Change password
const changePassword = async (oldPassword: string, newPassword: string): Promise<void> => {
  const user = userDataService.getUser();
  
  if (!user) {
    throw new Error('User not authenticated');
  }
  
  // In mock mode, we don't actually verify the old password or store the new one
  console.log('Password changed successfully (mock)');
};

// Request password reset
const requestPasswordReset = async (email: string): Promise<void> => {
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  
  if (!user) {
    // Don't reveal if email exists for security reasons
    return;
  }
  
  console.log(`Password reset email sent to ${email} (mock)`);
};

// Reset password
const resetPassword = async (resetToken: string, newPassword: string): Promise<void> => {
  // In mock mode, accept any token
  if (!resetToken) {
    throw new Error('Invalid reset token');
  }
  
  console.log('Password reset successfully (mock)');
};

export default {
  login,
  register,
  logout,
  isAuthenticated,
  getCurrentUser,
  updateUser,
  changePassword,
  requestPasswordReset,
  resetPassword,
}; 