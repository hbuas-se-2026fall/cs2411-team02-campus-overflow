package com.campusoverflow.shared.page;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** 分页参数边界保护：page ≥ 1，size 收敛到 [1, 50]，offset 计算正确。 */
class PageRequestTest {

    @Test
    void clampsPageToOneWhenZeroOrNegative() {
        assertThat(new PageRequest(0, 10).page()).isEqualTo(1);
        assertThat(new PageRequest(-3, 10).page()).isEqualTo(1);
    }

    @Test
    void clampsSizeToOneWhenZeroOrNegative() {
        assertThat(new PageRequest(1, 0).size()).isEqualTo(1);
        assertThat(new PageRequest(1, -5).size()).isEqualTo(1);
    }

    @Test
    void capsSizeAtMax() {
        assertThat(new PageRequest(1, 100).size()).isEqualTo(PageRequest.MAX_SIZE);
    }

    @Test
    void keepsValidPageAndSize() {
        PageRequest req = new PageRequest(3, 20);
        assertThat(req.page()).isEqualTo(3);
        assertThat(req.size()).isEqualTo(20);
    }

    @Test
    void offsetIsComputedFromPageAndSize() {
        assertThat(new PageRequest(1, 20).offset()).isEqualTo(0);
        assertThat(new PageRequest(3, 20).offset()).isEqualTo(40);
    }
}
