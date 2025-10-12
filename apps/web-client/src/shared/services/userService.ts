import { httpClient } from './interceptors/httpClient';
import { errorService } from './errorHandling/errorService';
import { ErrorUtils } from './errorHandling/errorUtils';
import { RequestValidator } from '../validation/requestValidator';
import { ResponseValidator } from '../validation/responseValidator';
import { validationSchemas } from '../validation/validationSchemas';
import { 
  UserProfile, 
  UpdateProfileRequest, 
  ChangePasswordRequest,
  UserProfileResponse,
  PasswordChangeResponse,
  ProfileValidationResult,
  UserActivity,
  UserSession,
  SecuritySettings,
  UserStats,
  UserListResponse,
  UserSearchFilters,
  UserExportRequest,
  UserImportRequest,
  UserImportResult,
  BulkUserOperation
} from '../types/userProfile';
import { ErrorCode } from './errorHandling/types';

/**
 * Enterprise User Profile Service
 * Provides comprehensive user profile management with error handling and validation
 */
class UserProfileService {
  private readonly baseEndpoint = '/users';

  /**
   * Get current user profile
   */
  async getProfile(): Promise<UserProfile> {
    try {
      const response = await httpClient.get<UserProfileResponse>(`${this.baseEndpoint}/profile`);
      return response.user;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/profile`,
        'GET'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Update user profile
   */
  async updateProfile(profileData: UpdateProfileRequest): Promise<UserProfile> {
    try {
      // Validate request data using new validation system
      const validation = RequestValidator.validateUpdateProfileRequest(profileData);
      if (!validation.success) {
        throw ErrorUtils.createApiError(
          'Profile validation failed',
          ErrorCode.VALIDATION_ERROR,
          400,
          validation.errors
        );
      }

      const response = await httpClient.patch<UserProfileResponse>(
        `${this.baseEndpoint}/profile`,
        validation.data || profileData
      );

      // Validate response data
      const responseValidation = ResponseValidator.validateUserProfileResponse(response.user);
      if (!responseValidation.success) {
        console.warn('Response validation failed:', responseValidation.errors);
      }

      return response.user;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/profile`,
        'PATCH',
        profileData
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Change user password
   */
  async changePassword(passwordData: ChangePasswordRequest): Promise<PasswordChangeResponse> {
    try {
      // Validate password data
      const validation = this.validatePasswordData(passwordData);
      if (!validation.isValid) {
        throw ErrorUtils.createApiError(
          'Password validation failed',
          ErrorCode.VALIDATION_ERROR,
          400,
          validation.errors
        );
      }

      const response = await httpClient.post<PasswordChangeResponse>(
        `${this.baseEndpoint}/change-password`,
        passwordData
      );
      return response;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/change-password`,
        'POST'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Delete user profile
   */
  async deleteProfile(): Promise<void> {
    try {
      await httpClient.delete(`${this.baseEndpoint}/profile`);
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/profile`,
        'DELETE'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Get user by ID (admin only)
   */
  async getUserById(userId: string): Promise<UserProfile> {
    try {
      const response = await httpClient.get<UserProfileResponse>(
        `${this.baseEndpoint}/${userId}`
      );
      return response.user;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/${userId}`,
        'GET'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Get all users (admin only)
   */
  async getAllUsers(filters?: UserSearchFilters): Promise<UserListResponse> {
    try {
      const queryParams = filters ? this.buildQueryParams(filters) : '';
      const response = await httpClient.get<UserListResponse>(
        `${this.baseEndpoint}${queryParams}`
      );
      return response;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}`,
        'GET',
        undefined,
        filters
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Get users by business ID
   */
  async getUsersByBusinessId(businessId: string): Promise<UserProfile[]> {
    try {
      const response = await httpClient.get<any>(
        `${this.baseEndpoint}/business/${businessId}`
      );
      // Handle the API response format: {success: true, data: [...]}
      return response.data || response || [];
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/business/${businessId}`,
        'GET'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Create a new user (admin only)
   */
  async createUser(userData: any): Promise<UserProfile> {
    try {
      const response = await httpClient.post<UserProfileResponse>(
        `${this.baseEndpoint}`,
        userData
      );
      return response.user || response as any;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}`,
        'POST',
        userData
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Update user by ID (admin only)
   */
  async updateUser(userId: string, userData: any): Promise<UserProfile> {
    try {
      const response = await httpClient.put<UserProfileResponse>(
        `${this.baseEndpoint}/${userId}`,
        userData
      );
      return response.user || response as any;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/${userId}`,
        'PUT',
        userData
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Delete user by ID (admin only)
   */
  async deleteUser(userId: string): Promise<void> {
    try {
      await httpClient.delete(`${this.baseEndpoint}/${userId}`);
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/${userId}`,
        'DELETE'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Delete user by ID (admin only) - Alias for backward compatibility
   */
  async deleteUserById(userId: string): Promise<void> {
    return this.deleteUser(userId);
  }

  /**
   * Get user activity log
   */
  async getUserActivity(userId?: string, limit: number = 50): Promise<UserActivity[]> {
    try {
      const endpoint = userId 
        ? `${this.baseEndpoint}/${userId}/activity`
        : `${this.baseEndpoint}/profile/activity`;
      
      const response = await httpClient.get<UserActivity[]>(
        `${endpoint}?limit=${limit}`
      );
      return response;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/activity`,
        'GET'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Get user sessions
   */
  async getUserSessions(): Promise<UserSession[]> {
    try {
      const response = await httpClient.get<UserSession[]>(
        `${this.baseEndpoint}/profile/sessions`
      );
      return response;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/profile/sessions`,
        'GET'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Terminate user session
   */
  async terminateSession(sessionId: string): Promise<void> {
    try {
      await httpClient.delete(`${this.baseEndpoint}/profile/sessions/${sessionId}`);
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/profile/sessions/${sessionId}`,
        'DELETE'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Get user security settings
   */
  async getSecuritySettings(): Promise<SecuritySettings> {
    try {
      const response = await httpClient.get<SecuritySettings>(
        `${this.baseEndpoint}/profile/security`
      );
      return response;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/profile/security`,
        'GET'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Update security settings
   */
  async updateSecuritySettings(settings: Partial<SecuritySettings>): Promise<SecuritySettings> {
    try {
      const response = await httpClient.patch<SecuritySettings>(
        `${this.baseEndpoint}/profile/security`,
        settings
      );
      return response;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/profile/security`,
        'PATCH',
        settings
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Get user statistics
   */
  async getUserStats(userId?: string): Promise<UserStats> {
    try {
      const endpoint = userId 
        ? `${this.baseEndpoint}/${userId}/stats`
        : `${this.baseEndpoint}/profile/stats`;
      
      const response = await httpClient.get<UserStats>(endpoint);
      return response;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/stats`,
        'GET'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Export users data
   */
  async exportUsers(exportRequest: UserExportRequest): Promise<Blob> {
    try {
      const response = await httpClient.post<Blob>(
        `${this.baseEndpoint}/export`,
        exportRequest,
        {
          headers: {
            'Accept': 'application/octet-stream'
          }
        }
      );
      return response;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/export`,
        'POST',
        exportRequest
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Import users data
   */
  async importUsers(importRequest: UserImportRequest): Promise<UserImportResult> {
    try {
      const formData = new FormData();
      formData.append('file', importRequest.file);
      formData.append('options', JSON.stringify(importRequest.options));

      const response = await httpClient.post<UserImportResult>(
        `${this.baseEndpoint}/import`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      return response;
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/import`,
        'POST'
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Bulk user operations (admin only)
   */
  async bulkUserOperation(operation: BulkUserOperation): Promise<void> {
    try {
      await httpClient.post(`${this.baseEndpoint}/bulk`, operation);
    } catch (error) {
      const context = errorService.createErrorContext(
        `${this.baseEndpoint}/bulk`,
        'POST',
        operation
      );
      await errorService.handleError(error, context);
      throw error;
    }
  }

  /**
   * Check service health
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
   * Validate profile data
   */
  private validateProfileData(data: UpdateProfileRequest): ProfileValidationResult {
    const errors: Array<{ field: string; message: string; code: string }> = [];

    if (data.name !== undefined) {
      if (!data.name || data.name.trim().length < 2) {
        errors.push({
          field: 'name',
          message: 'Name must be at least 2 characters long',
          code: 'INVALID_NAME'
        });
      }
      if (data.name.length > 100) {
        errors.push({
          field: 'name',
          message: 'Name must not exceed 100 characters',
          code: 'NAME_TOO_LONG'
        });
      }
    }

    if (data.email !== undefined) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(data.email)) {
        errors.push({
          field: 'email',
          message: 'Please enter a valid email address',
          code: 'INVALID_EMAIL'
        });
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate password data
   */
  private validatePasswordData(data: ChangePasswordRequest): ProfileValidationResult {
    const errors: Array<{ field: string; message: string; code: string }> = [];

    if (!data.currentPassword) {
      errors.push({
        field: 'currentPassword',
        message: 'Current password is required',
        code: 'MISSING_CURRENT_PASSWORD'
      });
    }

    if (!data.newPassword) {
      errors.push({
        field: 'newPassword',
        message: 'New password is required',
        code: 'MISSING_NEW_PASSWORD'
      });
    } else {
      if (data.newPassword.length < 8) {
        errors.push({
          field: 'newPassword',
          message: 'New password must be at least 8 characters long',
          code: 'PASSWORD_TOO_SHORT'
        });
      }
      if (data.newPassword.length > 128) {
        errors.push({
          field: 'newPassword',
          message: 'New password must not exceed 128 characters',
          code: 'PASSWORD_TOO_LONG'
        });
      }
    }

    if (data.newPassword !== data.confirmPassword) {
      errors.push({
        field: 'confirmPassword',
        message: 'Password confirmation does not match',
        code: 'PASSWORD_MISMATCH'
      });
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Build query parameters from filters
   */
  private buildQueryParams(filters: UserSearchFilters): string {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, String(value));
      }
    });
    
    const queryString = params.toString();
    return queryString ? `?${queryString}` : '';
  }

  /**
   * Update user profile by ID (alias for updateProfile for backward compatibility)
   */
  async updateUserProfile(userId: string, profileData: UpdateProfileRequest): Promise<UserProfile> {
    return this.updateProfile(profileData);
  }
}

// Export singleton instance
const userProfileService = new UserProfileService();
export default userProfileService;
