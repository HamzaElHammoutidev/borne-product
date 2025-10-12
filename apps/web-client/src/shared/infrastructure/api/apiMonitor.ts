/**
 * API Monitoring and Telemetry Service
 * 
 * Tracks:
 * - Request/Response metrics
 * - Error rates and patterns
 * - Performance bottlenecks
 * - API usage analytics
 */

interface RequestLog {
  requestId: string;
  method: string;
  url: string;
  headers: any;
  timestamp: string;
}

interface ResponseLog {
  requestId: string;
  status: number;
  statusText: string;
  responseTime: number;
  dataSize?: number;
  error?: string;
  timestamp: string;
}

interface ApiMetric {
  endpoint: string;
  method: string;
  duration: number;
  status: number;
  success: boolean;
  errorType?: string;
}

interface ErrorPattern {
  endpoint: string;
  errorType: string;
  count: number;
  lastOccurred: string;
  samples: Array<{
    timestamp: string;
    message: string;
    stack?: string;
  }>;
}

interface PerformanceMetric {
  endpoint: string;
  averageTime: number;
  minTime: number;
  maxTime: number;
  requestCount: number;
  p50: number;
  p95: number;
  p99: number;
}

class ApiMonitoringService {
  private requestLogs: RequestLog[] = [];
  private responseLogs: ResponseLog[] = [];
  private metrics: ApiMetric[] = [];
  private errorPatterns: Map<string, ErrorPattern> = new Map();
  private performanceMetrics: Map<string, PerformanceMetric> = new Map();
  
  // Configuration
  private readonly MAX_LOGS = 1000;
  private readonly MAX_METRICS = 5000;
  private readonly FLUSH_INTERVAL = 60000; // 1 minute
  private readonly ENABLE_CONSOLE_LOGS = import.meta.env.DEV;
  
  constructor() {
    // Start periodic flush to prevent memory buildup
    this.startPeriodicFlush();
    
    // Load persisted metrics from localStorage
    this.loadPersistedMetrics();
  }
  
  /**
   * Log incoming request
   */
  public logRequest(log: RequestLog): void {
    this.requestLogs.push(log);
    
    // Trim old logs
    if (this.requestLogs.length > this.MAX_LOGS) {
      this.requestLogs = this.requestLogs.slice(-this.MAX_LOGS);
    }
    
    if (this.ENABLE_CONSOLE_LOGS) {
      console.log(`[API] → ${log.method} ${log.url}`, {
        requestId: log.requestId,
        timestamp: log.timestamp,
      });
    }
  }
  
  /**
   * Log response
   */
  public logResponse(log: ResponseLog): void {
    this.responseLogs.push(log);
    
    // Trim old logs
    if (this.responseLogs.length > this.MAX_LOGS) {
      this.responseLogs = this.responseLogs.slice(-this.MAX_LOGS);
    }
    
    if (this.ENABLE_CONSOLE_LOGS) {
      const statusEmoji = log.status >= 200 && log.status < 300 ? '✓' : '✗';
      console.log(
        `[API] ${statusEmoji} ${log.status} (${log.responseTime}ms)`,
        {
          requestId: log.requestId,
          error: log.error,
        }
      );
    }
  }
  
  /**
   * Track API metric
   */
  public trackMetric(metric: ApiMetric): void {
    this.metrics.push(metric);
    
    // Trim old metrics
    if (this.metrics.length > this.MAX_METRICS) {
      this.metrics = this.metrics.slice(-this.MAX_METRICS);
    }
    
    // Update performance metrics
    this.updatePerformanceMetrics(metric);
    
    // Track error patterns
    if (!metric.success && metric.errorType) {
      this.trackErrorPattern(metric);
    }
  }
  
  /**
   * Log error
   */
  public logError(error: any, context: string): void {
    const errorLog = {
      context,
      message: error.message || 'Unknown error',
      stack: error.stack,
      timestamp: new Date().toISOString(),
      errorType: this.categorizeError(error),
    };
    
    if (this.ENABLE_CONSOLE_LOGS) {
      console.error(`[API ERROR] ${context}:`, errorLog);
    }
    
    // Track error pattern
    this.trackErrorPatternFromError(errorLog);
  }
  
  /**
   * Update performance metrics
   */
  private updatePerformanceMetrics(metric: ApiMetric): void {
    const key = `${metric.method}:${metric.endpoint}`;
    let perfMetric = this.performanceMetrics.get(key);
    
    if (!perfMetric) {
      perfMetric = {
        endpoint: metric.endpoint,
        averageTime: metric.duration,
        minTime: metric.duration,
        maxTime: metric.duration,
        requestCount: 1,
        p50: metric.duration,
        p95: metric.duration,
        p99: metric.duration,
      };
    } else {
      // Update metrics
      perfMetric.requestCount++;
      perfMetric.minTime = Math.min(perfMetric.minTime, metric.duration);
      perfMetric.maxTime = Math.max(perfMetric.maxTime, metric.duration);
      
      // Calculate new average
      perfMetric.averageTime = 
        (perfMetric.averageTime * (perfMetric.requestCount - 1) + metric.duration) / 
        perfMetric.requestCount;
      
      // Calculate percentiles (simplified)
      const recentDurations = this.metrics
        .filter(m => m.endpoint === metric.endpoint && m.method === metric.method)
        .map(m => m.duration)
        .sort((a, b) => a - b);
      
      if (recentDurations.length > 0) {
        perfMetric.p50 = recentDurations[Math.floor(recentDurations.length * 0.5)];
        perfMetric.p95 = recentDurations[Math.floor(recentDurations.length * 0.95)];
        perfMetric.p99 = recentDurations[Math.floor(recentDurations.length * 0.99)];
      }
    }
    
    this.performanceMetrics.set(key, perfMetric);
  }
  
  /**
   * Track error pattern
   */
  private trackErrorPattern(metric: ApiMetric): void {
    const key = `${metric.endpoint}:${metric.errorType}`;
    let pattern = this.errorPatterns.get(key);
    
    if (!pattern) {
      pattern = {
        endpoint: metric.endpoint,
        errorType: metric.errorType || 'UNKNOWN',
        count: 1,
        lastOccurred: new Date().toISOString(),
        samples: [],
      };
    } else {
      pattern.count++;
      pattern.lastOccurred = new Date().toISOString();
    }
    
    this.errorPatterns.set(key, pattern);
  }
  
  /**
   * Track error pattern from error log
   */
  private trackErrorPatternFromError(errorLog: any): void {
    const key = `${errorLog.context}:${errorLog.errorType}`;
    let pattern = this.errorPatterns.get(key);
    
    if (!pattern) {
      pattern = {
        endpoint: errorLog.context,
        errorType: errorLog.errorType,
        count: 1,
        lastOccurred: errorLog.timestamp,
        samples: [],
      };
    } else {
      pattern.count++;
      pattern.lastOccurred = errorLog.timestamp;
    }
    
    // Keep last 5 samples
    pattern.samples.push({
      timestamp: errorLog.timestamp,
      message: errorLog.message,
      stack: errorLog.stack,
    });
    
    if (pattern.samples.length > 5) {
      pattern.samples = pattern.samples.slice(-5);
    }
    
    this.errorPatterns.set(key, pattern);
  }
  
  /**
   * Categorize error type
   */
  private categorizeError(error: any): string {
    if (error.response) {
      const status = error.response.status;
      if (status >= 400 && status < 500) return 'CLIENT_ERROR';
      if (status >= 500) return 'SERVER_ERROR';
    }
    
    if (error.message?.includes('timeout')) return 'TIMEOUT_ERROR';
    if (error.message?.includes('Network')) return 'NETWORK_ERROR';
    if (error.code === 'ECONNABORTED') return 'ABORTED_ERROR';
    
    return 'UNKNOWN_ERROR';
  }
  
  /**
   * Get performance summary
   */
  public getPerformanceSummary(): {
    slowestEndpoints: PerformanceMetric[];
    fastestEndpoints: PerformanceMetric[];
    totalRequests: number;
    averageResponseTime: number;
  } {
    const allMetrics = Array.from(this.performanceMetrics.values());
    
    const slowest = [...allMetrics]
      .sort((a, b) => b.averageTime - a.averageTime)
      .slice(0, 10);
    
    const fastest = [...allMetrics]
      .sort((a, b) => a.averageTime - b.averageTime)
      .slice(0, 10);
    
    const totalRequests = allMetrics.reduce((sum, m) => sum + m.requestCount, 0);
    const totalTime = allMetrics.reduce(
      (sum, m) => sum + m.averageTime * m.requestCount,
      0
    );
    const averageTime = totalRequests > 0 ? totalTime / totalRequests : 0;
    
    return {
      slowestEndpoints: slowest,
      fastestEndpoints: fastest,
      totalRequests,
      averageResponseTime: averageTime,
    };
  }
  
  /**
   * Get error summary
   */
  public getErrorSummary(): {
    totalErrors: number;
    errorsByType: Map<string, number>;
    topErrors: ErrorPattern[];
    recentErrors: ErrorPattern[];
  } {
    const patterns = Array.from(this.errorPatterns.values());
    
    const totalErrors = patterns.reduce((sum, p) => sum + p.count, 0);
    
    const errorsByType = new Map<string, number>();
    patterns.forEach(p => {
      const current = errorsByType.get(p.errorType) || 0;
      errorsByType.set(p.errorType, current + p.count);
    });
    
    const topErrors = [...patterns]
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
    
    const recentErrors = [...patterns]
      .sort((a, b) => new Date(b.lastOccurred).getTime() - new Date(a.lastOccurred).getTime())
      .slice(0, 10);
    
    return {
      totalErrors,
      errorsByType,
      topErrors,
      recentErrors,
    };
  }
  
  /**
   * Get API health status
   */
  public getHealthStatus(): {
    status: 'healthy' | 'degraded' | 'critical';
    errorRate: number;
    averageResponseTime: number;
    slowRequests: number;
    issues: string[];
  } {
    const recentMetrics = this.metrics.slice(-100);
    const totalRequests = recentMetrics.length;
    const failedRequests = recentMetrics.filter(m => !m.success).length;
    const errorRate = totalRequests > 0 ? (failedRequests / totalRequests) * 100 : 0;
    
    const avgTime = totalRequests > 0
      ? recentMetrics.reduce((sum, m) => sum + m.duration, 0) / totalRequests
      : 0;
    
    const slowRequests = recentMetrics.filter(m => m.duration > 3000).length;
    
    const issues: string[] = [];
    let status: 'healthy' | 'degraded' | 'critical' = 'healthy';
    
    if (errorRate > 50) {
      status = 'critical';
      issues.push(`High error rate: ${errorRate.toFixed(1)}%`);
    } else if (errorRate > 20) {
      status = 'degraded';
      issues.push(`Elevated error rate: ${errorRate.toFixed(1)}%`);
    }
    
    if (avgTime > 5000) {
      status = status === 'healthy' ? 'degraded' : status;
      issues.push(`Slow average response time: ${avgTime.toFixed(0)}ms`);
    }
    
    if (slowRequests > totalRequests * 0.3) {
      status = status === 'healthy' ? 'degraded' : status;
      issues.push(`High number of slow requests: ${slowRequests}`);
    }
    
    return {
      status,
      errorRate,
      averageResponseTime: avgTime,
      slowRequests,
      issues,
    };
  }
  
  /**
   * Export metrics for external analytics
   */
  public exportMetrics(): {
    requests: RequestLog[];
    responses: ResponseLog[];
    metrics: ApiMetric[];
    errorPatterns: ErrorPattern[];
    performance: PerformanceMetric[];
    health: ReturnType<typeof this.getHealthStatus>;
    performanceSummary: ReturnType<typeof this.getPerformanceSummary>;
    errorSummary: ReturnType<typeof this.getErrorSummary>;
  } {
    return {
      requests: this.requestLogs,
      responses: this.responseLogs,
      metrics: this.metrics,
      errorPatterns: Array.from(this.errorPatterns.values()),
      performance: Array.from(this.performanceMetrics.values()),
      health: this.getHealthStatus(),
      performanceSummary: this.getPerformanceSummary(),
      errorSummary: this.getErrorSummary(),
    };
  }
  
  /**
   * Persist metrics to localStorage
   */
  private persistMetrics(): void {
    try {
      const data = {
        errorPatterns: Array.from(this.errorPatterns.entries()),
        performanceMetrics: Array.from(this.performanceMetrics.entries()),
        timestamp: new Date().toISOString(),
      };
      
      localStorage.setItem('api_metrics', JSON.stringify(data));
    } catch (err) {
      console.error('Failed to persist metrics:', err);
    }
  }
  
  /**
   * Load persisted metrics from localStorage
   */
  private loadPersistedMetrics(): void {
    try {
      const stored = localStorage.getItem('api_metrics');
      if (!stored) return;
      
      const data = JSON.parse(stored);
      
      if (data.errorPatterns) {
        this.errorPatterns = new Map(data.errorPatterns);
      }
      
      if (data.performanceMetrics) {
        this.performanceMetrics = new Map(data.performanceMetrics);
      }
    } catch (err) {
      console.error('Failed to load persisted metrics:', err);
    }
  }
  
  /**
   * Clear all metrics
   */
  public clearMetrics(): void {
    this.requestLogs = [];
    this.responseLogs = [];
    this.metrics = [];
    this.errorPatterns.clear();
    this.performanceMetrics.clear();
    
    localStorage.removeItem('api_metrics');
  }
  
  /**
   * Start periodic flush
   */
  private startPeriodicFlush(): void {
    setInterval(() => {
      this.persistMetrics();
      
      // Optionally send to external analytics service
      if (import.meta.env.VITE_ANALYTICS_ENABLED === 'true') {
        this.sendToAnalytics();
      }
    }, this.FLUSH_INTERVAL);
  }
  
  /**
   * Send metrics to external analytics service
   */
  private async sendToAnalytics(): Promise<void> {
    try {
      const analyticsEndpoint = import.meta.env.VITE_ANALYTICS_ENDPOINT;
      if (!analyticsEndpoint) return;
      
      const metrics = this.exportMetrics();
      
      await fetch(analyticsEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(metrics),
      });
    } catch (err) {
      console.error('Failed to send analytics:', err);
    }
  }
}

// Export singleton instance
export const apiMonitor = new ApiMonitoringService();
export default apiMonitor;
