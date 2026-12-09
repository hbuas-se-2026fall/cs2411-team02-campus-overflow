package com.campusoverflow.shared.util;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

/** UtcTime：Instant 与数据库墙钟时间互转，往返一致，空值安全。 */
class UtcTimeTest {

    @Test
    void toDbConvertsInstantToUtcLocalDateTime() {
        Instant instant = Instant.parse("2026-09-01T08:30:00Z");
        LocalDateTime db = UtcTime.toDb(instant);
        assertThat(db).isEqualTo(LocalDateTime.of(2026, 9, 1, 8, 30, 0));
        assertThat(db.atOffset(ZoneOffset.UTC).toInstant()).isEqualTo(instant);
    }

    @Test
    void fromDbConvertsLocalDateTimeBackToInstant() {
        LocalDateTime db = LocalDateTime.of(2026, 9, 1, 8, 30, 0);
        Instant instant = UtcTime.fromDb(db);
        assertThat(instant).isEqualTo(Instant.parse("2026-09-01T08:30:00Z"));
    }

    @Test
    void roundTripPreservesInstant() {
        Instant original = Instant.parse("2026-12-09T12:00:00Z");
        Instant back = UtcTime.fromDb(UtcTime.toDb(original));
        assertThat(back).isEqualTo(original);
    }

    @Test
    void nullValuesAreHandledSafely() {
        assertThat(UtcTime.toDb(null)).isNull();
        assertThat(UtcTime.fromDb(null)).isNull();
    }
}
