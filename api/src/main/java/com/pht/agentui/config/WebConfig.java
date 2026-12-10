package com.pht.agentui.config;

import java.nio.file.Path;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * (선택) 빌드된 웹 UI 정적 파일 제공 + 화면 라우트 fallback, 개발용 CORS.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final UiProperties ui;

    public WebConfig(UiProperties ui) {
        this.ui = ui;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        if (ui.servesStatic()) {
            String location = Path.of(ui.staticDir()).toAbsolutePath().normalize().toUri().toString();
            registry.addResourceHandler("/**").addResourceLocations(location.endsWith("/") ? location : location + "/");
        }
    }

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        if (ui.servesStatic()) {
            // SPA 라우트 (vue-router history 모드)
            registry.addViewController("/").setViewName("forward:/index.html");
            registry.addViewController("/a/{agentId}").setViewName("forward:/index.html");
            registry.addViewController("/a/{agentId}/t/{threadId}").setViewName("forward:/index.html");
            registry.addViewController("/motion-lab").setViewName("forward:/index.html");
        }
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        if (!ui.corsOrigins().isEmpty()) {
            registry.addMapping("/api/**")
                    .allowedOrigins(ui.corsOrigins().toArray(String[]::new))
                    .allowedMethods("GET", "POST", "DELETE")
                    .exposedHeaders("X-Request-Id");
        }
    }
}
