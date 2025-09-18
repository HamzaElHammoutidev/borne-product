/**
 * Error handling types for API responses and service operations
 */

export interface ApiError {
  message: string;
  code?: string;
  status?: number;
  statusText?: string;
  details?: any;
  timestamp?: string;
  path?: string;
  method?: string;
}

export interface ValidationError {
  field: string;
  message: string;
  value?: any;
  code?: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error?: string;
  code?: string;
  status?: number;
  details?: ValidationError[];
  timestamp?: string;
  path?: string;
}

export interface ApiSuccessResponse<T = any> {
  success: true;
  message: string;
  data: T;
  timestamp?: string;
}

export type ApiResponse<T = any> = ApiSuccessResponse<T> | ApiErrorResponse;

export enum ErrorCode {
  // Authentication errors
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  
  // Validation errors
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INVALID_INPUT = 'INVALID_INPUT',
  MISSING_REQUIRED_FIELD = 'MISSING_REQUIRED_FIELD',
  INVALID_FORMAT = 'INVALID_FORMAT',
  
  // Resource errors
  NOT_FOUND = 'NOT_FOUND',
  ALREADY_EXISTS = 'ALREADY_EXISTS',
  CONFLICT = 'CONFLICT',
  GONE = 'GONE',
  
  // Server errors
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  BAD_GATEWAY = 'BAD_GATEWAY',
  GATEWAY_TIMEOUT = 'GATEWAY_TIMEOUT',
  
  // Network errors
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT = 'TIMEOUT',
  CONNECTION_ERROR = 'CONNECTION_ERROR',
  
  // Rate limiting
  RATE_LIMITED = 'RATE_LIMITED',
  TOO_MANY_REQUESTS = 'TOO_MANY_REQUESTS',
  
  // Business logic errors
  BUSINESS_RULE_VIOLATION = 'BUSINESS_RULE_VIOLATION',
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
  OPERATION_NOT_ALLOWED = 'OPERATION_NOT_ALLOWED',
  
  // Data errors
  DATA_CORRUPTION = 'DATA_CORRUPTION',
  DATA_CONFLICT = 'DATA_CONFLICT',
  DATA_NOT_AVAILABLE = 'DATA_NOT_AVAILABLE'
}

export enum ErrorSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export interface ErrorContext {
  userId?: string;
  sessionId?: string;
  requestId?: string;
  timestamp: string;
  userAgent?: string;
  ipAddress?: string;
  endpoint?: string;
  method?: string;
  requestBody?: any;
  queryParams?: any;
  headers?: Record<string, string>;
}

export interface ErrorReport {
  error: ApiError;
  context: ErrorContext;
  severity: ErrorSeverity;
  stackTrace?: string;
  additionalInfo?: Record<string, any>;
}

export interface ErrorHandler {
  handle(error: ApiError, context?: ErrorContext): Promise<void>;
  canHandle(error: ApiError): boolean;
}

export interface ErrorRecoveryStrategy {
  canRecover(error: ApiError): boolean;
  recover(error: ApiError, context?: ErrorContext): Promise<any>;
}

export interface ErrorNotification {
  type: 'toast' | 'modal' | 'inline' | 'console' | 'none';
  title?: string;
  message: string;
  severity: ErrorSeverity;
  duration?: number;
  actions?: ErrorAction[];
}

export interface ErrorAction {
  label: string;
  action: () => void | Promise<void>;
  type?: 'primary' | 'secondary' | 'danger';
}

export interface RetryConfig {
  maxAttempts: number;
  delay: number;
  backoffMultiplier: number;
  maxDelay: number;
  retryableErrors: ErrorCode[];
}

export interface ErrorMetrics {
  totalErrors: number;
  errorsByCode: Record<ErrorCode, number>;
  errorsBySeverity: Record<ErrorSeverity, number>;
  errorsByEndpoint: Record<string, number>;
  averageRecoveryTime: number;
  successRate: number;
}

export interface ErrorBoundaryState {
  hasError: boolean;
  error?: ApiError;
  errorInfo?: any;
  retryCount: number;
  lastErrorTime?: string;
}

export interface ErrorBoundaryProps {
  fallback?: React.ComponentType<{ error: ApiError; retry: () => void }>;
  onError?: (error: ApiError, errorInfo: any) => void;
  retryable?: boolean;
  maxRetries?: number;
  children: React.ReactNode;
}
