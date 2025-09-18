/**
 * User Profile related types for API communication
 */

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: string;
  businessId?: string;
  createdAt: string;
  updatedAt?: string;
  lastLogin?: string;
  isActive: boolean;
  preferences?: UserPreferences;
  settings?: UserSettings;
}

export interface UserPreferences {
  language: string;
  timezone: string;
  dateFormat: string;
  currency: string;
  theme: 'light' | 'dark' | 'auto';
  notifications: NotificationPreferences;
}

export interface NotificationPreferences {
  email: boolean;
  push: boolean;
  sms: boolean;
  marketing: boolean;
  security: boolean;
  updates: boolean;
}

export interface UserSettings {
  twoFactorEnabled: boolean;
  sessionTimeout: number;
  autoLogout: boolean;
  dataRetention: number;
  privacy: PrivacySettings;
}

export interface PrivacySettings {
  profileVisibility: 'public' | 'private' | 'business';
  dataSharing: boolean;
  analytics: boolean;
  cookies: boolean;
}

export interface UpdateProfileRequest {
  name?: string;
  email?: string;
  preferences?: Partial<UserPreferences>;
  settings?: Partial<UserSettings>;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface UpdatePasswordRequest {
  oldPassword: string;
  newPassword: string;
}

export interface UserProfileResponse {
  user: UserProfile;
  message: string;
}

export interface PasswordChangeResponse {
  message: string;
  success: boolean;
}

export interface ProfileValidationError {
  field: string;
  message: string;
  code: string;
}

export interface ProfileValidationResult {
  isValid: boolean;
  errors: ProfileValidationError[];
}

export interface UserActivity {
  id: string;
  userId: string;
  action: string;
  description: string;
  timestamp: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
}

export interface UserSession {
  id: string;
  userId: string;
  deviceInfo: string;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
  lastActivity: string;
  isActive: boolean;
  expiresAt: string;
}

export interface SecuritySettings {
  twoFactorEnabled: boolean;
  loginNotifications: boolean;
  suspiciousActivityAlerts: boolean;
  sessionManagement: boolean;
  passwordExpiry: number;
  maxLoginAttempts: number;
}

export interface UserStats {
  totalLogins: number;
  lastLogin: string;
  profileCompleteness: number;
  accountAge: number;
  securityScore: number;
  activityCount: number;
}

export interface BulkUserOperation {
  userIds: string[];
  operation: 'activate' | 'deactivate' | 'delete' | 'resetPassword';
  reason?: string;
}

export interface UserSearchFilters {
  role?: string;
  businessId?: string;
  isActive?: boolean;
  createdAfter?: string;
  createdBefore?: string;
  lastLoginAfter?: string;
  lastLoginBefore?: string;
  search?: string;
}

export interface UserListResponse {
  users: UserProfile[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface UserExportRequest {
  format: 'csv' | 'xlsx' | 'json';
  filters?: UserSearchFilters;
  fields?: string[];
}

export interface UserImportRequest {
  file: File;
  format: 'csv' | 'xlsx';
  options: {
    skipDuplicates: boolean;
    updateExisting: boolean;
    validateEmails: boolean;
  };
}

export interface UserImportResult {
  success: boolean;
  imported: number;
  skipped: number;
  errors: number;
  details: {
    successful: string[];
    skipped: string[];
    errors: Array<{
      row: number;
      email: string;
      error: string;
    }>;
  };
}
