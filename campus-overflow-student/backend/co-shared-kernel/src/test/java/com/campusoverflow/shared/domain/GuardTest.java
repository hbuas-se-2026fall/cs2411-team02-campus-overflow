package com.campusoverflow.shared.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

/** Guard 前置条件工具的边界用例：空白判空、长度上下限、去首尾空白、非空校验。 */
class GuardTest {

    @Test
    void requireTextTrimsWhitespaceAndReturnsValueWithinRange() {
        assertThat(Guard.requireText("  数据结构  ", 2, 20, "QA-1001", "标题"))
                .isEqualTo("数据结构");
    }

    @Test
    void requireTextRejectsNull() {
        assertThatThrownBy(() -> Guard.requireText(null, 2, 20, "QA-1001", "标题"))
                .isInstanceOf(BusinessRuleException.class)
                .extracting(ex -> ((BusinessRuleException) ex).code()).isEqualTo("QA-1001");
    }

    @Test
    void requireTextRejectsBlank() {
        assertThatThrownBy(() -> Guard.requireText("   ", 2, 20, "QA-1002", "标题"))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("标题不能为空");
    }

    @Test
    void requireTextRejectsTooShort() {
        assertThatThrownBy(() -> Guard.requireText("甲", 2, 20, "QA-1003", "标题"))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("长度应在 2–20");
    }

    @Test
    void requireTextRejectsTooLong() {
        String tooLong = "甲乙丙丁戊己庚辛壬癸甲乙丙丁戊己庚辛壬癸甲";
        assertThatThrownBy(() -> Guard.requireText(tooLong, 2, 20, "QA-1004", "标题"))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("长度应在 2–20");
    }

    @Test
    void requireNonNullReturnsValue() {
        Object value = new Object();
        assertThat(Guard.requireNonNull(value, "ID-1001", "用户")).isSameAs(value);
    }

    @Test
    void requireNonNullRejectsNull() {
        assertThatThrownBy(() -> Guard.requireNonNull(null, "ID-1002", "用户"))
                .isInstanceOf(BusinessRuleException.class)
                .extracting(ex -> ((BusinessRuleException) ex).code()).isEqualTo("ID-1002");
    }
}
