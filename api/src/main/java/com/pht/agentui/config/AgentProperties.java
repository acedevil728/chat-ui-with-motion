package com.pht.agentui.config;

import java.net.URI;
import java.time.Duration;
import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 연결할 Agent 서비스 목록과 공통 연결 설정 ({@code agents.*}).
 *
 * <p>화면은 {@code /api/agents/{id}/...} 로 호출하고, 이 서버는 id 로 Agent 를 찾아 그 Agent 의 {@code /v1/...} 로 중계한다.
 * Agent 를 추가할 때는 목록에 한 줄 추가하면 된다 (코드 변경 없음).
 *
 * @param list           Agent 목록 (id 는 화면 주소에 쓰이는 키, name 은 manifest 를 못 받을 때 표시 이름)
 * @param connectTimeout 연결 타임아웃
 * @param readTimeout    JSON 요청 응답 타임아웃 (SSE 스트림에는 적용하지 않음)
 * @param manifestTtl    Agent manifest 캐시 시간
 * @param maxInputChars  사용자 입력 최대 길이
 */
@ConfigurationProperties("agents")
public record AgentProperties(List<Entry> list, Duration connectTimeout, Duration readTimeout, Duration manifestTtl,
                              int maxInputChars) {

    /** Agent 하나 */
    public record Entry(String id, String name, URI baseUrl) {
    }

    public AgentProperties {
        list = list == null ? List.of() : List.copyOf(list);
        if (connectTimeout == null) {
            connectTimeout = Duration.ofSeconds(3);
        }
        if (readTimeout == null) {
            readTimeout = Duration.ofSeconds(30);
        }
        if (manifestTtl == null) {
            manifestTtl = Duration.ofSeconds(30);
        }
        if (maxInputChars <= 0) {
            maxInputChars = 65_536;
        }
    }
}
