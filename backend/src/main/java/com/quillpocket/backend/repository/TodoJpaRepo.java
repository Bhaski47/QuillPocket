package com.quillpocket.backend.repository;

import com.quillpocket.backend.dto.calendar.AllCalendarResponseDTO;
import com.quillpocket.backend.dto.calendar.CalendarResponse;
import com.quillpocket.backend.entity.Todo;
import com.quillpocket.backend.enums.TodoStatus;
import org.springframework.data.domain.Sort;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TodoJpaRepo extends JpaRepository<Todo, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Todo t WHERE t.todoId = :todoId")
    Optional<Todo> findByIdForUpdate(@Param("todoId") UUID todoId);

    @Query("SELECT t FROM Todo t WHERE t.status <> 'REMOVED' AND t.userId = :userId")
    Optional<List<Todo>> getActiveTodoListForUser(@Param("userId") String userId);

    @Query("SELECT new com.quillpocket.backend.dto.calendar.CalendarResponse(t.todoId, t.title, t.fromDate, t.toDate) FROM Todo t " +
            "WHERE t.status <> com.quillpocket.backend.enums.TodoStatus.REMOVED AND t.userId = :userId " +
            "AND ((t.fromDate IS NOT NULL AND t.toDate IS NOT NULL AND t.fromDate <= :toDate AND t.toDate >= :fromDate) " +
            "  OR (t.toDate IS NULL AND t.fromDate >= :fromDate AND t.fromDate <= :toDate) " +
            "  OR (t.fromDate IS NULL AND t.toDate >= :fromDate AND t.toDate <= :toDate))")
    Optional<List<CalendarResponse>> getAllCalendarsByDate(@Param("fromDate") LocalDateTime fromDate,
                                                           @Param("toDate") LocalDateTime toDate,
                                                           @Param("userId") String userId);

    List<Todo> findByUserIdAndStatusIn(String userId, List<TodoStatus> statuses, Sort sort);

    interface StatusCount {
        TodoStatus getStatus();
        long getTotal();
    }

    @Query("select t.status as status, count(t) as total from Todo t where t.userId = :userId group by t.status")
    List<StatusCount> countByStatus(@Param("userId") String userId);

    interface TagCount {
        String getTagName();
        long getTotal();
    }

    // MySQL 8+ and MariaDB 10.6+. Count a tag only once per task, including legacy duplicates.
    @Query(value = """
            SELECT LOWER(TRIM(j.label)) AS tagName, COUNT(DISTINCT t.todo_id) AS total
            FROM todos t
            JOIN JSON_TABLE(COALESCE(t.tags, JSON_ARRAY()), '$[*]'
                COLUMNS (label VARCHAR(255) PATH '$')) AS j ON TRUE
            WHERE t.user_id = :userId AND t.status IN ('ACTIVE', 'COMPLETED')
              AND j.label IS NOT NULL AND TRIM(j.label) <> ''
            GROUP BY LOWER(TRIM(j.label))
            """, nativeQuery = true)
    List<TagCount> countByTag(@Param("userId") String userId);

    @Query("SELECT t FROM Todo t WHERE t.userId = :userId " +
            "AND t.status IN :statuses " +
            "AND (LOWER(t.title) LIKE LOWER(CONCAT('%', :query, '%')) " +
            "  OR LOWER(t.description) LIKE LOWER(CONCAT('%', :query, '%')))")
    List<Todo> searchTodos(
            @Param("userId") String userId,
            @Param("query") String query,
            @Param("statuses") List<TodoStatus> statuses,
            Sort sort
    );
}
