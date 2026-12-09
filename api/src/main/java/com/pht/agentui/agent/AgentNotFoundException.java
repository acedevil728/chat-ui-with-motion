package com.pht.agentui.agent;

/** 설정에 없는 Agent id → 404 */
public class AgentNotFoundException extends RuntimeException {

    public AgentNotFoundException(String id) {
        super("Agent '" + id + "' 가 등록되어 있지 않습니다");
    }
}
