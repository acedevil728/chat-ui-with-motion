package com.pht.agentui.config;

import java.net.URI;
import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Agent 서비스 연결 설정 ({@code agent.*}).
 *
 * @param baseUrl        Agent 서비스 주소 (예: http://localhost:8100)
 * @param connectTimeout 연결 타임아웃
 * @param readTimeout    JSON 요청 응답 타임아웃 (SSE 스트림에는 적용하지 않음)
 * @param maxInputChars  알람 입력 최대 길이
 */
@ConfigurationProperties("agent")
public record AgentProperties(URI baseUrl, Duration connectTimeout, Duration readTimeout, int maxInputChars) {

    public AgentProperties {
        if (baseUrl == null) {
            baseUrl = URI.create("http://localhost:8100");
        }
        if (connectTimeout == null) {
            connectTimeout = Duration.ofSeconds(3);
        }
        if (readTimeout == null) {
            readTimeout = Duration.ofSeconds(30);
        }
        if (maxInputChars <= 0) {
            maxInputChars = 65_536;
        }
    }
}
