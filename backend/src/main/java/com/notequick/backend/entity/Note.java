package com.notequick.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "notes", indexes = @Index(name = "idx_notes_owner_order", columnList = "user_id,pinned,updated_at"))
@Getter
@NoArgsConstructor(access = lombok.AccessLevel.PROTECTED)
public class Note {
    @Id
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "note_id", length = 36)
    private UUID noteId;

    @JsonIgnore
    @Column(name = "user_id", nullable = false, updatable = false, length = 36)
    private String userId;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, columnDefinition = "MEDIUMTEXT")
    private String body;

    @Column(nullable = false)
    private boolean pinned;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "json")
    private List<String> tags;

    public List<String> getTags() {
        return tags == null ? List.of() : tags;
    }

    @JsonIgnore
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Version
    private Long revision;

    public Note(UUID noteId, String userId) {
        this.noteId = noteId;
        this.userId = userId;
    }

    public void edit(String title, String body, boolean pinned, List<String> tags) {
        this.title = title;
        this.body = body;
        this.pinned = pinned;
        this.tags = tags;
        this.updatedAt = LocalDateTime.now(ZoneOffset.UTC);
    }
}
