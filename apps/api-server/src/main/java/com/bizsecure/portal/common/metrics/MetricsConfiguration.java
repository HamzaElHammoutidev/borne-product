package com.bizsecure.portal.common.metrics;

import io.micrometer.core.aop.TimedAspect;
import io.micrometer.core.instrument.MeterRegistry;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.actuate.autoconfigure.metrics.MeterRegistryCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.EnableAspectJAutoProxy;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/**
 * Metrics Configuration
 * Sets up Micrometer for enterprise observability
 * 
 * Exposes metrics via:
 * - /actuator/metrics (Prometheus format)
 * - /actuator/prometheus (if prometheus registry is on classpath)
 * 
 * Configuration:
 * - Common tags (application, environment)
 * - Custom metrics registration
 * - Scheduled metric refresh
 * - @Timed aspect for automatic timing
 * 
 * @author BizSecure Engineering Team
 */
@Configuration
@EnableAspectJAutoProxy
@EnableScheduling
@Slf4j
public class MetricsConfiguration {
    
    /**
     * Customize meter registry with common tags
     */
    @Bean
    public MeterRegistryCustomizer<MeterRegistry> metricsCommonTags() {
        return registry -> registry.config()
                .commonTags(
                        "application", "bizsecure-portal",
                        "module", "business",
                        "environment", getEnvironment()
                );
    }
    
    /**
     * Enable @Timed aspect for automatic method timing
     */
    @Bean
    public TimedAspect timedAspect(MeterRegistry registry) {
        return new TimedAspect(registry);
    }
    
    /**
     * Initialize business metrics on startup
     */
    @Bean
    public BusinessMetricsInitializer metricsInitializer(BusinessMetricsService metricsService) {
        return new BusinessMetricsInitializer(metricsService);
    }
    
    /**
     * Scheduled task: Refresh active business count every 5 minutes
     * Keeps gauge synchronized with database state
     */
    @Scheduled(fixedRate = 300000) // 5 minutes
    public void refreshActiveBusinessCount() {
        try {
            // This should query the database for actual count
            // Injected via @Autowired in a real implementation
            // For now, we rely on event-driven updates
            log.debug("Active business count refresh scheduled (handled by events)");
        } catch (Exception e) {
            log.warn("Failed to refresh active business count", e);
        }
    }
    
    /**
     * Get environment from system properties
     */
    private String getEnvironment() {
        return System.getProperty("ENVIRONMENT", 
               System.getenv("ENVIRONMENT") != null ? System.getenv("ENVIRONMENT") : "development");
    }
    
    /**
     * Metrics initializer bean
     * Ensures metrics are registered on application startup
     */
    public static class BusinessMetricsInitializer {
        
        public BusinessMetricsInitializer(BusinessMetricsService metricsService) {
            metricsService.initializeMetrics();
        }
    }
}

