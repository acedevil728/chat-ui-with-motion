package com.pht.agentui.config;

import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 화면 제공 설정 ({@code ui.*}).
 *
 * @param staticDir   빌드된 웹 UI(dist) 경로. 비어 있으면 화면을 제공하지 않는다 (API 만)
 * @param corsOrigins 다른 출처에서 직접 호출을 허용할 주소 목록 (개발용). 비어 있으면 허용하지 않는다
 */
@ConfigurationProperties("ui")
public record UiProperties(String staticDir, List<String> corsOrigins) {

    public UiProperties {
        corsOrigins = corsOrigins == null ? List.of() : corsOrigins.stream().filter(s -> !s.isBlank()).toList();
    }

    public boolean servesStatic() {
        return staticDir != null && !staticDir.isBlank();
    }
}
