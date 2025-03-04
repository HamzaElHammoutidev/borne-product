
import fetchApi from './api';

// Types for auth requests/responses
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  enterpriseId?: string;
}

export interface EnterpriseRegisterRequest {
  name: string;
  email?: string;
  ice?: string;
  rc?: string;
  address?: string;
  phone?: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  enterpriseId?: string;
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
  registerEnterprise: async (enterpriseData: EnterpriseRegisterRequest): Promise<{ enterpriseId: string }> => {
    return fetchApi('/auth/enterprises', {
      method: 'POST',
      body: JSON.stringify(enterpriseData)
    });
  },

  // Forgot password
  forgotPassword: async (email: string): Promise<{ message: string }> => {
    return fetchApi('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  },

  // Reset password
  resetPassword: async (token: string, password: string): Promise<{ message: string }> => {
    return fetchApi('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password })
    });
  },

  // Get current user data
  getCurrentUser: async (): Promise<User> => {
    return fetchApi('/auth/me');
  },
};

export default authService;
