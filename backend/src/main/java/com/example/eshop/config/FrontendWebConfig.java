package com.example.eshop.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

/**
 * Phục vụ trực tiếp thư mục frontend/ tại http://localhost:8086
 * để chỉ cần chạy Backend Spring Boot là mở được toàn bộ giao diện web mới.
 */
@Configuration
public class FrontendWebConfig implements WebMvcConfigurer {

    private Path resolveFrontendDir() {
        Path direct = Paths.get("frontend").toAbsolutePath().normalize();
        if (Files.isDirectory(direct)) {
            return direct;
        }
        Path parent = Paths.get("..", "frontend").toAbsolutePath().normalize();
        if (Files.isDirectory(parent)) {
            return parent;
        }
        return direct;
    }

    private String toFileLocation(Path dir) {
        String uri = dir.toUri().toString();
        return uri.endsWith("/") ? uri : uri + "/";
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        Path frontendDir = resolveFrontendDir();
        String frontendLocation = toFileLocation(frontendDir);
        String imgLocation = toFileLocation(frontendDir.resolve("img"));

        registry.addResourceHandler("/frontend/**")
                .addResourceLocations(frontendLocation);

        registry.addResourceHandler("/img/**")
                .addResourceLocations(imgLocation, "classpath:/static/img/");
    }

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        registry.addRedirectViewController("/", "/frontend/html/customer/index.html");
        registry.addRedirectViewController("/index.html", "/frontend/html/customer/index.html");
        registry.addRedirectViewController("/admin.html", "/frontend/html/admin/index.html");
    }
}
