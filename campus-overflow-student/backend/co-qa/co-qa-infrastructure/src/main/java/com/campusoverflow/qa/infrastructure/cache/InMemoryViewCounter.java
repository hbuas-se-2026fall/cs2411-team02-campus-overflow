package com.campusoverflow.qa.infrastructure.cache;

import com.campusoverflow.qa.application.port.ViewCounter;
import java.util.concurrent.atomic.LongAdder;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** 内存版浏览计数：用于没有 Redis 的本地/测试环境，仅累计不落库（测试不校验浏览量）。 */
@Component
@ConditionalOnProperty(name = "co.redis.enabled", havingValue = "false")
public class InMemoryViewCounter implements ViewCounter {

    private final LongAdder views = new LongAdder();

    @Override
    public void increment(long questionId) {
        views.increment();
    }
}
