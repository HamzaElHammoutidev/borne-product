/**
 * RFC-7807 Problem Details Types
 * Enterprise error handling for HTTP APIs
 * 
 * @see https://tools.ietf.org/html/rfc7807
 */

/**
 * Problem+JSON error response
 * Matches backend ProblemDetail.java structure
 */
export interface ProblemDetail {
  /** URI reference identifying the problem type */
  type: string;
  
  /** Short human-readable summary */
  title: string;
  
  /** HTTP status code */
  status: number;
  
  /** Human-readable explanation for this occurrence */
  detail: string;
  
  /** URI reference identifying this specific occurrence */
  instance?: string;
  
  /** Correlation/Trace ID for distributed tracing */
  trace_id: string;
  
  /** Timestamp when error occurred (ISO-8601) */
  timestamp: string;
  
  /** API path where error occurred */
  path?: string;
  
  /** HTTP method that triggered the error */
  method?: string;
  
  /** Additional extension members */
  extensions?: Record<string, any>;
  
  /** Validation errors (if applicable) */
  validation_errors?: Record<string, string>;
  
  /** Field violations (if applicable) */
  violations?: Record<string, string>;
}

/**
 * Check if error response is a Problem+JSON error
 */
export function isProblemDetail(error: any): error is ProblemDetail {
  return (
    error &&
    typeof error === 'object' &&
    'type' in error &&
    'title' in error &&
    'status' in error &&
    'trace_id' in error
  );
}

/**
 * Extract Problem+JSON from Axios error
 */
export function extractProblemDetail(error: any): ProblemDetail | null {
  // Check if error response contains Problem+JSON
  if (error?.response?.data) {
    const data = error.response.data;
    if (isProblemDetail(data)) {
      return data;
    }
  }
  
  // Check if error itself is Problem+JSON
  if (isProblemDetail(error)) {
    return error;
  }
  
  return null;
}

/**
 * Create a client-side Problem+JSON error
 * For errors that don't come from the backend
 */
export function createClientProblem(
  title: string,
  detail: string,
  status: number = 500
): ProblemDetail {
  return {
    type: 'https://bizsecure.ma/problems/client-error',
    title,
    detail,
    status,
    trace_id: generateTraceId(),
    timestamp: new Date().toISOString(),
  };
}

/**
 * Generate a trace ID (UUID v4)
 */
function generateTraceId(): string {
  return crypto.randomUUID();
}

/**
 * Get user-friendly error message from Problem+JSON
 */
export function getProblemMessage(problem: ProblemDetail): string {
  // Prefer detail over title
  if (problem.detail && problem.detail !== problem.title) {
    return problem.detail;
  }
  
  return problem.title || 'An unexpected error occurred';
}

/**
 * Get support message with trace ID
 */
export function getSupportMessage(problem: ProblemDetail): string {
  return `If this problem persists, please contact support with trace ID: ${problem.trace_id}`;
}

/**
 * Format validation errors for display
 */
export function formatValidationErrors(problem: ProblemDetail): string[] {
  const errors: string[] = [];
  
  if (problem.validation_errors) {
    Object.entries(problem.validation_errors).forEach(([field, message]) => {
      errors.push(`${field}: ${message}`);
    });
  }
  
  if (problem.violations) {
    Object.entries(problem.violations).forEach(([field, message]) => {
      errors.push(`${field}: ${message}`);
    });
  }
  
  return errors;
}

