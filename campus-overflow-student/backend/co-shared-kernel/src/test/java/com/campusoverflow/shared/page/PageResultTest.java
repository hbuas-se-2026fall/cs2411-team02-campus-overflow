package com.campusoverflow.shared.page;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import org.junit.jupiter.api.Test;

/** 分页结果：空页、map 映射、总页数计算、items 不可变。 */
class PageResultTest {

    @Test
    void emptyResultHasNoItemsAndZeroTotal() {
        PageResult<String> empty = PageResult.empty(1, 20);
        assertThat(empty.items()).isEmpty();
        assertThat(empty.total()).isZero();
        assertThat(empty.page()).isEqualTo(1);
        assertThat(empty.size()).isEqualTo(20);
    }

    @Test
    void mapTransformsItemsKeepingTotalAndPaging() {
        PageResult<Integer> source = new PageResult<>(List.of(1, 2, 3), 13, 2, 5);
        PageResult<String> mapped = source.map(String::valueOf);
        assertThat(mapped.items()).containsExactly("1", "2", "3");
        assertThat(mapped.total()).isEqualTo(13);
        assertThat(mapped.page()).isEqualTo(2);
        assertThat(mapped.size()).isEqualTo(5);
    }

    @Test
    void totalPagesRoundsUp() {
        assertThat(new PageResult<>(List.of(1, 2, 3), 13, 1, 5).totalPages()).isEqualTo(3);
        assertThat(new PageResult<>(List.of(1), 5, 1, 5).totalPages()).isEqualTo(1);
        assertThat(PageResult.empty(1, 5).totalPages()).isZero();
    }

    @Test
    void itemsAreCopiedToImmutableList() {
        List<String> mutable = new java.util.ArrayList<>(List.of("a", "b"));
        PageResult<String> result = new PageResult<>(mutable, 2, 1, 10);
        assertThatThrownBy(() -> result.items().add("c"))
                .isInstanceOf(UnsupportedOperationException.class);
    }
}
