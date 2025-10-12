package com.bizsecure.portal.common.idempotency;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Annotation to mark controller methods as idempotent
 * Requires clients to provide Idempotency-Key header
 * 
 * Usage:
 * <pre>
 * @PostMapping
 * @Idempotent(required = true)
 * public ResponseEntity<?> createBusiness(@RequestBody CreateBusinessRequest request) {
 *     // implementation
 * }
 * </pre>
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface Idempotent {
    
    /**
     * Whether idempotency key is required (default: true)
     * If true and key is missing, returns 400 Bad Request
     */
    boolean required() default true;
    
    /**
     * TTL in hours for the idempotency key (default: 24)
     */
    int ttlHours() default 24;
    
    /**
     * Description for documentation purposes
     */
    String description() default "";
}

