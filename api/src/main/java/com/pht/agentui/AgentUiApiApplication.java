package com.pht.agentui;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * Agent UI 백엔드 (BFF).
 *
 * <p>웹 UI 의 {@code /api/*} 요청을 Agent 서비스 {@code /v1/*} 로 그대로 중계한다.
 * 분석·LLM 호출·마스킹·이력 저장 같은 기능은 모두 Agent 서비스에 있고, 이 서버는
 * 입력 검증, 요청 ID 부여, SSE 중계, 오류 변환, (선택) 화면 정적 파일 제공만 한다.
 */
@SpringBootApplication
@ConfigurationPropertiesScan
public class AgentUiApiApplication {

    public static void main(String[] args) {
        SpringApplication.run(AgentUiApiApplication.class, args);
    }
}
