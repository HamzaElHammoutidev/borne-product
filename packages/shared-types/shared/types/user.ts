/**
 * User type definitions shared between frontend and backend
 */

/**
 * User roles
 */
export type UserRole = 'superadmin' | 'admin' | 'user';

/**
 * User structure
 */
export interface User {
  id: string;
  email: string;
  name: string;
  enterpriseId?: string;
  role: UserRole;
  createdAt: string | Date;
  lastLogin?: string | Date;
}

/**
 * User with password for authentication
 */
export interface UserWithPassword extends User {
  password: string;
}

/**
 * Used for user registration
 */
export interface RegisterUserInput {
  email: string;
  password: string;
  name: string;
  enterpriseId?: string;
  role?: UserRole;
}

/**
 * Used for user login
 */
export interface LoginInput {
  email: string;
  password: string;
}

/**
 * Login response
 */
export interface LoginResponse {
  user: User;
  token: string;
} 