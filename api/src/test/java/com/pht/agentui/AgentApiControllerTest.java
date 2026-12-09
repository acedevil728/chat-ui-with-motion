package com.pht.agentui;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** 실제 서버를 띄우고 가짜 Agent 로 중계 동작을 확인한다 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AgentApiControllerTest {

    static final FakeAgentServer AGENT = start();

    static FakeAgentServer start() {
        try {
            return new FakeAgentServer();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry r) {
        r.add("agent.base-url", AGENT::baseUrl);
        r.add("agent.max-input-chars", () -> "100");
    }

    @AfterAll
    static void stop() {
        AGENT.close();
    }

    @LocalServerPort
    int port;

    final HttpClient http = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).build();

    HttpResponse<String> post(String path, String json) throws Exception {
        return http.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json)).build(), HttpResponse.BodyHandlers.ofString());
    }

    HttpResponse<String> get(String path) throws Exception {
        return http.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).GET().build(),
                HttpResponse.BodyHandlers.ofString());
    }

    @Test
    void analyze_is_forwarded_with_snake_case_and_request_id() throws Exception {
        var res = post("/api/analyze", "{\"input\":\"ALARM code=PRC-E-4030 lot=L2612010A\",\"thread_id\":\"th_1\"}");
        assertThat(res.statusCode()).isEqualTo(200);
        assertThat(res.body()).contains("\"analysis_id\":\"an_1\"");
        String rid = res.headers().firstValue("X-Request-Id").orElseThrow();
        var sent = AGENT.received.stream().filter(r -> r.path().equals("/v1/analyze")).reduce((a, b) -> b).orElseThrow();
        assertThat(sent.body()).contains("\"thread_id\":\"th_1\"").contains("PRC-E-4030");
        assertThat(sent.requestId()).isEqualTo(rid);
    }

    @Test
    void analyze_rejects_blank_and_too_long_input() throws Exception {
        assertThat(post("/api/analyze", "{\"input\":\"  \"}").statusCode()).isEqualTo(400);
        assertThat(post("/api/analyze", "{\"input\":\"" + "x".repeat(101) + "\"}").statusCode()).isEqualTo(413);
        assertThat(post("/api/analyze", "not json").statusCode()).isEqualTo(400);
        assertThat(post("/api/analyze", "{\"input\":\"a\",\"thread_id\":\"../etc\"}").statusCode()).isEqualTo(400);
    }

    @Test
    void stream_relays_events_in_order_without_buffering() throws Exception {
        HttpResponse<java.io.InputStream> res = http.send(
                HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/analyze/an_1/stream")).GET().build(),
                HttpResponse.BodyHandlers.ofInputStream());
        assertThat(res.statusCode()).isEqualTo(200);
        assertThat(res.headers().firstValue("Content-Type").orElse("")).startsWith("text/event-stream");
        List<String> events = new ArrayList<>();
        List<Long> arrived = new ArrayList<>();
        try (var r = new BufferedReader(new InputStreamReader(res.body(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = r.readLine()) != null) {
                if (line.startsWith("event: ")) {
                    events.add(line.substring(7));
                    arrived.add(System.nanoTime());
                }
            }
        }
        assertThat(events).containsExactly("step_start", "report_delta", "done");
        // 첫 이벤트가 마지막 이벤트보다 충분히 먼저 도착해야 함 (끝까지 모았다가 보내지 않음)
        assertThat((arrived.get(2) - arrived.get(0)) / 1_000_000).isGreaterThan(400);
    }

    @Test
    void agent_errors_are_passed_through() throws Exception {
        var res = get("/api/report/an_404");
        assertThat(res.statusCode()).isEqualTo(404);
        assertThat(res.body()).contains("NOT_FOUND");
        assertThat(get("/api/analyze/an_404/stream").statusCode()).isEqualTo(404);
    }

    @Test
    void invalid_ids_are_rejected_before_calling_agent() throws Exception {
        assertThat(get("/api/thread/a.b").statusCode()).isEqualTo(400);
        assertThat(get("/api/report/" + "x".repeat(65)).statusCode()).isEqualTo(400);
    }

    @Test
    void feedback_is_validated_and_forwarded() throws Exception {
        assertThat(post("/api/feedback", "{\"analysis_id\":\"an_1\",\"rating\":\"great\"}").statusCode()).isEqualTo(400);
        var ok = post("/api/feedback", "{\"analysis_id\":\"an_1\",\"rating\":\"incorrect\",\"actual_cause\":\"배치 중복\"}");
        assertThat(ok.statusCode()).isEqualTo(200);
        var sent = AGENT.received.stream().filter(r -> r.path().equals("/v1/feedback")).reduce((a, b) -> b).orElseThrow();
        assertThat(sent.body()).contains("\"actual_cause\":\"배치 중복\"").doesNotContain("comment");
    }

    @Test
    void history_and_health() throws Exception {
        assertThat(get("/api/history").body()).contains("PRC-E-4030");
        assertThat(get("/api/health").body()).contains("\"agent\":\"UP\"");
    }
}
