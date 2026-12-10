package com.pht.agentui.web;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URI;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.pht.agentui.agent.AgentGateway;
import com.pht.agentui.agent.AgentGateway.AgentResponse;
import com.pht.agentui.agent.AgentGateway.AgentStream;
import com.pht.agentui.agent.AgentRegistry;
import com.pht.agentui.config.AgentProperties;
import com.pht.agentui.web.ApiRequests.AnalyzeRequest;
import com.pht.agentui.web.ApiRequests.FeedbackRequest;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * 웹 UI 용 API (여러 Agent 공용).
 *
 * <ul>
 *   <li>{@code GET /api/agents} — 등록된 Agent 목록 + 각 manifest + 상태</li>
 *   <li>{@code /api/agents/{agentId}/x} → 그 Agent 의 {@code /v1/x} 로 그대로 중계 (대화 삭제는 DELETE)</li>
 * </ul>
 * 계약: agent/API.md, agent-ui/web/src/types/agent.ts
 */
@RestController
@RequestMapping("/api")
public class AgentApiController {

    private static final Logger log = LoggerFactory.getLogger(AgentApiController.class);

    private final AgentGateway agent;
    private final AgentRegistry registry;
    private final AgentProperties props;
    private final ObjectMapper json;

    public AgentApiController(AgentGateway agent, AgentRegistry registry, AgentProperties props, ObjectMapper json) {
        this.agent = agent;
        this.registry = registry;
        this.props = props;
        this.json = json;
    }

    @GetMapping("/agents")
    public List<JsonNode> agents(HttpServletRequest req) {
        return registry.list(RequestIds.of(req));
    }

    @PostMapping("/agents/{agentId}/analyze")
    public ResponseEntity<byte[]> analyze(@PathVariable String agentId, @Valid @RequestBody AnalyzeRequest body,
                                          HttpServletRequest req) {
        URI base = base(agentId);
        if (body.input().length() > props.maxInputChars()) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,
                    "input exceeds " + props.maxInputChars() + " characters");
        }
        return relay(agent.call(base, "POST", "/analyze", json.writeValueAsBytes(body), RequestIds.of(req)));
    }

    /**
     * 진행 SSE. Agent 스트림을 버퍼링 없이 그대로 흘려 보낸다.
     *
     * <p>요청 스레드(가상 스레드)에서 직접 서블릿 응답에 쓴다. Spring Framework 7 의 StreamingResponseBody 경로는
     * 중간 flush 가 반영되지 않아 이벤트가 스트림 종료 시 한꺼번에 나가므로 쓰지 않는다.
     */
    @GetMapping("/agents/{agentId}/analyze/{analysisId}/stream")
    public void stream(@PathVariable String agentId, @PathVariable String analysisId, HttpServletRequest req,
                       HttpServletResponse res) throws IOException {
        AgentStream s = agent.openStream(base(agentId), "/analyze/" + id(analysisId) + "/stream", RequestIds.of(req));
        try (InputStream in = s.body()) {
            if (s.status() != 200) {
                res.setStatus(s.status());
                res.setContentType(s.contentType());
                res.getOutputStream().write(in.readAllBytes());
                return;
            }
            res.setStatus(HttpServletResponse.SC_OK);
            res.setContentType(MediaType.TEXT_EVENT_STREAM_VALUE);
            res.setHeader("Cache-Control", "no-cache");
            res.setHeader("X-Accel-Buffering", "no");
            OutputStream out = res.getOutputStream();
            out.flush(); // 헤더 먼저 전송
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) != -1) {
                out.write(buf, 0, n);
                out.flush();
            }
        } catch (IOException e) {
            // 화면이 연결을 끊었거나 Agent 스트림이 끊김. try-with-resources 가 Agent 쪽 연결도 닫는다
            log.debug("SSE relay ended: agent={}, analysis={}, cause={}", agentId, analysisId, e.toString());
        }
    }

    @GetMapping("/agents/{agentId}/history")
    public ResponseEntity<byte[]> history(@PathVariable String agentId, HttpServletRequest req) {
        return relay(agent.call(base(agentId), "GET", "/history", null, RequestIds.of(req)));
    }

    @GetMapping("/agents/{agentId}/thread/{threadId}")
    public ResponseEntity<byte[]> thread(@PathVariable String agentId, @PathVariable String threadId, HttpServletRequest req) {
        return relay(agent.call(base(agentId), "GET", "/thread/" + id(threadId), null, RequestIds.of(req)));
    }

    /** 대화 하나 삭제 (진행 중이면 Agent 가 409) */
    @DeleteMapping("/agents/{agentId}/thread/{threadId}")
    public ResponseEntity<byte[]> deleteThread(@PathVariable String agentId, @PathVariable String threadId, HttpServletRequest req) {
        return relay(agent.call(base(agentId), "DELETE", "/thread/" + id(threadId), null, RequestIds.of(req)));
    }

    /** 이 Agent 의 대화 이력 전체 삭제 (진행 중인 대화는 남김) */
    @DeleteMapping("/agents/{agentId}/history")
    public ResponseEntity<byte[]> clearHistory(@PathVariable String agentId, HttpServletRequest req) {
        return relay(agent.call(base(agentId), "DELETE", "/history", null, RequestIds.of(req)));
    }

    @GetMapping("/agents/{agentId}/report/{analysisId}")
    public ResponseEntity<byte[]> report(@PathVariable String agentId, @PathVariable String analysisId, HttpServletRequest req) {
        return relay(agent.call(base(agentId), "GET", "/report/" + id(analysisId), null, RequestIds.of(req)));
    }

    @PostMapping("/agents/{agentId}/feedback")
    public ResponseEntity<byte[]> feedback(@PathVariable String agentId, @Valid @RequestBody FeedbackRequest body,
                                           HttpServletRequest req) {
        return relay(agent.call(base(agentId), "POST", "/feedback", json.writeValueAsBytes(body), RequestIds.of(req)));
    }

    @GetMapping("/agents/{agentId}/examples")
    public ResponseEntity<byte[]> examples(@PathVariable String agentId, HttpServletRequest req) {
        return relay(agent.call(base(agentId), "GET", "/examples", null, RequestIds.of(req)));
    }

    /** 이 서버와 각 Agent 의 상태 */
    @GetMapping("/health")
    public Map<String, Object> health(HttpServletRequest req) {
        Map<String, String> agents = new LinkedHashMap<>();
        for (JsonNode a : registry.list(RequestIds.of(req))) {
            agents.put(a.get("id").asString(), a.get("status").asString());
        }
        return Map.of("status", "UP", "agents", agents);
    }

    // ------------------------------------------------------------------

    private URI base(String agentId) {
        return registry.require(id(agentId)).baseUrl();
    }

    private static ResponseEntity<byte[]> relay(AgentResponse r) {
        return ResponseEntity.status(r.status()).contentType(MediaType.parseMediaType(r.contentType())).body(r.body());
    }

    private static String id(String value) {
        if (value == null || !value.matches(ApiRequests.ID_PATTERN)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid id");
        }
        return value;
    }
}
