import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import userProfileService from '../userService';
import { httpClient } from '../interceptors/httpClient';
import { errorService } from '../errorHandling/errorService';
import { ErrorUtils } from '../errorHandling/errorUtils';
import { 
  UserProfile, 
  UpdateProfileRequest, 
  ChangePasswordRequest,
  UserListResponse,
  UserSearchFilters
} from '../../types/userProfile';
import { ErrorCode } from '../errorHandling/types';

// Mock dependencies
vi.mock('../interceptors/httpClient', () => ({
  httpClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  }
}));

vi.mock('../errorHandling/errorService', () => ({
  errorService: {
    createErrorContext: vi.fn(),
    handleError: vi.fn(),
  }
}));

vi.mock('../errorHandling/errorUtils', () => ({
  ErrorUtils: {
    createApiError: vi.fn(),
  }
}));

const mockHttpClient = vi.mocked(httpClient);
const mockErrorService = vi.mocked(errorService);
const mockErrorUtils = vi.mocked(ErrorUtils);

describe('User Profile Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock httpClient methods to return proper response format
    vi.mocked(mockHttpClient.get).mockResolvedValue({ user: {} });
    vi.mocked(mockHttpClient.post).mockResolvedValue({ success: true });
    vi.mocked(mockHttpClient.patch).mockResolvedValue({ user: {} });
    vi.mocked(mockHttpClient.delete).mockResolvedValue(undefined);
    
    // Mock errorService methods
    vi.mocked(mockErrorService.createErrorContext).mockReturnValue({
      endpoint: '/users/profile',
      method: 'GET',
      timestamp: new Date().toISOString()
    });
    vi.mocked(mockErrorService.handleError).mockResolvedValue(undefined);
    
    // Mock ErrorUtils
    vi.mocked(mockErrorUtils.createApiError).mockImplementation((message, code, status, details) => {
      const error = new Error(message);
      (error as any).code = code;
      (error as any).status = status;
      (error as any).details = details;
      return error as any;
    });
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('Profile Management', () => {
    it('should get user profile successfully', async () => {
      const mockProfile: UserProfile = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        role: 'user',
        businessId: 'business-123',
        createdAt: '2024-01-01T00:00:00Z',
        isActive: true
      };

      mockHttpClient.get.mockResolvedValue({ user: mockProfile });

      const result = await userProfileService.getProfile();

      expect(mockHttpClient.get).toHaveBeenCalledWith('/users/profile');
      expect(result).toEqual(mockProfile);
    });

    it('should handle profile retrieval errors', async () => {
      const error = new Error('Profile not found');
      mockHttpClient.get.mockRejectedValue(error);

      await expect(userProfileService.getProfile()).rejects.toThrow('Profile not found');

      expect(mockErrorService.handleError).toHaveBeenCalledWith(
        error,
        expect.objectContaining({
          endpoint: '/users/profile',
          method: 'GET'
        })
      );
    });

    it('should update user profile successfully', async () => {
      const updateData: UpdateProfileRequest = {
        name: 'Updated Name',
        email: 'updated@example.com'
      };

      const updatedProfile: UserProfile = {
        id: 'user-123',
        email: 'updated@example.com',
        name: 'Updated Name',
        role: 'user',
        businessId: 'business-123',
        createdAt: '2024-01-01T00:00:00Z',
        isActive: true
      };

      mockHttpClient.patch.mockResolvedValue({ user: updatedProfile });

      const result = await userProfileService.updateProfile(updateData);

      expect(mockHttpClient.patch).toHaveBeenCalledWith('/users/profile', updateData);
      expect(result).toEqual(updatedProfile);
    });

    it('should validate profile data before update', async () => {
      const invalidData: UpdateProfileRequest = {
        name: 'A', // Too short
        email: 'invalid-email' // Invalid format
      };

      await expect(userProfileService.updateProfile(invalidData)).rejects.toThrow();

      expect(mockErrorUtils.createApiError).toHaveBeenCalledWith(
        'Profile validation failed',
        ErrorCode.VALIDATION_ERROR,
        400,
        expect.arrayContaining([
          expect.objectContaining({ field: 'name', code: 'INVALID_NAME' }),
          expect.objectContaining({ field: 'email', code: 'INVALID_EMAIL' })
        ])
      );
    });

    it('should change password successfully', async () => {
      const passwordData: ChangePasswordRequest = {
        currentPassword: 'oldpassword123',
        newPassword: 'newpassword123',
        confirmPassword: 'newpassword123'
      };

      mockHttpClient.post.mockResolvedValue({ message: 'Password changed successfully', success: true });

      const result = await userProfileService.changePassword(passwordData);

      expect(mockHttpClient.post).toHaveBeenCalledWith('/users/change-password', passwordData);
      expect(result.success).toBe(true);
    });

    it('should validate password data before change', async () => {
      const invalidPasswordData: ChangePasswordRequest = {
        currentPassword: '',
        newPassword: 'short',
        confirmPassword: 'different'
      };

      await expect(userProfileService.changePassword(invalidPasswordData)).rejects.toThrow();

      expect(mockErrorUtils.createApiError).toHaveBeenCalledWith(
        'Password validation failed',
        ErrorCode.VALIDATION_ERROR,
        400,
        expect.arrayContaining([
          expect.objectContaining({ field: 'currentPassword', code: 'MISSING_CURRENT_PASSWORD' }),
          expect.objectContaining({ field: 'newPassword', code: 'PASSWORD_TOO_SHORT' }),
          expect.objectContaining({ field: 'confirmPassword', code: 'PASSWORD_MISMATCH' })
        ])
      );
    });

    it('should delete user profile successfully', async () => {
      mockHttpClient.delete.mockResolvedValue(undefined);

      await userProfileService.deleteProfile();

      expect(mockHttpClient.delete).toHaveBeenCalledWith('/users/profile');
    });
  });

  describe('User Management (Admin)', () => {
    it('should get user by ID successfully', async () => {
      const mockProfile: UserProfile = {
        id: 'user-456',
        email: 'admin@example.com',
        name: 'Admin User',
        role: 'admin',
        businessId: 'business-123',
        createdAt: '2024-01-01T00:00:00Z',
        isActive: true
      };

      mockHttpClient.get.mockResolvedValue({ user: mockProfile });

      const result = await userProfileService.getUserById('user-456');

      expect(mockHttpClient.get).toHaveBeenCalledWith('/users/user-456');
      expect(result).toEqual(mockProfile);
    });

    it('should get all users with filters', async () => {
      const filters: UserSearchFilters = {
        role: 'user',
        isActive: true,
        search: 'test'
      };

      const mockResponse: UserListResponse = {
        users: [
          {
            id: 'user-1',
            email: 'user1@example.com',
            name: 'User 1',
            role: 'user',
            businessId: 'business-123',
            createdAt: '2024-01-01T00:00:00Z',
            isActive: true
          }
        ],
        total: 1,
        page: 1,
        limit: 10,
        hasMore: false
      };

      mockHttpClient.get.mockResolvedValue(mockResponse);

      const result = await userProfileService.getAllUsers(filters);

      expect(mockHttpClient.get).toHaveBeenCalledWith('/users?role=user&isActive=true&search=test');
      expect(result).toEqual(mockResponse);
    });

    it('should get users by business ID', async () => {
      const mockProfiles = [
        {
          user: {
            id: 'user-1',
            email: 'user1@example.com',
            name: 'User 1',
            role: 'user',
            businessId: 'business-123',
            createdAt: '2024-01-01T00:00:00Z',
            isActive: true
          }
        }
      ];

      mockHttpClient.get.mockResolvedValue(mockProfiles);

      const result = await userProfileService.getUsersByBusinessId('business-123');

      expect(mockHttpClient.get).toHaveBeenCalledWith('/users/business/business-123');
      expect(result).toHaveLength(1);
      expect(result[0].businessId).toBe('business-123');
    });

    it('should delete user by ID successfully', async () => {
      mockHttpClient.delete.mockResolvedValue(undefined);

      await userProfileService.deleteUserById('user-456');

      expect(mockHttpClient.delete).toHaveBeenCalledWith('/users/user-456');
    });
  });

  describe('User Activity and Sessions', () => {
    it('should get user activity successfully', async () => {
      const mockActivity = [
        {
          id: 'activity-1',
          userId: 'user-123',
          action: 'login',
          description: 'User logged in',
          timestamp: '2024-01-01T00:00:00Z'
        }
      ];

      mockHttpClient.get.mockResolvedValue(mockActivity);

      const result = await userProfileService.getUserActivity();

      expect(mockHttpClient.get).toHaveBeenCalledWith('/users/profile/activity?limit=50');
      expect(result).toEqual(mockActivity);
    });

    it('should get user activity for specific user', async () => {
      const mockActivity = [
        {
          id: 'activity-1',
          userId: 'user-456',
          action: 'profile_update',
          description: 'Profile updated',
          timestamp: '2024-01-01T00:00:00Z'
        }
      ];

      mockHttpClient.get.mockResolvedValue(mockActivity);

      const result = await userProfileService.getUserActivity('user-456', 25);

      expect(mockHttpClient.get).toHaveBeenCalledWith('/users/user-456/activity?limit=25');
      expect(result).toEqual(mockActivity);
    });

    it('should get user sessions successfully', async () => {
      const mockSessions = [
        {
          id: 'session-1',
          userId: 'user-123',
          deviceInfo: 'Chrome on Windows',
          ipAddress: '192.168.1.1',
          userAgent: 'Mozilla/5.0...',
          createdAt: '2024-01-01T00:00:00Z',
          lastActivity: '2024-01-01T01:00:00Z',
          isActive: true,
          expiresAt: '2024-01-01T02:00:00Z'
        }
      ];

      mockHttpClient.get.mockResolvedValue(mockSessions);

      const result = await userProfileService.getUserSessions();

      expect(mockHttpClient.get).toHaveBeenCalledWith('/users/profile/sessions');
      expect(result).toEqual(mockSessions);
    });

    it('should terminate user session successfully', async () => {
      mockHttpClient.delete.mockResolvedValue(undefined);

      await userProfileService.terminateSession('session-1');

      expect(mockHttpClient.delete).toHaveBeenCalledWith('/users/profile/sessions/session-1');
    });
  });

  describe('Security and Settings', () => {
    it('should get security settings successfully', async () => {
      const mockSettings = {
        twoFactorEnabled: false,
        loginNotifications: true,
        suspiciousActivityAlerts: true,
        sessionManagement: true,
        passwordExpiry: 90,
        maxLoginAttempts: 5
      };

      mockHttpClient.get.mockResolvedValue(mockSettings);

      const result = await userProfileService.getSecuritySettings();

      expect(mockHttpClient.get).toHaveBeenCalledWith('/users/profile/security');
      expect(result).toEqual(mockSettings);
    });

    it('should update security settings successfully', async () => {
      const updateSettings = {
        twoFactorEnabled: true,
        loginNotifications: false
      };

      const updatedSettings = {
        twoFactorEnabled: true,
        loginNotifications: false,
        suspiciousActivityAlerts: true,
        sessionManagement: true,
        passwordExpiry: 90,
        maxLoginAttempts: 5
      };

      mockHttpClient.patch.mockResolvedValue(updatedSettings);

      const result = await userProfileService.updateSecuritySettings(updateSettings);

      expect(mockHttpClient.patch).toHaveBeenCalledWith('/users/profile/security', updateSettings);
      expect(result).toEqual(updatedSettings);
    });

    it('should get user statistics successfully', async () => {
      const mockStats = {
        totalLogins: 150,
        lastLogin: '2024-01-01T00:00:00Z',
        profileCompleteness: 85,
        accountAge: 365,
        securityScore: 90,
        activityCount: 250
      };

      mockHttpClient.get.mockResolvedValue(mockStats);

      const result = await userProfileService.getUserStats();

      expect(mockHttpClient.get).toHaveBeenCalledWith('/users/profile/stats');
      expect(result).toEqual(mockStats);
    });
  });

  describe('Data Management', () => {
    it('should export users data successfully', async () => {
      const exportRequest = {
        format: 'csv' as const,
        filters: { role: 'user' },
        fields: ['id', 'email', 'name']
      };

      const mockBlob = new Blob(['csv,data'], { type: 'text/csv' });
      mockHttpClient.post.mockResolvedValue(mockBlob);

      const result = await userProfileService.exportUsers(exportRequest);

      expect(mockHttpClient.post).toHaveBeenCalledWith(
        '/users/export',
        exportRequest,
        expect.objectContaining({
          headers: { 'Accept': 'application/octet-stream' }
        })
      );
      expect(result).toEqual(mockBlob);
    });

    it('should import users data successfully', async () => {
      const mockFile = new File(['csv,data'], 'users.csv', { type: 'text/csv' });
      const importRequest = {
        file: mockFile,
        format: 'csv' as const,
        options: {
          skipDuplicates: true,
          updateExisting: false,
          validateEmails: true
        }
      };

      const mockResult = {
        success: true,
        imported: 10,
        skipped: 2,
        errors: 1,
        details: {
          successful: ['user1@example.com', 'user2@example.com'],
          skipped: ['duplicate@example.com'],
          errors: [{ row: 5, email: 'invalid@', error: 'Invalid email format' }]
        }
      };

      mockHttpClient.post.mockResolvedValue(mockResult);

      const result = await userProfileService.importUsers(importRequest);

      expect(mockHttpClient.post).toHaveBeenCalledWith(
        '/users/import',
        expect.any(FormData),
        expect.objectContaining({
          headers: { 'Content-Type': 'multipart/form-data' }
        })
      );
      expect(result).toEqual(mockResult);
    });

    it('should perform bulk user operations successfully', async () => {
      const bulkOperation = {
        userIds: ['user-1', 'user-2', 'user-3'],
        operation: 'activate' as const,
        reason: 'Bulk activation'
      };

      mockHttpClient.post.mockResolvedValue(undefined);

      await userProfileService.bulkUserOperation(bulkOperation);

      expect(mockHttpClient.post).toHaveBeenCalledWith('/users/bulk', bulkOperation);
    });
  });

  describe('Health Check', () => {
    it('should check service health successfully', async () => {
      const mockHealth = { status: 'healthy' };
      mockHttpClient.get.mockResolvedValue(mockHealth);

      const result = await userProfileService.checkHealth();

      expect(mockHttpClient.get).toHaveBeenCalledWith('/users/health');
      expect(result).toEqual(mockHealth);
    });
  });

  describe('Error Handling', () => {
    it('should handle all service errors with proper context', async () => {
      const error = new Error('Service unavailable');
      mockHttpClient.get.mockRejectedValue(error);

      await expect(userProfileService.getProfile()).rejects.toThrow('Service unavailable');

      expect(mockErrorService.handleError).toHaveBeenCalledWith(
        error,
        expect.objectContaining({
          endpoint: '/users/profile',
          method: 'GET'
        })
      );
    });

    it('should handle validation errors properly', async () => {
      const invalidData: UpdateProfileRequest = {
        name: '', // Empty name
        email: 'not-an-email' // Invalid email
      };

      await expect(userProfileService.updateProfile(invalidData)).rejects.toThrow();

      expect(mockErrorUtils.createApiError).toHaveBeenCalledWith(
        'Profile validation failed',
        ErrorCode.VALIDATION_ERROR,
        400,
        expect.arrayContaining([
          expect.objectContaining({ field: 'name' }),
          expect.objectContaining({ field: 'email' })
        ])
      );
    });
  });
});
