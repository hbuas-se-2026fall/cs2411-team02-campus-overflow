package com.campusoverflow.qa.infrastructure.cache;

import com.campusoverflow.qa.application.port.QuestionListCache;
import com.campusoverflow.qa.application.query.QuestionSummaryView;
import com.campusoverflow.shared.page.PageRequest;
import com.campusoverflow.shared.page.PageResult;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** 内存版列表缓存：用于没有 Redis 的本地/测试环境，不做 TTL 与代际失效。 */
@Component
@ConditionalOnProperty(name = "co.redis.enabled", havingValue = "false")
public class InMemoryQuestionListCache implements QuestionListCache {

    private final Map<String, PageResult<QuestionSummaryView>> cache = new ConcurrentHashMap<>();

    @Override
    public Optional<PageResult<QuestionSummaryView>> get(Long courseId, PageRequest page) {
        return Optional.ofNullable(cache.get(key(courseId, page)));
    }

    @Override
    public void put(Long courseId, PageRequest page, PageResult<QuestionSummaryView> value) {
        cache.put(key(courseId, page), value);
    }

    @Override
    public void invalidateAll() {
        cache.clear();
    }

    private static String key(Long courseId, PageRequest page) {
        return (courseId == null ? "all" : courseId) + ":" + page.page() + ":" + page.size();
    }
}
