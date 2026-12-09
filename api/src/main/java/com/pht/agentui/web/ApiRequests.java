package com.pht.agentui.web;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 화면이 보내는 요청 본문. 형식만 검증하고 내용 해석은 Agent 가 한다. */
public final class ApiRequests {

    /** Agent 로 넘길 ID 형식 (경로 조작 방지) */
    public static final String ID_PATTERN = "[A-Za-z0-9_-]{1,64}";

    private ApiRequests() {
    }

    /** 분석 요청: 알람 JSON 또는 로그 라인. 최대 길이는 컨트롤러에서 설정값(agents.max-input-chars)으로 확인 */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AnalyzeRequest(
            @NotBlank(message = "input is required") String input,
            @JsonProperty("thread_id") @Pattern(regexp = ID_PATTERN, message = "invalid thread_id") String threadId) {
    }

    /** 사용자 피드백. correction = 사용자가 고친 정답 (Agent 가 평가셋 보강에 사용) */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record FeedbackRequest(
            @JsonProperty("analysis_id") @NotBlank @Pattern(regexp = ID_PATTERN, message = "invalid analysis_id") String analysisId,
            @NotBlank @Pattern(regexp = "correct|partial|incorrect", message = "rating must be correct|partial|incorrect") String rating,
            @Size(max = 2000) String correction,
            @Size(max = 2000) String comment) {
    }
}
