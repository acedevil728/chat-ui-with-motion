package com.pht.agentui;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

/** 테스트용 가짜 Agent 서비스 (agent/API.md 의 /v1 경로 일부) */
final class FakeAgentServer implements AutoCloseable {

    record Received(String method, String path, String requestId, String body) {
    }

    final List<Received> received = new CopyOnWriteArrayList<>();
    private final HttpServer server;
    private final String name;

    FakeAgentServer() throws IOException {
        this("가짜 Agent");
    }

    FakeAgentServer(String name) throws IOException {
        this.name = name;
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        server.createContext("/v1/", this::handle);
        server.start();
    }

    String baseUrl() {
        return "http://127.0.0.1:" + server.getAddress().getPort();
    }

    private void handle(HttpExchange ex) throws IOException {
        String path = ex.getRequestURI().getPath();
        String body = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        received.add(new Received(ex.getRequestMethod(), path, ex.getRequestHeaders().getFirst("X-Request-Id"), body));
        switch (path) {
            case "/v1/analyze" -> json(ex, 200, "{\"analysis_id\":\"an_1\",\"thread_id\":\"th_1\"}");
            case "/v1/history" -> json(ex, 200, "[{\"thread_id\":\"th_1\",\"title\":\"PRC-E-4030 · L2612010A\",\"turns\":1}]");
            case "/v1/feedback" -> json(ex, 200, "{}");
            case "/v1/health" -> json(ex, 200, "{\"status\":\"UP\"}");
            case "/v1/manifest" -> json(ex, 200, "{\"name\":\"" + name + "\",\"steps\":[{\"key\":\"s1\",\"title\":\"단계1\",\"kind\":\"log\"}]}");
            case "/v1/analyze/an_1/stream" -> sse(ex);
            default -> json(ex, 404, "{\"error\":\"NOT_FOUND\",\"message\":\"" + path + "\"}");
        }
    }

    private static void json(HttpExchange ex, int status, String s) throws IOException {
        byte[] b = s.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json");
        ex.sendResponseHeaders(status, b.length);
        try (OutputStream out = ex.getResponseBody()) {
            out.write(b);
        }
    }

    /** 이벤트 3개를 간격을 두고 보낸다 (중계가 버퍼링하지 않는지 확인용) */
    private static void sse(HttpExchange ex) throws IOException {
        ex.getResponseHeaders().set("Content-Type", "text/event-stream");
        ex.sendResponseHeaders(200, 0);
        try (OutputStream out = ex.getResponseBody()) {
            String[] events = {
                "event: step_start\ndata: {\"phase\":\"definition\",\"ts\":\"2026-12-01T09:10:24+09:00\"}\n\n",
                "event: report_delta\ndata: {\"text\":\"## 결론\\n\"}\n\n",
                "event: done\ndata: {\"report\":{\"analysis_id\":\"an_1\",\"verdict\":\"fault\"}}\n\n",
            };
            for (String e : events) {
                out.write(e.getBytes(StandardCharsets.UTF_8));
                out.flush();
                Thread.sleep(300);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    @Override
    public void close() {
        server.stop(0);
    }
}
