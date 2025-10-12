/**
 * RUM Telemetry Service
 * Real User Monitoring with correlation to backend traces
 * 
 * Enterprise features:
 * - Event tracking with businessId and userId context
 * - Correlation with backend traces via traceId
 * - Web vitals tracking (CLS, LCP, INP)
 * - Error tracking with Problem+JSON context
 * - Performance metrics
 * - User journey tracking
 * 
 * Supports multiple backends:
 * - Console (development)
 * - Google Analytics
 * - Datadog RUM
 * - Custom analytics endpoint
 */

import { ProblemDetail } from '@/shared/types/problemDetails';

/**
 * Telemetry event
 */
interface TelemetryEvent {
  /** Event name (e.g., ui.business.create.clicked) */
  name: string;
  
  /** Event category (e.g., business, invoice, quote) */
  category: string;
  
  /** Event action (e.g., create, update, delete) */
  action: string;
  
  /** Event properties */
  properties?: Record<string, any>;
  
  /** Timestamp */
  timestamp: number;
  
  /** Trace ID for correlation with backend */
  traceId?: string;
  
  /** Business ID (tenant context) */
  businessId?: string;
  
  /** User ID */
  userId?: string;
  
  /** Session ID */
  sessionId?: string;
}

/**
 * Performance metrics
 */
interface PerformanceMetric {
  name: string;
  value: number;
  unit: string;
  tags?: Record<string, string>;
}

/**
 * Web Vitals metrics
 */
interface WebVital {
  name: 'CLS' | 'LCP' | 'INP' | 'FCP' | 'TTFB';
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  delta: number;
  id: string;
}

class TelemetryService {
  private sessionId: string;
  private currentBusinessId: string | null = null;
  private currentUserId: string | null = null;
  private isEnabled: boolean = true;
  
  constructor() {
    this.sessionId = this.generateSessionId();
    this.initializeWebVitals();
  }
  
  /**
   * Set current business context
   */
  setBusinessContext(businessId: string | null): void {
    this.currentBusinessId = businessId;
  }
  
  /**
   * Set current user context
   */
  setUserContext(userId: string | null): void {
    this.currentUserId = userId;
  }
  
  /**
   * Enable or disable telemetry
   */
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }
  
  /**
   * Track an event
   * 
   * @example
   * telemetry.track('ui.business.create.clicked', {
   *   category: 'business',
   *   action: 'create',
   *   properties: { plan: 'professional' }
   * });
   */
  track(eventName: string, options: {
    category?: string;
    action?: string;
    properties?: Record<string, any>;
    traceId?: string;
  } = {}): void {
    
    if (!this.isEnabled) return;
    
    const event: TelemetryEvent = {
      name: eventName,
      category: options.category || this.extractCategory(eventName),
      action: options.action || this.extractAction(eventName),
      properties: options.properties || {},
      timestamp: Date.now(),
      traceId: options.traceId,
      businessId: this.currentBusinessId || undefined,
      userId: this.currentUserId || undefined,
      sessionId: this.sessionId,
    };
    
    // Send to backends
    this.sendToConsole(event);
    this.sendToAnalytics(event);
    this.sendToCustomEndpoint(event);
  }
  
  /**
   * Track business-specific events
   */
  trackBusiness(action: string, properties?: Record<string, any>, traceId?: string): void {
    this.track(`ui.business.${action}`, {
      category: 'business',
      action,
      properties,
      traceId,
    });
  }
  
  /**
   * Track error
   */
  trackError(error: any, context?: Record<string, any>): void {
    if (!this.isEnabled) return;
    
    // Extract Problem+JSON if available
    const problemDetail: ProblemDetail | null = error?.problemDetail || 
                                                  (isProblemDetail(error?.response?.data) ? error.response.data : null);
    
    const errorEvent = {
      name: 'ui.error.occurred',
      category: 'error',
      action: 'error',
      properties: {
        message: error?.message || 'Unknown error',
        status: error?.response?.status || error?.status,
        traceId: problemDetail?.trace_id,
        problemType: problemDetail?.type,
        problemTitle: problemDetail?.title,
        path: problemDetail?.path,
        method: problemDetail?.method,
        ...context,
      },
      timestamp: Date.now(),
      traceId: problemDetail?.trace_id,
      businessId: this.currentBusinessId || undefined,
      userId: this.currentUserId || undefined,
      sessionId: this.sessionId,
    };
    
    this.sendToConsole(errorEvent);
    this.sendToAnalytics(errorEvent);
    this.sendToCustomEndpoint(errorEvent);
  }
  
  /**
   * Track performance metric
   */
  trackPerformance(metric: PerformanceMetric): void {
    if (!this.isEnabled) return;
    
    const perfEvent = {
      name: `perf.${metric.name}`,
      category: 'performance',
      action: 'metric',
      properties: {
        value: metric.value,
        unit: metric.unit,
        ...metric.tags,
      },
      timestamp: Date.now(),
      businessId: this.currentBusinessId || undefined,
      userId: this.currentUserId || undefined,
      sessionId: this.sessionId,
    };
    
    this.sendToConsole(perfEvent);
    this.sendToAnalytics(perfEvent);
  }
  
  /**
   * Track web vital
   */
  trackWebVital(vital: WebVital): void {
    if (!this.isEnabled) return;
    
    const vitalEvent = {
      name: `webvital.${vital.name.toLowerCase()}`,
      category: 'web-vitals',
      action: 'vital',
      properties: {
        value: vital.value,
        rating: vital.rating,
        delta: vital.delta,
        id: vital.id,
      },
      timestamp: Date.now(),
      businessId: this.currentBusinessId || undefined,
      userId: this.currentUserId || undefined,
      sessionId: this.sessionId,
    };
    
    this.sendToConsole(vitalEvent);
    this.sendToAnalytics(vitalEvent);
  }
  
  /**
   * Initialize Web Vitals tracking
   */
  private initializeWebVitals(): void {
    if (typeof window === 'undefined') return;
    
    // Track web vitals using web-vitals library (if available)
    // This is a placeholder - install web-vitals package for production
    if ((window as any).webVitals) {
      const { onCLS, onFCP, onINP, onLCP, onTTFB } = (window as any).webVitals;
      
      onCLS((metric: any) => this.trackWebVital(metric));
      onFCP((metric: any) => this.trackWebVital(metric));
      onINP((metric: any) => this.trackWebVital(metric));
      onLCP((metric: any) => this.trackWebVital(metric));
      onTTFB((metric: any) => this.trackWebVital(metric));
    }
  }
  
  /**
   * Send event to console (development)
   */
  private sendToConsole(event: TelemetryEvent): void {
    if (import.meta.env.DEV) {
      console.log('[Telemetry]', event.name, {
        category: event.category,
        action: event.action,
        traceId: event.traceId,
        businessId: event.businessId,
        properties: event.properties,
      });
    }
  }
  
  /**
   * Send event to analytics (Google Analytics, etc.)
   */
  private sendToAnalytics(event: TelemetryEvent): void {
    // Google Analytics 4
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', event.name, {
        event_category: event.category,
        event_label: event.action,
        business_id: event.businessId,
        user_id: event.userId,
        trace_id: event.traceId,
        ...event.properties,
      });
    }
    
    // Datadog RUM
    if (typeof window !== 'undefined' && (window as any).DD_RUM) {
      (window as any).DD_RUM.addAction(event.name, {
        category: event.category,
        action: event.action,
        businessId: event.businessId,
        userId: event.userId,
        traceId: event.traceId,
        ...event.properties,
      });
    }
  }
  
  /**
   * Send event to custom analytics endpoint
   */
  private async sendToCustomEndpoint(event: TelemetryEvent): Promise<void> {
    // Send to backend analytics API (if configured)
    const analyticsUrl = import.meta.env.VITE_ANALYTICS_URL;
    if (!analyticsUrl) return;
    
    try {
      await fetch(analyticsUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
        // Don't wait for response
        keepalive: true,
      });
    } catch (err) {
      // Silently fail - don't break app for analytics
      if (import.meta.env.DEV) {
        console.warn('Failed to send telemetry event:', err);
      }
    }
  }
  
  /**
   * Extract category from event name
   * Example: ui.business.create.clicked -> business
   */
  private extractCategory(eventName: string): string {
    const parts = eventName.split('.');
    return parts.length >= 2 ? parts[1] : 'unknown';
  }
  
  /**
   * Extract action from event name
   * Example: ui.business.create.clicked -> create
   */
  private extractAction(eventName: string): string {
    const parts = eventName.split('.');
    return parts.length >= 3 ? parts[2] : 'unknown';
  }
  
  /**
   * Generate session ID
   */
  private generateSessionId(): string {
    // Check for existing session ID
    const existing = sessionStorage.getItem('telemetry_session_id');
    if (existing) return existing;
    
    // Generate new session ID
    const sessionId = crypto.randomUUID();
    sessionStorage.setItem('telemetry_session_id', sessionId);
    return sessionId;
  }
}

// Export singleton instance
export const telemetry = new TelemetryService();

// Export class for custom instances
export { TelemetryService };

