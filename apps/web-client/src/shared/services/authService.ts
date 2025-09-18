import { httpClient } from './interceptors/httpClient';
import { errorService } from './errorHandling/errorService';
import { RequestValidator } from '../validation/requestValidator';
import { ResponseValidator } from '../validation/responseValidator';
import { validationSchemas } from '../validation/validationSchemas';
import { loadingService, withLoading, LOADING_OPERATIONS } from './loadingService';
import { 
  LoginRequest, 
  RegisterRequest, 
  ForgotPasswordRequest, 
  ResetPasswordRequest,
  AuthResponse,
  ApiResponse,
  TokenVerificationResponse,
  PasswordChangeRequest,
  UserProfileUpdateRequest,
  AuthError
} from '../types/auth';

/**
 * Enterprise-grade authentication service for handling API requests
 * Provides comprehensive authentication operations with proper error handling
 */
class AuthenticationService {
  private readonly baseEndpoint = '/auth';

  /**
   * Authenticate user with email and password
   * @param credentials Login credentials
   * @returns Promise with authentication response containing JWT token and user data
   */
  async login(credentials: LoginRequest): Promise<ApiResponse<AuthResponse>> {
    return withLoading(
      LOADING_OPERATIONS.LOGIN,
      async (credentials: LoginRequest) => {
        // Validate request data
        const validation = RequestValidator.validateLoginRequest(credentials);
        if (!validation.success) {
          throw new Error(`Validation failed: ${validation.errors?.map(e => e.message).join(', ')}`);
        }

        const response = await httpClient.post<ApiResponse<AuthResponse>>(
          `${this.baseEndpoint}/login`,
          validation.data || credentials
        );

        // Validate response data
        const responseValidation = ResponseValidator.validateAuthResponse(response.data);
        if (!responseValidation.success) {
          console.warn('Response validation failed:', responseValidation.errors);
        }

        return response;
      },
      {
        onError: async (error) => {
          const context = errorService.createErrorContext(
            `${this.baseEndpoint}/login`,
            'POST',
            credentials
          );
          await errorService.handleError(error, context);
        }
      }
    )(credentials);
  }

  /**
   * Register a new user account
   * @param userData Registration data
   * @returns Promise with authentication response
   */
  async register(userData: RegisterRequest): Promise<ApiResponse<AuthResponse>> {
    return withLoading(
      LOADING_OPERATIONS.REGISTER,
      async (userData: RegisterRequest) => {
        // Validate request data
        const validation = RequestValidator.validateRegisterRequest(userData);
        if (!validation.success) {
          throw new Error(`Validation failed: ${validation.errors?.map(e => e.message).join(', ')}`);
        }

        const response = await httpClient.post<ApiResponse<AuthResponse>>(
          `${this.baseEndpoint}/register`,
          validation.data || userData
        );

        // Validate response data
        const responseValidation = ResponseValidator.validateAuthResponse(response.data);
        if (!responseValidation.success) {
          console.warn('Response validation failed:', responseValidation.errors);
        }

        return response;
      },
      {
        onError: async (error) => {
          const context = errorService.createErrorContext(
            `${this.baseEndpoint}/register`,
            'POST',
            userData
          );
          await errorService.handleError(error, context);
        }
      }
    )(userData);
  }

  /**
   * Request password reset for user
   * @param request Forgot password request
   * @returns Promise indicating success
   */
  async requestPasswordReset(request: ForgotPasswordRequest): Promise<void> {
    try {
      await httpClient.post(
        `${this.baseEndpoint}/forgot-password`,
        request
      );
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/forgot-password`,
        'POST',
        request
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Reset password using reset token
   * @param request Reset password request with token and new password
   * @returns Promise indicating success
   */
  async resetPassword(request: ResetPasswordRequest): Promise<void> {
    try {
      await httpClient.post(
        `${this.baseEndpoint}/reset-password`,
        request
      );
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/reset-password`,
        'POST',
        request
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Verify JWT token and get current user information
   * @returns Promise with current user data
   */
  async verifyToken(): Promise<TokenVerificationResponse> {
    try {
      const response = await httpClient.get<TokenVerificationResponse>(
        `${this.baseEndpoint}/verify`
      );

      return response;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/verify`,
        'GET'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Check authentication service health
   * @returns Promise with health status
   */
  async checkHealth(): Promise<{ status: string }> {
    try {
      const response = await httpClient.get<{ status: string }>(
        `${this.baseEndpoint}/health`
      );

      return response;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/health`,
        'GET'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Change user password (authenticated endpoint)
   * @param request Password change request
   * @returns Promise indicating success
   */
  async changePassword(request: PasswordChangeRequest): Promise<void> {
    try {
      await httpClient.post(
        '/users/change-password',
        request
      );
    } catch (error) {
      const context = errorService.createErrorContext(
        '/users/change-password',
        'POST',
        request
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Update user profile (authenticated endpoint)
   * @param request Profile update request
   * @returns Promise with updated user data
   */
  async updateProfile(request: UserProfileUpdateRequest): Promise<AuthResponse> {
    try {
      const response = await httpClient.put<AuthResponse>(
        '/users/profile',
        request
      );

      return response;
    } catch (error) {
      const context = errorService.createErrorContext(
        '/users/profile',
        'PUT',
        request
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Get user profile (authenticated endpoint)
   * @returns Promise with user profile data
   */
  async getProfile(): Promise<TokenVerificationResponse> {
    try {
      const response = await httpClient.get<TokenVerificationResponse>(
        '/users/profile'
      );

      return response;
    } catch (error) {
      const context = errorService.createErrorContext(
        '/users/profile',
        'GET'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Logout user (clear local session)
   * Note: This is a client-side operation as JWT tokens are stateless
   * @returns Promise indicating success
   */
  async logout(): Promise<void> {
    try {
      // JWT tokens are stateless, so logout is handled client-side
      // Clear any local storage or session data
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      sessionStorage.removeItem('authToken');
      sessionStorage.removeItem('user');
    } catch (error) {
      const context = errorService.createErrorContext(
        '/auth/logout',
        'POST'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }


  /**
   * Check if user is authenticated by verifying token
   * @returns Promise with authentication status
   */
  async isAuthenticated(): Promise<boolean> {
    try {
      await this.verifyToken();
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Refresh authentication token (if refresh token mechanism is implemented)
   * @returns Promise with new token
   */
  async refreshToken(): Promise<string> {
    try {
      // This would be implemented if refresh tokens are used
      // For now, JWT tokens are long-lived and don't need refresh
      throw new Error('Token refresh not implemented');
    } catch (error) {
      const context = errorService.createErrorContext(
        '/auth/refresh',
        'POST'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }
}

// Export singleton instance
const authService = new AuthenticationService();
export default authService;
