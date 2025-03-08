import fetchApi from './api';

// Types for auth requests/responses
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  enterpriseId?: string;
}

export interface EnterpriseRegisterRequest {
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  ice?: string;
  rc?: string;
}

export interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
  role: string;
  enterpriseId?: string;
}

export interface UpdateUserRequest {
  name?: string;
  email?: string;
  password?: string;
  role?: string;
  enterpriseId?: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  enterpriseId?: string;
  role: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// Auth service functions
const authService = {
  // Login user
  login: async (credentials: LoginRequest): Promise<AuthResponse> => {
    return fetchApi('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
  },

  // Register user
  register: async (userData: RegisterRequest): Promise<AuthResponse> => {
    return fetchApi('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  },

  // Register enterprise
  registerEnterprise: async (data: EnterpriseRegisterRequest): Promise<{ enterpriseId: string }> => {
    return fetchApi('/auth/enterprises', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  // Forgot password
  forgotPassword: async (email: string): Promise<void> => {
    return fetchApi('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  },

  // Reset password
  resetPassword: async (token: string, password: string): Promise<void> => {
    return fetchApi('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password })
    });
  },

  // Get current user data
  getCurrentUser: async (): Promise<User> => {
    return fetchApi('/auth/me');
  },

  // Get all users (admin only)
  getAllUsers: async (): Promise<User[]> => {
    return fetchApi('/auth/users');
  },

  // Get users by enterprise (admin only)
  getUsersByEnterprise: async (enterpriseId: string): Promise<User[]> => {
    return fetchApi(`/auth/enterprises/${enterpriseId}/users`);
  },

  // Create user (admin only)
  createAdmin: async (data: CreateUserRequest): Promise<User> => {
    return fetchApi('/auth/users', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  // Create user for enterprise (enterprise admin only)
  createEnterpriseUser: async (enterpriseId: string, data: CreateUserRequest): Promise<User> => {
    return fetchApi(`/auth/enterprises/${enterpriseId}/users`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  // Update user (admin only)
  updateUser: async (userId: string, data: UpdateUserRequest): Promise<User> => {
    return fetchApi(`/auth/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  // Delete user (admin only)
  deleteUser: async (userId: string): Promise<void> => {
    return fetchApi(`/auth/users/${userId}`, {
      method: 'DELETE'
    });
  },

  // Get all enterprises (super admin only)
  getAllEnterprises: async (): Promise<any[]> => {
    return fetchApi('/enterprises');
  },

  // Get a single enterprise by ID
  getEnterprise: async (enterpriseId: string): Promise<any> => {
    return fetchApi(`/enterprises/${enterpriseId}`);
  },

  // Create enterprise (super admin only)
  createEnterprise: async (data: EnterpriseRegisterRequest): Promise<any> => {
    return fetchApi('/enterprises', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },
};

export default authService;
