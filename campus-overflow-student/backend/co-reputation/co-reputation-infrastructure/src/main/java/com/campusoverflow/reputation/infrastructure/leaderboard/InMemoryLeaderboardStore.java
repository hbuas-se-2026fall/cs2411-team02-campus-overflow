package com.campusoverflow.reputation.infrastructure.leaderboard;

import com.campusoverflow.reputation.application.LeaderboardPeriod;
import com.campusoverflow.reputation.application.LeaderboardStore;
import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** 内存版排行榜：用于没有 Redis 的本地/测试环境，按周期维护 userId -> 分数。 */
@Component
@ConditionalOnProperty(name = "co.redis.enabled", havingValue = "false")
public class InMemoryLeaderboardStore implements LeaderboardStore {

    private final Map<LeaderboardPeriod, Map<Long, Long>> scores = new EnumMap<>(LeaderboardPeriod.class);

    public InMemoryLeaderboardStore() {
        for (LeaderboardPeriod period : LeaderboardPeriod.values()) {
            scores.put(period, new ConcurrentHashMap<>());
        }
    }

    @Override
    public void increment(long userId, int delta, Instant at) {
        for (LeaderboardPeriod period : LeaderboardPeriod.values()) {
            scores.get(period).merge(userId, (long) delta, Long::sum);
        }
    }

    @Override
    public List<Entry> top(LeaderboardPeriod period, Instant at, int limit) {
        Map<Long, Long> map = scores.get(period);
        return map.entrySet().stream()
                .sorted((a, b) -> Long.compare(b.getValue(), a.getValue()))
                .limit(limit)
                .map(e -> new Entry(e.getKey(), e.getValue()))
                .toList();
    }
}
