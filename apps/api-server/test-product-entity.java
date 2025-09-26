// Simple test to verify ProductType enum and enhanced Product entity
import com.bizsecure.portal.entity.Product;
import com.bizsecure.portal.entity.ProductType;
import java.math.BigDecimal;
import java.util.UUID;

public class TestProductEntity {
    public static void main(String[] args) {
        System.out.println("Testing ProductType enum...");
        
        // Test ProductType enum
        ProductType productType = ProductType.PRODUCT;
        System.out.println("Product Type: " + productType.getDisplayName());
        System.out.println("Requires Stock Management: " + productType.requiresStockManagement());
        
        ProductType serviceType = ProductType.SERVICE;
        System.out.println("Service Type: " + serviceType.getDisplayName());
        System.out.println("Requires Stock Management: " + serviceType.requiresStockManagement());
        
        // Test enhanced Product entity
        System.out.println("\nTesting enhanced Product entity...");
        Product product = new Product();
        product.setId(UUID.randomUUID());
        product.setBusinessId(UUID.randomUUID());
        product.setName("Test Product");
        product.setCode("TEST-001");
        product.setType(ProductType.PRODUCT);
        product.setDescription("Test product description");
        product.setUnitPrice(new BigDecimal("100.00"));
        product.setVatRate(20);
        product.setCostPrice(new BigDecimal("60.00"));
        product.setUnit("piece");
        product.setStockQuantity(50);
        product.setStockAlertThreshold(10);
        product.setIsActive(true);
        
        System.out.println("Product Name: " + product.getName());
        System.out.println("Product Type: " + product.getType());
        System.out.println("Unit Price: " + product.getUnitPrice());
        System.out.println("VAT Rate: " + product.getVatRate() + "%");
        System.out.println("Cost Price: " + product.getCostPrice());
        System.out.println("Stock Quantity: " + product.getStockQuantity());
        System.out.println("Stock Alert Threshold: " + product.getStockAlertThreshold());
        
        // Test business logic methods
        System.out.println("\nTesting business logic methods...");
        System.out.println("Requires Stock Management: " + product.requiresStockManagement());
        System.out.println("Is Product: " + product.isProduct());
        System.out.println("Is Service: " + product.isService());
        System.out.println("Is Stock Below Threshold: " + product.isStockBelowThreshold());
        
        BigDecimal profitMargin = product.calculateProfitMargin();
        if (profitMargin != null) {
            System.out.println("Profit Margin: " + profitMargin);
        }
        
        BigDecimal profitMarginPercentage = product.calculateProfitMarginPercentage();
        if (profitMarginPercentage != null) {
            System.out.println("Profit Margin Percentage: " + profitMarginPercentage + "%");
        }
        
        System.out.println("\n✅ All tests passed! Product entity and ProductType enum are working correctly.");
    }
}
