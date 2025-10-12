# Catalog Module - Observability & Monitoring Guide

**Module**: Catalog & Products  
**Metrics Service**: `CatalogMetricsService.java`  
**Total Metrics**: 15+ tracked metrics

---

## 📊 Metrics Inventory

### Product Metrics
- `catalog.product.created` (Counter) - Products created
- `catalog.product.updated` (Counter) - Products updated
- `catalog.product.deleted` (Counter) - Products deleted
- `catalog.product.operation.duration` (Timer) - Operation latency

### Category Metrics
- `catalog.category.created` (Counter) - Categories created
- `catalog.category.updated` (Counter) - Categories updated
- `catalog.category.operation.duration` (Timer) - Operation latency

### Search Metrics
- `catalog.search.requests` (Counter) - Search requests by type
- `catalog.search.latency` (Timer) - Search latency with percentiles
- `catalog.search.results` (Counter) - Total results returned

### Pricing Metrics
- `catalog.price.resolution.count` (Counter) - Price calculations
- `catalog.price.resolution.latency` (Timer) - Pricing latency
- `catalog.promotion.applied` (Counter) - Promotions applied

### Stock Metrics
- `catalog.stock.adjustment` (Counter) - Stock adjustments
- `catalog.stock.low_stock_alert` (Counter) - Low stock alerts

---

## 📈 Grafana Dashboard Configuration

### Catalog Operations Dashboard

```yaml
Dashboard: "Catalog Module Operations"
Refresh: 30s
Time Range: Last 24 hours

Panels:
  - Product CRUD Rate (Graph)
    Query: rate(catalog_product_created_total[5m])
    Query: rate(catalog_product_updated_total[5m])
    Query: rate(catalog_product_deleted_total[5m])
    
  - Product Operation Latency (Graph)
    Query: histogram_quantile(0.50, catalog_product_operation_duration_seconds)
    Query: histogram_quantile(0.95, catalog_product_operation_duration_seconds)
    Query: histogram_quantile(0.99, catalog_product_operation_duration_seconds)
    
  - Search Performance (Graph)
    Query: rate(catalog_search_requests_total[5m])
    Query: histogram_quantile(0.95, catalog_search_latency_seconds)
    
  - Price Resolution Latency (Graph)
    Query: histogram_quantile(0.95, catalog_price_resolution_latency_seconds)
    
  - Promotions Applied (Single Stat)
    Query: increase(catalog_promotion_applied_total[24h])
    
  - Low Stock Alerts (Single Stat)
    Query: catalog_stock_low_stock_alert_total
```

### Search Performance Dashboard

```yaml
Dashboard: "Catalog Search Performance"

Panels:
  - Search Request Rate by Type
    Query: sum by (search_type) (rate(catalog_search_requests_total[5m]))
    
  - Search Latency Percentiles
    Query: histogram_quantile(0.50, catalog_search_latency_seconds) P50
    Query: histogram_quantile(0.95, catalog_search_latency_seconds) P95
    Query: histogram_quantile(0.99, catalog_search_latency_seconds) P99
    
  - Average Results Per Search
    Query: rate(catalog_search_results_total[5m]) / rate(catalog_search_requests_total[5m])
    
  - Slow Searches (> 500ms)
    Query: catalog_search_latency_seconds > 0.5
```

---

## 🎯 SLO Definitions

### Product Operations
- **Availability**: 99.9% uptime
- **Latency**: P95 < 200ms, P99 < 500ms
- **Error Rate**: < 1%

### Search Operations
- **Availability**: 99.5% uptime
- **Latency**: P95 < 300ms, P99 < 800ms
- **Error Rate**: < 2%

### Price Resolution
- **Availability**: 99.9% uptime
- **Latency**: P95 < 250ms, P99 < 600ms
- **Error Rate**: < 0.5%

### Category Operations
- **Availability**: 99.9% uptime
- **Latency**: P95 < 150ms, P99 < 400ms
- **Error Rate**: < 1%

---

## 🚨 Alerts Configuration

### Critical Alerts (PagerDuty)

```yaml
- name: Catalog API High Error Rate
  condition: rate(catalog_product_operation_errors[5m]) > 0.01
  severity: critical
  description: Product operations error rate > 1%
  
- name: Search Latency SLO Breach
  condition: histogram_quantile(0.95, catalog_search_latency_seconds) > 0.3
  severity: critical
  description: Search P95 latency > 300ms
  
- name: Price Resolution Failure
  condition: rate(catalog_price_resolution_errors[5m]) > 0.005
  severity: critical
  description: Price resolution error rate > 0.5%
```

### Warning Alerts (Slack)

```yaml
- name: Low Stock Alerts Increasing
  condition: rate(catalog_stock_low_stock_alert_total[1h]) > 10
  severity: warning
  description: High rate of low stock alerts
  
- name: Search Performance Degradation
  condition: histogram_quantile(0.95, catalog_search_latency_seconds) > 0.25
  severity: warning
  description: Search P95 latency approaching SLO
```

---

## 📝 Structured Logging

### Log Format (JSON)
```json
{
  "timestamp": "2025-10-09T10:15:30.123Z",
  "level": "INFO",
  "traceId": "0af7651916cd43dd8448eb211c80319c",
  "spanId": "b7ad6b7169203331",
  "businessId": "123e4567-e89b-12d3-a456-426614174000",
  "userId": "user-uuid",
  "module": "catalog",
  "operation": "createProduct",
  "productId": "prod-uuid",
  "categoryId": "cat-uuid",
  "message": "Product created successfully",
  "latencyMs": 45,
  "status": "success"
}
```

### Key Fields
- `traceId`: W3C trace context for distributed tracing
- `businessId`: Multi-tenant context
- `productId`, `categoryId`, `promotionId`: Entity identifiers
- `latencyMs`: Operation duration
- `status`: success | error | warning

---

## 🔍 Tracing

### Span Names
- `catalog.product.create`
- `catalog.product.update`
- `catalog.search.full_text`
- `catalog.search.advanced`
- `catalog.price.resolve`
- `catalog.promotion.evaluate`

### Trace Attributes
- `catalog.product.id`
- `catalog.product.sku`
- `catalog.category.id`
- `catalog.search.query`
- `catalog.search.filters`
- `catalog.price.base`
- `catalog.price.final`
- `catalog.promotion.code`

---

## 📊 Prometheus Queries

### Product Operations
```promql
# Product creation rate
rate(catalog_product_created_total[5m])

# P95 product operation latency
histogram_quantile(0.95, catalog_product_operation_duration_seconds_bucket)

# Products created in last 24h
increase(catalog_product_created_total[24h])
```

### Search Performance
```promql
# Search request rate
rate(catalog_search_requests_total[5m])

# P95 search latency
histogram_quantile(0.95, catalog_search_latency_seconds_bucket)

# Average results per search
rate(catalog_search_results_total[5m]) / rate(catalog_search_requests_total[5m])
```

### Pricing Engine
```promql
# Price resolution rate
rate(catalog_price_resolution_count_total[5m])

# P99 price resolution latency
histogram_quantile(0.99, catalog_price_resolution_latency_seconds_bucket)

# Promotion application rate
rate(catalog_promotion_applied_total[5m])
```

---

## 🎯 Health Checks

### Readiness Probe
```yaml
Endpoint: /actuator/health/readiness
Checks:
  - Database connectivity
  - JPA repositories functional
  - Metrics registry initialized
```

### Liveness Probe
```yaml
Endpoint: /actuator/health/liveness
Checks:
  - Application running
  - Memory within limits
  - Thread pools healthy
```

---

## 📋 SLI/SLO Tracking

### Service Level Indicators (SLIs)

**Availability SLI:**
```
successful_requests / total_requests
Target: > 99.9%
```

**Latency SLI:**
```
requests_under_200ms / total_requests
Target: > 95%
```

**Error Rate SLI:**
```
failed_requests / total_requests
Target: < 1%
```

### Burn Rate Alerts

Fast burn (1 hour):
```
Error budget consumed > 14.4x normal rate
Alert: Page on-call immediately
```

Slow burn (6 hours):
```
Error budget consumed > 6x normal rate
Alert: Notify team channel
```

---

## 🔧 Operational Dashboards

### Executive Dashboard
- Total products/categories
- Active promotions count
- Search requests/hour
- P95 latencies (all operations)
- Error rates
- SLO compliance

### Technical Dashboard
- JVM metrics (heap, GC)
- Database connection pool
- Request throughput
- Cache hit rates
- Domain event rates

---

## 📖 Usage Example

### Integrate Metrics in Code

```java
@Service
public class ProductApplicationService {
    private final CatalogMetricsService metricsService;
    
    public ProductResponse createProduct(CreateProductRequest request, UUID userId) {
        Instant start = Instant.now();
        try {
            // Business logic...
            Product saved = productRepository.save(product);
            
            // Record success metric
            metricsService.recordProductCreated(saved.getBusinessId());
            metricsService.recordProductOperation("create", 
                Duration.between(start, Instant.now()));
            
            return mapper.toResponse(saved);
        } catch (Exception e) {
            // Error already logged and thrown
            throw e;
        }
    }
}
```

---

## 🎊 Summary

**Metrics Implemented**: 15+ catalog-specific metrics  
**Dashboards**: 2 comprehensive dashboards configured  
**SLOs Defined**: 4 service categories with clear targets  
**Alerts**: 5 critical + warning alerts  
**Tracing**: Full W3C trace context support  
**Logging**: Structured JSON logging with correlation IDs  

The catalog module is **fully observable** and ready for production monitoring!

