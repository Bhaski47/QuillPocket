package com.notequick.backend.service;

import com.notequick.backend.entity.Note;
import com.notequick.backend.repository.NoteRepository;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class NoteService {
    private final NoteRepository notes;

    public record Draft(@NotNull UUID noteId, @NotNull @Size(max = 255) String title,
                        @NotNull @Size(max = 100000) String body, @NotNull Boolean pinned,
                        @PositiveOrZero Long revision,
                        @Size(max = 20) List<@NotBlank @Size(max = 30) String> tags) {}

    public static class Conflict extends RuntimeException {}

    public List<Note> list(String userId) {
        return notes.findAllByUserIdOrderByPinnedDescUpdatedAtDesc(userId);
    }

    @Transactional
    public Note save(String userId, Draft draft) {
        // A null revision only creates. An update can never resurrect a deleted note.
        Note note = notes.findByNoteIdAndUserId(draft.noteId(), userId).orElseGet(() -> {
            if (draft.revision() != null) throw new Conflict();
            return new Note(draft.noteId(), userId);
        });
        // Older clients omit tags when pinning. Only an explicit empty list clears them.
        List<String> tags = draft.tags() == null ? note.getTags() : draft.tags().stream()
                .map(tag -> tag.strip().replaceFirst("^#+", "").strip().toLowerCase(Locale.ROOT))
                .filter(tag -> !tag.isEmpty()).distinct().toList();
        if (!Objects.equals(note.getRevision(), draft.revision())) {
            // A retry after a lost response can safely acknowledge identical content.
            if (draft.title().equals(note.getTitle()) && draft.body().equals(note.getBody())
                    && draft.pinned() == note.isPinned() && tags.equals(note.getTags())) return note;
            throw new Conflict();
        }
        note.edit(draft.title(), draft.body(), draft.pinned(), tags);
        return notes.saveAndFlush(note);
    }

    @Transactional
    public void delete(String userId, UUID id, long revision) {
        Note note = notes.findByNoteIdAndUserId(id, userId).orElseThrow(Conflict::new);
        if (!Objects.equals(note.getRevision(), revision)) throw new Conflict();
        notes.delete(note);
    }
}
