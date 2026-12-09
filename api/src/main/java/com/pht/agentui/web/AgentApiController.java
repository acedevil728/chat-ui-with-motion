package com.pht.agentui.web;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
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
import com.pht.agentui.agent.AgentUnavailableException;
import com.pht.agentui.config.AgentProperties;
import com.pht.agentui.web.ApiRequests.AnalyzeRequest;
import com.pht.agentui.web.ApiRequests.FeedbackRequest;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import tools.jackson.databind.ObjectMapper;

/**
 * 웹 UI 용 API. 경로 {@code /api/x} 를 Agent 서비스 {@code /v1/x} 로 그대로 중계한다.
 * 계약: agent/API.md, agent-ui/web/src/types/agent.ts
 */
@RestController
@RequestMapping("/api")
@Validated
public class AgentApiController {

    private static final Logger log = LoggerFactory.getLogger(AgentApiController.class);

    private final AgentGateway agent;
    private final AgentProperties props;
    private final ObjectMapper json;

    public AgentApiController(AgentGateway agent, AgentProperties props, ObjectMapper json) {
        this.agent = agent;
        this.props = props;
        this.json = json;
    }

    @PostMapping("/analyze")
    public ResponseEntity<byte[]> analyze(@Valid @RequestBody AnalyzeRequest body, HttpServletRequest req) {
        if (body.input().length() > props.maxInputChars()) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,
                    "input exceeds " + props.maxInputChars() + " characters");
        }
        return relay(agent.call("POST", "/analyze", json.writeValueAsBytes(body), RequestIds.of(req)));
    }

    /**
     * 분석 진행 SSE. Agent 스트림을 버퍼링 없이 그대로 흘려 보낸다.
     *
     * <p>요청 스레드(가상 스레드)에서 직접 서블릿 응답에 쓴다. Spring Framework 7 의 StreamingResponseBody 경로는
     * 중간 flush 가 반영되지 않아 이벤트가 스트림 종료 시 한꺼번에 나가므로 쓰지 않는다.
     */
    @GetMapping("/analyze/{analysisId}/stream")
    public void stream(@PathVariable String analysisId, HttpServletRequest req, HttpServletResponse res) throws IOException {
        AgentStream s = agent.openStream("/analyze/" + id(analysisId) + "/stream", RequestIds.of(req));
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
            log.debug("SSE relay ended: analysis={}, cause={}", analysisId, e.toString());
        }
    }

    @GetMapping("/history")
    public ResponseEntity<byte[]> history(HttpServletRequest req) {
        return relay(agent.call("GET", "/history", null, RequestIds.of(req)));
    }

    @GetMapping("/thread/{threadId}")
    public ResponseEntity<byte[]> thread(@PathVariable String threadId, HttpServletRequest req) {
        return relay(agent.call("GET", "/thread/" + id(threadId), null, RequestIds.of(req)));
    }

    @GetMapping("/report/{analysisId}")
    public ResponseEntity<byte[]> report(@PathVariable String analysisId, HttpServletRequest req) {
        return relay(agent.call("GET", "/report/" + id(analysisId), null, RequestIds.of(req)));
    }

    @PostMapping("/feedback")
    public ResponseEntity<byte[]> feedback(@Valid @RequestBody FeedbackRequest body, HttpServletRequest req) {
        return relay(agent.call("POST", "/feedback", json.writeValueAsBytes(body), RequestIds.of(req)));
    }

    @GetMapping("/examples")
    public ResponseEntity<byte[]> examples(HttpServletRequest req) {
        return relay(agent.call("GET", "/examples", null, RequestIds.of(req)));
    }

    /** 이 서버와 Agent 서비스 상태 */
    @GetMapping("/health")
    public Map<String, String> health(HttpServletRequest req) {
        String agentStatus;
        try {
            agentStatus = agent.call("GET", "/health", null, RequestIds.of(req)).status() == 200 ? "UP" : "DOWN";
        } catch (AgentUnavailableException e) {
            agentStatus = "DOWN";
        }
        return Map.of("status", "UP", "agent", agentStatus);
    }

    // ------------------------------------------------------------------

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
