package LRUcache.project.infra;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

// Allowed origins for the frontend. They are configured in application.properties
// and can be overridden during deployment using the CORS_ALLOWED_ORIGINS environment
// variable (comma-separated), without recompiling the application. For example,
// when pointing a custom domain to the frontend.
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    private final String[] allowedOrigins;

    public CorsConfig(@Value("${app.cors.allowed-origins}") String[] allowedOrigins) {
        this.allowedOrigins = allowedOrigins;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/cache/**")
                .allowedOrigins(allowedOrigins)
                .allowedMethods("GET", "PUT", "DELETE");
    }
}
