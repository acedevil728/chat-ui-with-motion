package com.pht.agentui.web;

import java.io.IOException;
import java.util.UUID;

import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * 요청마다 X-Request-Id 를 정해 로그(MDC)·응답 헤더·Agent 호출에 같이 싣는다.
 * 화면 → UI 백엔드 → Agent 로그를 한 ID 로 추적하기 위함.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestIds extends OncePerRequestFilter {

    public static final String HEADER = "X-Request-Id";
    private static final String ATTR = RequestIds.class.getName();

    public static String of(HttpServletRequest req) {
        Object v = req.getAttribute(ATTR);
        return v == null ? null : v.toString();
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String id = req.getHeader(HEADER);
        if (id == null || !id.matches("[A-Za-z0-9._-]{8,64}")) {
            id = "ui-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        }
        req.setAttribute(ATTR, id);
        res.setHeader(HEADER, id);
        MDC.put("requestId", id);
        try {
            chain.doFilter(req, res);
        } finally {
            MDC.remove("requestId");
        }
    }

    @Override
    protected boolean shouldNotFilterAsyncDispatch() {
        return false;
    }
}
