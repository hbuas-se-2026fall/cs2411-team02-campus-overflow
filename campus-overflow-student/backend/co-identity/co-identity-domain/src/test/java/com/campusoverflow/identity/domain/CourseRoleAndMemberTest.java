package com.campusoverflow.identity.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.campusoverflow.shared.domain.BusinessRuleException;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class CourseRoleAndMemberTest {

    private static final Instant NOW = Instant.parse("2026-09-01T08:00:00Z");

    @Test
    void taAndTeacherCanManageStudentCannot() {
        assertThat(CourseRole.TA.canManage()).isTrue();
        assertThat(CourseRole.TEACHER.canManage()).isTrue();
        assertThat(CourseRole.STUDENT.canManage()).isFalse();
    }

    @Test
    void studentAndTeacherFactoriesAssignCorrectRole() {
        CourseMember student = CourseMember.student(1, 7, NOW);
        CourseMember teacher = CourseMember.teacher(1, 8, NOW);
        assertThat(student.role()).isEqualTo(CourseRole.STUDENT);
        assertThat(teacher.role()).isEqualTo(CourseRole.TEACHER);
        assertThat(student.courseId()).isEqualTo(1);
        assertThat(student.userId()).isEqualTo(7);
        assertThat(student.joinedAt()).isEqualTo(NOW);
    }

    @Test
    void studentCanBePromotedToTaButTeacherCannotBeDowngraded() {
        CourseMember student = CourseMember.student(1, 7, NOW);
        student.changeRole(CourseRole.TA);
        assertThat(student.role()).isEqualTo(CourseRole.TA);

        CourseMember teacher = CourseMember.teacher(1, 8, NOW);
        assertThatThrownBy(() -> teacher.changeRole(CourseRole.STUDENT))
                .isInstanceOf(BusinessRuleException.class).hasMessageContaining("教师");
        assertThatThrownBy(() -> teacher.changeRole(CourseRole.TA))
                .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void reconstituteRestoresGivenRoleAndJoinTime() {
        CourseMember m = CourseMember.reconstitute(3, 9, CourseRole.TEACHER, NOW);
        assertThat(m.role()).isEqualTo(CourseRole.TEACHER);
        assertThat(m.joinedAt()).isEqualTo(NOW);
    }

    @Test
    void userStatusHasActiveAndDisabled() {
        assertThat(UserStatus.ACTIVE.name()).isEqualTo("ACTIVE");
        assertThat(UserStatus.DISABLED.name()).isEqualTo("DISABLED");
        assertThat(UserStatus.values()).containsExactly(UserStatus.ACTIVE, UserStatus.DISABLED);
    }
}
