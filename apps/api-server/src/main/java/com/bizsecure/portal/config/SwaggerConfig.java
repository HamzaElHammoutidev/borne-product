package com.bizsecure.portal.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.servers.Server;
import io.swagger.v3.oas.models.tags.Tag;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springdoc.core.models.GroupedOpenApi;
import org.springdoc.core.properties.SpringDocConfigProperties;
import org.springdoc.core.properties.SwaggerUiConfigProperties;

import java.util.List;

/**
 * Swagger/OpenAPI Configuration for BizSecure Portal API
 * Provides interactive API documentation and testing interface
 */
@Configuration
public class SwaggerConfig {

    @Value("${server.port:3001}")
    private String serverPort;

    @Value("${spring.profiles.active:dev}")
    private String activeProfile;

    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("BizSecure Portal API")
                        .description("""
                                ## BizSecure Portal API Documentation
                                
                                This is the REST API for the BizSecure Portal application, a comprehensive business management platform 
                                that provides invoice generation, client management, and business administration capabilities.
                                
                                ### Features
                                - **User Authentication & Authorization**: JWT-based authentication with role-based access control
                                - **Business Management**: Complete business profile and settings management
                                - **Client Management**: Full CRUD operations for client data
                                - **User Management**: Profile management and user administration
                                - **Invoice Management**: Complete invoice lifecycle management with PDF generation
                                - **Quote Management**: Quote creation and management system
                                - **Security**: Enterprise-level security with comprehensive protection
                                
                                ### Authentication
                                Most endpoints require authentication using JWT tokens. Include the token in the Authorization header:
                                ```
                                Authorization: Bearer <your-jwt-token>
                                ```
                                
                                ### Rate Limiting
                                API requests are rate-limited to ensure fair usage. Current limit: 100 requests per minute.
                                
                                ### Error Handling
                                The API uses standard HTTP status codes and returns detailed error messages in JSON format.
                                
                                ### Support
                                For support and questions, please contact our development team.
                                """)
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("BizSecure Development Team")
                                .email("dev@bizsecure.com")
                                .url("https://bizsecure.com"))
                        .license(new License()
                                .name("MIT License")
                                .url("https://opensource.org/licenses/MIT")))
                .servers(List.of(
                        new Server()
                                .url("http://localhost:" + serverPort + "/api")
                                .description("Development Server"),
                        new Server()
                                .url("https://api.bizsecure.com/api")
                                .description("Production Server")
                ))
                .tags(List.of(
                        new Tag().name("Authentication").description("User authentication and authorization endpoints"),
                        new Tag().name("User Management").description("User profile and management operations"),
                        new Tag().name("Invoices").description("Invoice management and operations"),
                        new Tag().name("Quotes").description("Quote management and operations"),
                        new Tag().name("Admin").description("Administrative operations"),
                        new Tag().name("Business").description("Business management operations"),
                        new Tag().name("Clients").description("Client management operations"),
                        new Tag().name("Numbering").description("Document numbering system")
                ))
                .addSecurityItem(new SecurityRequirement()
                        .addList("bearerAuth"))
                .components(new Components()
                        .addSecuritySchemes("bearerAuth", new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("JWT Authorization header using the Bearer scheme. Example: \\\"Authorization: Bearer {token}\\\"")));
    }

    @Bean
    public GroupedOpenApi publicApi() {
        return GroupedOpenApi.builder()
                .group("public")
                .pathsToMatch("/auth/**", "/health/**", "/actuator/**")
                .build();
    }

    @Bean
    public GroupedOpenApi authenticatedApi() {
        return GroupedOpenApi.builder()
                .group("authenticated")
                .pathsToMatch("/users/**", "/invoices/**", "/quotes/**", "/clients/**", "/business/**", "/numbering/**")
                .build();
    }

    @Bean
    public GroupedOpenApi adminApi() {
        return GroupedOpenApi.builder()
                .group("admin")
                .pathsToMatch("/admin/**")
                .build();
    }
}
