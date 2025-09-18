import { 
  LoginRequest, 
  RegisterRequest, 
  ForgotPasswordRequest, 
  ResetPasswordRequest,
  AuthResponse,
  ApiResponse,
  TokenVerificationResponse,
  PasswordChangeRequest,
  UserProfileUpdateRequest
} from '../types/auth';

/**
 * Enterprise-grade Authentication API Client
 * Provides comprehensive authentication operations with proper error handling,
 * retry logic, and enterprise-level security features
 */
export class AuthApiClient {
  private readonly baseUrl: string;
  private readonly timeout: number;
  private readonly maxRetries: number;
  private readonly retryDelay: number;

  constructor(
    baseUrl: string = this.getDefaultBaseUrl(),
    timeout: number = 10000,
    maxRetries: number = 3,
    retryDelay: number = 1000
  ) {
    this.baseUrl = baseUrl;
    this.timeout = timeout;
    this.maxRetries = maxRetries;
    this.retryDelay = retryDelay;
  }

  /**
   * Get default base URL based on environment
   */
  private getDefaultBaseUrl(): string {
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname;
      if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return 'http://localhost:3001/api';
      }
    }
    return 'https://portal.bizsecure.com/api';
  }

  /**
   * Execute HTTP request with retry logic and timeout
   */
  private async executeRequest<T>(
    endpoint: string,
    options: RequestInit = {},
    retryCount: number = 0
  ): Promise<ApiResponse<T>> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...options.headers,
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await this.parseErrorResponse(response);
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await this.parseSuccessResponse<T>(response);
      return data;
    } catch (error) {
      clearTimeout(timeoutId);

      // Retry logic for network errors
      if (retryCount < this.maxRetries && this.shouldRetry(error)) {
        await this.delay(this.retryDelay * Math.pow(2, retryCount));
        return this.executeRequest<T>(endpoint, options, retryCount + 1);
      }

      throw this.formatError(error);
    }
  }

  /**
   * Parse successful response
   */
  private async parseSuccessResponse<T>(response: Response): Promise<ApiResponse<T>> {
    const contentType = response.headers.get('Content-Type') || '';
    
    if (response.status === 204 || !contentType.includes('application/json')) {
      return {
        success: true,
        message: 'Operation completed successfully',
        data: undefined as T
      };
    }

    const data = await response.json();
    
    // Handle Java backend response format
    if (data.success !== undefined) {
      return data as ApiResponse<T>;
    }

    // Handle direct data response
    return {
      success: true,
      message: 'Operation completed successfully',
      data: data as T
    };
  }

  /**
   * Parse error response
   */
  private async parseErrorResponse(response: Response): Promise<{ message: string; status: number }> {
    try {
      const contentType = response.headers.get('Content-Type') || '';
      
      if (contentType.includes('application/json')) {
        const errorData = await response.json();
        return {
          message: errorData.message || errorData.error || `HTTP ${response.status}`,
          status: response.status
        };
      }
      
      return {
        message: `HTTP ${response.status}: ${response.statusText}`,
        status: response.status
      };
    } catch {
      return {
        message: `HTTP ${response.status}: ${response.statusText}`,
        status: response.status
      };
    }
  }

  /**
   * Determine if request should be retried
   */
  private shouldRetry(error: any): boolean {
    // Retry on network errors, timeouts, and 5xx server errors
    if (error.name === 'AbortError') return true;
    if (error.message?.includes('Failed to fetch')) return true;
    if (error.message?.includes('Network error')) return true;
    if (error.status >= 500) return true;
    
    return false;
  }

  /**
   * Format error for consistent error handling
   */
  private formatError(error: any): Error {
    if (error.name === 'AbortError') {
      return new Error('Request timeout: The server took too long to respond');
    }
    
    if (error.message?.includes('Failed to fetch')) {
      return new Error('Network error: Unable to connect to the server');
    }
    
    return error instanceof Error ? error : new Error(String(error));
  }

  /**
   * Add authentication header to request
   */
  private addAuthHeader(headers: HeadersInit = {}, token?: string): HeadersInit {
    if (token) {
      return {
        ...headers,
        'Authorization': `Bearer ${token}`
      };
    }
    return headers;
  }

  /**
   * Get authentication token from storage
   */
  private getAuthToken(): string | null {
    if (typeof window === 'undefined') return null;
    
    return localStorage.getItem('authToken') || 
           sessionStorage.getItem('authToken') || 
           localStorage.getItem('auth_token');
  }

  /**
   * Delay execution for retry logic
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Authentication Methods

  /**
   * Authenticate user with email and password
   */
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    const response = await this.executeRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });

    if (!response.success || !response.data) {
      throw new Error(response.message || 'Login failed');
    }

    return response.data;
  }

  /**
   * Register a new user account
   */
  async register(userData: RegisterRequest): Promise<AuthResponse> {
    const response = await this.executeRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });

    if (!response.success || !response.data) {
      throw new Error(response.message || 'Registration failed');
    }

    return response.data;
  }

  /**
   * Request password reset
   */
  async requestPasswordReset(request: ForgotPasswordRequest): Promise<void> {
    const response = await this.executeRequest<void>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(request)
    });

    if (!response.success) {
      throw new Error(response.message || 'Password reset request failed');
    }
  }

  /**
   * Reset password using reset token
   */
  async resetPassword(request: ResetPasswordRequest): Promise<void> {
    const response = await this.executeRequest<void>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(request)
    });

    if (!response.success) {
      throw new Error(response.message || 'Password reset failed');
    }
  }

  /**
   * Verify JWT token and get current user information
   */
  async verifyToken(): Promise<TokenVerificationResponse> {
    const token = this.getAuthToken();
    
    const response = await this.executeRequest<TokenVerificationResponse>('/auth/verify', {
      method: 'GET',
      headers: this.addAuthHeader({}, token)
    });

    if (!response.success || !response.data) {
      throw new Error(response.message || 'Token verification failed');
    }

    return response.data;
  }

  /**
   * Check authentication service health
   */
  async checkHealth(): Promise<{ status: string }> {
    const response = await this.executeRequest<{ status: string }>('/auth/health', {
      method: 'GET'
    });

    return { status: response.message || 'healthy' };
  }

  /**
   * Change user password (authenticated endpoint)
   */
  async changePassword(request: PasswordChangeRequest): Promise<void> {
    const token = this.getAuthToken();
    
    const response = await this.executeRequest<void>('/users/change-password', {
      method: 'POST',
      body: JSON.stringify(request),
      headers: this.addAuthHeader({}, token)
    });

    if (!response.success) {
      throw new Error(response.message || 'Password change failed');
    }
  }

  /**
   * Update user profile (authenticated endpoint)
   */
  async updateProfile(request: UserProfileUpdateRequest): Promise<AuthResponse> {
    const token = this.getAuthToken();
    
    const response = await this.executeRequest<AuthResponse>('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(request),
      headers: this.addAuthHeader({}, token)
    });

    if (!response.success || !response.data) {
      throw new Error(response.message || 'Profile update failed');
    }

    return response.data;
  }

  /**
   * Get user profile (authenticated endpoint)
   */
  async getProfile(): Promise<TokenVerificationResponse> {
    const token = this.getAuthToken();
    
    const response = await this.executeRequest<TokenVerificationResponse>('/users/profile', {
      method: 'GET',
      headers: this.addAuthHeader({}, token)
    });

    if (!response.success || !response.data) {
      throw new Error(response.message || 'Failed to fetch profile');
    }

    return response.data;
  }

  /**
   * Check if user is authenticated by verifying token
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
   * Logout user (clear local session)
   */
  async logout(): Promise<void> {
    // JWT tokens are stateless, so logout is handled client-side
    if (typeof window !== 'undefined') {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      localStorage.removeItem('auth_token');
      sessionStorage.removeItem('authToken');
      sessionStorage.removeItem('user');
    }
  }

  /**
   * Get current configuration
   */
  getConfig() {
    return {
      baseUrl: this.baseUrl,
      timeout: this.timeout,
      maxRetries: this.maxRetries,
      retryDelay: this.retryDelay
    };
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<{
    baseUrl: string;
    timeout: number;
    maxRetries: number;
    retryDelay: number;
  }>) {
    Object.assign(this, config);
  }
}

// Export singleton instance
export const authApiClient = new AuthApiClient();

// Export class for custom instances
export default AuthApiClient;
