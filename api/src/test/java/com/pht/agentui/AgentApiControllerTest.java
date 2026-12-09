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

/** 실제 서버를 띄우고 가짜 Agent 두 개(alpha, beta) + 등록만 되고 꺼진 Agent(gamma)로 중계 동작을 확인한다 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AgentApiControllerTest {

    static final FakeAgentServer ALPHA = start("알파 Agent");
    static final FakeAgentServer BETA = start("베타 Agent");

    static FakeAgentServer start(String name) {
        try {
            return new FakeAgentServer(name);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry r) {
        r.add("agents.list[0].id", () -> "alpha");
        r.add("agents.list[0].name", () -> "Alpha (설정 이름)");
        r.add("agents.list[0].base-url", ALPHA::baseUrl);
        r.add("agents.list[1].id", () -> "beta");
        r.add("agents.list[1].base-url", BETA::baseUrl);
        r.add("agents.list[2].id", () -> "gamma");
        r.add("agents.list[2].name", () -> "꺼진 Agent");
        r.add("agents.list[2].base-url", () -> "http://127.0.0.1:1");
        r.add("agents.connect-timeout", () -> "500ms");
        r.add("agents.max-input-chars", () -> "100");
    }

    @AfterAll
    static void stop() {
        ALPHA.close();
        BETA.close();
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
    void agents_list_merges_manifest_and_status() throws Exception {
        var res = get("/api/agents");
        assertThat(res.statusCode()).isEqualTo(200);
        assertThat(res.body())
                .contains("\"id\":\"alpha\"").contains("\"name\":\"알파 Agent\"") // manifest 이름이 우선
                .contains("\"id\":\"beta\"").contains("\"steps\"")
                .contains("\"id\":\"gamma\"").contains("\"name\":\"꺼진 Agent\"").contains("\"status\":\"DOWN\"");
    }

    @Test
    void requests_are_routed_to_the_selected_agent() throws Exception {
        var res = post("/api/agents/beta/analyze", "{\"input\":\"FAILED test_x\",\"thread_id\":\"th_1\"}");
        assertThat(res.statusCode()).isEqualTo(200);
        String rid = res.headers().firstValue("X-Request-Id").orElseThrow();
        var sent = BETA.received.stream().filter(r -> r.path().equals("/v1/analyze")).reduce((a, b) -> b).orElseThrow();
        assertThat(sent.body()).contains("\"thread_id\":\"th_1\"").contains("FAILED test_x");
        assertThat(sent.requestId()).isEqualTo(rid);
        assertThat(ALPHA.received.stream().anyMatch(r -> r.requestId() != null && r.requestId().equals(rid))).isFalse();
    }

    @Test
    void unknown_agent_is_404_and_down_agent_is_503() throws Exception {
        var nf = get("/api/agents/nope/history");
        assertThat(nf.statusCode()).isEqualTo(404);
        assertThat(nf.body()).contains("AGENT_NOT_FOUND");
        var down = get("/api/agents/gamma/history");
        assertThat(down.statusCode()).isEqualTo(503);
        assertThat(down.body()).contains("AGENT_UNAVAILABLE");
    }

    @Test
    void analyze_rejects_blank_and_too_long_input() throws Exception {
        assertThat(post("/api/agents/alpha/analyze", "{\"input\":\"  \"}").statusCode()).isEqualTo(400);
        assertThat(post("/api/agents/alpha/analyze", "{\"input\":\"" + "x".repeat(101) + "\"}").statusCode()).isEqualTo(413);
        assertThat(post("/api/agents/alpha/analyze", "not json").statusCode()).isEqualTo(400);
        assertThat(post("/api/agents/alpha/analyze", "{\"input\":\"a\",\"thread_id\":\"../etc\"}").statusCode()).isEqualTo(400);
    }

    @Test
    void stream_relays_events_in_order_without_buffering() throws Exception {
        HttpResponse<java.io.InputStream> res = http.send(
                HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/agents/alpha/analyze/an_1/stream")).GET().build(),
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
        var res = get("/api/agents/alpha/report/an_404");
        assertThat(res.statusCode()).isEqualTo(404);
        assertThat(res.body()).contains("NOT_FOUND");
        assertThat(get("/api/agents/alpha/analyze/an_404/stream").statusCode()).isEqualTo(404);
    }

    @Test
    void invalid_ids_are_rejected_before_calling_agent() throws Exception {
        assertThat(get("/api/agents/alpha/thread/a.b").statusCode()).isEqualTo(400);
        assertThat(get("/api/agents/alpha/report/" + "x".repeat(65)).statusCode()).isEqualTo(400);
        assertThat(get("/api/agents/al.pha/history").statusCode()).isEqualTo(400);
    }

    @Test
    void feedback_is_validated_and_forwarded() throws Exception {
        assertThat(post("/api/agents/alpha/feedback", "{\"analysis_id\":\"an_1\",\"rating\":\"great\"}").statusCode()).isEqualTo(400);
        var ok = post("/api/agents/alpha/feedback", "{\"analysis_id\":\"an_1\",\"rating\":\"incorrect\",\"correction\":\"배치 중복\"}");
        assertThat(ok.statusCode()).isEqualTo(200);
        var sent = ALPHA.received.stream().filter(r -> r.path().equals("/v1/feedback")).reduce((a, b) -> b).orElseThrow();
        assertThat(sent.body()).contains("\"correction\":\"배치 중복\"").doesNotContain("comment");
    }

    @Test
    void history_and_health() throws Exception {
        assertThat(get("/api/agents/alpha/history").body()).contains("PRC-E-4030");
        assertThat(get("/api/health").body()).contains("\"alpha\":\"UP\"").contains("\"gamma\":\"DOWN\"");
    }
}
