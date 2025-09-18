package com.bizsecure.portal.module.invoice;

import com.intuit.karate.junit5.Karate;
import com.bizsecure.portal.TestSecurityConfig;
import com.bizsecure.portal.TestDataSetup;
import org.junit.jupiter.api.BeforeAll;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

/**
 * Comprehensive Invoice Testing Suite Runner
 * 
 * This test runner executes all invoice-related tests including:
 * - API endpoint testing
 * - Error handling and validation
 * - Performance and load testing
 * - Security and authorization testing
 * - Integration and workflow testing
 * 
 * Note: WebSocket tests are disabled as they use STOMP protocol which is incompatible with Karate.
 * WebSocket functionality should be tested using Spring Test with STOMP client.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:h2:mem:testdb",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "spring.flyway.enabled=false",
    "server.servlet.context-path=/"
})
@Import({TestSecurityConfig.class, TestDataSetup.class})
class InvoiceComprehensiveTestRunner {
    
    @LocalServerPort
    private int serverPort;
    
    @BeforeAll
    static void beforeAll() {
        System.setProperty("karate.env", "test");
        System.setProperty("karate.config.dir", "src/test/resources");
    }

    @Karate.Test
    Karate testInvoiceComprehensive() {
        return Karate.run("classpath:invoice-comprehensive.feature")
                .tags("@comprehensive")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    // WebSocket tests disabled - using STOMP protocol which is incompatible with Karate
    // @Karate.Test
    // Karate testInvoiceWebSocket() {
    //     return Karate.run("classpath:invoice-websocket.feature")
    //             .tags("@websocket")
    //             .systemProperty("local.server.port", String.valueOf(serverPort));
    // }

    @Karate.Test
    Karate testInvoiceErrorHandling() {
        return Karate.run("classpath:invoice-error-handling.feature")
                .tags("@error-handling")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testInvoicePerformance() {
        return Karate.run("classpath:invoice-performance.feature")
                .tags("@performance")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testInvoiceSecurity() {
        return Karate.run("classpath:invoice-security.feature")
                .tags("@security")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testInvoiceIntegration() {
        return Karate.run("classpath:invoice-integration-comprehensive.feature")
                .tags("@integration")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testInvoiceSmoke() {
        return Karate.run("classpath:invoice-smoke.feature")
                .tags("@smoke")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testInvoiceRegression() {
        return Karate.run("classpath:invoice-regression.feature")
                .tags("@regression")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testAllInvoiceTests() {
        return Karate.run("classpath:invoice-smoke.feature", "classpath:invoice-integration.feature", "classpath:invoice-regression.feature", "classpath:invoice-comprehensive.feature", "classpath:invoice-error-handling.feature", "classpath:invoice-performance.feature", "classpath:invoice-security.feature", "classpath:invoice-integration-comprehensive.feature")
                .tags("~@ignore")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testInvoiceApiOnly() {
        return Karate.run("classpath:invoice-comprehensive.feature", "classpath:invoice-integration.feature", "classpath:invoice-regression.feature")
                .tags("@api")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    // WebSocket tests disabled - using STOMP protocol which is incompatible with Karate
    // @Karate.Test
    // Karate testInvoiceWebSocketOnly() {
    //     return Karate.run("classpath:invoice-websocket.feature")
    //             .tags("@websocket")
    //             .systemProperty("local.server.port", String.valueOf(serverPort));
    // }

    @Karate.Test
    Karate testInvoiceSecurityOnly() {
        return Karate.run("classpath:invoice-security.feature")
                .tags("@security")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testInvoicePerformanceOnly() {
        return Karate.run("classpath:invoice-performance.feature")
                .tags("@performance")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testInvoiceIntegrationOnly() {
        return Karate.run("classpath:invoice-integration-comprehensive.feature")
                .tags("@integration")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testInvoiceErrorHandlingOnly() {
        return Karate.run("classpath:invoice-error-handling.feature")
                .tags("@error-handling")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }
}
