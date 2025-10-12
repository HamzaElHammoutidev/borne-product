/**
 * Client-Side Rate Limiter
 * 
 * Prevents API abuse by limiting request frequency
 * Implements Token Bucket and Sliding Window algorithms
 */

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  algorithm: 'token-bucket' | 'sliding-window';
}

interface TokenBucket {
  tokens: number;
  lastRefill: number;
  capacity: number;
  refillRate: number; // tokens per second
}

interface SlidingWindow {
  requests: number[];
  windowMs: number;
  maxRequests: number;
}

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfter?: number;
  resetAt?: number;
}

class RateLimiterService {
  private tokenBuckets: Map<string, TokenBucket> = new Map();
  private slidingWindows: Map<string, SlidingWindow> = new Map();
  
  // Default configurations per endpoint pattern
  private configs: Map<string, RateLimitConfig> = new Map([
    // Authentication endpoints - stricter limits
    ['/auth/', { maxRequests: 5, windowMs: 60000, algorithm: 'sliding-window' }],
    
    // Search endpoints - moderate limits
    ['/search', { maxRequests: 30, windowMs: 60000, algorithm: 'token-bucket' }],
    
    // List endpoints - generous limits
    ['/clients', { maxRequests: 60, windowMs: 60000, algorithm: 'token-bucket' }],
    ['/invoices', { maxRequests: 60, windowMs: 60000, algorithm: 'token-bucket' }],
    ['/quotes', { maxRequests: 60, windowMs: 60000, algorithm: 'token-bucket' }],
    
    // Mutation endpoints - moderate limits
    ['POST', { maxRequests: 20, windowMs: 60000, algorithm: 'sliding-window' }],
    ['PUT', { maxRequests: 20, windowMs: 60000, algorithm: 'sliding-window' }],
    ['PATCH', { maxRequests: 20, windowMs: 60000, algorithm: 'sliding-window' }],
    ['DELETE', { maxRequests: 10, windowMs: 60000, algorithm: 'sliding-window' }],
    
    // Export endpoints - strict limits
    ['/export', { maxRequests: 5, windowMs: 300000, algorithm: 'token-bucket' }],
    
    // Default fallback
    ['DEFAULT', { maxRequests: 100, windowMs: 60000, algorithm: 'token-bucket' }],
  ]);
  
  /**
   * Check if request is allowed under rate limit
   */
  public async checkLimit(url: string, method: string): Promise<RateLimitResult> {
    const config = this.getConfig(url, method);
    const key = this.getKey(url, method);
    
    if (config.algorithm === 'token-bucket') {
      return this.checkTokenBucket(key, config);
    } else {
      return this.checkSlidingWindow(key, config);
    }
  }
  
  /**
   * Token Bucket algorithm implementation
   */
  private checkTokenBucket(key: string, config: RateLimitConfig): RateLimitResult {
    let bucket = this.tokenBuckets.get(key);
    const now = Date.now();
    
    if (!bucket) {
      bucket = {
        tokens: config.maxRequests,
        lastRefill: now,
        capacity: config.maxRequests,
        refillRate: config.maxRequests / (config.windowMs / 1000),
      };
    }
    
    // Refill tokens based on time elapsed
    const elapsed = now - bucket.lastRefill;
    const tokensToAdd = (elapsed / 1000) * bucket.refillRate;
    bucket.tokens = Math.min(bucket.capacity, bucket.tokens + tokensToAdd);
    bucket.lastRefill = now;
    
    // Check if we have tokens available
    if (bucket.tokens >= 1) {
      bucket.tokens -= 1;
      this.tokenBuckets.set(key, bucket);
      
      return {
        allowed: true,
        remaining: Math.floor(bucket.tokens),
        resetAt: now + ((bucket.capacity - bucket.tokens) / bucket.refillRate) * 1000,
      };
    } else {
      // Calculate retry after time
      const timeToRefill = ((1 - bucket.tokens) / bucket.refillRate) * 1000;
      
      return {
        allowed: false,
        remaining: 0,
        retryAfter: Math.ceil(timeToRefill),
        resetAt: now + timeToRefill,
      };
    }
  }
  
  /**
   * Sliding Window algorithm implementation
   */
  private checkSlidingWindow(key: string, config: RateLimitConfig): RateLimitResult {
    let window = this.slidingWindows.get(key);
    const now = Date.now();
    
    if (!window) {
      window = {
        requests: [],
        windowMs: config.windowMs,
        maxRequests: config.maxRequests,
      };
    }
    
    // Remove requests outside the window
    window.requests = window.requests.filter(
      timestamp => now - timestamp < window.windowMs
    );
    
    // Check if we're under the limit
    if (window.requests.length < window.maxRequests) {
      window.requests.push(now);
      this.slidingWindows.set(key, window);
      
      return {
        allowed: true,
        remaining: window.maxRequests - window.requests.length,
        resetAt: window.requests.length > 0 
          ? window.requests[0] + window.windowMs 
          : now + window.windowMs,
      };
    } else {
      // Calculate retry after time
      const oldestRequest = window.requests[0];
      const retryAfter = (oldestRequest + window.windowMs) - now;
      
      return {
        allowed: false,
        remaining: 0,
        retryAfter,
        resetAt: oldestRequest + window.windowMs,
      };
    }
  }
  
  /**
   * Get configuration for endpoint
   */
  private getConfig(url: string, method: string): RateLimitConfig {
    // Check for exact endpoint match
    for (const [pattern, config] of this.configs.entries()) {
      if (url.includes(pattern)) {
        return config;
      }
    }
    
    // Check for method match
    const methodConfig = this.configs.get(method.toUpperCase());
    if (methodConfig) {
      return methodConfig;
    }
    
    // Return default config
    return this.configs.get('DEFAULT')!;
  }
  
  /**
   * Generate unique key for rate limiting
   */
  private getKey(url: string, method: string): string {
    // Normalize URL (remove query params and trailing slashes)
    const normalizedUrl = url.split('?')[0].replace(/\/$/, '');
    return `${method.toUpperCase()}:${normalizedUrl}`;
  }
  
  /**
   * Reset rate limit for a specific key
   */
  public resetLimit(url: string, method: string): void {
    const key = this.getKey(url, method);
    this.tokenBuckets.delete(key);
    this.slidingWindows.delete(key);
  }
  
  /**
   * Reset all rate limits
   */
  public resetAll(): void {
    this.tokenBuckets.clear();
    this.slidingWindows.clear();
  }
  
  /**
   * Get current rate limit status
   */
  public getStatus(url: string, method: string): {
    remaining: number;
    limit: number;
    resetAt: number;
  } | null {
    const key = this.getKey(url, method);
    const config = this.getConfig(url, method);
    
    if (config.algorithm === 'token-bucket') {
      const bucket = this.tokenBuckets.get(key);
      if (!bucket) {
        return {
          remaining: config.maxRequests,
          limit: config.maxRequests,
          resetAt: Date.now() + config.windowMs,
        };
      }
      
      return {
        remaining: Math.floor(bucket.tokens),
        limit: bucket.capacity,
        resetAt: bucket.lastRefill + config.windowMs,
      };
    } else {
      const window = this.slidingWindows.get(key);
      if (!window) {
        return {
          remaining: config.maxRequests,
          limit: config.maxRequests,
          resetAt: Date.now() + config.windowMs,
        };
      }
      
      const now = Date.now();
      const validRequests = window.requests.filter(
        timestamp => now - timestamp < window.windowMs
      );
      
      return {
        remaining: window.maxRequests - validRequests.length,
        limit: window.maxRequests,
        resetAt: validRequests.length > 0 
          ? validRequests[0] + window.windowMs 
          : now + window.windowMs,
      };
    }
  }
  
  /**
   * Configure custom rate limit for endpoint
   */
  public configure(pattern: string, config: RateLimitConfig): void {
    this.configs.set(pattern, config);
  }
  
  /**
   * Get all configurations
   */
  public getConfigurations(): Map<string, RateLimitConfig> {
    return new Map(this.configs);
  }
}

// Export singleton instance
export const rateLimiter = new RateLimiterService();
export default rateLimiter;
