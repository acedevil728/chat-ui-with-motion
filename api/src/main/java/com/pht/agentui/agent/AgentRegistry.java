package com.pht.agentui.agent;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import com.pht.agentui.config.AgentProperties;
import com.pht.agentui.config.AgentProperties.Entry;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;

/**
 * 설정에 등록된 Agent 목록과 각 Agent 의 manifest(이름·설명·기본 단계 계획 등).
 *
 * <p>manifest 내용은 해석하지 않고 그대로 화면에 넘긴다. 이 서버가 덧붙이는 것은 id, status, (manifest 에 없을 때) name 뿐이다.
 */
@Component
public class AgentRegistry {

    private static final Logger log = LoggerFactory.getLogger(AgentRegistry.class);

    private final AgentProperties props;
    private final AgentGateway gateway;
    private final ObjectMapper json;
    private final Map<String, Cached> cache = new ConcurrentHashMap<>();

    private record Cached(ObjectNode manifest, Instant at) {
    }

    public AgentRegistry(AgentProperties props, AgentGateway gateway, ObjectMapper json) {
        this.props = props;
        this.gateway = gateway;
        this.json = json;
        long distinct = props.list().stream().map(Entry::id).distinct().count();
        if (distinct != props.list().size()) {
            throw new IllegalStateException("agents.list 에 같은 id 가 두 번 있습니다");
        }
    }

    /** id 로 Agent 를 찾는다. 없으면 404 */
    public Entry require(String id) {
        return props.list().stream()
                .filter(e -> e.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new AgentNotFoundException(id));
    }

    /** 화면용 Agent 목록 (manifest + 상태). Agent 들은 동시에 조회한다 */
    public List<JsonNode> list(String requestId) {
        try (ExecutorService pool = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<JsonNode>> futures = new ArrayList<>();
            for (Entry e : props.list()) {
                futures.add(pool.submit(() -> describe(e, requestId)));
            }
            List<JsonNode> out = new ArrayList<>();
            for (Future<JsonNode> f : futures) {
                try {
                    out.add(f.get());
                } catch (Exception ex) {
                    log.warn("manifest 조회 실패: {}", ex.toString());
                }
            }
            return out;
        }
    }

    private JsonNode describe(Entry e, String requestId) {
        Cached c = cache.get(e.id());
        if (c != null && c.at().plus(props.manifestTtl()).isAfter(Instant.now())) {
            return c.manifest();
        }
        ObjectNode node;
        try {
            var res = gateway.call(e.baseUrl(), "GET", "/manifest", null, requestId);
            JsonNode body = res.status() == 200 ? json.readTree(res.body()) : null;
            node = body != null && body.isObject() ? (ObjectNode) body : json.createObjectNode();
            node.put("status", res.status() == 200 ? "UP" : "DOWN");
        } catch (AgentUnavailableException ex) {
            node = json.createObjectNode();
            node.put("status", "DOWN");
        } catch (RuntimeException ex) {
            log.warn("manifest 해석 실패: agent={}, cause={}", e.id(), ex.toString());
            node = json.createObjectNode();
            node.put("status", "DOWN");
        }
        node.put("id", e.id());
        if (!node.hasNonNull("name") || node.get("name").asString().isBlank()) {
            node.put("name", e.name() == null ? e.id() : e.name());
        }
        // 연결 실패는 캐시하지 않는다 (복구되면 바로 보이도록)
        if ("UP".equals(node.get("status").asString())) {
            cache.put(e.id(), new Cached(node, Instant.now()));
        }
        return node;
    }
}
