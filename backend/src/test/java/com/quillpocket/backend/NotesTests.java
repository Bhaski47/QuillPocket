package com.quillpocket.backend;

import com.quillpocket.backend.service.NoteService;
import com.quillpocket.backend.service.NoteService.Draft;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class NotesTests {
    @Autowired NoteService notes;

    @Test
    void pinOrderIsolationRetriesAndDeletion() {
        String owner = UUID.randomUUID().toString();
        String other = UUID.randomUUID().toString();
        UUID id = UUID.randomUUID();
        Draft initial = new Draft(id, "", "First 📝", false, null, null);
        Long revision = notes.save(owner, initial).getRevision();
        assertEquals(revision, notes.save(owner, initial).getRevision());
        assertTrue(notes.list(other).isEmpty());
        Draft edit = new Draft(id, "Idea", "Revised", true, revision, null);
        assertThrows(NoteService.Conflict.class, () -> notes.save(other, edit));
        assertThrows(NoteService.Conflict.class, () -> notes.delete(other, id, revision));
        Long next = notes.save(owner, edit).getRevision();
        assertNotEquals(revision, next);
        assertThrows(NoteService.Conflict.class, () -> notes.save(owner, initial));
        assertThrows(NoteService.Conflict.class, () -> notes.delete(owner, id, revision));
        notes.save(owner, new Draft(UUID.randomUUID(), "Second", "", false, null, null));
        assertEquals(id, notes.list(owner).getFirst().getNoteId());
        notes.delete(owner, id, next);
        assertEquals(1, notes.list(owner).size());
        assertThrows(NoteService.Conflict.class, () -> notes.save(owner, edit));
    }

    @Test
    void searchPreviewSanitizationAndLifecycle() {
        String owner = UUID.randomUUID().toString();
        UUID id = UUID.randomUUID();
        var note = notes.save(owner, new Draft(id, "Field notes", "x".repeat(500) + " Delhi", false, null,
                java.util.List.of("#Early   Summer", "early summer"),
                "<p onclick='alert(1)'><strong>safe</strong><script>alert(1)</script>"
                        + "<a href='javascript:alert(1)'>link</a></p>", "sage"));
        assertEquals("<p><strong>safe</strong><a>link</a></p>", note.getHtml());
        assertEquals(java.util.List.of("early summer"), note.getTags());
        var filter = new NoteService.Search(NoteService.Collection.ACTIVE, NoteService.Order.TITLE,
                0, "DELHI", "early summer", true);
        var result = notes.search(owner, filter);
        assertEquals(1, result.items().size());
        assertEquals(280, result.items().getFirst().getBody().length());
        assertEquals(note.getTags(), result.tags());
        assertTrue(notes.search("other", filter).items().isEmpty());
        assertThrows(NoteService.Conflict.class, () -> notes.get("other", id));
        assertThrows(NoteService.Conflict.class, () -> notes.purge(owner, id, note.getRevision()));
        notes.move(owner, id, note.getRevision(), NoteService.Collection.ARCHIVE);
        assertTrue(notes.list(owner).isEmpty());
        notes.delete(owner, id, note.getRevision());
        assertTrue(notes.list(owner).isEmpty());
        assertThrows(NoteService.Conflict.class, () -> notes.purge("other", id, note.getRevision()));
        notes.purge(owner, id, note.getRevision());
        assertThrows(NoteService.Conflict.class, () -> notes.get(owner, id));
    }

    @Test
    void stablePagesAndExactTagMatching() {
        String owner = UUID.randomUUID().toString();
        for (int i = 0; i < 39; i++) {
            notes.save(owner, new Draft(UUID.randomUUID(), "Note " + i, "body", i == 0, null,
                    java.util.List.of(i == 1 ? "workshop" : "work")));
        }
        for (var sort : NoteService.Order.values()) {
            var first = notes.search(owner, new NoteService.Search(NoteService.Collection.ACTIVE, sort,
                    0, "", "work", true));
            var second = notes.search(owner, new NoteService.Search(NoteService.Collection.ACTIVE, sort,
                    1, "", "work", false));
            assertTrue(first.more());
            assertEquals(36, first.items().size());
            assertTrue(first.items().getFirst().isPinned());
            assertEquals(2, second.items().size());
            assertFalse(second.more());
            assertNull(second.tags());
        }
    }
}
