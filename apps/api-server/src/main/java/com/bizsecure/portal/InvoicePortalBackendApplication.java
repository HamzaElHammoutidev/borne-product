package com.bizsecure.portal;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@SpringBootApplication(scanBasePackages = "com.bizsecure.portal", 
    exclude = {
        // Temporarily exclude problematic modules until Lombok issues are resolved
        // org.springframework.boot.autoconfigure.orm.jpa.HibernateJpaAutoConfiguration.class
    })
@EnableJpaAuditing
public class InvoicePortalBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(InvoicePortalBackendApplication.class, args);
    }
}
