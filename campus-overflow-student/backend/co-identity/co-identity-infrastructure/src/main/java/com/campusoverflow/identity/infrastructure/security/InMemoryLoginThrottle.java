package com.campusoverflow.identity.infrastructure.security;

import com.campusoverflow.identity.application.LoginThrottle;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** 内存版登录限流：用于没有 Redis 的本地/测试环境，行为与 Redis 版一致。 */
@Component
@ConditionalOnProperty(name = "co.redis.enabled", havingValue = "false")
public class InMemoryLoginThrottle implements LoginThrottle {

    private static final Duration WINDOW = Duration.ofMinutes(1);

    private record Entry(int count, Instant expiresAt) {
    }

    private final Map<String, Entry> failures = new ConcurrentHashMap<>();
    private final int maxFailures;

    public InMemoryLoginThrottle(@Value("${co.security.login-max-failures:5}") int maxFailures) {
        this.maxFailures = maxFailures;
    }

    @Override
    public boolean isBlocked(String username) {
        Entry entry = failures.get(username);
        if (entry == null || Instant.now().isAfter(entry.expiresAt())) {
            return false;
        }
        return entry.count() >= maxFailures;
    }

    @Override
    public void recordFailure(String username) {
        Instant now = Instant.now();
        Entry updated = failures.compute(username, (k, old) -> {
            if (old == null || now.isAfter(old.expiresAt())) {
                return new Entry(1, now.plus(WINDOW));
            }
            return new Entry(old.count() + 1, old.expiresAt());
        });
        if (updated == null) {
            failures.remove(username);
        }
    }

    @Override
    public void reset(String username) {
        failures.remove(username);
    }
}
