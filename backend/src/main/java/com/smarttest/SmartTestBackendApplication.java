package com.smarttest;

import com.smarttest.model.User;
import com.smarttest.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

import java.net.URI;
import java.util.List;

@SpringBootApplication
public class SmartTestBackendApplication {

    public static void main(String[] args) {
        configureDatabaseFromEnv();
        SpringApplication.run(SmartTestBackendApplication.class, args);
    }

    /**
     * Converts Render/Heroku-style DATABASE_URL (postgres://user:pass@host:port/db)
     * into Spring Boot JDBC properties if SPRING_DATASOURCE_URL is not explicitly set.
     */
    private static void configureDatabaseFromEnv() {
        String existingJdbc = System.getenv("SPRING_DATASOURCE_URL");
        String databaseUrl = System.getenv("DATABASE_URL");
        if ((existingJdbc == null || existingJdbc.isBlank()) && databaseUrl != null && !databaseUrl.isBlank()) {
            try {
                String normalized = databaseUrl.startsWith("postgres://")
                        ? "postgresql://" + databaseUrl.substring("postgres://".length())
                        : databaseUrl;
                if (normalized.startsWith("jdbc:")) {
                    System.setProperty("spring.datasource.url", normalized);
                    return;
                }
                URI uri = new URI(normalized);
                String userInfo = uri.getUserInfo();
                if (userInfo != null && userInfo.contains(":")) {
                    String[] parts = userInfo.split(":", 2);
                    System.setProperty("spring.datasource.username", parts[0]);
                    System.setProperty("spring.datasource.password", parts[1]);
                }
                int port = uri.getPort() > 0 ? uri.getPort() : 5432;
                String query = uri.getQuery() != null ? "?" + uri.getQuery() : "";
                String jdbcUrl = String.format("jdbc:postgresql://%s:%d%s%s", uri.getHost(), port, uri.getPath(), query);
                System.setProperty("spring.datasource.url", jdbcUrl);
                System.setProperty("spring.datasource.driverClassName", "org.postgresql.Driver");
            } catch (Exception e) {
                System.err.println("Failed to parse DATABASE_URL: " + e.getMessage());
            }
        }
    }

    @Bean
    CommandLineRunner seedDefaultUsers(UserRepository userRepository) {
        return args -> {
            if (userRepository.count() == 0) {
                userRepository.saveAll(List.of(
                        new User("USR-01", "System Admin", "192921212", "ADMIN", "admin@smarttest.local", "SA", "System Administrator & Governance"),
                        new User("USR-02", "Test Manager", "192421198", "TEST_MANAGER", "manager@smarttest.local", "TM", "QA Lead & Release Sign-Off"),
                        new User("USR-03", "QA Tester", "192421172", "TESTER", "tester@smarttest.local", "QT", "Test Design & Execution"),
                        new User("USR-04", "Developer", "192311364", "DEVELOPER", "developer@smarttest.local", "DV", "Defect Triage & Code Fixes")
                ));
            }
        };
    }
}
