package com.pht.agentui.agent;

/** Agent 서비스에 연결할 수 없거나 응답이 시간 안에 오지 않음 → 503 */
public class AgentUnavailableException extends RuntimeException {

    private final String reason;

    public AgentUnavailableException(String reason, Throwable cause) {
        super("Agent service unavailable: " + reason, cause);
        this.reason = reason;
    }

    public String reason() {
        return reason;
    }
}
