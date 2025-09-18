/**
 * Authentication related types for API communication
 */

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  businessName?: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
  businessId?: string;
  createdAt: string;
  lastLogin?: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

export interface AuthError {
  message: string;
  status?: number;
  code?: string;
}

export interface TokenVerificationResponse {
  user: AuthUser;
}

export interface PasswordChangeRequest {
  oldPassword: string;
  newPassword: string;
}

export interface UserProfileUpdateRequest {
  name?: string;
  email?: string;
}
