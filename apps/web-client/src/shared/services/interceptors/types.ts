/**
 * HTTP Interceptor types for token management and authentication
 */

export interface InterceptorRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: any;
  signal?: AbortSignal;
}

export interface InterceptorResponse {
  data: any;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  config: InterceptorRequest;
}

export interface InterceptorError {
  message: string;
  status?: number;
  statusText?: string;
  response?: InterceptorResponse;
  config: InterceptorRequest;
}

export type RequestInterceptor = (
  config: InterceptorRequest
) => InterceptorRequest | Promise<InterceptorRequest>;

export type ResponseInterceptor = (
  response: InterceptorResponse
) => InterceptorResponse | Promise<InterceptorResponse>;

export type ErrorInterceptor = (
  error: InterceptorError
) => InterceptorError | Promise<InterceptorError>;

export interface InterceptorConfig {
  baseURL: string;
  timeout: number;
  retries: number;
  retryDelay: number;
  enableTokenRefresh: boolean;
  enableRequestLogging: boolean;
  enableResponseLogging: boolean;
}

export interface TokenRefreshConfig {
  refreshEndpoint: string;
  refreshThreshold: number; // seconds before expiry to refresh
  maxRefreshAttempts: number;
  refreshRetryDelay: number;
}

export interface AuthState {
  isAuthenticated: boolean;
  token: string | null;
  refreshToken: string | null;
  tokenExpiry: number | null;
  user: any | null;
  isRefreshing: boolean;
  refreshPromise: Promise<string> | null;
}

export interface TokenInfo {
  token: string;
  refreshToken?: string;
  expiresIn?: number;
  expiresAt?: number;
}

export interface RefreshTokenResponse {
  token: string;
  refreshToken?: string;
  expiresIn?: number;
}

export interface InterceptorManager {
  addRequestInterceptor(interceptor: RequestInterceptor): number;
  addResponseInterceptor(interceptor: ResponseInterceptor): number;
  addErrorInterceptor(interceptor: ErrorInterceptor): number;
  removeRequestInterceptor(id: number): void;
  removeResponseInterceptor(id: number): void;
  removeErrorInterceptor(id: number): void;
  clearInterceptors(): void;
}

export interface HttpClient {
  request<T = any>(config: InterceptorRequest): Promise<T>;
  get<T = any>(url: string, config?: Partial<InterceptorRequest>): Promise<T>;
  post<T = any>(url: string, data?: any, config?: Partial<InterceptorRequest>): Promise<T>;
  put<T = any>(url: string, data?: any, config?: Partial<InterceptorRequest>): Promise<T>;
  delete<T = any>(url: string, config?: Partial<InterceptorRequest>): Promise<T>;
  patch<T = any>(url: string, data?: any, config?: Partial<InterceptorRequest>): Promise<T>;
}
