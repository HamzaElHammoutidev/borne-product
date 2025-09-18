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

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:h2:mem:testdb",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "spring.flyway.enabled=false",
    "server.servlet.context-path=/"
})
@Import({TestSecurityConfig.class, TestDataSetup.class})
class InvoiceTestRunner {
    
    @LocalServerPort
    private int serverPort;
    
    @BeforeAll
    static void beforeAll() {
        System.setProperty("karate.env", "test");
        System.setProperty("karate.config.dir", "src/test/resources");
    }

    @Karate.Test
    Karate testInvoiceSmoke() {
        return Karate.run("classpath:invoice-smoke.feature")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testInvoiceIntegration() {
        return Karate.run("classpath:invoice-integration.feature")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testInvoiceRegression() {
        return Karate.run("classpath:invoice-regression.feature")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testInvoiceComprehensive() {
        return Karate.run("classpath:invoice-comprehensive.feature")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    // WebSocket tests disabled - using STOMP protocol which is incompatible with Karate
    // @Karate.Test
    // Karate testInvoiceWebSocket() {
    //     return Karate.run("classpath:invoice-websocket.feature")
    //             .systemProperty("local.server.port", String.valueOf(serverPort));
    // }

    @Karate.Test
    Karate testInvoiceErrorHandling() {
        return Karate.run("classpath:invoice-error-handling.feature")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testInvoicePerformance() {
        return Karate.run("classpath:invoice-performance.feature")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testInvoiceSecurity() {
        return Karate.run("classpath:invoice-security.feature")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testInvoiceIntegrationComprehensive() {
        return Karate.run("classpath:invoice-integration-comprehensive.feature")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }

    @Karate.Test
    Karate testAllInvoiceTests() {
        return Karate.run("classpath:invoice-smoke.feature", "classpath:invoice-integration.feature", "classpath:invoice-regression.feature", "classpath:invoice-comprehensive.feature", "classpath:invoice-error-handling.feature", "classpath:invoice-performance.feature", "classpath:invoice-security.feature", "classpath:invoice-integration-comprehensive.feature")
                .systemProperty("local.server.port", String.valueOf(serverPort));
    }
}
