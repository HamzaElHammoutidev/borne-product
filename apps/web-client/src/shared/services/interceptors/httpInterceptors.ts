import { 
  RequestInterceptor, 
  ResponseInterceptor, 
  ErrorInterceptor,
  InterceptorRequest,
  InterceptorResponse,
  InterceptorError
} from './types';
import authStateManager from './authStateManager';
import tokenRefreshService from './tokenRefreshService';

/**
 * HTTP Request Interceptor for Authentication
 * Automatically injects JWT tokens and handles token refresh
 */
export const authRequestInterceptor: RequestInterceptor = async (config: InterceptorRequest) => {
  const authState = authStateManager.getAuthState();
  
  // Skip token injection for auth endpoints
  if (config.url.includes('/auth/login') || 
      config.url.includes('/auth/register') || 
      config.url.includes('/auth/forgot-password') ||
      config.url.includes('/auth/reset-password') ||
      config.url.includes('/auth/health')) {
    return config;
  }

  // Check if token needs refresh before making request
  if (authState.isAuthenticated && authStateManager.needsTokenRefresh()) {
    try {
      console.log('Token needs refresh, refreshing before request...');
      const newToken = await tokenRefreshService.refreshToken();
      
      // Update config with new token
      config.headers = {
        ...config.headers,
        'Authorization': `Bearer ${newToken}`
      };
      
      return config;
    } catch (error) {
      console.error('Token refresh failed before request:', error);
      // Continue with existing token, let response interceptor handle 401
    }
  }

  // Add current token to request
  if (authState.token) {
    config.headers = {
      ...config.headers,
      'Authorization': `Bearer ${authState.token}`
    };
  }

  return config;
};

/**
 * HTTP Response Interceptor for Authentication
 * Handles token refresh on 401 responses and manages authentication state
 */
export const authResponseInterceptor: ResponseInterceptor = async (response: InterceptorResponse) => {
  // Log successful responses in development
  if (process.env.NODE_ENV === 'development') {
    console.log(`✅ ${response.config.method.toUpperCase()} ${response.config.url} - ${response.status}`);
  }

  return response;
};

/**
 * HTTP Error Interceptor for Authentication
 * Handles 401 errors with automatic token refresh and retry logic
 */
export const authErrorInterceptor: ErrorInterceptor = async (error: InterceptorError) => {
  const { status, config } = error;
  
  // Log errors in development
  if (process.env.NODE_ENV === 'development') {
    console.error(`❌ ${config.method.toUpperCase()} ${config.url} - ${status}`, error.message);
  }

  // Handle 401 Unauthorized - attempt token refresh
  if (status === 401) {
    const authState = authStateManager.getAuthState();
    
    // Skip refresh for auth endpoints
    if (config.url.includes('/auth/')) {
      return error;
    }

    // Only attempt refresh if we have a refresh token
    if (authState.refreshToken && !tokenRefreshService.isCurrentlyRefreshing()) {
      try {
        console.log('Received 401, attempting token refresh...');
        const newToken = await tokenRefreshService.refreshToken();
        
        // Retry the original request with new token
        console.log('Token refreshed, retrying original request...');
        return await retryRequest(config, newToken);
        
      } catch (refreshError) {
        console.error('Token refresh failed:', refreshError);
        
        // Clear authentication state and redirect to login
        authStateManager.clearAuthState();
        
        // Dispatch custom event for login redirect
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('auth:token-expired', {
            detail: { error: refreshError }
          }));
        }
        
        return error;
      }
    } else if (tokenRefreshService.isCurrentlyRefreshing()) {
      // If already refreshing, wait for it to complete and retry
      try {
        const newToken = await tokenRefreshService.getCurrentRefreshPromise();
        if (newToken) {
          return await retryRequest(config, newToken);
        }
      } catch (refreshError) {
        console.error('Failed to get refreshed token:', refreshError);
      }
    }
  }

  // Handle 403 Forbidden - insufficient permissions
  if (status === 403) {
    console.warn('Access forbidden - insufficient permissions');
    
    // Dispatch custom event for permission error
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:access-denied', {
        detail: { error }
      }));
    }
  }

  // Handle 429 Too Many Requests - rate limiting
  if (status === 429) {
    console.warn('Rate limit exceeded');
    
    // Dispatch custom event for rate limiting
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:rate-limited', {
        detail: { error }
      }));
    }
  }

  return error;
};

/**
 * Retry request with new token
 */
async function retryRequest(originalConfig: InterceptorRequest, newToken: string): Promise<any> {
  const retryConfig: InterceptorRequest = {
    ...originalConfig,
    headers: {
      ...originalConfig.headers,
      'Authorization': `Bearer ${newToken}`
    }
  };

  try {
    const response = await fetch(retryConfig.url, {
      method: retryConfig.method,
      headers: retryConfig.headers,
      body: retryConfig.body,
      signal: retryConfig.signal
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const contentType = response.headers.get('Content-Type') || '';
    let data: any = null;

    if (contentType.includes('application/json')) {
      data = await response.json();
    } else if (response.status !== 204) {
      data = await response.text();
    }

    return {
      data,
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(response.headers.entries()),
      config: retryConfig
    };
  } catch (retryError) {
    throw {
      ...retryError,
      config: retryConfig,
      message: `Retry failed: ${retryError instanceof Error ? retryError.message : String(retryError)}`
    };
  }
}

/**
 * Request logging interceptor (development only)
 */
export const requestLoggingInterceptor: RequestInterceptor = (config: InterceptorRequest) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`🚀 ${config.method.toUpperCase()} ${config.url}`, {
      headers: config.headers,
      body: config.body
    });
  }
  return config;
};

/**
 * Response logging interceptor (development only)
 */
export const responseLoggingInterceptor: ResponseInterceptor = (response: InterceptorResponse) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`📥 ${response.status} ${response.config.method.toUpperCase()} ${response.config.url}`, {
      data: response.data,
      headers: response.headers
    });
  }
  return response;
};

/**
 * Error logging interceptor (development only)
 */
export const errorLoggingInterceptor: ErrorInterceptor = (error: InterceptorError) => {
  if (process.env.NODE_ENV === 'development') {
    console.error(`💥 ${error.status} ${error.config.method.toUpperCase()} ${error.config.url}`, {
      message: error.message,
      response: error.response
    });
  }
  return error;
};

/**
 * Network error interceptor
 */
export const networkErrorInterceptor: ErrorInterceptor = (error: InterceptorError) => {
  // Handle network errors
  if (error.message.includes('Failed to fetch') || 
      error.message.includes('NetworkError') ||
      error.message.includes('TypeError')) {
    
    console.error('Network error detected:', error.message);
    
    // Dispatch custom event for network errors
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:network-error', {
        detail: { error }
      }));
    }
  }

  return error;
};

/**
 * Timeout error interceptor
 */
export const timeoutErrorInterceptor: ErrorInterceptor = (error: InterceptorError) => {
  // Handle timeout errors
  if (error.message.includes('timeout') || 
      error.message.includes('AbortError')) {
    
    console.error('Request timeout:', error.message);
    
    // Dispatch custom event for timeout errors
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:timeout-error', {
        detail: { error }
      }));
    }
  }

  return error;
};
