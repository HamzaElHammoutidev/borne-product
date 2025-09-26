package com.bizsecure.portal.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Entity representing stock movements for inventory tracking
 * Tracks all stock changes: purchases, sales, adjustments, returns, etc.
 */
@Entity
@Table(name = "stock_movements")
public class StockMovement extends BaseEntity {

    @Column(name = "business_id", nullable = false)
    private UUID businessId;

    @Column(name = "product_id", nullable = false)
    private UUID productId;

    @NotNull(message = "Movement type is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "movement_type", nullable = false)
    private MovementType movementType;

    @NotNull(message = "Quantity is required")
    @Column(name = "quantity", nullable = false, precision = 10, scale = 3)
    private BigDecimal quantity;

    @Column(name = "previous_quantity", precision = 10, scale = 3)
    private BigDecimal previousQuantity;

    @Column(name = "new_quantity", precision = 10, scale = 3)
    private BigDecimal newQuantity;

    @Column(name = "unit_cost", precision = 10, scale = 2)
    private BigDecimal unitCost;

    @Size(max = 255, message = "Reference must not exceed 255 characters")
    @Column(name = "reference", length = 255)
    private String reference;

    @Size(max = 500, message = "Notes must not exceed 500 characters")
    @Column(name = "notes", length = 500)
    private String notes;

    @Column(name = "movement_date", nullable = false)
    private LocalDateTime movementDate;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    // Relationships
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "business_id", insertable = false, updatable = false)
    private Business business;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", insertable = false, updatable = false)
    private Product product;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", insertable = false, updatable = false)
    private User user;

    // Constructors
    public StockMovement() {
        this.movementDate = LocalDateTime.now();
    }

    public StockMovement(UUID businessId, UUID productId, MovementType movementType, 
                        BigDecimal quantity, UUID userId) {
        this();
        this.businessId = businessId;
        this.productId = productId;
        this.movementType = movementType;
        this.quantity = quantity;
        this.userId = userId;
    }

    // Business methods
    /**
     * Check if this is an incoming stock movement (increases stock)
     */
    public boolean isIncoming() {
        return movementType.isIncoming();
    }

    /**
     * Check if this is an outgoing stock movement (decreases stock)
     */
    public boolean isOutgoing() {
        return movementType.isOutgoing();
    }

    /**
     * Check if this is an adjustment movement
     */
    public boolean isAdjustment() {
        return movementType == MovementType.ADJUSTMENT;
    }

    /**
     * Calculate the stock change amount (positive for incoming, negative for outgoing)
     */
    public BigDecimal getStockChange() {
        if (isIncoming()) {
            return quantity.abs();
        } else if (isOutgoing()) {
            return quantity.abs().negate();
        } else {
            // For adjustments, the quantity represents the difference
            return quantity;
        }
    }

    // Getters and Setters
    public UUID getBusinessId() {
        return businessId;
    }

    public void setBusinessId(UUID businessId) {
        this.businessId = businessId;
    }

    public UUID getProductId() {
        return productId;
    }

    public void setProductId(UUID productId) {
        this.productId = productId;
    }

    public MovementType getMovementType() {
        return movementType;
    }

    public void setMovementType(MovementType movementType) {
        this.movementType = movementType;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    public void setQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }

    public BigDecimal getPreviousQuantity() {
        return previousQuantity;
    }

    public void setPreviousQuantity(BigDecimal previousQuantity) {
        this.previousQuantity = previousQuantity;
    }

    public BigDecimal getNewQuantity() {
        return newQuantity;
    }

    public void setNewQuantity(BigDecimal newQuantity) {
        this.newQuantity = newQuantity;
    }

    public BigDecimal getUnitCost() {
        return unitCost;
    }

    public void setUnitCost(BigDecimal unitCost) {
        this.unitCost = unitCost;
    }

    public String getReference() {
        return reference;
    }

    public void setReference(String reference) {
        this.reference = reference;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public LocalDateTime getMovementDate() {
        return movementDate;
    }

    public void setMovementDate(LocalDateTime movementDate) {
        this.movementDate = movementDate;
    }

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public Business getBusiness() {
        return business;
    }

    public void setBusiness(Business business) {
        this.business = business;
    }

    public Product getProduct() {
        return product;
    }

    public void setProduct(Product product) {
        this.product = product;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    /**
     * Enum representing the type of stock movement
     */
    public enum MovementType {
        // Incoming movements (increase stock)
        PURCHASE("Purchase", "Stock received from supplier", true),
        RETURN_CUSTOMER("Customer Return", "Product returned by customer", true),
        ADJUSTMENT_IN("Stock Adjustment", "Manual stock increase", true),
        
        // Outgoing movements (decrease stock)
        SALE("Sale", "Product sold to customer", false),
        RETURN_SUPPLIER("Supplier Return", "Product returned to supplier", false),
        ADJUSTMENT_OUT("Stock Adjustment", "Manual stock decrease", false),
        LOSS("Loss/Damage", "Product lost or damaged", false),
        
        // Special movements
        ADJUSTMENT("Stock Adjustment", "Manual stock adjustment (can be positive or negative)", false);

        private final String displayName;
        private final String description;
        private final boolean incoming;

        MovementType(String displayName, String description, boolean incoming) {
            this.displayName = displayName;
            this.description = description;
            this.incoming = incoming;
        }

        public String getDisplayName() {
            return displayName;
        }

        public String getDescription() {
            return description;
        }

        public boolean isIncoming() {
            return incoming;
        }

        public boolean isOutgoing() {
            return !incoming;
        }
    }
}
