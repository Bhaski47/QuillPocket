package com.quillpocket.backend.repository;

import com.quillpocket.backend.entity.Note;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NoteRepository extends JpaRepository<Note, UUID> {
    List<Note> findAllByUserIdAndCollectionOrderByPinnedDescUpdatedAtDesc(String userId, String collection);
    Optional<Note> findByNoteIdAndUserId(UUID noteId, String userId);

    List<Note> findTop100ByCreatedAtIsNull();

    interface Preview {
        UUID getNoteId();
        String getTitle();
        String getBody();
        @com.fasterxml.jackson.annotation.JsonIgnore
        String getChecklistHtml();

        // Only send offsets into the plain-text excerpt. Never render stored HTML on cards.
        default List<int[]> getCheckedRanges() {
            return com.quillpocket.backend.utils.NotePreview.strikes(getBody(), getChecklistHtml());
        }
        boolean isPinned();
        String getColor();
        List<String> getTags();
        LocalDateTime getUpdatedAt();
        Long getRevision();
    }

    @Query("""
        select n.noteId as noteId, n.title as title, substring(n.body,1,280) as body,
               substring(n.html,1,16384) as checklistHtml, n.pinned as pinned, n.color as color, n.tags as tags, n.updatedAt as updatedAt,
               n.revision as revision
          from Note n where n.userId = :owner and n.collection = :collection
           and (:term = '' or locate(:term, lower(n.title)) > 0 or locate(:term, lower(n.body)) > 0
                or locate(:term, n.tagIndex) > 0)
           and (:tag = '' or locate(concat('\n',:tag,'\n'), concat('\n',n.tagIndex,'\n')) > 0)
        """)
    Slice<Preview> browse(String owner, String collection, String term, String tag, Pageable pageable);

    @Query("select n.tagIndex from Note n where n.userId = :owner and n.tagIndex is not null and n.tagIndex <> ''")
    List<String> tagIndexes(String owner);

    @Query("""
        select distinct n.tagIndex from Note n
        where n.userId = :owner and n.collection = :collection and n.tagIndex <> ''
        """)
    List<String> collectionTagIndexes(String owner, String collection);

    @Query("select n from Note n where n.userId = :owner and n.tagIndex is not null and n.tagIndex <> ''")
    List<Note> taggedNotes(String owner);
}
