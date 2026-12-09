package com.campusoverflow.qa.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.campusoverflow.shared.domain.BusinessRuleException;
import java.util.List;
import org.junit.jupiter.api.Test;

class ValueObjectTest {

    @Test
    void titleAcceptsLengthBetweenTenAndOneHundredFifty() {
        String valid = "这是一个符合要求的问题标题内容";
        assertThat(new Title(valid).value()).isEqualTo(valid);
        assertThatThrownBy(() -> new Title("太短了"))
                .isInstanceOf(BusinessRuleException.class).hasMessageContaining("标题");
        String tooLong = "题".repeat(151);
        assertThatThrownBy(() -> new Title(tooLong))
                .isInstanceOf(BusinessRuleException.class).hasMessageContaining("标题");
        assertThatThrownBy(() -> new Title("   "))
                .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void tagNameLowercasesStripsHashAndAllowsCnAsciiAndSymbol() {
        assertThat(new TagName("#Java").value()).isEqualTo("java");
        assertThat(new TagName(" 数据结构 ").value()).isEqualTo("数据结构");
        assertThat(new TagName("c++").value()).isEqualTo("c++");
        assertThat(new TagName("c#").value()).isEqualTo("c#");
        assertThat(new TagName("2025秋").value()).isEqualTo("2025秋");
    }

    @Test
    void tagNameRejectsNullAndIllegalCharacter() {
        assertThatThrownBy(() -> new TagName(null)).isInstanceOf(BusinessRuleException.class);
        assertThatThrownBy(() -> new TagName(""))
                .isInstanceOf(BusinessRuleException.class).hasMessageContaining("标签");
        assertThatThrownBy(() -> new TagName("bad tag!"))
                .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void tagsDeduplicateAndKeepOneToFiveItems() {
        Tags tags = Tags.of(List.of("#Java", "java", "数据结构", "c++", "c#"));
        assertThat(tags.names()).containsExactly("java", "数据结构", "c++", "c#");
        assertThatThrownBy(() -> Tags.of(List.of()))
                .isInstanceOf(BusinessRuleException.class).hasMessageContaining("标签");
        assertThatThrownBy(() -> Tags.of(List.of("a", "b", "c", "d", "e", "f")))
                .isInstanceOf(BusinessRuleException.class).hasMessageContaining("标签");
        assertThatThrownBy(() -> Tags.of(null))
                .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void markdownBodyRejectsBlankAndOverLength() {
        String body = "## 正文\n这是一段问题描述。";
        assertThat(MarkdownBody.ofQuestion(body).value()).isEqualTo(body);
        assertThat(MarkdownBody.ofAnswer(body).value()).isEqualTo(body);
        assertThatThrownBy(() -> MarkdownBody.ofQuestion(""))
                .isInstanceOf(BusinessRuleException.class).hasMessageContaining("问题正文");
        assertThatThrownBy(() -> MarkdownBody.ofAnswer("   "))
                .isInstanceOf(BusinessRuleException.class).hasMessageContaining("回答正文");
        String tooLong = "文".repeat(30001);
        assertThatThrownBy(() -> MarkdownBody.ofQuestion(tooLong))
                .isInstanceOf(BusinessRuleException.class).hasMessageContaining("问题正文");
    }

    @Test
    void targetTypeHasQuestionAndAnswer() {
        assertThat(TargetType.QUESTION.name()).isEqualTo("QUESTION");
        assertThat(TargetType.ANSWER.name()).isEqualTo("ANSWER");
        assertThat(TargetType.values()).containsExactly(TargetType.QUESTION, TargetType.ANSWER);
    }
}
