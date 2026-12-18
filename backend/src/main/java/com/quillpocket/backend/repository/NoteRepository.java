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
        boolean isPinned();
        String getColor();
        List<String> getTags();
        LocalDateTime getUpdatedAt();
        Long getRevision();
    }

    @Query("""
        select n.noteId as noteId, n.title as title, substring(n.body,1,280) as body,
               n.pinned as pinned, n.color as color, n.tags as tags, n.updatedAt as updatedAt,
               n.revision as revision
          from Note n where n.userId = :owner and n.collection = :collection
           and (:term = '' or locate(:term, lower(n.title)) > 0 or locate(:term, lower(n.body)) > 0
                or locate(:term, n.tagIndex) > 0)
           and (:tag = '' or locate(concat('\n',:tag,'\n'), concat('\n',n.tagIndex,'\n')) > 0)
        """)
    Slice<Preview> browse(String owner, String collection, String term, String tag, Pageable pageable);

    @Query("select distinct n.tagIndex from Note n where n.userId = :owner and n.collection = :collection and n.tagIndex is not null")
    List<String> tagSets(String owner, String collection);
}
