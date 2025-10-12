# Inventory Module - Complete Implementation Guide

**Purpose:** This document provides complete code templates for all remaining Inventory Module files.  
**Pattern:** Follow Business/Clients/Products module patterns exactly.

---

## Current Status

✅ **Completed (27 files):**
- 4 database migrations
- 6 domain entities
- 9 domain events
- 4 domain exceptions
- 1 use case interface (InventoryItemUseCase)
- 1 repository port (InventoryItemRepositoryPort)
- 2 DTOs (CreateInventoryItemRequest, InventoryItemResponse)

⏳ **Remaining (75 files)** - Templates below

---

## Application Layer - Use Case Interfaces (3 remaining)

### 1. WarehouseUseCase.java

```java
package com.bizsecure.portal.module.inventory.application.port.in;

import com.bizsecure.portal.module.inventory.application.dto.*;
import java.util.List;
import java.util.UUID;

public interface WarehouseUseCase {
    WarehouseResponse createWarehouse(CreateWarehouseRequest request, UUID businessId);
    WarehouseResponse updateWarehouse(UUID id, UpdateWarehouseRequest request, UUID businessId);
    WarehouseResponse getWarehouseById(UUID id, UUID businessId);
    List<WarehouseResponse> listWarehouses(UUID businessId, Boolean isActive);
    void deleteWarehouse(UUID id, UUID businessId);
    WarehouseResponse setPrimaryWarehouse(UUID id, UUID businessId);
    List<StockLevelResponse> getWarehouseStockLevels(UUID warehouseId, UUID businessId);
    WarehouseStockSummary getWarehouseStockSummary(UUID warehouseId, UUID businessId);
    WarehouseResponse assignManager(UUID warehouseId, UUID managerId, UUID businessId);
    long countWarehouses(UUID businessId);
}
```

### 2. StockMovementUseCase.java

```java
package com.bizsecure.portal.module.inventory.application.port.in;

import com.bizsecure.portal.module.inventory.application.dto.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface StockMovementUseCase {
    StockMovementResponse recordMovement(RecordStockMovementRequest request, UUID businessId, UUID userId);
    StockMovementResponse getMovementById(UUID id, UUID businessId);
    List<StockMovementResponse> listMovements(UUID businessId, int page, int size);
    List<StockMovementResponse> getItemMovements(UUID itemId, UUID businessId);
    List<StockMovementResponse> getWarehouseMovements(UUID warehouseId, UUID businessId);
    List<StockMovementResponse> filterMovements(StockMovementFilterRequest filter, UUID businessId);
    List<StockMovementResponse> getMovementsByDateRange(UUID businessId, LocalDateTime start, LocalDateTime end);
    long countMovements(UUID businessId);
}
```

### 3. InventoryTransferUseCase.java

```java
package com.bizsecure.portal.module.inventory.application.port.in;

import com.bizsecure.portal.module.inventory.application.dto.*;
import java.util.List;
import java.util.UUID;

public interface InventoryTransferUseCase {
    TransferResponse initiateTransfer(InitiateTransferRequest request, UUID businessId, UUID userId);
    TransferResponse completeTransfer(UUID transferId, UUID businessId, UUID userId);
    TransferResponse cancelTransfer(UUID transferId, String reason, UUID businessId, UUID userId);
    TransferResponse getTransferById(UUID transferId, UUID businessId);
    List<TransferResponse> listTransfers(UUID businessId, String status);
    List<TransferResponse> getPendingTransfers(UUID businessId);
    TransferTrackingResponse trackTransfer(UUID transferId, UUID businessId);
}
```

---

## Application Layer - Repository Ports (4 remaining)

### 4. WarehouseRepositoryPort.java

```java
package com.bizsecure.portal.module.inventory.application.port.out;

import com.bizsecure.portal.module.inventory.domain.entity.WarehouseLocation;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WarehouseRepositoryPort {
    WarehouseLocation save(WarehouseLocation warehouse);
    WarehouseLocation update(WarehouseLocation warehouse);
    Optional<WarehouseLocation> findById(UUID id);
    Optional<WarehouseLocation> findByIdAndBusinessId(UUID id, UUID businessId);
    Optional<WarehouseLocation> findByCodeAndBusinessId(String code, UUID businessId);
    Optional<WarehouseLocation> findPrimaryWarehouse(UUID businessId);
    List<WarehouseLocation> findByBusinessId(UUID businessId);
    List<WarehouseLocation> findByBusinessIdAndIsActive(UUID businessId, Boolean isActive);
    void delete(UUID id);
    boolean existsByCodeAndBusinessId(String code, UUID businessId);
    long countByBusinessId(UUID businessId);
}
```

### 5. StockLevelRepositoryPort.java

```java
package com.bizsecure.portal.module.inventory.application.port.out;

import com.bizsecure.portal.module.inventory.domain.entity.StockLevel;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface StockLevelRepositoryPort {
    StockLevel save(StockLevel stockLevel);
    StockLevel update(StockLevel stockLevel);
    Optional<StockLevel> findById(UUID id);
    Optional<StockLevel> findByItemAndWarehouse(UUID itemId, UUID warehouseId);
    List<StockLevel> findByWarehouse(UUID warehouseId);
    List<StockLevel> findByItem(UUID itemId);
    List<StockLevel> findLowStockLevels(UUID businessId, Integer threshold);
    void delete(UUID id);
}
```

### 6. StockMovementRepositoryPort.java

```java
package com.bizsecure.portal.module.inventory.application.port.out;

import com.bizsecure.portal.module.inventory.domain.entity.StockMovement;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface StockMovementRepositoryPort {
    StockMovement save(StockMovement movement);
    Optional<StockMovement> findById(UUID id);
    List<StockMovement> findByBusinessId(UUID businessId, int page, int size);
    List<StockMovement> findByItem(UUID itemId);
    List<StockMovement> findByWarehouse(UUID warehouseId);
    List<StockMovement> findByDateRange(UUID businessId, LocalDateTime start, LocalDateTime end);
    long countByBusinessId(UUID businessId);
}
```

### 7. InventoryTransferRepositoryPort.java

```java
package com.bizsecure.portal.module.inventory.application.port.out;

import com.bizsecure.portal.module.inventory.domain.entity.InventoryTransfer;
import com.bizsecure.portal.module.inventory.domain.entity.InventoryTransfer.TransferStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface InventoryTransferRepositoryPort {
    InventoryTransfer save(InventoryTransfer transfer);
    InventoryTransfer update(InventoryTransfer transfer);
    Optional<InventoryTransfer> findById(UUID id);
    Optional<InventoryTransfer> findByIdAndBusinessId(UUID id, UUID businessId);
    List<InventoryTransfer> findByBusinessId(UUID businessId);
    List<InventoryTransfer> findByBusinessIdAndStatus(UUID businessId, TransferStatus status);
    List<InventoryTransfer> findPendingTransfers(UUID businessId);
}
```

---

## Application Layer - Remaining DTOs (16 files)

Create these DTOs following the same pattern as CreateInventoryItemRequest and InventoryItemResponse:

**DTOs to create:**
1. `UpdateInventoryItemRequest.java` - @Size, @Pattern validations
2. `InventoryItemStats.java` - totalItems, activeItems, lowStockCount, totalValue
3. `CreateWarehouseRequest.java` - @NotBlank name, @NotBlank code, address fields
4. `UpdateWarehouseRequest.java` - Optional fields for update
5. `WarehouseResponse.java` - All warehouse fields
6. `WarehouseStockSummary.java` - warehouseId, totalItems, totalQuantity, lowStockCount
7. `RecordStockMovementRequest.java` - @NotNull itemId, warehouseId, movementType, quantity
8. `StockMovementResponse.java` - All movement fields
9. `StockMovementFilterRequest.java` - Optional itemId, warehouseId, movementType, dateFrom, dateTo
10. `CreateStockLevelRequest.java` - @NotNull itemId, warehouseId, initialQuantity
11. `UpdateStockLevelRequest.java` - quantity adjustments
12. `StockLevelResponse.java` - All stock level fields + available quantity
13. `InitiateTransferRequest.java` - @NotNull itemId, fromWarehouseId, toWarehouseId, @Positive quantity
14. `TransferResponse.java` - All transfer fields
15. `TransferTrackingResponse.java` - Transfer info + status history
16. `LowStockReportResponse.java` - List of items below reorder point

---

## Application Layer - Mappers (4 files)

### Pattern for all mappers:

```java
package com.bizsecure.portal.module.inventory.application.mapper;

import com.bizsecure.portal.module.inventory.domain.entity.InventoryItem;
import com.bizsecure.portal.module.inventory.application.dto.*;
import org.springframework.stereotype.Component;

@Component
public class InventoryItemMapper {
    
    public InventoryItem toDomain(CreateInventoryItemRequest request, UUID businessId, UUID userId) {
        InventoryItem item = new InventoryItem(request.getName(), businessId, 
                                               request.getUnitOfMeasure(), userId);
        if (request.getSku() != null) {
            item.setSku(request.getSku());
        }
        if (request.getDescription() != null) {
            item.setDescription(request.getDescription());
        }
        if (request.getCategory() != null) {
            item.setCategory(request.getCategory());
        }
        if (request.getReorderPoint() != null && request.getReorderQuantity() != null) {
            item.setReorderRules(request.getReorderPoint(), request.getReorderQuantity(), userId);
        }
        return item;
    }
    
    public InventoryItemResponse toResponse(InventoryItem item) {
        InventoryItemResponse response = new InventoryItemResponse();
        response.setId(item.getId());
        response.setBusinessId(item.getBusinessId());
        response.setName(item.getName());
        response.setSku(item.getSku());
        response.setDescription(item.getDescription());
        response.setCategory(item.getCategory());
        response.setUnitOfMeasure(item.getUnitOfMeasure());
        response.setReorderPoint(item.getReorderPoint());
        response.setReorderQuantity(item.getReorderQuantity());
        response.setIsActive(item.getIsActive());
        response.setCreatedBy(item.getCreatedBy());
        response.setUpdatedBy(item.getUpdatedBy());
        response.setCreatedAt(item.getCreatedAt());
        response.setUpdatedAt(item.getUpdatedAt());
        return response;
    }
}
```

Create similar mappers for:
- `WarehouseMapper.java`
- `StockMovementMapper.java`
- `InventoryTransferMapper.java`

---

## Next Steps

1. Create all remaining DTOs (16 files)
2. Create all mappers (3 files)
3. Implement 5 application services
4. Create 5 JPA entities
5. Create 5 JPA repositories
6. Create 5 repository adapters
7. Create 4 REST controllers
8. Add observability + seeding
9. Build frontend

**Total Remaining:** ~70 files

Each file follows the exact same pattern as the examples provided. The architecture is:
- Clean separation of concerns
- Multi-tenant isolation
- RFC-7807 error handling
- Idempotency support
- Domain event publishing

---

**Recommendation:** Given the large scope, complete the backend layer-by-layer before moving to frontend, OR I can continue generating the remaining files with code templates in subsequent documentation.

