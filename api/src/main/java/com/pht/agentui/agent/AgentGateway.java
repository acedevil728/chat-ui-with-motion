package com.pht.agentui.agent;

import java.io.IOException;
import java.io.InputStream;
import java.net.ConnectException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.channels.ClosedChannelException;
import java.util.concurrent.Executors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import com.pht.agentui.config.AgentProperties;

/**
 * Agent 서비스 호출. 응답 본문은 해석하지 않고 그대로 돌려준다 (계약의 기준은 Agent 쪽).
 */
@Component
public class AgentGateway {

    private static final Logger log = LoggerFactory.getLogger(AgentGateway.class);
    private static final String API_PREFIX = "/v1";

    private final AgentProperties props;
    private final HttpClient http;

    public AgentGateway(AgentProperties props) {
        this.props = props;
        this.http = HttpClient.newBuilder()
                .connectTimeout(props.connectTimeout())
                .followRedirects(HttpClient.Redirect.NEVER)
                .executor(Executors.newVirtualThreadPerTaskExecutor())
                .build();
    }

    /** JSON 요청. body 가 null 이면 GET. base = Agent 주소 (설정 agents.list[].base-url) */
    public AgentResponse call(URI base, String method, String path, byte[] body, String requestId) {
        HttpRequest.Builder b = request(base, path, requestId).timeout(props.readTimeout()).header("Accept", "application/json");
        if (body == null) {
            b.method(method, HttpRequest.BodyPublishers.noBody());
        } else {
            b.header("Content-Type", "application/json").method(method, HttpRequest.BodyPublishers.ofByteArray(body));
        }
        try {
            HttpResponse<byte[]> res = http.send(b.build(), HttpResponse.BodyHandlers.ofByteArray());
            return new AgentResponse(res.statusCode(), contentType(res), res.body());
        } catch (IOException e) {
            throw unavailable(path, e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AgentUnavailableException("interrupted", e);
        }
    }

    /**
     * SSE 스트림을 연다. 호출자가 반환된 스트림을 반드시 닫아야 한다 (닫으면 Agent 쪽 연결도 끊긴다).
     * 스트림에는 응답 타임아웃을 두지 않는다 (분석이 오래 걸릴 수 있음, 상한은 spring.mvc.async.request-timeout).
     */
    public AgentStream openStream(URI base, String path, String requestId) {
        HttpRequest req = request(base, path, requestId).header("Accept", "text/event-stream").GET().build();
        try {
            HttpResponse<InputStream> res = http.send(req, HttpResponse.BodyHandlers.ofInputStream());
            return new AgentStream(res.statusCode(), contentType(res), res.body());
        } catch (IOException e) {
            throw unavailable(path, e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AgentUnavailableException("interrupted", e);
        }
    }

    private HttpRequest.Builder request(URI base, String path, String requestId) {
        URI uri = URI.create(base.toString().replaceAll("/+$", "") + API_PREFIX + path);
        HttpRequest.Builder b = HttpRequest.newBuilder(uri);
        if (requestId != null) {
            b.header("X-Request-Id", requestId);
        }
        return b;
    }

    private static String contentType(HttpResponse<?> res) {
        return res.headers().firstValue("Content-Type").orElse("application/json");
    }

    private AgentUnavailableException unavailable(String path, IOException e) {
        boolean down = e instanceof ConnectException || e instanceof HttpConnectTimeoutException
                || e instanceof ClosedChannelException;
        String reason = e instanceof HttpTimeoutException && !(e instanceof HttpConnectTimeoutException)
                ? "timeout" : down ? "connection failed" : e.getClass().getSimpleName();
        log.warn("Agent call failed: path={}, reason={}, cause={}", path, reason, e.toString());
        return new AgentUnavailableException(reason, e);
    }

    public record AgentResponse(int status, String contentType, byte[] body) {
    }

    public record AgentStream(int status, String contentType, InputStream body) {
    }
}
