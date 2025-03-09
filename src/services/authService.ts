import fetchApi from './api';
import { 
  User, 
  LoginInput, 
  RegisterUserInput, 
  LoginResponse, 
  CreateEnterpriseInput,
  UpdateUserInput,
  Enterprise
} from '@bizsecure/shared';

// Auth service functions
const authService = {
  // Login user
  login: async (credentials: LoginInput): Promise<LoginResponse> => {
    return fetchApi('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
  },

  // Register user
  register: async (userData: RegisterUserInput): Promise<LoginResponse> => {
    return fetchApi('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  },

  // Register with enterprise
  registerWithEnterprise: async (
    userData: RegisterUserInput, 
    enterpriseData: CreateEnterpriseInput
  ): Promise<LoginResponse> => {
    return fetchApi('/auth/register-with-enterprise', {
      method: 'POST',
      body: JSON.stringify({
        user: userData,
        enterprise: enterpriseData
      })
    });
  },

  // Register enterprise (for Business Registration page)
  registerEnterprise: async (data: CreateEnterpriseInput): Promise<{ enterpriseId: string }> => {
    return fetchApi('/enterprises', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  // Create enterprise (for admin)
  createEnterprise: async (data: CreateEnterpriseInput): Promise<Enterprise> => {
    return fetchApi('/enterprises', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  // Verify token
  verifyToken: async (): Promise<User> => {
    return fetchApi('/auth/verify');
  },

  // Reset password request
  requestPasswordReset: async (email: string): Promise<{ message: string }> => {
    return fetchApi('/auth/reset-password-request', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  },

  // Reset password with token
  resetPassword: async (token: string, newPassword: string): Promise<{ message: string }> => {
    return fetchApi('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword })
    });
  },

  // Change password (authenticated)
  changePassword: async (currentPassword: string, newPassword: string): Promise<{ message: string }> => {
    return fetchApi('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    });
  },

  // Get all users (admin only)
  getAllUsers: async (): Promise<User[]> => {
    return fetchApi('/users');
  },

  // Create user (admin only) - alias for createUser for backward compatibility
  createAdmin: async (userData: RegisterUserInput): Promise<User> => {
    return authService.createUser(userData);
  },

  // Create user (admin only)
  createUser: async (userData: RegisterUserInput): Promise<User> => {
    return fetchApi('/users', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  },

  // Update user (admin only)
  updateUser: async (userId: string, userData: UpdateUserInput): Promise<User> => {
    return fetchApi(`/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(userData)
    });
  },

  // Delete user (admin only)
  deleteUser: async (userId: string): Promise<void> => {
    return fetchApi(`/users/${userId}`, {
      method: 'DELETE'
    });
  },
  
  // Get all enterprises (super admin only)
  getAllEnterprises: async (): Promise<Enterprise[]> => {
    return fetchApi('/enterprises');
  },
  
  // Get a single enterprise by ID
  getEnterprise: async (enterpriseId: string): Promise<Enterprise> => {
    return fetchApi(`/enterprises/${enterpriseId}`);
  },
  
  // Get users by enterprise (enterprise admin only)
  getUsersByEnterprise: async (enterpriseId: string): Promise<User[]> => {
    console.log(`Fetching users for enterprise ${enterpriseId} from /enterprises/${enterpriseId}/users`);
    return fetchApi(`/enterprises/${enterpriseId}/users`);
  },
  
  // Create user for enterprise (enterprise admin only)
  createEnterpriseUser: async (enterpriseId: string, userData: RegisterUserInput): Promise<User> => {
    console.log(`Creating user for enterprise ${enterpriseId} at /enterprises/${enterpriseId}/users`);
    return fetchApi(`/enterprises/${enterpriseId}/users`, {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  },

  // Add existing user to enterprise (superadmin only)
  addUserToEnterprise: async (userId: string, enterpriseId: string): Promise<User> => {
    return fetchApi(`/users/${userId}/enterprise`, {
      method: 'PUT',
      body: JSON.stringify({ enterpriseId })
    });
  }
};

export default authService;
